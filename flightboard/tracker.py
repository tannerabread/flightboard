"""Polling loop and API state assembly."""
import copy
import sys
import threading
import time

from . import location as location_mod
from .feed import Feed
from .iss import Iss
from .lookup import LookUp
from .follow import POLL_SECONDS as FOLLOW_SECONDS, Follow, progress_numbers, route_plausible
from .httpclient import HttpError
from .location import Location
from .ratelimit import RateLimiter
from .routes import RouteResolver
from .visitors import VisitorLog

MAX_OTHERS = 6
MIN_RANGE_MI, MAX_RANGE_MI = 1, 100  # what the "everything nearby" view may ask for
MAX_ALL = 150         # aircraft sent in `all`
ENRICH_ALL = 15       # route lookups are only made for the nearest aircraft
WANT_TTL = 300        # seconds a requested range keeps the bigger feed query going
STALE_AFTER = 60  # seconds an error state keeps serving the last good data


def clamp_range(value, default):
    """Parse a requested range in miles; invalid input gives `default`, otherwise 1..100."""
    try:
        v = float(value)
    except (TypeError, ValueError):
        return default
    if v != v or v in (float("inf"), float("-inf")):
        return default
    return _clean(min(MAX_RANGE_MI, max(MIN_RANGE_MI, round(v, 1))))


def _clean(n):
    return int(n) if float(n).is_integer() else n


def _route_fits(a):
    """True unless the looked-up route clearly does not fit where the plane is.

    adsbdb maps a callsign to a route, and airlines reuse flight numbers, so the route can be out of date
    (seen live: ASH4004 listed as SDF->IAD while flying IAH->GSP over Louisiana). The same rule as Follow:
    origin->plane->destination must not be much longer than origin->destination. Without coordinates the
    route is kept, because there is nothing to check it against.
    """
    r = a.get("route")
    if not r or not isinstance(r.get("origin"), dict) or not isinstance(r.get("destination"), dict):
        return True
    lat, lon = a.get("lat"), a.get("lon")
    if not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in (lat, lon)):
        return True
    nums = progress_numbers(r["origin"], r["destination"], a.get("lat"), a.get("lon"))
    return nums is None or route_plausible(nums)


