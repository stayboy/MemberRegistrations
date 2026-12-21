import { fileURLToPath } from 'node:url';
import { defineConfig } from 'playwright/test';

/**
 * The second, flag-on capture build (decision 26). It never replaces the
 * default flag-off capture: existing baselines stay byte-unchanged, and the
 * assistant-only states are shot from this build on its own port/project.
 */
const repoRoot = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/capture-assistant.spec.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4174/MemberRegistrations/',
    locale: 'en-US',
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
    deviceScaleFactor: 1,
    trace: 'off',
    screenshot: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: 'npm --prefix ui run build && npm --prefix ui run preview -- --port 4174 --strictPort',
    cwd: repoRoot,
    env: {
      VITE_GATEWAY_URL: 'https://member-registrations-mind-logs.vercel.app',
      VITE_ASSISTANT: 'true',
    },
    url: 'http://localhost:4174/MemberRegistrations/',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
