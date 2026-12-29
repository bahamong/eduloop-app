import type { Answer, Language, Question } from './types.ts';

export interface Result {
  right: boolean;
  /** Accepted despite a typo. */
  almost?: boolean;
}

/** Lower case, no accents, no punctuation and no leading article, in English or in Spanish. */
export function normalize(t: string): string {
  return t
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^\p{L}\p{N}+#]+/gu, ' ')
    .trim()
    .replace(/^(the|an?|el|la|los|las|un|una) (?=\S)/, '');
}

/** Can you get from one word to the other with a single change (or two neighbouring letters swapped)? */
export function oneChangeAway(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/** A separator followed by three digits groups thousands, unless the number starts with zero ("0.125"). */
const THOUSANDS = { en: /(?<![\d.,])([1-9]\d{0,2})((?:,\d{3})+)(?![\d,])/, es: /(?<![\d.,])([1-9]\d{0,2})((?:\.\d{3})+)(?![\d.])/ };

/** Reads "6.5", "6,5", "43,200" or "12 days" the way each language writes them. Returns null if there is no clear number. */
export function readNumber(t: string, language: Language): number | null {
  const plain = t.replace(/\s+/g, '').replace(THOUSANDS[language], (_, n: string, rest: string) => n + rest.replace(/[.,]/g, ''));
  const m = plain.match(/^[^\d.,-]*(-?\d+(?:[.,]\d+)?|-?[.,]\d+)[^\d.,]*$/);
  return m ? Number(m[1]!.replace(',', '.')) : null;
}

const same = (a: Answer, b: number[]) => Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i]);

export function solution(q: Question): Answer {
  switch (q.type) {
    case 'choice':
      return q.correct;
    case 'order':
      return q.steps.map((_, i) => i);
    case 'match':
      return q.pairs.map((_, i) => i);
    case 'classify':
      return q.groups.flatMap((g, i) => g.items.map(() => i));
    case 'fill':
      return q.answers[0]!;
    case 'number':
      return String(q.value);
  }
}

export function grade(q: Question, answer: Answer | undefined): Result {
  if (answer === undefined) return { right: false };
  switch (q.type) {
    case 'choice':
      return { right: answer === q.correct };
    case 'match': {
      // Two pairs can share the text on the right: either of them is fine.
      if (!Array.isArray(answer) || answer.length !== q.pairs.length) return { right: false };
      return { right: answer.every((d, i) => q.pairs[d]?.[1] === q.pairs[i]![1]) };
    }
    case 'order':
    case 'classify':
      return { right: same(answer, solution(q) as number[]) };
    case 'number': {
      // Both ways of writing it count: people type numbers as they learned to, whatever the language on screen.
      return { right: (['en', 'es'] as const).some((l) => Math.abs((readNumber(String(answer), l) ?? NaN) - q.value) < 0.0051) };
    }
    case 'fill': {
      const given = normalize(String(answer));
      if (!given) return { right: false };
      const valid = q.answers.map(normalize);
      if (valid.includes(given)) return { right: true };
      return valid.some((v) => v.length >= 6 && oneChangeAway(v, given)) ? { right: true, almost: true } : { right: false };
    }
  }
}
