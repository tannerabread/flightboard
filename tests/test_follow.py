import json
import os
import tempfile
import unittest

from flightboard import follow as fl
from flightboard.httpclient import HttpError

ATL = {"lat": 33.6407, "lon": -84.4277, "iata": "ATL"}
SEA = {"lat": 47.4502, "lon": -122.3088, "iata": "SEA"}


class Clock:
    t = 1_765_000_000

    def __call__(self):
        return self.t


class ParseTests(unittest.TestCase):
    def test_parse_flight(self):
        for text, want in [("DL 1432", ("DL", "1432")), ("dl1432", ("DL", "1432")), ("DAL1432", ("DAL", "1432")),
                           ("B6 915", ("B6", "915")), ("UA-588", ("UA", "588")), ("U2 1", ("U2", "1")), ("AAL873", ("AAL", "873"))]:
            self.assertEqual(fl.parse_flight(text), want, text)
        for bad in ("", "DL", "1432", "D 1432", "DL 12345", "DL 14A", "12 3456", "../../x", None, 5, "DL 1432; rm", "ÄÖ 123"):
            self.assertIsNone(fl.parse_flight(bad), bad)

    def test_stage(self):
        self.assertEqual(fl.stage_of(None, None, True), "not_airborne")
        self.assertEqual(fl.stage_of(300, "level", True), "not_airborne")
        self.assertEqual(fl.stage_of(12000, "climbing", False), "climbing")
        self.assertEqual(fl.stage_of(12000, "descending", False), "descending")
        self.assertEqual(fl.stage_of(36000, "level", False), "cruising")
        self.assertEqual(fl.stage_of(3000, "level", False), "low")

    def test_progress_numbers(self):
        total = fl.progress_numbers(ATL, SEA, ATL["lat"], ATL["lon"])
        self.assertEqual(total[0], 0)
        self.assertAlmostEqual(total[3], 2180, delta=40)        # ATL-SEA is about 2,180 statute miles
        mid = fl.progress_numbers(ATL, SEA, 40.0, -103.0)
        self.assertTrue(0.4 < mid[0] < 0.65)
        self.assertAlmostEqual(mid[1] + mid[2], mid[3], delta=60)
        end = fl.progress_numbers(ATL, SEA, SEA["lat"], SEA["lon"])
        self.assertEqual(end[0], 1.0)
        self.assertLess(end[2], 0.5)
        self.assertIsNone(fl.progress_numbers({"lat": None, "lon": 1}, SEA, 1, 1))
        self.assertIsNone(fl.progress_numbers(ATL, ATL, 1, 1))   # zero-length route

    def test_eta_includes_approach_buffer(self):
        self.assertEqual(fl.eta_estimate(1000, 450, 450), 1000 + 3600 + 900)
        self.assertIsNone(fl.eta_estimate(1000, 450, None))
        self.assertIsNone(fl.eta_estimate(1000, 450, 10))

    def test_parse_position_has_no_identifiers(self):
        raw = {"aircraft": [{"hex": "abc123", "r": "N12345", "flight": "DAL1432 ", "lat": 40.0, "lon": -100.0, "alt_baro": 36000,
                             "gs": 450.4, "track": 271.6, "baro_rate": 0, "t": "B739"}]}
        pos = fl.parse_position(raw)
        text = json.dumps(pos)
        self.assertNotIn("abc123", text)
        self.assertNotIn("N12345", text)
        self.assertEqual((pos["altitude_ft"], pos["speed_kt"], pos["heading_deg"], pos["vertical"]), (36000, 450, 272, "level"))
        self.assertEqual(pos["type_name"], "Boeing 737-900")

    def test_parse_position_ground_and_empty(self):
        pos = fl.parse_position({"aircraft": [{"hex": "a", "lat": 1.0, "lon": 2.0, "alt_baro": "ground"}]})
        self.assertTrue(pos["on_ground"])
        self.assertIsNone(pos["altitude_ft"])
        self.assertIsNone(fl.parse_position({"aircraft": []}))
        self.assertIsNone(fl.parse_position({"aircraft": [{"hex": "a"}, "junk"]}))
        with self.assertRaises(ValueError):
            fl.parse_position([])


