import { devices, expect, test } from '@playwright/test';
import { noOverflow } from './helpers.ts';

const { userAgent, viewport } = devices['iPhone 15'];
// What Safari calls it in each language, which is what people have to look for.
const WORDS = {
  en: { how: 'See how', title: 'EduLoop on your iPhone', add: 'Add to Home Screen', apart: 'The icon keeps its data apart from Safari', settings: 'Settings', section: 'Have it as an app', modules: 'The ten modules' },
  es: { how: 'Ver cómo', title: 'EduLoop en tu iPhone', add: 'Agregar a inicio', apart: 'El ícono guarda sus datos aparte de Safari', settings: 'Ajustes', section: 'Tenerla como aplicación', modules: 'Los diez módulos' },
};

for (const [locale, w] of [['en-US', WORDS.en], ['es-CO', WORDS.es]] as const)
  test(`on an iPhone it shows how to put it on the home screen, and that goes away once it is there (${locale})`, async ({ browser }) => {
    const c = await browser.newContext({ userAgent, viewport, isMobile: true, hasTouch: true, locale });
    const page = await c.newPage();
    await page.goto('./');
    await page.getByRole('link', { name: w.how }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(w.title);
    await expect(page.getByRole('listitem').filter({ hasText: w.add })).toBeVisible();
    await expect(page.getByText(w.apart)).toBeVisible();
    await noOverflow(page, 'iphone');
    // That is how Safari identifies itself when the page is opened from its icon.
    await c.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await page.goto('./#/settings');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(w.settings);
    await expect(page.getByText(w.section)).toHaveCount(0);
    await page.goto('./#/');
    await expect(page.getByText(w.modules)).toBeVisible();
    await expect(page.getByRole('link', { name: w.how })).toHaveCount(0);
    await c.close();
  });

test('from another device it says which address to visit, and stays out of the way on the track', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('The ten modules')).toBeVisible();
  await expect(page.getByRole('link', { name: 'See how' })).toHaveCount(0);
  await page.goto('./#/settings');
  await page.getByRole('link', { name: 'How to put it on an iPhone' }).click();
  await expect(page.getByText('bahamong.github.io/eduloop-app')).toBeVisible();
});
