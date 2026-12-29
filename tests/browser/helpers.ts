import { expect, type Page } from '@playwright/test';
import { readContent, withoutHtml } from '../../tools/content.ts';
import { deserialize, serialize } from '../../src/core/saved.ts';
import { newState, type State } from '../../src/core/state.ts';
import type { Language, Question } from '../../src/core/types.ts';

export const { courses } = readContent(`${import.meta.dirname}/../..`);
/** The order and the ids are the same in both languages. */
export const { index } = courses.en;
const clean = (t: string) => withoutHtml(t.replace('___', '')).replace(/\s+/g, ' ').trim();
const bankOf = (l: Language) => new Map(courses[l].modules.flatMap((m) => m.lessons.flatMap((x) => x.questions)).map((q) => [clean(q.prompt), q]));
const banks = { en: bankOf('en'), es: bankOf('es') };
const exact = (t: string) => new RegExp(`^\\s*${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);

/** What the buttons say, written here so that the tests also check it. */
const WORDS = {
  en: { up: /^Move up/, down: /^Move down/, items: 'Items', partners: 'Partners', check: 'Check', goOn: 'Continue', right: 'Right', wrong: 'Not right' },
  es: { up: /^Subir/, down: /^Bajar/, items: 'Elementos', partners: 'Parejas', check: 'Comprobar', goOn: 'Continuar', right: 'Correcto', wrong: 'No es correcto' },
};
const languageOf = async (page: Page) => (await page.locator('html').getAttribute('lang')) as Language;

/** Fails if the page writes an error in the console or breaks. */
export function watch(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

/** Opens the app with something already saved, written just as it was. */
export async function openWithText(page: Page, text: string, route = ''): Promise<void> {
  await page.addInitScript((t) => {
    if (!sessionStorage.getItem('placed')) {
      localStorage.setItem('eduloop', t);
      sessionStorage.setItem('placed', '1');
    }
  }, text);
  await page.goto(`./${route}`);
}
/** Opens the app with some progress already saved. */
export const openWith = (page: Page, changes: Partial<State>, route = '') => openWithText(page, serialize({ ...newState('en'), ...changes }), route);
export const inLanguage = (language: Language): Pick<State, 'settings'> => ({ settings: newState(language).settings });
export const saved = async (page: Page): Promise<State> => deserialize(await page.evaluate(() => localStorage.getItem('eduloop')))!;

export const lessons = (...ids: string[]): State['lessons'] => Object.fromEntries(ids.map((id) => [id, { read: 1, done: 1, best: 100 }]));
export const allBasic = () => lessons(...index.map((m) => m.lessons[0].id));
export const all = () => lessons(...index.flatMap((m) => m.lessons.map((l) => l.id)));

export async function currentQuestion(page: Page): Promise<Question> {
  const bank = banks[await languageOf(page)];
  const t = (await page.locator('#prompt').innerText()).replace(/\s+/g, ' ').trim();
  const direct = bank.get(t);
  if (direct) return direct;
  // innerText may put a space next to the blank: they are compared without spaces.
  const q = [...bank].find(([k]) => k.replace(/\s/g, '') === t.replace(/\s/g, ''))?.[1];
  if (!q) throw new Error(`There is no question that says “${t}”`);
  return q;
}

/** Answers the question on screen, as a person would. */
export async function answer(page: Page, right = true): Promise<Question> {
  const q = await currentQuestion(page);
  const language = await languageOf(page);
  const w = WORDS[language];
  switch (q.type) {
    case 'choice': {
      const text = clean(q.options[right ? q.correct : (q.correct + 1) % q.options.length]!);
      await page.locator('.option').filter({ has: page.locator('span').getByText(text, { exact: true }) }).click();
      break;
    }
    case 'fill':
      await page.locator('.write input').fill(right ? q.answers[0]! : 'nothing like that');
      break;
    case 'number':
      await page.locator('.write input').fill(right ? String(q.value).replace('.', language === 'es' ? ',' : '.') : '-1');
      break;
    case 'order': {
      const rows = page.locator('.order li');
      const read = () => rows.evaluateAll((l) => l.map((x) => x.querySelector('.handle > span:not(.place)')!.textContent!.replace(/\s+/g, ' ').trim()));
      if (!right) {
        await rows.nth(0).getByRole('button', { name: w.down }).click();
        if ((await read()).every((t, i) => t === clean(q.steps[i]!))) await rows.nth(0).getByRole('button', { name: w.down }).click();
        break;
      }
      for (let i = 0; i < q.steps.length; i++)
        for (let j = (await read()).indexOf(clean(q.steps[i]!)); j > i; j--) await rows.nth(j).getByRole('button', { name: w.up }).click();
      break;
    }
    case 'match': {
      const [left, side] = [page.getByRole('group', { name: w.items }), page.getByRole('group', { name: w.partners })];
      const n = q.pairs.length;
      for (let i = 0; i < n; i++) {
        await left.getByRole('button').nth(i).click();
        const text = clean(q.pairs[right ? i : (i + 1) % n]![1]);
        await side.getByRole('button').filter({ has: page.locator('span').getByText(text, { exact: true }) }).click();
      }
      break;
    }
    case 'classify':
      for (const [i, g] of q.groups.entries())
        for (const item of g.items)
          await page
            .locator('.classify fieldset')
            .filter({ has: page.locator('legend').getByText(clean(item), { exact: true }) })
            .locator('label')
            .filter({ hasText: exact(clean(q.groups[right ? i : (i + 1) % q.groups.length]!.name)) })
            .click();
  }
  return q;
}

export async function check(page: Page): Promise<void> {
  await page.getByRole('button', { name: WORDS[await languageOf(page)].check, exact: true }).click();
}

/** Does a practice from start to end. Misses once the questions given by position. */
export async function finishPractice(page: Page, miss: number[] = []): Promise<void> {
  await expect(page.locator('#prompt')).toBeVisible();
  const w = WORDS[await languageOf(page)];
  for (let i = 0; i < 30; i++) {
    if (await page.locator('.result').isVisible()) return;
    await answer(page, !miss.includes(i));
    await check(page);
    await expect(page.locator('.feedback h2')).toContainText(miss.includes(i) ? w.wrong : w.right);
    await page.getByRole('button', { name: w.goOn }).click();
    await expect(page.locator('.feedback')).toHaveCount(0);
  }
  throw new Error('The practice did not finish');
}

/** Lists what sticks out on the right, so that the failure says what to fix. */
export async function noOverflow(page: Page, where: string): Promise<void> {
  const outside = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= width) return [];
    const l = [...document.querySelectorAll('body *')].filter((x) => x.getBoundingClientRect().right > width + 0.5 && !x.closest('.skip, .table, pre'));
    return [`+${document.documentElement.scrollWidth - width} px`, ...l.slice(-4).map((x) => `${x.tagName}.${x.className} “${x.textContent!.slice(0, 30)}”`)];
  });
  expect(outside, `${where}: the page must not move sideways`).toEqual([]);
}
