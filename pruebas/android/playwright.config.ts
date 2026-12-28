import { defineConfig } from '@playwright/test';

/** Corre sobre un emulador ya encendido, con la app compilada con DEPURAR=1. */
export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/android',
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
});
