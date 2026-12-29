import type { DayMark, Session, State } from './state.ts';
import type { Answer, ModuleIndex, Question } from './types.ts';
import { grade } from './grade.ts';
import { generator, shuffle } from './random.ts';
import { gainLife, loseLife, MAX_LIVES } from './lives.ts';
import { mark } from './review.ts';
import { dayOf } from './time.ts';
import { GENERAL, isDone, PASS_MARK } from './progress.ts';

export const POINTS = { right: 10, review: 5, noMisses: 20, exam: 50 } as const;
export const PER_REVIEW = 10;
/** Right answers in a review that give a life back. */
export const RIGHT_FOR_LIFE = 5;
const DAYS_KEPT = 400;

function noteDay(s: State, now: number, change: Partial<DayMark>): Record<string, DayMark> {
  const today = dayOf(now);
  const d = s.days[today] ?? { points: 0, right: 0, wrong: 0 };
  const days: Record<string, DayMark> = { ...s.days, [today]: { points: d.points + (change.points ?? 0), right: d.right + (change.right ?? 0), wrong: d.wrong + (change.wrong ?? 0) } };
  for (const k of Object.keys(days)) if (Number(k) < today - DAYS_KEPT) delete days[k];
  return days;
}

const newSession = (type: Session['type'], id: string, queue: string[], seed: number): Session => ({
  type,
  id,
  queue,
  pos: 0,
  total: queue.length,
  missed: [],
  points: 0,
  answers: {},
  seed,
});

export function startLesson(s: State, id: string, questions: string[], seed: number): State {
  return { ...s, session: newSession('lesson', id, questions, seed) };
}

export function startReview(s: State, questions: string[], seed: number): State {
  return { ...s, session: newSession('review', 'review', questions.slice(0, PER_REVIEW), seed) };
}

/** Ten questions of the module, half from each level; or twenty of the whole course, two per module. */
export function examQuestions(s: State, id: string, modules: readonly ModuleIndex[], seed: number): string[] {
  const random = generator(seed);
  const m = modules.find((x) => x.id === id);
  if (m) return shuffle(m.lessons.flatMap((l) => shuffle(l.questions, random).slice(0, 5)), random);
  return shuffle(
    modules.flatMap((x) => {
      const seen = x.lessons.filter((l, i) => i === 0 || isDone(s, l.id)).flatMap((l) => l.questions);
      return shuffle(seen, random).slice(0, 2);
    }),
    random,
  );
}

export function startExam(s: State, id: string, modules: readonly ModuleIndex[], seed: number): State {
  return { ...s, session: newSession('exam', id, examQuestions(s, id, modules, seed), seed) };
}

export interface Effect {
  right: boolean;
  almost: boolean;
  points: number;
  lostLife: boolean;
  gainedLife: boolean;
}

/**
 * Answers the question at the front of the queue in a lesson or a review.
 * Everything is applied at once: if the page is closed before going on, nothing is repeated or lost.
 */
export function respond(s: State, q: Question, answer: Answer, now: number): { state: State; effect: Effect } {
  const session = s.session;
  if (!session || session.type === 'exam' || session.queue[0] !== q.id) throw new Error('There is no open question with that id');
  const { right, almost = false } = grade(q, answer);
  const previous = s.questions[q.id];
  const alreadyMissed = session.missed.includes(q.id);

  let points = 0;
  if (right && session.type === 'lesson' && !previous?.right) points = POINTS.right;
  if (right && session.type === 'review' && previous && previous.due <= dayOf(now) && !alreadyMissed) points = POINTS.review;

  let lives = s.lives;
  let lostLife = false;
  let gainedLife = false;
  if (s.settings.lives && !right && session.type === 'lesson') {
    lives = loseLife(lives, now);
    lostLife = true;
  }
  const rest = session.queue.slice(1);
  const missed = right || alreadyMissed ? session.missed : [...session.missed, q.id];
  const queue = right ? rest : [...rest, q.id];
  if (session.type === 'review' && right) {
    const done = session.total - queue.length;
    if (s.settings.lives && done === Math.min(RIGHT_FOR_LIFE, session.total) && lives.n < MAX_LIVES) {
      lives = gainLife(lives, now);
      gainedLife = true;
    }
  }
  return {
    state: {
      ...s,
      points: s.points + points,
      lives,
      // Seen again in the same session it doesn't change box: getting it right with the answer fresh proves nothing.
      questions: { ...s.questions, [q.id]: alreadyMissed && right ? { ...previous!, right: previous!.right + 1, last: now } : mark(previous, right, dayOf(now), now) },
      days: noteDay(s, now, { points, right: right ? 1 : 0, wrong: right ? 0 : 1 }),
      session: { ...session, queue, missed, points: session.points + points },
    },
    effect: { right, almost, points, lostLife, gainedLife },
  };
}

