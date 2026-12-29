import { expect, test } from '@playwright/test';
import { all, openWith } from './helpers.ts';

const ROUTES = ['', '#/m/process', '#/read/process-b', '#/practice/process-b', '#/review', '#/exam/process', '#/glossary', '#/progress', '#/settings', '#/about'];

test('no screen asks another site for anything, nor sends it anything', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await openWith(page, { lessons: all() });
  for (const r of ROUTES) {
    await page.goto(`./${r}`);
    await expect(page.locator('main h1, main #prompt').first()).toBeVisible();
  }
  const own = new URL(page.url()).origin;
  expect(requests.length).toBeGreaterThan(5);
  expect(requests.filter((u) => !/^(data|blob):/.test(u) && new URL(u).origin !== own)).toEqual([]);
  // And if something tried, the browser prevents it.
  const sent = await page.evaluate(() => fetch('https://example.com/?data=1').then(() => 'it left', () => 'prevented'));
  expect(sent).toBe('prevented');
});

for (const locale of ['en-US', 'es-CO'])
  test(`the first screen asks for few files, only one language, and nothing jumps while loading (${locale})`, async ({ browser }, info) => {
    const context = await browser.newContext({ ...info.project.use, locale, serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const shifts: [number, string[]][] = ((window as unknown as { shifts: unknown }).shifts = []);
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources: { node: Element; previousRect: DOMRect; currentRect: DOMRect }[] })[])
          if (!e.hadRecentInput) shifts.push([e.value, e.sources.map((s) => `${s.node?.nodeName}.${s.node?.className ?? ''} from ${Math.round(s.previousRect.top)} to ${Math.round(s.currentRect.top)}`)]);
      }).observe({ type: 'layout-shift', buffered: true });
    });
    const shifts = () => page.evaluate(() => (window as unknown as { shifts: [number, string[]][] }).shifts);
    const requests: string[] = [];
    page.on('request', (r) => requests.push(r.url()));
    // The font arrives late, as on a slow network. Depending on how each device draws the waiting font, a line may
    // settle; 0.1 is the most that Web Vitals calls good.
    await page.route('**/*.woff2', async (r) => {
      await new Promise((ok) => setTimeout(ok, 400));
      await r.continue();
    });
    for (const r of ['', '#/read/process-b']) {
      await page.goto('about:blank');
      await page.goto(`./${r}`);
      await expect(page.locator('main h1')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
      const seen = await shifts();
      expect(seen.reduce((s, [v]) => s + v, 0), `${r || 'home'} ${JSON.stringify(seen)}`).toBeLessThan(0.1);
      if (!r) expect(requests.length, requests.join('\n')).toBeLessThanOrEqual(7);
    }
    const other = locale.startsWith('es') ? /assets\/en-/ : /assets\/es-/;
    expect(requests.filter((u) => other.test(u))).toEqual([]);
    await context.close();
  });
