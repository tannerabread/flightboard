"""Tiny JSON-over-HTTP client built on urllib; injectable for tests."""
import json
import urllib.error
import urllib.request

from .config import HTTP_TIMEOUT, USER_AGENT


class HttpError(Exception):
    """Network failure, bad status, or undecodable body."""

    def __init__(self, message, status=None):
        super().__init__(message)
        self.status = status


def get_json(url, timeout=HTTP_TIMEOUT):
    """GET url and return parsed JSON. Raises HttpError on any failure.

    Non-2xx responses raise HttpError with .status set (callers may still care
    about e.g. 404 meaning "unknown").
    """
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read(2_000_000)
    except urllib.error.HTTPError as e:
        raise HttpError(f"HTTP {e.code}", status=e.code) from None
    except (urllib.error.URLError, OSError, ValueError) as e:
        raise HttpError(f"network error: {type(e).__name__}") from None
    try:
        return json.loads(body)
    except ValueError:
        raise HttpError("invalid JSON") from None
