import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { answer, check, finishPractice, lessons, openWith, saved, watch } from './helpers.ts';

test('opens and works offline after the first visit', async ({ page, context }) => {
  await page.goto('./');
  // It waits until the whole app is stored, not only the front page.
  await page.evaluate(async () => {
    const r = await navigator.serviceWorker.ready;
    if (r.active!.state !== 'activated') await new Promise((ok) => r.active!.addEventListener('statechange', ok, { once: true }));
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('life cycle');
  // A lesson that was never opened while online.
  await page.goto('./#/read/management-b');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Scope, time and people');
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await answer(page);
  await check(page);
  await expect(page.locator('.feedback h2')).toContainText('Right');
  // The other language works offline too, without ever having used it.
  await page.goto('./#/settings');
  await page.getByText('Español', { exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ajustes');
  await page.goto('./#/read/testing-b');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Probar con intención');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Probar con intención');
});

test('if a lesson can’t be downloaded, it says so and lets you try again', async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  let cut = true;
  await page.route(/assets\/en-testing-.*\.js/, (r) => (cut ? r.abort() : r.continue()));
  await page.goto('./#/read/testing-b');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Could not open the lesson');
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Still no connection.')).toBeVisible();
  await context.setOffline(false);
  cut = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Testing with a purpose');
  await context.close();
});

test('closing halfway through a practice keeps your place and doesn’t charge twice', async ({ page }) => {
  await openWith(page, {}, '#/practice/process-b');
  await answer(page, false);
  await check(page);
  await expect(page.locator('.feedback')).toBeVisible();
  // It is closed with the correction in view.
  await page.reload();
  await expect(page.locator('.session-progress')).toContainText('0 of 8');
  await expect(page.locator('.order')).toBeVisible();
  expect((await saved(page)).lives.n).toBe(4);
  await page.goto('./#/');
  await expect(page.locator('.center')).toContainText('You stopped halfway. 8 questions to go.');
  await page.getByRole('link', { name: 'Resume' }).click();
  await finishPractice(page);
  await expect(page.locator('.result')).toContainText('You got 7 of 8');
});

test('closing halfway through an exam keeps the answers', async ({ page }) => {
  await openWith(page, { lessons: lessons('testing-b', 'testing-a') }, '#/exam/testing');
  await page.getByRole('button', { name: 'Start the exam' }).click();
  await answer(page);
  await page.locator('.session-footer').getByRole('button', { name: 'Next' }).click();
  await page.reload();
  await expect(page.locator('.questions .answered')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^Question 2,/ })).toHaveAttribute('aria-current', 'step');
});

test('starting something else with a practice halfway asks first', async ({ page }) => {
  await openWith(page, {}, '#/practice/process-b');
  await expect(page.locator('#prompt')).toBeVisible();
  await page.goto('./#/practice/agile-b');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You left something halfway');
  await page.getByRole('button', { name: 'Drop it and start this one' }).click();
  await expect(page.locator('#prompt')).toContainText('Scrum Guide');
});

test('without lives you can go on: it says how long is left and offers the review', async ({ page }) => {
  await openWith(page, { lives: { n: 1, since: Date.now() } }, '#/practice/process-b');
  await answer(page, false);
  await check(page);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You’re out of lives');
  await expect(page.locator('.clock')).toHaveText(/^(20:00|19:\d\d)$/);
  await page.getByRole('link', { name: 'Review and earn a life' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Review');
});

test('reloading gives no lives away', async ({ page }) => {
  await openWith(page, { lives: { n: 2, since: Date.now() - 21 * 60_000 } });
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('.header .lives strong')).toHaveText('3');
    await page.reload();
  }
});

test('damaged data: it recovers the last good copy and keeps the damaged one', async ({ page }) => {
  await openWith(page, { points: 120, lessons: lessons('process-b') });
  await expect(page.locator('.points-total')).toContainText('120');
  await page.evaluate(() => localStorage.setItem('eduloop', '{"v":1,"puntos":12'));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('We recovered the last good copy');
  await expect(page.locator('.points-total')).toContainText('120');
  expect(await page.evaluate(() => localStorage.getItem('eduloop-danado'))).toBe('{"v":1,"puntos":12');
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('without permission to save, it works and warns about it', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('denied', 'SecurityError'); } });
  });
  const errors = watch(page);
  await page.goto('./#/practice/process-b');
  await expect(page.getByRole('alert')).toContainText('won’t let EduLoop save your progress');
  await answer(page);
  await check(page);
  await expect(page.locator('.feedback h2')).toContainText('Right');
  expect(errors).toEqual([]);
});

