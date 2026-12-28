/** Generador con semilla (mulberry32): la misma semilla da siempre el mismo orden. */
export function generador(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates: todos los órdenes son igual de probables. */
export function barajar<T>(lista: readonly T[], azar: () => number): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [r[i], r[j]] = [r[j]!, r[i]!];
  }
  return r;
}

/** Baraja los índices 0..n-1 sin devolver nunca el orden original (si hay más de uno). */
export function desordenar(n: number, azar: () => number): number[] {
  const base = Array.from({ length: n }, (_, i) => i);
  const r = barajar(base, azar);
  if (n > 1 && r.every((v, i) => v === i)) r.push(r.shift()!);
  return r;
}

/** Número estable a partir de un texto, para sembrar el generador. */
export function semillaDe(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return h >>> 0;
}
