import { AxeBuilder } from '@axe-core/playwright';
import { devices, expect, test, type Page } from '@playwright/test';
import { sinDesborde, terminarPractica, vigilar } from '../navegador/ayudas.ts';
import { alDia, CLAVE, correoNuevo, cortar, crear, desviar, directo, documento, eliminar, enlaces, entrada, entrar, equipo, existe, guardado, sincronizar } from './emulador.ts';

const PC = { viewport: { width: 1280, height: 800 } };
const practicar = async (page: Page, leccion: string) => {
  await page.goto(`./#/practicar/${leccion}`);
  await terminarPractica(page);
};
test.beforeEach(({ context }) => desviar(context));

test('lo que se hace en el celular aparece en el computador, y al revés', async ({ page, browser }) => {
  test.setTimeout(60_000);
  const correo = correoNuevo();
  const errores = vigilar(page);
  // Primero sin cuenta: ese avance no se pierde al crearla.
  await practicar(page, 'proceso-b');
  const { puntos } = await guardado(page);
  expect(puntos).toBeGreaterThan(50);
  await entrar(page, correo, { nueva: true });
  await alDia(page);

  const pc = await equipo(browser, PC);
  await pc.goto('./');
  await pc.getByRole('link', { name: 'Ya tengo una cuenta' }).click();
  await entrar(pc, correo);
  await alDia(pc);
  await pc.goto('./#/');
  await expect(pc.locator('.c-puntos')).toHaveText(`${puntos} puntos`);
  await expect(pc.getByText('Llevas 1 de 30 pasos del curso')).toBeVisible();

  // Lo del computador sube solo, sin tocar nada, y el celular lo trae al volver a la app.
  await practicar(pc, 'requisitos-b');
  const total = (await guardado(pc)).puntos;
  const { uid } = await entrada(correo);
  await expect.poll(async () => (await documento(uid))?.puntos, { timeout: 15_000 }).toBe(total);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('.c-puntos')).toHaveText(`${total} puntos`, { timeout: 10_000 });
  await page.reload();
  await alDia(page);
  expect((await guardado(page)).lecciones).toHaveProperty('requisitos-b');
  expect(errores).toEqual([]);
});

test('lo hecho sin conexión en los dos equipos se suma cuando vuelve', async ({ page, context, browser }) => {
  test.setTimeout(60_000);
  const correo = correoNuevo();
  await entrar(page, correo, { nueva: true });
  await alDia(page);
  const pc = await equipo(browser, PC);
  await entrar(pc, correo);
  await alDia(pc);
  // Las lecciones se bajan antes de quedarse sin red, como hace la app instalada.
  await page.goto('./#/leer/proceso-b');
  await pc.goto('./#/leer/requisitos-b');
  await cortar(context, true);
  await cortar(pc.context(), true);
  await practicar(page, 'proceso-b');
  await practicar(pc, 'requisitos-b');
  const [a, b] = [(await guardado(page)).puntos, (await guardado(pc)).puntos];
  await page.goto('./#/cuenta');
  await expect(page.getByText('Sin conexión. Lo nuevo está guardado en este equipo')).toBeVisible({ timeout: 10_000 });
  await sinDesborde(page, 'cuenta sin conexión');
  await cortar(context, false);
  await alDia(page);
  await cortar(pc.context(), false);
  await sincronizar(pc);
  await sincronizar(page);
  for (const p of [page, pc]) expect(await guardado(p)).toMatchObject({ puntos: a + b, lecciones: { 'proceso-b': {}, 'requisitos-b': {} } });
});

