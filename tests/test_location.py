import threading
import unittest

from flightboard.config import Config
from flightboard.httpclient import HttpError
from flightboard.location import Location, lookup_ip, resolve


class LocationTests(unittest.TestCase):
    def test_config_wins_and_no_http(self):
        def never(url):
            raise AssertionError("must not call network")

        loc = Location()
        self.assertTrue(resolve(Config(latitude=33.6, longitude=-84.4), loc, get=never))
        self.assertEqual(loc.get(), (33.6, -84.4, "config"))

    def test_lookup_ip_success(self):
        urls = []

        def get(url):
            urls.append(url)
            return {"success": True, "latitude": 10.5, "longitude": 20.25, "city": "Faketown"}

        self.assertEqual(lookup_ip(get), (10.5, 20.25))
        self.assertEqual(urls, ["https://ipwho.is/"])

    def test_lookup_ip_failures(self):
        for body in ({"success": False, "message": "nope"}, [], {"success": True},
                     {"success": True, "latitude": 95, "longitude": 0},
                     {"success": True, "latitude": "1", "longitude": 0}):
            with self.assertRaises(ValueError):
                lookup_ip(lambda url, b=body: b)

    def test_retries_with_backoff_then_succeeds(self):
        responses = [HttpError("down"), {"success": False, "message": "x"},
                     {"success": True, "latitude": 1.0, "longitude": 2.0}]
        sleeps = []

        def get(url):
            r = responses.pop(0)
            if isinstance(r, Exception):
                raise r
            return r

        loc = Location()
        self.assertTrue(resolve(Config(), loc, get=get, sleep=sleeps.append))
        self.assertEqual(sleeps, [5, 10])
        self.assertEqual(loc.get(), (1.0, 2.0, "ip"))

    def test_backoff_capped(self):
        n, sleeps = [0], []

        def get(url):
            n[0] += 1
            if n[0] > 8:
                return {"success": True, "latitude": 1, "longitude": 2}
            raise HttpError("down")

        resolve(Config(), Location(), get=get, sleep=sleeps.append, max_backoff=40)
        self.assertEqual(sleeps, [5, 10, 20, 40, 40, 40, 40, 40])

    def test_stop_ends_retry(self):
        stop = threading.Event()

        def get(url):
            raise HttpError("down")

        loc = Location()
        self.assertFalse(resolve(Config(), loc, get=get, sleep=lambda s: stop.set(), stop=stop))
        self.assertIsNone(loc.get())


if __name__ == "__main__":
    unittest.main()
