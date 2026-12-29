import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { all, answer, check, index, noOverflow, openWith, watch } from './helpers.ts';
import { dayOf } from '../../src/core/time.ts';
import { newState, type Settings, type State } from '../../src/core/state.ts';

const today = dayOf(Date.now());
/** A course halfway through, so that every screen has something to show. */
const halfway = (a: Partial<Settings>): Partial<State> => ({
  points: 1240,
  lessons: Object.fromEntries(Object.entries(all()).slice(0, 7)),
  exams: { process: { best: 90, attempts: 1, last: 90, passed: 1 } },
  questions: Object.fromEntries(index[1]!.lessons[0].questions.map((id, i) => [id, { right: 1, wrong: i % 2 ? 2 : 0, box: 1, due: today, last: 1 }])),
  days: { [today]: { points: 60, right: 6, wrong: 1 }, [today - 1]: { points: 120, right: 12, wrong: 3 } },
  settings: { ...newState().settings, ...a },
});
const ROUTES = ['', '#/m/models', '#/read/process-a', '#/read/agile-a', '#/review', '#/glossary', '#/progress', '#/settings', '#/iphone', '#/about', '#/exam/process', '#/exam/general', '#/nothing'];

async function inspect(page: Page, where: string): Promise<void> {
  await expect(page.locator('main h1, main #prompt').first()).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  expect(violations.map((v) => `${where}: ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 4).join(' | ')}`)).toEqual([]);
  await noOverflow(page, where);
}

for (const [name, settings] of [
  ['light', { theme: 'light' }],
  ['dark, in Spanish', { theme: 'dark', language: 'es' }],
  ['light with contrast, in Spanish', { theme: 'light', contrast: true, language: 'es' }],
  ['dark with contrast', { theme: 'dark', contrast: true }],
] as [string, Partial<Settings>][]) {
  test(`accessible screens: ${name}`, async ({ page }) => {
    test.setTimeout(90_000);
    const errors = watch(page);
    await openWith(page, halfway(settings));
    for (const r of ROUTES) {
      await page.goto(`./${r}`);
      await inspect(page, r || 'home');
    }
    expect(errors).toEqual([]);
  });
  test(`accessible exercises and corrections: ${name}`, async ({ page }) => {
    test.setTimeout(90_000);
    await openWith(page, halfway(settings), '#/practice/requirements-a');
    for (let i = 0; i < 6; i++) {
      await inspect(page, `exercise ${i + 1}`);
      await answer(page, i % 2 === 0);
      await check(page);
      await expect(page.locator('.feedback')).toBeVisible();
      await inspect(page, `correction ${i + 1}`);
      await page.locator('.session-footer button').click();
    }
  });
}

for (const language of ['en', 'es'] as const)
  test(`with text at 150% on a 320 px screen nothing sticks out (${language})`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 320, height: 640 });
    await openWith(page, halfway({ scale: 150, dyslexia: true, language }));
    for (const r of [...ROUTES, '#/practice/process-b']) {
      await page.goto(`./${r}`);
      await expect(page.locator('main h1, main #prompt').first()).toBeVisible();
      await noOverflow(page, r || 'home');
    }
  });

test('everything you tap measures at least 40 px, except links inside a text', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await openWith(page, halfway({}));
  for (const r of ['', '#/m/models', '#/settings', '#/exam/process', '#/practice/requirements-a']) {
    await page.goto(`./${r}`);
    await expect(page.locator('main h1, main #prompt').first()).toBeVisible();
    const small = await page.locator('button:visible, a:visible, label:has(input[type=radio]):visible').evaluateAll((l) =>
      l.filter((x) => !x.closest('p, dd, h3, .sources, .skip') && !x.classList.contains('skip')).map((x) => [x.textContent, x.getBoundingClientRect()] as const).filter(([, b]) => b.height < 40 || b.width < 40).map(([t, b]) => `${t} ${Math.round(b.width)}×${Math.round(b.height)}`),
    );
    expect(small, r).toEqual([]);
  }
});

test('on changing screens the focus goes to the title, and going back keeps your place', async ({ page }) => {
  await page.goto('./');
  const link = page.getByRole('link', { name: 'Maintenance', exact: true });
  await link.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(100);
  await link.click();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page).toHaveTitle('Maintenance | EduLoop');
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, -1);
});
