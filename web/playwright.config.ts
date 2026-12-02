import { defineConfig, devices } from '@playwright/test';

/** Port the end-to-end server listens on, away from the development one. */
const PORT = 3100;

/**
 * End-to-end tests: real Chromium against the release binary, which serves
 * the built web app, the API and the files. Development sign-in is on, and
 * every run starts from an empty data directory.
 *
 * Build first: `pnpm test:e2e` at the repository root does it.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${String(PORT)}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'rm -rf target/e2e-data && ./target/release/fontarium',
    cwd: '..',
    url: `http://127.0.0.1:${String(PORT)}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      FONTARIUM_ADDRESS: `127.0.0.1:${String(PORT)}`,
      FONTARIUM_DATA_DIR: 'target/e2e-data',
      FONTARIUM_WEB_DIR: 'web/dist/client',
      FONTARIUM_DEV_LOGIN: '1',
    },
  },
});
