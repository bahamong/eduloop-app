import { AxeBuilder } from '@axe-core/playwright';
import { devices, expect, test, type Page } from '@playwright/test';
import { finishPractice, noOverflow, saved, watch } from '../browser/helpers.ts';
import { create, cutNetwork, device, direct, divert, exists, links, login, newEmail, PASSWORD, remove, signIn, stored, sync, upToDate } from './emulator.ts';

const PC = { viewport: { width: 1280, height: 800 } };
const practice = async (page: Page, lesson: string) => {
  await page.goto(`./#/practice/${lesson}`);
  await finishPractice(page);
};
test.beforeEach(({ context }) => divert(context));

test('what is done on the phone appears on the computer, and the other way round', async ({ page, browser }) => {
  test.setTimeout(60_000);
  const email = newEmail();
  const errors = watch(page);
  // First without an account: that progress isn't lost on creating it.
  await practice(page, 'process-b');
  const { points } = await saved(page);
  expect(points).toBeGreaterThan(50);
  await signIn(page, email, { isNew: true });
  await upToDate(page);

  const pc = await device(browser, PC);
  await pc.goto('./');
  await pc.getByRole('link', { name: 'I already have an account' }).click();
  await signIn(pc, email);
  await upToDate(pc);
  await pc.goto('./#/');
  await expect(pc.locator('.points-total')).toHaveText(`${points} points`);
  await expect(pc.getByText('You’ve done 1 of the 30 steps of the course')).toBeVisible();

  // What is done on the computer uploads by itself, and the phone brings it on coming back to the app.
  await practice(pc, 'requirements-b');
  const total = (await saved(pc)).points;
  const { uid } = await login(email);
  await expect.poll(async () => (await stored(uid))?.points, { timeout: 15_000 }).toBe(total);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('.points-total')).toHaveText(`${total} points`, { timeout: 10_000 });
  await page.reload();
  await upToDate(page);
  expect((await saved(page)).lessons).toHaveProperty('requirements-b');
  expect(errors).toEqual([]);
});

test('what was done offline on both devices adds up when the network is back', async ({ page, context, browser }) => {
  test.setTimeout(60_000);
  const email = newEmail();
  await signIn(page, email, { isNew: true });
  await upToDate(page);
  const pc = await device(browser, PC);
  await signIn(pc, email);
  await upToDate(pc);
  // The lessons are downloaded before losing the network, as the installed app does.
  await page.goto('./#/read/process-b');
  await pc.goto('./#/read/requirements-b');
  await cutNetwork(context, true);
  await cutNetwork(pc.context(), true);
  await practice(page, 'process-b');
  await practice(pc, 'requirements-b');
  const [a, b] = [(await saved(page)).points, (await saved(pc)).points];
  await page.goto('./#/account');
  await expect(page.getByText('Offline. What’s new is saved on this device')).toBeVisible({ timeout: 10_000 });
  await noOverflow(page, 'account while offline');
  await cutNetwork(context, false);
  await upToDate(page);
  await cutNetwork(pc.context(), false);
  await sync(pc);
  await sync(page);
  for (const p of [page, pc]) expect(await saved(p)).toMatchObject({ points: a + b, lessons: { 'process-b': {}, 'requirements-b': {} } });
});

test('one device in Spanish and another in English share the progress, and each keeps its language', async ({ page, browser }) => {
  test.setTimeout(60_000);
  const email = newEmail();
  await practice(page, 'process-b');
  await signIn(page, email, { isNew: true });
  await upToDate(page);
  const pc = await device(browser, { ...PC, locale: 'es-CO' });
  await pc.goto('./#/cuenta');
  await expect(pc.getByRole('heading', { level: 1 })).toHaveText('Tu cuenta');
  await pc.getByLabel('Correo').fill(email);
  await pc.getByLabel(/^Contraseña/).fill(PASSWORD);
  await pc.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(pc.getByText('Todo está sincronizado.')).toBeVisible({ timeout: 10_000 });
  expect(await saved(pc)).toMatchObject({ points: (await saved(page)).points, settings: { language: 'es' } });
  await practice(pc, 'design-b');
  await pc.goto('./#/account');
  await pc.getByRole('button', { name: 'Sincronizar ahora' }).click();
  await expect(pc.getByText('Todo está sincronizado.')).toBeVisible({ timeout: 10_000 });
  await sync(page);
  expect(await saved(page)).toMatchObject({ lessons: { 'process-b': {}, 'design-b': {} }, settings: { language: 'en' } });
});