class AirlineTests(unittest.TestCase):
    def test_lookup_and_cache(self):
        calls = []

        def get(url):
            calls.append(url)
            return {"response": [{"name": "Delta Air Lines", "icao": "DAL", "iata": "DL"}]}

        r = fl.AirlineResolver(get=get, clock=Clock())
        self.assertEqual(r.icao_for("dl"), "DAL")
        self.assertEqual(r.icao_for("DL"), "DAL")
        self.assertEqual(calls, ["https://api.adsbdb.com/v0/airline/DL"])

    def test_unknown_airline_is_cached_and_errors_propagate(self):
        n = []

        def get(url):
            n.append(1)
            raise HttpError("HTTP 404", status=404)

        r = fl.AirlineResolver(get=get, clock=Clock())
        self.assertIsNone(r.icao_for("ZZ"))
        self.assertIsNone(r.icao_for("ZZ"))
        self.assertEqual(len(n), 1)

        def boom(url):
            raise HttpError("HTTP 503", status=503)

        with self.assertRaises(HttpError):
            fl.AirlineResolver(get=boom, clock=Clock()).icao_for("DL")

    def test_response_without_a_list(self):
        self.assertIsNone(fl.AirlineResolver(get=lambda u: {"response": "unknown airline"}, clock=Clock()).icao_for("QQ"))


class FakeRoutes:
    def resolve_many(self, callsigns):
        return {cs: {"route": {"origin": ATL, "destination": SEA}, "flight": "DL 1432", "airline": "Delta"} for cs in callsigns}


