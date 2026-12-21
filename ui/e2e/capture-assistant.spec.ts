import { join } from 'node:path';
import type { Page } from 'playwright/test';
import { BASELINE_DIR, settlePaint } from './capture-shared';
import {
  assistantFlowPaste,
  assistantFlowReach,
  assistantFlowStep,
  assistantFlowSummary,
  assistantFlowValidation,
  assistantPanel360,
  assistantPanelOpen,
  assistantRailMenu,
  assistantShell,
  assistantViewMore,
} from './assistant-capture-shared';
import { expect, seedSession, seedTheme, test } from './fixtures';

/**
 * The flag-on assistant baselines. Shot from the second capture build
 * (`playwright.capture-assistant.config.ts`, port 4174) so the default flag-off
 * baselines stay byte-unchanged. The asserting twin is
 * `capture-assistant-verify.spec.ts`.
 */
async function capture(page: Page, name: string): Promise<void> {
  await settlePaint(page);
  await page.screenshot({
    path: join(BASELINE_DIR, `${name}.png`),
    animations: 'disabled',
    caret: 'hide',
  });
}

test.beforeEach(async ({ page }) => {
  await seedSession(page);
  await page.clock.setFixedTime(new Date('2026-01-05T12:00:00.000Z'));
  await page.setViewportSize({ width: 1440, height: 990 });
  await seedTheme(page, 'fluent', 'light');
});

test('assistant shell expanded', async ({ page }) => {
  await assistantShell(page);
  await capture(page, 'assistant-shell-expanded');
});

test('assistant rail menu', async ({ page }) => {
  await assistantRailMenu(page);
  await capture(page, 'assistant-rail-menu');
});

test('assistant view more dialog', async ({ page }) => {
  await assistantViewMore(page);
  await capture(page, 'assistant-view-more');
});

test('assistant panel open', async ({ page }) => {
  await assistantPanelOpen(page);
  await capture(page, 'assistant-panel-open');
});

test('assistant flow step', async ({ page }) => {
  await assistantFlowStep(page);
  await capture(page, 'assistant-flow-step');
});

test('assistant flow validation', async ({ page }) => {
  await assistantFlowValidation(page);
  await capture(page, 'assistant-flow-validation');
});

test('assistant flow reach', async ({ page }) => {
  await assistantFlowReach(page);
  await capture(page, 'assistant-flow-reach');
});

test('assistant flow summary', async ({ page }) => {
  await assistantFlowSummary(page);
  await capture(page, 'assistant-flow-summary');
});

test('assistant flow paste', async ({ page }) => {
  await assistantFlowPaste(page);
  await capture(page, 'assistant-flow-paste');
});

test('assistant panel 360', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 988 });
  await page.addInitScript(() => localStorage.setItem('mr.nav.v1', 'expanded'));
  await assistantPanel360(page);
  await expect(page.getByTestId('assistant-panel')).toBeVisible();
  await capture(page, 'assistant-panel-360');
});
