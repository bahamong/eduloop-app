import { defineConfig } from '@playwright/test';

/** Uses the published site and the real account service. It creates a test account and deletes it at the end. */
export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/live',
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: process.env.PUBLISHED ?? 'https://bahamong.github.io/eduloop-app/', locale: 'en-US', trace: 'off', actionTimeout: 10_000 },
});
