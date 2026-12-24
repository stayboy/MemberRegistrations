/*
 * The archived event detail's recorder (owner, 2026-12-24, Q5): `14` re-cut to the read-only row
 * matrix - the date as the row's navigation and a trailing menu carrying only the two read-only
 * panels - and, with the re-cut, brought onto the set's frame. The image this replaces was
 * 1480 x 1483, one of the six states that predate the 1440 x 900 standard.
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const state = '14-event-detail-archived';
const note =
  're-cut 2026-12-24 (owner row-affordance ruling, Q5): the occurrence rows drop the inline View rows run - the date is now the row’s navigation to the attendance rows - and take the trailing row menu with the two read-only entries only (Sub-activities, Media), because an archived event is read-only and offers no opening or Cancel verb; the frame moves from the legacy 1480 x 1483 to the set’s 1440 x 900 with no content change above the grid';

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

const result = await recordMock({
  set,
  state,
  note,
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
