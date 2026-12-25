/*
 * The event-detail states' recorder (round occurrence-media-portal, re-cut 2026-12-24).
 *
 * Page states are captured whole - `body`, full page - and dialog states at the design frame
 * (1440 x 900, deviceScaleFactor 1), so a re-cut can be stacked against its archived PNG. Each state's
 * note is the change the owner's review asked for; the recorder archives the superseded image and
 * appends the note to history.json.
 *
 * The four hand-written extras keep their own recorders (`capture-archived-detail.mjs`,
 * `capture-event-detail-draft.mjs`, `capture-event-detail-period.mjs`, `capture-publish-states.mjs`);
 * this one covers the rest. Run: node mockups/v2-events/capture-occurrence-media.mjs [state-prefix ...]
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const LAYOUT =
  're-cut 2026-12-24 (owner mock review): the detail takes the two-column shape - the four summary cards and the Notifications card move into a 320 px right rail beside the main column, the description moves up under the title, and Recurrence becomes a tab (Occurrences · Sub-activities · Media · Recurrence) with the occurrences tab selected';

const states = [
  ['02-event-detail', 'page', `${LAYOUT}; the four occurrence rows take the tab strip and the compact headcount line, and the recurrence versions and exceptions render in the Recurrence tab`],
  ['27-cancel-occurrence', 'viewport', `${LAYOUT}; the cancel dialog is unchanged and stands over the new page`],
  ['13-event-detail-draft', 'page', `${LAYOUT}; the draft matrix and the disabled Cancel’s reason are unchanged, and the offerings move to the rail as a compact list`],
  ['13b-event-detail-offerings-empty', 'page', `${LAYOUT}; the rail’s offerings card is drawn in its empty state`],
  ['13c-attach-offering-picker', 'page', `${LAYOUT}; the attach-offering picker stands over the draft page`],
  ['14-event-detail-archived', 'page', `${LAYOUT}; the archived banner, the read-only matrix and the read-only Recurrence tab are unchanged`],
  ['22-event-detail-period', 'page', `${LAYOUT}; the period provenance stays under the title and the period rule renders in the Recurrence tab, with its own Start / Expected / Attendance columns`],
  ['38-occurrence-surfaces', 'page', `${LAYOUT}; the compact headcount line, the date link and the trailing menu are the settled row`],
  ['39-mark-opened', 'viewport', `${LAYOUT}; the Mark opened confirmation - the notice-sending state - is unchanged over the new page`],
  ['40-mark-opened-acknowledgement', 'viewport', `${LAYOUT}; the typed-acknowledgement state is unchanged over the new page`],
  ['41-mark-opened-no-notice', 'viewport', `${LAYOUT}; 41 is re-written so it cannot be mistaken for 39: the title is Record the opening, a warning MessageBar says no plan is in force and no trigger notice will send, the zeroed channel table is gone, and the primary verb is Record opening`],
  ['42-scheduled-open', 'viewport', `${LAYOUT}; the scheduled-opening dialog is unchanged over the new page`],
  ['43-void-opening', 'viewport', `${LAYOUT}; the void-opening dialog is unchanged over the new page`],
  ['44-sub-activities', 'page', `${LAYOUT}; the Sub-activities tab is selected and carries the occurrence-scoped list with its add/edit/cancel verbs`],
  ['45-sub-activity-dialog', 'viewport', `${LAYOUT}; the add/edit sub-activity dialog stands over the selected Sub-activities tab`],
  ['46-sub-activity-cancel', 'viewport', `${LAYOUT}; the cancel confirmation stands over the selected Sub-activities tab`],
  ['47-occurrence-media', 'page', `${LAYOUT}; the Media tab is selected, after Sub-activities, and its statuses read Draft / Live / Ended with the verb Stop sharing`],
  ['48-media-add', 'viewport', `${LAYOUT}; the add-media dialog is compact - the link and PDF choice, a PDF dropzone, title, description with its count, scope, visible-until, Copy to future occurrences and the shareable-by-link warning`],
  ['49-media-post', 'viewport', 're-cut 2026-12-25 (alphanumeric short-code amendment, spec b5a4411): the hint names the settled 10-character Crockford base32 link bit.ly/9c1e4a7b2d — host and path — in email, SMS, inbox and the USSD body, keeps the absolute https:// form noted for email and SMS, and keeps WhatsApp title-only with no file attached; the dialog is otherwise the 2026-12-24 cut’s'],
  ['50-media-post-no-notice', 'viewport', 're-cut 2026-12-25 (alphanumeric short-code amendment, spec b5a4411): the hint names the 10-character link bit.ly/9c1e4a7b2d with the https:// form in email and SMS, beside the frozen revision that carries no media_posted content; the dialog is otherwise the 2026-12-24 cut’s'],
  ['51-media-withdraw', 'viewport', `${LAYOUT}; Withdraw becomes Stop sharing: the title, the primary verb and the copy (removed from member views at once, the link answers 404, the item and its history stay), with the status chip Ended`],
  ['52-occurrence-readonly', 'page', `${LAYOUT}; the cancelled occurrence shows the read-only Sub-activities and Media tab states with no write verb`],
  ['53-occurrence-row-menu', 'page', `${LAYOUT}; the row menu opens downward from today’s pressed trigger with the Cancel verb last`],
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const only = process.argv.slice(2);
const selected = only.length === 0 ? states : states.filter(([state]) => only.some((p) => state.startsWith(p)));
if (selected.length === 0) {
  console.error(`no state matches ${only.join(', ')}`);
  await browser.close();
  process.exit(1);
}

const captured = [];
for (const [state, frame, note] of selected) {
  const html = readFileSync(join(here, `${state}.html`), 'utf8');
  const { failures } = checkShell(html);
  if (failures.length > 0) {
    console.error(`${set}/${state}.html: the shell is incomplete`);
    for (const failure of failures) console.error(`  ${failure}`);
    await browser.close();
    process.exit(1);
  }

  const errors = [];
  page.removeAllListeners('pageerror');
  page.removeAllListeners('console');
  page.on('pageerror', (error) => errors.push(`${state}: page error: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${state}: console error: ${message.text()}`);
  });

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
      if (frame === 'viewport') await page.screenshot({ path: file });
      else await page.locator('body').screenshot({ path: file, fullPage: true });
    },
  });
  captured.push([state, result]);
  if (errors.length > 0) {
    console.error(errors.join('\n'));
    await browser.close();
    process.exit(1);
  }
}

await browser.close();
for (const [state, result] of captured) {
  console.log(
    result.changed
      ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
      : `${state}.png unchanged (sha256 ${result.sha256})`,
  );
}
