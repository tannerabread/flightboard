"""Polling loop and API state assembly."""
import copy
import sys
import threading
import time

from . import location as location_mod
from .feed import Feed
from .httpclient import HttpError
from .location import Location
from .routes import RouteResolver

MAX_OTHERS = 6
STALE_AFTER = 60  # seconds an error state keeps serving the last good data


def _clean(n):
    return int(n) if float(n).is_integer() else n


class Tracker:
    def __init__(self, config, feed=None, routes=None, location=None, clock=time.time,
                 resolve_location=location_mod.resolve):
        self.config = config
        self.feed = feed or Feed()
        self.routes = routes or RouteResolver()
        self.location = location or Location()
        self._clock = clock
        self._resolve_location = resolve_location
        self._lock = threading.Lock()
        self._updated = None
        self._closest = None
        self._others = []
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
            out.append(a)
        return out

    def poll_once(self):
        loc = self.location.get()
        if loc is None:
            return
        lat, lon, _ = loc
        try:
            found = self.feed.fetch(lat, lon, self.config.range_mi, self.config.min_altitude_ft)
        except (HttpError, ValueError) as e:
            with self._lock:
                self._error = f"Aircraft data unavailable ({e})"
            return
        except Exception as e:  # never let the loop die
            with self._lock:
                self._error = f"Unexpected error ({type(e).__name__})"
            return
        shown = self._enrich(found[:1 + MAX_OTHERS])
        with self._lock:
            self._updated = int(self._clock())
            self._closest = shown[0] if shown else None
            self._others = shown[1:]
            self._error = None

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

    def start(self):
        for target in (lambda: self._resolve_location(self.config, self.location, stop=self._stop),
                       self._poll_loop):
            t = threading.Thread(target=target, daemon=True)
            t.start()
            self._threads.append(t)

    def stop(self):
        self._stop.set()

    # -- state -----------------------------------------------------------
    def snapshot(self):
        now = int(self._clock())
        loc = self.location.get()
        with self._lock:
            updated, error = self._updated, self._error
            closest, others = self._closest, self._others
        state = {
            "updated": updated,
            "now": now,
            "status": "ok",
            "message": None,
            "location_source": loc[2] if loc else None,
            "range_mi": _clean(self.config.range_mi),
            "closest": None,
            "others": [],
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
        return state
