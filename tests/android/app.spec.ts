import { expect, test, _android, type AndroidDevice, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { deserializeAccount } from '../../src/core/saved.ts';
import { answer, check, finishPractice, saved } from '../browser/helpers.ts';

const APP = 'io.github.bahamong.eduloop';
const SHOTS = `${import.meta.dirname}/../../test-results/screens`;
let phone: AndroidDevice;

const run = async (o: string) => (await phone.shell(o)).toString();
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** What was closed and when, to tell it if a test fails. */
const cuts: string[] = [];
const note = (what: string) => () => void cuts.push(`${new Date().toISOString()} ${what}`);
async function open(): Promise<Page> {
  await run(`am start -W -n ${APP}/.MainActivity`);
  const view = await phone.webView({ pkg: APP }, { timeout: 60_000 });
  view.on('close', note('the WebView went away'));
  const page = await view.page();
  page.on('close', note('the page was closed'));
  page.on('crash', note('the page crashed'));
  page.context().on('close', note('the connection with the WebView was cut'));
  await expect(page.locator('main h1, main #prompt').first()).toBeVisible();
  return page;
}
const close = () => run(`am force-stop ${APP}`);
const back = () => run('input keyevent KEYCODE_BACK');
const shot = (name: string) => phone.screenshot({ path: `${SHOTS}/android-${name}.png` });
const onScreen = async () => (await run('dumpsys window | grep mCurrentFocus')).includes(APP);
/** Just after starting, the emulator uses the whole processor with its factory apps. It waits until at least 40% is free. */
async function waitForCalm(): Promise<void> {
  const cores = Number(await run('nproc')) || 1;
  const measure = async () => (await run('cat /proc/uptime')).trim().split(' ').map(Number) as [number, number];
  const end = Date.now() + 90_000;
  let free = 0;
  let before = await measure();
  while (free < 0.4 && Date.now() < end) {
    await pause(4000);
    const now = await measure();
    free = (now[1] - before[1]) / ((now[0] - before[0]) * cores);
    before = now;
  }
  console.log(`Emulator: ${Math.round(free * 100)}% free ${Math.round(before[0])} s after starting`);
}
/** The largest contrast between the background of the top strip and what is drawn on it: the clock, the network, the battery. */
async function clockContrast(p: Page): Promise<number> {
  const png = (await phone.screenshot()).toString('base64');
  return p.evaluate(async (png) => {
    const im = new Image();
    im.src = `data:image/png;base64,${png}`;
    await im.decode();
    const width = im.width;
    const height = Math.round(20 * devicePixelRatio);
    const c = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d')!;
    c.drawImage(im, 0, -Math.round(12 * devicePixelRatio));
    const d = c.getImageData(0, 0, width, height).data;
    const light = (i: number) => [0.2126, 0.7152, 0.0722].reduce((s, k, j) => s + k * ((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))(d[i + j]! / 255), 0);
    const background = light((Math.floor(width / 4) + 2 * width) * 4);
    let largest = 1;
    for (let i = 0; i < d.length; i += 4) largest = Math.max(largest, (Math.max(light(i), background) + 0.05) / (Math.min(light(i), background) + 0.05));
    return largest;
  }, png);
}

test.beforeAll(async () => {
  test.setTimeout(240_000);
  mkdirSync(SHOTS, { recursive: true });
  [phone] = (await _android.devices()) as [AndroidDevice];
  // The factory apps of the emulator get stuck while starting, and their warning stays on top of EduLoop.
  await run('settings put global hide_error_dialogs 1');
  await run('am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS');
  await phone.installApk(process.env.APK!);
  await waitForCalm();
});
test.afterAll(() => phone?.close());
test.afterEach(async ({}, info) => {
  if (info.status === info.expectedStatus) return;
  // If what was cut is the connection with the phone, it waits for it to come back to tell what happened. The test has already failed.
  const end = Date.now() + 20_000;
  while (!(await run('echo hello').catch(() => '')).includes('hello') && Date.now() < end) await pause(500);
  console.log('On for:', await run('cat /proc/uptime'), 'App:', await run(`pidof ${APP}`));
  console.log('Cuts:', cuts.slice(-8).join(' | ') || 'none');
  console.log(await run('dumpsys webviewupdate | grep -i current'));
  console.log(await run("dumpsys window | grep -E 'mCurrentFocus|mFocusedApp|mFocusedWindow'"));
  console.log((await run('logcat -b all -d -t 6000')).split('\n').filter((l) => /capacitor|chromium|InputDispatcher|ANR|adbd|lowmemorykiller|am_(proc_died|kill|crash)|SurfaceFlinger: .*(died|start)|FATAL|WindowManager.*(focus|Focus)/i.test(l)).slice(-90).join('\n'));
  await shot(`failure-${info.line}`);
});

test('opens without network and lets you practice', async () => {
  await run('svc wifi disable');
  await run('svc data disable');
  const p = await open();
  await expect(p.getByRole('heading', { level: 1 })).toContainText('software life cycle');
  await shot('home');
  await expect.poll(onScreen).toBe(true);
  await p.getByRole('link', { name: 'Start lesson 1' }).click();
  await expect(p.getByRole('heading', { level: 1 })).toHaveText('What the life cycle is');
  await back();
  await expect(p.locator('.velodrome')).toBeVisible();
  await p.goto('https://localhost/#/practice/process-b');
  for (let i = 0; i < 3; i++) {
    await answer(p);
    if (i === 1) await shot('exercise');
    await check(p);
    await expect(p.locator('.feedback h2')).toContainText('Right');
    await p.getByRole('button', { name: 'Continue' }).click();
    await expect(p.locator('.feedback')).toHaveCount(0);
  }
  await close();
});

test('on closing it and opening it again the progress is still there, even if the system emptied the inner browser', async () => {
  let p = await open();
  expect((await saved(p)).points).toBe(30);
  await expect(p.getByRole('link', { name: 'Resume' })).toBeVisible();
  await close();
  // The emulator lets us act as administrator: the data of the inner browser is erased, not the data of the app.
  const inner = `/data/data/${APP}/app_webview`;
  expect(await run(`su 0 ls ${inner}`)).toContain('Default');
  await run(`su 0 rm -rf ${inner}`);
  expect(await run(`su 0 ls ${inner} 2>&1`)).toContain('No such file');
  p = await open();
  await expect(p.locator('.points-total')).toContainText('30');
  await shot('resume');
  await close();
});

test('the daily reminder is scheduled on the phone and can be removed', async () => {
  await run(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`);
  let p = await open();
  await p.goto('https://localhost/#/settings');
  const time = () => p.getByLabel('Time', { exact: true });
  const scheduled = async () => (await run('dumpsys alarm')).split('\n').filter((l) => /(RTC|ELAPSED).*#/.test(l) && l.includes(APP)).length;
  // The copy reaches the phone's disk right away. The inner browser takes longer, so when the app is killed the copy rules.
  const onDisk = async () => (await run(`su 0 cat /data/data/${APP}/shared_prefs/CapacitorStorage.xml`)).replaceAll('&quot;', '"');
  const before = await scheduled();
  await p.getByLabel('Remind me to practice').click();
  await expect(time()).toHaveValue('19:00');
  await expect(p.getByRole('alert')).toHaveCount(0);
  await expect.poll(scheduled).toBeGreaterThan(before);
  // The saved names are in Spanish: "aviso" is the reminder.
  await expect.poll(onDisk, { timeout: 2000, intervals: [50] }).toContain('"aviso":"19:00"');
  expect(await onScreen()).toBe(true);
  await shot('settings');
  await p.getByLabel('Remind me to practice').click();
  await expect(time()).toHaveCount(0);
  await expect.poll(scheduled).toBe(before);
  await expect.poll(onDisk, { timeout: 2000, intervals: [50] }).toContain('"aviso":""');
  await close();
  p = await open();
  await p.goto('https://localhost/#/settings');
  await expect(p.getByLabel('Remind me to practice')).not.toBeChecked();
  await close();
});

test('the language chosen in Settings is still there on opening the app again', async () => {
  let p = await open();
  await p.goto('https://localhost/#/settings');
  await p.getByText('Español', { exact: true }).click();
  await expect(p.getByRole('heading', { level: 1 })).toHaveText('Ajustes');
  await shot('spanish');
  await pause(500);
  await close();
  p = await open();
  await p.goto('https://localhost/#/settings');
  await expect(p.getByRole('heading', { level: 1 })).toHaveText('Ajustes');
  await p.getByText('English', { exact: true }).click();
  await expect(p.getByRole('heading', { level: 1 })).toHaveText('Settings');
  await pause(500);
  await close();
});

test('in the dark theme nothing is left under the bars of the phone', async () => {
  const p = await open();
  await p.goto('https://localhost/#/settings');
  await p.getByText('Dark', { exact: true }).click();
  await expect(p.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect.poll(() => clockContrast(p)).toBeGreaterThan(4.5);
  await shot('dark');
  const { top, bottom, height } = await p.evaluate(() => {
    const px = (v: string) => {
      const d = document.createElement('div');
      d.style.cssText = `position:fixed;height:env(${v})`;
      document.body.append(d);
      const h = d.offsetHeight;
      d.remove();
      return h;
    };
    const brand = document.querySelector('.brand')!.getBoundingClientRect();
    const menu = document.querySelector('.menu a span')!.getBoundingClientRect();
    return { top: brand.top - px('safe-area-inset-top'), bottom: innerHeight - px('safe-area-inset-bottom') - menu.bottom, height: innerHeight };
  });
  expect(top).toBeGreaterThanOrEqual(0);
  expect(bottom).toBeGreaterThanOrEqual(0);
  expect(height).toBeGreaterThan(400);
});

test('the Back button goes to the previous screen and, on the track, leaves the app', async () => {
  const p = await open();
  await expect.poll(onScreen).toBe(true);
  await p.goto('https://localhost/#/');
  await p.getByRole('navigation').getByRole('link', { name: 'Glossary' }).click();
  await expect(p.getByRole('heading', { level: 1 })).toHaveText('Glossary');
  await back();
  await expect(p.locator('.velodrome')).toBeVisible();
  await back();
  await expect.poll(onScreen).toBe(false);
});

test('with a real account, what is done offline on the phone reaches the cloud', async () => {
  test.skip(!process.env.NUBE, 'The NUBE variable is missing');
  const value = (n: string) => new RegExp(`${n}:\\s*["']([^"']+)`).exec(process.env.NUBE!)![1]!;
  const google = async (service: string, body: object) => (await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${service}?key=${value('apiKey')}`, { method: 'POST', body: JSON.stringify({ ...body, returnSecureToken: true }), headers: { 'Content-Type': 'application/json' } })).json()) as { localId: string; idToken: string };
  const email = `test-${randomUUID()}@example.com`;
  const password = randomUUID();
  await run(`pm clear ${APP}`);
  await run('svc wifi disable');
  await run('svc data disable');
  const p = await open();
  await p.goto('https://localhost/#/practice/process-b');
  await finishPractice(p);
  const { points } = await saved(p);
  expect(points).toBeGreaterThan(0);
  await run('svc wifi enable');
  await run('svc data enable');
  await expect.poll(() => p.evaluate(() => navigator.onLine), { timeout: 60_000 }).toBe(true);
  await p.goto('https://localhost/#/account');
  await p.getByText('Create account', { exact: true }).first().click();
  await p.getByLabel('Email').fill(email);
  await p.getByLabel(/^Password/).fill(password);
  await p.getByRole('button', { name: 'Create account', exact: true }).click();
  try {
    await expect(p.getByText('Everything is in sync.')).toBeVisible({ timeout: 30_000 });
    await shot('account');
    // As another device that signs in with the same account would read it.
    const { localId, idToken } = await google('signInWithPassword', { email, password });
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${value('projectId')}/databases/(default)/documents/progresos/${localId}`, { headers: { Authorization: `Bearer ${idToken}` } });
    const { progress } = deserializeAccount(((await r.json()) as { fields: { datos: { stringValue: string } } }).fields.datos.stringValue);
    expect(progress!.points).toBe(points);
    expect(progress!.lessons).toHaveProperty('process-b');
  } finally {
    await p.getByRole('button', { name: 'Delete account' }).click();
    const d = p.getByRole('dialog', { name: 'Delete your account?' });
    await d.getByLabel(/^Password/).fill(password);
    await d.getByRole('button', { name: 'Delete account' }).click();
    await expect(p.getByText('The account was deleted with everything it stored.')).toBeVisible({ timeout: 30_000 });
  }
  await close();
});
