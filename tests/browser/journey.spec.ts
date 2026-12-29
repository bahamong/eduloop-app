import { expect, test } from '@playwright/test';
import { allBasic, answer, check, currentQuestion, finishPractice, index, lessons, openWith, saved, watch } from './helpers.ts';

test('a new person completes the first module, from the first reading to the exam', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = watch(page);
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('software life cycle');
  await page.getByRole('link', { name: 'Start lesson 1' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What the life cycle is');
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await finishPractice(page, [0, 3]);
  await expect(page.locator('.result')).toContainText('You got 6 of 8 right the first time');
  await expect(page.locator('.result')).toContainText('The 2 you missed come back tomorrow');

  await page.getByRole('link', { name: /^Go on with/ }).click();
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await finishPractice(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Clean lap');

  await page.getByRole('link', { name: 'Take the module exam' }).click();
  await page.getByRole('button', { name: 'Start the exam' }).click();
  for (let i = 0; i < 10; i++) {
    await expect(page.getByRole('button', { name: `Question ${i + 1}, not answered` })).toHaveAttribute('aria-current', 'step');
    await answer(page, i >= 3);
    await expect(page.locator('.feedback')).toHaveCount(0);
    await page.locator('.session-footer').getByRole('button', { name: i < 9 ? 'Next' : 'Hand in' }).click();
  }
  await page.getByRole('dialog').getByRole('button', { name: 'Hand in' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Passed with 70%');
  await expect(page.locator('.corrections details[open]')).toHaveCount(3);

  await page.getByRole('link', { name: 'Back to the track' }).click();
  await expect(page.getByRole('link', { name: '1. The software process, exam passed' })).toBeVisible();
  // Every one of the 16 questions is answered right at some point: 16 × 10, 20 for the lesson without misses and 50 for the exam.
  expect((await saved(page)).points).toBe(16 * 10 + 20 + 50);
  expect(errors).toEqual([]);
});

test('practicing works with the keyboard alone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The phone has no physical keyboard');
  await openWith(page, {}, '#/practice/process-b');
  // First: multiple choice with numbers.
  const q = await currentQuestion(page);
  if (q.type !== 'choice') throw new Error('It should be multiple choice');
  const n = await page.locator('.option').evaluateAll((l, t) => l.findIndex((x) => x.textContent!.includes(t)), q.options[q.correct]!);
  await page.keyboard.press(String(n + 1));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('.feedback h2')).toContainText('Right');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  // Second: ordering with the buttons, without touching the mouse.
  await expect(page.locator('.order')).toBeVisible();
  const before = await page.locator('.order li').first().innerText();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('.order li').nth(1)).toContainText(before.replace(/^1\s*/, ''));
  await expect(page.locator('.order li').nth(1).getByRole('button', { name: /^Move down/ })).toBeFocused();
});

test('ordering by dragging with a finger or the mouse', async ({ page, isMobile }) => {
  await openWith(page, {}, '#/practice/process-b');
  await answer(page);
  await check(page);
  await page.getByRole('button', { name: 'Continue' }).click();
  const rows = page.locator('.order li');
  const texts = () => rows.evaluateAll((l) => l.map((x) => x.querySelector('.handle > span:not(.place)')!.textContent));
  await expect(rows.first()).toBeVisible();
  const before = await texts();
  const [a, z] = [(await rows.first().boundingBox())!, (await rows.last().boundingBox())!];
  const [x, y0, y1] = [a.x + 90, a.y + a.height / 2, z.y + z.height / 2 + 8];
  if (isMobile) {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x, y }] });
    await touch('touchStart', y0);
    for (let i = 1; i <= 10; i++) await touch('touchMove', y0 + ((y1 - y0) * i) / 10);
    await touch('touchEnd');
  } else {
    await page.mouse.move(x, y0);
    await page.mouse.down();
    await page.mouse.move(x, y1, { steps: 10 });
    await page.mouse.up();
  }
  expect(await texts()).toEqual([...before.slice(1), before[0]]);
});

test('the advanced level and the exam open in order, also when the address is typed', async ({ page }) => {
  await openWith(page, {}, '#/read/design-a');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This lesson is still locked');
  await page.goto('./#/practice/design-a');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This practice is still locked');
  await page.goto('./#/exam/design');
  await expect(page.getByText('It opens when you finish both lessons')).toBeVisible();
  await page.goto('./#/exam/general');
  await expect(page.getByText('you have 10 left')).toBeVisible();
  await page.goto('./#/not/there');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page doesn’t exist');
});

test('the general exam mixes the ten modules and says what was left unanswered', async ({ page }) => {
  await openWith(page, { lessons: allBasic() }, '#/exam/general');
  await page.getByRole('button', { name: 'Start the exam' }).click();
  await expect(page.locator('.questions button')).toHaveCount(20);
  await page.getByRole('button', { name: 'Hand in' }).click();
  await expect(page.getByRole('dialog')).toContainText('20 questions left');
  await page.getByRole('button', { name: 'Hand it in like this' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('0%: not yet');
  await expect(page.locator('.corrections li > details')).toHaveCount(20);
});

test('the review brings what was missed, costs no lives and gives one back', async ({ page }) => {
  const ids = index[3]!.lessons[0].questions.slice(0, 5);
  await openWith(page, {
    lessons: lessons('requirements-b'),
    lives: { n: 2, since: Date.now() },
    questions: Object.fromEntries(ids.map((id) => [id, { right: 0, wrong: 1, box: 1, due: 1, last: 1 }])),
  });
  await expect(page.getByText('Today you have 5 questions to review')).toBeVisible();
  await page.getByRole('link', { name: 'Review now' }).click();
  await page.getByRole('button', { name: 'Start the review' }).click();
  await finishPractice(page, [0]);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Review finished');
  const s = await saved(page);
  expect(s.lives.n).toBe(3);
  expect(s.points).toBe(4 * 5);
});

test('the glossary searches without accents and leads to the lesson', async ({ page }) => {
  await page.goto('./#/glossary');
  await page.getByRole('searchbox').fill('cohésion');
  await expect(page.locator('.glossary dt').first()).toHaveText('Cohesion');
  await page.locator('.glossary a').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parts that fit together');
  await page.goBack();
  await page.getByRole('searchbox').fill('zzzz');
  await expect(page.getByText('There’s nothing with “zzzz”')).toBeVisible();
});
