export const VIDAS_MAX = 5;
export const VIDA_CADA_MS = 20 * 60_000;

export interface Vidas {
  n: number;
  /** Momento en que empezó a contar la próxima vida. `null` si están completas. */
  desde: number | null;
}

/** Suma las vidas que ya volvieron y avanza la marca, para que ninguna se cuente dos veces. */
export function vidasAlDia(v: Vidas, ahora: number): Vidas {
  if (v.n >= VIDAS_MAX) return v.n === VIDAS_MAX && v.desde === null ? v : { n: VIDAS_MAX, desde: null };
  // Sin marca, o con una marca en el futuro (cambió el reloj del equipo): empieza a contar ahora.
  if (v.desde === null || v.desde > ahora) return { n: v.n, desde: ahora };
  const nuevas = Math.floor((ahora - v.desde) / VIDA_CADA_MS);
  if (nuevas === 0) return v;
  const n = Math.min(VIDAS_MAX, v.n + nuevas);
  return { n, desde: n === VIDAS_MAX ? null : v.desde + nuevas * VIDA_CADA_MS };
}

export function perderVida(v: Vidas, ahora: number): Vidas {
  const a = vidasAlDia(v, ahora);
  return { n: Math.max(0, a.n - 1), desde: a.desde ?? ahora };
}

export function ganarVida(v: Vidas, ahora: number): Vidas {
  const a = vidasAlDia(v, ahora);
  const n = Math.min(VIDAS_MAX, a.n + 1);
  return { n, desde: n === VIDAS_MAX ? null : a.desde };
}

export function faltaParaVida(v: Vidas, ahora: number): number {
  return v.desde === null ? 0 : Math.max(0, v.desde + VIDA_CADA_MS - ahora);
}