class Tracker:
    def __init__(self, config, feed=None, routes=None, location=None, clock=time.time,
                 resolve_location=location_mod.resolve, follow=None, follow_path=None):
        self.config = config
        self.limiter = RateLimiter(1.0)   # shared by every call to the aircraft feed
        self.feed = feed or Feed(limiter=self.limiter)
        self.routes = routes or RouteResolver()
        self.location = location or Location()
        self._clock = clock
        self._resolve_location = resolve_location
        self.visitors = VisitorLog(clock=clock)
        self.iss = Iss(clock=clock)
        self.lookup = LookUp(clock=clock)
        self.follow = follow or Follow(path=follow_path, limiter=self.limiter, routes=self.routes, clock=clock)
        self._lock = threading.Lock()
        self._updated = None
        self._closest = None
        self._others = []
        self._all = []
        self._all_range = None
        self._want = None   # (range_mi, requested_at) from the latest api/state?range=
        self._error = None  # message of the latest failed poll, None if last poll ok
        self._stop = threading.Event()
        self._threads = []

    # -- polling ---------------------------------------------------------
    def _enrich(self, aircraft):
        """Attach route/flight/airline to copies of the aircraft that have callsigns."""
        found = self.routes.resolve_many([a["callsign"] for a in aircraft if a["callsign"]])
        out = []
        for a in aircraft:
            a = dict(a)
            info = found.get((a["callsign"] or "").upper())
            if info:
                a["route"], a["flight"], a["airline"] = info["route"], info["flight"], info["airline"]
                if not _route_fits(a):
                    a["route"] = None   # adsbdb's route for this callsign is stale or wrong for this plane
            out.append(a)
        return out

    def poll_once(self):
        loc = self.location.get()
        if loc is None:
            return
        lat, lon, _ = loc
        fetch_range = self._fetch_range()
        try:
            found = self.feed.fetch(lat, lon, fetch_range, self.config.min_altitude_ft)
        except (HttpError, ValueError) as e:
            with self._lock:
                self._error = f"Aircraft data unavailable ({e})"
            return
        except Exception as e:  # never let the loop die
            with self._lock:
                self._error = f"Unexpected error ({type(e).__name__})"
            return
        base = self.config.range_mi
        near = [a for a in found if a["distance_mi"] <= base + 0.5] if fetch_range > base else found
        shown = self._enrich(found[:ENRICH_ALL])
        by_id = {a["id"]: a for a in shown}
        near = [by_id.get(a["id"], a) for a in near]
        self.visitors.observe(near, enrich=self._enrich)   # counts only; see visitors.py
        self.lookup.update(found, enrich=self._enrich)      # ids stay in memory as salted digests
        with self._lock:
            self._updated = int(self._clock())
            self._closest = near[0] if near else None
            self._others = near[1:1 + MAX_OTHERS]
            self._all = [by_id.get(a["id"], a) for a in found[:MAX_ALL]]
            self._all_range = fetch_range
            self._error = None

    def _fetch_range(self):
        """Feed radius: the configured range, or more while a client has asked for a bigger one."""
        with self._lock:
            want = self._want
        if want and self._clock() - want[1] <= WANT_TTL:
            return max(self.config.range_mi, want[0])
        return self.config.range_mi

    def _poll_loop(self):
        while not self._stop.is_set():
            if self.location.get() is None:
                self._stop.wait(1)
                continue
            try:
                self.poll_once()
            except Exception as e:
                print(f"flightboard: poll failed: {type(e).__name__}", file=sys.stderr)
            self._stop.wait(self.config.poll_seconds)

    def _follow_loop(self):
        while not self._stop.is_set():
            try:
                self.follow.poll_once()
            except Exception as e:
                print(f"flightboard: follow poll failed: {type(e).__name__}", file=sys.stderr)
            self.follow.wake.wait(FOLLOW_SECONDS)   # a new flight wakes the loop at once
            self.follow.wake.clear()

    def _home(self):
        loc = self.location.get()
        return (loc[0], loc[1]) if loc else None

    def start(self):
        for target in (lambda: self._resolve_location(self.config, self.location, stop=self._stop),
                       self._poll_loop, self._follow_loop, lambda: self.iss.run(self._home, self._stop)):
            t = threading.Thread(target=target, daemon=True)
            t.start()
            self._threads.append(t)

    def stop(self):
        self._stop.set()
        self.follow.wake.set()

    # -- state -----------------------------------------------------------
    def snapshot(self, range_mi=None):
        now = int(self._clock())
        want = clamp_range(range_mi, None) if range_mi is not None else None
        if want is not None:
            with self._lock:
                self._want = (want, self._clock())
        loc = self.location.get()
        with self._lock:
            updated, error = self._updated, self._error
            closest, others = self._closest, self._others
            all_ac, all_range = self._all, self._all_range
        shown_range = want if want is not None else _clean(self.config.range_mi)
        state = {
            "updated": updated,
            "now": now,
            "status": "ok",
            "message": None,
            "location_source": loc[2] if loc else None,
            "range_mi": _clean(self.config.range_mi),
            "closest": None,
            "others": [],
            "all": [],
            "all_range_mi": shown_range,
            "visitor": self.visitors.snapshot(),
            "follow": self.follow.snapshot(),
            "iss": self.iss.snapshot(self._home()),
            "alert": self._alert(),
        }
        if loc is None:
            state["status"] = "starting"
            state["message"] = "Finding your location…"
            return state
        if error is not None:
            state["status"] = "error"
            state["message"] = error
            if updated is not None and now - updated <= STALE_AFTER:
                state["closest"], state["others"] = copy.deepcopy(closest), copy.deepcopy(others)
                state["all"] = self._within(all_ac, shown_range)
            return state
        if updated is None:
            state["status"] = "starting"
            state["message"] = "Waiting for the first aircraft update…"
            return state
        if closest is None:
            state["status"] = "no_aircraft"
            state["message"] = f"No aircraft within {state['range_mi']} miles"
            return state
        state["closest"], state["others"] = copy.deepcopy(closest), copy.deepcopy(others)
        state["all"] = self._within(all_ac, shown_range)
        # until the bigger query has run, the list only covers what was fetched
        state["all_range_mi"] = min(shown_range, _clean(all_range)) if all_range else shown_range
        return state

    def _alert(self):
        """The full-screen takeover, if any. The space station wins over a plane."""
        return self.iss.alert(self._home()) or self.lookup.current()

    @staticmethod
    def _within(aircraft, range_mi):
        return [copy.deepcopy(a) for a in aircraft if a["distance_mi"] <= range_mi][:MAX_ALL]
