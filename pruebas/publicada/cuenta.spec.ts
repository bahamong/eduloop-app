import { randomUUID } from 'node:crypto';
import { devices, expect, test, type Page } from '@playwright/test';
import { terminarPractica } from '../navegador/ayudas.ts';

const correo = `prueba-${randomUUID()}@example.com`;
const clave = randomUUID();
const alDia = (p: Page) => expect(p.getByText('Todo está sincronizado.')).toBeVisible({ timeout: 20_000 });
const puntos = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem('eduloop')!).puntos as number);

async function entrar(p: Page, nueva: boolean): Promise<void> {
  await p.goto('./#/cuenta');
  if (nueva) await p.getByText('Crear cuenta', { exact: true }).first().click();
  await p.getByLabel('Correo').fill(correo);
  await p.getByLabel(/^Contraseña/).fill(clave);
  await p.getByRole('button', { name: nueva ? 'Crear cuenta' : 'Entrar', exact: true }).click();
  await alDia(p);
}

test('una cuenta de verdad lleva el avance del celular al computador, y se borra', async ({ browser }) => {
  test.setTimeout(120_000);
  const cel = await (await browser.newContext({ ...devices['Pixel 7'], locale: 'es-CO' })).newPage();
  await cel.goto('./#/practicar/proceso-b');
  await terminarPractica(cel);
  const total = await puntos(cel);
  expect(total).toBeGreaterThan(0);
  await entrar(cel, true);
  try {
    const pc = await (await browser.newContext({ locale: 'es-CO' })).newPage();
    await entrar(pc, false);
    expect(await puntos(pc)).toBe(total);
  } finally {
    await cel.getByRole('button', { name: 'Borrar la cuenta' }).click();
    const d = cel.getByRole('dialog', { name: '¿Borrar tu cuenta?' });
    await d.getByLabel(/^Contraseña/).fill(clave);
    await d.getByRole('button', { name: 'Borrar la cuenta' }).click();
    await expect(cel.getByText('Se borró la cuenta con todo lo que guardaba.')).toBeVisible({ timeout: 20_000 });
  }
});
