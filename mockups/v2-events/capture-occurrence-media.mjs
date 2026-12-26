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
  ['47-occurrence-media', 'page', `re-cut 2026-12-25 (owner mock feedback): the row verbs move into each row’s trailing menu (\`More actions for <title>\`) and the Verified access column becomes a read-only badge - Allowed / Off / read-only - with no inline checkbox; the shareable-by-link warning and the Event access code panel in its not-issued state stay`],
  ['48-media-add', 'viewport', `re-cut 2026-12-25 (owner mock feedback): the page behind draws the menu-only media table; the add dialog keeps its Allow verified anonymous access control, off by default`],
  ['49-media-post', 'viewport', 're-cut 2026-12-25 (verified anonymous access): the dialog closes with the flag\'s state for this item - off, so the event access code will not list it while its link stays open to anyone holding it; the page behind is the menu-only media table'],
  ['50-media-post-no-notice', 'viewport', 're-cut 2026-12-25 (verified anonymous access): the no-notice dialog carries the same flag line - off, so the code does not list the item and its link is unchanged; the page behind is the menu-only media table'],
  ['51-media-withdraw', 'viewport', `re-cut 2026-12-25 (owner mock feedback): the page behind draws the menu-only media table; the dialog is unchanged - Withdraw becomes Stop sharing, the optional reason and visible-until, and the copy that the link answers 404, the item leaves USSD and the member’s list, and the row and its revision are kept`],
  ['52-occurrence-readonly', 'page', `re-cut 2026-12-25 (owner mock feedback): the cancelled occurrence keeps its reason banner and both read-only panels, its occurrence kebabs now draw the component’s own surface, and the Media tab carries no row menu and a read-only Verified access column - nothing surfaced, nothing deleted`],
  ['53-occurrence-row-menu', 'page', `re-cut 2026-12-25 (owner mock feedback, knock-on): the row menu now draws the component's own surface - \`OCC_ROW_CSS\` reaches the page, so the kebab, the open menu's card and the row's owner tint are the built ones; the items are unchanged`],
  ['54-media-verified-allowed', 'page', 're-cut 2026-12-25 (owner answer 56 A): the active panel names the code by its hint `48***1` and explains that redemptions count successful code entries, not people; the Allowed badges and the menu-only rows are the previous cut’s'],
  ['55-event-access-code-issued', 'viewport', 're-cut 2026-12-25 (owner answer 56 A): the show-once plaintext is `482911` so its hint `48***1` matches the list and the panel, and the copy names the stored hint beside the hash; the page behind follows the panel’s hint'],
  ['56-event-access-code-list', 'viewport', 're-cut 2026-12-25 (owner answer 56 A): the Event code column carries each row’s hint - `48***1`, `73***6`, `21***9` - with the hint explained (first two digits, three masked, last digit; a pre-hint row reads `******`), and Redemptions is explained as successful code entries, not unique people'],
  ['57-media-edit', 'viewport', 'new state (owner mock feedback): the Edit media dialog for a live item - its fields plus a Verified access group with the Allow verified anonymous access checkbox on and the shareable-by-link warning; the row behind carries the Allowed badge'],
  ['58-media-row-menu', 'page', 'new state (owner mock feedback): the media row’s trailing menu drawn open - Edit media…, Replace…, the separator and Stop sharing - with no inline verbs on any row'],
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
