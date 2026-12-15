import { fileURLToPath } from 'node:url';
import { defineConfig } from 'playwright/test';

/**
 * The final mock assertion, as its own local gate: `capture-verify.spec.ts`
 * re-renders the plans/event-detail screens and pixel-compares them against
 * the committed baselines the capture suite shot. It shares the capture
 * config's pinned locale, timezone, reduced-motion and single-worker settings
 * so a re-render on the machine that shot the baselines is deterministic.
 *
 * It is deliberately NOT part of `ui:e2e` in CI: the committed baselines are
 * shot on a developer machine's font stack, and a cross-platform pixel
 * comparison (Linux CI renderers antialias differently) would fail on
 * rendering, not on the work. CI's mock assertions are the meta suites under
 * `verify` (claims, pairing, shell parity, hash tripwires) plus the behaviour
 * specs under `ui-e2e`; this gate is the pre-push, shooting-machine check
 * that the work still matches the pictures it committed.
 */
const repoRoot = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/capture-verify.spec.ts',
  // Snapshots resolve straight into the committed baselines the capture suite
  // writes — never into a per-spec snapshots directory of its own.
  snapshotPathTemplate: '{testDir}/baseline/{arg}{ext}',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173/MemberRegistrations/',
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
    command: 'npm --prefix ui run build && npm --prefix ui run preview -- --port 4173 --strictPort',
    cwd: repoRoot,
    env: { VITE_GATEWAY_URL: 'https://member-registrations-mind-logs.vercel.app' },
    url: 'http://localhost:4173/MemberRegistrations/',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
