import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

const PORT = process.env.E2E_PORT || '4173';
const BASE_URL = process.env.E2E_BASE_URL || `http://127.0.0.1:${PORT}`;

const FALLBACK_CHROMIUM_PATHS = [
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
  '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
].filter((p): p is string => Boolean(p));

const resolvedExecutablePath = FALLBACK_CHROMIUM_PATHS.find((p) => existsSync(p));
const launchOptions = resolvedExecutablePath
  ? {
      executablePath: resolvedExecutablePath,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    }
  : undefined;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(launchOptions ? { launchOptions } : {}),
  },
  projects: [
    {
      name: 'chromium-desktop',
      testIgnore: /mobile\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'chromium-mobile',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
      },
      testMatch: /mobile\.spec\.ts/,
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `NODE_ENV=production PORT=${PORT} node server.ts`,
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