test('two open tabs see the same progress', async ({ page, context }) => {
  await page.goto('./#/progress');
  const other = await context.newPage();
  await other.goto('./#/practice/process-b');
  await answer(other);
  await check(other);
  await expect(page.locator('.points-total')).toContainText('10');
});

test('taking the progress to another device with a file', async ({ page, browser }) => {
  await openWith(page, { points: 300, lessons: lessons('process-b', 'process-a') }, '#/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save to a file' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^progress-\d{4}-\d\d-\d\d\.eduloop\.json$/);
  const file = await readFile(await download.path());

  const other = await browser.newContext();
  const p2 = await other.newPage();
  await openWith(p2, { points: 50, lessons: lessons('design-b') }, '#/settings');
  const choose = p2.locator('input[accept*=json]');
  await choose.setInputFiles({ name: 'photo.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await expect(p2.getByRole('alert')).toContainText('isn’t EduLoop progress');
  await choose.setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: file });
  await expect(p2.getByRole('dialog')).toContainText('2 steps of the course and 300 points');
  await p2.getByRole('button', { name: 'Add it' }).click();
  await expect(p2.locator('.points-total')).toContainText('300');
  expect(Object.keys((await saved(p2)).lessons).sort()).toEqual(['design-b', 'process-a', 'process-b']);
  await other.close();
});

test('starting over asks first and keeps the settings', async ({ page }) => {
  await openWith(page, { points: 90, lessons: lessons('process-b') }, '#/settings');
  await page.getByText('Dark', { exact: true }).click();
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await expect(page.locator('.points-total')).toContainText('90');
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Erase everything' }).click();
  await expect(page.locator('.points-total')).toContainText('0');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('listening to a lesson without a voice in that language explains what to do', async ({ page }) => {
  await page.addInitScript(() => {
    speechSynthesis.getVoices = () => [{ lang: 'es-ES', localService: true, name: 'x' } as SpeechSynthesisVoice];
  });
  await page.goto('./#/read/process-b');
  await page.getByRole('button', { name: 'Listen' }).click();
  await expect(page.getByText('This device has no English voice')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Listen' })).toBeVisible();
});

test('reading aloud goes block by block, says when the voice is from the internet, and stops', async ({ page }) => {
  await page.addInitScript(() => {
    const said: [string, string][] = ((window as unknown as { said: [string, string][] }).said = []);
    speechSynthesis.getVoices = () => ['es-US', 'en-GB'].map((lang) => ({ lang, localService: false, name: lang }) as SpeechSynthesisVoice);
    class Fake {
      text: string;
      voice?: SpeechSynthesisVoice;
      onend?: () => void;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.assign(window, { SpeechSynthesisUtterance: Fake });
    speechSynthesis.speak = (u) => {
      said.push([u.voice!.lang, u.text]);
      if (said.length < 3) setTimeout(() => (u as unknown as Fake).onend!(), 20);
    };
  });
  await page.goto('./#/read/process-b');
  await page.getByRole('button', { name: 'Listen' }).click();
  await expect(page.locator('.being-read')).toContainText('Building without a process');
  await expect(page.locator('.listen')).toContainText('is made on the internet');
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.locator('.being-read')).toHaveCount(0);
  const said = await page.evaluate(() => (window as unknown as { said: [string, string][] }).said);
  expect(new Set(said.map(([lang]) => lang))).toEqual(new Set(['en-GB']));
});

test('the photo is shrunk on the device itself before it is saved', async ({ page }) => {
  await page.goto('./#/settings');
  const big = Buffer.from(
    await page.evaluate(async () => {
      const c = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 });
      c.getContext('2d')!.fillRect(0, 0, 800, 900);
      return c.toDataURL('image/png').split(',')[1]!;
    }),
    'base64',
  );
  const input = page.locator('input[accept="image/*"]');
  await input.setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: big });
  await expect(page.getByAltText('Your photo')).toBeVisible();
  expect((await saved(page)).profile.photo.length).toBeLessThan(20_000);
  await input.setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('I am not a photo') });
  await expect(page.getByRole('alert')).toContainText('Try a JPG or PNG photo');
});

test('when the device goes dark, what the person chose is respected', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openWith(page, {}, '#/settings');
  await page.getByText('Light', { exact: true }).click();
  await page.getByLabel('High contrast').click();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-contrast');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => matchMedia('(prefers-color-scheme: dark)').matches);
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(html).toHaveAttribute('data-contrast');
  await page.getByText('Same as the device', { exact: true }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(html).toHaveAttribute('data-theme', 'light');
});
