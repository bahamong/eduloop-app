import { defineConfig, devices } from '@playwright/test';

/** PUBLICADO=https://… corre el recorrido contra el sitio ya publicado. */
const publicado = process.env.PUBLICADO;

export default defineConfig({
  testDir: 'pruebas/navegador',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Sin reintentos: una prueba que a veces falla es un problema que hay que ver.
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: publicado ?? 'http://localhost:4173/', locale: 'es-CO', trace: 'off', screenshot: 'only-on-failure', actionTimeout: 5000 },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'] } },
    { name: 'computador', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: publicado ? undefined : { command: 'npm run preview', url: 'http://localhost:4173/', reuseExistingServer: !process.env.CI },
});
