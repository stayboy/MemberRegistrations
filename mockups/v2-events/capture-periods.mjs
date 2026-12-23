import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The named-period catalogue admin's recorder: the list, and its edit dialog. Two states, two cuts,
 * at the set's frame - 1440 x 900, deviceScaleFactor 1, `body` full page.
 *
 * `25` is captured as the page rather than as the dialog alone, unlike the set's preview dialogs
 * (`20`, `23`): the dialog is a state of the list - which row it came from, what the action row
 * offers - and a dialog-only crop would hide the surface it belongs to. A preview dialog is a view of
 * a rule that is drawn elsewhere on its page, so the dialog alone is the whole state there; an edit
 * dialog is not.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const states = [
  {
    state: '24-periods-list',
    note: 're-cut (owner ruling, 2026-11-25: it follows the events landing page): the bespoke catalogue panel retired - no "Periods / 3" panel head, no "Future events" count plus caption line and no text Actions trigger. The page head, 32 px filter row, act-table grid and 57 px rows now match 01/26 at y 80 / 160 / 208 with the thead at 209 and rows at 246 / 303 / 360; the count is the Events column link (3 -> #/events?period=communion-week, zero plain muted text) and the row\'s only action affordance is a kebab drawn open on the last row, holding Create event / Archive over the grid\'s whitespace. Definitions trimmed to the one sentence that fits two lines, keeping the Monday-start week and the closing first Sunday; the rule column keeps the ordinal tuple; 3 active and 3/0/0 events are unchanged',
  },
  {
    state: '25-period-edit-dialog',
    note: 'background re-cut with 24 (owner ruling, 2026-11-25): the list behind the scrim is now the events-landing-page grid with every kebab closed; the dialog itself is unchanged at 528 px (head 57, body 416, foot 55), and its definition field carries the trimmed sentence the list row now shows',
  },
];

/*
 * `node capture-periods.mjs` records both states; `node capture-periods.mjs 24-periods-list` records
 * one, so a single state can be re-cut without re-capturing its neighbours (a re-capture that lands on
 * a half-pixel offset would archive an image nobody changed). Any other argument is a change-note
 * override, as before.
 */
const args = process.argv.slice(2);
const only = args.find((argument) => states.some((entry) => entry.state === argument));
const override = args.filter((argument) => argument !== only).join(' ').trim();
const chosen = states.filter((entry) => only === undefined || entry.state === only);
const browser = await chromium.launch();

for (const { state, note } of chosen) {
  const source = `${state}.html`;
  const html = readFileSync(join(here, source), 'utf8');
  const { failures } = checkShell(html);
  if (failures.length > 0) {
    console.error(`${set}/${source}: the shell is incomplete`);
    for (const failure of failures) console.error(`  ${failure}`);
    await browser.close();
    process.exit(1);
  }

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
}

await browser.close();
