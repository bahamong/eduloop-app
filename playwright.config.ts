import { defineConfig, devices } from '@playwright/test';

/** PUBLISHED=https://… runs the tests against the site that is already published. */
const published = process.env.PUBLISHED;

export default defineConfig({
  testDir: 'tests/browser',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // No retries: a test that sometimes fails is a problem that has to be seen.
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: published ?? 'http://localhost:4173/', locale: 'en-US', trace: 'off', screenshot: 'only-on-failure', actionTimeout: 5000 },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: published ? undefined : { command: 'npm run preview', url: 'http://localhost:4173/', reuseExistingServer: !process.env.CI },
});
