import calendar
import json
import math
import unittest

from flightboard import iss


def utc(y, m, d, hh=0, mm=0):
    return calendar.timegm((y, m, d, hh, mm, 0))


class Clock:
    t = utc(2025, 6, 1, 12, 0)

    def __call__(self):
        return self.t


class GeometryTests(unittest.TestCase):
    def test_directly_overhead(self):
        el, _ = iss.elevation_azimuth(40.0, -100.0, 40.0, -100.0, 420)
        self.assertEqual(el, 90.0)

    def test_horizon_distance_for_400_km(self):
        # the horizon is acos(R / (R + h)) of arc away: about 19.8 degrees (2,200 km) for a 400 km orbit
        gamma = math.degrees(math.acos(iss.EARTH_KM / (iss.EARTH_KM + 400)))
        lat = gamma  # due north along a meridian from the equator
        el, az = iss.elevation_azimuth(0.0, 0.0, lat, 0.0, 400)
        self.assertAlmostEqual(el, 0.0, delta=0.05)
        self.assertAlmostEqual(az, 0.0, delta=0.01)

    def test_known_elevation_and_azimuth(self):
        # 5 degrees of arc east of the equator point, 400 km up: elevation ~ 32.4 degrees, due east
        el, az = iss.elevation_azimuth(0.0, 0.0, 0.0, 5.0, 400)
        want = math.degrees(math.atan2(math.cos(math.radians(5)) - 6371 / 6771, math.sin(math.radians(5))))
        self.assertAlmostEqual(el, want, places=6)
        self.assertAlmostEqual(el, 32.4, delta=0.2)
        self.assertAlmostEqual(az, 90.0, delta=0.01)

    def test_below_horizon_is_negative(self):
        el, _ = iss.elevation_azimuth(0.0, 0.0, 0.0, 90.0, 400)
        self.assertAlmostEqual(el, -43.3, delta=0.2)

    def test_distance_miles(self):
        self.assertAlmostEqual(iss.ground_distance_mi(0, 0, 0, 1), 69.1, delta=0.3)


class SunTests(unittest.TestCase):
    def test_equinox_noon_on_the_equator(self):
        self.assertGreater(iss.sun_elevation(0.0, 0.0, utc(2024, 3, 20, 12, 7)), 88.5)

    def test_midnight_is_far_below(self):
        self.assertLess(iss.sun_elevation(0.0, 0.0, utc(2024, 3, 20, 0, 7)), -85)

    def test_solstice_noon_at_tropic(self):
        self.assertGreater(iss.sun_elevation(23.44, 0.0, utc(2024, 6, 20, 12, 0)), 88)

    def test_midday_in_atlanta_in_december(self):
        # solar noon in Atlanta (-84.4) is about 17:30 UTC; the sun is ~33 degrees up at the winter solstice
        el = iss.sun_elevation(33.64, -84.43, utc(2024, 12, 21, 17, 30))
        self.assertAlmostEqual(el, 90 - 33.64 - 23.44, delta=0.8)

    def test_polar_night_and_midnight_sun(self):
        self.assertLess(iss.sun_elevation(80.0, 0.0, utc(2024, 12, 21, 12, 0)), -5)
        self.assertGreater(iss.sun_elevation(80.0, 0.0, utc(2024, 6, 21, 0, 0)), 10)

    def test_civil_twilight_boundary_near_sunset(self):
        before = iss.sun_elevation(51.5, 0.0, utc(2024, 3, 20, 18, 0))
        after = iss.sun_elevation(51.5, 0.0, utc(2024, 3, 20, 19, 0))
        self.assertGreater(before, after)
        self.assertLess(after, -6)


def samp(t, el, lit=True, dark=True, az=270):
    return {"t": t, "lat": 0, "lon": 0, "alt_km": 400, "el": el, "az": az, "lit": lit, "dark": dark}


