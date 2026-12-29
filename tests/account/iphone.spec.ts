import { readFileSync } from 'node:fs';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { answer, check, finishPractice, noOverflow, saved, watch } from '../browser/helpers.ts';
import { deserialize, serialize } from '../../src/core/saved.ts';
import { newState, type State } from '../../src/core/state.ts';
import { cutNetwork, device, divert, fillAccount, newEmail, signIn, sync, upToDate } from './emulator.ts';

const ORIGIN = 'https://bahamong.github.io/eduloop-app/';

/** A pretend iPhone with Expo Go: it hands over the page as `iphone/App.tsx` does, and gives the same answers. */
class Iphone {
  data: Record<string, string> = {};
  requests: { type: string; [k: string]: unknown }[] = [];
  permission = true;
  /** The languages it has a voice for. */
  voices = ['en', 'es'];
  /** Everything the page tried to download from the internet, apart from the account. */
  downloads: string[] = [];
  page!: Page;
  static async start(browser: Browser, options = {}): Promise<Iphone> {
    const me = new Iphone();
    const c = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, locale: 'en-US', ...options });
    await c.route('**/*', async (r) => {
      if (r.request().url() === ORIGIN && r.request().isNavigationRequest()) {
        const html = readFileSync('output/iphone/index.html', 'utf8');
        const script = `<script>window.EduLoop = ${JSON.stringify({ platform: 'ios', data: me.data }).replace(/</g, '\\u003c')};</script>`;
        return r.fulfill({ contentType: 'text/html', body: html.replace('<meta charset="utf-8" />', (m) => m + script) });
      }
      me.downloads.push(r.request().url());
      return r.abort();
    });
    await divert(c);
    await c.exposeFunction('toPhone', (t: string) => me.receive(JSON.parse(t)));
    await c.addInitScript(() => {
      window.ReactNativeWebView = { postMessage: (t) => void (window as unknown as { toPhone(t: string): void }).toPhone(t) };
    });
    me.page = await c.newPage();
    return me;
  }
  async receive(m: { type: string; id?: number; [k: string]: unknown }) {
    if (m.type === 'save') return void (this.data[m.key as string] = m.value as string);
    this.requests.push(m);
    const value = m.type === 'reminder' ? this.permission || m.hour === undefined : m.type === 'has-voice' ? this.voices.includes(m.language as string) : undefined;
    await this.page.evaluate(([id, v]) => window.EduLoop!.reply!(id as number, null, v), [m.id, value]).catch(() => {});
  }
  /** Opens the app. Each time it is a new page, as when iOS closes it. */
  async open(route = '') {
    await this.page.goto('about:blank');
    await this.page.goto(ORIGIN);
    await expect(this.page.locator('main h1')).toBeVisible();
    if (route) await this.go(route);
  }
  go = (route: string) => this.page.evaluate((r) => void (location.hash = r), route);
  get state() {
    return deserialize(this.data.eduloop!) as State;
  }
  of = (type: string) => this.requests.filter((r) => r.type === type);
}

test('works without downloading anything from the internet, and saves on the phone', async ({ browser }) => {
  const phone = await Iphone.start(browser);
  const errors = watch(phone.page);
  await phone.open();
  await expect(phone.page.getByText('The software life cycle, lap by lap')).toBeVisible();
  await expect.poll(() => phone.page.evaluate(() => document.fonts.check('700 20px Archivo') && [...document.fonts].some((f) => f.family === 'Archivo' && f.status === 'loaded'))).toBe(true);
  for (const r of ['/m/models', '/read/agile-a', '/glossary', '/progress', '/settings', '/about']) {
    await phone.go(r);
    await expect(phone.page.locator('main h1')).toBeVisible();
    await noOverflow(phone.page, r);
  }
  await phone.page.getByRole('link', { name: 'Track', exact: true }).click();
  await phone.go('/practice/process-b');
  await answer(phone.page);
  await check(phone.page);
  await expect(phone.page.locator('.feedback')).toBeVisible();
  // It is closed halfway through the practice and opened again.
  await phone.open();
  await phone.page.getByRole('link', { name: 'Resume' }).click();
  await finishPractice(phone.page);
  await phone.open();
  await expect(phone.page.getByText('You’ve done 1 of the 30 steps of the course')).toBeVisible();
  expect(phone.state.lessons).toHaveProperty('process-b');
  expect(phone.downloads).toEqual([]);
  expect(errors).toEqual([]);
});

