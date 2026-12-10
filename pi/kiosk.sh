#!/bin/bash
# Open the flightboard page full-screen in Chromium kiosk mode (UNTESTED on real hardware).
# Meant to be started from the desktop session, e.g. from ~/.config/labwc/autostart.
#
#   FLIGHTBOARD_URL   page to open        (default http://127.0.0.1:8080/)
#   FLIGHTBOARD_WAIT  seconds to wait for the server before giving up and opening anyway (default 120)

URL="${FLIGHTBOARD_URL:-http://127.0.0.1:8080/}"
WAIT="${FLIGHTBOARD_WAIT:-120}"
PROFILE="$HOME/.config/flightboard-chromium"

# Chromium is "chromium-browser" on Bookworm and "chromium" on Trixie.
BROWSER="$(command -v chromium-browser || command -v chromium)"
if [ -z "$BROWSER" ]; then
  echo "flightboard kiosk: Chromium not found (sudo apt install chromium)" >&2
  exit 1
fi

# Keep the screen on. (raspi-config's "Screen Blanking" setting is the main switch, see README;
# this covers X11 sessions as a belt-and-braces measure and is harmless on Wayland.)
if [ -n "$DISPLAY" ] && command -v xset >/dev/null 2>&1; then
  xset s off -dpms s noblank 2>/dev/null
fi

# Wait until the server answers (it starts in parallel with the desktop).
end=$((SECONDS + WAIT))
until curl -fsS -o /dev/null --max-time 2 "${URL%/}/api/state"; do
  [ "$SECONDS" -ge "$end" ] && break
  sleep 2
done

# After a power cut Chromium would show a "restore pages?" bubble; mark the last run as clean.
mkdir -p "$PROFILE/Default"
if [ -f "$PROFILE/Default/Preferences" ]; then
  sed -i 's/"exited_cleanly":false/"exited_cleanly":true/; s/"exit_type":"Crashed"/"exit_type":"Normal"/' \
    "$PROFILE/Default/Preferences" 2>/dev/null
fi

# Restart the browser if it ever quits or crashes.
while true; do
  "$BROWSER" \
    --kiosk "$URL" \
    --user-data-dir="$PROFILE" \
    --ozone-platform-hint=auto \
    --noerrdialogs --disable-infobars --disable-session-crashed-bubble \
    --disable-translate --disable-features=TranslateUI \
    --no-first-run --no-default-browser-check \
    --disable-pinch --overscroll-history-navigation=0 \
    --check-for-update-interval=31536000 \
    --password-store=basic \
    --autoplay-policy=no-user-gesture-required
  sleep 3
done
