import { describe, expect, test } from 'vitest';
import { LANGUAGES, readContent } from '../../tools/content.ts';
import { grade, solution } from '../../src/core/grade.ts';
import { combine, newState, type State } from '../../src/core/state.ts';
import * as game from '../../src/core/game.ts';
import * as progress from '../../src/core/progress.ts';
import { DAY_MS, dayOf } from '../../src/core/time.ts';
import type { Question } from '../../src/core/types.ts';

const { courses, errors, warnings } = readContent(`${import.meta.dirname}/../..`);
const { index } = courses.en;
const bankOf = (l: 'en' | 'es') => new Map(courses[l].modules.flatMap((m) => m.lessons.flatMap((x) => x.questions.map((q) => [q.id, q] as const))));
const bank = bankOf('en');
const see = (id: string): Question => bank.get(id)!;
const wrong = (q: Question) => (q.type === 'fill' || q.type === 'number' ? 'zzz' : q.type === 'choice' ? (q.correct + 1) % q.options.length : []);
const t0 = new Date(2026, 5, 10, 12).getTime();

/** Does a whole lesson; misses the given questions once. */
function doLesson(s: State, id: string, miss: number[] = [], now = t0) {
  const l = index.flatMap((m) => m.lessons).find((x) => x.id === id)!;
  s = game.startLesson(s, id, l.questions, 1);
  const pending = new Set(miss.map((i) => l.questions[i]!));
  while (s.session!.queue.length) {
    const q = see(s.session!.queue[0]!);
    s = game.respond(s, q, pending.delete(q.id) ? wrong(q) : solution(q), now).state;
  }
  return game.finishPractice(s, now);
}
const wholeCourse = () => index.reduce((s, m) => m.lessons.reduce((x, l) => doLesson(x, l.id).state, s), newState());

describe('the content', () => {
  test('has no errors in either language', () => {
    expect([...errors, ...warnings]).toEqual([]);
    for (const l of LANGUAGES) expect(courses[l].index).toHaveLength(10);
  });
  test.each(LANGUAGES)('every question accepts its solution and rejects a wrong answer (%s)', (l) => {
    for (const q of bankOf(l).values()) {
      expect(grade(q, solution(q)).right, q.id).toBe(true);
      expect(grade(q, wrong(q)).right, q.id).toBe(false);
    }
  });
  test('an answer given in one language is worth the same in the other', () => {
    const es = bankOf('es');
    expect([...es.keys()]).toEqual([...bank.keys()]);
    for (const q of bank.values()) {
      const other = es.get(q.id)!;
      expect(other.type, q.id).toBe(q.type);
      expect(grade(other, solution(q)).right, `${q.id}: English answer, Spanish question`).toBe(true);
      expect(grade(q, solution(other)).right, `${q.id}: Spanish answer, English question`).toBe(true);
      expect(grade(other, wrong(q)).right, q.id).toBe(false);
    }
  });
});

describe('lesson', () => {
  test('without misses it gives ten points per right answer and twenty more at the end', () => {
    const { state, summary } = doLesson(newState(), 'process-b');
    expect(summary).toMatchObject({ pct: 100, extra: 20, first: true });
    expect(state.points).toBe(summary.total * 10 + 20);
    expect(state.days[dayOf(t0)]!.points).toBe(state.points);
    expect(state.lives.n).toBe(5);
    expect(progress.isDone(state, 'process-b')).toBe(true);
  });
  test('a missed question costs a life, comes back at the end and is scheduled for tomorrow', () => {
    const { state, summary } = doLesson(newState(), 'process-b', [0, 3]);
    expect(state.lives.n).toBe(3);
    expect(summary.firstTry).toBe(summary.total - 2);
    expect(state.questions['process-b.1']).toMatchObject({ right: 1, wrong: 1, due: dayOf(t0) + 1 });
    expect(progress.dueToday(state, index, dayOf(t0))).toEqual([]);
    expect(progress.dueToday(state, index, dayOf(t0) + 1)).toEqual(['process-b.1', 'process-b.4']);
  });
  test('repeating it gives no more points', () => {
    const one = doLesson(newState(), 'process-b').state;
    const two = doLesson(one, 'process-b').state;
    expect(two.points).toBe(one.points);
  });
  test('with lives turned off, missing costs nothing', () => {
    const s = newState();
    s.settings.lives = false;
    expect(doLesson(s, 'process-b', [0, 1, 2, 3, 4, 5]).state.lives.n).toBe(5);
  });
});

