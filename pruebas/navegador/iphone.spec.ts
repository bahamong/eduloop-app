import { devices, expect, test } from '@playwright/test';
import { sinDesborde } from './ayudas.ts';

const { userAgent, viewport } = devices['iPhone 15'];

test('en un iPhone se ve cómo ponerla en el inicio, y desaparece al tenerla', async ({ browser }) => {
  const c = await browser.newContext({ userAgent, viewport, isMobile: true, hasTouch: true, locale: 'es-CO' });
  const page = await c.newPage();
  await page.goto('./');
  await page.getByRole('link', { name: 'Ver cómo' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('EduLoop en tu iPhone');
  await expect(page.getByRole('listitem').filter({ hasText: 'Agregar a inicio' })).toBeVisible();
  await expect(page.getByText('El ícono guarda sus datos aparte de Safari')).toBeVisible();
  await sinDesborde(page, 'iphone');
  // Así se identifica Safari cuando la página se abre desde su ícono.
  await c.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.goto('./#/ajustes');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ajustes');
  await expect(page.getByText('Tenerla como aplicación')).toHaveCount(0);
  await page.goto('./#/');
  await expect(page.getByText('Los diez módulos')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver cómo' })).toHaveCount(0);
  await c.close();
});

test('desde otro equipo dice a qué dirección entrar, y no estorba en la pista', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('Los diez módulos')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver cómo' })).toHaveCount(0);
  await page.goto('./#/ajustes');
  await page.getByRole('link', { name: 'Cómo ponerla en un iPhone' }).click();
  await expect(page.getByText('bahamong.github.io/eduloop-app')).toBeVisible();
});
