import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The draft event detail's recorder. The state is captured at the set's design frame - 1440 x 900,
 * deviceScaleFactor 1, `body` full page - so a tall page is captured whole rather than clipped.
 *
 * The 2026-12-08 v7 cut keeps v6's two-column body - occurrences then the Recurrence | Active
 * offerings pair in the main column, the summary facts and the Notifications card in a 320 px rail -
 * and changes the books: the occurrence grid adopts the landing table's row grammar (sentence-case
 * 12 px headers, 45 px one-line rows, the trailing three-dot menu), Recurrence becomes one grid with
 * a count banner and the 27 Dec cancellation as a pilled exception row, and Active offerings gains
 * the Attach offering verb in its head. Nothing above the grid and nothing in the rail moves.
 *
 * The v8 cut fixed that cut's arithmetic: a cancelled date is not generated, so 27 Dec leaves the
 * occurrence grid, which now holds three rows (6, 13 and 20 Dec), and the head meta, the rail count
 * and the facts card all say three.
 *
 * The v9 cut attaches the offerings the panel used to be empty for (round
 * `event-detail-offerings-attach`): the exception row states its reason where it used to say the
 * date is skipped, and it carries the build's trailing Remove; the offerings panel becomes the
 * build's six-column list with one expired attachment; the identity count and the rail fact follow
 * the same array.
 */
const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const state = '13-event-detail-draft';
const note =
  'the exception row carries its reason (Venue flooded) in place of "this date is skipped", which the Cancelled pill already says, and gains the build\'s trailing Remove in the grid\'s fifth cell under a Date header (the rule is no longer headed From); Active offerings gains the build\'s two attached rows - Sunday offering (Tithe, GHS, 31 Dec 2026, terms 2) and Building fund (Building, GHS, 31 Oct 2026, terms 1) badged Expired - so the identity count reads 2 (Sunday offering - Building fund) and the rail 2 attached to this event; the shell and the rest of the page are unchanged';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

const html = readFileSync(join(here, `${state}.html`), 'utf8');
const { failures } = checkShell(html);
if (failures.length > 0) {
  console.error(`${set}/${state}.html: the shell is incomplete`);
  for (const failure of failures) console.error(`  ${failure}`);
  await browser.close();
  process.exit(1);
}

await page.goto(pathToFileURL(join(here, `${state}.html`)).href, { waitUntil: 'load' });
await page.evaluate(async () => {
  await document.fonts.ready;
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
});

const override = process.argv.slice(2).join(' ').trim();
const result = await recordMock({
  set,
  state,
  note: override || note,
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
