import { expect, test } from '@playwright/test';
import { abrirCon, contestar, curso, guardado, lecciones, preguntaActual, terminarPractica, todasBasicas, vigilar } from './ayudas.ts';

test('una persona nueva completa el primer módulo, de la primera lectura al examen', async ({ page }) => {
  test.setTimeout(90_000);
  const errores = vigilar(page);
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ciclo de vida del software');
  await page.getByRole('link', { name: 'Empezar la lección 1' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Qué es el ciclo de vida');
  await page.getByRole('link', { name: 'Practicar', exact: true }).click();
  await terminarPractica(page, [0, 3]);
  await expect(page.locator('.resultado')).toContainText('Acertaste 6 de 8 a la primera');
  await expect(page.locator('.resultado')).toContainText('Las 2 que fallaste vuelven mañana');

  await page.getByRole('link', { name: /^Seguir con/ }).click();
  await page.getByRole('link', { name: 'Practicar', exact: true }).click();
  await terminarPractica(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vuelta limpia');

  await page.getByRole('link', { name: 'Presentar el examen del módulo' }).click();
  await page.getByRole('button', { name: 'Empezar el examen' }).click();
  for (let i = 0; i < 10; i++) {
    await expect(page.getByRole('button', { name: `Pregunta ${i + 1}, sin responder` })).toHaveAttribute('aria-current', 'step');
    await contestar(page, i >= 3);
    await expect(page.locator('.correccion')).toHaveCount(0);
    await page.locator('.ronda-pie').getByRole('button', { name: i < 9 ? 'Siguiente' : 'Entregar' }).click();
  }
  await page.getByRole('dialog').getByRole('button', { name: 'Entregar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aprobado con 70 %');
  await expect(page.locator('.revision details[open]')).toHaveCount(3);

  await page.getByRole('link', { name: 'Volver a la pista' }).click();
  await expect(page.getByRole('link', { name: '1. El proceso del software, examen aprobado' })).toBeVisible();
  const e = await guardado(page);
  // 15 aciertos nuevos en 16 preguntas… todas se aciertan alguna vez: 16 × 10, 20 por la lección sin fallos y 50 del examen.
  expect(e.puntos).toBe(16 * 10 + 20 + 50);
  expect(errores).toEqual([]);
});

test('se puede practicar solo con el teclado', async ({ page, isMobile }) => {
  test.skip(isMobile, 'El celular no tiene teclado físico');
  await abrirCon(page, {}, '#/practicar/proceso-b');
  // Primera: opción múltiple con números.
  const p = await preguntaActual(page);
  if (p.tipo !== 'opcion') throw new Error('Se esperaba una de opción');
  const n = await page.locator('.opcion').evaluateAll((l, t) => l.findIndex((x) => x.textContent!.includes(t)), p.opciones[p.correcta]!);
  await page.keyboard.press(String(n + 1));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('.correccion h2')).toContainText('Correcto');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  // Segunda: ordenar con los botones, sin tocar el ratón.
  await expect(page.locator('.ordenar')).toBeVisible();
  const antes = await page.locator('.ordenar li').first().innerText();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('.ordenar li').nth(1)).toContainText(antes.replace(/^1\s*/, ''));
  await expect(page.locator('.ordenar li').nth(1).getByRole('button', { name: /^Bajar/ })).toBeFocused();
});

test('ordenar arrastrando con el dedo o el ratón', async ({ page, isMobile }) => {
  await abrirCon(page, {}, '#/practicar/proceso-b');
  await contestar(page);
  await page.getByRole('button', { name: 'Comprobar', exact: true }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  const filas = page.locator('.ordenar li');
  const textos = () => filas.evaluateAll((l) => l.map((x) => x.querySelector('.asa > span:not(.puesto)')!.textContent));
  const antes = await textos();
  const [a, z] = [(await filas.first().boundingBox())!, (await filas.last().boundingBox())!];
  const [x, y0, y1] = [a.x + 90, a.y + a.height / 2, z.y + z.height / 2 + 8];
  if (isMobile) {
    const cdp = await page.context().newCDPSession(page);
    const toque = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x, y }] });
    await toque('touchStart', y0);
    for (let i = 1; i <= 10; i++) await toque('touchMove', y0 + ((y1 - y0) * i) / 10);
    await toque('touchEnd');
  } else {
    await page.mouse.move(x, y0);
    await page.mouse.down();
    await page.mouse.move(x, y1, { steps: 10 });
    await page.mouse.up();
  }
  expect(await textos()).toEqual([...antes.slice(1), antes[0]]);
});

test('el nivel avanzado y el examen se abren en orden, también si se escribe la dirección', async ({ page }) => {
  await abrirCon(page, {}, '#/leer/diseno-a');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta lección todavía está cerrada');
  await page.goto('./#/practicar/diseno-a');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta práctica todavía está cerrada');
  await page.goto('./#/examen/diseno');
  await expect(page.getByText('Se abre cuando termines las dos lecciones')).toBeVisible();
  await page.goto('./#/examen/general');
  await expect(page.getByText('te faltan 10')).toBeVisible();
  await page.goto('./#/no/existe');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta página no existe');
});

test('el examen general mezcla los diez módulos y avisa lo que quedó sin responder', async ({ page }) => {
  await abrirCon(page, { lecciones: todasBasicas() }, '#/examen/general');
  await page.getByRole('button', { name: 'Empezar el examen' }).click();
  await expect(page.locator('.preguntas button')).toHaveCount(20);
  await page.getByRole('button', { name: 'Entregar' }).click();
  await expect(page.getByRole('dialog')).toContainText('Te faltan 20 preguntas');
  await page.getByRole('button', { name: 'Entregar así' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('0 %: todavía no');
  await expect(page.locator('.revision li > details')).toHaveCount(20);
});

test('el repaso trae lo fallado, no cuesta vidas y devuelve una', async ({ page }) => {
  const ids = curso.indice[3]!.lecciones[0].preguntas.slice(0, 5);
  await abrirCon(
    page,
    { lecciones: lecciones('requisitos-b'), vidas: { n: 2, desde: Date.now() }, preguntas: Object.fromEntries(ids.map((id) => [id, { a: 0, f: 1, caja: 1, toca: 1, u: 1 }])) },
    '',
  );
  await expect(page.getByText('Hoy te tocan 5 preguntas de repaso')).toBeVisible();
  await page.getByRole('link', { name: 'Repasar ahora' }).click();
  await page.getByRole('button', { name: 'Empezar el repaso' }).click();
  await terminarPractica(page, [0]);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Repaso terminado');
  const e = await guardado(page);
  expect(e.vidas.n).toBe(3);
  expect(e.puntos).toBe(4 * 5);
});

test('el glosario busca sin tildes y lleva a la lección', async ({ page }) => {
  await page.goto('./#/glosario');
  await page.getByRole('searchbox').fill('cohesion');
  await expect(page.locator('.glosario dt').first()).toHaveText('Cohesión');
  await page.locator('.glosario a').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Partes que encajan');
  await page.goBack();
  await page.getByRole('searchbox').fill('zzzz');
  await expect(page.getByText('No hay nada con «zzzz»')).toBeVisible();
});
