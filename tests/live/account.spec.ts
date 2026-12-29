import { randomUUID } from 'node:crypto';
import { devices, expect, test, type Page } from '@playwright/test';
import { finishPractice, saved } from '../browser/helpers.ts';

const email = `test-${randomUUID()}@example.com`;
const password = randomUUID();
const points = async (p: Page) => (await saved(p)).points;

async function signIn(p: Page, isNew: boolean): Promise<void> {
  await p.goto('./#/account');
  if (isNew) await p.getByText('Create account', { exact: true }).first().click();
  await p.getByLabel('Email').fill(email);
  await p.getByLabel(/^Password/).fill(password);
  await p.getByRole('button', { name: isNew ? 'Create account' : 'Sign in', exact: true }).click();
  await expect(p.getByText('Everything is in sync.')).toBeVisible({ timeout: 20_000 });
}

test('a real account takes the progress from the phone to the computer, and is deleted', async ({ browser }) => {
  test.setTimeout(120_000);
  const phone = await (await browser.newContext({ ...devices['Pixel 7'], locale: 'en-US' })).newPage();
  await phone.goto('./#/practice/process-b');
  await finishPractice(phone);
  const total = await points(phone);
  expect(total).toBeGreaterThan(0);
  await signIn(phone, true);
  try {
    const pc = await (await browser.newContext({ locale: 'en-US' })).newPage();
    await signIn(pc, false);
    expect(await points(pc)).toBe(total);
  } finally {
    await phone.getByRole('button', { name: 'Delete account' }).click();
    const d = phone.getByRole('dialog', { name: 'Delete your account?' });
    await d.getByLabel(/^Password/).fill(password);
    await d.getByRole('button', { name: 'Delete account' }).click();
    await expect(phone.getByText('The account was deleted with everything it stored.')).toBeVisible({ timeout: 20_000 });
  }
});
