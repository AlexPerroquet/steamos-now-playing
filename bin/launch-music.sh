#!/bin/bash
# Now Playing: starts a Flatpak music app from a Steam shortcut so it shows up
# in Game Mode. Usage: launch-music.sh <flatpak-app-id> [extra app args]
#
# Game Mode (gamescope) runs apps through XWayland. Chromium/Electron apps such
# as Spotify, YTMDesktop and Cider try Wayland first and exit straight away
# there, so they are forced onto X11. Output goes to /tmp/now-playing-<id>.log
# so the plugin can show what went wrong.

APP="$1"
shift
case "$APP" in
  ""|*[!A-Za-z0-9._-]*) echo "invalid app id" >&2; exit 2 ;;
esac

FLATPAK="${FLATPAK:-/usr/bin/flatpak}"
LOG="/tmp/now-playing-${APP}.log"
[ -f "$LOG" ] && [ "$(stat -c %s "$LOG" 2>/dev/null || echo 0)" -gt 200000 ] && : > "$LOG"

{
  echo "=== $(date '+%F %T') starting $APP"
  echo "DISPLAY=${DISPLAY:-unset} WAYLAND_DISPLAY=${WAYLAND_DISPLAY:-unset}"
} >> "$LOG" 2>&1

unset WAYLAND_DISPLAY LD_PRELOAD   # Steam's overlay library isn't useful here and can break the sandbox
export DISPLAY="${DISPLAY:-:0}"
export ELECTRON_OZONE_PLATFORM_HINT=x11

"$FLATPAK" run --nosocket=wayland --socket=x11 "$APP" --ozone-platform=x11 "$@" >> "$LOG" 2>&1
code=$?
echo "=== $(date '+%F %T') $APP exited with code $code" >> "$LOG"
exit $code
