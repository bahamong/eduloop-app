import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { all, answer, check, currentQuestion, finishPractice, inLanguage, index, lessons, openWith, openWithText, saved, watch } from './helpers.ts';
import { dayOf } from '../../src/core/time.ts';

/** Written by version 2.1, when the app was only in Spanish. */
/** What version 2.1 saved. Without its account, which is made up: the published build would ask the real service for it. */
const OLD = JSON.stringify({ ...JSON.parse(readFileSync(`${import.meta.dirname}/../unit/saved-by-2.1.json`, 'utf8')), nube: null });
const choose = (page: Page, name: 'English' | 'Español') => page.getByText(name, { exact: true }).click();
const title = (page: Page) => page.getByRole('heading', { level: 1 });

test('Settings offers English and Spanish, and the choice changes everything and lasts', async ({ page }) => {
  const errors = watch(page);
  await page.goto('./#/settings');
  const options = page.getByRole('group', { name: 'Language' });
  await expect(options.getByRole('radio')).toHaveCount(2);
  await expect(options.getByRole('radio', { name: 'English' })).toBeChecked();
  await choose(page, 'Español');
  await expect(title(page)).toHaveText('Ajustes');
  await expect(page).toHaveTitle('Ajustes | EduLoop');
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Idioma' }).getByRole('radio', { name: 'Español' })).toBeChecked();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('lang', 'es');
  expect(await page.locator('meta[name=description]').getAttribute('content')).toContain('Aprende el ciclo de vida');
  const manifest = async () => (await page.request.get(new URL((await page.locator('link[rel=manifest]').getAttribute('href'))!, page.url()).href)).json();
  expect(await manifest()).toMatchObject({ lang: 'es' });
  expect((await saved(page)).settings.language).toBe('es');

  // It is still there after closing, although the browser is in English.
  await page.reload();
  await expect(title(page)).toHaveText('Ajustes');
  await expect(html).toHaveAttribute('lang', 'es');
  await page.goto('./#/');
  await expect(title(page)).toContainText('El ciclo de vida del software');
  await page.goto('./#/settings');
  await choose(page, 'English');
  await expect(title(page)).toHaveText('Settings');
  await expect(html).toHaveAttribute('lang', 'en');
  expect(await manifest()).toMatchObject({ lang: 'en' });
  expect(errors).toEqual([]);
});

test('whoever arrives for the first time gets the language of their device', async ({ browser }) => {
  for (const [locale, text] of [['es-CO', 'El ciclo de vida del software'], ['es', 'El ciclo de vida del software'], ['en-GB', 'The software life cycle'], ['fr-FR', 'The software life cycle']] as const) {
    const c = await browser.newContext({ locale, serviceWorkers: 'block' });
    const page = await c.newPage();
    await page.goto('./');
    await expect(title(page), locale).toContainText(text);
    await c.close();
  }
});

