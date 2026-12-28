import { describe, expect, test } from 'vitest';
import { leerContenido } from '../../herramientas/contenido.ts';
import { corregir, solucion } from '../../src/nucleo/corregir.ts';
import { combinar, estadoNuevo, sanear, type Estado } from '../../src/nucleo/estado.ts';
import * as juego from '../../src/nucleo/juego.ts';
import * as progreso from '../../src/nucleo/progreso.ts';
import { diaDe, DIA_MS } from '../../src/nucleo/tiempo.ts';
import type { Pregunta } from '../../src/nucleo/tipos.ts';

const { indice, modulos, errores } = leerContenido(`${import.meta.dirname}/../..`);
const banco = new Map(modulos.flatMap((m) => m.lecciones.flatMap((l) => l.preguntas.map((p) => [p.id, p] as const))));
const ver = (id: string): Pregunta => banco.get(id)!;
const mal = (p: Pregunta) => (p.tipo === 'completar' || p.tipo === 'calcular' ? 'zzz' : p.tipo === 'opcion' ? (p.correcta + 1) % p.opciones.length : []);
const t0 = new Date(2026, 5, 10, 12).getTime();

/** Hace una lección completa; falla una vez las preguntas indicadas. */
function hacerLeccion(e: Estado, id: string, fallar: number[] = [], ahora = t0) {
  const l = indice.flatMap((m) => m.lecciones).find((x) => x.id === id)!;
  e = juego.empezarLeccion(e, id, l.preguntas, 1);
  const pendientes = new Set(fallar.map((i) => l.preguntas[i]!));
  while (e.sesion!.cola.length) {
    const p = ver(e.sesion!.cola[0]!);
    e = juego.responder(e, p, pendientes.delete(p.id) ? mal(p) : solucion(p), ahora).estado;
  }
  return juego.terminarPractica(e, ahora);
}
const cursoHecho = () => indice.reduce((e, m) => m.lecciones.reduce((x, l) => hacerLeccion(x, l.id).estado, e), estadoNuevo());

test('el contenido del curso no tiene errores', () => {
  expect(errores).toEqual([]);
  expect(indice).toHaveLength(10);
});
test('toda pregunta acepta su solución y rechaza una respuesta equivocada', () => {
  for (const p of banco.values()) {
    expect(corregir(p, solucion(p)).bien, p.id).toBe(true);
    expect(corregir(p, mal(p)).bien, p.id).toBe(false);
  }
});

describe('lección', () => {
  test('sin fallos da diez puntos por acierto y veinte más al final', () => {
    const { estado, resumen } = hacerLeccion(estadoNuevo(), 'proceso-b');
    expect(resumen).toMatchObject({ pct: 100, extra: 20, estrena: true });
    expect(estado.puntos).toBe(resumen.total * 10 + 20);
    expect(estado.dias[diaDe(t0)]!.p).toBe(estado.puntos);
    expect(estado.vidas.n).toBe(5);
    expect(progreso.hecha(estado, 'proceso-b')).toBe(true);
  });
  test('una pregunta fallada cuesta una vida, vuelve al final y se programa para mañana', () => {
    const { estado, resumen } = hacerLeccion(estadoNuevo(), 'proceso-b', [0, 3]);
    expect(estado.vidas.n).toBe(3);
    expect(resumen.primera).toBe(resumen.total - 2);
    expect(estado.preguntas['proceso-b.1']).toMatchObject({ a: 1, f: 1, toca: diaDe(t0) + 1 });
    expect(progreso.pendientes(estado, indice, diaDe(t0))).toEqual([]);
    expect(progreso.pendientes(estado, indice, diaDe(t0) + 1)).toEqual(['proceso-b.1', 'proceso-b.4']);
  });
  test('repetirla no da puntos otra vez', () => {
    const uno = hacerLeccion(estadoNuevo(), 'proceso-b').estado;
    const dos = hacerLeccion(uno, 'proceso-b').estado;
    expect(dos.puntos).toBe(uno.puntos);
  });
  test('con las vidas apagadas, fallar no cuesta', () => {
    const e = estadoNuevo();
    e.ajustes.vidas = false;
    expect(hacerLeccion(e, 'proceso-b', [0, 1, 2, 3, 4, 5]).estado.vidas.n).toBe(5);
  });
  test('una sesión a medias sobrevive a guardarla y leerla', () => {
    let e = juego.empezarLeccion(estadoNuevo(), 'proceso-b', indice[0]!.lecciones[0].preguntas, 7);
    const p = ver(e.sesion!.cola[0]!);
    e = juego.responder(e, p, mal(p), t0).estado;
    expect(sanear(JSON.parse(JSON.stringify(e)))).toEqual(e);
    expect(progreso.siguiente(e, indice).tipo).toBe('retomar');
  });
});

describe('repaso', () => {
  test('no cuesta vidas y devuelve una', () => {
    let e = hacerLeccion(estadoNuevo(), 'proceso-b', [0, 1]).estado;
    expect(e.vidas.n).toBe(3);
    const manana = t0 + DIA_MS;
    // Un día después ya volvieron todas; se dejan tres para ver qué hace el repaso.
    e = { ...e, vidas: { n: 3, desde: manana } };
    e = juego.empezarRepaso(e, progreso.pendientes(e, indice, diaDe(manana)), 1);
    const antes = e.puntos;
    let p = ver(e.sesion!.cola[0]!);
    e = juego.responder(e, p, mal(p), manana).estado;
    expect(e.vidas.n).toBe(3);
    while (e.sesion!.cola.length) {
      p = ver(e.sesion!.cola[0]!);
      e = juego.responder(e, p, solucion(p), manana).estado;
    }
    expect(e.vidas.n).toBe(4);
    expect(e.puntos).toBe(antes + 5);
    expect(juego.terminarPractica(e, manana).estado.sesion).toBeNull();
  });
});

