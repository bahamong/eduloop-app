import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { abrirCon, contestar, guardado, lecciones, terminarPractica, vigilar } from './ayudas.ts';

test('abre y funciona sin conexión después de la primera visita', async ({ page, context }) => {
  await page.goto('./');
  // Espera a que quede guardada la aplicación completa, no solo la portada.
  await page.evaluate(async () => {
    const r = await navigator.serviceWorker.ready;
    if (r.active!.state !== 'activated') await new Promise((ok) => r.active!.addEventListener('statechange', ok, { once: true }));
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ciclo de vida');
  // Una lección que nunca se abrió con conexión.
  await page.goto('./#/leer/gestion-b');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Alcance, tiempo y personas');
  await page.getByRole('link', { name: 'Practicar', exact: true }).click();
  await contestar(page);
  await page.getByRole('button', { name: 'Comprobar', exact: true }).click();
  await expect(page.locator('.correccion h2')).toContainText('Correcto');
  await page.goto('./#/ajustes');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ajustes');
});

test('si una lección no se puede bajar, lo dice y deja reintentar', async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  let cortada = true;
  await page.route(/recursos\/pruebas-.*\.js/, (r) => (cortada ? r.abort() : r.continue()));
  await page.goto('./#/leer/pruebas-b');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No se pudo abrir la lección');
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Todavía no hay conexión.')).toBeVisible();
  await context.setOffline(false);
  cortada = false;
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Probar con intención');
  await context.close();
});

test('cerrar a mitad de una práctica no pierde el puesto ni cobra dos veces', async ({ page }) => {
  await abrirCon(page, {}, '#/practicar/proceso-b');
  await contestar(page, false);
  await page.getByRole('button', { name: 'Comprobar', exact: true }).click();
  await expect(page.locator('.correccion')).toBeVisible();
  // Se cierra con la corrección a la vista.
  await page.reload();
  await expect(page.locator('.ronda-avance')).toContainText('0 de 8');
  await expect(page.locator('.ordenar')).toBeVisible();
  expect((await guardado(page)).vidas.n).toBe(4);
  await page.goto('./#/');
  await expect(page.locator('.centro')).toContainText('Lo dejaste a medias. Te quedan 8 preguntas.');
  await page.getByRole('link', { name: 'Retomar' }).click();
  await terminarPractica(page);
  await expect(page.locator('.resultado')).toContainText('Acertaste 7 de 8');
});

test('cerrar a mitad de un examen conserva las respuestas', async ({ page }) => {
  await abrirCon(page, { lecciones: lecciones('pruebas-b', 'pruebas-a') }, '#/examen/pruebas');
  await page.getByRole('button', { name: 'Empezar el examen' }).click();
  await contestar(page);
  await page.locator('.ronda-pie').getByRole('button', { name: 'Siguiente' }).click();
  await page.reload();
  await expect(page.locator('.preguntas .lista')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^Pregunta 2,/ })).toHaveAttribute('aria-current', 'step');
});

test('empezar otra cosa con una práctica a medias pide confirmar', async ({ page }) => {
  await abrirCon(page, {}, '#/practicar/proceso-b');
  await expect(page.locator('#enunciado')).toBeVisible();
  await page.goto('./#/practicar/agilidad-b');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tienes algo a medias');
  await page.getByRole('button', { name: 'Dejarlo y empezar esta' }).click();
  await expect(page.locator('#enunciado')).toContainText('Guía de Scrum');
});

test('sin vidas se puede seguir: explica cuánto falta y ofrece repasar', async ({ page }) => {
  await abrirCon(page, { vidas: { n: 1, desde: Date.now() } }, '#/practicar/proceso-b');
  await contestar(page, false);
  await page.getByRole('button', { name: 'Comprobar', exact: true }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Te quedaste sin vidas');
  await expect(page.locator('.reloj')).toHaveText(/^(20:00|19:\d\d)$/);
  await page.getByRole('link', { name: 'Repasar y ganar una vida' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Repaso');
});

test('recargar no regala vidas', async ({ page }) => {
  await abrirCon(page, { vidas: { n: 2, desde: Date.now() - 21 * 60_000 } });
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('.cabeza .vidas strong')).toHaveText('3');
    await page.reload();
  }
});

test('datos dañados: recupera la última copia buena y guarda lo dañado', async ({ page }) => {
  await abrirCon(page, { puntos: 120, lecciones: lecciones('proceso-b') });
  await expect(page.locator('.c-puntos')).toContainText('120');
  await page.evaluate(() => localStorage.setItem('eduloop', '{"v":1,"puntos":12'));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Recuperamos la última copia buena');
  await expect(page.locator('.c-puntos')).toContainText('120');
  expect(await page.evaluate(() => localStorage.getItem('eduloop-danado'))).toBe('{"v":1,"puntos":12');
  await page.getByRole('button', { name: 'Entendido' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('sin permiso para guardar, funciona y lo advierte', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('denegado', 'SecurityError'); } });
  });
  const errores = vigilar(page);
  await page.goto('./#/practicar/proceso-b');
  await expect(page.getByRole('alert')).toContainText('no deja guardar tu avance');
  await contestar(page);
  await page.getByRole('button', { name: 'Comprobar', exact: true }).click();
  await expect(page.locator('.correccion h2')).toContainText('Correcto');
  expect(errores).toEqual([]);
});

