import unittest

from flightboard.aircraft_types import CATEGORIES, TYPES, lookup

REQUIRED = """A319 A320 A321 A20N A21N A332 A333 A359 A35K A388 B737 B738 B739 B38M B39M B744 B748
B752 B753 B763 B772 B77W B788 B789 B78X CRJ2 CRJ7 CRJ9 E170 E75L E75S E190 E195 BCS1 BCS3 AT72 AT76
DH8D C172 C182 C208 PA28 SR22 PC12 BE20 C56X C680 GLF4 GLF5 GLF6 CL30 CL35 E55P R44 EC35 B407""".split()


class TypeTests(unittest.TestCase):
    def test_required_codes_present(self):
        for code in REQUIRED:
            self.assertIn(code, TYPES)

    def test_table_valid(self):
        self.assertGreaterEqual(len(TYPES), 80)
        self.assertLessEqual(len(TYPES), 300)
        for code, (name, cat) in TYPES.items():
            self.assertTrue(name, code)
            self.assertIn(cat, CATEGORIES, code)
        for cat in ("narrow", "wide", "regional", "turboprop", "bizjet", "light", "heli"):
            self.assertTrue(any(c == cat for _, c in TYPES.values()), cat)

    def test_known(self):
        self.assertEqual(lookup("B739"), ("Boeing 737-900", "narrow"))
        self.assertEqual(lookup(" b739 ")[0], "Boeing 737-900")
        self.assertEqual(lookup("B739", "A5"), ("Boeing 737-900", "narrow"))

    def test_fallback(self):
        self.assertEqual(lookup("ZZZZ", "A1"), (None, "light"))
        self.assertEqual(lookup(None, "A3"), (None, "narrow"))
        self.assertEqual(lookup("ZZZZ", "A5"), (None, "wide"))
        self.assertEqual(lookup(None, "A7"), (None, "heli"))
        self.assertEqual(lookup(None, "A2"), (None, "regional"))
        self.assertEqual(lookup(None, None), (None, "other"))
        self.assertEqual(lookup("", "B2"), (None, "other"))


if __name__ == "__main__":
    unittest.main()
