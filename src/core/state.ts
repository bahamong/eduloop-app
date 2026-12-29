import type { QuestionMark } from './review.ts';
import { MAX_LIVES, type Lives } from './lives.ts';
import type { Answer, Language } from './types.ts';

export const VERSION = 1;

export interface LessonMark {
  read: number;
  /** When the practice was finished for the first time. */
  done: number;
  /** Best percentage of answers right the first time. */
  best: number;
}
export interface ExamMark {
  best: number;
  attempts: number;
  last: number;
  passed: number;
}
export interface DayMark {
  points: number;
  right: number;
  wrong: number;
}
export interface Session {
  type: 'lesson' | 'review' | 'exam';
  /** A lesson, a module, "general" or "review". */
  id: string;
  /** Questions left. In a lesson, the ones you miss go back to the end. */
  queue: string[];
  /** Exams only: the question on screen. */
  pos: number;
  total: number;
  missed: string[];
  points: number;
  answers: Record<string, Answer>;
  seed: number;
}
export interface Settings {
  theme: 'auto' | 'light' | 'dark';
  contrast: boolean;
  dyslexia: boolean;
  /** Percentage: 90 to 150. */
  scale: number;
  lives: boolean;
  /** Time of the daily reminder ("19:00") or empty. Apps only. */
  reminder: string;
  language: Language;
}
/** What travels to the account. Settings and the unfinished practice belong to each device. */
export interface Progress {
  v: number;
  /** How many times it was started over: that way, erasing on one device isn't undone by what another one has. */
  resets: number;
  profile: { name: string; photo: string };
  points: number;
  lives: Lives;
  lessons: Record<string, LessonMark>;
  questions: Record<string, QuestionMark>;
  exams: Record<string, ExamMark>;
  days: Record<string, DayMark>;
}
/** The account this device is linked to. */
export interface Link {
  uid: string;
  email: string;
  /** Permission to stay signed in without typing the password. Empty if it no longer works. */
  refresh: string;
  /** This device, under a random name. */
  device: string;
  /** Number of the last upload that was tried, and of the last one known to have arrived. */
  n: number;
  seen: number;
  /** The last thing this device and the account had in common. */
  base: Progress | null;
  /** What was sent without knowing yet whether it arrived. */
  pending: Progress | null;
  /** Last time it was up to date. Zero: never. */
  when: number;
}
export interface State extends Progress {
  session: Session | null;
  settings: Settings;
  link: Link | null;
}

export function newState(language: Language = 'en'): State {
  return {
    v: VERSION,
    resets: 0,
    profile: { name: '', photo: '' },
    points: 0,
    lives: { n: MAX_LIVES, since: null },
    lessons: {},
    questions: {},
    exams: {},
    days: {},
    session: null,
    settings: { theme: 'auto', contrast: false, dyslexia: false, scale: 100, lives: true, reminder: '', language },
    link: null,
  };
}

export const progressOf = ({ v, resets, profile, points, lives, lessons, questions, exams, days }: Progress): Progress => ({ v, resets, profile, points, lives, lessons, questions, exams, days });

// --- Join two progresses (another tab or a file) without losing anything ---

export function join<T>(a: Record<string, T>, b: Record<string, T>, choose: (x: T, y: T, key: string) => T): Record<string, T> {
  const r = { ...a };
  for (const [k, v] of Object.entries(b)) r[k] = k in r ? choose(r[k]!, v, k) : v;
  return r;
}
/** The earliest date that isn't zero. */
export const earliest = (a: number, b: number) => (a && b ? Math.min(a, b) : a || b);

export function combine(own: State, other: State): State {
  return {
    ...own,
    profile: { name: own.profile.name || other.profile.name, photo: own.profile.photo || other.profile.photo },
    points: Math.max(own.points, other.points),
    lessons: join(own.lessons, other.lessons, (x, y) => ({
      read: earliest(x.read, y.read),
      done: earliest(x.done, y.done),
      best: Math.max(x.best, y.best),
    })),
    questions: join(own.questions, other.questions, (x, y) => (y.last > x.last ? y : x)),
    exams: join(own.exams, other.exams, (x, y) => ({
      best: Math.max(x.best, y.best),
      attempts: Math.max(x.attempts, y.attempts),
      last: y.attempts > x.attempts ? y.last : x.last,
      passed: earliest(x.passed, y.passed),
    })),
    days: join(own.days, other.days, (x, y) => (y.right + y.wrong > x.right + x.wrong ? y : x)),
  };
}
