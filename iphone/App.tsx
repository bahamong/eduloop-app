/**
 * EduLoop en iPhone, dentro de Expo Go. Muestra la misma web, que va guardada en la app (`web.ts`) y no necesita red,
 * y le presta lo que una página no tiene: guardado propio, menú de compartir, recordatorio y voz.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import * as Notificaciones from 'expo-notifications';
import * as Compartir from 'expo-sharing';
import * as Voz from 'expo-speech';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, useColorScheme, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import PAGINA from './web';

// La página se presenta con la dirección del sitio publicado, que es la que el servicio de cuentas conoce.
const ORIGEN = 'https://bahamong.github.io/eduloop-app/';
const PREFIJO = 'eduloop';
const FONDO = { claro: '#bfe4f6', oscuro: '#0d1b2e' };

/** Dentro de un <script>, para que ningún texto guardado pueda cerrarlo. */
const texto = (x: unknown) => JSON.stringify(x).replace(/</g, '\\u003c');

async function armarPagina(): Promise<string> {
  const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIJO));
  const datos = Object.fromEntries((await AsyncStorage.multiGet(claves)).filter(([, v]) => v !== null));
  const guion = `<script>window.EduLoop = ${texto({ plataforma: Platform.OS, datos })};</script>`;
  return PAGINA.replace('<meta charset="utf-8" />', (m) => m + guion);
}

// De a una escritura por clave: si llegan varias mientras tanto, solo importa la última.
const pendientes = new Map<string, string>();
let escribiendo = false;
async function guardar(clave: string, valor: string): Promise<void> {
  if (!clave.startsWith(PREFIJO)) return;
  pendientes.set(clave, valor);
  if (escribiendo) return;
  escribiendo = true;
  for (const [k] of pendientes) {
    const v = pendientes.get(k)!;
    pendientes.delete(k);
    await AsyncStorage.setItem(k, v).catch((e: unknown) => console.warn('No se pudo guardar', e));
  }
  escribiendo = false;
}

async function programar(m: { hora?: number; minuto?: number; titulo?: string; texto?: string }): Promise<boolean> {
  await Notificaciones.cancelAllScheduledNotificationsAsync();
  if (m.hora === undefined) return true;
  const { granted } = await Notificaciones.requestPermissionsAsync();
  if (!granted) return false;
  await Notificaciones.scheduleNotificationAsync({
    content: { title: m.titulo, body: m.texto },
    trigger: { type: Notificaciones.SchedulableTriggerInputTypes.DAILY, hour: m.hora, minute: m.minuto ?? 0 },
  });
  return true;
}

let voz: string | null = null;
async function hayVoz(): Promise<boolean> {
  const es = (await Voz.getAvailableVoicesAsync()).filter((v) => v.language.toLowerCase().startsWith('es'));
  // Primero de Latinoamérica, y de mejor calidad si la hay.
  const nota = (v: Voz.Voice) => (/-(MX|US|CO|AR|CL|419)/i.test(v.language) ? 2 : 0) + (v.quality === Voz.VoiceQuality.Enhanced ? 1 : 0);
  voz = es.sort((a, b) => nota(b) - nota(a))[0]?.identifier ?? null;
  return voz !== null;
}
const hablar = (t: string) =>
  new Promise<void>((bien, mal) => Voz.speak(t, { voice: voz ?? undefined, language: 'es-MX', onDone: () => bien(), onStopped: () => bien(), onError: mal }));

async function compartir(nombre: string, contenido: string): Promise<void> {
  const archivo = new File(Paths.cache, nombre.replace(/[^\w.-]/g, '_'));
  await archivo.write(contenido);
  await Compartir.shareAsync(archivo.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

export default function App() {
  const visor = useRef<WebView<object>>(null);
  const [pagina, ponerPagina] = useState<string | null>(null);
  const [vuelta, ponerVuelta] = useState(0);
  const [oscuro, ponerOscuro] = useState(useColorScheme() === 'dark');

  const cargar = useCallback(() => void armarPagina().then((p) => (ponerPagina(p), ponerVuelta((n) => n + 1))), []);
  useEffect(cargar, [cargar]);

  // Al volver a la app se trae lo hecho en otros equipos, y al salir se sube lo que falte.
  useEffect(() => {
    const s = AppState.addEventListener('change', () => visor.current?.injectJavaScript("document.dispatchEvent(new Event('visibilitychange')); true;"));
    return () => s.remove();
  }, []);

  const recibir = async (ev: WebViewMessageEvent) => {
    const m = JSON.parse(ev.nativeEvent.data) as { tipo: string; id?: number; [k: string]: any };
    const responder = (error: string | null, valor?: unknown) =>
      visor.current?.injectJavaScript(`window.EduLoop.responder(${Number(m.id)}, ${texto(error)}, ${valor === undefined ? 'undefined' : texto(valor)}); true;`);
    const hacer: Record<string, () => unknown> = {
      guardar: () => guardar(m.clave, m.valor),
      compartir: () => compartir(m.nombre, m.texto),
      aviso: () => programar(m as Parameters<typeof programar>[0]),
      'hay-voz': hayVoz,
      hablar: () => hablar(m.texto),
      callar: () => Voz.stop(),
      barras: () => ponerOscuro(m.oscuro === true),
      abrir: () => (/^https:\/\//.test(m.url) ? Linking.openURL(m.url) : null),
      // Con cuántos puntos abrió: así herramientas/probar-iphone.sh sabe que la página leyó lo guardado.
      lista: () => AsyncStorage.setItem('abierta', String(m.puntos)),
    };
    try {
      const valor = await hacer[m.tipo]?.();
      if (m.id) responder(null, valor);
    } catch (e) {
      console.warn(m.tipo, e);
      if (m.id) responder(String(e));
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: oscuro ? FONDO.oscuro : FONDO.claro }}>
      <StatusBar style={oscuro ? 'light' : 'dark'} />
      {pagina !== null && (
        <WebView<object>
          key={vuelta}
          ref={visor}
          source={{ html: pagina, baseUrl: ORIGEN }}
          originWhitelist={['*']}
          onMessage={(ev) => void recibir(ev)}
          // iOS puede apagar la página si falta memoria: se vuelve a abrir con lo guardado.
          onContentProcessDidTerminate={cargar}
          // Lo único que se abre aquí es la app; lo demás va a Safari.
          onShouldStartLoadWithRequest={(r) => r.url.startsWith(ORIGEN) || r.url === 'about:blank'}
          contentInsetAdjustmentBehavior="never"
          allowsBackForwardNavigationGestures
          automaticallyAdjustContentInsets={false}
          dataDetectorTypes="none"
          style={{ flex: 1, backgroundColor: 'transparent' }}
        />
      )}
    </View>
  );
}
