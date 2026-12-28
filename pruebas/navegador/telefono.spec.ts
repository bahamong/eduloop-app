import { expect, test, type Page } from '@playwright/test';
import { abrirCon, contestar, guardado, lecciones } from './ayudas.ts';
import { estadoNuevo } from '../../src/nucleo/estado.ts';

/** Teléfono simulado: responde como la parte nativa y anota lo que la app le pide. En `pruebas/android` se usa uno completo. */
interface Telefono {
  avisos: { id: number; isExactNotification?: boolean; schedule: { on: { hour: number; minute: number } } }[];
  permiso: string;
  barras: string;
  salio: boolean;
  copia: Record<string, string>;
  /** Milisegundos que tarda en entregar la copia. */
  demora: number;
  atras: (e: { canGoBack: boolean }) => void;
}
declare global {
  interface Window {
    telefono: Telefono;
  }
}
async function conTelefono(page: Page, inicial: Partial<Telefono> = {}): Promise<void> {
  await page.addInitScript((inicial) => {
    const t: Telefono = { avisos: [], permiso: 'granted', barras: '', salio: false, demora: 0, copia: JSON.parse(sessionStorage.getItem('copia') ?? '{}'), atras: () => {}, ...inicial };
    window.telefono = t;
    type Orden = (o: any, llamar: (e: any) => void) => unknown;
    const partes: Record<string, Record<string, Orden>> = {
      App: { addListener: (_, f) => ((t.atras = f), '1'), exitApp: () => (t.salio = true) },
      SystemBars: { setStyle: (o) => (t.barras = o.style) },
      Preferences: {
        get: async (o) => {
          await new Promise((r) => setTimeout(r, t.demora));
          return { value: t.copia[o.key] ?? null };
        },
        set: (o) => {
          t.copia[o.key] = o.value;
          sessionStorage.setItem('copia', JSON.stringify(t.copia));
        },
      },
      LocalNotifications: {
        cancel: (o) => (t.avisos = t.avisos.filter((a) => !o.notifications.some((n: { id: number }) => n.id === a.id))),
        requestPermissions: () => ({ display: t.permiso }),
        schedule: (o) => t.avisos.push(...o.notifications),
      },
    };
    // Así anuncia Capacitor las partes nativas y así las llama la página.
    const llamar = async (parte: string, orden: string, o: unknown, f?: (e: any) => void) => partes[parte]![orden]!(o, f!);
    Object.assign(window, {
      androidBridge: {},
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => 'android',
        PluginHeaders: Object.entries(partes).map(([name, m]) => ({ name, methods: Object.keys(m).map((n) => ({ name: n, rtype: n === 'addListener' ? 'callback' : 'promise' })) })),
        nativePromise: llamar,
        nativeCallback: llamar,
      },
    });
  }, inicial);
}
const atras = (page: Page) => page.evaluate(() => window.telefono.atras({ canGoBack: history.length > 1 }));

test('el recordatorio se programa a la hora elegida y se quita', async ({ page }) => {
  await conTelefono(page);
  await abrirCon(page, {}, '#/ajustes');
  await page.getByLabel('Recordarme practicar').click();
  await expect(page.getByLabel('Hora')).toHaveValue('19:00');
  await page.getByLabel('Hora').fill('06:30');
  await expect.poll(() => page.evaluate(() => window.telefono.avisos.map((a) => a.schedule.on))).toEqual([{ hour: 6, minute: 30 }]);
  // Con alarma exacta, Android sacaría a la persona de la app a pedirle otro permiso.
  expect(await page.evaluate(() => window.telefono.avisos[0]!.isExactNotification)).toBe(false);
  await page.getByLabel('Recordarme practicar').click();
  await expect(page.getByLabel('Hora')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.telefono.avisos)).toEqual([]);
});

test('sin permiso para notificar, dice dónde darlo y no queda encendido', async ({ page }) => {
  await conTelefono(page, { permiso: 'denied' });
  await abrirCon(page, {}, '#/ajustes');
  await page.getByLabel('Recordarme practicar').click();
  await expect(page.getByText('EduLoop no tiene permiso para enviar notificaciones')).toBeVisible();
  await expect(page.getByLabel('Hora')).toHaveCount(0);
  await expect(page.getByLabel('Recordarme practicar')).not.toBeChecked();
});

