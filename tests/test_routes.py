import threading
import unittest

from flightboard.httpclient import HttpError
from flightboard.routes import HIT_TTL, MAX_CACHE, MISS_TTL, NO_ROUTE, RouteResolver, parse_response


def airport(iata, icao, city):
    return {"iata_code": iata, "icao_code": icao, "name": f"{city} Intl", "municipality": city,
            "country_iso_name": "US", "latitude": 1.5, "longitude": -2.5}


BODY = {"response": {"flightroute": {
    "callsign": "DAL1432", "callsign_icao": "DAL1432", "callsign_iata": "DL1432",
    "airline": {"name": "Delta Air Lines", "icao": "DAL", "iata": "DL"},
    "origin": airport("ATL", "KATL", "Atlanta"), "destination": airport("SEA", "KSEA", "Seattle")}}}


class Clock:
    def __init__(self):
        self.t = 1000.0

    def __call__(self):
        return self.t


class FakeGet:
    def __init__(self, body=BODY, exc=None):
        self.body, self.exc, self.urls = body, exc, []

    def __call__(self, url):
        self.urls.append(url)
        if self.exc:
            raise self.exc
        return self.body


class ParseTests(unittest.TestCase):
    def test_parse(self):
        r = parse_response(BODY)
        self.assertEqual(r["flight"], "DL 1432")
        self.assertEqual(r["airline"], "Delta Air Lines")
        self.assertEqual(r["route"]["origin"], {"iata": "ATL", "icao": "KATL", "name": "Atlanta Intl",
                                                "city": "Atlanta", "country": "US", "lat": 1.5, "lon": -2.5})
        self.assertEqual(r["route"]["destination"]["iata"], "SEA")

    def test_unknown(self):
        self.assertIsNone(parse_response({"response": "unknown callsign"}))
        self.assertIsNone(parse_response([]))

    def test_missing_airport_keeps_airline(self):
        body = {"response": {"flightroute": {"callsign_iata": "DL1", "airline": {"name": "D", "iata": "DL"},
                                             "origin": airport("A", "B", "C")}}}
        r = parse_response(body)
        self.assertIsNone(r["route"])
        self.assertEqual((r["flight"], r["airline"]), ("DL 1", "D"))


    def test_bad_airport_coordinates_become_null(self):
        body = {"response": {"flightroute": dict(BODY["response"]["flightroute"])}}
        body["response"]["flightroute"]["origin"] = dict(airport("ATL", "KATL", "Atlanta"),
                                                        latitude=float("nan"), longitude="x")
        origin = parse_response(body)["route"]["origin"]
        self.assertEqual((origin["iata"], origin["lat"], origin["lon"]), ("ATL", None, None))


class ResolverTests(unittest.TestCase):
    def make(self, **kw):
        self.clock, self.get = Clock(), FakeGet(**kw)
        return RouteResolver(get=self.get, clock=self.clock, timeout=2)

    def test_hit_cached_six_hours(self):
        r = self.make()
        self.assertEqual(r.resolve_many(["DAL1432"])["DAL1432"]["flight"], "DL 1432")
        self.assertEqual(self.get.urls, ["https://api.adsbdb.com/v0/callsign/DAL1432"])
        r.resolve_many(["dal1432 "])
        self.assertEqual(len(self.get.urls), 1)
        self.clock.t += HIT_TTL - 1
        r.resolve_many(["DAL1432"])
        self.assertEqual(len(self.get.urls), 1)
        self.clock.t += 2
        r.resolve_many(["DAL1432"])
        self.assertEqual(len(self.get.urls), 2)

    def test_miss_cached_thirty_minutes(self):
        r = self.make(body={"response": "unknown callsign"})
        self.assertEqual(r.resolve_many(["N123AB"])["N123AB"], NO_ROUTE)
        r.resolve_many(["N123AB"])
        self.assertEqual(len(self.get.urls), 1)
        self.clock.t += MISS_TTL + 1
        r.resolve_many(["N123AB"])
        self.assertEqual(len(self.get.urls), 2)

    def test_404_is_miss(self):
        r = self.make(exc=HttpError("HTTP 404", status=404))
        r.resolve_many(["ABC1"])
        self.clock.t += 120
        r.resolve_many(["ABC1"])
        self.assertEqual(len(self.get.urls), 1)

    def test_network_error_retries_soon(self):
        r = self.make(exc=HttpError("down"))
        self.assertEqual(r.resolve_many(["ABC1"])["ABC1"], NO_ROUTE)
        r.resolve_many(["ABC1"])
        self.assertEqual(len(self.get.urls), 1)
        self.clock.t += 61
        r.resolve_many(["ABC1"])
        self.assertEqual(len(self.get.urls), 2)

    def test_cache_stays_bounded(self):
        r = self.make()
        for start in range(0, MAX_CACHE + 300, 50):
            r.resolve_many([f"TST{n}" for n in range(start, start + 50)])
            self.clock.t += 1
        self.assertLessEqual(len(r._cache), MAX_CACHE)
        # the most recent lookups survive and are still served from cache
        before = len(self.get.urls)
        r.resolve_many([f"TST{MAX_CACHE + 299}"])
        self.assertEqual(len(self.get.urls), before)

    def test_invalid_and_duplicate_callsigns(self):
        r = self.make()
        out = r.resolve_many([None, "", "A/../B", "DAL1432", "DAL1432"])
        self.assertEqual(list(out), ["DAL1432"])
        self.assertEqual(len(self.get.urls), 1)

    def test_timeout_does_not_block_and_no_duplicate_inflight(self):
        gate, calls = threading.Event(), []

        def slow(url):
            calls.append(url)
            gate.wait(5)
            return BODY

        r = RouteResolver(get=slow, clock=Clock(), timeout=0.2)
        self.assertEqual(r.resolve_many(["DAL1432"])["DAL1432"], NO_ROUTE)
        self.assertEqual(r.resolve_many(["DAL1432"])["DAL1432"], NO_ROUTE)
        self.assertEqual(len(calls), 1)
        gate.set()
        r._timeout = 2
        self.assertEqual(r.resolve_many(["DAL1432"])["DAL1432"]["flight"], "DL 1432")
        self.assertEqual(len(calls), 1)


if __name__ == "__main__":
    unittest.main()
