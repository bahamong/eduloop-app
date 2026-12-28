import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrirCon, contestar, curso, sinDesborde, todas, vigilar } from './ayudas.ts';
import { diaDe } from '../../src/nucleo/tiempo.ts';
import { estadoNuevo, type Ajustes } from '../../src/nucleo/estado.ts';

const hoy = diaDe(Date.now());
/** Un curso a medio camino, para que todas las pantallas tengan algo que mostrar. */
const medio = (a: Partial<Ajustes>) => ({
  puntos: 1240,
  lecciones: Object.fromEntries(Object.entries(todas()).slice(0, 7)),
  examenes: { proceso: { mejor: 90, intentos: 1, ultimo: 90, aprobado: 1 } },
  preguntas: Object.fromEntries(curso.indice[1]!.lecciones[0].preguntas.map((id, i) => [id, { a: 1, f: i % 2 ? 2 : 0, caja: 1, toca: hoy, u: 1 }])),
  dias: { [hoy]: { p: 60, a: 6, f: 1 }, [hoy - 1]: { p: 120, a: 12, f: 3 } },
  ajustes: { ...estadoNuevo().ajustes, ...a },
});
const RUTAS = ['', '#/m/modelos', '#/leer/proceso-a', '#/leer/agilidad-a', '#/repaso', '#/glosario', '#/progreso', '#/ajustes', '#/iphone', '#/acerca', '#/examen/proceso', '#/examen/general', '#/nada'];

async function revisar(page: Page, donde: string): Promise<void> {
  await expect(page.locator('main h1, main #enunciado').first()).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  expect(violations.map((v) => `${donde}: ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 4).join(' | ')}`)).toEqual([]);
  await sinDesborde(page, donde);
}

for (const [nombre, ajustes] of [
  ['claro', { tema: 'claro' }],
  ['oscuro', { tema: 'oscuro' }],
  ['contraste claro', { tema: 'claro', contraste: true }],
  ['contraste oscuro', { tema: 'oscuro', contraste: true }],
] as [string, Partial<Ajustes>][]) {
  test(`pantallas accesibles en ${nombre}`, async ({ page }) => {
    test.setTimeout(90_000);
    const errores = vigilar(page);
    await abrirCon(page, medio(ajustes));
    for (const r of RUTAS) {
      await page.goto(`./${r}`);
      await revisar(page, r || 'inicio');
    }
    expect(errores).toEqual([]);
  });
  test(`ejercicios y correcciones accesibles en ${nombre}`, async ({ page }) => {
    test.setTimeout(90_000);
    await abrirCon(page, medio(ajustes), '#/practicar/requisitos-a');
    for (let i = 0; i < 6; i++) {
      await revisar(page, `ejercicio ${i + 1}`);
      await contestar(page, i % 2 === 0);
      await page.getByRole('button', { name: 'Comprobar', exact: true }).click();
      await expect(page.locator('.correccion')).toBeVisible();
      await revisar(page, `corrección ${i + 1}`);
      await page.getByRole('button', { name: 'Continuar' }).click();
    }
  });
}

test('con texto al 150 % y pantalla de 320 px nada se sale', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 320, height: 640 });
  await abrirCon(page, medio({ escala: 150, dislexia: true }));
  for (const r of [...RUTAS, '#/practicar/proceso-b']) {
    await page.goto(`./${r}`);
    await expect(page.locator('main h1, main #enunciado').first()).toBeVisible();
    await sinDesborde(page, r || 'inicio');
  }
});

test('todo lo que se toca mide al menos 40 px, salvo los enlaces dentro de un texto', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await abrirCon(page, medio({}));
  for (const r of ['', '#/m/modelos', '#/ajustes', '#/examen/proceso', '#/practicar/requisitos-a']) {
    await page.goto(`./${r}`);
    await expect(page.locator('main h1, main #enunciado').first()).toBeVisible();
    const chicos = await page.locator('button:visible, a:visible, label:has(input[type=radio]):visible').evaluateAll((l) =>
      l.filter((x) => !x.closest('p, dd, h3, .fuentes, .saltar') && !x.classList.contains('saltar')).map((x) => [x.textContent, x.getBoundingClientRect()] as const).filter(([, b]) => b.height < 40 || b.width < 40).map(([t, b]) => `${t} ${Math.round(b.width)}×${Math.round(b.height)}`),
    );
    expect(chicos, r).toEqual([]);
  }
});

test('al cambiar de pantalla el foco va al título y volver atrás conserva el lugar', async ({ page }) => {
  await page.goto('./');
  const enlace = page.getByRole('link', { name: 'Mantenimiento', exact: true });
  await enlace.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(100);
  await enlace.click();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page).toHaveTitle('Mantenimiento | EduLoop');
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, -1);
});
