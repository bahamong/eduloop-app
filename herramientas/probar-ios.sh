#!/usr/bin/env bash
# Instala la app en un iPhone simulado, la abre y comprueba que el programa arrancó y guardó en el teléfono.
set -euo pipefail
APP=$1
ID=io.github.bahamong.eduloop
FOTOS=test-results/pantallas
mkdir -p "$FOTOS"

EQUIPO=$(xcrun simctl list devices available -j | python3 -c "
import json, sys
todos = [d for r, l in sorted(json.load(sys.stdin)['devices'].items()) if 'iOS' in r for d in l if d['name'].startswith('iPhone')]
print(todos[-1]['udid'])")
xcrun simctl boot "$EQUIPO"
xcrun simctl bootstatus "$EQUIPO" -b > /dev/null

revisar() { # nombre de la captura
  # Instalación limpia cada vez: si quedaran datos de antes, parecería que ya arrancó.
  xcrun simctl uninstall "$EQUIPO" "$ID" 2> /dev/null || true
  xcrun simctl install "$EQUIPO" "$APP"
  xcrun simctl launch "$EQUIPO" "$ID"
  local datos archivo
  datos=$(xcrun simctl get_app_container "$EQUIPO" "$ID" data)
  archivo="$datos/Library/Preferences/$ID.plist"
  for _ in $(seq 1 30); do
    # El progreso solo aparece aquí si la página cargó y habló con la parte nativa.
    if plutil -p "$archivo" 2> /dev/null | grep -q 'CapacitorStorage.eduloop'; then
      sleep 6
      xcrun simctl io "$EQUIPO" screenshot "$FOTOS/ios-$1.png"
      xcrun simctl terminate "$EQUIPO" "$ID"
      return 0
    fi
    sleep 2
  done
  xcrun simctl io "$EQUIPO" screenshot "$FOTOS/ios-fallo.png"
  echo "La app abrió, pero no guardó nada en 60 segundos." >&2
  return 1
}

xcrun simctl ui "$EQUIPO" appearance light
revisar claro
xcrun simctl ui "$EQUIPO" appearance dark
revisar oscuro
xcrun simctl shutdown "$EQUIPO"
echo "La app abre y guarda en iOS."
