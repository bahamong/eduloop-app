import { expect, test } from '@playwright/test';
import { abrirCon, todas } from './ayudas.ts';

const RUTAS = ['', '#/m/proceso', '#/leer/proceso-b', '#/practicar/proceso-b', '#/repaso', '#/examen/proceso', '#/glosario', '#/progreso', '#/ajustes', '#/acerca'];

test('ninguna pantalla pide ni envía nada a otro sitio', async ({ page }) => {
  const pedidos: string[] = [];
  page.on('request', (r) => pedidos.push(r.url()));
  await abrirCon(page, { lecciones: todas() });
  for (const r of RUTAS) {
    await page.goto(`./${r}`);
    await expect(page.locator('main h1, main #enunciado').first()).toBeVisible();
  }
  const propio = new URL(page.url()).origin;
  expect(pedidos.length).toBeGreaterThan(5);
  expect(pedidos.filter((u) => !/^(data|blob):/.test(u) && new URL(u).origin !== propio)).toEqual([]);
  // Y si algo lo intentara, el navegador lo impide.
  const envio = await page.evaluate(() => fetch('https://example.com/?dato=1').then(() => 'salió', () => 'impedido'));
  expect(envio).toBe('impedido');
});

test('la primera pantalla pide pocos archivos y nada salta de lugar al cargar', async ({ browser }, info) => {
  const context = await browser.newContext({ ...info.project.use, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const saltos: [number, string[]][] = ((window as unknown as { saltos: unknown }).saltos = []);
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources: { node: Element; previousRect: DOMRect; currentRect: DOMRect }[] })[])
        if (!e.hadRecentInput) saltos.push([e.value, e.sources.map((s) => `${s.node?.nodeName}.${s.node?.className ?? ''} de ${Math.round(s.previousRect.top)} a ${Math.round(s.currentRect.top)}`)]);
    }).observe({ type: 'layout-shift', buffered: true });
  });
  const saltos = () => page.evaluate(() => (window as unknown as { saltos: [number, string[]][] }).saltos);
  const pedidos: string[] = [];
  page.on('request', (r) => pedidos.push(r.url()));
  // La letra llega tarde, como en una red lenta. Según cómo dibuje cada equipo la letra de espera, un renglón
  // puede acomodarse; 0,1 es el máximo que Web Vitals considera bueno.
  await page.route('**/*.woff2', async (r) => {
    await new Promise((ok) => setTimeout(ok, 400));
    await r.continue();
  });
  for (const r of ['', '#/leer/proceso-b']) {
    await page.goto('about:blank');
    await page.goto(`./${r}`);
    await expect(page.locator('main h1')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    const vistos = await saltos();
    expect(vistos.reduce((s, [v]) => s + v, 0), `${r || 'inicio'} ${JSON.stringify(vistos)}`).toBeLessThan(0.1);
    if (!r) expect(pedidos.length).toBeLessThanOrEqual(6);
  }
  await context.close();
});
