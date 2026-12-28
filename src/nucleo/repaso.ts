/**
 * Repaso espaciado con cajas (método de Leitner).
 * Lo que fallas vuelve mañana; lo que aciertas a la primera, en una semana.
 * Cada acierto en el repaso aleja la siguiente vez. Después de la última caja, la pregunta sale del repaso.
 */
export const DIAS_POR_CAJA = [0, 1, 3, 7, 16] as const;
export const CAJA_FINAL = DIAS_POR_CAJA.length;

export interface MarcaPregunta {
  /** Aciertos y fallos acumulados. */
  a: number;
  f: number;
  /** 1 a 4: en repaso. 5: dominada. 0: sin responder. */
  caja: number;
  /** Día en que toca repasarla. */
  toca: number;
  /** Última vez que se respondió (ms). */
  u: number;
}

export function marcar(previa: MarcaPregunta | undefined, bien: boolean, dia: number, ahora: number): MarcaPregunta {
  const p = previa ?? { a: 0, f: 0, caja: 0, toca: 0, u: 0 };
  const a = p.a + (bien ? 1 : 0);
  const f = p.f + (bien ? 0 : 1);
  if (!bien) return { a, f, caja: 1, toca: dia + DIAS_POR_CAJA[1], u: ahora };
  // Acertarla otra vez antes de tiempo no la adelanta: el espacio entre repasos es lo que ayuda a recordar.
  if (p.caja > 0 && dia < p.toca) return { ...p, a, f, u: ahora };
  const caja = p.caja === 0 ? 3 : Math.min(CAJA_FINAL, p.caja + 1);
  return { a, f, caja, toca: caja === CAJA_FINAL ? 0 : dia + DIAS_POR_CAJA[caja]!, u: ahora };
}

export function tocaHoy(m: MarcaPregunta, dia: number): boolean {
  return m.caja > 0 && m.caja < CAJA_FINAL && m.toca <= dia;
}
