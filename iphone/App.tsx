/**
 * EduLoop on iPhone, inside Expo Go. It shows the same web page, which is stored in the app (`web.ts`) and needs no
 * network, and lends it what a page doesn't have: storage of its own, the share menu, the reminder and the voice.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import * as Sharing from 'expo-sharing';
import * as Speech from 'expo-speech';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, useColorScheme, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import PAGE from './web';

// The page introduces itself with the address of the published site, which is the one the account service knows.
const ORIGIN = 'https://bahamong.github.io/eduloop-app/';
const PREFIX = 'eduloop';
const BACKGROUND = { light: '#bfe4f6', dark: '#0d1b2e' };

/** Inside a <script>, so that no saved text can close it. */
const literal = (x: unknown) => JSON.stringify(x).replace(/</g, '\\u003c');

async function preparePage(): Promise<string> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
  const data = Object.fromEntries((await AsyncStorage.multiGet(keys)).filter(([, v]) => v !== null));
  const script = `<script>window.EduLoop = ${literal({ platform: Platform.OS, data })};</script>`;
  return PAGE.replace('<meta charset="utf-8" />', (m) => m + script);
}

// One write per key at a time: if several arrive meanwhile, only the last one matters.
const pending = new Map<string, string>();
let writing = false;
async function save(key: string, value: string): Promise<void> {
  if (!key.startsWith(PREFIX)) return;
  pending.set(key, value);
  if (writing) return;
  writing = true;
  for (const [k] of pending) {
    const v = pending.get(k)!;
    pending.delete(k);
    await AsyncStorage.setItem(k, v).catch((e: unknown) => console.warn('Could not save', e));
  }
  writing = false;
}

async function schedule(m: { hour?: number; minute?: number; title?: string; body?: string }): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (m.hour === undefined) return true;
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: m.title, body: m.body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: m.hour, minute: m.minute ?? 0 },
  });
  return true;
}

/** The accents we prefer in each language: the general ones first, and Latin American ones for Spanish. */
const ACCENTS: Record<string, RegExp> = { en: /-(US|GB)/i, es: /-(MX|US|CO|AR|CL|419)/i };
let voice: Speech.Voice | undefined;
async function hasVoice(language: string): Promise<boolean> {
  const all = (await Speech.getAvailableVoicesAsync()).filter((v) => v.language.toLowerCase().startsWith(language));
  // First the preferred accents, and the better quality if there is one.
  const score = (v: Speech.Voice) => (ACCENTS[language]?.test(v.language) ? 2 : 0) + (v.quality === Speech.VoiceQuality.Enhanced ? 1 : 0);
  voice = all.sort((a, b) => score(b) - score(a))[0];
  return voice !== undefined;
}
const speak = (text: string) =>
  new Promise<void>((done, fail) => Speech.speak(text, { voice: voice?.identifier, language: voice?.language, onDone: () => done(), onStopped: () => done(), onError: fail }));

async function share(name: string, content: string): Promise<void> {
  const file = new File(Paths.cache, name.replace(/[^\w.-]/g, '_'));
  await file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

export default function App() {
  const viewer = useRef<WebView<object>>(null);
  const [page, setPage] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [dark, setDark] = useState(useColorScheme() === 'dark');

  const load = useCallback(() => void preparePage().then((p) => (setPage(p), setRound((n) => n + 1))), []);
  useEffect(load, [load]);

  // On coming back to the app it brings what was done on other devices, and on leaving it uploads what is missing.
  useEffect(() => {
    const s = AppState.addEventListener('change', () => viewer.current?.injectJavaScript("document.dispatchEvent(new Event('visibilitychange')); true;"));
    return () => s.remove();
  }, []);

  const receive = async (ev: WebViewMessageEvent) => {
    const m = JSON.parse(ev.nativeEvent.data) as { type: string; id?: number; [k: string]: any };
    const reply = (error: string | null, value?: unknown) =>
      viewer.current?.injectJavaScript(`window.EduLoop.reply(${Number(m.id)}, ${literal(error)}, ${value === undefined ? 'undefined' : literal(value)}); true;`);
    const actions: Record<string, () => unknown> = {
      save: () => save(m.key, m.value),
      share: () => share(m.name, m.text),
      reminder: () => schedule(m as Parameters<typeof schedule>[0]),
      'has-voice': () => hasVoice(m.language),
      speak: () => speak(m.text),
      hush: () => Speech.stop(),
      bars: () => setDark(m.dark === true),
      open: () => (/^https:\/\//.test(m.url) ? Linking.openURL(m.url) : null),
      // How many points it opened with: that is how tools/try-iphone.sh knows that the page read what was saved.
      ready: () => AsyncStorage.setItem('opened', String(m.points)),
    };
    try {
      const value = await actions[m.type]?.();
      if (m.id) reply(null, value);
    } catch (e) {
      console.warn(m.type, e);
      if (m.id) reply(String(e));
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: dark ? BACKGROUND.dark : BACKGROUND.light }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {page !== null && (
        <WebView<object>
          key={round}
          ref={viewer}
          source={{ html: page, baseUrl: ORIGIN }}
          originWhitelist={['*']}
          onMessage={(ev) => void receive(ev)}
          // iOS may shut the page down if memory runs low: it is opened again with what was saved.
          onContentProcessDidTerminate={load}
          // The only thing that opens here is the app; everything else goes to Safari.
          onShouldStartLoadWithRequest={(r) => r.url.startsWith(ORIGIN) || r.url === 'about:blank'}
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
