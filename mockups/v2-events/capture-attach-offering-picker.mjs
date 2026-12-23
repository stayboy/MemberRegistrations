import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The Attach offering picker over the draft detail (round `event-detail-offerings-attach`): the
 * build's Dialog as `AttachOfferingDialog` draws it - the title, one required Offering dropdown, its
 * hint, Cancel and a primary verb disabled until a definition is chosen - opened over state 13, so
 * the two definitions the event already carries are absent from the list and the third, whose terms
 * ended, is disabled with its date.
 *
 * Captured at the design frame - 1440 x 900, deviceScaleFactor 1, the viewport rather than the whole
 * page: a modal is a viewport state, and a full-page capture of a fixed scrim and a centred dialog
 * stitches the dimmed frame onto an undimmed page (state 27 has that artifact).
 */
const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const state = '13c-attach-offering-picker';
const note =
  'new state: the Attach offering picker open over the draft detail - the title, the required Offering dropdown drawn open with the three definitions the event does not already carry (Sunday offering and Building fund are filtered out because they are attached), one of them Harvest appeal greyed with the line Terms ended 3 Nov 2026 so a past-terms definition cannot be chosen, the field hint, Cancel, and the primary verb disabled until a selection; the page behind is state 13 v9 with its Actions menu closed';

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
    await page.screenshot({ path: file });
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