test('every error says what to do', async ({ page, context }) => {
  const email = newEmail();
  await create(email);
  const error = page.getByRole('alert').filter({ hasText: /./ });
  await signIn(page, 'ana', { isNew: true });
  await expect(error).toHaveText('That email isn’t written correctly. It should look like name@example.com.');
  await expect(page.getByLabel('Email')).toBeFocused();
  await signIn(page, email, { isNew: true, password: 'short' });
  await expect(error).toContainText('eight characters or more');
  await signIn(page, email, { isNew: true });
  await expect(error).toContainText('There is already an account with that email');
  await page.getByText('Sign in', { exact: true }).first().click();
  await expect(error).toHaveCount(0);
  await signIn(page, email, { password: 'mistaken-1' });
  await expect(error).toContainText('don’t match');
  await cutNetwork(context, true);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(error).toContainText('Check your internet connection');
  expect((await saved(page))?.link ?? null).toBe(null);
});

test('recovering the password sends the email, in the language on screen, and doesn’t reveal who has an account', async ({ page }) => {
  const email = newEmail();
  await create(email);
  const asked: (string | undefined)[] = [];
  page.on('request', (r) => r.url().includes('sendOobCode') && r.method() === 'POST' && asked.push(r.headers()['x-firebase-locale']));
  await page.goto('./#/account');
  await page.getByRole('button', { name: 'I forgot my password' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Type your email' })).toBeVisible();
  for (const c of [email, newEmail()]) {
    await page.getByLabel('Email').fill(c);
    await page.getByRole('button', { name: 'I forgot my password' }).click();
    await expect(page.getByText(`If ${c} has an account, an email`)).toBeVisible();
  }
  expect(await links(email)).toHaveLength(1);
  await page.goto('./#/settings');
  await page.getByText('Español', { exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ajustes');
  await page.goto('./#/account');
  await page.getByLabel('Correo').fill(newEmail());
  await page.getByRole('button', { name: 'Olvidé mi contraseña' }).click();
  await expect(page.getByText('en unos minutos le llega un correo')).toBeVisible();
  expect(asked).toEqual(['en', 'en', 'es']);
});

test('starting over erases the progress on every device', async ({ page, browser }) => {
  const email = newEmail();
  await practice(page, 'process-b');
  await signIn(page, email, { isNew: true });
  await upToDate(page);
  const pc = await device(browser, PC);
  await signIn(pc, email);
  await upToDate(pc);
  expect((await saved(pc)).points).toBeGreaterThan(0);
  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByRole('dialog', { name: 'Erase your progress from all your devices?' })).toBeVisible();
  await page.getByRole('button', { name: 'Erase everything' }).click();
  await sync(page);
  await sync(pc);
  expect(await saved(pc)).toMatchObject({ points: 0, lessons: {} });
});

test('signing out on a borrowed device leaves no trace', async ({ page }) => {
  const email = newEmail();
  await practice(page, 'process-b');
  await signIn(page, email, { isNew: true });
  await upToDate(page);
  await page.reload();
  await upToDate(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByText('All your progress is in your account.')).toBeVisible();
  await page.getByRole('button', { name: 'Remove it from here' }).click();
  await expect(page.getByText('your progress is no longer on this device')).toBeVisible();
  const everything = await page.evaluate(() => JSON.stringify(localStorage));
  expect(everything).not.toContain(email);
  expect(everything).not.toContain('renovar');
  expect(everything).not.toContain('proceso-b');
  // And on signing in again, everything is there.
  await signIn(page, email);
  await upToDate(page);
  expect((await saved(page)).lessons).toHaveProperty('process-b');
});

test('leaving the progress here and signing in again doesn’t count it twice', async ({ page }) => {
  const email = newEmail();
  await practice(page, 'process-b');
  await signIn(page, email, { isNew: true });
  await upToDate(page);
  const { points } = await saved(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  // As soon as the form appears you can type: the dialog is no longer on top, blocking the fields.
  const covered = page.evaluate(
    () =>
      new Promise<boolean>((done) => {
        const o = new MutationObserver(() => document.getElementById('email') && (o.disconnect(), done(document.querySelector('dialog[open]') !== null)));
        o.observe(document.body, { childList: true, subtree: true });
      }),
  );
  await page.getByRole('button', { name: 'Leave it here too' }).click();
  expect(await covered).toBe(false);
  await signIn(page, email);
  await upToDate(page);
  expect((await saved(page)).points).toBe(points);
});

test('deleting the account removes everything it stored and keeps what is on the device', async ({ page, browser }) => {
  const email = newEmail();
  await practice(page, 'process-b');
  await signIn(page, email, { isNew: true });
  await upToDate(page);
  const { uid } = await login(email);
  const pc = await device(browser, PC);
  await signIn(pc, email);
  await upToDate(pc);

  await page.getByRole('button', { name: 'Delete account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
  await dialog.getByLabel(/^Password/).fill('mistaken-1');
  await dialog.getByRole('button', { name: 'Delete account' }).click();
  await expect(dialog.getByRole('alert')).toContainText('don’t match');
  expect(await stored(uid)).not.toBe(null);
  await dialog.getByLabel(/^Password/).fill(PASSWORD);
  await dialog.getByRole('button', { name: 'Delete account' }).click();
  await expect(page.getByText('The account was deleted with everything it stored.')).toBeVisible();
  expect(await stored(uid)).toBe(null);
  expect(await exists(email)).toBe(false);
  expect(await saved(page)).toMatchObject({ link: null, lessons: { 'process-b': {} } });

  // The other device still has a permission for an hour: even so, it doesn't fill the deleted account again.
  await pc.getByRole('button', { name: 'Sync now' }).click();
  await expect(pc.getByText('Your account got disconnected on this device, because')).toBeVisible();
  expect(await stored(uid)).toBe(null);
  await pc.goto('./#/');
  await expect(pc.getByText('Your progress is still here, but it isn’t syncing.')).toBeVisible();
  await pc.getByRole('link', { name: 'Sign in again' }).click();
  await expect(pc.getByLabel('Email')).toHaveValue(email);
  await pc.getByRole('button', { name: 'Stop using this account here' }).click();
  await pc.getByRole('button', { name: 'Leave it here too' }).click();
  expect(await saved(pc)).toMatchObject({ link: null, lessons: { 'process-b': {} } });
});

test('if the account gets cut, signing in again goes on where it was', async ({ page }) => {
  const email = newEmail();
  await practice(page, 'process-b');
  await signIn(page, email, { isNew: true });
  await upToDate(page);
  const { points, link } = await saved(page);
  // As if the password had changed somewhere else: the saved permission no longer works.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('eduloop')!);
    localStorage.setItem('eduloop', JSON.stringify({ ...s, nube: { ...s.nube, renovar: 'expired' } }));
  });
  await page.reload();
  await expect(page.getByText('Type the password to sync again.')).toBeVisible();
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await upToDate(page);
  expect(await saved(page)).toMatchObject({ points, link: { device: link!.device } });
});

test('nobody else can read or change my progress', async () => {
  const [ana, beto] = [await create(newEmail()), await create(newEmail())];
  const data = (t: string) => ({ datos: { stringValue: t } });
  expect(await direct(ana.uid, 'PATCH', ana.pass, data('{}'))).toBe(200);
  expect(await direct(ana.uid, 'GET', ana.pass)).toBe(200);
  for (const pass of [beto.pass, '']) {
    expect(await direct(ana.uid, 'GET', pass)).toBe(403);
    expect(await direct(ana.uid, 'PATCH', pass, data('{"v":1}'))).toBe(403);
    expect(await direct(ana.uid, 'DELETE', pass)).toBe(403);
  }
  // Nor use the account to store other things.
  expect(await direct(ana.uid, 'PATCH', ana.pass, data('x'.repeat(500_000)))).toBe(403);
  expect(await direct(ana.uid, 'PATCH', ana.pass, { ...data('{}'), other: { stringValue: 'x' } })).toBe(403);
  expect(await direct(ana.uid, 'PATCH', ana.pass, { datos: { integerValue: '1' } })).toBe(403);
});

test('the progress file doesn’t carry the session inside', async ({ page }) => {
  const email = newEmail();
  await practice(page, 'process-b');
  await signIn(page, email, { isNew: true });
  await upToDate(page);
  await page.goto('./#/settings');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save to a file' }).click()]);
  const text = await (await file.createReadStream()).toArray().then((l) => Buffer.concat(l).toString());
  expect(text).toContain('proceso-b');
  expect(text).not.toContain(email);
  expect(text).not.toContain('nube');
});

test('with two open tabs nothing is counted twice', async ({ page, context }) => {
  const email = newEmail();
  await signIn(page, email, { isNew: true });
  await upToDate(page);
  const other = await context.newPage();
  await other.goto('./#/account');
  await upToDate(other);
  await practice(page, 'process-b');
  const { points } = await saved(page);
  await Promise.all([sync(page), other.getByRole('button', { name: 'Sync now' }).click()]);
  await upToDate(other);
  await sync(page);
  expect((await saved(page)).points).toBe(points);
  expect((await stored((await login(email)).uid))!.points).toBe(points);
});

for (const [name, options] of [
  ['light phone', { ...devices['Pixel 7'] }],
  ['dark phone', { ...devices['Pixel 7'], colorScheme: 'dark' }],
  ['very narrow screen', { viewport: { width: 280, height: 640 } }],
  ['computer', PC],
] as const)
  test(`the account can be used and read on: ${name}`, async ({ browser }) => {
    test.setTimeout(45_000);
    const page = await device(browser, options);
    const email = newEmail();
    const inspect = async (where: string) => {
      await page.screenshot({ path: `test-results/account-screens/${name.replaceAll(' ', '-')}-${where}.png`, fullPage: true });
      await noOverflow(page, where);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${where}: ${v.id} ${v.nodes.map((x) => x.target).join(' ')}`)).toEqual([]);
    };
    await page.goto('./');
    await inspect('home');
    await page.goto('./#/account');
    await inspect('sign-in');
    // Everything with the keyboard.
    await page.getByRole('radio', { name: 'Sign in' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Create account' })).toBeChecked();
    await page.keyboard.press('Tab');
    await page.keyboard.type(email);
    await page.keyboard.press('Tab');
    await page.keyboard.type('short');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alert').filter({ hasText: 'too short' })).toBeVisible();
    await inspect('create');
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type(PASSWORD);
    await page.keyboard.press('Enter');
    await upToDate(page);
    await inspect('inside');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await inspect('sign-out');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Delete account' }).click();
    await inspect('delete');
    await page.keyboard.press('Escape');
    await page.goto('./#/settings');
    await inspect('settings');
    await remove((await login(email)).uid);
    await page.goto('./#/account');
    await page.getByRole('button', { name: 'Sync now' }).click();
    // The one-hour permission is still alive and there are no changes: the deleted account shows on asking for another one.
    await page.reload();
    await expect(page.getByText('Type the password to sync again.')).toBeVisible();
    await inspect('cut');
    await page.goto('./#/');
    await expect(page.getByRole('link', { name: 'Sign in again' })).toBeVisible();
    await inspect('home-cut');
  });
