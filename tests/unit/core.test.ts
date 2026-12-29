import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { grade, readNumber, solution } from '../../src/core/grade.ts';
import { generator, scramble } from '../../src/core/random.ts';
import { DAY_MS, dayOf } from '../../src/core/time.ts';
import { gainLife, LIFE_EVERY_MS, livesNow, loseLife, MAX_LIVES, untilNextLife } from '../../src/core/lives.ts';
import { isDue, mark } from '../../src/core/review.ts';
import type { Question } from '../../src/core/types.ts';

const base = { id: 'x-b.1', prompt: '', explanation: '' };

describe('grading', () => {
  const fill: Question = { ...base, type: 'fill', answers: ['Deployment', 'WIP'], hint: '' };
  test.each([
    ['deployment', true],
    ['  DEPLOYMENT ', true],
    ['the deployment', true],
    ['deploymentt', true],
    ['wip', true],
    ['wap', false],
    ['', false],
    ['development', false],
  ])('filling in "%s" gives %s', (r, right) => expect(grade(fill, r).right).toBe(right));
  test('says when there was a typo and rejects two', () => {
    expect(grade(fill, 'deploiment')).toEqual({ right: true, almost: true });
    expect(grade(fill, 'deplyomnet').right).toBe(false);
  });
  test('accents and leading articles do not count', () => {
    expect(grade({ ...fill, answers: ['Regresión'] }, 'la regresion')).toEqual({ right: true });
    expect(grade({ ...fill, answers: ['An epic'] }, 'epic')).toEqual({ right: true });
  });

  const number: Question = { ...base, type: 'number', value: 6.5, unit: 'days', hint: '' };
  test.each([
    ['6.5', true],
    ['6,5', true],
    ['6,50 días', true],
    ['6.50 days', true],
    ['6', false],
    ['', false],
    ['six', false],
  ])('calculating "%s" gives %s', (r, right) => expect(grade(number, r).right).toBe(right));
  test('understands how each language groups thousands', () => {
    expect(readNumber('43,200', 'en')).toBe(43200);
    expect(readNumber('43.200', 'es')).toBe(43200);
    expect(readNumber('1,234.5', 'en')).toBe(1234.5);
    expect(readNumber('1.234,5', 'es')).toBe(1234.5);
    expect(readNumber('1,234,567 dollars', 'en')).toBe(1234567);
    expect(readNumber('1.234.567 pesos', 'es')).toBe(1234567);
    for (const l of ['en', 'es'] as const) {
      expect(readNumber('0.125', l)).toBe(0.125);
      expect(readNumber('0,125', l)).toBe(0.125);
      expect(readNumber('12.50', l)).toBe(12.5);
    }
  });
  test('accepts a thousand written either way', () => {
    for (const r of ['43200', '43,200', '43.200', '43 200']) expect(grade({ ...number, value: 43200 }, r).right, r).toBe(true);
  });

  const order: Question = { ...base, type: 'order', steps: ['a', 'b', 'c'] };
  test('ordering needs the whole order', () => {
    expect(grade(order, [0, 1, 2]).right).toBe(true);
    expect(grade(order, [0, 2, 1]).right).toBe(false);
    expect(grade(order, [0, 1]).right).toBe(false);
  });
  test('matching accepts either of two right sides with the same text', () => {
    const q: Question = { ...base, type: 'match', pairs: [['a', 'same'], ['b', 'same'], ['c', 'other']] };
    expect(grade(q, [1, 0, 2]).right).toBe(true);
    expect(grade(q, [2, 0, 1]).right).toBe(false);
  });
  test('no answer is always wrong', () => {
    for (const q of [fill, number, order]) expect(grade(q, undefined).right).toBe(false);
  });
  test('the solution of every type is right', () => {
    for (const q of [fill, number, order]) expect(grade(q, solution(q)).right).toBe(true);
  });
});

test('scrambling never gives the solved order and always keeps the items', () => {
  for (let s = 0; s < 500; s++) {
    const n = 2 + (s % 5);
    const r = scramble(n, generator(s));
    expect(r).not.toEqual([...r].sort((a, b) => a - b));
    expect([...r].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
  }
});

describe('lives', () => {
  const t0 = 1_800_000_000_000;
  test('one comes back every twenty minutes, and reloading gives nothing away', () => {
    let l = { n: MAX_LIVES, since: null as number | null };
    l = loseLife(l, t0);
    l = loseLife(l, t0 + 1000);
    expect(l.n).toBe(3);
    // In an earlier version, reloading ten times after 20 minutes filled them all.
    for (let i = 0; i < 10; i++) l = livesNow(l, t0 + LIFE_EVERY_MS + i);
    expect(l.n).toBe(4);
    expect(livesNow(l, t0 + LIFE_EVERY_MS * 2)).toEqual({ n: 5, since: null });
  });
  test('says how long is left and never goes below zero', () => {
    let l = { n: 1, since: null as number | null };
    l = loseLife(loseLife(l, t0), t0);
    expect(l.n).toBe(0);
    expect(untilNextLife(l, t0 + 60_000)).toBe(LIFE_EVERY_MS - 60_000);
    expect(gainLife(l, t0).n).toBe(1);
  });
  test('a clock that runs behind does not break the count', () => {
    const l = loseLife({ n: 5, since: null }, t0);
    expect(livesNow(l, t0 - DAY_MS).n).toBe(4);
    expect(untilNextLife(livesNow(l, t0 - DAY_MS), t0 - DAY_MS)).toBeLessThanOrEqual(LIFE_EVERY_MS);
  });
});

describe('spaced review', () => {
  test('a miss comes back tomorrow and each right answer on time pushes it further', () => {
    let m = mark(undefined, false, 100, 1);
    expect(m.due).toBe(101);
    expect(isDue(m, 100)).toBe(false);
    expect(isDue(m, 101)).toBe(true);
    m = mark(m, true, 101, 2);
    expect(m.due).toBe(104);
    m = mark(m, true, 104, 3);
    expect(m.due).toBe(111);
    m = mark(m, true, 111, 4);
    expect(m.due).toBe(127);
    m = mark(m, true, 127, 5);
    expect(isDue(m, 9999)).toBe(false);
  });
  test('getting it right early does not push it further', () => {
    const m = mark(mark(undefined, false, 100, 1), true, 100, 2);
    expect(m.due).toBe(101);
    expect(m.right).toBe(1);
  });
});

test('the day changes at midnight, local time', () => {
  const before = new Date(2026, 5, 10, 23, 59).getTime();
  const after = new Date(2026, 5, 11, 0, 1).getTime();
  expect(dayOf(after) - dayOf(before)).toBe(1);
  expect(dayOf(new Date(2026, 5, 10, 0, 1).getTime())).toBe(dayOf(before));
});

test('the iPhone app has the same version as package.json (Android reads it from there)', () => {
  const root = `${import.meta.dirname}/../..`;
  const { version } = JSON.parse(readFileSync(`${root}/package.json`, 'utf8')) as { version: string };
  const iphone = JSON.parse(readFileSync(`${root}/iphone/app.json`, 'utf8')) as { expo: { version: string } };
  expect(iphone.expo.version).toBe(version);
});
