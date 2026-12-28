import { defineConfig, devices } from '@playwright/test';

/**
 * Cuentas y sincronización contra el emulador oficial de Firebase, que corre en este equipo.
 * Uso: npm run test:cuenta
 */
export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/cuenta',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:4174/', locale: 'es-CO', trace: 'off', screenshot: 'only-on-failure', actionTimeout: 5000, ...devices['Pixel 7'] },
  webServer: {
    command: 'npx vite build --outDir salida/cuenta --emptyOutDir --logLevel warn && APP=expo npx vite build --logLevel warn && npx vite preview --outDir salida/cuenta --port 4174 --strictPort',
    cwd: `${import.meta.dirname}/../..`,
    env: { NUBE: 'const firebaseConfig = { apiKey: "clave-de-mentira", projectId: "demo-eduloop" };' },
    url: 'http://localhost:4174/',
    reuseExistingServer: !process.env.CI,
  },
});