test('el botón Atrás vuelve, sale de la práctica y, en la pista, cierra la app', async ({ page }) => {
  await conTelefono(page);
  await abrirCon(page, {}, '');
  await page.getByRole('link', { name: 'Empezar la lección 1' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Qué es el ciclo de vida');
  await page.getByRole('link', { name: 'Practicar' }).click();
  await contestar(page);
  // Primero pregunta; otra vez Atrás es quedarse.
  await atras(page);
  await expect(page.getByRole('dialog')).toBeVisible();
  await atras(page);
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('#enunciado')).toBeVisible();
  await page.goto('./#/');
  const pista = page.locator('.velodromo');
  await expect(pista).toBeVisible();
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Glosario' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Glosario');
  await atras(page);
  await expect(pista).toBeVisible();
  expect(await page.evaluate(() => window.telefono.salio)).toBe(false);
  await atras(page);
  expect(await page.evaluate(() => window.telefono.salio)).toBe(true);
});

test('la hora del teléfono cambia de color con el tema', async ({ page }) => {
  await conTelefono(page);
  await abrirCon(page, {}, '#/ajustes');
  await page.getByText('Oscuro', { exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.telefono.barras)).toBe('DARK');
  await page.getByText('Claro', { exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.telefono.barras)).toBe('LIGHT');
});

test('si el sistema vacía el navegador interno, el avance vuelve de la copia', async ({ page }) => {
  await conTelefono(page);
  await abrirCon(page, {}, '#/practicar/proceso-b');
  await contestar(page);
  await page.getByRole('button', { name: 'Comprobar', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.telefono.copia.eduloop ?? '')).toContain('"puntos":10');
  await page.addInitScript(() => localStorage.clear());
  await page.goto('./');
  await expect(page.locator('.c-puntos')).toContainText('10');
  expect((await guardado(page)).puntos).toBe(10);
});

test('lo que se hace antes de que llegue la copia se suma, no la pisa', async ({ page }) => {
  const copia = { ...estadoNuevo(), puntos: 340, lecciones: lecciones('modelos-b'), ajustes: { ...estadoNuevo().ajustes, tema: 'oscuro' as const } };
  await conTelefono(page, { demora: 1500, copia: { eduloop: JSON.stringify(copia) } });
  await page.goto('./#/leer/proceso-b');
  await expect.poll(async () => Object.keys((await guardado(page))?.lecciones ?? {})).toEqual(['proceso-b']);
  await expect(page.locator('.c-puntos')).toContainText('340');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  expect(Object.keys((await guardado(page)).lecciones).sort()).toEqual(['modelos-b', 'proceso-b']);
  await expect.poll(() => page.evaluate(() => JSON.parse(window.telefono.copia.eduloop!).lecciones)).toHaveProperty('proceso-b');
});

test('si se empezó de cero, la copia vieja no revive', async ({ page }) => {
  await conTelefono(page, { copia: { eduloop: JSON.stringify({ ...estadoNuevo(), puntos: 340, lecciones: lecciones('modelos-b') }) } });
  await abrirCon(page, {});
  await expect.poll(() => page.evaluate(() => JSON.parse(window.telefono.copia.eduloop!).puntos)).toBe(0);
  await expect(page.locator('.c-puntos')).toContainText('0');
});

test('si el sistema cerró la app de golpe, vale lo último que se hizo', async ({ page }) => {
  const nuevo = estadoNuevo();
  const viejo = { ...nuevo, serie: 5, puntos: 10, lecciones: lecciones('modelos-b'), ajustes: { ...nuevo.ajustes, aviso: '19:00' } };
  await conTelefono(page, { copia: { eduloop: JSON.stringify({ ...viejo, serie: 7, puntos: 30, ajustes: nuevo.ajustes }) } });
  await abrirCon(page, viejo, '#/ajustes');
  await expect(page.locator('.c-puntos')).toContainText('30');
  await expect(page.getByLabel('Recordarme practicar')).not.toBeChecked();
  expect(await guardado(page)).toMatchObject({ puntos: 30, serie: 8 });
});

test('una copia atrasada no devuelve el avance a un punto anterior', async ({ page }) => {
  const e = { ...estadoNuevo(), lecciones: lecciones('modelos-b') };
  await conTelefono(page, { copia: { eduloop: JSON.stringify({ ...e, serie: 3, puntos: 10 }) } });
  await abrirCon(page, { ...e, serie: 9, puntos: 50 } as typeof e);
  await expect.poll(() => page.evaluate(() => JSON.parse(window.telefono.copia.eduloop!))).toMatchObject({ puntos: 50, serie: 9 });
  await expect(page.locator('.c-puntos')).toContainText('50');
});
