import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The recorder for `26-events-list-filtered-period` - the events list the period count opens.
 *
 * One state, captured at the set's frame: 1440 x 900, deviceScaleFactor 1, `body` full page, the same
 * frame `01-events-list` uses, because the pair is meant to be read as the same list twice.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const state = '26-events-list-filtered-period';
const note =
  're-cut (owner correction, 2026-11-25): the event name is the row\'s navigation and there is no "Open" verb at all - the kebab and its "Open" item retire with the ruling, because 01\'s signed claims name no non-navigation event action and the events list carries no per-row write verbs, so an empty menu column is not shipped. The rows now end on Status and the seven data columns absorb the 56 px the kebab column took. The 3 events badge, the Period: Communion Week chip, the provenance lines, counts and 57 px rows are unchanged, and the frame still matches 24: head y 80, toolbar y 160, panel y 208 (209 tall), thead y 209, rows at 245.5 / 302.5 / 359.5';

const override = process.argv.slice(2).join(' ').trim();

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
  note: override ? `${override}: ${state}` : note,
  capture: async (file) => {
    await page.locator('body').screenshot({ path: file, fullPage: true });
  },
});

await page.close();

if (errors.length > 0) {
  console.error(errors.join('\n'));
  await browser.close();
  process.exit(1);
}

console.log(
  result.changed
    ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
    : `${state}.png unchanged (sha256 ${result.sha256})`,
);

await browser.close();
