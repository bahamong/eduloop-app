/** Keeps this device up to date with the account. It is only downloaded if there is an account or its screen is opened. */
import { useEffect, useState } from 'preact/hooks';
import { change, onChange, startOver, state } from '../state/store.ts';
import { asNotice, type Notice } from '../core/notice.ts';
import type { Link } from '../core/state.ts';
import { needsUpload, round } from './round.ts';
import * as service from './service.ts';

const AFTER_CHANGE = 3000;
const EVERY = 60_000;
const LONGEST_WAIT = 15 * 60_000;

export interface Situation {
  phase: 'idle' | 'working' | 'up-to-date' | 'offline' | 'failed';
  notice: Notice | null;
}
let situation: Situation = { phase: 'idle', notice: null };
let last = 0;
const listeners = new Set<() => void>();
function say(phase: Situation['phase'], notice: Notice | null = null): void {
  situation = { phase, notice };
  if (phase === 'up-to-date') last = Date.now();
  listeners.forEach((f) => f());
}
export function useCloud(): Situation & { last: number } {
  const [, repaint] = useState(0);
  useEffect(() => {
    const f = () => repaint((n) => n + 1);
    listeners.add(f);
    return () => void listeners.delete(f);
  }, []);
  return { ...situation, last };
}

const save = (c: Partial<Link>) => change((s) => (s.link ? { ...s, link: { ...s.link, ...c } } : s));
// With several tabs open, one at a time. The name is the one that older versions use, so that they wait for each other.
const inTurn = (f: () => Promise<void>): Promise<void> => (navigator.locks ? navigator.locks.request('eduloop-nube', f) : f());

async function oneRound(): Promise<void> {
  const link = state().link;
  if (!link) return;
  const account = service.open({ uid: link.uid, refresh: link.refresh }, (refresh) => save({ refresh }));
  await round({ state, change, now: Date.now, ...account });
}

let running: Promise<void> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let wait = EVERY;
/** While the account is being deleted, so as not to fill it again. */
let paused = false;

/** A complete synchronization. It never fails: the outcome stays in the situation. */
export function sync(): Promise<void> {
  running ??= (async () => {
    clearTimeout(timer);
    say('working');
    try {
      await inTurn(oneRound);
      wait = EVERY;
      say('up-to-date');
    } catch (e) {
      wait = Math.min(wait * 2, LONGEST_WAIT);
      if (e instanceof service.SessionExpired) {
        save({ refresh: '' });
        say('idle');
      } else if (e instanceof service.NoNetwork) say('offline');
      else say('failed', asNotice(e));
    } finally {
      running = null;
      // If something changed while it was being sent, it doesn't wait for the next minute.
      schedule(situation.phase === 'up-to-date' && needsUpload(state(), Date.now()) ? AFTER_CHANGE : wait);
    }
  })();
  return running;
}
const canSync = () => !paused && Boolean(state().link?.refresh) && document.visibilityState === 'visible';
function schedule(ms: number): void {
  clearTimeout(timer);
  timer = setTimeout(() => (canSync() ? void sync() : schedule(EVERY)), ms);
}

let connected = false;
export function connect(): void {
  if (connected) return;
  connected = true;
  let before = state();
  onChange(() => {
    const s = state();
    // Only the progress matters: the settings and the unfinished practice belong to this device.
    const changed = s.questions !== before.questions || s.lessons !== before.lessons || s.exams !== before.exams || s.profile !== before.profile || s.resets !== before.resets || s.points !== before.points;
    before = s;
    if (changed && !running && s.link?.refresh && situation.phase !== 'failed') schedule(AFTER_CHANGE);
  });
  addEventListener('online', () => canSync() && void sync());
  document.addEventListener('visibilitychange', () => {
    // On coming back it brings what other devices did; on leaving it uploads whatever is missing.
    if (!paused && state().link?.refresh && (document.visibilityState === 'visible' || needsUpload(state(), Date.now()))) void sync();
  });
  if (canSync()) void sync();
}

const randomName = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, '0')).join('');

export async function enter(email: string, password: string, isNew: boolean): Promise<void> {
  const who = await (isNew ? service.createAccount : service.signIn)(email, password);
  change((s) => ({
    ...s,
    // If it is the same account that got disconnected, it goes on where it was.
    link: s.link?.uid === who.uid ? { ...s.link, ...who } : { ...who, device: randomName(), n: 0, seen: 0, base: null, pending: null, when: 0 },
  }));
  connect();
  await running;
  await sync();
}
export const sendLink = service.sendLink;

/** Disconnects this device. The progress can be removed from here or stay. */
export function leave(remove: boolean): void {
  if (remove) startOver(false);
  else change((s) => ({ ...s, link: null }));
  say('idle');
}

/** Deletes the account and everything it stored. What this device has stays. */
export async function deleteAccount(password: string): Promise<void> {
  const { email } = state().link!;
  const who = await service.signIn(email, password);
  paused = true;
  try {
    await running;
    await service.open(who, () => {}).remove();
    leave(false);
  } finally {
    paused = false;
  }
}
