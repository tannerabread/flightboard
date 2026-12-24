import json
import os
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

from flightboard.web import make_server, resolve_static, strip_prefix


class FakeFollow:
    def __init__(self):
        self.flight = None

    def set(self, text):
        if not isinstance(text, str) or " " not in text:
            return False
        self.flight = text
        return True

    def clear(self):
        self.flight = None

    def snapshot(self):
        return {"flight": self.flight} if self.flight else None


class FakeTracker:
    ranges = []
    follow = FakeFollow()

    def snapshot(self, range_mi=None):
        self.ranges.append(range_mi)
        return {"status": "ok", "closest": None, "others": []}


# Cube Lab data modules (web/cube-lab) that carry citation URLs as plain strings.
CUBE_LAB_REFERENCE_DATA = {"beginner.js", "f2l-patterns.js", "last-layer.js"}


class WebTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.web = os.path.join(cls.tmp.name, "web")
        os.makedirs(os.path.join(cls.web, "sub"))
        with open(os.path.join(cls.web, "index.html"), "w") as f:
            f.write("<h1>hi</h1>")
        with open(os.path.join(cls.web, "app.js"), "w") as f:
            f.write("1")
        with open(os.path.join(cls.web, "sub", "index.html"), "w") as f:
            f.write("sub")
        with open(os.path.join(cls.tmp.name, "secret.txt"), "w") as f:
            f.write("secret")
        cls.server = make_server(FakeTracker(), "127.0.0.1", 0, cls.web)
        cls.port = cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.tmp.cleanup()

    def get(self, path, headers=None):
        req = urllib.request.Request(f"http://127.0.0.1:{self.port}{path}", headers=headers or {})
        try:
            with urllib.request.urlopen(req, timeout=5) as r:
                return r.status, dict(r.headers), r.read()
        except urllib.error.HTTPError as e:
            return e.code, dict(e.headers), e.read()

    def test_state(self):
        status, headers, body = self.get("/api/state")
        self.assertEqual(status, 200)
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertTrue(headers["Content-Type"].startswith("application/json"))
        self.assertEqual(json.loads(body)["status"], "ok")

    def test_state_range_param_is_passed_on(self):
        FakeTracker.ranges.clear()
        self.get("/api/state?range=50")
        self.get("/api/state")
        self.assertEqual(FakeTracker.ranges, ["50", None])

    def request(self, method, path, body=None):
        req = urllib.request.Request(f"http://127.0.0.1:{self.port}" + path, data=body, method=method, headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read())

    def test_follow_endpoints(self):
        self.assertEqual(self.request("POST", "/api/follow", b'{"flight":"DL 1432"}'), (200, {"follow": {"flight": "DL 1432"}}))
        self.assertEqual(self.request("DELETE", "/api/follow"), (200, {"follow": None}))
        self.assertEqual(self.request("POST", "/api/follow", b'{"flight":"x"}')[0], 400)
        self.assertEqual(self.request("POST", "/api/follow", b"not json")[0], 400)
        self.assertEqual(self.request("POST", "/api/follow", b"[1]")[0], 400)

    def test_index_and_static(self):
        status, headers, body = self.get("/")
        self.assertEqual((status, body), (200, b"<h1>hi</h1>"))
        self.assertTrue(headers["Content-Type"].startswith("text/html"))
        self.assertEqual(self.get("/app.js")[0], 200)
        self.assertEqual(self.get("/sub/")[2], b"sub")
        self.assertEqual(self.get("/nope")[0], 404)

    def test_prefix_header_stripped(self):
        h = {"X-Forwarded-Prefix": "/chat/widgets/flightboard"}
        self.assertEqual(json.loads(self.get("/chat/widgets/flightboard/api/state", h)[2])["status"], "ok")
        self.assertEqual(self.get("/chat/widgets/flightboard/", h)[2], b"<h1>hi</h1>")
        self.assertEqual(self.get("/chat/widgets/flightboard", h)[2], b"<h1>hi</h1>")
        self.assertEqual(self.get("/api/state", h)[0], 200)  # proxy that already stripped
        self.assertEqual(self.get("/chat/widgets/flightboard/api/state")[0], 404)  # no header, no strip

    def test_no_traversal(self):
        for p in ("/../secret.txt", "/%2e%2e/secret.txt", "/..%2fsecret.txt", "/sub/../../secret.txt"):
            self.assertEqual(self.get(p)[0], 404, p)
        self.assertIsNone(resolve_static(self.web, "/../secret.txt"))
        self.assertIsNone(resolve_static(self.web, "/%2e%2e/secret.txt"))
        self.assertIsNone(resolve_static(self.web, "/a\x00b"))

    def test_strip_prefix(self):
        self.assertEqual(strip_prefix("/p/api/state", "/p"), "/api/state")
        self.assertEqual(strip_prefix("/p/api/state", "/p/"), "/api/state")
        self.assertEqual(strip_prefix("/p", "/p"), "/")
        self.assertEqual(strip_prefix("/pp/x", "/p"), "/pp/x")
        self.assertEqual(strip_prefix("/x", None), "/x")
        self.assertEqual(strip_prefix("/x", "bad"), "/x")

    def test_frontend_uses_only_relative_urls(self):
        """The UI must work behind a path prefix: no absolute or remote URLs anywhere in web/."""
        import re
        root = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "web")
        with open(os.path.join(root, "index.html"), encoding="utf-8") as f:
            html = f.read()
        refs = re.findall(r'(?:src|href)="([^"]+)"', html)
        self.assertTrue(refs)
        for ref in refs:
            self.assertFalse(ref.startswith(("/", "http:", "https:", "//")), ref)
            self.assertTrue(os.path.isfile(os.path.join(root, ref)), ref)
        for dirpath, _, names in os.walk(root):
            for name in names:
                if not name.endswith((".html", ".css", ".js")):
                    continue
                with open(os.path.join(dirpath, name), encoding="utf-8") as f:
                    text = f.read()
                if os.path.basename(dirpath) == "cube-lab" and name in CUBE_LAB_REFERENCE_DATA:
                    continue   # vendored data: "source" fields are reference links for people, never fetched
                self.assertNotRegex(text, r"https?://(?!www\.w3\.org/)", name)
                self.assertNotRegex(text, r"url\(\s*[\"']?/", name)
        with open(os.path.join(root, "js", "app.js"), encoding="utf-8") as f:
            self.assertIn("fetch('api/state'", f.read())
        with open(os.path.join(root, "js", "map.js"), encoding="utf-8") as f:
            self.assertIn("fetch('land.json'", f.read())

    def test_land_data_is_compact_and_valid(self):
        root = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "web")
        path = os.path.join(root, "land.json")
        self.assertLess(os.path.getsize(path), 150 * 1024)
        with open(path) as f:
            data = json.load(f)
        self.assertTrue(data["rings"])

if __name__ == "__main__":
    unittest.main()
