import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The activity detail: one page serving a series (kind=series) and a standalone event (kind=event), plus
 * the cancelled state, which is a row rather than a screen (owner, 2026-11-15).
 *
 * Each session row carries the row controls the spec now names - View rows, Record headcount and the
 * attendance import - and a counted session shows its total with its lane buckets (FR-4, AC-3).
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';
const source = '03-activity-detail.html';

const html = readFileSync(join(here, source), 'utf8');
const { failures } = checkShell(html);
if (failures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}

const states = [
  {
    state: '03-activity-detail-series',
    variant: '',
    note: 'the activity detail for a series: kind=series, four summary tiles, schedule versions, exceptions and session rows with the row controls',
  },
  {
    state: '04-activity-detail-event',
    variant: 'activity-event',
    note: 'the activity detail for a standalone event: kind=event, its dates and session rows, no schedule and no import entry',
  },
  {
    state: '05-activity-detail-cancelled',
    variant: 'activity-cancelled',
    note: 'the cancelled state is a session row, not a screen: the row carries its reason and the page keeps its other sessions',
  },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1480, height: 1100 }, deviceScaleFactor: 1 });

const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

for (const { state, variant, note } of states) {
  await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
  await page.evaluate((variant) => {
    const main = document.querySelector('[data-state~="activity"]');
    if (variant) main.classList.add(variant);
    // A standalone event offers no import, so its rows lose that control; the page says why.
    if (variant === 'activity-event') {
      for (const button of document.querySelectorAll('.link-btn')) {
        if (button.textContent.trim() === 'Import') button.remove();
      }
    }
  }, variant);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  });

  const result = await recordMock({
    set,
    state,
    note,
    capture: async (file) => {
      await page.locator('[data-state~="activity"]').screenshot({ path: file, fullPage: true });
    },
  });
  console.log(
    result.changed
      ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
      : `${state}.png unchanged (sha256 ${result.sha256})`,
  );
}

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
