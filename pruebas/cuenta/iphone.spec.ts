import { readFileSync } from 'node:fs';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { contestar, sinDesborde, terminarPractica, vigilar } from '../navegador/ayudas.ts';
import { estadoNuevo, type Estado } from '../../src/nucleo/estado.ts';
import { alDia, CLAVE, correoNuevo, cortar, desviar, entrar as entrarWeb, equipo, guardado, sincronizar } from './emulador.ts';

const ORIGEN = 'https://bahamong.github.io/eduloop-app/';

/** Un iPhone con Expo Go de mentira: entrega la página como `iphone/App.tsx` y responde lo mismo que él. */
class Iphone {
  datos: Record<string, string> = {};
  pedidos: { tipo: string; [k: string]: unknown }[] = [];
  permiso = true;
  hayVoz = true;
  /** Todo lo que la página intentó bajar de Internet, aparte de la cuenta. */
  bajadas: string[] = [];
  page!: Page;
  static async nuevo(browser: Browser, opciones = {}): Promise<Iphone> {
    const yo = new Iphone();
    const c = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, locale: 'es-CO', ...opciones });
    await c.route('**/*', async (r) => {
      if (r.request().url() === ORIGEN && r.request().isNavigationRequest()) {
        const html = readFileSync('salida/iphone/index.html', 'utf8');
        const guion = `<script>window.EduLoop = ${JSON.stringify({ plataforma: 'ios', datos: yo.datos }).replace(/</g, '\\u003c')};</script>`;
        return r.fulfill({ contentType: 'text/html', body: html.replace('<meta charset="utf-8" />', (m) => m + guion) });
      }
      yo.bajadas.push(r.request().url());
      return r.abort();
    });
    await desviar(c);
    await c.exposeFunction('alTelefono', (t: string) => yo.recibir(JSON.parse(t)));
    await c.addInitScript(() => {
      window.ReactNativeWebView = { postMessage: (t) => void (window as unknown as { alTelefono(t: string): void }).alTelefono(t) };
    });
    yo.page = await c.newPage();
    return yo;
  }
  async recibir(m: { tipo: string; id?: number; [k: string]: unknown }) {
    if (m.tipo === 'guardar') return void (this.datos[m.clave as string] = m.valor as string);
    this.pedidos.push(m);
    const valor = m.tipo === 'aviso' ? this.permiso || m.hora === undefined : m.tipo === 'hay-voz' ? this.hayVoz : undefined;
    await this.page.evaluate(([id, v]) => window.EduLoop!.responder!(id as number, null, v), [m.id, valor]).catch(() => {});
  }
  /** Abre la app. Cada vez es una página nueva, como cuando iOS la cierra. */
  async abrir(ruta = '') {
    await this.page.goto('about:blank');
    await this.page.goto(ORIGEN);
    await expect(this.page.locator('main h1')).toBeVisible();
    if (ruta) await this.page.evaluate((r) => void (location.hash = r), ruta);
  }
  get estado() {
    return JSON.parse(this.datos.eduloop!) as Estado;
  }
  de = (tipo: string) => this.pedidos.filter((p) => p.tipo === tipo);
}

test('funciona sin bajar nada de Internet y guarda en el teléfono', async ({ browser }) => {
  const cel = await Iphone.nuevo(browser);
  const errores = vigilar(cel.page);
  await cel.abrir();
  await expect(cel.page.getByText('El ciclo de vida del software, vuelta a vuelta')).toBeVisible();
  await expect.poll(() => cel.page.evaluate(() => document.fonts.check('700 20px Archivo') && [...document.fonts].some((f) => f.family === 'Archivo' && f.status === 'loaded'))).toBe(true);
  for (const r of ['/m/modelos', '/leer/agilidad-a', '/glosario', '/progreso', '/ajustes', '/acerca']) {
    await cel.page.evaluate((x) => void (location.hash = x), r);
    await expect(cel.page.locator('main h1')).toBeVisible();
    await sinDesborde(cel.page, r);
  }
  await cel.page.getByRole('link', { name: 'Pista', exact: true }).click();
  await cel.page.evaluate(() => void (location.hash = '/practicar/proceso-b'));
  await contestar(cel.page);
  await cel.page.getByRole('button', { name: 'Comprobar', exact: true }).click();
  await expect(cel.page.locator('.correccion')).toBeVisible();
  // Se cierra a mitad de la práctica y se vuelve a abrir.
  await cel.abrir();
  await cel.page.getByRole('link', { name: 'Retomar' }).click();
  await terminarPractica(cel.page);
  await cel.abrir();
  await expect(cel.page.getByText('Llevas 1 de 30 pasos del curso')).toBeVisible();
  expect(cel.estado.lecciones).toHaveProperty('proceso-b');
  expect(cel.bajadas).toEqual([]);
  expect(errores).toEqual([]);
});

