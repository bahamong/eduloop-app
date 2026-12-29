/**
 * The language on screen. Each language is one download with every text and the index of the course, and only the
 * chosen one is fetched. `t`, `language` and `index` always point to the current one: read them while painting and
 * don't keep them in a constant.
 */
import type { Language, ModuleIndex } from '../core/types.ts';
import type { Texts } from './en.tsx';

/** Each language in its own words, so that anyone can find theirs. */
export const LANGUAGES: Record<Language, string> = { en: 'English', es: 'Español' };
const LOCALES: Record<Language, string> = { en: 'en-US', es: 'es-CO' };

const packs: Record<Language, () => Promise<{ texts: Texts; modules: ModuleIndex[] }>> = {
  en: () => import('./en.tsx'),
  es: () => import('./es.tsx'),
};

export let language: Language = 'en';
export let t: Texts;
export let index: ModuleIndex[] = [];

let last = 0;
/** Changes the language once its texts and `also` have arrived, so that nothing blinks. Fails if there is no network. */
export async function switchLanguage(to: Language, also?: Promise<unknown>): Promise<void> {
  const mine = ++last;
  const [pack] = await Promise.all([packs[to](), also]);
  // Someone asked for another one meanwhile: the last request wins.
  if (mine !== last) return;
  language = to;
  t = pack.texts;
  index = pack.modules;
}

export const formatNumber = (n: number) => n.toLocaleString(LOCALES[language]);
export const percent = (n: number) => (language === 'es' ? `${formatNumber(n)} %` : `${formatNumber(n)}%`);
/** A number with its unit, as in "15%" or "3 weeks". */
export const measure = (n: number, unit: string) => (unit === '%' ? percent(n) : `${formatNumber(n)} ${unit}`.trim());
export const plural = (n: number, one: string, many: string) => `${formatNumber(n)} ${n === 1 ? one : many}`;
export const formatWeekday = (d: Date, width: 'short' | 'long') => d.toLocaleDateString(LOCALES[language], { weekday: width, timeZone: 'UTC' }).replace('.', '');
export const formatMoment = (ms: number) => new Date(ms).toLocaleString(LOCALES[language], { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
