#!/usr/bin/env bash
# Opens EduLoop with Expo Go on a simulated iPhone, in light and in dark, and checks that it started and saved on the phone.
set -euo pipefail
SHOTS="$PWD/test-results/screens"
GO=host.exp.Exponent
mkdir -p "$SHOTS"
step() { echo "[$SECONDS s] $1"; }

DEVICE=$(xcrun simctl list devices available -j | python3 -c "
import json, sys
every = [d for r, l in sorted(json.load(sys.stdin)['devices'].items()) if 'iOS' in r for d in l if d['name'].startswith('iPhone')]
print(every[-1]['udid'])")
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b > /dev/null
xcrun simctl ui "$DEVICE" appearance light
step "Simulator on."

# Expo installs on the simulator the version of Expo Go that matches the project, and opens the app in it.
(cd iphone && CI=1 EXPO_NO_TELEMETRY=1 exec npx expo start --ios --no-dev --minify --port 8081) > "$SHOTS/expo.txt" 2>&1 &
METRO=$!
trap 'kill $METRO 2> /dev/null || true' EXIT

# What the app saves. Expo Go also leaves the program on the phone, and that doesn't count: only the AsyncStorage folders do.
cat > "$SHOTS/saved.py" <<'PY'
import hashlib, json, pathlib, sys
folder, order = sys.argv[1:3]
for m in pathlib.Path(folder).rglob('manifest.json'):
    if 'AsyncLocalStorage' not in str(m.parent):
        continue
    data = json.loads(m.read_text() or '{}')
    if 'eduloop' not in data:
        continue
    # Short values go inside the index, and long ones in a separate file named after the hash of their key.
    apart = data['eduloop'] is None
    file = m.parent / hashlib.md5(b'eduloop').hexdigest()
    state = json.loads(file.read_text() if apart else data['eduloop'])
    # The saved names are in Spanish: "puntos" is points. See src/core/saved.ts.
    if order == 'set':
        state['puntos'] = 120
        text = json.dumps(state)
        if apart:
            file.write_text(text)
        else:
            data['eduloop'] = text
        data.pop('opened', None)
        m.write_text(json.dumps(data))
    print(f"saved={state['puntos']} opened={data.get('opened')}")
    sys.exit()
sys.exit(1)
PY
data() { xcrun simctl get_app_container "$DEVICE" $GO data; }

fail() {
  xcrun simctl io "$DEVICE" screenshot "$SHOTS/iphone-failure.png"
  tail -40 "$SHOTS/expo.txt"
  find "$(data)" -ipath '*AsyncLocalStorage*' | head -20
  echo "$1" >&2
  exit 1
}

until_ok() { # seconds, message if it never happens, and what has to succeed
  local end=$((SECONDS + $1)) message=$2
  shift 2
  until "$@" > /dev/null 2>&1; do
    [ $SECONDS -lt $end ] || fail "$message"
    sleep 3
  done
}
wait_for() { # what saved.py has to say, and the message if it never does
  local says='' end=$((SECONDS + 300))
  while [ $SECONDS -lt $end ]; do
    says=$(python3 "$SHOTS/saved.py" "$(data 2> /dev/null || echo /not-there)" show 2> /dev/null || true)
    [ "$says" = "$1" ] && echo "$says" && return 0
    sleep 3
  done
  echo "Last thing saved: ${says:-nothing}"
  fail "$2"
}

calm() { # Waits up to five minutes for the machine to have at least 40% of its processor free.
  local free=0 end=$((SECONDS + 300))
  while [ $SECONDS -lt $end ]; do
    free=$(top -l 2 -s 5 -n 0 | awk '/CPU usage/ { v = $7 } END { print int(v) }')
    [ "$free" -lt 40 ] || break
    sleep 5
  done
  step "Processor: $free% free."
}
open_app() { xcrun simctl openurl "$DEVICE" 'exp://127.0.0.1:8081?__expo_disable_onboarding=1&__expo_disable_auto_launch=1'; }
close_app() { # When it is busy, the simulator answers late even though it does close the app.
  for _ in 1 2 3; do
    ! xcrun simctl terminate "$DEVICE" $GO 2> /dev/null || return 0
    sleep 3
  done
}

until_ok 600 "Expo did not start its server in ten minutes." curl -fs http://localhost:8081/status
step "Expo server on."
until_ok 600 "Expo Go was not installed in ten minutes." data
step "Expo Go installed."
# Building the program takes more than a minute on this machine, and Expo Go gets tired of waiting after 60 seconds.
# It is left ready before opening it. Once published this isn't needed: it is downloaded already built.
PROGRAM=$(curl -fs -H 'expo-platform: ios' -H 'accept: application/expo+json,application/json' http://localhost:8081/ | python3 -c "import json, sys; print(json.load(sys.stdin)['launchAsset']['url'])" | sed -E 's#^https?://[^/]+#http://localhost:8081#')
curl -fs --max-time 600 -o /dev/null -w 'Program ready: %{size_download} bytes in %{time_total} seconds\n' "$PROGRAM" || fail "The program could not be built."
close_app
calm

step "First time: the app has to open and leave something saved."
until_ok 180 "The simulator did not take the order to open in three minutes." open_app
wait_for "saved=0 opened=0" "In five minutes the app did not open, or did not save anything."
sleep 8
xcrun simctl io "$DEVICE" screenshot "$SHOTS/iphone-light.png"

step "Second time: with 120 points saved, they have to be there when it opens."
close_app
python3 "$SHOTS/saved.py" "$(data)" set
xcrun simctl ui "$DEVICE" appearance dark
until_ok 180 "The simulator did not take the order to open in three minutes." open_app
wait_for "saved=120 opened=120" "The app did not open again, or it opened without reading what was saved."
sleep 8
xcrun simctl io "$DEVICE" screenshot "$SHOTS/iphone-dark.png"
xcrun simctl shutdown "$DEVICE"
step "The app opens, saves and picks up where it was in Expo Go."
