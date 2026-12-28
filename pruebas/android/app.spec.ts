import { expect, test, _android, type AndroidDevice, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { contestar, guardado } from '../navegador/ayudas.ts';

const APP = 'io.github.bahamong.eduloop';
const FOTOS = `${import.meta.dirname}/../../test-results/pantallas`;
let equipo: AndroidDevice;

const orden = async (o: string) => (await equipo.shell(o)).toString();
async function abrir(): Promise<Page> {
  await orden(`am start -W -n ${APP}/.MainActivity`);
  const pagina = await (await equipo.webView({ pkg: APP }, { timeout: 60_000 })).page();
  await expect(pagina.locator('main h1, main #enunciado').first()).toBeVisible();
  return pagina;
}
const cerrar = () => orden(`am force-stop ${APP}`);
const atras = () => orden('input keyevent KEYCODE_BACK');
const foto = (nombre: string) => equipo.screenshot({ path: `${FOTOS}/android-${nombre}.png` });

test.beforeAll(async () => {
  mkdirSync(FOTOS, { recursive: true });
  [equipo] = (await _android.devices()) as [AndroidDevice];
  await equipo.installApk(process.env.APK!);
});
test.afterAll(() => equipo?.close());
test.afterEach(async ({}, info) => {
  if (info.status === info.expectedStatus) return;
  await foto(`fallo-${info.line}`);
  console.log(await orden("dumpsys window | grep -E 'mCurrentFocus|mFocusedApp|mFocusedWindow'"));
  console.log((await orden('logcat -d -t 1500')).split('\n').filter((l) => /capacitor|chromium|InputDispatcher|ANR|WindowManager.*(focus|Focus)/i.test(l)).slice(-60).join('\n'));
});

test('abre sin red y deja practicar', async () => {
  await orden('svc wifi disable');
  await orden('svc data disable');
  const p = await abrir();
  await expect(p.getByRole('heading', { level: 1 })).toContainText('ciclo de vida del software');
  await foto('inicio');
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
  await p.evaluate(() => {
    localStorage.clear();
    Object.defineProperty(Storage.prototype, 'setItem', { value: () => {} });
  });
  await cerrar();
  p = await abrir();
  await expect(p.locator('.c-puntos')).toContainText('30');
  await foto('retomar');
  await cerrar();
});

test('el recordatorio diario queda programado en el teléfono y se puede quitar', async () => {
  await orden(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`);
  const p = await abrir();
  await p.goto('https://localhost/#/ajustes');
  const programados = async () => (await orden('dumpsys alarm')).split('\n').filter((l) => /(RTC|ELAPSED).*#/.test(l) && l.includes(APP)).length;
  const antes = await programados();
  await p.getByLabel('Recordarme practicar').click();
  await expect(p.getByLabel('Hora')).toHaveValue('19:00');
  await expect(p.getByRole('alert')).toHaveText('');
  await expect.poll(programados).toBeGreaterThan(antes);
  await foto('ajustes');
  await p.getByLabel('Recordarme practicar').click();
  await expect(p.getByLabel('Hora')).toHaveCount(0);
  await expect.poll(programados).toBe(antes);
  await cerrar();
});

test('en tema oscuro nada queda debajo de las barras del teléfono', async () => {
  const p = await abrir();
  await p.goto('https://localhost/#/ajustes');
  await p.getByText('Oscuro', { exact: true }).click();
  await expect(p.locator('html')).toHaveAttribute('data-tema', 'oscuro');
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
  const enPantalla = async () => (await orden('dumpsys window | grep mCurrentFocus')).includes(APP);
  await expect.poll(enPantalla).toBe(true);
  await p.goto('https://localhost/#/');
  await p.getByRole('navigation').getByRole('link', { name: 'Glosario' }).click();
  await expect(p.getByRole('heading', { level: 1 })).toHaveText('Glosario');
  await atras();
  await expect(p.locator('.pista-dibujo').first()).toBeVisible();
  await atras();
  await expect.poll(enPantalla).toBe(false);
});
