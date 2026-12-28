import type { Estado } from './estado.ts';
import type { LeccionIndice, ModuloIndice, Nivel } from './tipos.ts';
import { tocaHoy } from './repaso.ts';

export const APROBAR = 60;
export const GENERAL = 'general';

export const leccionDe = (m: ModuloIndice, nivel: Nivel): LeccionIndice => m.lecciones[nivel === 'basico' ? 0 : 1];
export const hecha = (e: Estado, id: string): boolean => (e.lecciones[id]?.hecha ?? 0) > 0;
export const aprobado = (e: Estado, id: string): boolean => (e.examenes[id]?.aprobado ?? 0) > 0;

export interface AvanceModulo {
  basico: boolean;
  avanzado: boolean;
  examen: boolean;
  /** Se puede entrar: el avanzado pide el básico, y el examen pide los dos. */
  abreAvanzado: boolean;
  abreExamen: boolean;
  /** De 0 a 3. */
  pasos: number;
}

export function avanceModulo(e: Estado, m: ModuloIndice): AvanceModulo {
  const basico = hecha(e, m.lecciones[0].id);
  const avanzado = hecha(e, m.lecciones[1].id);
  const examen = aprobado(e, m.id);
  return {
    basico,
    avanzado,
    examen,
    abreAvanzado: basico || avanzado,
    abreExamen: (basico && avanzado) || examen,
    pasos: Number(basico) + Number(avanzado) + Number(examen),
  };
}

/** Porcentaje sobre el curso completo, no solo sobre lo que ya se empezó. */
export function avanceTotal(e: Estado, modulos: readonly ModuloIndice[]): { hechos: number; total: number; pct: number } {
  const hechos = modulos.reduce((s, m) => s + avanceModulo(e, m).pasos, 0);
  const total = modulos.length * 3;
  return { hechos, total, pct: total ? Math.floor((hechos / total) * 100) : 0 };
}

/** El examen general se abre al terminar todas las lecciones básicas. */
export const abreGeneral = (e: Estado, modulos: readonly ModuloIndice[]): boolean =>
  aprobado(e, GENERAL) || modulos.every((m) => hecha(e, m.lecciones[0].id));

export type Siguiente =
  | { tipo: 'retomar' }
  | { tipo: 'leccion'; modulo: ModuloIndice; nivel: Nivel }
  | { tipo: 'examen'; modulo: ModuloIndice }
  | { tipo: 'general' }
  | { tipo: 'fin' };

/** Lo próximo por hacer: lo que quedó a medias, luego el primer módulo empezado y sin terminar, luego uno nuevo. */
export function siguiente(e: Estado, modulos: readonly ModuloIndice[]): Siguiente {
  if (e.sesion) return { tipo: 'retomar' };
  const empezado = modulos.find((m) => {
    const a = avanceModulo(e, m);
    return a.pasos > 0 && a.pasos < 3;
  });
  const m = empezado ?? modulos.find((x) => avanceModulo(e, x).pasos === 0);
  if (!m) return aprobado(e, GENERAL) ? { tipo: 'fin' } : { tipo: 'general' };
  const a = avanceModulo(e, m);
  if (!a.basico) return { tipo: 'leccion', modulo: m, nivel: 'basico' };
  if (!a.avanzado) return { tipo: 'leccion', modulo: m, nivel: 'avanzado' };
  return { tipo: 'examen', modulo: m };
}

export interface TemaDebil {
  modulo: ModuloIndice;
  fallos: number;
  intentos: number;
  pct: number;
}

/** Módulos con más de 30 % de fallos, con al menos cuatro respuestas para que el dato diga algo. */
export function temasDebiles(e: Estado, modulos: readonly ModuloIndice[]): TemaDebil[] {
  return modulos
    .map((modulo) => {
      let a = 0;
      let f = 0;
      for (const l of modulo.lecciones)
        for (const id of l.preguntas) {
          a += e.preguntas[id]?.a ?? 0;
          f += e.preguntas[id]?.f ?? 0;
        }
      return { modulo, fallos: f, intentos: a + f, pct: a + f ? Math.round((f / (a + f)) * 100) : 0 };
    })
    .filter((t) => t.intentos >= 4 && t.pct > 30)
    .sort((x, y) => y.pct - x.pct)
    .slice(0, 3);
}

/** Días seguidos con práctica. Hoy todavía no cuenta en contra. */
export function racha(e: Estado, hoy: number): number {
  let d = e.dias[hoy] ? hoy : hoy - 1;
  let n = 0;
  while (e.dias[d]) {
    n++;
    d--;
  }
  return n;
}

export function semana(e: Estado, hoy: number): { dia: number; puntos: number }[] {
  return Array.from({ length: 7 }, (_, i) => ({ dia: hoy - 6 + i, puntos: e.dias[hoy - 6 + i]?.p ?? 0 }));
}

export function precision(e: Estado): { a: number; f: number; pct: number | null } {
  let a = 0;
  let f = 0;
  for (const m of Object.values(e.preguntas)) {
    a += m.a;
    f += m.f;
  }
  return { a, f, pct: a + f ? Math.round((a / (a + f)) * 100) : null };
}

/** Preguntas para repasar hoy, de la más atrasada a la más reciente. */
export function pendientes(e: Estado, modulos: readonly ModuloIndice[], hoy: number): string[] {
  const existen = new Set(modulos.flatMap((m) => m.lecciones.flatMap((l) => l.preguntas)));
  return Object.entries(e.preguntas)
    .filter(([id, m]) => existen.has(id) && tocaHoy(m, hoy))
    .sort((x, y) => x[1].toca - y[1].toca || y[1].f - x[1].f || x[0].localeCompare(y[0]))
    .map(([id]) => id);
}

/** Práctica libre cuando no hay nada pendiente: primero lo que más ha costado, luego lo más antiguo. */
export function paraPracticar(e: Estado, modulos: readonly ModuloIndice[]): string[] {
  const existen = new Set(modulos.flatMap((m) => m.lecciones.flatMap((l) => l.preguntas)));
  const peso = (id: string) => e.preguntas[id]!.f / (e.preguntas[id]!.a + e.preguntas[id]!.f || 1);
  return Object.keys(e.preguntas)
    .filter((id) => existen.has(id))
    .sort((x, y) => peso(y) - peso(x) || e.preguntas[x]!.u - e.preguntas[y]!.u);
}
