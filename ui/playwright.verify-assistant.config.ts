import { fileURLToPath } from 'node:url';
import { defineConfig } from 'playwright/test';

/**
 * The asserting twin for the assistant capture build: same flag-on build, same
 * port, same pins, pixel-compares the assistant baselines shot by
 * `capture-assistant.spec.ts`.
 */
const repoRoot = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/capture-assistant-verify.spec.ts',
  // The same committed `e2e/baseline/` files the capture suite writes.
  snapshotPathTemplate: '{testDir}/baseline/{arg}{ext}',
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