test('el tema y la letra elegidos están puestos desde el primer momento', async ({ browser }) => {
  const cel = await Iphone.nuevo(browser);
  // Un nombre con código no puede romper la página.
  cel.datos.eduloop = JSON.stringify({ ...estadoNuevo(), perfil: { nombre: '</script><script>x()', foto: '' }, ajustes: { ...estadoNuevo().ajustes, tema: 'oscuro', dislexia: true, escala: 120 } });
  const errores = vigilar(cel.page);
  await cel.abrir('/ajustes');
  await expect(cel.page.getByLabel('Tu nombre (opcional)')).toHaveValue('</script><script>x()');
  await expect(cel.page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  await expect.poll(() => cel.de('barras').at(-1)?.oscuro).toBe(true);
  await expect.poll(() => cel.page.evaluate(() => [...document.fonts].filter((f) => f.family === 'OpenDyslexic' && f.status === 'loaded').length)).toBe(2);
  await cel.page.getByText('Claro', { exact: true }).click();
  await expect.poll(() => cel.de('barras').at(-1)?.oscuro).toBe(false);
  expect(cel.bajadas).toEqual([]);
  expect(errores).toEqual([]);
});

test('el recordatorio, el archivo, la voz y los enlaces usan el iPhone', async ({ browser }) => {
  const cel = await Iphone.nuevo(browser);
  await cel.abrir('/ajustes');
  const { page } = cel;
  await page.getByLabel('Recordarme practicar').click();
  await page.getByLabel('Hora').fill('06:30');
  await expect.poll(() => cel.de('aviso').at(-1)).toMatchObject({ hora: 6, minuto: 30, titulo: 'Una vuelta corta' });
  await page.getByLabel('Recordarme practicar').click();
  await expect.poll(() => cel.de('aviso').at(-1)?.hora).toBe(undefined);
  cel.permiso = false;
  await page.getByLabel('Recordarme practicar').click();
  await expect(page.getByText('en la sección de Expo Go')).toBeVisible();
  await expect(page.getByLabel('Hora')).toHaveCount(0);

  await page.getByRole('button', { name: 'Guardar en un archivo' }).click();
  await expect.poll(() => cel.de('compartir').length).toBe(1);
  expect(JSON.parse(cel.de('compartir')[0]!.texto as string)).toMatchObject({ app: 'EduLoop', puntos: 0 });

  await cel.abrir('/leer/proceso-b');
  await page.getByRole('button', { name: /Escuchar/ }).click();
  await expect.poll(() => cel.de('hablar').length).toBeGreaterThan(0);
  cel.hayVoz = false;
  await cel.abrir('/leer/proceso-b');
  await page.getByRole('button', { name: /Escuchar/ }).click();
  await expect(page.getByText('Este equipo no tiene una voz en español')).toBeVisible();

  await cel.abrir('/acerca');
  await page.getByRole('link', { name: 'GitHub', exact: true }).click();
  await expect.poll(() => cel.de('abrir').at(-1)?.url).toBe('https://github.com/bahamong/eduloop-app');
  expect(page.url()).toBe(`${ORIGEN}#/acerca`);
});

test('lo avanzado en el iPhone sin conexión aparece al entrar en el computador, y al revés', async ({ browser }) => {
  test.setTimeout(60_000);
  const correo = correoNuevo();
  const cel = await Iphone.nuevo(browser);
  await cel.abrir('/cuenta');
  await cel.page.getByText('Crear cuenta', { exact: true }).first().click();
  await cel.page.getByLabel('Correo').fill(correo);
  await cel.page.getByLabel(/^Contraseña/).fill(CLAVE);
  await cel.page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await alDia(cel.page);

  await cortar(cel.page.context(), true);
  await cel.page.evaluate(() => void (location.hash = '/practicar/proceso-b'));
  await terminarPractica(cel.page);
  const { puntos } = cel.estado;
  // Se cierra sin red, y al abrir otro día con red sube solo.
  await cortar(cel.page.context(), false);
  await cel.abrir('/cuenta');
  await alDia(cel.page);

  const pc = await equipo(browser, { viewport: { width: 1280, height: 800 } });
  await entrarWeb(pc, correo);
  await alDia(pc);
  expect(await guardado(pc)).toMatchObject({ puntos, lecciones: { 'proceso-b': {} } });
  await pc.goto('./#/practicar/requisitos-b');
  await terminarPractica(pc);
  await sincronizar(pc);
  const total = (await guardado(pc)).puntos;
  expect(total).toBeGreaterThan(puntos);
  // Así avisa App.tsx cuando la persona vuelve a la app.
  await cel.page.evaluate(() => void document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => cel.estado.puntos, { timeout: 10_000 }).toBe(total);
  expect(cel.bajadas).toEqual([]);
});
