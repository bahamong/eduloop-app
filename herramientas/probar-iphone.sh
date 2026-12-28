#!/usr/bin/env bash
# Abre EduLoop con Expo Go en un iPhone simulado, en claro y en oscuro, y comprueba que arrancó y guardó en el teléfono.
set -euo pipefail
FOTOS="$PWD/test-results/pantallas"
GO=host.exp.Exponent
mkdir -p "$FOTOS"
paso() { echo "[$SECONDS s] $1"; }

EQUIPO=$(xcrun simctl list devices available -j | python3 -c "
import json, sys
todos = [d for r, l in sorted(json.load(sys.stdin)['devices'].items()) if 'iOS' in r for d in l if d['name'].startswith('iPhone')]
print(todos[-1]['udid'])")
xcrun simctl boot "$EQUIPO"
xcrun simctl bootstatus "$EQUIPO" -b > /dev/null
xcrun simctl ui "$EQUIPO" appearance light
paso "Simulador encendido."

# Expo instala en el simulador la misma versión de Expo Go que corresponde al proyecto y le abre la app.
(cd iphone && CI=1 EXPO_NO_TELEMETRY=1 exec npx expo start --ios --no-dev --minify --port 8081) > "$FOTOS/expo.txt" 2>&1 &
METRO=$!
trap 'kill $METRO 2> /dev/null || true' EXIT

# Lo que guarda la app. Expo Go también deja el programa en el teléfono, y ese no cuenta: solo valen las carpetas de AsyncStorage.
cat > "$FOTOS/guardado.py" <<'PY'
import hashlib, json, pathlib, sys
carpeta, orden = sys.argv[1:3]
for m in pathlib.Path(carpeta).rglob('manifest.json'):
    if 'AsyncLocalStorage' not in str(m.parent):
        continue
    datos = json.loads(m.read_text() or '{}')
    if 'eduloop' not in datos:
        continue
    # Lo corto va dentro del índice y lo largo en un archivo aparte, con el nombre cifrado de su clave.
    aparte = datos['eduloop'] is None
    archivo = m.parent / hashlib.md5(b'eduloop').hexdigest()
    estado = json.loads(archivo.read_text() if aparte else datos['eduloop'])
    if orden == 'poner':
        estado['puntos'] = 120
        texto = json.dumps(estado)
        if aparte:
            archivo.write_text(texto)
        else:
            datos['eduloop'] = texto
        datos.pop('abierta', None)
        m.write_text(json.dumps(datos))
    print(f"guardado={estado['puntos']} abierta={datos.get('abierta')}")
    sys.exit()
sys.exit(1)
PY
datos() { xcrun simctl get_app_container "$EQUIPO" $GO data; }

fallar() {
  xcrun simctl io "$EQUIPO" screenshot "$FOTOS/iphone-fallo.png"
  tail -40 "$FOTOS/expo.txt"
  find "$(datos)" -ipath '*AsyncLocalStorage*' | head -20
  echo "$1" >&2
  exit 1
}

hasta() { # segundos, mensaje si no llega, y lo que debe cumplirse
  local fin=$((SECONDS + $1)) mensaje=$2
  shift 2
  until "$@" > /dev/null 2>&1; do
    [ $SECONDS -lt $fin ] || fallar "$mensaje"
    sleep 3
  done
}
esperar() { # lo que debe decir guardado.py, y el mensaje si no llega
  local dice='' fin=$((SECONDS + 300))
  while [ $SECONDS -lt $fin ]; do
    dice=$(python3 "$FOTOS/guardado.py" "$(datos 2> /dev/null || echo /no-esta)" ver 2> /dev/null || true)
    [ "$dice" = "$1" ] && echo "$dice" && return 0
    sleep 3
  done
  echo "Lo último guardado: ${dice:-nada}"
  fallar "$2"
}

calma() { # Espera hasta cinco minutos a que el equipo tenga libre al menos el 40 % del procesador.
  local libre=0 fin=$((SECONDS + 300))
  while [ $SECONDS -lt $fin ]; do
    libre=$(top -l 2 -s 5 -n 0 | awk '/CPU usage/ { v = $7 } END { print int(v) }')
    [ "$libre" -lt 40 ] || break
    sleep 5
  done
  paso "Procesador: $libre % libre."
}
abrir() { xcrun simctl openurl "$EQUIPO" 'exp://127.0.0.1:8081?__expo_disable_onboarding=1&__expo_disable_auto_launch=1'; }
cerrar() { # Si está ocupado, el simulador responde tarde aunque sí cierre la app.
  for _ in 1 2 3; do
    ! xcrun simctl terminate "$EQUIPO" $GO 2> /dev/null || return 0
    sleep 3
  done
}

hasta 600 "Expo no encendió su servidor en diez minutos." curl -fs http://localhost:8081/status
paso "Servidor de Expo encendido."
hasta 600 "Expo Go no quedó instalado en diez minutos." datos
paso "Expo Go instalado."
# Armar el programa tarda más de un minuto en este equipo, y Expo Go se cansa de esperar a los 60 segundos.
# Se deja listo antes de abrirla. Publicada no hace falta: ya se descarga armada.
PROGRAMA=$(curl -fs -H 'expo-platform: ios' -H 'accept: application/expo+json,application/json' http://localhost:8081/ | python3 -c "import json, sys; print(json.load(sys.stdin)['launchAsset']['url'])" | sed -E 's#^https?://[^/]+#http://localhost:8081#')
curl -fs --max-time 600 -o /dev/null -w 'Programa listo: %{size_download} bytes en %{time_total} segundos\n' "$PROGRAMA" || fallar "No se pudo armar el programa."
cerrar
calma

paso "Primera vez: la app debe abrir y dejar algo guardado."
hasta 180 "El simulador no recibió la orden de abrir en tres minutos." abrir
esperar "guardado=0 abierta=0" "En cinco minutos la app no abrió, o no guardó nada."
sleep 8
xcrun simctl io "$EQUIPO" screenshot "$FOTOS/iphone-claro.png"

paso "Segunda vez: con 120 puntos guardados, al abrir deben seguir ahí."
cerrar
python3 "$FOTOS/guardado.py" "$(datos)" poner
xcrun simctl ui "$EQUIPO" appearance dark
hasta 180 "El simulador no recibió la orden de abrir en tres minutos." abrir
esperar "guardado=120 abierta=120" "La app no volvió a abrir, o abrió sin leer lo guardado."
sleep 8
xcrun simctl io "$EQUIPO" screenshot "$FOTOS/iphone-oscuro.png"
xcrun simctl shutdown "$EQUIPO"
paso "La app abre, guarda y retoma en Expo Go."