export interface PracticeSummary {
  type: 'lesson' | 'review';
  id: string;
  total: number;
  firstTry: number;
  pct: number;
  points: number;
  extra: number;
  /** First time this lesson is finished. */
  first: boolean;
}

/** Closes a lesson or a review whose queue is already empty. */
export function finishPractice(s: State, now: number): { state: State; summary: PracticeSummary } {
  const session = s.session;
  if (!session || session.type === 'exam' || session.queue.length) throw new Error('The practice is not finished');
  const firstTry = session.total - session.missed.length;
  const pct = Math.round((firstTry / session.total) * 100);
  const before = s.lessons[session.id];
  const first = session.type === 'lesson' && !before?.done;
  const extra = first && pct === 100 ? POINTS.noMisses : 0;
  return {
    state: {
      ...s,
      session: null,
      points: s.points + extra,
      days: extra ? noteDay(s, now, { points: extra }) : s.days,
      lessons:
        session.type === 'lesson'
          ? {
              ...s.lessons,
              [session.id]: { read: before?.read || now, done: before?.done || now, best: Math.max(before?.best ?? 0, pct) },
            }
          : s.lessons,
    },
    summary: { type: session.type, id: session.id, total: session.total, firstTry, pct, points: session.points + extra, extra, first },
  };
}

export function noteExamAnswer(s: State, id: string, answer: Answer | undefined): State {
  if (s.session?.type !== 'exam') return s;
  const answers = { ...s.session.answers };
  if (answer === undefined) delete answers[id];
  else answers[id] = answer;
  return { ...s, session: { ...s.session, answers } };
}

export function goToQuestion(s: State, pos: number): State {
  if (s.session?.type !== 'exam') return s;
  return { ...s, session: { ...s.session, pos: Math.max(0, Math.min(s.session.queue.length - 1, pos)) } };
}

export interface ExamSummary {
  id: string;
  pct: number;
  right: number;
  total: number;
  passed: boolean;
  points: number;
  detail: { id: string; right: boolean; answer: Answer | undefined }[];
}

export function finishExam(s: State, questions: Question[], now: number): { state: State; summary: ExamSummary } {
  const session = s.session;
  if (session?.type !== 'exam') throw new Error('There is no open exam');
  const detail = questions.map((q) => ({ id: q.id, right: grade(q, session.answers[q.id]).right, answer: session.answers[q.id] }));
  const right = detail.filter((d) => d.right).length;
  const pct = Math.round((right / detail.length) * 100);
  const passed = pct >= PASS_MARK;
  const before = s.exams[session.id] ?? { best: 0, attempts: 0, last: 0, passed: 0 };
  const points = passed && !before.passed ? POINTS.exam * (session.id === GENERAL ? 2 : 1) : 0;
  const marks = { ...s.questions };
  for (const d of detail) marks[d.id] = mark(marks[d.id], d.right, dayOf(now), now);
  return {
    state: {
      ...s,
      session: null,
      points: s.points + points,
      questions: marks,
      days: noteDay(s, now, { points, right, wrong: detail.length - right }),
      exams: {
        ...s.exams,
        [session.id]: {
          best: Math.max(before.best, pct),
          attempts: before.attempts + 1,
          last: pct,
          passed: before.passed || (passed ? now : 0),
        },
      },
    },
    summary: { id: session.id, pct, right, total: detail.length, passed, points, detail },
  };
}

export function markRead(s: State, id: string, now: number): State {
  const l = s.lessons[id];
  return l?.read ? s : { ...s, lessons: { ...s.lessons, [id]: { read: now, done: l?.done ?? 0, best: l?.best ?? 0 } } };
}