test('the language, the theme and the font that were chosen are there from the first moment', async ({ browser }) => {
  const phone = await Iphone.start(browser);
  // A name with code can't break the page.
  const s = newState('es');
  phone.data.eduloop = serialize({ ...s, profile: { name: '</script><script>x()', photo: '' }, settings: { ...s.settings, theme: 'dark', dyslexia: true, scale: 120 } });
  const errors = watch(phone.page);
  await phone.open('/settings');
  await expect(phone.page.getByLabel('Tu nombre (opcional)')).toHaveValue('</script><script>x()');
  await expect(phone.page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect.poll(() => phone.of('bars').at(-1)?.dark).toBe(true);
  await expect.poll(() => phone.page.evaluate(() => [...document.fonts].filter((f) => f.family === 'OpenDyslexic' && f.status === 'loaded').length)).toBe(2);
  await phone.page.getByText('Claro', { exact: true }).click();
  await expect.poll(() => phone.of('bars').at(-1)?.dark).toBe(false);
  // Both languages are inside the app: changing needs no network.
  await phone.page.getByText('English', { exact: true }).click();
  await expect(phone.page.getByRole('heading', { level: 1 })).toHaveText('Settings');
  await phone.open('/read/process-b');
  await expect(phone.page.getByRole('heading', { level: 1 })).toHaveText('What the life cycle is');
  expect(phone.state.settings.language).toBe('en');
  expect(phone.downloads).toEqual([]);
  expect(errors).toEqual([]);
});

test('the reminder, the file, the voice and the links use the iPhone', async ({ browser }) => {
  const phone = await Iphone.start(browser);
  await phone.open('/settings');
  const { page } = phone;
  const time = page.getByLabel('Time', { exact: true });
  await page.getByLabel('Remind me to practice').click();
  await time.fill('06:30');
  await expect.poll(() => phone.of('reminder').at(-1)).toMatchObject({ hour: 6, minute: 30, title: 'A short lap' });
  await page.getByLabel('Remind me to practice').click();
  await expect.poll(() => phone.of('reminder').at(-1)?.hour).toBe(undefined);
  phone.permission = false;
  await page.getByLabel('Remind me to practice').click();
  await expect(page.getByText('under Expo Go')).toBeVisible();
  await expect(time).toHaveCount(0);

  await page.getByRole('button', { name: 'Save to a file' }).click();
  await expect.poll(() => phone.of('share').length).toBe(1);
  expect(JSON.parse(phone.of('share')[0]!.text as string)).toMatchObject({ app: 'EduLoop', puntos: 0 });

  await phone.open('/read/process-b');
  await page.getByRole('button', { name: /Listen/ }).click();
  await expect.poll(() => phone.of('speak').length).toBeGreaterThan(0);
  expect(phone.of('has-voice').at(-1)).toMatchObject({ language: 'en' });
  phone.voices = ['es'];
  await phone.open('/read/process-b');
  await page.getByRole('button', { name: /Listen/ }).click();
  await expect(page.getByText('This device has no English voice')).toBeVisible();

  await phone.open('/about');
  await page.getByRole('link', { name: 'GitHub', exact: true }).click();
  await expect.poll(() => phone.of('open').at(-1)?.url).toBe('https://github.com/bahamong/eduloop-app');
  expect(page.url()).toBe(`${ORIGIN}#/about`);
});

test('what is done offline on the iPhone appears on signing in on the computer, and the other way round', async ({ browser }) => {
  test.setTimeout(60_000);
  const email = newEmail();
  const phone = await Iphone.start(browser);
  await phone.open('/account');
  await fillAccount(phone.page, email, { isNew: true });
  await upToDate(phone.page);

  await cutNetwork(phone.page.context(), true);
  await phone.go('/practice/process-b');
  await finishPractice(phone.page);
  const { points } = phone.state;
  // It is closed without network, and on opening it another day with network it uploads by itself.
  await cutNetwork(phone.page.context(), false);
  await phone.open('/account');
  await upToDate(phone.page);

  const pc = await device(browser, { viewport: { width: 1280, height: 800 } });
  await signIn(pc, email);
  await upToDate(pc);
  expect(await saved(pc)).toMatchObject({ points, lessons: { 'process-b': {} } });
  await pc.goto('./#/practice/requirements-b');
  await finishPractice(pc);
  await sync(pc);
  const total = (await saved(pc)).points;
  expect(total).toBeGreaterThan(points);
  // That is how App.tsx lets the page know when the person comes back to the app.
  await phone.page.evaluate(() => void document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => phone.state.points, { timeout: 10_000 }).toBe(total);
  expect(phone.downloads).toEqual([]);
});
