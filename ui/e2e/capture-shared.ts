import { fileURLToPath } from 'node:url';
import type { Page } from 'playwright/test';
import { NAV_STORAGE_KEY } from '../src/shell/nav-state';
import type { AccentId, Scheme } from '../src/theme/brand';
import { open, seedTheme } from './fixtures';

/** The committed screenshot baselines the capture suite writes and the verify suite asserts against. */
export const BASELINE_DIR = fileURLToPath(new URL('./baseline/', import.meta.url));

export interface ScreenOptions {
  readonly width: number;
  readonly height: number;
  readonly accent?: AccentId;
  readonly scheme?: Scheme;
  readonly collapsed?: boolean;
  /** The pinned clock; a screen whose drawing dates a range passes its own day. */
  readonly now?: string;
}

export async function openScreen(
  page: Page,
  route: `/${string}`,
  options: ScreenOptions,
): Promise<void> {
  // Pin the browser clock before navigation: the series next-occurrence, the
  // add-member default joined date and the events/date windows all read "today".
  await page.clock.setFixedTime(new Date(options.now ?? '2026-01-05T12:00:00.000Z'));
  await page.setViewportSize({ width: options.width, height: options.height });
  await seedTheme(page, options.accent ?? 'fluent', options.scheme ?? 'light');
  if (options.collapsed) {
    await page.addInitScript(
      ({ key, value }: { key: string; value: string }) => {
        localStorage.setItem(key, value);
      },
      { key: NAV_STORAGE_KEY, value: 'collapsed' },
    );
  }
  await open(page, route);
}

/**
 * Waits for the fonts and for two paint frames instead of a sleep: Fluent
 * inserts its stylesheet at runtime, and a capture taken before that paint can
 * miss the theme entirely. There is no connection pill to wait for any more
 * (FR-10): the healthy state says nothing, so the paint frames are the gate.
 */
export async function settlePaint(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });

    const running = document.getAnimations().filter((animation) => {
      const endTime = animation.effect?.getComputedTiming().endTime;
      return (
        animation.playState === 'running' && typeof endTime === 'number' && Number.isFinite(endTime)
      );
    });
    await Promise.all(running.map((animation) => animation.finished.catch(() => undefined)));

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
}
