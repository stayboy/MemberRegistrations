import { chromium } from 'playwright';
import { join } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';
import { readFileSync } from 'node:fs';

/*
 * Refreshes the officer roster mock IN PLACE (`08-shepherding-roster.png`) and records the version it
 * replaced. One live file per state, no `-vN` duplicates.
 *
 * The page is built from `mock.css`'s own shell, page head, KPI cards, panel and badges, so its spacing
 * and alignment match the rest of the set. What it carries beyond the v2 design is what this round
 * decided: contacts as a count (FR-78/FR-79), FR-60's "Follow-up" label, the count in view (FR-59a),
 * internally consistent numbers, and a single page action as a visible button.
 *
 * The capture target is `[data-state~="roster"]`, the page's own `.roster-page` wrapper - deliberately
 * NOT `.state` (the dashed annotation card) or `.screen` (the monospace USSD preview).
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-shell';
const state = '08-shepherding-roster';

const html = readFileSync(join(here, `${state}.html`), 'utf8');
const { failures } = checkShell(html);
if (failures.length > 0) {
  console.error(`${set}/${state}: the shell is incomplete`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

await page.goto(pathToFileURL(join(here, `${state}.html`)).href, { waitUntil: 'load' });
await page.locator('[data-state~="roster"]').waitFor({ state: 'visible' });

const result = await recordMock({
  set,
  state,
  note:
    process.argv.slice(2).join(' ').trim() ||
    'refreshed in place (no change note given)',
  capture: async (file) => {
    await page.locator('[data-state~="roster"]').screenshot({ path: file });
  },
});

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(
  result.changed
    ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
    : `${state}.png unchanged (sha256 ${result.sha256})`,
);
