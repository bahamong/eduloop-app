import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import type { Estado } from '../../src/nucleo/estado.ts';

const CUENTAS = 'http://127.0.0.1:9099';
const DATOS = 'http://127.0.0.1:8085';
const DOCS = `${DATOS}/v1/projects/demo-eduloop/databases/(default)/documents`;
const DUENO = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

const sinRed = new WeakSet<BrowserContext>();
/** Quita o devuelve la red, también para lo que se desvía al emulador. */
export async function cortar(c: BrowserContext, si: boolean): Promise<void> {
  if (si) sinRed.add(c);
  else sinRed.delete(c);
  await c.setOffline(si);
}

/** La página llama a las direcciones reales de Firebase; aquí se desvían al emulador. */
export async function desviar(c: BrowserContext): Promise<void> {
  await c.route(/^https:\/\/(identitytoolkit|securetoken|firestore)\.googleapis\.com\//, async (ruta) => {
    if (sinRed.has(c)) return ruta.abort('internetdisconnected');
    const u = ruta.request().url();
    const url = u.includes('firestore.googleapis.com') ? u.replace('https://firestore.googleapis.com', DATOS) : u.replace('https://', `${CUENTAS}/`);
    const { authorization, 'content-type': tipo } = ruta.request().headers();
    const r = await fetch(url, { method: ruta.request().method(), headers: { ...(authorization && { authorization }), ...(tipo && { 'content-type': tipo }) }, body: ruta.request().postData() });
    await ruta.fulfill({ status: r.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: await r.text() }).catch(() => {});
  });
}

/** Un equipo distinto: su propio navegador, con sus propios datos. */
export async function equipo(browser: Browser, opciones: Parameters<Browser['newContext']>[0] = {}): Promise<Page> {
  const c = await browser.newContext({ locale: 'es-CO', baseURL: 'http://localhost:4174/', ...opciones });
  await desviar(c);
  return c.newPage();
}
let n = 0;
export const correoNuevo = () => `prueba-${process.pid}-${Date.now()}-${n++}@ejemplo.com`;
export const CLAVE = 'pista-azul-9';

export async function entrar(page: Page, correo: string, { nueva = false, clave = CLAVE } = {}): Promise<void> {
  await page.goto('./#/cuenta');
  if (nueva) await page.getByText('Crear cuenta', { exact: true }).first().click();
  await page.getByLabel('Correo').fill(correo);
  await page.getByLabel(/^Contraseña/).fill(clave);
  await page.getByRole('button', { name: nueva ? 'Crear cuenta' : 'Entrar', exact: true }).click();
}
export async function alDia(page: Page): Promise<void> {
  await expect(page.getByText('Todo está sincronizado.')).toBeVisible({ timeout: 10_000 });
}
export async function sincronizar(page: Page): Promise<void> {
  await page.goto('./#/cuenta');
  await page.getByRole('button', { name: 'Sincronizar ahora' }).click();
  await alDia(page);
}
export const guardado = (page: Page): Promise<Estado> => page.evaluate(() => JSON.parse(localStorage.getItem('eduloop')!));

export async function entrada(correo: string, clave = CLAVE): Promise<{ uid: string; pase: string }> {
  const r = await fetch(`${CUENTAS}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: correo, password: clave, returnSecureToken: true }) });
  const d = (await r.json()) as { localId: string; idToken: string };
  return { uid: d.localId, pase: d.idToken };
}
export const existe = async (correo: string) => (await entrada(correo)).uid !== undefined;
export async function crear(correo: string): Promise<{ uid: string; pase: string }> {
  await fetch(`${CUENTAS}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: correo, password: CLAVE }) });
  return entrada(correo);
}
export async function eliminar(uid: string): Promise<void> {
  const r = await fetch(`${CUENTAS}/identitytoolkit.googleapis.com/v1/projects/demo-eduloop/accounts:delete`, { method: 'POST', headers: DUENO, body: JSON.stringify({ localId: uid }) });
  expect(r.ok).toBe(true);
}
/** Lo que hay guardado, leído como administrador. */
export async function documento(uid: string): Promise<Estado | null> {
  const r = await fetch(`${DOCS}/progresos/${uid}`, { headers: DUENO });
  return r.status === 404 ? null : (JSON.parse(((await r.json()) as { fields: { datos: { stringValue: string } } }).fields.datos.stringValue) as Estado);
}
/** Un pedido directo a la base, como el que haría cualquiera desde fuera de la app. */
export const directo = (uid: string, metodo: 'GET' | 'PATCH' | 'DELETE', pase = '', campos?: object) =>
  fetch(`${DOCS}/progresos/${uid}`, { method: metodo, headers: { 'Content-Type': 'application/json', ...(pase && { Authorization: `Bearer ${pase}` }) }, body: campos && JSON.stringify({ fields: campos }) }).then((r) => r.status);
export const enlaces = async (correo: string) =>
  ((await (await fetch(`${CUENTAS}/emulator/v1/projects/demo-eduloop/oobCodes`)).json()) as { oobCodes: { email: string; requestType: string }[] }).oobCodes.filter((x) => x.email === correo);
