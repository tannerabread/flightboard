# flightboard

Backend for a home flight display (built for a Raspberry Pi 5 with a 7" 1024x600
touchscreen). It tracks the aircraft currently closest to home, looks up its
route, and serves everything as JSON plus a static web UI from `web/`.

Python 3.11+, standard library only. No `pip install` needed.

Data sources: [adsb.lol](https://api.adsb.lol) (aircraft), [adsbdb](https://api.adsbdb.com)
(route by callsign only), and [ipwho.is](https://ipwho.is) (location by IP, only
when no coordinates are configured).

## Run

    cp config.example.json config.json   # then edit; config.json is git-ignored
    python3 server.py [--port 8080] [--host 127.0.0.1] [--config config.json]

Port precedence: `--port`, then the `PORT` env var, then `port` in the config.
A missing config file means all defaults (location by IP).

Tests: `python3 -m unittest discover -s tests -v`

## Config keys

| key | default | meaning |
| --- | --- | --- |
| `latitude`, `longitude` | `null` | Home position. If both are set they are used; otherwise the location is looked up by IP once at startup (retrying with backoff). |
| `range_mi` | `25` | Search radius, statute miles. |
| `min_altitude_ft` | `500` | Ignore aircraft below this altitude. Aircraft on the ground are always ignored. |
| `poll_seconds` | `10` | Seconds between adsb.lol polls. |
| `port` | `8080` | Listen port. |

## API

`GET api/state` (relative URL, `Cache-Control: no-store`):

    {"updated": unix|null, "now": unix, "status": "ok|no_aircraft|starting|error",
     "message": str|null, "location_source": "config|ip|null", "range_mi": 25,
     "closest": Aircraft|null, "others": [Aircraft, ...]}   // others: max 6

An Aircraft has `id`, `callsign`, `flight`, `airline`, `type_code`, `type_name`,
`category` (narrow, wide, regional, turboprop, bizjet, light, heli, other),
`altitude_ft`, `speed_kt`, `heading_deg`, `heading_compass`, `vertical`
(climbing/descending/level), `distance_mi`, `bearing_deg`, `bearing_compass`,
`lat`, `lon` and `route` (`origin`/`destination` with `iata`, `icao`, `name`,
`city`, `country`, `lat`, `lon`; or null). On `error`, the last good aircraft
are served for 60 seconds and then dropped.

The home position is never included in the API.

## Reverse proxy

If the proxy sends `X-Forwarded-Prefix` (e.g. `/chat/widgets/flightboard`) and
the request path starts with it, the prefix is stripped before routing, so both
prefix-stripping and non-stripping proxies work. Pages use relative URLs only.

## Privacy

Aircraft hex ids and registrations are never logged or persisted, and the
adsbdb `/aircraft/` endpoint (registered-owner data) is never called. Route
lookups are cached in memory only. Only the `/callsign/` endpoint is used.
