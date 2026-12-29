import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import * as saved from '../../src/core/saved.ts';
import { newState, progressOf } from '../../src/core/state.ts';

/** Written by the code of version 2.1, when everything was in Spanish: twelve lessons, an exam passed and another halfway. */
const OLD = readFileSync(`${import.meta.dirname}/saved-by-2.1.json`, 'utf8');

describe('data from before the names were in English', () => {
  test('is understood whole', () => {
    const s = saved.deserialize(OLD)!;
    expect(s).toMatchObject({
      resets: 2,
      profile: { name: 'Ana' },
      points: 1060,
      lives: { n: 0, since: 1_800_000_002_000 },
      settings: { theme: 'dark', contrast: false, dyslexia: true, scale: 120, lives: true, reminder: '19:30' },
      link: { uid: 'u1', email: 'ana@example.com', refresh: 'r', device: 'cel', n: 3, seen: 3, pending: null },
      session: { type: 'exam', id: 'design', total: 10, pos: 6 },
      exams: { testing: { best: 100, attempts: 1, last: 100 } },
    });
    expect(Object.keys(s.lessons)).toEqual([...['process', 'models', 'agile', 'requirements', 'design', 'construction', 'testing', 'deployment', 'maintenance', 'management'].map((x) => `${x}-b`), 'design-a', 'testing-a']);
    expect(s.questions['process-b.2']).toMatchObject({ right: 1, wrong: 1, box: 1 });
    expect(s.session!.queue.every((id) => id.startsWith('design-'))).toBe(true);
    expect(Object.keys(s.session!.answers)).toEqual(s.session!.queue.slice(0, 6));
    expect(s.link!.base).toEqual(progressOf(s));
  });
  test('stays in Spanish, as those people had it', () => expect(saved.deserialize(OLD)!.settings.language).toBe('es'));
  test('is written with the same names, so that installed apps keep understanding the account', () => {
    const old = JSON.parse(OLD);
    old.ajustes.idioma = 'es';
    expect(JSON.parse(saved.serialize(saved.deserialize(OLD)!))).toEqual(old);
    const { v, cero, perfil, puntos, vidas, lecciones, preguntas, examenes, dias } = old;
    expect(JSON.parse(saved.serializeAccount(saved.readProgress(old)!, { cel: 3 }))).toEqual({ v, cero, perfil, puntos, vidas, lecciones, preguntas, examenes, dias, equipos: { cel: 3 } });
  });
  test('an exported file goes back in', () => {
    const s = saved.deserialize(OLD)!;
    expect(saved.deserialize(saved.serializeFile(s))).toEqual({ ...s, session: null, link: null });
  });
});

test('the chosen language is saved', () => {
  for (const l of ['en', 'es'] as const) expect(saved.deserialize(saved.serialize(newState(l)))).toEqual(newState(l));
});
test('ids go and come back, also those of modules without an old name', () => {
  for (const id of ['process-b.3', 'design-a', 'general', 'review', 'security-b.1']) expect(saved.fromSavedId(saved.toSavedId(id))).toBe(id);
  expect(saved.toSavedId('design-a.12')).toBe('diseno-a.12');
});
test('rejects what is not a progress', () => {
  for (const x of [null, 5, 'hello', [], {}, { v: '1' }, { v: 99 }]) expect(saved.readState(x)).toBeNull();
  expect(saved.deserialize('{broken')).toBeNull();
});
test('repairs what is damaged and keeps the rest', () => {
  const s = saved.readState({ v: 1, puntos: -5, vidas: { n: 99 }, perfil: { nombre: 'Ana', foto: 'javascript:1' }, lecciones: { 'proceso-b': { hecha: 5, mejor: 400 }, __proto__x: 3 }, preguntas: 'nothing', ajustes: { escala: 9999, tema: 'pink', idioma: 'fr' } })!;
  expect(s).toMatchObject({ points: 0, lives: { n: 5, since: null }, profile: { name: 'Ana', photo: '' }, questions: {}, settings: { scale: 150, theme: 'auto', lives: true, language: 'es' } });
  expect(s.lessons['process-b']).toEqual({ read: 0, done: 5, best: 100 });
});
test('a practice halfway survives saving and reading', () => {
  const s = newState();
  s.session = { type: 'lesson', id: 'process-b', queue: ['process-b.2', 'process-b.1'], pos: 0, total: 3, missed: ['process-b.1'], points: 10, answers: {}, seed: 7 };
  expect(saved.deserialize(saved.serialize(s))).toEqual(s);
});
test('the data of a newer version is told apart from what makes no sense', () => {
  expect(saved.deserializeAccount('{"v":99}')).toEqual({ progress: null, newer: true });
  expect(saved.deserializeAccount('{broken')).toEqual({ progress: null, newer: false });
});
