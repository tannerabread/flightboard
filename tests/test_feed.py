import json
import unittest

from flightboard.feed import Feed, select_aircraft
from flightboard.httpclient import HttpError

HOME = (33.0, -84.0)


def ac(hex_id, dst, **kw):
    d = {"hex": hex_id, "flight": "DAL1432 ", "t": "B739", "alt_baro": 34000, "gs": 451.6,
         "track": 304.6, "baro_rate": 1200, "lat": 33.1, "lon": -84.1, "dst": dst, "dir": 1.6,
         "category": "A3"}
    d.update(kw)
    return d


def run(records, min_alt=500):
    return select_aircraft({"ac": records}, HOME[0], HOME[1], min_alt)


class FeedTests(unittest.TestCase):
    def test_normalise_full(self):
        [a] = run([ac("abc123", 5.3)])
        self.assertEqual(a["id"], "abc123")
        self.assertEqual(a["callsign"], "DAL1432")
        self.assertEqual(a["type_name"], "Boeing 737-900")
        self.assertEqual(a["category"], "narrow")
        self.assertEqual(a["altitude_ft"], 34000)
        self.assertEqual(a["speed_kt"], 452)
        self.assertEqual((a["heading_deg"], a["heading_compass"]), (305, "NW"))
        self.assertEqual(a["vertical"], "climbing")
        self.assertEqual(a["distance_mi"], 6.1)
        self.assertEqual((a["bearing_deg"], a["bearing_compass"]), (2, "N"))
        self.assertEqual((a["lat"], a["lon"]), (33.1, -84.1))
        self.assertIsNone(a["route"])
        self.assertIsNone(a["flight"])

    def test_filters(self):
        got = run([
            ac("g1", 1, alt_baro="ground"),
            ac("g2", 1, alt_baro=None),
            ac("g3", 1, alt_baro=None) | {"alt_baro": 0},
            ac("low", 1, alt_baro=499),
            ac("nopos", 1, lat=None),
            ac("ok", 2, alt_baro=500),
            "junk",
            {"flight": "X"},
        ])
        self.assertEqual([a["id"] for a in got], ["ok"])

    def test_missing_fields(self):
        raw = {"hex": "def456", "alt_baro": 3000, "lat": 33.0, "lon": -83.9, "dst": 4.0, "dir": 90}
        [a] = run([raw])
        self.assertIsNone(a["callsign"])
        self.assertIsNone(a["type_code"])
        self.assertEqual(a["category"], "other")
        self.assertIsNone(a["speed_kt"])
        self.assertIsNone(a["heading_deg"])
        self.assertIsNone(a["heading_compass"])
        self.assertIsNone(a["vertical"])

    def test_heading_fallbacks_and_blank_callsign(self):
        [a] = run([ac("x", 1, track=None, true_heading=90, flight="   ")])
        self.assertEqual((a["heading_deg"], a["heading_compass"]), (90, "E"))
        self.assertIsNone(a["callsign"])

    def test_emitter_category_fallback(self):
        [a] = run([ac("x", 1, t="ZZZZ", category="A7")])
        self.assertEqual((a["type_name"], a["category"]), (None, "heli"))
        self.assertEqual(a["type_code"], "ZZZZ")

    def test_computed_distance_when_dst_missing(self):
        raw = ac("x", 0, lat=34.0, lon=-84.0)
        del raw["dst"], raw["dir"]
        [a] = run([raw])
        self.assertAlmostEqual(a["distance_mi"], 69.1, delta=0.3)
        self.assertEqual(a["bearing_deg"], 0)

    def test_non_finite_numbers_are_dropped(self):
        nan, inf = float("nan"), float("inf")
        got = run([
            ac("nanpos", 1, lat=nan),
            ac("nanalt", 1, alt_baro=nan),
            ac("ok", nan, gs=nan, track=inf, true_heading=nan, baro_rate=nan, dir=inf),
        ])
        self.assertEqual([a["id"] for a in got], ["ok"])
        a = got[0]
        self.assertIsNone(a["speed_kt"])
        self.assertIsNone(a["heading_deg"])
        self.assertIsNone(a["vertical"])
        json.dumps(a, allow_nan=False)  # distance/bearing were recomputed, nothing non-finite left

    def test_sorted_closest_first(self):
        got = run([ac("far", 20), ac("near", 1), ac("mid", 5)])
        self.assertEqual([a["id"] for a in got], ["near", "mid", "far"])

    def test_bad_shape(self):
        for bad in ({}, {"ac": None}, [], None):
            with self.assertRaises(ValueError):
                select_aircraft(bad, 0, 0, 500)

    def test_fetch_builds_url_in_nautical_miles(self):
        urls = []

        def fake(url):
            urls.append(url)
            return {"aircraft": [ac("a", 3)]}

        got = Feed(fake).fetch(33.6407, -84.4277, 25, 500)
        self.assertEqual(urls, ["https://opendata.adsb.fi/api/v2/lat/33.6407/lon/-84.4277/dist/22"])
        self.assertEqual(len(got), 1)

    def test_accepts_ac_key_and_caps_radius(self):
        urls = []

        def fake(url):
            urls.append(url)
            return {"ac": [ac("a", 3)]}

        got = Feed(fake).fetch(1, 2, 1000, 500)
        self.assertTrue(urls[0].endswith("/dist/250"))
        self.assertEqual(len(got), 1)

    def test_fetch_propagates_errors(self):
        def boom(url):
            raise HttpError("down")

        with self.assertRaises(HttpError):
            Feed(boom).fetch(1, 2, 25, 500)


if __name__ == "__main__":
    unittest.main()
