/**
 * The conversation with the iPhone app (`iphone/App.tsx`), which shows this page inside Expo Go.
 * It keeps the data, shares files, schedules the reminder and provides the voice.
 */
import { KEY, type Storage } from '../state/store.ts';
import type { State } from '../core/state.ts';
import { serialize } from '../core/saved.ts';

type Request = 'save' | 'share' | 'reminder' | 'has-voice' | 'speak' | 'hush' | 'bars' | 'open' | 'ready';

let n = 0;
const waiting = new Map<number, { done: (v: unknown) => void; fail: (e: Error) => void }>();

const send = (m: object) => window.ReactNativeWebView!.postMessage(JSON.stringify(m));

export function ask(type: Request, data: object = {}): Promise<unknown> {
  return new Promise((done, fail) => {
    const id = ++n;
    waiting.set(id, { done, fail });
    send({ type, id, ...data });
  });
}

/** What was saved arrives with the page; each change is sent so that it stays on the phone. */
export const storage: Storage = {
  read: (key) => window.EduLoop!.data[key] || null,
  write: (key, value) => {
    window.EduLoop!.data[key] = value;
    send({ type: 'save', key, value });
  },
};

export function connectExpo(state: () => State): void {
  window.EduLoop!.reply = (id, error, value) => {
    const w = waiting.get(id);
    waiting.delete(id);
    if (error) w?.fail(new Error(error));
    else w?.done(value);
  };
  // The first time something is saved, so that the phone and the page start from the same point.
  if (!storage.read(KEY)) storage.write(KEY, serialize(state()));
  // Links to other sites open in Safari, not on top of the app.
  addEventListener('click', (ev) => {
    const a = (ev.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="http"]');
    if (!a) return;
    ev.preventDefault();
    void ask('open', { url: a.href });
  });
  const bars = () => void ask('bars', { dark: document.documentElement.dataset.theme === 'dark' });
  new MutationObserver(bars).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  bars();
  void ask('ready', { points: state().points });
}
