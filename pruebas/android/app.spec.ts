import { expect, test, _android, type AndroidDevice, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { contestar, guardado, terminarPractica } from '../navegador/ayudas.ts';

const APP = 'io.github.bahamong.eduloop';
const FOTOS = `${import.meta.dirname}/../../test-results/pantallas`;
let equipo: AndroidDevice;

const orden = async (o: string) => (await equipo.shell(o)).toString();
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Qué se cerró y cuándo, para contarlo si una prueba falla. */
const cortes: string[] = [];
const anotar = (que: string) => () => void cortes.push(`${new Date().toISOString()} ${que}`);
async function abrir(): Promise<Page> {
  await orden(`am start -W -n ${APP}/.MainActivity`);
  const vista = await equipo.webView({ pkg: APP }, { timeout: 60_000 });
  vista.on('close', anotar('se fue el WebView'));
  const pagina = await vista.page();
  pagina.on('close', anotar('se cerró la página'));
  pagina.on('crash', anotar('se cayó la página'));
  pagina.context().on('close', anotar('se cortó la conexión con el WebView'));
  await expect(pagina.locator('main h1, main #enunciado').first()).toBeVisible();
  return pagina;
}
const cerrar = () => orden(`am force-stop ${APP}`);
const atras = () => orden('input keyevent KEYCODE_BACK');
const foto = (nombre: string) => equipo.screenshot({ path: `${FOTOS}/android-${nombre}.png` });
const enPantalla = async () => (await orden('dumpsys window | grep mCurrentFocus')).includes(APP);
/** Recién encendido, el emulador ocupa todo el procesador con sus apps de fábrica. Se espera a que quede libre al menos un 40 %. */
async function esperarCalma(): Promise<void> {
  const nucleos = Number(await orden('nproc')) || 1;
  const medir = async () => (await orden('cat /proc/uptime')).trim().split(' ').map(Number) as [number, number];
  const fin = Date.now() + 90_000;
  let libre = 0;
  let antes = await medir();
  while (libre < 0.4 && Date.now() < fin) {
    await pausa(4000);
    const ahora = await medir();
    libre = (ahora[1] - antes[1]) / ((ahora[0] - antes[0]) * nucleos);
    antes = ahora;
  }
  console.log(`Emulador: ${Math.round(libre * 100)} % libre a los ${Math.round(antes[0])} s de encendido`);
}
/** Mayor contraste entre el fondo de la franja de arriba y lo que se dibuja en ella: la hora, la red, la batería. */
async function contrasteDeLaHora(p: Page): Promise<number> {
  const png = (await equipo.screenshot()).toString('base64');
  return p.evaluate(async (png) => {
    const im = new Image();
    im.src = `data:image/png;base64,${png}`;
    await im.decode();
    const ancho = im.width;
    const alto = Math.round(20 * devicePixelRatio);
    const c = Object.assign(document.createElement('canvas'), { width: ancho, height: alto }).getContext('2d')!;
    c.drawImage(im, 0, -Math.round(12 * devicePixelRatio));
    const d = c.getImageData(0, 0, ancho, alto).data;
    const luz = (i: number) => [0.2126, 0.7152, 0.0722].reduce((s, k, j) => s + k * ((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))(d[i + j]! / 255), 0);
    const fondo = luz((Math.floor(ancho / 4) + 2 * ancho) * 4);
    let mayor = 1;
    for (let i = 0; i < d.length; i += 4) mayor = Math.max(mayor, (Math.max(luz(i), fondo) + 0.05) / (Math.min(luz(i), fondo) + 0.05));
    return mayor;
  }, png);
}

test.beforeAll(async () => {
  test.setTimeout(240_000);
  mkdirSync(FOTOS, { recursive: true });
  [equipo] = (await _android.devices()) as [AndroidDevice];
  // Las apps de fábrica del emulador se traban al arrancar y su aviso queda encima de EduLoop.
  await orden('settings put global hide_error_dialogs 1');
  await orden('am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS');
  await equipo.installApk(process.env.APK!);
  await esperarCalma();
});
test.afterAll(() => equipo?.close());
test.afterEach(async ({}, info) => {
  if (info.status === info.expectedStatus) return;
  // Si lo que se cortó fue la conexión con el teléfono, se espera a que vuelva para poder contar qué pasó. La prueba ya falló.
  const fin = Date.now() + 20_000;
  while (!(await orden('echo hola').catch(() => '')).includes('hola') && Date.now() < fin) await pausa(500);
  console.log('Encendido hace:', await orden('cat /proc/uptime'), 'App:', await orden(`pidof ${APP}`));
  console.log('Cortes:', cortes.slice(-8).join(' | ') || 'ninguno');
  console.log(await orden('dumpsys webviewupdate | grep -i current'));
  console.log(await orden("dumpsys window | grep -E 'mCurrentFocus|mFocusedApp|mFocusedWindow'"));
  console.log((await orden('logcat -b all -d -t 6000')).split('\n').filter((l) => /capacitor|chromium|InputDispatcher|ANR|adbd|lowmemorykiller|am_(proc_died|kill|crash)|SurfaceFlinger: .*(died|start)|FATAL|WindowManager.*(focus|Focus)/i.test(l)).slice(-90).join('\n'));
  await foto(`fallo-${info.line}`);
});

test('abre sin red y deja practicar', async () => {
  await orden('svc wifi disable');
  await orden('svc data disable');
  const p = await abrir();
  await expect(p.getByRole('heading', { level: 1 })).toContainText('ciclo de vida del software');
  await foto('inicio');
  await expect.poll(enPantalla).toBe(true);
  await p.getByRole('link', { name: 'Empezar la lección 1' }).click();
  await expect(p.getByRole('heading', { level: 1 })).toHaveText('Qué es el ciclo de vida');
  await atras();
  await expect(p.locator('.velodromo')).toBeVisible();
  await p.goto('https://localhost/#/practicar/proceso-b');
  for (let i = 0; i < 3; i++) {
    await contestar(p);
    if (i === 1) await foto('ejercicio');
    await p.getByRole('button', { name: 'Comprobar', exact: true }).click();
    await expect(p.locator('.correccion h2')).toContainText('Correcto');
    await p.getByRole('button', { name: 'Continuar' }).click();
    await expect(p.locator('.correccion')).toHaveCount(0);
  }
  await cerrar();
});

test('al cerrarla y volver a abrir sigue el avance, aunque el sistema haya vaciado el navegador interno', async () => {
  let p = await abrir();
  expect((await guardado(p)).puntos).toBe(30);
  await expect(p.getByRole('link', { name: 'Retomar' })).toBeVisible();
  await cerrar();
  // El emulador deja actuar como administrador: se borran los datos del navegador interno, no los de la app.
  const interno = `/data/data/${APP}/app_webview`;
  expect(await orden(`su 0 ls ${interno}`)).toContain('Default');
  await orden(`su 0 rm -rf ${interno}`);
  expect(await orden(`su 0 ls ${interno} 2>&1`)).toContain('No such file');
  p = await abrir();
  await expect(p.locator('.c-puntos')).toContainText('30');
  await foto('retomar');
  await cerrar();
});

test('el recordatorio diario queda programado en el teléfono y se puede quitar', async () => {
  await orden(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`);
  let p = await abrir();
  await p.goto('https://localhost/#/ajustes');
  const programados = async () => (await orden('dumpsys alarm')).split('\n').filter((l) => /(RTC|ELAPSED).*#/.test(l) && l.includes(APP)).length;
  // La copia llega al disco del teléfono enseguida. El navegador interno tarda más, así que al matar la app manda la copia.
  const enDisco = async () => (await orden(`su 0 cat /data/data/${APP}/shared_prefs/CapacitorStorage.xml`)).replaceAll('&quot;', '"');
  const antes = await programados();
  await p.getByLabel('Recordarme practicar').click();
  await expect(p.getByLabel('Hora')).toHaveValue('19:00');
  await expect(p.getByRole('alert')).toHaveCount(0);
  await expect.poll(programados).toBeGreaterThan(antes);
  await expect.poll(enDisco, { timeout: 2000, intervals: [50] }).toContain('"aviso":"19:00"');
  expect(await enPantalla()).toBe(true);
  await foto('ajustes');
  await p.getByLabel('Recordarme practicar').click();
  await expect(p.getByLabel('Hora')).toHaveCount(0);
  await expect.poll(programados).toBe(antes);
  await expect.poll(enDisco, { timeout: 2000, intervals: [50] }).toContain('"aviso":""');
  await cerrar();
  p = await abrir();
  await p.goto('https://localhost/#/ajustes');
  await expect(p.getByLabel('Recordarme practicar')).not.toBeChecked();
  await cerrar();
});

test('en tema oscuro nada queda debajo de las barras del teléfono', async () => {
  const p = await abrir();
  await p.goto('https://localhost/#/ajustes');
  await p.getByText('Oscuro', { exact: true }).click();
  await expect(p.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  await expect.poll(() => contrasteDeLaHora(p)).toBeGreaterThan(4.5);
  await foto('oscuro');
  const { arriba, abajo, alto } = await p.evaluate(() => {
    const px = (v: string) => {
      const d = document.createElement('div');
      d.style.cssText = `position:fixed;height:env(${v})`;
      document.body.append(d);
      const h = d.offsetHeight;
      d.remove();
      return h;
    };
    const marca = document.querySelector('.marca')!.getBoundingClientRect();
    const menu = document.querySelector('.menu a span')!.getBoundingClientRect();
    return { arriba: marca.top - px('safe-area-inset-top'), abajo: innerHeight - px('safe-area-inset-bottom') - menu.bottom, alto: innerHeight };
  });
  expect(arriba).toBeGreaterThanOrEqual(0);
  expect(abajo).toBeGreaterThanOrEqual(0);
  expect(alto).toBeGreaterThan(400);
});

test('el botón Atrás vuelve a la pantalla anterior y, en la pista, sale de la app', async () => {
  const p = await abrir();
  await expect.poll(enPantalla).toBe(true);
  await p.goto('https://localhost/#/');
  await p.getByRole('navigation').getByRole('link', { name: 'Glosario' }).click();
  await expect(p.getByRole('heading', { level: 1 })).toHaveText('Glosario');
  await atras();
  await expect(p.locator('.velodromo')).toBeVisible();
  await atras();
  await expect.poll(enPantalla).toBe(false);
});

test('con una cuenta de verdad, lo hecho en el teléfono sin conexión llega a la nube', async () => {
  test.skip(!process.env.NUBE, 'Falta la variable NUBE');
  const dato = (n: string) => new RegExp(`${n}:\\s*["']([^"']+)`).exec(process.env.NUBE!)![1]!;
  const google = async (servicio: string, cuerpo: object) => (await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${servicio}?key=${dato('apiKey')}`, { method: 'POST', body: JSON.stringify({ ...cuerpo, returnSecureToken: true }), headers: { 'Content-Type': 'application/json' } })).json()) as { localId: string; idToken: string };
  const correo = `prueba-${randomUUID()}@example.com`;
  const clave = randomUUID();
  await orden(`pm clear ${APP}`);
  await orden('svc wifi disable');
  await orden('svc data disable');
  const p = await abrir();
  await p.goto('https://localhost/#/practicar/proceso-b');
  await terminarPractica(p);
  const { puntos } = await guardado(p);
  expect(puntos).toBeGreaterThan(0);
  await orden('svc wifi enable');
  await orden('svc data enable');
  await expect.poll(() => p.evaluate(() => navigator.onLine), { timeout: 60_000 }).toBe(true);
  await p.goto('https://localhost/#/cuenta');
  await p.getByText('Crear cuenta', { exact: true }).first().click();
  await p.getByLabel('Correo').fill(correo);
  await p.getByLabel(/^Contraseña/).fill(clave);
  await p.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  try {
    await expect(p.getByText('Todo está sincronizado.')).toBeVisible({ timeout: 30_000 });
    await foto('cuenta');
    // Como lo leería otro equipo que entra con la misma cuenta.
    const { localId, idToken } = await google('signInWithPassword', { email: correo, password: clave });
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${dato('projectId')}/databases/(default)/documents/progresos/${localId}`, { headers: { Authorization: `Bearer ${idToken}` } });
    const enLaNube = JSON.parse(((await r.json()) as { fields: { datos: { stringValue: string } } }).fields.datos.stringValue) as { puntos: number; lecciones: object };
    expect(enLaNube.puntos).toBe(puntos);
    expect(enLaNube.lecciones).toHaveProperty('proceso-b');
  } finally {
    await p.getByRole('button', { name: 'Borrar la cuenta' }).click();
    const d = p.getByRole('dialog', { name: '¿Borrar tu cuenta?' });
    await d.getByLabel(/^Contraseña/).fill(clave);
    await d.getByRole('button', { name: 'Borrar la cuenta' }).click();
    await expect(p.getByText('Se borró la cuenta con todo lo que guardaba.')).toBeVisible({ timeout: 30_000 });
  }
  await cerrar();
});
