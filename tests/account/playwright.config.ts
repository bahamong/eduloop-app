import { defineConfig, devices } from '@playwright/test';

/**
 * Accounts and syncing against the official Firebase emulator, which runs on this machine.
 * Usage: npm run test:account
 */
export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/account',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:4174/', locale: 'en-US', trace: 'off', screenshot: 'only-on-failure', actionTimeout: 5000, ...devices['Pixel 7'] },
  webServer: {
    command: 'npx vite build --outDir output/account --emptyOutDir --logLevel warn && APP=expo npx vite build --logLevel warn && npx vite preview --outDir output/account --port 4174 --strictPort',
    cwd: `${import.meta.dirname}/../..`,
    env: { NUBE: 'const firebaseConfig = { apiKey: "made-up-key", projectId: "demo-eduloop" };' },
    url: 'http://localhost:4174/',
    reuseExistingServer: !process.env.CI,
  },
});
