import type { State } from './state.ts';
import type { LessonIndex, Level, ModuleIndex } from './types.ts';
import { isDue } from './review.ts';

export const PASS_MARK = 60;
export const GENERAL = 'general';

export const lessonOf = (m: ModuleIndex, level: Level): LessonIndex => m.lessons[level === 'basic' ? 0 : 1];
export const isDone = (s: State, id: string): boolean => (s.lessons[id]?.done ?? 0) > 0;
export const hasPassed = (s: State, id: string): boolean => (s.exams[id]?.passed ?? 0) > 0;

export interface ModuleProgress {
  basic: boolean;
  advanced: boolean;
  exam: boolean;
  /** Whether it can be opened: advanced asks for basic, and the exam asks for both. */
  opensAdvanced: boolean;
  opensExam: boolean;
  /** From 0 to 3. */
  steps: number;
}

export function moduleProgress(s: State, m: ModuleIndex): ModuleProgress {
  const basic = isDone(s, m.lessons[0].id);
  const advanced = isDone(s, m.lessons[1].id);
  const exam = hasPassed(s, m.id);
  return {
    basic,
    advanced,
    exam,
    opensAdvanced: basic || advanced,
    opensExam: (basic && advanced) || exam,
    steps: Number(basic) + Number(advanced) + Number(exam),
  };
}

/** Percentage of the whole course, not only of what was already started. */
export function totalProgress(s: State, modules: readonly ModuleIndex[]): { done: number; total: number; pct: number } {
  const done = modules.reduce((sum, m) => sum + moduleProgress(s, m).steps, 0);
  const total = modules.length * 3;
  return { done, total, pct: total ? Math.floor((done / total) * 100) : 0 };
}

/** The general exam opens after finishing every basic lesson. */
export const opensGeneral = (s: State, modules: readonly ModuleIndex[]): boolean => hasPassed(s, GENERAL) || modules.every((m) => isDone(s, m.lessons[0].id));

export type Next =
  | { type: 'resume' }
  | { type: 'lesson'; module: ModuleIndex; level: Level }
  | { type: 'exam'; module: ModuleIndex }
  | { type: 'general' }
  | { type: 'end' };

/** What to do next: whatever was left halfway, then the first module started and not finished, then a new one. */
export function nextStep(s: State, modules: readonly ModuleIndex[]): Next {
  if (s.session) return { type: 'resume' };
  const started = modules.find((m) => {
    const p = moduleProgress(s, m);
    return p.steps > 0 && p.steps < 3;
  });
  const m = started ?? modules.find((x) => moduleProgress(s, x).steps === 0);
  if (!m) return hasPassed(s, GENERAL) ? { type: 'end' } : { type: 'general' };
  const p = moduleProgress(s, m);
  if (!p.basic) return { type: 'lesson', module: m, level: 'basic' };
  if (!p.advanced) return { type: 'lesson', module: m, level: 'advanced' };
  return { type: 'exam', module: m };
}

export interface WeakTopic {
  module: ModuleIndex;
  wrong: number;
  attempts: number;
  pct: number;
}

/** Modules with more than 30% wrong, and at least four answers so that the figure means something. */
export function weakTopics(s: State, modules: readonly ModuleIndex[]): WeakTopic[] {
  return modules
    .map((module) => {
      let right = 0;
      let wrong = 0;
      for (const l of module.lessons)
        for (const id of l.questions) {
          right += s.questions[id]?.right ?? 0;
          wrong += s.questions[id]?.wrong ?? 0;
        }
      const attempts = right + wrong;
      return { module, wrong, attempts, pct: attempts ? Math.round((wrong / attempts) * 100) : 0 };
    })
    .filter((w) => w.attempts >= 4 && w.pct > 30)
    .sort((x, y) => y.pct - x.pct)
    .slice(0, 3);
}

/** Days in a row with practice. Today doesn't count against it yet. */
export function streak(s: State, today: number): number {
  let d = s.days[today] ? today : today - 1;
  let n = 0;
  while (s.days[d]) {
    n++;
    d--;
  }
  return n;
}

export function lastWeek(s: State, today: number): { day: number; points: number }[] {
  return Array.from({ length: 7 }, (_, i) => ({ day: today - 6 + i, points: s.days[today - 6 + i]?.points ?? 0 }));
}

export function accuracy(s: State): { right: number; wrong: number; pct: number | null } {
  let right = 0;
  let wrong = 0;
  for (const m of Object.values(s.questions)) {
    right += m.right;
    wrong += m.wrong;
  }
  return { right, wrong, pct: right + wrong ? Math.round((right / (right + wrong)) * 100) : null };
}

const existing = (modules: readonly ModuleIndex[]) => new Set(modules.flatMap((m) => m.lessons.flatMap((l) => l.questions)));

/** Questions to review today, from the most overdue to the most recent. */
export function dueToday(s: State, modules: readonly ModuleIndex[], today: number): string[] {
  const exist = existing(modules);
  return Object.entries(s.questions)
    .filter(([id, m]) => exist.has(id) && isDue(m, today))
    .sort((x, y) => x[1].due - y[1].due || y[1].wrong - x[1].wrong || x[0].localeCompare(y[0]))
    .map(([id]) => id);
}

/** Free practice when nothing is due: first what has been hardest, then the oldest. */
export function forPractice(s: State, modules: readonly ModuleIndex[]): string[] {
  const exist = existing(modules);
  const difficulty = (id: string) => s.questions[id]!.wrong / (s.questions[id]!.right + s.questions[id]!.wrong || 1);
  return Object.keys(s.questions)
    .filter((id) => exist.has(id))
    .sort((x, y) => difficulty(y) - difficulty(x) || s.questions[x]!.last - s.questions[y]!.last);
}
