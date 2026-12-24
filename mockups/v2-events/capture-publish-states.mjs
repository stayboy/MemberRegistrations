/*
 * The publish door's states - the draft detail with one delta each (round publish-opening-ui).
 *
 * The dialogs are captured at the design frame's viewport (1440 x 900) because their scrim and
 * dialog are fixed: a full-page capture of a fixed overlay shows a long undimmed page under it, and
 * the drawing is what the officer sees while the dialog is open. The three detail states capture the
 * whole page, as the set's other detail states do.
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const states = [
  [
    '28-publish-pick-dialog',
    're-cut 2026-12-24 (owner row-affordance ruling, Q4 - the page behind, and the active matrix on 30/31): the occurrence rows take the trailing row menu with the date as navigation, so the draft states keep the draft matrix (Sub-activities, Media, Cancel disabled with its reason under the panel) and the two active states carry Scheduled open on each future row; nothing in the dialog itself moved. viewport',
    're-cut 2026-12-16 (owner ruling on the publishing verb): the event detail’s verb is **Publish**, not Activate - new 2026-12-16 (round publish-opening-ui; AC-56/AC-62, grill Q3/Q4): the `422 template_ambiguous` door over the draft Sunday Evening Service detail - a Fluent Dropdown drawn open with the two offerable matches (Sunday announcement \u00b7 r8 \u00b7 ready, Evening welcome \u00b7 r3 \u00b7 ready), no default selection, so Publish stays unavailable; the hint names the three match refusals the pick resolves and the facts line names the event\'s own audience (128 of 150, Email 97, WhatsApp 54, SMS 128, Inbox 128). The detail beneath is the draft',
  ],
  [
    '29-publish-acknowledgement',
    're-cut 2026-12-24 (owner row-affordance ruling, Q4 - the page behind, and the active matrix on 30/31): the occurrence rows take the trailing row menu with the date as navigation, so the draft states keep the draft matrix (Sub-activities, Media, Cancel disabled with its reason under the panel) and the two active states carry Scheduled open on each future row; nothing in the dialog itself moved. viewport',
    're-cut 2026-12-16 (owner ruling on the publishing verb): the event detail’s verb is **Publish**, not Activate - new 2026-12-16 (round publish-opening-ui; AC-56/AC-62, grill Q6): the `422 acknowledgement_required` door, reframed so the typed number reads as an arbitrary confirmation token - the field is labelled Type 128 to confirm and its help line says It\'s an arbitrary check that you\'ve read the reach — not a figure to work out - and it shows the API\'s own sentence (This act reaches 128 SMS messages, above the 100 the church confirms; carry an acknowledgement), an empty typed-count field with its hint, and Publish unavailable until a count is typed. The event stays a draft, so the detail beneath is the draft',
  ],
  [
    '30-publish-held',
    're-cut 2026-12-24 (owner row-affordance ruling, Q4 - the page behind, and the active matrix on 30/31): the occurrence rows take the trailing row menu with the date as navigation, so the draft states keep the draft matrix (Sub-activities, Media, Cancel disabled with its reason under the panel) and the two active states carry Scheduled open on each future row; nothing in the dialog itself moved. page',
    're-cut 2026-12-16 (owner ruling on the publishing verb): the event detail’s verb is **Publish**, not Activate - new 2026-12-16 (round publish-opening-ui; AC-56/AC-62, grill Q8): active with `openedPlan: null` - the event is published (Status Active, Publish gone, Archive offered) and the warning MessageBar carries the shared coverage sentence Held - the cadence is too coarse for a starts slot, naming that nothing is in force and nothing was sent; the Notifications card reads Held with the same reason and keeps its one Open plan control',
  ],
  [
    '31-publish-opened',
    're-cut 2026-12-24 (owner row-affordance ruling, Q4 - the page behind, and the active matrix on 30/31): the occurrence rows take the trailing row menu with the date as navigation, so the draft states keep the draft matrix (Sub-activities, Media, Cancel disabled with its reason under the panel) and the two active states carry Scheduled open on each future row; nothing in the dialog itself moved. page',
    're-cut 2026-12-16 (owner ruling on the publishing verb): the event detail’s verb is **Publish**, not Activate - new 2026-12-16 (round publish-opening-ui; AC-56/AC-62, grill Q9): the happy path after the verb - a success MessageBar naming the four openedPlan facts (Sunday announcement \u00b7 r8, plan revision r1, 7 instances, 128 SMS messages) with Open plan, and the Notifications card reading Covered, in force since 2 Dec 2026 10:05, next send 5 Dec 2026 09:00, Sunday announcement r8 frozen, plan r1',
  ],
  [
    '32-publish-refused',
    're-cut 2026-12-24 (owner row-affordance ruling, Q4 - the page behind, and the active matrix on 30/31): the occurrence rows take the trailing row menu with the date as navigation, so the draft states keep the draft matrix (Sub-activities, Media, Cancel disabled with its reason under the panel) and the two active states carry Scheduled open on each future row; nothing in the dialog itself moved. page',
    're-cut 2026-12-16 (owner ruling on the publishing verb): the event detail’s verb is **Publish**, not Activate - new 2026-12-16 (round publish-opening-ui; AC-56/AC-62, grill Q5): the `422 no_matching_template` refusal over the draft detail - an error MessageBar titled with the code\'s own sentence (No template matches this event), the fact that the event stays a draft, and the repair pointer to Templates where the Applies to is authored; the page beneath is unchanged and Publish remains offered',
  ],
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const only = process.argv.slice(2);
const selected = only.length === 0 ? states : states.filter(([state]) => only.some((p) => state.startsWith(p)));
if (selected.length === 0) {
  console.error(`no state matches ${only.join(', ')}`);
  process.exit(1);
}

const captured = [];
for (const [state, frame, note] of selected) {
  const html = readFileSync(join(here, `${state}.html`), 'utf8');
  const { failures } = checkShell(html);
  if (failures.length > 0) {
    console.error(`${set}/${state}.html: the shell is incomplete`);
    for (const failure of failures) console.error(`  ${failure}`);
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
