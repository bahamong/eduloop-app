import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { corregir, leerNumero, solucion } from '../../src/nucleo/corregir.ts';
import { desordenar, generador } from '../../src/nucleo/azar.ts';
import { diaDe, DIA_MS } from '../../src/nucleo/tiempo.ts';
import { faltaParaVida, ganarVida, perderVida, VIDA_CADA_MS, VIDAS_MAX, vidasAlDia } from '../../src/nucleo/vidas.ts';
import { marcar, tocaHoy } from '../../src/nucleo/repaso.ts';
import type { Pregunta } from '../../src/nucleo/tipos.ts';

const base = { id: 'x-b.1', enunciado: '', explicacion: '' };

describe('corregir', () => {
  const completar: Pregunta = { ...base, tipo: 'completar', respuestas: ['Despliegue', 'WIP'], pista: '' };
  test.each([
    ['despliegue', true],
    ['  DESPLIEGUE ', true],
    ['desplieguee', true],
    ['wip', true],
    ['wap', false],
    ['', false],
    ['desarrollo', false],
  ])('completar "%s" da %s', (r, bien) => expect(corregir(completar, r).bien).toBe(bien));
  test('avisa cuando hubo un error de escritura y rechaza dos', () => {
    expect(corregir(completar, 'desplieque')).toEqual({ bien: true, casi: true });
    expect(corregir(completar, 'desplege').bien).toBe(false);
  });
  test('las tildes no cuentan', () => expect(corregir({ ...completar, respuestas: ['Regresión'] }, 'regresion')).toEqual({ bien: true }));

  const calcular: Pregunta = { ...base, tipo: 'calcular', valor: 6.5, unidad: 'días', pista: '' };
  test.each([
    ['6.5', true],
    ['6,5', true],
    ['6,50 días', true],
    ['6', false],
    ['', false],
    ['seis', false],
  ])('calcular "%s" da %s', (r, bien) => expect(corregir(calcular, r).bien).toBe(bien));
  test('entiende separadores de miles', () => {
    expect(leerNumero('43.200')).toBe(43200);
    expect(leerNumero('1.234,5')).toBe(1234.5);
    expect(leerNumero('1.234.567 pesos')).toBe(1234567);
    expect(leerNumero('0.125')).toBe(0.125);
    expect(leerNumero('12.50')).toBe(12.5);
  });

  const ordenar: Pregunta = { ...base, tipo: 'ordenar', pasos: ['a', 'b', 'c'] };
  test('ordenar exige todo el orden', () => {
    expect(corregir(ordenar, [0, 1, 2]).bien).toBe(true);
    expect(corregir(ordenar, [0, 2, 1]).bien).toBe(false);
    expect(corregir(ordenar, [0, 1]).bien).toBe(false);
  });
  test('conectar acepta dos derechas con el mismo texto', () => {
    const p: Pregunta = { ...base, tipo: 'conectar', pares: [['a', 'igual'], ['b', 'igual'], ['c', 'otro']] };
    expect(corregir(p, [1, 0, 2]).bien).toBe(true);
    expect(corregir(p, [2, 0, 1]).bien).toBe(false);
  });
  test('sin respuesta siempre es incorrecto', () => {
    for (const p of [completar, calcular, ordenar]) expect(corregir(p, undefined).bien).toBe(false);
  });
  test('la solución de cada tipo se da por buena', () => {
    for (const p of [completar, calcular, ordenar]) expect(corregir(p, solucion(p)).bien).toBe(true);
  });
});

test('desordenar nunca entrega el orden resuelto y siempre conserva los elementos', () => {
  for (let s = 0; s < 500; s++) {
    const n = 2 + (s % 5);
    const r = desordenar(n, generador(s));
    expect(r).not.toEqual([...r].sort((a, b) => a - b));
    expect([...r].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
  }
});

describe('vidas', () => {
  const t0 = 1_800_000_000_000;
  test('se recupera una cada veinte minutos, sin regalar más al recargar', () => {
    let v = { n: VIDAS_MAX, desde: null as number | null };
    v = perderVida(v, t0);
    v = perderVida(v, t0 + 1000);
    expect(v.n).toBe(3);
    // En la versión anterior, recargar diez veces a los 20 minutos llenaba las vidas.
    for (let i = 0; i < 10; i++) v = vidasAlDia(v, t0 + VIDA_CADA_MS + i);
    expect(v.n).toBe(4);
    expect(vidasAlDia(v, t0 + VIDA_CADA_MS * 2)).toEqual({ n: 5, desde: null });
  });
  test('dice cuánto falta y no baja de cero', () => {
    let v = { n: 1, desde: null as number | null };
    v = perderVida(perderVida(v, t0), t0);
    expect(v.n).toBe(0);
    expect(faltaParaVida(v, t0 + 60_000)).toBe(VIDA_CADA_MS - 60_000);
    expect(ganarVida(v, t0).n).toBe(1);
  });
  test('un reloj atrasado no rompe la cuenta', () => {
    const v = perderVida({ n: 5, desde: null }, t0);
    expect(vidasAlDia(v, t0 - DIA_MS).n).toBe(4);
    expect(faltaParaVida(vidasAlDia(v, t0 - DIA_MS), t0 - DIA_MS)).toBeLessThanOrEqual(VIDA_CADA_MS);
  });
});

describe('repaso espaciado', () => {
  test('un fallo vuelve mañana y cada acierto a tiempo la aleja más', () => {
    let m = marcar(undefined, false, 100, 1);
    expect(m.toca).toBe(101);
    expect(tocaHoy(m, 100)).toBe(false);
    expect(tocaHoy(m, 101)).toBe(true);
    m = marcar(m, true, 101, 2);
    expect(m.toca).toBe(104);
    m = marcar(m, true, 104, 3);
    expect(m.toca).toBe(111);
    m = marcar(m, true, 111, 4);
    expect(m.toca).toBe(127);
    m = marcar(m, true, 127, 5);
    expect(tocaHoy(m, 9999)).toBe(false);
  });
  test('acertar antes de tiempo no la aleja', () => {
    const m = marcar(marcar(undefined, false, 100, 1), true, 100, 2);
    expect(m.toca).toBe(101);
    expect(m.a).toBe(1);
  });
});

test('el día cambia a medianoche en la hora local', () => {
  const antes = new Date(2026, 5, 10, 23, 59).getTime();
  const despues = new Date(2026, 5, 11, 0, 1).getTime();
  expect(diaDe(despues) - diaDe(antes)).toBe(1);
  expect(diaDe(new Date(2026, 5, 10, 0, 1).getTime())).toBe(diaDe(antes));
});

describe('versión de las apps', () => {
  test('es la misma en iOS y en package.json (Android la lee de ahí)', () => {
    const raiz = `${import.meta.dirname}/../..`;
    const { version } = JSON.parse(readFileSync(`${raiz}/package.json`, 'utf8')) as { version: string };
    const ios = [...readFileSync(`${raiz}/ios/App/App.xcodeproj/project.pbxproj`, 'utf8').matchAll(/MARKETING_VERSION = ([\d.]+);/g)].map((m) => m[1]);
    expect(new Set(ios)).toEqual(new Set([version]));
  });
});