describe('review', () => {
  test('costs no lives and gives one back', () => {
    let s = doLesson(newState(), 'process-b', [0, 1]).state;
    expect(s.lives.n).toBe(3);
    const tomorrow = t0 + DAY_MS;
    // A day later they are all back; three are left to see what the review does.
    s = { ...s, lives: { n: 3, since: tomorrow } };
    s = game.startReview(s, progress.dueToday(s, index, dayOf(tomorrow)), 1);
    const before = s.points;
    let q = see(s.session!.queue[0]!);
    s = game.respond(s, q, wrong(q), tomorrow).state;
    expect(s.lives.n).toBe(3);
    while (s.session!.queue.length) {
      q = see(s.session!.queue[0]!);
      s = game.respond(s, q, solution(q), tomorrow).state;
    }
    expect(s.lives.n).toBe(4);
    expect(s.points).toBe(before + 5);
    expect(game.finishPractice(s, tomorrow).state.session).toBeNull();
  });
});

describe('exam', () => {
  test('takes five questions from each lesson, without repeating', () => {
    for (let s = 0; s < 50; s++) {
      const ids = game.examQuestions(newState(), 'testing', index, s);
      expect(new Set(ids).size).toBe(10);
      expect(ids.filter((x) => x.startsWith('testing-a')).length).toBe(5);
    }
  });
  test('the general one takes two per module and only from finished lessons', () => {
    const ids = game.examQuestions(newState(), progress.GENERAL, index, 3);
    expect(ids).toHaveLength(20);
    expect(ids.every((x) => x.includes('-b.'))).toBe(true);
  });
  test('six out of ten pass and five do not', () => {
    for (const [right, passes] of [[6, true], [5, false]] as const) {
      let s = game.startExam(newState(), 'design', index, 1);
      const qs = s.session!.queue.map(see);
      qs.slice(0, right).forEach((q) => (s = game.noteExamAnswer(s, q.id, solution(q))));
      const r = game.finishExam(s, qs, t0);
      expect(r.summary).toMatchObject({ passed: passes, pct: right * 10 });
      expect(r.state.exams.design).toMatchObject({ attempts: 1, best: right * 10 });
      expect(r.state.lives.n).toBe(5);
      expect(r.state.points).toBe(passes ? 50 : 0);
    }
  });
});

describe('progress', () => {
  test('a single activity does not count as a quarter of the course', () => {
    let s = game.startLesson(newState(), 'process-b', index[0]!.lessons[0].questions, 1);
    s = game.respond(s, see(s.session!.queue[0]!), solution(see(s.session!.queue[0]!)), t0).state;
    expect(progress.totalProgress(s, index).pct).toBe(0);
    expect(progress.totalProgress(doLesson(newState(), 'process-b').state, index)).toEqual({ done: 1, total: 30, pct: 3 });
  });
  test('leads the way from the start to the end', () => {
    let s = newState();
    const seen: string[] = [];
    for (let i = 0; i < 40; i++) {
      const n = progress.nextStep(s, index);
      seen.push(n.type);
      if (n.type === 'end') break;
      if (n.type === 'lesson') s = doLesson(s, progress.lessonOf(n.module, n.level).id).state;
      else {
        const id = n.type === 'exam' ? n.module.id : progress.GENERAL;
        s = game.startExam(s, id, index, i);
        const qs = s.session!.queue.map(see);
        for (const q of qs) s = game.noteExamAnswer(s, q.id, solution(q));
        s = game.finishExam(s, qs, t0).state;
      }
    }
    expect(seen.at(-1)).toBe('end');
    expect(seen).toHaveLength(32);
    expect(progress.totalProgress(s, index).pct).toBe(100);
  });
  test('the general exam opens with the ten basic lessons', () => {
    expect(progress.opensGeneral(newState(), index)).toBe(false);
    expect(progress.opensGeneral(wholeCourse(), index)).toBe(true);
  });
  test('the streak does not break before the day is over', () => {
    const s = newState();
    s.days = { 100: { points: 1, right: 1, wrong: 0 }, 101: { points: 1, right: 1, wrong: 0 } };
    expect(progress.streak(s, 101)).toBe(2);
    expect(progress.streak(s, 102)).toBe(2);
    expect(progress.streak(s, 103)).toBe(0);
  });
  test('points out the topics that are hard', () => {
    const s = doLesson(newState(), 'testing-b', [0, 1, 2, 3, 4]).state;
    expect(progress.weakTopics(s, index).map((w) => w.module.id)).toEqual(['testing']);
    expect(progress.weakTopics(newState(), index)).toEqual([]);
  });
});

test('combining two devices loses no progress, and repeating it changes nothing', () => {
  const a = doLesson(newState(), 'process-b').state;
  const b = doLesson(newState(), 'design-b', [0]).state;
  const c = combine(a, b);
  expect(progress.isDone(c, 'process-b') && progress.isDone(c, 'design-b')).toBe(true);
  expect(combine(c, b)).toEqual(c);
});
