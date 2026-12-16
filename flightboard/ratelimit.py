"""A tiny shared limiter so every call to the aircraft feed stays under 1 request/second."""
import threading
import time


class RateLimiter:
    """wait() blocks until at least `interval` seconds after the previous caller was released.

    Thread-safe; callers are released one at a time, in arrival order.
    """

    def __init__(self, interval=1.0, clock=time.monotonic, sleep=time.sleep):
        self.interval = interval
        self._clock = clock
        self._sleep = sleep
        self._lock = threading.Lock()
        self._next = None

    def wait(self):
        with self._lock:
            now = self._clock()
            if self._next is not None and self._next > now:
                self._sleep(self._next - now)
                now = self._next
            self._next = now + self.interval
