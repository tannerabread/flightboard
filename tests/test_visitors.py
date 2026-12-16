import json
import unittest

from flightboard import feed
from flightboard.visitors import VisitorLog, classify


def ac(i, code="B744", **kw):
    a = {"id": f"hex{i}", "callsign": "CKS1", "flight": None, "airline": None, "type_code": code, "type_name": None,
         "category": "wide", "altitude_ft": 35000, "distance_mi": 8.2, "route": None, "military": False}
    a.update(kw)
    return a


class Clock:
    t = 1_765_000_000

    def __call__(self):
        return self.t


class ClassifyTests(unittest.TestCase):
    def test_rare_types(self):
        for code in ("B744", "B748", "A388", "A346", "MD11", "DC10", "C5M", "B52", "A124", "A3ST", "BLCF", "B752"):
            self.assertEqual(classify(ac(1, code))[0], "rare", code)

    def test_common_types_are_not_visitors(self):
        for code in ("B738", "A320", "B77W", "B763", "C172"):
            self.assertIsNone(classify(ac(1, code, category="narrow")), code)

    def test_military_and_helicopters(self):
        self.assertEqual(classify(ac(1, "F16", military=True, category="other"))[0], "military")
        self.assertEqual(classify(ac(1, "R44", category="heli"))[0], "fun")

    def test_facts_only_for_listed_types(self):
        tier, name, facts = classify(ac(1, "B748"))
        self.assertEqual(facts, {"wingspan_ft": 224.4, "length_ft": 250.3, "engines": 4, "first_flight": 2010})
        self.assertIsNone(classify(ac(1, "F16", military=True))[2])
        self.assertNotIn("first_flight", classify(ac(1, "BSCA"))[2])   # unknown values are left out
        self.assertEqual(classify(ac(1, "BSCA"))[1], "Boeing 747 Shuttle Carrier")
        self.assertEqual(classify(ac(1, "B743"))[2]["first_flight"], 1982)
        self.assertEqual(classify(ac(1, "BLCF"))[2]["length_ft"], 235.2)
        self.assertEqual((classify(ac(1, "A337"))[2]["wingspan_ft"], classify(ac(1, "A337"))[2]["length_ft"]), (197.8, 207.0))


class VisitorLogTests(unittest.TestCase):
    def setUp(self):
        self.clock = Clock()
        self.log = VisitorLog(clock=self.clock)

    def test_counts_once_per_aircraft_per_day(self):
        self.log.observe([ac(1), ac(2, "A388")])
        self.log.observe([ac(1), ac(2, "A388")])
        self.log.observe([ac(3)])
        s = self.log.snapshot()
        self.assertEqual({c["type_code"]: c["count"] for c in s["counts"]}, {"B744": 2, "A388": 1})
        self.assertEqual(s["total"], 3)

    def test_latest_and_fields(self):
        self.log.observe([ac(1, flight="KL 686", route={"origin": {"iata": "AMS"}, "destination": {"iata": "ATL"}})])
        self.clock.t += 600
        self.log.observe([ac(2, "A388", callsign="UAE1")])
        latest = self.log.snapshot()["latest"]
        self.assertEqual((latest["type_code"], latest["flight"], latest["seen_at"]), ("A388", "UAE1", self.clock.t))
        self.assertEqual(latest["facts"]["engines"], 4)

    def test_fun_tier_does_not_replace_a_rare_visitor(self):
        self.log.observe([ac(1)])
        self.clock.t += 60
        self.log.observe([ac(2, "R44", category="heli")])
        self.assertEqual(self.log.snapshot()["latest"]["type_code"], "B744")

    def test_new_day_resets(self):
        self.log.observe([ac(1)])
        self.clock.t += 3 * 86400
        s = self.log.snapshot()
        self.assertEqual((s["latest"], s["counts"], s["total"]), (None, [], 0))
        self.assertTrue(s["watch"])
        self.log.observe([ac(1)])      # same aircraft on a new day counts again
        self.assertEqual(self.log.snapshot()["total"], 1)

    def test_enrich_called_only_for_new_visitors(self):
        calls = []

        def enrich(items):
            calls.append(len(items))
            return [dict(a, flight="XX 1") for a in items]

        self.log.observe([ac(1), ac(2, "B738", category="narrow")], enrich=enrich)
        self.log.observe([ac(1)], enrich=enrich)
        self.assertEqual(calls, [1])
        self.assertEqual(self.log.snapshot()["latest"]["flight"], "XX 1")

    def test_no_identifiers_in_snapshot(self):
        self.log.observe([ac(1, id="abc123")])
        self.assertNotIn("abc123", json.dumps(self.log.snapshot()))


class FeedMilitaryFlagTests(unittest.TestCase):
    def test_db_flags_bit_one_is_military(self):
        def norm(flags):
            raw = {"hex": "a1", "alt_baro": 9000, "lat": 1.0, "lon": 1.0, "dst": 5, "dbFlags": flags}
            return feed.normalise(raw, 1.0, 1.0, 500)[1]["military"]
        self.assertTrue(norm(1))
        self.assertTrue(norm(3))
        self.assertFalse(norm(2))
        self.assertFalse(norm(0))
        self.assertFalse(norm(None))
        self.assertFalse(norm("1"))
