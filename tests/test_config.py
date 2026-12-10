import json
import os
import tempfile
import unittest

from flightboard.config import Config, ConfigError, load_config, parse_config


class ConfigTests(unittest.TestCase):
    def test_defaults(self):
        c = parse_config({})
        self.assertEqual(c, Config())
        self.assertEqual((c.range_mi, c.min_altitude_ft, c.poll_seconds, c.port), (25, 500, 10, 8080))
        self.assertFalse(c.has_location)

    def test_null_location(self):
        self.assertFalse(parse_config({"latitude": None, "longitude": None}).has_location)

    def test_partial_location_is_not_location(self):
        self.assertFalse(parse_config({"latitude": 1.0}).has_location)

    def test_override(self):
        c = parse_config({"latitude": 33.6, "longitude": -84.4, "range_mi": 10, "port": 9000})
        self.assertTrue(c.has_location)
        self.assertEqual((c.range_mi, c.port), (10, 9000))

    def test_invalid(self):
        for bad in ({"latitude": "x"}, {"latitude": 99}, {"longitude": 200},
                    {"range_mi": 0}, {"poll_seconds": True}, []):
            with self.assertRaises(ConfigError):
                parse_config(bad)

    def test_load_file(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "c.json")
            self.assertEqual(load_config(p), Config())
            with open(p, "w") as f:
                json.dump({"range_mi": 5}, f)
            self.assertEqual(load_config(p).range_mi, 5)
            with open(p, "w") as f:
                f.write("{nope")
            with self.assertRaises(ConfigError):
                load_config(p)

    def test_example_config_loads(self):
        root = os.path.dirname(os.path.dirname(__file__))
        self.assertEqual(load_config(os.path.join(root, "config.example.json")), Config())


if __name__ == "__main__":
    unittest.main()
