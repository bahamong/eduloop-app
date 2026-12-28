import { defineConfig } from '@playwright/test';

/** Usa el sitio publicado y el servicio de cuentas de verdad. Crea una cuenta de prueba y la borra al terminar. */
export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/publicada',
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: process.env.PUBLICADO ?? 'https://bahamong.github.io/eduloop-app/', locale: 'es-CO', trace: 'off', actionTimeout: 10_000 },
});
