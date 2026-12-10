import unittest

from flightboard import geo


class GeoTests(unittest.TestCase):
    def test_conversion(self):
        self.assertAlmostEqual(geo.nm_to_mi(100), 115.078, places=2)
        self.assertAlmostEqual(geo.mi_to_nm(25), 21.724, places=2)
        self.assertAlmostEqual(geo.nm_to_mi(geo.mi_to_nm(7)), 7)

    def test_compass(self):
        cases = {0: "N", 11: "N", 12: "NNE", 45: "NE", 90: "E", 135: "SE", 180: "S",
                 225: "SW", 270: "W", 305: "NW", 348: "NNW", 349: "N", 359.9: "N",
                 360: "N", -90: "W", 450: "E"}
        for deg, want in cases.items():
            self.assertEqual(geo.compass(deg), want, deg)

    def test_haversine_and_bearing(self):
        self.assertAlmostEqual(geo.haversine_nm(0, 0, 1, 0), 60.04, places=1)
        self.assertAlmostEqual(geo.bearing_deg(0, 0, 1, 0), 0)
        self.assertAlmostEqual(geo.bearing_deg(0, 0, 0, 1), 90)
        self.assertAlmostEqual(geo.bearing_deg(0, 0, -1, 0), 180)
        self.assertAlmostEqual(geo.bearing_deg(0, 0, 0, -1), 270)

    def test_vertical(self):
        self.assertEqual(geo.vertical_state(301), "climbing")
        self.assertEqual(geo.vertical_state(300), "level")
        self.assertEqual(geo.vertical_state(0), "level")
        self.assertEqual(geo.vertical_state(-300), "level")
        self.assertEqual(geo.vertical_state(-301), "descending")
        self.assertIsNone(geo.vertical_state(None))
        self.assertIsNone(geo.vertical_state("x"))


if __name__ == "__main__":
    unittest.main()
