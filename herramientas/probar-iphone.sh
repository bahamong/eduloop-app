#!/usr/bin/env bash
# Abre EduLoop con Expo Go en un iPhone simulado, en claro y en oscuro, y comprueba que arrancó y guardó en el teléfono.
set -euo pipefail
FOTOS="$PWD/test-results/pantallas"
GO=host.exp.Exponent
mkdir -p "$FOTOS"

EQUIPO=$(xcrun simctl list devices available -j | python3 -c "
import json, sys
todos = [d for r, l in sorted(json.load(sys.stdin)['devices'].items()) if 'iOS' in r for d in l if d['name'].startswith('iPhone')]
print(todos[-1]['udid'])")
xcrun simctl boot "$EQUIPO"
xcrun simctl bootstatus "$EQUIPO" -b > /dev/null
xcrun simctl ui "$EQUIPO" appearance light

# Expo instala en el simulador la misma versión de Expo Go que corresponde al proyecto y le abre la app.
(cd iphone && CI=1 EXPO_NO_TELEMETRY=1 exec npx expo start --ios --no-dev --minify --port 8081) > "$FOTOS/expo.txt" 2>&1 &
METRO=$!
trap 'kill $METRO 2> /dev/null || true' EXIT

revisar() { # nombre de la captura
  local datos=''
  for _ in $(seq 1 120); do
    datos=$(xcrun simctl get_app_container "$EQUIPO" $GO data 2> /dev/null || true)
    # El progreso solo aparece aquí si la página cargó y habló con la app.
    if [ -n "$datos" ] && grep -rqs '"lecciones\|\\"lecciones' "$datos/Documents" "$datos/Library/Application Support"; then
      sleep 8
      xcrun simctl io "$EQUIPO" screenshot "$FOTOS/iphone-$1.png"
      return 0
    fi
    sleep 3
  done
  xcrun simctl io "$EQUIPO" screenshot "$FOTOS/iphone-fallo.png"
  tail -40 "$FOTOS/expo.txt"
  [ -n "$datos" ] && find "$datos/Documents" "$datos/Library" -maxdepth 4 | head -60
  echo "Expo Go no abrió la app, o no guardó nada en seis minutos." >&2
  return 1
}

revisar claro
xcrun simctl terminate "$EQUIPO" $GO
# Otra vez desde cero, sin lo que guardó la primera.
DATOS=$(xcrun simctl get_app_container "$EQUIPO" $GO data)
grep -rls '"lecciones\|\\"lecciones' "$DATOS/Documents" "$DATOS/Library/Application Support" | tee "$FOTOS/donde-guarda.txt" | while read -r f; do rm "$f"; done
xcrun simctl ui "$EQUIPO" appearance dark
xcrun simctl openurl "$EQUIPO" exp://127.0.0.1:8081
revisar oscuro
xcrun simctl shutdown "$EQUIPO"
echo "La app abre y guarda en Expo Go."