class FollowTests(unittest.TestCase):
    def setUp(self):
        self.clock = Clock()
        self.urls = []
        self.feed = {"aircraft": [{"hex": "abc", "lat": 40.0, "lon": -103.0, "alt_baro": 36000, "gs": 450, "track": 280, "baro_rate": 0, "t": "B739"}]}
        self.tmp = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.tmp.name, "follow.json")

        class L:
            waited = 0

            def wait(self_inner):
                self_inner.waited += 1

        self.limiter = L()
        self.f = self.make()

    def tearDown(self):
        self.tmp.cleanup()

    def get(self, url):
        self.urls.append(url)
        if "/airline/" in url:
            return {"response": [{"icao": "DAL", "iata": "DL"}]}
        return self.feed

    def make(self):
        return fl.Follow(path=self.path, get=lambda u: self.get(u), limiter=self.limiter, routes=FakeRoutes(), clock=self.clock)

    def test_full_flow(self):
        self.assertIsNone(self.f.snapshot())
        self.assertTrue(self.f.set("dl 1432"))
        self.assertEqual(self.f.snapshot()["status"], "searching")
        self.f.poll_once()
        s = self.f.snapshot()
        self.assertEqual(self.urls, ["https://api.adsbdb.com/v0/airline/DL", "https://opendata.adsb.fi/api/v2/callsign/DAL1432"])
        self.assertEqual((s["status"], s["callsign"], s["stage"], s["display"]), ("tracking", "DAL1432", "cruising", "DL 1432"))
        self.assertTrue(0.4 < s["progress"] < 0.65)
        self.assertEqual(s["flown_mi"] + s["to_go_mi"] - s["total_mi"] < 80, True)
        self.assertEqual(s["eta_label"], "estimate")
        self.assertEqual(s["airline"], "Delta")
        self.assertGreater(s["eta"], self.clock.t + 900)
        self.assertEqual(self.limiter.waited, 1)
        self.assertNotIn("abc", json.dumps(s))
        self.f.poll_once()                       # airline lookup is not repeated
        self.assertEqual(sum("/airline/" in u for u in self.urls), 1)

    def test_mismatched_route_hides_progress_and_eta(self):
        # the live case: plane over the Gulf of Mexico while the route said ORD -> ICT
        ORD = {"lat": 41.98, "lon": -87.9, "iata": "ORD"}
        ICT = {"lat": 37.65, "lon": -97.43, "iata": "ICT"}

        class R:
            def resolve_many(self, cs):
                return {c: {"route": {"origin": ORD, "destination": ICT}, "flight": "G7 4564", "airline": "GoJet"} for c in cs}

        self.feed = {"aircraft": [{"hex": "a", "lat": 29.51, "lon": -93.70, "alt_baro": 36000, "gs": 450, "track": 272, "baro_rate": 0}]}
        f = fl.Follow(path=None, get=lambda u: self.get(u), routes=R(), clock=self.clock)
        f.set("DAL1")
        f.poll_once()
        s = f.snapshot()
        self.assertTrue(s["route_mismatch"])
        self.assertEqual((s["progress"], s["flown_mi"], s["to_go_mi"], s["eta"]), (None, None, None, None))
        self.assertEqual(s["aircraft"]["lat"], 29.51)          # live position still shown
        self.assertFalse(self.f.snapshot() and self.f.snapshot().get("route_mismatch"))

    def test_plausible_route_is_not_flagged(self):
        self.f.set("DL1432")
        self.f.poll_once()
        self.assertFalse(self.f.snapshot()["route_mismatch"])

    def test_route_plausible_rule(self):
        self.assertTrue(fl.route_plausible((0.5, 1000, 1000, 2000, 0)))
        self.assertTrue(fl.route_plausible((0.5, 1100, 1100, 2000, 0)))
        self.assertFalse(fl.route_plausible((1.0, 920, 602, 587, 0)))

    def test_icao_code_skips_airline_lookup(self):
        self.f.set("DAL1432")
        self.f.poll_once()
        self.assertFalse(any("/airline/" in u for u in self.urls))

    def test_not_seen_yet(self):
        self.feed = {"aircraft": []}
        self.f.set("DL1432")
        self.f.poll_once()
        s = self.f.snapshot()
        self.assertEqual((s["status"], s["stage"], s["aircraft"], s["progress"], s["eta"]), ("searching", "not_seen", None, None, None))

    def test_on_ground_has_no_progress(self):
        self.feed = {"aircraft": [{"hex": "a", "lat": 33.64, "lon": -84.43, "alt_baro": "ground", "gs": 12}]}
        self.f.set("DL1432")
        self.f.poll_once()
        s = self.f.snapshot()
        self.assertEqual((s["stage"], s["progress"], s["eta"]), ("not_airborne", None, None))

    def test_unknown_airline_and_errors(self):
        def get(url):
            raise HttpError("HTTP 404", status=404)

        f = fl.Follow(path=None, get=get, clock=self.clock)
        f.set("ZZ 1")
        f.poll_once()
        self.assertEqual(f.snapshot()["status"], "unknown_airline")

        def down(url):
            raise HttpError("network error: OSError")

        f2 = fl.Follow(path=None, get=down, clock=self.clock)
        f2.set("DAL1")
        f2.poll_once()
        self.assertEqual(f2.snapshot()["status"], "error")

    def test_invalid_flight_rejected(self):
        self.assertFalse(self.f.set("hello"))
        self.assertIsNone(self.f.snapshot())

    def test_persists_only_flight_and_start_time(self):
        self.f.set("DL 1432")
        self.f.poll_once()
        with open(self.path) as fh:
            data = json.load(fh)
        self.assertEqual(data, {"flight": "DL1432", "started": self.clock.t})
        again = self.make()
        s = again.snapshot()
        self.assertEqual((s["flight"], s["started"], s["status"]), ("DL1432", self.clock.t, "searching"))
        again.clear()
        self.assertFalse(os.path.exists(self.path))
        self.assertIsNone(again.snapshot())

    def test_corrupt_file_is_ignored(self):
        with open(self.path, "w") as fh:
            fh.write("{nope")
        self.assertIsNone(self.make().snapshot())
        with open(self.path, "w") as fh:
            json.dump({"flight": "../../etc", "started": 1}, fh)
        self.assertIsNone(self.make().snapshot())

    def test_auto_clears_12h_after_last_seen(self):
        self.f.set("DL1432")
        self.f.poll_once()                       # seen now
        self.feed = {"aircraft": []}
        self.clock.t += 11 * 3600
        self.f.poll_once()
        self.assertIsNotNone(self.f.snapshot())
        self.clock.t += 2 * 3600                 # 13 h since last seen
        self.f.poll_once()
        self.assertIsNone(self.f.snapshot())
        self.assertFalse(os.path.exists(self.path))

    def test_changing_flight_mid_poll_is_not_overwritten(self):
        self.f.set("DAL1")
        orig = self.get

        def swapping(url):
            self.f.set("UAL2")
            return orig(url)

        self.get = swapping
        self.f.poll_once()
        self.assertEqual(self.f.snapshot()["flight"], "UAL2")
        self.assertIsNone(self.f.snapshot()["aircraft"])