test('dos pestañas abiertas ven el mismo avance', async ({ page, context }) => {
  await page.goto('./#/progreso');
  const otra = await context.newPage();
  await otra.goto('./#/practicar/proceso-b');
  await contestar(otra);
  await otra.getByRole('button', { name: 'Comprobar', exact: true }).click();
  await expect(page.locator('.c-puntos')).toContainText('10');
});

test('pasar el progreso a otro equipo con un archivo', async ({ page, browser }) => {
  await abrirCon(page, { puntos: 300, lecciones: lecciones('proceso-b', 'proceso-a') }, '#/ajustes');
  const [bajada] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Guardar en un archivo' }).click()]);
  expect(bajada.suggestedFilename()).toMatch(/^progreso-\d{4}-\d\d-\d\d\.eduloop\.json$/);
  const archivo = await readFile(await bajada.path());

  const otro = await browser.newContext();
  const p2 = await otro.newPage();
  await abrirCon(p2, { puntos: 50, lecciones: lecciones('diseno-b') }, '#/ajustes');
  const elegir = p2.locator('input[accept*=json]');
  await elegir.setInputFiles({ name: 'foto.json', mimeType: 'application/json', buffer: Buffer.from('{"hola":1}') });
  await expect(p2.getByRole('alert')).toContainText('no es un progreso de EduLoop');
  await elegir.setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: archivo });
  await expect(p2.getByRole('dialog')).toContainText('2 pasos del curso y 300 puntos');
  await p2.getByRole('button', { name: 'Sumarlo' }).click();
  await expect(p2.locator('.c-puntos')).toContainText('300');
  expect(Object.keys((await guardado(p2)).lecciones).sort()).toEqual(['diseno-b', 'proceso-a', 'proceso-b']);
  await otro.close();
});

test('empezar de cero pide confirmar y conserva los ajustes', async ({ page }) => {
  await abrirCon(page, { puntos: 90, lecciones: lecciones('proceso-b') }, '#/ajustes');
  await page.getByText('Oscuro', { exact: true }).click();
  await page.getByRole('button', { name: 'Empezar de cero' }).click();
  await page.getByRole('button', { name: 'Conservarlo' }).click();
  await expect(page.locator('.c-puntos')).toContainText('90');
  await page.getByRole('button', { name: 'Empezar de cero' }).click();
  await page.getByRole('button', { name: 'Borrar todo' }).click();
  await expect(page.locator('.c-puntos')).toContainText('0');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
});

test('escuchar una lección sin voz en español explica qué hacer', async ({ page }) => {
  await page.addInitScript(() => {
    speechSynthesis.getVoices = () => [];
  });
  await page.goto('./#/leer/proceso-b');
  await page.getByRole('button', { name: 'Escuchar' }).click();
  await expect(page.getByText('Este equipo no tiene una voz en español')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escuchar' })).toBeVisible();
});

test('la lectura en voz alta recorre los bloques, avisa si la voz es de Internet y se detiene', async ({ page }) => {
  await page.addInitScript(() => {
    const dicho: string[] = ((window as unknown as { dicho: string[] }).dicho = []);
    speechSynthesis.getVoices = () => [{ lang: 'es-US', localService: false, name: 'x' } as SpeechSynthesisVoice];
    class Falsa {
      text: string;
      onend?: () => void;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.assign(window, { SpeechSynthesisUtterance: Falsa });
    speechSynthesis.speak = (u) => {
      dicho.push(u.text);
      if (dicho.length < 3) setTimeout(() => (u as unknown as Falsa).onend!(), 20);
    };
  });
  await page.goto('./#/leer/proceso-b');
  await page.getByRole('button', { name: 'Escuchar' }).click();
  await expect(page.locator('.leyendo')).toContainText('Construir sin proceso');
  await expect(page.locator('.escuchar')).toContainText('se genera en Internet');
  await page.getByRole('button', { name: 'Detener' }).click();
  await expect(page.locator('.leyendo')).toHaveCount(0);
});

test('la foto se reduce en el propio equipo antes de guardarla', async ({ page }) => {
  await page.goto('./#/ajustes');
  const grande = Buffer.from(
    await page.evaluate(async () => {
      const c = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 });
      c.getContext('2d')!.fillRect(0, 0, 800, 900);
      return c.toDataURL('image/png').split(',')[1]!;
    }),
    'base64',
  );
  const entrada = page.locator('input[accept="image/*"]');
  await entrada.setInputFiles({ name: 'yo.png', mimeType: 'image/png', buffer: grande });
  await expect(page.getByAltText('Tu foto')).toBeVisible();
  expect((await guardado(page)).perfil.foto.length).toBeLessThan(20_000);
  await entrada.setInputFiles({ name: 'mal.png', mimeType: 'image/png', buffer: Buffer.from('no soy una foto') });
  await expect(page.getByRole('alert')).toContainText('Prueba con una foto JPG o PNG');
});

test('cuando el equipo cambia a modo oscuro se respeta lo que la persona eligió', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await abrirCon(page, {}, '#/ajustes');
  await page.getByText('Claro', { exact: true }).click();
  await page.getByLabel('Alto contraste').click();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-contraste');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => matchMedia('(prefers-color-scheme: dark)').matches);
  await expect(html).toHaveAttribute('data-tema', 'claro');
  await expect(html).toHaveAttribute('data-contraste');
  await page.getByText('Como el equipo', { exact: true }).click();
  await expect(html).toHaveAttribute('data-tema', 'oscuro');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(html).toHaveAttribute('data-tema', 'claro');
});
