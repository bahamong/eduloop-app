import type { Progreso } from './estado.ts';
import { estadoNuevo, progresoDe, unir } from './estado.ts';
import { VIDAS_MAX, vidasAlDia, type Vidas } from './vidas.ts';

/** Texto igual para progresos iguales, sin importar el orden en que se anotó cada cosa. */
export function huella(p: Progreso, ahora: number): string {
  return JSON.stringify({ ...progresoDe(p), vidas: vidasAlDia(p.vidas, ahora) }, (_, v: unknown) =>
    typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  );
}

const primera = (a: number, b: number) => (a && b ? Math.min(a, b) : a || b);

/** Dos progresos vienen del mismo si comparten una marca hecha en el mismo milisegundo. */
function parientes(a: Progreso, b: Progreso): boolean {
  return (
    Object.entries(a.lecciones).some(([k, x]) => x.leida > 0 && x.leida === b.lecciones[k]?.leida) ||
    Object.entries(a.preguntas).some(([k, x]) => x.u > 0 && x.u === b.preguntas[k]?.u)
  );
}

/**
 * Une lo de este equipo con lo de la cuenta. `base` es lo último que ambos tenían igual: lo que este equipo
 * tenga de más es nuevo y se suma, para que lo hecho sin conexión en dos equipos no se pierda ni se cuente doble.
 * Sin base es la primera vez: si vienen del mismo progreso queda el mayor, y si no, se suman.
 * Con la base perdida no se sabe qué es nuevo, y queda el mayor.
 */
export function fusionar(aca: Progreso, alla: Progreso, acordado: Progreso | 'perdida' | null, ahora: number): Progreso {
  if (aca.cero !== alla.cero) return aca.cero > alla.cero ? aca : alla;
  const vacio = progresoDe(estadoNuevo());
  const base = acordado === 'perdida' ? null : acordado;
  const b = base?.cero === aca.cero ? base : vacio;
  const mayor = acordado === 'perdida' || (!base && parientes(aca, alla));
  // Nunca se resta: si este equipo perdió sus datos, lo de la cuenta queda intacto.
  const contar = (x: number, y: number, z = 0) => (mayor ? Math.max(x, y) : y + Math.max(0, x - z));
  // Quien se une por primera vez toma el nombre que ya tenga la cuenta.
  const texto = (k: 'nombre' | 'foto') => (base ? (aca.perfil[k] !== b.perfil[k] ? aca.perfil[k] : alla.perfil[k]) : alla.perfil[k] || aca.perfil[k]);
  return {
    v: alla.v,
    cero: alla.cero,
    perfil: { nombre: texto('nombre'), foto: texto('foto') },
    puntos: contar(aca.puntos, alla.puntos, b.puntos),
    vidas: unirVidas(aca.vidas, alla.vidas, b.vidas, ahora),
    lecciones: unir(aca.lecciones, alla.lecciones, (x, y) => ({ leida: primera(x.leida, y.leida), hecha: primera(x.hecha, y.hecha), mejor: Math.max(x.mejor, y.mejor) })),
    preguntas: unir(aca.preguntas, alla.preguntas, (x, y, k) => {
      const { caja, toca, u } = x.u > y.u ? x : y;
      return { a: contar(x.a, y.a, b.preguntas[k]?.a), f: contar(x.f, y.f, b.preguntas[k]?.f), caja, toca, u };
    }),
    examenes: unir(aca.examenes, alla.examenes, (x, y, k) => ({
      mejor: Math.max(x.mejor, y.mejor),
      intentos: contar(x.intentos, y.intentos, b.examenes[k]?.intentos),
      ultimo: x.intentos > (b.examenes[k]?.intentos ?? 0) ? x.ultimo : y.ultimo,
      aprobado: primera(x.aprobado, y.aprobado),
    })),
    dias: unir(aca.dias, alla.dias, (x, y, k) => ({ p: contar(x.p, y.p, b.dias[k]?.p), a: contar(x.a, y.a, b.dias[k]?.a), f: contar(x.f, y.f, b.dias[k]?.f) })),
  };
}

/** Manda quien haya cambiado sus vidas; si fueron los dos, la menor. */
function unirVidas(aca: Vidas, alla: Vidas, base: Vidas, ahora: number): Vidas {
  const [x, y, b] = [aca, alla, base].map((v) => vidasAlDia(v, ahora)) as [Vidas, Vidas, Vidas];
  const igual = (p: Vidas, q: Vidas) => p.n === q.n && (p.n === VIDAS_MAX || p.desde === q.desde);
  if (igual(x, b)) return y;
  if (igual(y, b)) return x;
  return x.n < y.n ? x : y;
}