test('whoever already used it in Spanish finds it as it was, even with a browser in English', async ({ page }) => {
  const errors = watch(page);
  await openWithText(page, OLD);
  await expect(page.locator('.points-total')).toContainText('1.060 puntos');
  // The exam that was left halfway, with its ten questions, six of them answered.
  await expect(title(page)).toHaveText('Examen: Diseño');
  await expect(page.locator('.center')).toContainText('Lo dejaste a medias. Te quedan 4 preguntas.');
  await page.getByRole('link', { name: 'Retomar' }).click();
  await expect(page.locator('.questions .answered')).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('the old addresses, in Spanish, still lead to the same place', async ({ page }) => {
  await openWith(page, { lessons: all() });
  for (const [old, now] of [
    ['m/diseno', 'Design'],
    ['leer/proceso-b', 'What the life cycle is'],
    ['examen/pruebas', 'Exam: Testing'],
    ['examen/general', 'General exam'],
    ['repaso', 'Review'],
    ['glosario', 'Glossary'],
    ['progreso', 'Your progress'],
    ['ajustes', 'Settings'],
    ['acerca', 'About EduLoop'],
  ] as const) {
    await page.goto(`./#/${old}`);
    await expect(title(page), old).toHaveText(now);
  }
  await page.goto('./#/practicar/gestion-a');
  await expect(page.locator('#prompt')).toBeVisible();
  expect((await saved(page)).session!.id).toBe('management-a');
});

test('changing the language halfway through a practice keeps the place', async ({ page }) => {
  await openWith(page, {}, '#/practice/process-b');
  await answer(page);
  await check(page);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('.order')).toBeVisible();
  const before = await currentQuestion(page);
  await page.goto('./#/settings');
  await choose(page, 'Español');
  await expect(title(page)).toHaveText('Ajustes');
  await page.goto('./#/');
  await expect(page.locator('.center')).toContainText('Te quedan 7 preguntas');
  await page.getByRole('link', { name: 'Retomar' }).click();
  await expect(page.locator('.session-progress')).toContainText('1 de 8');
  expect((await currentQuestion(page)).id).toBe(before.id);
  await finishPractice(page);
  await expect(page.locator('.result')).toContainText('Acertaste 8 de 8 a la primera');
});

test('an exam started in one language can be finished in the other, and the answers count', async ({ page }) => {
  await openWith(page, { lessons: lessons('requirements-b', 'requirements-a') }, '#/exam/requirements');
  await page.getByRole('button', { name: 'Start the exam' }).click();
  for (let i = 0; i < 5; i++) {
    await answer(page);
    await page.locator('.session-footer').getByRole('button', { name: 'Next' }).click();
  }
  await page.goto('./#/settings');
  await choose(page, 'Español');
  await expect(title(page)).toHaveText('Ajustes');
  await page.goto('./#/exam/requirements');
  await expect(page.locator('.questions .answered')).toHaveCount(5);
  for (let i = 5; i < 10; i++) {
    await answer(page);
    await page.locator('.session-footer').getByRole('button', { name: i < 9 ? 'Siguiente' : 'Entregar' }).click();
  }
  await page.getByRole('dialog').getByRole('button', { name: 'Entregar' }).click();
  await expect(title(page)).toHaveText('Aprobado con 100 %');
});

test('if the other language can’t be downloaded, it stays as it was and says so', async ({ browser }) => {
  const c = await browser.newContext({ serviceWorkers: 'block' });
  const page = await c.newPage();
  await page.goto('./#/settings');
  await page.route(/assets\/es-/, (r) => r.abort());
  await choose(page, 'Español');
  await expect(page.getByRole('alert')).toContainText('Could not bring that language');
  await expect(title(page)).toHaveText('Settings');
  await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
  expect((await saved(page))?.settings.language ?? 'en').toBe('en');
  await c.close();
});

test('another tab that is already open changes too', async ({ page, context }) => {
  await page.goto('./#/read/process-b');
  await expect(title(page)).toHaveText('What the life cycle is');
  const other = await context.newPage();
  await other.goto('./#/settings');
  await choose(other, 'Español');
  await expect(title(page)).toHaveText('Qué es el ciclo de vida');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
});

test('numbers, percentages and days are written as each language does', async ({ page }) => {
  const today = dayOf(Date.now());
  const state = {
    points: 12_345,
    lessons: lessons('process-b'),
    questions: { 'process-b.1': { right: 3, wrong: 1, box: 1, due: today + 9, last: 1 } },
    days: { [today]: { points: 60, right: 6, wrong: 1 } },
  };
  await openWith(page, { ...state, ...inLanguage('en') }, '#/progress');
  await expect(page.locator('.points-total')).toContainText('12,345 points');
  await expect(page.locator('main')).toContainText('3% of the course');
  await expect(page.locator('main')).toContainText('75%');
  await page.goto('./#/settings');
  await choose(page, 'Español');
  await expect(title(page)).toHaveText('Ajustes');
  await page.goto('./#/progress');
  await expect(page.locator('.points-total')).toContainText('12.345 puntos');
  await expect(page.locator('main')).toContainText('3 % del curso');
  await expect(page.locator('main')).toContainText('75 %');
});

/** Words that only exist in one of the two languages, and that every screen uses sooner or later. */
const ONLY: Record<'en' | 'es', RegExp> = {
  en: /\b(the|and|with|your|you|of|is|are|this|from)\b/gi,
  es: /\b(el|los|las|del|una|para|con|que|es|por|tu|esta)\b|[áéíóúñ¿¡]/gi,
};
/** Text that is the same in both, because it is a name or a quote: books, people, places and standards. */
const NAMES = '.sources, [lang]:not(html), code, pre, .brand';

for (const language of ['en', 'es'] as const)
  test(`no screen mixes in the other language (${language})`, async ({ page }) => {
    test.setTimeout(90_000);
    const today = dayOf(Date.now());
    await openWith(page, {
      ...inLanguage(language),
      points: 900,
      lessons: all(),
      exams: { process: { best: 90, attempts: 1, last: 90, passed: 1 } },
      questions: Object.fromEntries(index[1]!.lessons[0].questions.map((id, i) => [id, { right: 1, wrong: i % 2 ? 2 : 0, box: 1, due: today, last: 1 }])),
      days: { [today]: { points: 60, right: 6, wrong: 1 } },
    });
    const routes = ['', 'review', 'glossary', 'progress', 'settings', 'iphone', 'about', 'exam/general', 'nothing', ...index.flatMap((m) => [`m/${m.id}`, `exam/${m.id}`, ...m.lessons.map((l) => `read/${l.id}`)])];
    const other = ONLY[language === 'en' ? 'es' : 'en'];
    const mixed: string[] = [];
    for (const r of routes) {
      await page.goto(`./#/${r}`);
      await expect(title(page)).toBeVisible();
      await expect(page.locator('.loading')).toHaveCount(0);
      // Everything the person can see or hear: texts, names of buttons and pictures, the title of the tab.
      // What YAGNI stands for is said in English in both.
      const text = (await page.evaluate((names) => {
        const copy = document.body.cloneNode(true) as HTMLElement;
        copy.querySelectorAll(`script, noscript, style, ${names}`).forEach((x) => x.remove());
        const spoken = [...copy.querySelectorAll('*')].flatMap((x) => ['aria-label', 'alt', 'placeholder', 'title'].map((a) => x.getAttribute(a) ?? ''));
        const walk = (x: Node): string => (x.nodeType === 3 ? x.nodeValue! : [...x.childNodes].map(walk).join(' '));
        return [document.title, walk(copy), ...spoken].join('\n');
      }, NAMES)).replaceAll(/you aren.t gonna need it/gi, 'YAGNI');
      for (const m of text.matchAll(other)) mixed.push(`${r || 'home'}: ${text.slice(Math.max(0, m.index - 25), m.index + 25).replace(/\s+/g, ' ')}`);
    }
    expect(mixed).toEqual([]);
  });