class PassTests(unittest.TestCase):
    def test_groups_runs_above_ten_degrees(self):
        els = [-5, 5, 12, 30, 55, 31, 14, 8, -2, 4, 11, 20, 11, 3]
        samples = [samp(1000 + 60 * i, e, az=200 + i * 10) for i, e in enumerate(els)]
        passes = iss.find_passes(samples)
        self.assertEqual(len(passes), 2)
        p = passes[0]
        self.assertEqual((p["start"], p["end"], p["max_elevation"], p["max_time"]), (1000 + 120, 1000 + 360, 55, 1000 + 240))
        self.assertEqual((p["from_deg"], p["to_deg"]), (220, 260))
        self.assertEqual(p["from"], "SW")
        self.assertEqual(passes[1]["max_elevation"], 20)

    def test_visible_needs_sunlit_iss_and_dark_sky(self):
        run = [samp(60 * i, 40) for i in range(3)]
        self.assertTrue(iss.find_passes(run)[0]["visible"])
        self.assertFalse(iss.find_passes([samp(60 * i, 40, lit=False) for i in range(3)])[0]["visible"])   # in earth's shadow
        self.assertFalse(iss.find_passes([samp(60 * i, 40, dark=False) for i in range(3)])[0]["visible"])  # sky too bright
        mixed = [samp(0, 40, lit=True, dark=False), samp(60, 40, lit=True, dark=True)]
        self.assertTrue(iss.find_passes(mixed)[0]["visible"])

    def test_gap_in_samples_splits_a_pass(self):
        passes = iss.find_passes([samp(0, 30), samp(60, 30), samp(1000, 30), samp(1060, 30)])
        self.assertEqual(len(passes), 2)

    def test_nothing_above_ten(self):
        self.assertEqual(iss.find_passes([samp(60 * i, 9.9) for i in range(5)]), [])

    def test_public_pass_hides_path(self):
        p = iss.find_passes([samp(0, 30), samp(60, 40)])[0]
        self.assertIn("path", p)
        self.assertNotIn("path", iss.public_pass(p))


HOME = (33.64, -84.43)


def fake_position(home, t, el_wanted):
    """A position record whose elevation from home is el_wanted (due north of home, 400 km up)."""
    lo, hi = 0.0, 20.0
    for _ in range(60):
        mid = (lo + hi) / 2
        e, _ = iss.elevation_azimuth(home[0], home[1], home[0] + mid, home[1], 400)
        lo, hi = (mid, hi) if e > el_wanted else (lo, mid)
    return {"latitude": home[0] + lo, "longitude": home[1] + 0.0, "altitude": 400.0, "timestamp": t, "visibility": "daylight"}


