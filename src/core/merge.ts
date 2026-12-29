import { earliest, join, newState, progressOf, type Progress } from './state.ts';
import { livesNow, MAX_LIVES, type Lives } from './lives.ts';

/** The same text for equal progresses, no matter in which order each thing was written down. */
export function fingerprint(p: Progress, now: number): string {
  return JSON.stringify({ ...progressOf(p), lives: livesNow(p.lives, now) }, (_, v: unknown) =>
    typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  );
}

/** Two progresses come from the same one if they share a mark made in the same millisecond. */
function related(a: Progress, b: Progress): boolean {
  return (
    Object.entries(a.lessons).some(([k, x]) => x.read > 0 && x.read === b.lessons[k]?.read) ||
    Object.entries(a.questions).some(([k, x]) => x.last > 0 && x.last === b.questions[k]?.last)
  );
}

/**
 * Joins what this device has with what the account has. `agreed` is the last thing both had in common: whatever this
 * device has on top of it is new and gets added, so work done offline on two devices is neither lost nor counted twice.
 * Without it, this is the first time: if both come from the same progress the larger one stays; if not, they add up.
 * If it was lost there is no way to know what is new, and the larger one stays.
 */
export function merge(here: Progress, there: Progress, agreed: Progress | 'lost' | null, now: number): Progress {
  if (here.resets !== there.resets) return here.resets > there.resets ? here : there;
  const empty = progressOf(newState());
  const base = agreed === 'lost' ? null : agreed;
  const b = base?.resets === here.resets ? base : empty;
  const larger = agreed === 'lost' || (!base && related(here, there));
  // Never subtracts: if this device lost its data, what the account has stays whole.
  const count = (x: number, y: number, z = 0) => (larger ? Math.max(x, y) : y + Math.max(0, x - z));
  // Whoever joins for the first time takes the name the account already has.
  const text = (k: 'name' | 'photo') => (base ? (here.profile[k] !== b.profile[k] ? here.profile[k] : there.profile[k]) : there.profile[k] || here.profile[k]);
  return {
    v: there.v,
    resets: there.resets,
    profile: { name: text('name'), photo: text('photo') },
    points: count(here.points, there.points, b.points),
    lives: joinLives(here.lives, there.lives, b.lives, now),
    lessons: join(here.lessons, there.lessons, (x, y) => ({ read: earliest(x.read, y.read), done: earliest(x.done, y.done), best: Math.max(x.best, y.best) })),
    questions: join(here.questions, there.questions, (x, y, k) => {
      const { box, due, last } = x.last > y.last ? x : y;
      return { right: count(x.right, y.right, b.questions[k]?.right), wrong: count(x.wrong, y.wrong, b.questions[k]?.wrong), box, due, last };
    }),
    exams: join(here.exams, there.exams, (x, y, k) => ({
      best: Math.max(x.best, y.best),
      attempts: count(x.attempts, y.attempts, b.exams[k]?.attempts),
      last: x.attempts > (b.exams[k]?.attempts ?? 0) ? x.last : y.last,
      passed: earliest(x.passed, y.passed),
    })),
    days: join(here.days, there.days, (x, y, k) => ({
      points: count(x.points, y.points, b.days[k]?.points),
      right: count(x.right, y.right, b.days[k]?.right),
      wrong: count(x.wrong, y.wrong, b.days[k]?.wrong),
    })),
  };
}

/** Whoever changed their lives wins; if both did, the lower count. */
function joinLives(here: Lives, there: Lives, base: Lives, now: number): Lives {
  const [x, y, b] = [here, there, base].map((l) => livesNow(l, now)) as [Lives, Lives, Lives];
  const equal = (p: Lives, q: Lives) => p.n === q.n && (p.n === MAX_LIVES || p.since === q.since);
  if (equal(x, b)) return y;
  if (equal(y, b)) return x;
  return x.n < y.n ? x : y;
}
