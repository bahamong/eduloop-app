import { defineConfig } from '@playwright/test';

/** Runs on an emulator that is already on, with the app built with DEBUG_APP=1. */
export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/android',
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
});
