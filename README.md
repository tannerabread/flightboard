# flightboard

Backend for a home flight display (built for a Raspberry Pi 5 with a 7" 1024x600
touchscreen). It tracks the aircraft currently closest to home, looks up its
route, and serves everything as JSON plus a static web UI from `web/`.

Python 3.11+, standard library only. No `pip install` needed.

Data sources:

- [adsb.fi open data](https://github.com/adsbfi/opendata): aircraft around home, and one flight by callsign when you follow it (personal, non-commercial use; at most 1 request/second, enforced by a shared limiter).
- [adsbdb](https://api.adsbdb.com): the route for a callsign (`/v0/callsign/`) and, for following a flight, the ICAO code of an airline from its IATA code (`/v0/airline/`). The `/aircraft/` endpoint is never called.
- [wheretheiss.at](https://wheretheiss.at/w/developer): the live position of the International Space Station and its predicted positions (ISS only; only timestamps are sent).
- [ipwho.is](https://ipwho.is): location by IP, only when no coordinates are configured.

## Run

    cp config.example.json config.json   # then edit; config.json is git-ignored
    python3 server.py [--port 8080] [--host 127.0.0.1] [--config config.json]

Port precedence: `--port`, then the `PORT` env var, then `port` in the config.
A missing config file means all defaults (location by IP).

Tests: `python3 -m unittest discover -s tests -v`, plus `node --test tests/cube-lab/*.test.mjs` for the vendored Cube Lab modules (any recent Node; no packages to install)

## Config keys

| key | default | meaning |
| --- | --- | --- |
| `latitude`, `longitude` | `null` | Home position. If both are set they are used; otherwise the location is looked up by IP once at startup (retrying with backoff). |
| `range_mi` | `25` | Search radius, statute miles. |
| `min_altitude_ft` | `500` | Ignore aircraft below this altitude. Aircraft on the ground are always ignored. |
| `poll_seconds` | `10` | Seconds between aircraft polls (adsb.fi allows 1 request/second). |
| `port` | `8080` | Listen port. |

`follow.json` (flight number and start time of the flight being followed) is written next to the config file; it is git-ignored.

## API

`GET api/state` (relative URL, `Cache-Control: no-store`). Optional `?range=N` (miles, clamped 1..100) widens the
aircraft query for the next 5 minutes and sets the radius of `all`:

    {"updated": unix|null, "now": unix, "status": "ok|no_aircraft|starting|error",
     "message": str|null, "location_source": "config|ip|null", "range_mi": 25,
     "closest": Aircraft|null, "others": [Aircraft, ...],      // others: max 6, within range_mi
     "all": [Aircraft, ...], "all_range_mi": 25,               // everything within the requested range, nearest first (max 150)
     "visitor": {"latest": Visit|null, "counts": [...], "total": n, "watch": [...]},
     "follow": Follow|null, "iss": Iss, "alert": Alert|null}

An Aircraft has `id`, `callsign`, `flight`, `airline`, `type_code`, `type_name`,
`category` (narrow, wide, regional, turboprop, bizjet, light, heli, other),
`altitude_ft`, `speed_kt`, `heading_deg`, `heading_compass`, `vertical`
(climbing/descending/level), `distance_mi`, `bearing_deg`, `bearing_compass`,
`lat`, `lon`, `military` and `route` (`origin`/`destination` with `iata`, `icao`, `name`,
`city`, `country`, `lat`, `lon`; or null). Routes are looked up for the nearest 15 aircraft only.
On `error`, the last good aircraft are served for 60 seconds and then dropped.

- `visitor`: today's rare, military and helicopter sightings (counts per type, the latest one with `facts`).
- `POST api/follow {"flight": "DL 1432"}` starts following a flight, `DELETE api/follow` stops. `follow` in the state has `status`
  (searching, tracking, unknown_airline, error), `stage` (not_seen, not_airborne, climbing, cruising, descending, low),
  `progress` (0..1), `flown_mi`, `to_go_mi`, `eta` (unix, an estimate: remaining distance / ground speed + 15 min for the approach) and the route.
- `iss`: live position, distance/elevation/direction from home, the next passes (elevation above 10 degrees; `visible` means the station is sunlit while
  the sun at home is more than 6 degrees below the horizon).
- `alert`: a full-screen takeover, if any. `kind` is `lookup` (an aircraft below 15,000 ft predicted to pass within 1 mile of home in the next
  60 s) or `iss` (from 1 minute before a pass until it ends; wins over `lookup`).

The home position is never included in the API.

## Web UI

`web/` is plain HTML, CSS and JavaScript: no framework, no build step, nothing loaded from the
network (system fonts only; every request is a relative URL, so it works behind a path prefix).
It draws a fixed 1024x600 stage that is scaled to fit the window (letterboxed on black), and polls
`api/state` every 5 seconds. It never needs a reload: if the server stops answering it keeps the
last aircraft on screen with a small "reconnecting" mark (for up to 90 s), then shows a plain
message, and keeps retrying.

### Views and themes

Seven **views**, in swipe order; every view exists in all four **themes** (mock-ups in `docs/mockups/`):

1. **Closest**: the nearest aircraft (flight, route, a side drawing of the aircraft, map).
2. **Everything nearby**: every aircraft in range, nearest first (about 10 rows) plus a map or scope; 10 / 25 / 50 mile selector.
3. **Sky profile**: side-on cross-section (east-west offset against altitude), highest/lowest and climbing/descending counts.
4. **Special visitor**: the latest rare, military or helicopter visitor of today with fact tiles, or "no special visitors yet today".
5. **Follow a flight**: type a flight number on the on-screen keypad; progress, stage, estimated landing and a route map. Stop with "Stop following".
6. **Space station**: live position on a world map, distance from home, the next passes.
7. **Cube corner**: Rubik's cube pages, chosen with the tabs in the header. BEGINNER, OLL and PLL are the quick-reference pages (data in `web/js/cube-data.js`). **LAB** is a trainer built from [Cube Lab](CREDITS.md): a 3D cube you can drag and pinch (or an unfolded flat map, or both) that plays an algorithm move by move, a set picker (beginner method, 2-look OLL and PLL, full OLL and PLL, F2L) with a case list, each algorithm split into named pattern blocks (tap a block name for what it is, tap a move to jump to it), and a **Scramble** button that starts from solved and applies 22 random moves, followed by a move pad with undo. It loads on first use from `web/cube-lab/`; the last set, case and view are remembered in `localStorage` (`flightboard.cubelab.*`).

Themes: **splitflap** (airport flap board), **card** (modern card), **radar** (scope) and **ace** (default, Flying Ace: cream and sky-blue comic panels; speed in mph).

Navigation: **swipe left/right** (or arrow keys) changes the view; the small button in the bottom-right corner (or the `t` key) cycles the theme.
Dots show the view for a moment after a change. Both choices, the mile selector and the cube page are remembered in `localStorage`.

**Takeovers:** "LOOK UP!" covers whatever is showing when a low aircraft is about to pass overhead, or when the space station is passing. It shows the
direction to look, the elevation angle, a countdown, a sky dome and a side view; it returns by itself afterwards, or on a tap.

URL parameters:

| parameter | effect |
| --- | --- |
| `?theme=splitflap\|card\|radar\|ace` | start on that theme (not remembered until you switch) |
| `?view=closest\|nearby\|profile\|visitor\|follow\|iss\|cube` | start on that view |
| `?demo=1` | use built-in synthetic data instead of the API; the Closest sample rotates every ~8 s: a 737 ATL-SEA, a transpacific 777 over the antimeridian, a private light aircraft with no route/airline/flight, a helicopter with no callsign, the "skies are quiet" screen, and a few more. All other views have demo data too |
| `?demo=1&hold=N` | freeze on demo sample N (0-8), for screenshots (samples 4 and 8 show the empty states) |
| `?demo=1&follow=1` | show the follow view as if DL 1432 were being followed (typing a flight on the keypad does the same) |
| `?demo=1&alert=lookup\|iss` | start a Look up takeover 40 s from overhead |

Notes:

- The route map is drawn from `web/land.json`, a simplified copy of Natural Earth 1:110m land
  (public domain, <https://www.naturalearthdata.com>), converted by `tools/make_land.py`.
- Aircraft pictures: the Closest page (every theme) and Special visitor (except the radar theme) show original side drawings (`web/js/profiles.js`, one per aircraft family, matched by ICAO type code, with a generic drawing per category for anything else). Maps, the radar scope and Sky profile use the top-down vector shapes from tar1090 (chosen per ICAO type, then by type class and the ADS-B emitter category). No photo or owner lookups are made.
- The clock shows the browser's local time, so set the Pi's timezone (see below).

## Reverse proxy

If the proxy sends `X-Forwarded-Prefix` (e.g. `/chat/widgets/flightboard`) and
the request path starts with it, the prefix is stripped before routing, so both
prefix-stripping and non-stripping proxies work. Pages use relative URLs only.

## Privacy

Aircraft hex ids and registrations are never logged or persisted, and the
adsbdb `/aircraft/` endpoint (registered-owner data) is never called. Route
lookups are cached in memory only; only the `/callsign/` and `/airline/` endpoints are used.

- The home location is sent to exactly one place: the aircraft feed URL (adsb.fi). It is not in the API, and not sent to wheretheiss.at
  (which only receives timestamps) or adsbdb. The sun position and the space station's elevation/azimuth are computed locally.
- Special visitors are counted per type in memory for the current day. To avoid counting the same aircraft twice, and for the Look up alert's
  "once per aircraft" rule, a one-way digest salted with a random per-process value is kept in memory; it is never written to disk or logged and is not in the API.
- Following a flight stores only the flight number and the start time in `follow.json`. The followed aircraft's hex id and registration are not kept.

## Setting up the Pi

> **These steps are untested on real hardware.** They were written for Raspberry Pi OS
> (Bookworm or Trixie, labwc/Wayland desktop) and a 1024x600 touchscreen, but have only been
> checked for syntax. Expect to adjust something. The web page itself was checked in a headless
> desktop Chromium at 1024x600.

Replace `pi` below if your user has a different name. Everything runs as that normal user.

1. **Install the browser and curl** (Python 3 is already there):

        sudo apt update && sudo apt install -y chromium curl

   (On Bookworm the package may be called `chromium-browser`; the kiosk script copes with both.)

2. **Copy this folder to the Pi**, e.g. `git clone <repo-url> ~/flightboard` or copy it over with
   `scp -r`. The rest assumes it is at `~/flightboard`.

3. **Set the home location.** Create `~/flightboard/config.json` (it is git-ignored, so your
   address stays off GitHub):

        cat > ~/flightboard/config.json <<'JSON'
        {"latitude": 33.6407, "longitude": -84.4277, "range_mi": 25}
        JSON

   Put your own coordinates in: on a map site, right-click your house and copy the two numbers
   (latitude first, west longitudes are negative). Without coordinates the server falls back to
   locating the Pi by its IP address, which is only accurate to the nearest town.

4. **Set the timezone** so the clock is right: `sudo raspi-config` -> Localisation Options ->
   Timezone.

5. **Install and start the server** as a systemd service:

        cd ~/flightboard
        sed "s|__USER__|$USER|g; s|__DIR__|$PWD|g" pi/flightboard.service | sudo tee /etc/systemd/system/flightboard.service >/dev/null
        sudo systemctl daemon-reload
        sudo systemctl enable --now flightboard
        curl -s http://127.0.0.1:8080/api/state    # should print JSON

6. **Start the kiosk browser at login.** The desktop (labwc) runs `~/.config/labwc/autostart`
   at login; make sure the Pi is set to log in automatically (`sudo raspi-config` -> System
   Options -> Boot / Auto Login -> Desktop Autologin):

        chmod +x ~/flightboard/pi/kiosk.sh
        mkdir -p ~/.config/labwc
        echo "$HOME/flightboard/pi/kiosk.sh &" >> ~/.config/labwc/autostart

   The script waits for the server to answer, then opens the page full-screen in Chromium kiosk
   mode (no address bar, no error dialogs or infobars) and restarts the browser if it ever quits.

7. **Turn off screen blanking:** `sudo raspi-config nonint do_blanking 1` (or Display Options ->
   Screen Blanking -> No).

8. **Reboot** (`sudo reboot`). The board should appear by itself after about a minute.

Handy commands: `journalctl -u flightboard -f` (server log), `sudo systemctl restart flightboard`,
`pkill -f flightboard-chromium` (close the browser; the script reopens it - to stop it for good,
`pkill -f kiosk.sh` first, or press Alt+F4). Use a phone or laptop on the same network with
`ssh pi@<pi-address>` for these. To change the port, edit `--port` in the service file and set
`FLIGHTBOARD_URL` before running `kiosk.sh`.

## Licenses and credits

The aircraft shapes and the type -> shape mapping in `web/js/vendor/tar1090-markers.js` come from
[tar1090](https://github.com/wiedehopf/tar1090) and are licensed **GPL v2 or later**
(`LICENSES/tar1090-GPL-2.0.txt`). Because flightboard bundles them, **the flightboard code is distributed under
GPL v2 or later** as well. Per-shape credits (including the C-130 shape by Peter Lowden, CC BY 4.0) and the source of the type
database are in [CREDITS.md](CREDITS.md).
