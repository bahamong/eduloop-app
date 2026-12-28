import { describe, expect, test } from 'vitest';
import { achicar, TOPE } from '../../src/plataforma/aula.ts';
import { estadoNuevo, type Estado } from '../../src/nucleo/estado.ts';
import { leerContenido } from '../../herramientas/contenido.ts';

const { modulos } = leerContenido(`${import.meta.dirname}/../..`);

describe('lo que se guarda en el aula virtual', () => {
  test.each(modulos.map((m) => [m.id, m] as const))('%s completo, con el examen a medias, cabe en el límite de SCORM 1.2', (_, m) => {
    const ps = m.lecciones.flatMap((l) => l.preguntas);
    const e: Estado = {
      ...estadoNuevo(),
      puntos: 99_999,
      perfil: { nombre: 'Ana María Rojas Peña', foto: `data:image/webp;base64,${'A'.repeat(9000)}` },
      lecciones: Object.fromEntries(m.lecciones.map((l) => [l.id, { leida: 5, hecha: 12, mejor: 100 }])),
      preguntas: Object.fromEntries(ps.map((p) => [p.id, { a: 12, f: 12, caja: 3, toca: 20_999, u: 20_990 }])),
      examenes: { [m.id]: { mejor: 90, intentos: 12, ultimo: 80, aprobado: 1 } },
      dias: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [20_900 + i, { p: 120, a: 12, f: 3 }])),
      sesion: { tipo: 'examen', id: m.id, cola: ps.slice(0, 10).map((p) => p.id), pos: 9, total: 10, falladas: [], puntos: 0, semilla: 999_999_999, respuestas: Object.fromEntries(ps.slice(0, 10).map((p) => [p.id, 'construcción'])) },
    };
    const t = achicar(e);
    expect(t.length).toBeLessThanOrEqual(TOPE);
    // Sin tildes sueltas, que algunas aulas dañan, pero al leerlo vuelven.
    expect(t).toMatch(/^[\x20-\x7e]*$/);
    const v = JSON.parse(t) as Estado;
    expect(v.sesion?.respuestas[ps[0]!.id]).toBe('construcción');
    expect(v.preguntas).toEqual(e.preguntas);
    expect(v.examenes).toEqual(e.examenes);
    expect(v.perfil).toEqual({ nombre: '', foto: '' });
  });
});
