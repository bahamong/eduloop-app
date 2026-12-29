import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { deserializeAccount } from '../../src/core/saved.ts';
import type { Progress } from '../../src/core/state.ts';

const ACCOUNTS = 'http://127.0.0.1:9099';
const DATA = 'http://127.0.0.1:8085';
const DOCS = `${DATA}/v1/projects/demo-eduloop/databases/(default)/documents`;
const OWNER = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

const offline = new WeakSet<BrowserContext>();
/** Takes the network away or gives it back, also for what is sent to the emulator. */
export async function cutNetwork(c: BrowserContext, cut: boolean): Promise<void> {
  if (cut) offline.add(c);
  else offline.delete(c);
  await c.setOffline(cut);
}

/** The page calls the real Firebase addresses; here they are sent to the emulator. */
export async function divert(c: BrowserContext): Promise<void> {
  await c.route(/^https:\/\/(identitytoolkit|securetoken|firestore)\.googleapis\.com\//, async (route) => {
    if (offline.has(c)) return route.abort('internetdisconnected');
    const u = route.request().url();
    const url = u.includes('firestore.googleapis.com') ? u.replace('https://firestore.googleapis.com', DATA) : u.replace('https://', `${ACCOUNTS}/`);
    const { authorization, 'content-type': type } = route.request().headers();
    const r = await fetch(url, { method: route.request().method(), headers: { ...(authorization && { authorization }), ...(type && { 'content-type': type }) }, body: route.request().postData() });
    await route.fulfill({ status: r.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: await r.text() }).catch(() => {});
  });
}

/** Another device: its own browser, with its own data. */
export async function device(browser: Browser, options: Parameters<Browser['newContext']>[0] = {}): Promise<Page> {
  const c = await browser.newContext({ locale: 'en-US', baseURL: 'http://localhost:4174/', ...options });
  await divert(c);
  return c.newPage();
}
let n = 0;
export const newEmail = () => `test-${process.pid}-${Date.now()}-${n++}@example.com`;
export const PASSWORD = 'blue-track-9';

/** Fills in the form of the account screen, which is already open. */
export async function fillAccount(page: Page, email: string, { isNew = false, password = PASSWORD } = {}): Promise<void> {
  if (isNew) await page.getByText('Create account', { exact: true }).first().click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole('button', { name: isNew ? 'Create account' : 'Sign in', exact: true }).click();
}
export async function signIn(page: Page, email: string, options: { isNew?: boolean; password?: string } = {}): Promise<void> {
  await page.goto('./#/account');
  await fillAccount(page, email, options);
}
export async function upToDate(page: Page): Promise<void> {
  await expect(page.getByText('Everything is in sync.')).toBeVisible({ timeout: 10_000 });
}
export async function sync(page: Page): Promise<void> {
  await page.goto('./#/account');
  await page.getByRole('button', { name: 'Sync now' }).click();
  await upToDate(page);
}

export async function login(email: string, password = PASSWORD): Promise<{ uid: string; pass: string }> {
  const r = await fetch(`${ACCOUNTS}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
  const d = (await r.json()) as { localId: string; idToken: string };
  return { uid: d.localId, pass: d.idToken };
}
export const exists = async (email: string) => (await login(email)).uid !== undefined;
export async function create(email: string): Promise<{ uid: string; pass: string }> {
  await fetch(`${ACCOUNTS}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) });
  return login(email);
}
export async function remove(uid: string): Promise<void> {
  const r = await fetch(`${ACCOUNTS}/identitytoolkit.googleapis.com/v1/projects/demo-eduloop/accounts:delete`, { method: 'POST', headers: OWNER, body: JSON.stringify({ localId: uid }) });
  expect(r.ok).toBe(true);
}
/** What the account has saved, read as an administrator. */
export async function stored(uid: string): Promise<Progress | null> {
  const r = await fetch(`${DOCS}/progresos/${uid}`, { headers: OWNER });
  return r.status === 404 ? null : deserializeAccount(((await r.json()) as { fields: { datos: { stringValue: string } } }).fields.datos.stringValue).progress;
}
/** A direct request to the database, like the one anybody could make from outside the app. */
export const direct = (uid: string, method: 'GET' | 'PATCH' | 'DELETE', pass = '', fields?: object) =>
  fetch(`${DOCS}/progresos/${uid}`, { method, headers: { 'Content-Type': 'application/json', ...(pass && { Authorization: `Bearer ${pass}` }) }, body: fields && JSON.stringify({ fields }) }).then((r) => r.status);
export const links = async (email: string) =>
  ((await (await fetch(`${ACCOUNTS}/emulator/v1/projects/demo-eduloop/oobCodes`)).json()) as { oobCodes: { email: string; requestType: string }[] }).oobCodes.filter((x) => x.email === email);
