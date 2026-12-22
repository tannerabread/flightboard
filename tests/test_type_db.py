import json
import unittest

from flightboard import feed, follow, type_db


class TypeDbTests(unittest.TestCase):
    def test_lookup(self):
        self.assertEqual(type_db.lookup("B748")[1:], ("L4J", "H"))
        self.assertEqual(type_db.lookup(" c172 ")[1], "L1P")
        self.assertIsNone(type_db.lookup("QQQQ"))
        self.assertEqual(type_db.lookup("ZZZZ")[1:], (None, None))   # table placeholders are treated as unknown
        self.assertIsNone(type_db.lookup(None))
        self.assertIsNone(type_db.lookup(7))

    def test_table_is_complete(self):
        from flightboard.type_db import _table
        self.assertGreaterEqual(len(_table()), 2700)
        for code, row in _table().items():
            self.assertEqual(len(row), 3, code)


RAW = {"hex": "abc", "alt_baro": 9000, "lat": 1.0, "lon": 1.0, "dst": 5, "t": "B748", "category": "A5"}


class FeedFieldsTests(unittest.TestCase):
    def norm(self, **kw):
        raw = dict(RAW, **kw)
        return feed.normalise(raw, 1.0, 1.0, 500)[1]

    def test_desc_wtc_and_emitter(self):
        a = self.norm()
        self.assertEqual((a["type_desc"], a["wtc"], a["emitter"]), ("L4J", "H", "A5"))

    def test_unknown_type_keeps_emitter_only(self):
        a = self.norm(t="QQQQ")
        self.assertEqual((a["type_desc"], a["wtc"], a["emitter"]), (None, None, "A5"))

    def test_no_type_no_category(self):
        raw = {k: v for k, v in RAW.items() if k not in ("t", "category")}
        a = feed.normalise(raw, 1.0, 1.0, 500)[1]
        self.assertEqual((a["type_desc"], a["wtc"], a["emitter"], a["type_code"]), (None, None, None, None))

    def test_type_name_falls_back_to_the_database(self):
        a = self.norm(t="A002")        # not in aircraft_types.py
        self.assertEqual(a["type_name"], "IRKUT A-002")
        self.assertEqual(self.norm(t="B739")["type_name"], "Boeing 737-900")   # curated name wins

    def test_json_safe(self):
        json.dumps(self.norm())

    def test_follow_position_has_the_fields(self):
        p = follow.parse_position({"aircraft": [{"hex": "a", "lat": 1.0, "lon": 2.0, "alt_baro": 5000, "t": "C172", "category": "A1"}]})
        self.assertEqual((p["type_desc"], p["wtc"], p["emitter"]), ("L1P", "L", "A1"))
