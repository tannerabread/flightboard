# flightboard

Backend for a home flight display (built for a Raspberry Pi 5 with a 7" 1024x600
touchscreen). It tracks the aircraft currently closest to home, looks up its
route, and serves everything as JSON plus a static web UI from `web/`.

Python 3.11+, standard library only. No `pip install` needed.

Data sources: [adsb.fi open data](https://github.com/adsbfi/opendata) (aircraft; personal, non-commercial use, 1 request/second), [adsbdb](https://api.adsbdb.com)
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
| `poll_seconds` | `10` | Seconds between aircraft polls (adsb.fi allows 1 request/second). |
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

## Web UI

`web/` is plain HTML, CSS and JavaScript: no framework, no build step, nothing loaded from the
network (system fonts only; every request is a relative URL, so it works behind a path prefix).
It draws a fixed 1024x600 stage that is scaled to fit the window (letterboxed on black), and polls
`api/state` every 5 seconds. It never needs a reload: if the server stops answering it keeps the
last aircraft on screen with a small "reconnecting" mark (for up to 90 s), then shows a plain
message, and keeps retrying.

Four themes show the same data (mock-ups in `docs/mockups/`): **splitflap** (airport flap board),
**card** (modern card), **radar** (scope) and **ace** (Flying Ace: a comic-strip
panel with a beagle on a doghouse watching the plane, plus paper cards; speed is shown in mph
there). Swipe left/right (or tap anywhere, or press the arrow
keys / click on a desktop) to change theme; small dots show the current one for a moment and the
choice is remembered in `localStorage`.

URL parameters:

| parameter | effect |
| --- | --- |
| `?theme=splitflap\|card\|radar\|ace` | start on that theme (not remembered until you switch) |
| `?demo=1` | use built-in synthetic aircraft instead of the API, rotating every ~8 s: a 737 ATL-SEA, a transpacific 777 over the antimeridian, a private light aircraft with no route/airline/flight, a helicopter with no callsign, the "skies are quiet" screen, and a few more |
| `?demo=1&hold=N` | freeze on demo sample N (0-8), for screenshots |

Notes:

- The route map is drawn from `web/land.json`, a simplified copy of Natural Earth 1:110m land
  (public domain, <https://www.naturalearthdata.com>), converted by `tools/make_land.py`.
- Aircraft pictures are drawn silhouettes, one per category; no photo or owner lookups are made.
- The clock shows the browser's local time, so set the Pi's timezone (see below).

## Reverse proxy

If the proxy sends `X-Forwarded-Prefix` (e.g. `/chat/widgets/flightboard`) and
the request path starts with it, the prefix is stripped before routing, so both
prefix-stripping and non-stripping proxies work. Pages use relative URLs only.

## Privacy

Aircraft hex ids and registrations are never logged or persisted, and the
adsbdb `/aircraft/` endpoint (registered-owner data) is never called. Route
lookups are cached in memory only. Only the `/callsign/` endpoint is used.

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
