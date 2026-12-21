import type { Page } from 'playwright/test';
import { settlePaint } from './capture-shared';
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

/** The asserting twin of `capture-assistant.spec.ts`: same flag-on build, zero pixel tolerance. */
const MAX_DIFF_PIXELS = 0;

async function assertBaseline(page: Page, name: string): Promise<void> {
  await settlePaint(page);
  await expect(page).toHaveScreenshot(`${name}.png`, {
    animations: 'disabled',
    caret: 'hide',
    maxDiffPixels: MAX_DIFF_PIXELS,
  });
}

test.beforeEach(async ({ page }) => {
  await seedSession(page);
  await page.clock.setFixedTime(new Date('2026-01-05T12:00:00.000Z'));
  await page.setViewportSize({ width: 1440, height: 990 });
  await seedTheme(page, 'fluent', 'light');
});

test('verify assistant shell expanded', async ({ page }) => {
  await assistantShell(page);
  await assertBaseline(page, 'assistant-shell-expanded');
});

test('verify assistant rail menu', async ({ page }) => {
  await assistantRailMenu(page);
  await assertBaseline(page, 'assistant-rail-menu');
});

test('verify assistant view more dialog', async ({ page }) => {
  await assistantViewMore(page);
  await assertBaseline(page, 'assistant-view-more');
});

test('verify assistant panel open', async ({ page }) => {
  await assistantPanelOpen(page);
  await assertBaseline(page, 'assistant-panel-open');
});

test('verify assistant flow step', async ({ page }) => {
  await assistantFlowStep(page);
  await assertBaseline(page, 'assistant-flow-step');
});

test('verify assistant flow validation', async ({ page }) => {
  await assistantFlowValidation(page);
  await assertBaseline(page, 'assistant-flow-validation');
});

test('verify assistant flow reach', async ({ page }) => {
  await assistantFlowReach(page);
  await assertBaseline(page, 'assistant-flow-reach');
});

test('verify assistant flow summary', async ({ page }) => {
  await assistantFlowSummary(page);
  await assertBaseline(page, 'assistant-flow-summary');
});

test('verify assistant flow paste', async ({ page }) => {
  await assistantFlowPaste(page);
  await assertBaseline(page, 'assistant-flow-paste');
});

test('verify assistant panel 360', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 988 });
  await assistantPanel360(page);
  await expect(page.getByTestId('assistant-panel')).toBeVisible();
  await assertBaseline(page, 'assistant-panel-360');
});
