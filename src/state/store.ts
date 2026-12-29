import { useEffect, useState } from 'preact/hooks';
import { combine, newState, type State } from '../core/state.ts';
import { deserialize, serialize, serializeFile, serialOf } from '../core/saved.ts';
import { livesNow } from '../core/lives.ts';
import { deviceLanguage, mode, native } from '../platform/mode.ts';
import { Notice } from '../core/notice.ts';
import { t } from '../i18n/language.ts';

// The names stay in Spanish because they are already in people's browsers.
export const KEY = 'eduloop';
const BACKUP = 'eduloop-respaldo';
const DAMAGED = 'eduloop-danado';

/** Where it is saved. In an LMS, in the LMS itself; everywhere else, in the browser. */
export interface Storage {
  read(key: string): string | null;
  write(key: string, value: string): void;
}
const browser: Storage = {
  read: (k) => localStorage.getItem(k),
  write: (k, v) => localStorage.setItem(k, v),
};

let storage: Storage = browser;
let current: State = newState(deviceLanguage());
/** A problem with saving that the person should know about. */
let problem: '' | 'unsaved' | 'recovered' | 'damaged' = '';
/** An extra copy in the apps, in case the system erases the data of the inner browser. */
let mirror: ((text: string) => void) | null = null;
/** When it opened there was nothing readable: if there is a copy on the phone, the copy rules. */
let empty = false;
/** Counts each save in the apps, to know which one is newer: the inner browser's or the copy. */
let serial = 0;
let atStart: State = current;
const listeners = new Set<() => void>();
let round = 0;
const notify = () => {
  round++;
  listeners.forEach((f) => f());
};

function save(): void {
  const text = serialize(current, native ? ++serial : undefined);
  try {
    storage.write(KEY, text);
    if (problem === 'unsaved') problem = '';
  } catch {
    problem = 'unsaved';
  }
  mirror?.(text);
}

export function start(otherStorage?: Storage): void {
  if (otherStorage) storage = otherStorage;
  let text: string | null = null;
  try {
    text = storage.read(KEY);
  } catch {
    problem = 'unsaved';
  }
  const saved = deserialize(text);
  serial = serialOf(text);
  empty = !saved;
  if (saved) {
    current = saved;
    if (mode !== 'lms') {
      try {
        storage.write(BACKUP, text!);
      } catch {
        /* No room for the copy: the main progress is still fine. */
      }
    }
  } else if (text) {
    // There was something but it makes no sense: it is set aside without erasing it and the last good copy is used.
    let copy: State | null = null;
    try {
      storage.write(DAMAGED, text);
      copy = deserialize(storage.read(BACKUP));
    } catch {
      /* We go on with whatever there is. */
    }
    problem = copy ? 'recovered' : 'damaged';
    if (copy) current = copy;
    empty = !copy;
    save();
  }
  current = { ...current, lives: livesNow(current.lives, Date.now()) };
  atStart = current;
  addEventListener('storage', (ev) => {
    if (ev.key !== KEY && ev.key !== null) return;
    // Another tab saved: its data is used. If it erased everything, we start over here too.
    current = deserialize(ev.newValue) ?? newState(current.settings.language);
    notify();
  });
}

export const state = (): State => current;
export const currentProblem = () => problem;
export function forgetProblem(): void {
  problem = '';
  notify();
}

export function change(f: (s: State) => State): State {
  const next = f(current);
  if (next === current) return current;
  current = next;
  save();
  notify();
  return current;
}

export function useStore(): State {
  const [, repaint] = useState(0);
  const painted = round;
  useEffect(() => {
    const f = () => repaint((n) => n + 1);
    listeners.add(f);
    // It changed between painting and starting to listen: that notice was missed.
    if (painted !== round) f();
    return () => void listeners.delete(f);
  }, []);
  return current;
}

/** Calls every time something changes. */
export function onChange(f: () => void): void {
  listeners.add(f);
}

export const exportFile = (): string => serializeFile(current);

/** Reads an exported file. Throws a message for the person if it is no good. */
export function readFile(text: string): State {
  const s = deserialize(text);
  if (!s) throw new Notice(() => t.errors.notProgress);
  return s;
}
export const addProgress = (other: State) => change((s) => combine(s, other));

/** Erases the progress, also from the last good copy. With an account, `resets` makes the other devices erase it too. */
export function startOver(withAccount = true): void {
  change((s) => ({ ...newState(), settings: s.settings, link: withAccount ? s.link : null, resets: withAccount && s.link ? s.resets + 1 : 0 }));
  try {
    if (mode !== 'lms') for (const k of [BACKUP, DAMAGED]) storage.write(k, '');
  } catch {
    /* The person already knows that this browser doesn't let us save. */
  }
}

/**
 * The copy rules if the inner browser lost its data or fell behind: it writes to disk with a few seconds of delay,
 * and if the system closes the app suddenly the last part is lost.
 */
export function connectMirror(write: (text: string) => void, text: string | null): void {
  mirror = write;
  const copySerial = serialOf(text);
  const copy = empty || copySerial > serial ? deserialize(text) : null;
  if (!copy) return write(serialize(current, serial));
  serial = Math.max(serial, copySerial);
  empty = false;
  if (problem === 'damaged') problem = 'recovered';
  change((now) => ({
    // It arrives a moment after opening: whatever was done meanwhile is added, neither lost nor on top of it.
    ...(now === atStart ? copy : combine(copy, now)),
    session: now.session === atStart.session ? copy.session : now.session,
    lives: livesNow(copy.lives, Date.now()),
  }));
}
