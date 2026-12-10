import json
import unittest

from flightboard.config import Config
from flightboard.httpclient import HttpError
from flightboard.location import Location
from flightboard.tracker import Tracker


def plane(i, dist, callsign="DAL1432"):
    return {"id": f"hex{i}", "callsign": callsign, "flight": None, "airline": None, "type_code": "B739",
            "type_name": "Boeing 737-900", "category": "narrow", "altitude_ft": 30000, "speed_kt": 400,
            "heading_deg": 90, "heading_compass": "E", "vertical": "level", "distance_mi": dist,
            "bearing_deg": 10, "bearing_compass": "N", "lat": 1.0, "lon": 2.0, "route": None}


class FakeFeed:
    def __init__(self):
        self.result = []
        self.calls = []

    def fetch(self, lat, lon, range_mi, min_alt):
        self.calls.append((lat, lon, range_mi, min_alt))
        if isinstance(self.result, Exception):
            raise self.result
        return self.result


class FakeRoutes:
    def __init__(self):
        self.asked = []

    def resolve_many(self, callsigns):
        self.asked.append(list(callsigns))
        return {cs: {"route": {"origin": {"iata": "ATL"}, "destination": {"iata": "SEA"}},
                     "flight": "DL 1432", "airline": "Delta Air Lines"} for cs in callsigns}


class Clock:
    t = 1_765_000_000

    def __call__(self):
        return self.t


class TrackerTests(unittest.TestCase):
    def make(self, located=True, **cfg):
        self.feed, self.routes, self.clock, self.loc = FakeFeed(), FakeRoutes(), Clock(), Location()
        if located:
            self.loc.set(33.6, -84.4, "config")
        return Tracker(Config(**cfg), feed=self.feed, routes=self.routes, location=self.loc, clock=self.clock)

    def test_starting_without_location(self):
        t = self.make(located=False)
        t.poll_once()
        s = t.snapshot()
        self.assertEqual((s["status"], s["location_source"], s["updated"]), ("starting", None, None))
        self.assertTrue(s["message"])
        self.assertEqual(self.feed.calls, [])

    def test_starting_before_first_poll(self):
        s = self.make().snapshot()
        self.assertEqual((s["status"], s["updated"], s["location_source"]), ("starting", None, "config"))

    def test_ok(self):
        t = self.make(range_mi=25)
        self.feed.result = [plane(i, i + 1.0, callsign=None if i == 2 else f"CS{i}0") for i in range(9)]
        t.poll_once()
        s = t.snapshot()
        self.assertEqual(s["status"], "ok")
        self.assertIsNone(s["message"])
        self.assertEqual(s["range_mi"], 25)
        self.assertEqual((s["updated"], s["now"]), (self.clock.t, self.clock.t))
        self.assertEqual(s["closest"]["id"], "hex0")
        self.assertEqual(s["closest"]["flight"], "DL 1432")
        self.assertEqual(s["closest"]["route"]["destination"]["iata"], "SEA")
        self.assertEqual([a["id"] for a in s["others"]], [f"hex{i}" for i in range(1, 7)])
        self.assertIsNone(s["others"][1]["route"])  # no callsign => no lookup
        self.assertEqual(len(self.routes.asked[0]), 6)  # 7 shown, one without callsign
        self.assertEqual(self.feed.calls, [(33.6, -84.4, 25, 500)])
        json.dumps(s)

    def test_home_location_not_exposed(self):
        t = self.make()
        self.feed.result = [plane(0, 1.0)]
        t.poll_once()
        text = json.dumps(t.snapshot())
        self.assertNotIn("33.6", text)
        self.assertNotIn("-84.4", text)

    def test_no_aircraft(self):
        t = self.make()
        self.feed.result = []
        t.poll_once()
        s = t.snapshot()
        self.assertEqual((s["status"], s["closest"], s["others"]), ("no_aircraft", None, []))
        self.assertIn("25", s["message"])
        self.assertEqual(s["updated"], self.clock.t)

    def test_error_serves_stale_for_60s_then_nulls(self):
        t = self.make()
        self.feed.result = [plane(0, 1.0), plane(1, 2.0)]
        t.poll_once()
        self.feed.result = HttpError("down")
        self.clock.t += 20
        t.poll_once()
        s = t.snapshot()
        self.assertEqual(s["status"], "error")
        self.assertTrue(s["message"])
        self.assertEqual(s["closest"]["id"], "hex0")
        self.assertEqual(len(s["others"]), 1)
        self.clock.t += 40  # exactly 60s since last good poll
        self.assertIsNotNone(t.snapshot()["closest"])
        self.clock.t += 1
        s = t.snapshot()
        self.assertEqual((s["closest"], s["others"], s["status"]), (None, [], "error"))

    def test_recovers_after_error(self):
        t = self.make()
        self.feed.result = ValueError("bad")
        t.poll_once()
        self.assertEqual(t.snapshot()["status"], "error")
        self.assertIsNone(t.snapshot()["closest"])
        self.feed.result = [plane(0, 1.0)]
        t.poll_once()
        self.assertEqual(t.snapshot()["status"], "ok")

    def test_unexpected_exception_does_not_escape(self):
        t = self.make()
        self.feed.result = RuntimeError("boom")
        t.poll_once()
        self.assertEqual(t.snapshot()["status"], "error")

    def test_snapshot_is_isolated_copy(self):
        t = self.make()
        self.feed.result = [plane(0, 1.0)]
        t.poll_once()
        t.snapshot()["closest"]["callsign"] = "HACKED"
        self.assertEqual(t.snapshot()["closest"]["callsign"], "DAL1432")

    def test_closest_switches(self):
        t = self.make()
        self.feed.result = [plane(0, 1.0), plane(1, 2.0)]
        t.poll_once()
        self.feed.result = [plane(1, 0.5), plane(0, 1.5)]
        t.poll_once()
        s = t.snapshot()
        self.assertEqual((s["closest"]["id"], s["others"][0]["id"]), ("hex1", "hex0"))

    def test_start_runs_background_and_stops(self):
        t = self.make()
        self.feed.result = [plane(0, 1.0)]
        t.start()
        import time
        for _ in range(100):
            if t.snapshot()["status"] == "ok":
                break
            time.sleep(0.02)
        t.stop()
        self.assertEqual(t.snapshot()["status"], "ok")


if __name__ == "__main__":
    unittest.main()