test('cada error dice qué hacer', async ({ page, context }) => {
  const correo = correoNuevo();
  await crear(correo);
  const error = page.getByRole('alert').filter({ hasText: /./ });
  await entrar(page, 'ana', { nueva: true });
  await expect(error).toHaveText('Ese correo no está bien escrito. Debe parecerse a nombre@correo.com.');
  await expect(page.getByLabel('Correo')).toBeFocused();
  await entrar(page, correo, { nueva: true, clave: 'corta' });
  await expect(error).toContainText('ocho caracteres o más');
  await entrar(page, correo, { nueva: true });
  await expect(error).toContainText('Ya hay una cuenta con ese correo');
  await page.getByText('Entrar', { exact: true }).first().click();
  await expect(error).toHaveCount(0);
  await entrar(page, correo, { clave: 'equivocada-1' });
  await expect(error).toContainText('no coinciden');
  await cortar(context, true);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(error).toContainText('Revisa tu internet');
  expect((await guardado(page))?.nube ?? null).toBe(null);
});

test('recuperar la contraseña envía el correo y no revela quién tiene cuenta', async ({ page }) => {
  const correo = correoNuevo();
  await crear(correo);
  await page.goto('./#/cuenta');
  await page.getByRole('button', { name: 'Olvidé mi contraseña' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Escribe tu correo' })).toBeVisible();
  for (const c of [correo, correoNuevo()]) {
    await page.getByLabel('Correo').fill(c);
    await page.getByRole('button', { name: 'Olvidé mi contraseña' }).click();
    await expect(page.getByText(`Si ${c} tiene cuenta, en unos minutos le llega un correo`)).toBeVisible();
  }
  expect(await enlaces(correo)).toHaveLength(1);
});

test('empezar de cero borra el avance en todos los equipos', async ({ page, browser }) => {
  const correo = correoNuevo();
  await practicar(page, 'proceso-b');
  await entrar(page, correo, { nueva: true });
  await alDia(page);
  const pc = await equipo(browser, PC);
  await entrar(pc, correo);
  await alDia(pc);
  expect((await guardado(pc)).puntos).toBeGreaterThan(0);
  await page.goto('./#/ajustes');
  await page.getByRole('button', { name: 'Empezar de cero' }).click();
  await expect(page.getByRole('dialog', { name: '¿Borrar tu progreso de todos tus equipos?' })).toBeVisible();
  await page.getByRole('button', { name: 'Borrar todo' }).click();
  await sincronizar(page);
  await sincronizar(pc);
  expect(await guardado(pc)).toMatchObject({ puntos: 0, lecciones: {} });
});

test('cerrar sesión en un equipo prestado no deja rastro', async ({ page }) => {
  const correo = correoNuevo();
  await practicar(page, 'proceso-b');
  await entrar(page, correo, { nueva: true });
  await alDia(page);
  await page.reload();
  await alDia(page);
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByText('Tu avance está completo en tu cuenta.')).toBeVisible();
  await page.getByRole('button', { name: 'Quitarlo de aquí' }).click();
  await expect(page.getByText('tu avance ya no está en este equipo')).toBeVisible();
  const todo = await page.evaluate(() => JSON.stringify(localStorage));
  expect(todo).not.toContain(correo);
  expect(todo).not.toContain('renovar');
  expect(todo).not.toContain('proceso-b');
  // Y al volver a entrar, todo está.
  await entrar(page, correo);
  await alDia(page);
  expect((await guardado(page)).lecciones).toHaveProperty('proceso-b');
});

test('salir dejando el avance y volver a entrar no lo cuenta doble', async ({ page }) => {
  const correo = correoNuevo();
  await practicar(page, 'proceso-b');
  await entrar(page, correo, { nueva: true });
  await alDia(page);
  const { puntos } = await guardado(page);
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  // Apenas aparece el formulario se puede escribir: el diálogo ya no está encima bloqueando los campos.
  const tapado = page.evaluate(
    () =>
      new Promise<boolean>((bien) => {
        const o = new MutationObserver(() => document.getElementById('correo') && (o.disconnect(), bien(document.querySelector('dialog[open]') !== null)));
        o.observe(document.body, { childList: true, subtree: true });
      }),
  );
  await page.getByRole('button', { name: 'Dejarlo también aquí' }).click();
  expect(await tapado).toBe(false);
  await entrar(page, correo);
  await alDia(page);
  expect((await guardado(page)).puntos).toBe(puntos);
});

test('borrar la cuenta quita todo lo que guardaba y conserva lo del equipo', async ({ page, browser }) => {
  const correo = correoNuevo();
  await practicar(page, 'proceso-b');
  await entrar(page, correo, { nueva: true });
  await alDia(page);
  const { uid } = await entrada(correo);
  const pc = await equipo(browser, PC);
  await entrar(pc, correo);
  await alDia(pc);

  await page.getByRole('button', { name: 'Borrar la cuenta' }).click();
  const dialogo = page.getByRole('dialog', { name: '¿Borrar tu cuenta?' });
  await dialogo.getByLabel(/^Contraseña/).fill('equivocada-1');
  await dialogo.getByRole('button', { name: 'Borrar la cuenta' }).click();
  await expect(dialogo.getByRole('alert')).toContainText('no coinciden');
  expect(await documento(uid)).not.toBe(null);
  await dialogo.getByLabel(/^Contraseña/).fill(CLAVE);
  await dialogo.getByRole('button', { name: 'Borrar la cuenta' }).click();
  await expect(page.getByText('Se borró la cuenta con todo lo que guardaba.')).toBeVisible();
  expect(await documento(uid)).toBe(null);
  expect(await existe(correo)).toBe(false);
  expect(await guardado(page)).toMatchObject({ nube: null, lecciones: { 'proceso-b': {} } });

  // El otro equipo todavía tiene un permiso de una hora: aun así no vuelve a llenar la cuenta borrada.
  await pc.getByRole('button', { name: 'Sincronizar ahora' }).click();
  await expect(pc.getByText('Tu cuenta se desconectó en este equipo, porque')).toBeVisible();
  expect(await documento(uid)).toBe(null);
  await pc.goto('./#/');
  await expect(pc.getByText('Tu avance sigue aquí, pero no se está sincronizando.')).toBeVisible();
  await pc.getByRole('link', { name: 'Entrar de nuevo' }).click();
  await expect(pc.getByLabel('Correo')).toHaveValue(correo);
  await pc.getByRole('button', { name: 'Dejar de usar esta cuenta aquí' }).click();
  await pc.getByRole('button', { name: 'Dejarlo también aquí' }).click();
  expect(await guardado(pc)).toMatchObject({ nube: null, lecciones: { 'proceso-b': {} } });
});

test('si la cuenta se corta, volver a entrar sigue donde iba', async ({ page }) => {
  const correo = correoNuevo();
  await practicar(page, 'proceso-b');
  await entrar(page, correo, { nueva: true });
  await alDia(page);
  const { puntos, nube } = await guardado(page);
  // Como si hubiera cambiado la contraseña en otro lado: el permiso guardado ya no sirve.
  await page.evaluate(() => {
    const e = JSON.parse(localStorage.getItem('eduloop')!);
    localStorage.setItem('eduloop', JSON.stringify({ ...e, nube: { ...e.nube, renovar: 'vencido' } }));
  });
  await page.reload();
  await expect(page.getByText('Escribe la contraseña para volver a sincronizar.')).toBeVisible();
  await page.getByLabel(/^Contraseña/).fill(CLAVE);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await alDia(page);
  expect(await guardado(page)).toMatchObject({ puntos, nube: { equipo: nube!.equipo } });
});

test('nadie más puede leer ni cambiar mi avance', async () => {
  const [ana, beto] = [await crear(correoNuevo()), await crear(correoNuevo())];
  const datos = (t: string) => ({ datos: { stringValue: t } });
  expect(await directo(ana.uid, 'PATCH', ana.pase, datos('{}'))).toBe(200);
  expect(await directo(ana.uid, 'GET', ana.pase)).toBe(200);
  for (const pase of [beto.pase, '']) {
    expect(await directo(ana.uid, 'GET', pase)).toBe(403);
    expect(await directo(ana.uid, 'PATCH', pase, datos('{"v":1}'))).toBe(403);
    expect(await directo(ana.uid, 'DELETE', pase)).toBe(403);
  }
  // Ni usar la cuenta para guardar otras cosas.
  expect(await directo(ana.uid, 'PATCH', ana.pase, datos('x'.repeat(500_000)))).toBe(403);
  expect(await directo(ana.uid, 'PATCH', ana.pase, { ...datos('{}'), otro: { stringValue: 'x' } })).toBe(403);
  expect(await directo(ana.uid, 'PATCH', ana.pase, { datos: { integerValue: '1' } })).toBe(403);
});

test('el archivo de progreso no lleva la sesión adentro', async ({ page }) => {
  const correo = correoNuevo();
  await practicar(page, 'proceso-b');
  await entrar(page, correo, { nueva: true });
  await alDia(page);
  await page.goto('./#/ajustes');
  const [archivo] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Guardar en un archivo' }).click()]);
  const texto = await (await archivo.createReadStream()).toArray().then((l) => Buffer.concat(l).toString());
  expect(texto).toContain('proceso-b');
  expect(texto).not.toContain(correo);
  expect(texto).not.toContain('nube');
});

test('con dos pestañas abiertas no se cuenta doble', async ({ page, context }) => {
  const correo = correoNuevo();
  await entrar(page, correo, { nueva: true });
  await alDia(page);
  const otra = await context.newPage();
  await otra.goto('./#/cuenta');
  await alDia(otra);
  await practicar(page, 'proceso-b');
  const { puntos } = await guardado(page);
  await Promise.all([sincronizar(page), otra.getByRole('button', { name: 'Sincronizar ahora' }).click()]);
  await alDia(otra);
  await sincronizar(page);
  expect((await guardado(page)).puntos).toBe(puntos);
  expect((await documento((await entrada(correo)).uid))!.puntos).toBe(puntos);
});

for (const [nombre, opciones] of [
  ['celular claro', { ...devices['Pixel 7'] }],
  ['celular oscuro', { ...devices['Pixel 7'], colorScheme: 'dark' }],
  ['pantalla muy angosta', { viewport: { width: 280, height: 640 } }],
  ['computador', PC],
] as const)
  test(`la cuenta se puede usar y leer en ${nombre}`, async ({ browser }) => {
    test.setTimeout(45_000);
    const page = await equipo(browser, opciones);
    const correo = correoNuevo();
    const revisar = async (donde: string) => {
      await page.screenshot({ path: `test-results/pantallas-cuenta/${nombre.replaceAll(' ', '-')}-${donde}.png`, fullPage: true });
      await sinDesborde(page, donde);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${donde}: ${v.id} ${v.nodes.map((x) => x.target).join(' ')}`)).toEqual([]);
    };
    await page.goto('./');
    await revisar('inicio');
    await page.goto('./#/cuenta');
    await revisar('entrar');
    // Todo con el teclado.
    await page.getByRole('radio', { name: 'Entrar' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Crear cuenta' })).toBeChecked();
    await page.keyboard.press('Tab');
    await page.keyboard.type(correo);
    await page.keyboard.press('Tab');
    await page.keyboard.type('corta');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alert').filter({ hasText: 'muy corta' })).toBeVisible();
    await revisar('crear');
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type(CLAVE);
    await page.keyboard.press('Enter');
    await alDia(page);
    await revisar('dentro');
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await revisar('salir');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Borrar la cuenta' }).click();
    await revisar('borrar');
    await page.keyboard.press('Escape');
    await page.goto('./#/ajustes');
    await revisar('ajustes');
    await eliminar((await entrada(correo)).uid);
    await page.goto('./#/cuenta');
    await page.getByRole('button', { name: 'Sincronizar ahora' }).click();
    // El permiso de una hora sigue vivo y no hay cambios: la cuenta borrada se nota al pedir otro.
    await page.reload();
    await expect(page.getByText('Escribe la contraseña para volver a sincronizar.')).toBeVisible();
    await revisar('cortada');
    await page.goto('./#/');
    await expect(page.getByRole('link', { name: 'Entrar de nuevo' })).toBeVisible();
    await revisar('inicio-cortada');
  });
