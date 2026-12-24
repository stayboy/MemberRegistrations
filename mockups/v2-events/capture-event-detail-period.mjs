import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The period event's detail recorder: the detail itself, and the preview dialog it opens. Two states,
 * two cuts, at the set's frame - 1440 x 900, deviceScaleFactor 1, `body` full page - except the
 * dialog, captured as the dialog itself, the way 20-event-preview-dialog and the set's other dialogs
 * are.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const states = [
  {
    state: '22-event-detail-period',
    note: 're-cut 2026-12-24 (owner row-affordance ruling, Q6): the date rows take the settled affordance - the date is the row navigation and each row carries the trailing menu with the active matrix (Scheduled open on the two future dates, Sub-activities, Media, then Cancel; no opening verb on the past unopened 6 Dec row) - while the period provenance line, the rule panel and the 12-expected counts are unchanged',
  },
  {
    state: '23-event-detail-period-preview',
    note: 'the same preview dialog re-stated to the settled Monday-start calendar (524a52c): its context line names 6 Dec 2026, 3 Jan and 7 Feb 2027 and the three stored occurrences follow; no control moved',
    dialog: 'detail-preview-dialog',
  },
];

const override = process.argv.slice(2).join(' ').trim();
const browser = await chromium.launch();

for (const { state, note, dialog } of states) {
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
      if (dialog === undefined) {
        await page.locator('body').screenshot({ path: file, fullPage: true });
        return;
      }
      await page.locator(`#${dialog}`).screenshot({ path: file });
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
