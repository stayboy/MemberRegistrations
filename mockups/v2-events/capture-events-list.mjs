import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The events list, rebuilt from the spec: one row per activity, a standalone event or a series
 * (spec 4.3, FR-2, FR-5). The retired series list's schedule and next-occurrence assertions move here,
 * which is why this state is the one that restores FR-5's coverage.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';
const state = '01-events-list';
const source = `${state}.html`;

const html = readFileSync(join(here, source), 'utf8');
const { failures } = checkShell(html);
if (failures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1480, height: 1000 }, deviceScaleFactor: 1 });

const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
await page.evaluate(async () => {
  await document.fonts.ready;
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
});

const result = await recordMock({
  set,
  state,
  note:
    process.argv.slice(2).join(' ').trim() ||
    'rebuilt from the spec: one row per activity, a standalone event or a series, with the schedule and next occurrence the retired series list used to show',
  capture: async (file) => {
    await page.locator('body').screenshot({ path: file, fullPage: true });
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
