import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The event form's recorder (FR-42a/FR-42b, and the event-periods design): one capture per state, at
 * the set's frame - 1440 x 900, deviceScaleFactor 1, `body` full page, as the archived cuts were. The
 * preview dialog is the one state that is not the page: it is captured as the dialog itself, in the
 * idiom the set's headcount and import dialog states already use.
 *
 * Each state is a standalone page emitted by `build-event-form.mjs`. The change note is per state; an
 * argument passed on the command line replaces the prefix so a round can say what moved.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

/*
 * FR-42b's event-form layout clause (owner, 2026-11-24): two columns, and the order inside the main
 * column is the contract. One prefix for every state, so the record says what moved once.
 */
const layout =
  'FR-42b event-form layout (owner 2026-11-24): the form is two columns - Identity with the period/cycle line directly beneath it and then the schedule in the wide main column, When and where in the 320 px right rail - replacing the single-column stack; the start date is one field and lives in the rail, so the schedule no longer repeats it';

const states = [
  {
    state: '10-event-create',
    note: `${layout}; the create form, weekly on MO/TH/FR, its cycle line under Identity`,
  },
  {
    state: '10-event-create-daily',
    note: `${layout}; daily with an interval of 3 ("Every 3 days"), its cycle line under Identity`,
  },
  {
    state: '10-event-create-monthly',
    note: `${layout}; monthly on the day, the last Saturday drawn`,
  },
  {
    state: '10-event-create-period',
    note: 'the settled Monday-start calendar (524a52c): the period mode\'s first arm resolves Communion Week, cycle December 2026, from Mon 30 Nov to Sun 6 Dec 2026 - seven dates, the provenance line "Communion Week · 30 Nov - 6 Dec 2026", the rule sentence and the range re-stated; the audiences, frequency and controls are unchanged',
  },
  {
    state: '10-event-create-no-match',
    note: `${layout}; the empty intersection keeps its warning, 0 at every date`,
  },
  {
    state: '16-event-edit',
    note: `${layout}; the edit of a rule with no history`,
  },
  {
    state: '17-event-edit-locked',
    note: `${layout}; the locked edit keeps its cause notice and inert builder, and its preview control stays available`,
  },
  {
    state: '18-event-create-standalone',
    note: `${layout}; the standalone create's date rows stay the input and move into the main column, its cycle line reading "Does not repeat"`,
  },
  {
    state: '19-event-edit-standalone',
    note: `${layout}; the standalone edit`,
  },
  {
    state: '20-event-preview-dialog',
    note: 'the preview dialog, open over the create form: the nine resolved dates with their intersection counts, read from the scheduler preview when the dialog opens (FR-42b, AC-63a)',
    dialog: 'preview-dialog',
  },
  {
    state: '21-event-create-period-recurring',
    note: 'the settled Monday-start calendar (524a52c): Miracle Sunday as the Sunday of Communion Week, monthly, anchored at 30 Nov 2026 - the rail caption, the rule sentence and the resolved preview now name 6 Dec 2026, 3 Jan and 7 Feb 2027 (was 27 Dec, 31 Jan and 28 Feb); the cycle line, the frequency and the day control are unchanged',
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

  // The native date and time inputs render in the OS's regional format (as the archived cuts did);
  // the preview dialog is where the drawing formats its own dates, and it follows the shell's
  // `Day Month Year` preference.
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
