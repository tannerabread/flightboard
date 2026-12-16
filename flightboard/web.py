"""Threaded stdlib HTTP server: GET api/state plus static files from ./web."""
import json
import mimetypes
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

DEFAULT_WEB_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "web")


def strip_prefix(path, prefix):
    """Strip a proxy prefix (X-Forwarded-Prefix) from path if present."""
    prefix = (prefix or "").strip().rstrip("/")
    if prefix and prefix.startswith("/") and (path == prefix or path.startswith(prefix + "/")):
        return path[len(prefix):] or "/"
    return path


def resolve_static(web_dir, path):
    """Map a URL path to a file under web_dir, or None (also for traversal attempts)."""
    rel = unquote(path).lstrip("/")
    if "\x00" in rel:
        return None
    if rel == "" or rel.endswith("/"):
        rel += "index.html"
    root = os.path.realpath(web_dir)
    full = os.path.realpath(os.path.join(root, rel))
    if full != root and not full.startswith(root + os.sep):
        return None
    return full if os.path.isfile(full) else None


def make_handler(tracker, web_dir=DEFAULT_WEB_DIR):
    class Handler(BaseHTTPRequestHandler):
        server_version = "flightboard"
        protocol_version = "HTTP/1.1"
        timeout = 30  # drop idle keep-alive connections instead of holding a thread forever

        def log_message(self, fmt, *args):
            pass  # quiet; errors go through log_error

        def log_error(self, fmt, *args):
            print("flightboard: http error: " + (fmt % args), file=sys.stderr)

        def _send(self, status, body, ctype, head=False):
            self.send_response(status)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            if not head:
                self.wfile.write(body)

        def _route(self, head):
            parts = urlsplit(self.path)
            path = parts.path
            path = strip_prefix(path, self.headers.get("X-Forwarded-Prefix"))
            if path.rstrip("/") == "/api/state":
                rng = parse_qs(parts.query).get("range", [None])[0]
                body = json.dumps(tracker.snapshot(range_mi=rng), separators=(",", ":"), allow_nan=False).encode()
                return self._send(200, body, "application/json", head)
            file = resolve_static(web_dir, path)
            if file is None:
                return self._send(404, b"not found\n", "text/plain; charset=utf-8", head)
            with open(file, "rb") as f:
                body = f.read()
            ctype = mimetypes.guess_type(file)[0] or "application/octet-stream"
            if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
                ctype += "; charset=utf-8"
            self._send(200, body, ctype, head)

        def _follow(self, method):
            parts = urlsplit(self.path)
            path = strip_prefix(parts.path, self.headers.get("X-Forwarded-Prefix"))
            if path.rstrip("/") != "/api/follow":
                return self._send(404, b"not found\n", "text/plain; charset=utf-8")
            length = self.headers.get("Content-Length", "0")
            length = int(length) if length.isdigit() else 0
            raw = self.rfile.read(min(length, 1024)) if length else b""
            if method == "DELETE":
                tracker.follow.clear()
                return self._json(200, {"follow": None})
            try:
                flight = json.loads(raw or b"{}").get("flight")
            except (ValueError, AttributeError):
                flight = None
            if not tracker.follow.set(flight):
                return self._json(400, {"error": "invalid flight, expected an airline code and number such as DL 1432"})
            return self._json(200, {"follow": tracker.follow.snapshot()})

        def _json(self, status, obj):
            self._send(status, json.dumps(obj, separators=(",", ":")).encode(), "application/json")

        def do_POST(self):
            self._follow("POST")

        def do_DELETE(self):
            self._follow("DELETE")

        def do_GET(self):
            self._route(False)

        def do_HEAD(self):
            self._route(True)

    return Handler


def make_server(tracker, host, port, web_dir=DEFAULT_WEB_DIR):
    server = ThreadingHTTPServer((host, port), make_handler(tracker, web_dir))
    server.daemon_threads = True
    return server