describe('examen', () => {
  test('toma cinco preguntas de cada lección, sin repetir', () => {
    for (let s = 0; s < 50; s++) {
      const ids = juego.preguntasExamen(estadoNuevo(), 'pruebas', indice, s);
      expect(new Set(ids).size).toBe(10);
      expect(ids.filter((x) => x.startsWith('pruebas-a')).length).toBe(5);
    }
  });
  test('el general toma dos por módulo y solo de lecciones hechas', () => {
    const ids = juego.preguntasExamen(estadoNuevo(), progreso.GENERAL, indice, 3);
    expect(ids).toHaveLength(20);
    expect(ids.every((x) => x.includes('-b.'))).toBe(true);
  });
  test('se aprueba con seis de diez y no con cinco', () => {
    for (const [buenas, aprueba] of [[6, true], [5, false]] as const) {
      let e = juego.empezarExamen(estadoNuevo(), 'diseno', indice, 1);
      const ps = e.sesion!.cola.map(ver);
      ps.slice(0, buenas).forEach((p) => (e = juego.anotarExamen(e, p.id, solucion(p))));
      const r = juego.terminarExamen(e, ps, t0);
      expect(r.resumen).toMatchObject({ aprobado: aprueba, pct: buenas * 10 });
      expect(r.estado.examenes.diseno).toMatchObject({ intentos: 1, mejor: buenas * 10 });
      expect(r.estado.vidas.n).toBe(5);
      expect(r.estado.puntos).toBe(aprueba ? 50 : 0);
    }
  });
});

describe('progreso', () => {
  test('una sola actividad no cuenta como un cuarto del curso', () => {
    let e = juego.empezarLeccion(estadoNuevo(), 'proceso-b', indice[0]!.lecciones[0].preguntas, 1);
    e = juego.responder(e, ver(e.sesion!.cola[0]!), solucion(ver(e.sesion!.cola[0]!)), t0).estado;
    expect(progreso.avanceTotal(e, indice).pct).toBe(0);
    expect(progreso.avanceTotal(hacerLeccion(estadoNuevo(), 'proceso-b').estado, indice)).toEqual({ hechos: 1, total: 30, pct: 3 });
  });
  test('lleva de la mano desde el inicio hasta el final', () => {
    let e = estadoNuevo();
    const visto: string[] = [];
    for (let i = 0; i < 40; i++) {
      const s = progreso.siguiente(e, indice);
      visto.push(s.tipo);
      if (s.tipo === 'fin') break;
      if (s.tipo === 'leccion') e = hacerLeccion(e, progreso.leccionDe(s.modulo, s.nivel).id).estado;
      else {
        const id = s.tipo === 'examen' ? s.modulo.id : progreso.GENERAL;
        e = juego.empezarExamen(e, id, indice, i);
        const ps = e.sesion!.cola.map(ver);
        for (const p of ps) e = juego.anotarExamen(e, p.id, solucion(p));
        e = juego.terminarExamen(e, ps, t0).estado;
      }
    }
    expect(visto.at(-1)).toBe('fin');
    expect(visto).toHaveLength(32);
    expect(progreso.avanceTotal(e, indice).pct).toBe(100);
  });
  test('el examen general se abre con las diez lecciones básicas', () => {
    expect(progreso.abreGeneral(estadoNuevo(), indice)).toBe(false);
    expect(progreso.abreGeneral(cursoHecho(), indice)).toBe(true);
  });
  test('la racha no se rompe antes de que termine el día', () => {
    const e = estadoNuevo();
    e.dias = { 100: { p: 1, a: 1, f: 0 }, 101: { p: 1, a: 1, f: 0 } };
    expect(progreso.racha(e, 101)).toBe(2);
    expect(progreso.racha(e, 102)).toBe(2);
    expect(progreso.racha(e, 103)).toBe(0);
  });
  test('señala los temas que cuestan', () => {
    const e = hacerLeccion(estadoNuevo(), 'pruebas-b', [0, 1, 2, 3, 4]).estado;
    expect(progreso.temasDebiles(e, indice).map((t) => t.modulo.id)).toEqual(['pruebas']);
    expect(progreso.temasDebiles(estadoNuevo(), indice)).toEqual([]);
  });
});

describe('datos guardados', () => {
  test('rechaza lo que no es un progreso', () => {
    for (const x of [null, 5, 'hola', [], {}, { v: '1' }, { v: 99 }]) expect(sanear(x)).toBeNull();
  });
  test('repara lo dañado y conserva lo demás', () => {
    const e = sanear({ v: 1, puntos: -5, vidas: { n: 99 }, perfil: { nombre: 'Ana', foto: 'javascript:1' }, lecciones: { 'proceso-b': { hecha: 5, mejor: 400 }, __proto__x: 3 }, preguntas: 'nada', ajustes: { escala: 9999, tema: 'rosa' } })!;
    expect(e).toMatchObject({ puntos: 0, vidas: { n: 5, desde: null }, perfil: { nombre: 'Ana', foto: '' }, preguntas: {}, ajustes: { escala: 150, tema: 'auto', vidas: true } });
    expect(e.lecciones['proceso-b']).toEqual({ leida: 0, hecha: 5, mejor: 100 });
  });
  test('combinar dos equipos no pierde avances y repetirlo no cambia nada', () => {
    const a = hacerLeccion(estadoNuevo(), 'proceso-b').estado;
    const b = hacerLeccion(estadoNuevo(), 'diseno-b', [0]).estado;
    const c = combinar(a, b);
    expect(progreso.hecha(c, 'proceso-b') && progreso.hecha(c, 'diseno-b')).toBe(true);
    expect(combinar(c, b)).toEqual(c);
  });
});
