import { describe, expect, test } from 'vitest';
import { readContent } from '../../tools/content.ts';
import { deserialize, LMS_LIMIT, serializeLms } from '../../src/core/saved.ts';
import { newState, type State } from '../../src/core/state.ts';

const { modules } = readContent(`${import.meta.dirname}/../..`).courses.en;

describe('what is saved in the learning platform', () => {
  test.each(modules.map((m) => [m.id, m] as const))('%s finished, with the exam halfway, fits in the limit of SCORM 1.2', (_, m) => {
    const qs = m.lessons.flatMap((l) => l.questions);
    const s: State = {
      ...newState(),
      points: 99_999,
      profile: { name: 'Ana María Rojas Peña', photo: `data:image/webp;base64,${'A'.repeat(9000)}` },
      lessons: Object.fromEntries(m.lessons.map((l) => [l.id, { read: 5, done: 12, best: 100 }])),
      questions: Object.fromEntries(qs.map((q) => [q.id, { right: 12, wrong: 12, box: 3, due: 20_999, last: 20_990 }])),
      exams: { [m.id]: { best: 90, attempts: 12, last: 80, passed: 1 } },
      days: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [20_900 + i, { points: 120, right: 12, wrong: 3 }])),
      session: { type: 'exam', id: m.id, queue: qs.slice(0, 10).map((q) => q.id), pos: 9, total: 10, missed: [], points: 0, seed: 999_999_999, answers: Object.fromEntries(qs.slice(0, 10).map((q) => [q.id, 'construcción'])) },
    };
    const text = serializeLms(s);
    expect(text.length).toBeLessThanOrEqual(LMS_LIMIT);
    // Without loose accents, which some platforms damage, but they come back when it is read.
    expect(text).toMatch(/^[\x20-\x7e]*$/);
    const back = deserialize(text)!;
    expect(back.session?.answers[qs[0]!.id]).toBe('construcción');
    expect(back.questions).toEqual(s.questions);
    expect(back.exams).toEqual(s.exams);
    expect(back.profile).toEqual({ name: '', photo: '' });
  });
});
