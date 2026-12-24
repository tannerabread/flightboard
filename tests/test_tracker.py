import json
import unittest

from flightboard.config import Config
from flightboard.httpclient import HttpError
from flightboard.location import Location
from flightboard.ratelimit import RateLimiter
from flightboard.tracker import Tracker, clamp_range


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
        self.assertEqual(len(self.routes.asked[0]), 8)  # all 9 are enriched (max 15), one without callsign
        self.assertEqual(len(s["all"]), 9)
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


class RangeTests(TrackerTests):
    def test_clamp_range(self):
        self.assertEqual(clamp_range("50", None), 50)
        self.assertEqual(clamp_range("0", None), 1)
        self.assertEqual(clamp_range("-5", None), 1)
        self.assertEqual(clamp_range("5000", None), 100)
        self.assertEqual(clamp_range("12.34", None), 12.3)
        for bad in ("abc", "", "nan", "inf", None):
            self.assertEqual(clamp_range(bad, 25), 25)

    def test_all_lists_everything_in_range_nearest_first(self):
        t = self.make(range_mi=25)
        self.feed.result = [plane(i, i * 2.0 + 1) for i in range(20)]
        t.poll_once()
        s = t.snapshot()
        self.assertEqual(len(s["all"]), 13)            # 1, 3, ... 25 mi
        self.assertEqual(s["all"][0]["id"], "hex0")
        self.assertEqual(s["all_range_mi"], 25)
        self.assertEqual(len(s["others"]), 6)          # Closest view unchanged

    def test_requested_range_widens_the_feed_query(self):
        t = self.make(range_mi=25)
        self.feed.result = [plane(0, 4.0), plane(1, 40.0)]
        t.snapshot(range_mi="50")
        t.poll_once()
        self.assertEqual(self.feed.calls[-1][2], 50)
        s = t.snapshot(range_mi="50")
        self.assertEqual([a["id"] for a in s["all"]], ["hex0", "hex1"])
        self.assertEqual(s["all_range_mi"], 50)
        # the Closest view still only considers the configured range
        self.assertEqual(s["closest"]["id"], "hex0")
        self.assertEqual(s["others"], [])
        s = t.snapshot(range_mi="10")
        self.assertEqual([a["id"] for a in s["all"]], ["hex0"])

    def test_wider_selection_survives_empty_closest_radius(self):
        t = self.make(range_mi=25)
        t.snapshot(range_mi=50)
        self.feed.result = [plane(1, 40.0)]
        t.poll_once()
        s = t.snapshot(range_mi=50)
        self.assertEqual([a["id"] for a in s["all"]], ["hex1"])
        self.assertEqual((s["status"], s["closest"]), ("no_aircraft", None))
        self.assertEqual(t.snapshot()["all"], [])

    def test_range_is_clamped_to_100(self):
        t = self.make(range_mi=25)
        self.feed.result = []
        t.snapshot(range_mi="9999")
        t.poll_once()
        self.assertEqual(self.feed.calls[-1][2], 100)

    def test_wide_query_expires(self):
        t = self.make(range_mi=25)
        self.feed.result = []
        t.snapshot(range_mi="50")
        self.clock.t += 10_000
        t.poll_once()
        self.assertEqual(self.feed.calls[-1][2], 25)

    def test_all_hides_aircraft_until_wide_query_has_run(self):
        t = self.make(range_mi=25)
        self.feed.result = [plane(0, 4.0)]
        t.poll_once()
        s = t.snapshot(range_mi="50")
        self.assertEqual(s["all_range_mi"], 25)        # honest about what was actually fetched


class RateLimiterTests(unittest.TestCase):
    def test_spaces_calls_by_interval(self):
        now = [100.0]
        slept = []

        def sleep(d):
            slept.append(round(d, 3))
            now[0] += d

        rl = RateLimiter(1.0, clock=lambda: now[0], sleep=sleep)
        rl.wait()
        now[0] += 0.4
        rl.wait()
        now[0] += 5
        rl.wait()
        rl.wait()
        self.assertEqual(slept, [0.6, 1.0])

    def test_feed_waits_on_limiter(self):
        from flightboard.feed import Feed
        calls = []

        class L:
            def wait(self):
                calls.append("wait")

        f = Feed(get=lambda url: calls.append("get") or {"aircraft": []}, limiter=L())
        f.fetch(1, 2, 25, 500)
        self.assertEqual(calls, ["wait", "get"])


class VisitorIntegrationTests(TrackerTests):
    def test_state_has_visitor_block_and_counts_rare_types(self):
        t = self.make()
        rare = plane(1, 4.0, callsign="CKS5")
        rare["type_code"] = "B748"
        self.feed.result = [plane(0, 2.0), rare]
        t.poll_once()
        t.poll_once()
        v = t.snapshot()["visitor"]
        self.assertEqual(v["total"], 1)
        self.assertEqual(v["latest"]["type_code"], "B748")
        self.assertEqual(v["latest"]["flight"], "DL 1432")   # enriched from the route lookup
        self.assertNotIn("hex1", json.dumps(v))


class AlertIntegrationTests(TrackerTests):
    def test_state_alert_from_a_low_aircraft_about_to_pass_overhead(self):
        t = self.make()
        low = plane(5, 3.0, callsign="CS50")
        low.update({"altitude_ft": 4000, "speed_kt": 240, "heading_deg": 90, "bearing_deg": 270})
        self.feed.result = [low]
        t.poll_once()
        a = t.snapshot()["alert"]
        self.assertEqual((a["kind"], a["direction"]), ("lookup", "W"))
        self.assertNotIn("hex5", json.dumps(a))

    def test_no_alert_for_cruising_traffic_and_iss_wins(self):
        t = self.make()
        self.feed.result = [plane(0, 3.0)]
        t.poll_once()
        self.assertIsNone(t.snapshot()["alert"])
        low = plane(5, 3.0)
        low.update({"altitude_ft": 4000, "speed_kt": 240, "heading_deg": 90, "bearing_deg": 270})
        self.feed.result = [low]
        t.poll_once()
        t.iss.alert = lambda home: {"kind": "iss", "key": "iss-1"}
        self.assertEqual(t.snapshot()["alert"]["kind"], "iss")


class RouteFitTests(unittest.TestCase):
    def test_stale_route_is_dropped(self):
        from flightboard.tracker import _route_fits
        sdf = {"iata": "SDF", "lat": 38.17, "lon": -85.74}
        iad = {"iata": "IAD", "lat": 38.94, "lon": -77.46}
        iah = {"iata": "IAH", "lat": 29.98, "lon": -95.34}
        gsp = {"iata": "GSP", "lat": 34.90, "lon": -82.22}
        over_lafayette = {"lat": 30.2, "lon": -92.0}
        self.assertFalse(_route_fits(dict(over_lafayette, route={"origin": sdf, "destination": iad})))
        self.assertTrue(_route_fits(dict(over_lafayette, route={"origin": iah, "destination": gsp})))

    def test_route_without_coordinates_is_kept(self):
        from flightboard.tracker import _route_fits
        self.assertTrue(_route_fits({"lat": 30.2, "lon": -92.0, "route": {"origin": {"iata": "ATL"}, "destination": {"iata": "SEA"}}}))
        self.assertTrue(_route_fits({"lat": None, "lon": None, "route": {"origin": {"lat": 1, "lon": 1}, "destination": {"lat": 2, "lon": 2}}}))