class IssClassTests(unittest.TestCase):
    def make(self):
        self.clock = Clock()
        self.urls = []
        self.waits = []

        class L:
            def wait(s):
                self.waits.append(1)

        def get(url):
            self.urls.append(url)
            if "/positions?" in url:
                stamps = [int(x) for x in url.split("timestamps=")[1].split("&")[0].split(",")]
                # a pass whose elevation peaks 20 minutes from "now"
                out = []
                for t in stamps:
                    d = abs(t - (self.clock.t + 1200))
                    out.append(fake_position(HOME, t, 60 - d / 30 if d < 1800 else -30))
                return out
            return {"latitude": 45.0, "longitude": -80.12, "altitude": 410.0, "velocity": 27600.0, "visibility": "daylight"}

        return iss.Iss(get=get, clock=self.clock, limiter=L())

    def test_requests_are_batched_by_ten_and_only_carry_timestamps(self):
        s = self.make()
        s.refresh_predictions(HOME)
        allcalls = [u for u in self.urls if "/positions?" in u]
        calls = [u for u in allcalls if u.split("timestamps=")[1].split("&")[0].split(",")[1:2] and
                 int(u.split("timestamps=")[1].split(",")[1]) - int(u.split("timestamps=")[1].split(",")[0]) == iss.STEP]
        self.assertEqual(len(calls), math.ceil((iss.HORIZON + 600) / iss.STEP / iss.BATCH))
        calls = allcalls
        for u in calls:
            self.assertLessEqual(len(u.split("timestamps=")[1].split("&")[0].split(",")), 10)
            self.assertNotIn("33.64", u)
            self.assertNotIn("84.43", u)
        self.assertEqual(len(self.waits), len(calls))   # every call went through the limiter

    def test_refinement_finds_the_true_peak_and_edges(self):
        s = self.make()
        peak_t = self.clock.t + 1219             # between 60 s grid points
        sharp = lambda t: 88 - abs(t - peak_t) * 0.34   # a high pass: 88 deg at the top, ~10 deg at +-230 s

        def get(url):
            self.urls.append(url)
            stamps = [int(x) for x in url.split("timestamps=")[1].split("&")[0].split(",")]
            return [fake_position(HOME, t, sharp(t) if abs(t - peak_t) < 400 else -30) for t in stamps]

        s._get = get
        s.refresh_predictions(HOME)
        p = s.snapshot(HOME)["next"]
        self.assertGreaterEqual(p["max_elevation"], 87)            # the 60 s samples alone give ~80
        self.assertAlmostEqual(p["max_time"], peak_t, delta=7)
        self.assertAlmostEqual(p["start"], peak_t - 230, delta=8)
        self.assertAlmostEqual(p["end"], peak_t + 230, delta=8)
        refine = [u for u in self.urls if "/positions?" in u and len(u.split("timestamps=")[1].split("&")[0].split(",")) == 10
                  and int(u.split("timestamps=")[1].split(",")[1]) - int(u.split("timestamps=")[1].split(",")[0]) == 12]
        self.assertEqual(len(refine), 3)                            # peak, start, end

    def test_start_refined_when_rise_is_between_last_below_and_first_above_sample(self):
        s = self.make()
        cross = self.clock.t + 1203 - 0          # rises through 10 deg here, 57 s before the first 60 s sample above it
        peak_t = cross + 240
        prof = lambda t: 10 + (t - cross) * 0.3 if t < peak_t else 10 + (2 * peak_t - cross - t) * 0.3

        def get(url):
            stamps = [int(x) for x in url.split("timestamps=")[1].split("&")[0].split(",")]
            return [fake_position(HOME, t, prof(t) if abs(t - peak_t) < 260 else -30) for t in stamps]

        s._get = get
        s.refresh_predictions(HOME)
        p = s.snapshot(HOME)["next"]
        self.assertAlmostEqual(p["start"], cross, delta=8)
        self.assertAlmostEqual(p["end"], 2 * peak_t - cross, delta=8)

    def test_refinement_failure_keeps_coarse_pass(self):
        s = self.make()
        orig = s._get

        def get(url):
            if "timestamps=" in url and int(url.split("timestamps=")[1].split(",")[1]) - int(url.split("timestamps=")[1].split(",")[0]) == 12:
                raise iss.HttpError("HTTP 500", status=500)
            return orig(url)

        s._get = get
        s.refresh_predictions(HOME)
        self.assertEqual(len(s.snapshot(HOME)["passes"]), 1)

    def test_snapshot_and_next_pass(self):
        s = self.make()
        s.refresh_predictions(HOME)
        s.poll_live(HOME)
        snap = s.snapshot(HOME)
        self.assertEqual(len(snap["passes"]), 1)
        p = snap["next"]
        self.assertAlmostEqual(p["max_time"], self.clock.t + 1200, delta=60)
        self.assertGreaterEqual(p["max_elevation"], 55)
        self.assertIn(snap["live"]["direction"], ("N", "NNE", "NE"))
        self.assertIsNotNone(snap["live"]["distance_mi"])
        self.assertNotIn("path", p)
        text = json.dumps(snap)
        self.assertNotIn("33.64", text)
        self.assertNotIn("-84.43\"", text.replace("-84.4,", ""))

    def test_alert_window(self):
        s = self.make()
        s.refresh_predictions(HOME)
        p = s.snapshot(HOME)["next"]
        self.clock.t = p["start"] - 90
        self.assertIsNone(s.alert(HOME))
        self.clock.t = p["start"] - 50
        a = s.alert(HOME)
        self.assertEqual((a["kind"], a["until"], a["from"]), ("iss", p["end"], p["from"]))
        self.assertEqual(a["key"], f"iss-{p['start']}")
        self.assertLessEqual(a["elevation_deg"], 10)  # about to rise
        self.clock.t = p["max_time"]
        a = s.alert(HOME)
        self.assertGreater(a["elevation_deg"], 50)
        self.clock.t = p["end"] + 1
        self.assertIsNone(s.alert(HOME))

    def test_no_home_no_alert(self):
        self.assertIsNone(self.make().alert(None))

    def test_bad_responses(self):
        s = iss.Iss(get=lambda u: {"latitude": "x"}, clock=Clock())
        with self.assertRaises(ValueError):
            s.poll_live(HOME)
        s = iss.Iss(get=lambda u: {"oops": 1}, clock=Clock(), limiter=type("L", (), {"wait": lambda self: None})())
        with self.assertRaises(ValueError):
            s.refresh_predictions(HOME)

    def test_refresh_schedule(self):
        s = self.make()
        self.assertTrue(s.needs_refresh())
        s.refresh_predictions(HOME)
        self.assertFalse(s.needs_refresh())
        self.clock.t += iss.REFRESH
        self.assertTrue(s.needs_refresh())
