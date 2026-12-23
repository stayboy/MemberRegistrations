import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The New series form (FR-42, AC-57): the identity fields, the Presbyter only toggle and the first
 * schedule version, with the form commit/cancel pair in the header instead of an Actions menu.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';
const state = '11-series-create';
const source = `${state}.html`;

const html = readFileSync(join(here, source), 'utf8');
const { failures } = checkShell(html);
if (failures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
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
    'the New series form: Identity with the Presbyter only toggle, and the first schedule version',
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
