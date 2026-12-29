/** Seeded generator (mulberry32): the same seed always gives the same order. */
export function generator(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates: every order is equally likely. */
export function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const r = [...list];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [r[i], r[j]] = [r[j]!, r[i]!];
  }
  return r;
}

/** Shuffles the indexes 0..n-1 and never returns the original order (if there is more than one). */
export function scramble(n: number, random: () => number): number[] {
  const base = Array.from({ length: n }, (_, i) => i);
  const r = shuffle(base, random);
  if (n > 1 && r.every((v, i) => v === i)) r.push(r.shift()!);
  return r;
}

/** A stable number made from a text, to seed the generator. */
export function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
