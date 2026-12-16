import json
import unittest

from flightboard import lookup


def ac(i="a1", dist=3.0, bearing=270, track=90, speed=240, alt=4000, **kw):
    a = {"id": i, "callsign": "DAL1432", "flight": "DL 1432", "airline": "Delta", "type_name": "Boeing 737-900", "category": "narrow",
         "type_code": "B739", "altitude_ft": alt, "speed_kt": speed, "heading_deg": track, "distance_mi": dist, "bearing_deg": bearing, "route": None}
    a.update(kw)
    return a


class Clock:
    t = 1_765_000_000.0

    def __call__(self):
        return self.t


class PredictTests(unittest.TestCase):
    def test_head_on_pass_directly_overhead(self):
        # 3 mi west heading east at 240 kt (276 mph = 4.6 mi/min): overhead in 3 / 276 h = ~39 s
        p = lookup.predict(ac())
        self.assertAlmostEqual(p["t_closest"], 39.1, delta=0.5)
        self.assertLess(p["closest_mi"], 0.05)
        self.assertAlmostEqual(p["az"], 270, delta=0.1)

    def test_elevation_from_altitude_and_ground_distance(self):
        p = lookup.predict(ac(dist=1.0, alt=5280, bearing=0, track=0, speed=100))   # 5,280 ft up, 1 mile away -> 45 degrees
        self.assertAlmostEqual(p["el"], 45, delta=0.2)

    def test_parallel_miss(self):
        p = lookup.predict(ac(dist=5.0, bearing=0, track=90, speed=240))   # flying east, 5 miles north of home
        self.assertGreater(p["closest_mi"], 4.5)

    def test_moving_away_has_zero_time_and_is_receding(self):
        p = lookup.predict(ac(dist=3.0, bearing=270, track=270))
        self.assertEqual(p["t_closest"], 0)
        self.assertTrue(p["receding"])

    def test_unknown_fields(self):
        self.assertIsNone(lookup.predict(ac(speed=None)))
        self.assertIsNone(lookup.predict(ac(track=None)))
        self.assertIsNone(lookup.predict(ac(speed=0)))

    def test_lookahead_is_60_seconds(self):
        p = lookup.predict(ac(dist=15.0, speed=240))   # 15 mi out at 4.6 mi/min: closest approach is 3+ minutes away
        self.assertEqual(p["t_closest"], 60)
        self.assertGreater(p["closest_mi"], 10)
        self.assertFalse(lookup.qualifies(p, 4000))

    def test_qualifies_rules(self):
        near = lookup.predict(ac())
        self.assertTrue(lookup.qualifies(near, 4000))
        self.assertFalse(lookup.qualifies(near, 15000))
        self.assertTrue(lookup.qualifies(near, 14999))
        self.assertFalse(lookup.qualifies(near, None))
        inside = lookup.predict(ac(dist=0.8, bearing=0, track=0))   # already within a mile, even if it moves away
        self.assertTrue(lookup.qualifies(inside, 3000))


class LookUpTests(unittest.TestCase):
    def setUp(self):
        self.clock = Clock()
        self.lu = lookup.LookUp(clock=self.clock)

    def test_starts_alert_with_details(self):
        a = self.lu.update([ac()])
        self.assertEqual((a["kind"], a["direction"], a["flight"]), ("lookup", "W", "DL 1432"))
        self.assertAlmostEqual(a["eta_at"] - self.clock.t, 39, delta=1.5)
        self.assertEqual(a["until"], int(self.clock.t) + 90)
        self.assertTrue(a["key"].startswith("lookup-"))
        self.assertEqual(a["from"], "W")
        self.assertEqual(a["to"], "E")
        self.assertEqual(len(a["path"]), 10)
        self.assertEqual(self.lu.current()["key"], a["key"])

    def test_no_alert_for_high_or_far_aircraft(self):
        self.assertIsNone(self.lu.update([ac(alt=30000), ac("b", dist=12.0)]))

    def test_id_not_exposed(self):
        a = self.lu.update([ac("deadbeef")])
        self.assertNotIn("deadbeef", json.dumps(a))

    def test_picks_the_closest_miss(self):
        a = self.lu.update([ac("x", dist=4.0, bearing=0, track=100, speed=200), ac("y")])
        self.assertEqual(a["flight"], "DL 1432")
        self.assertIsNotNone(a)

    def test_one_alert_per_aircraft_and_ends_when_receding(self):
        self.lu.update([ac()])
        self.clock.t += 10
        a = self.lu.update([ac(dist=0.8, bearing=270)])                  # nearly overhead: still showing
        self.assertIsNotNone(a)
        self.clock.t += 10
        self.assertIsNotNone(self.lu.update([ac(dist=1.4, bearing=90, track=90)]))   # 1.4 mi past, not yet beyond the release distance
        self.clock.t += 10
        self.assertIsNone(self.lu.update([ac(dist=2.2, bearing=90, track=90)]))     # moved away
        self.clock.t += 10
        self.assertIsNone(self.lu.update([ac()]))                        # same aircraft never alerts twice

    def test_ends_after_90_seconds(self):
        self.lu.update([ac()])
        self.clock.t += 89
        self.assertIsNotNone(self.lu.current())
        self.clock.t += 2
        self.assertIsNone(self.lu.current())
        self.assertIsNone(self.lu.update([ac(dist=0.5, bearing=0, track=90)]))

    def test_ends_when_aircraft_disappears(self):
        self.lu.update([ac()])
        self.clock.t += 10
        self.assertIsNone(self.lu.update([]))

    def test_enrich_called_once_for_the_new_alert(self):
        calls = []

        def enrich(items):
            calls.append(1)
            return [dict(i, flight="XX 9", airline="Xair") for i in items]

        a = self.lu.update([ac(flight=None)], enrich=enrich)
        self.assertEqual((a["flight"], a["airline"]), ("XX 9", "Xair"))
        self.clock.t += 10
        a = self.lu.update([ac(dist=2.0, flight=None)], enrich=enrich)
        self.assertEqual((len(calls), a["flight"]), (1, "XX 9"))

    def test_second_aircraft_can_alert_after_the_first_ends(self):
        self.lu.update([ac("one")])
        self.clock.t += 100
        self.assertIsNone(self.lu.current())
        a = self.lu.update([ac("two", flight="UA 5")])
        self.assertEqual(a["flight"], "UA 5")
