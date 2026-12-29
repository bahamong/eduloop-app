export const MAX_LIVES = 5;
export const LIFE_EVERY_MS = 20 * 60_000;

export interface Lives {
  n: number;
  /** When the next life started counting. `null` if they are full. */
  since: number | null;
}

/** Adds the lives that already came back and moves the mark forward, so none is counted twice. */
export function livesNow(l: Lives, now: number): Lives {
  if (l.n >= MAX_LIVES) return l.n === MAX_LIVES && l.since === null ? l : { n: MAX_LIVES, since: null };
  // No mark, or a mark in the future (the device clock changed): start counting now.
  if (l.since === null || l.since > now) return { n: l.n, since: now };
  const back = Math.floor((now - l.since) / LIFE_EVERY_MS);
  if (back === 0) return l;
  const n = Math.min(MAX_LIVES, l.n + back);
  return { n, since: n === MAX_LIVES ? null : l.since + back * LIFE_EVERY_MS };
}

export function loseLife(l: Lives, now: number): Lives {
  const a = livesNow(l, now);
  return { n: Math.max(0, a.n - 1), since: a.since ?? now };
}

export function gainLife(l: Lives, now: number): Lives {
  const a = livesNow(l, now);
  const n = Math.min(MAX_LIVES, a.n + 1);
  return { n, since: n === MAX_LIVES ? null : a.since };
}

export function untilNextLife(l: Lives, now: number): number {
  return l.since === null ? 0 : Math.max(0, l.since + LIFE_EVERY_MS - now);
}
