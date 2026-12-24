/*
 * The occurrence-media states (round occurrence-media-portal, 2026-12-23).
 *
 * Page states are captured whole - `body`, full page - the way 02, 13, 14 and 27 are, so a re-cut
 * can be stacked against its archived PNG. Dialog states are captured at the design frame
 * (1440 x 900) with the page behind them, because their scrim is fixed: the dialog the officer sees
 * over the occurrence is the drawing.
 *
 * Run: node mockups/v2-events/capture-occurrence-media.mjs [state-prefix ...]
 *      `... 02-event-detail "its change note"`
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
    '02-event-detail',
    'page',
    're-cut 2026-12-23 in round occurrence-media-portal: the occurrence rows gain the new surface’s entry points - Sub-activities and Media on every date, Void opening on an opened one, the separate Opened · time marker beside Held (the FR-4b marker, never a close) and no Cancel-free row - with the panel caption naming what each verb does; the shell becomes the set’s mock-shell.mjs one (Notifications is a top-level section)',
  ],
  [
    '38-occurrence-surfaces',
    'page',
    'new 2026-12-23 (round occurrence-media-portal; spec Q4, Q5, Q6, Q8, Q21): the active Sunday Evening Service detail - today Sun 13 Dec 2026 - with the occurrence row’s verbs drawn: Mark opened on today’s date only, Scheduled open on the future one, Void opening on the opened 6 Dec row, Sub-activities and Media on every row, and the separate Opened · 17:31 marker beside Held; the 20 Dec row carries the opening it was given (Opening set · 17:30)',
  ],
  [
    '39-mark-opened',
    'viewport',
    'new 2026-12-23 (spec Q4, Q22): the Mark opened confirmation over the occurrence - occurrence/date/venue, the server-computed projected reach (128 of 150, email 97, WhatsApp 54, SMS 128, inbox 128, counts only and no member list), the frozen template that sends it, and the append-only fact the marker records',
  ],
  [
    '40-mark-opened-acknowledgement',
    'viewport',
    'new 2026-12-23 (spec Q22): the same dialog above sms_confirm_threshold - 128 SMS reach against the church’s 100 - so the typed acknowledgement is required: Type 128 to confirm, its hint, and Mark opened unavailable until a count is typed',
  ],
  [
    '41-mark-opened-no-notice',
    'viewport',
    'new 2026-12-23 (spec Q9, Q22): the “no trigger notice will send” state - no plan in force, so the opening is still recorded, every channel reads 0, the footer’s verb becomes Record the opening, and the copy says a later plan never sends it retroactively',
  ],
  [
    '42-scheduled-open',
    'viewport',
    'new 2026-12-23 (spec Q4 delta): the scheduled opening - date and time empty by rule (there is no default and no automatic schedule) in the event’s timezone, the copy that the tick fires it at the set instant and never before, the officer in charge, and the existing 20 Dec 17:30 schedule with its Clear schedule verb',
  ],
  [
    '43-void-opening',
    'viewport',
    'new 2026-12-23 (spec Q5): voiding the 6 Dec opening - the opened fact’s actor and instant, the required reason, and the effect copy: a pending trigger is suppressed, a sent notice cannot be unsent, both facts remain and no second automatic notice is sent',
  ],
  [
    '44-sub-activities',
    'page',
    'new 2026-12-23 (spec Q6): one occurrence’s sub-activities panel - Bible study 18:00-19:00 Scheduled and Sermon 19:00 Cancelled with its reason, the venue shown as inherited rather than owned, the Add sub-activity verb, and the note that no automatic notice tells members of a move or a cancellation',
  ],
  [
    '45-sub-activity-dialog',
    'viewport',
    'new 2026-12-23 (spec Q6, Q7): the add/edit sub-activity dialog - short required name, required start, optional end, the inherited venue read-only, and the tick copy (activity_start within 15 minutes; nothing after the start; a retime or cancel before it moves or stops the pending notice; no automatic change notice)',
  ],
  [
    '46-sub-activity-cancel',
    'viewport',
    'new 2026-12-23 (spec Q7): the cancel confirmation - cancelled and never deleted, the optional reason kept on the history, its pending activity_start notice stopped if it has not fired, and no automatic notice to members',
  ],
  [
    '47-occurrence-media',
    'page',
    'new 2026-12-23 (spec Q8, Q16, Q18): the occurrence media panel - four items across draft, published and withdrawn with title, link or PDF type, the sub-activity scope, posted and visible-until instants and the revision, and the row verbs Post / Edit / Replace / Withdraw; the footnote states the one-shot media_posted and the 404 a withdrawal leaves',
  ],
  [
    '48-media-add',
    'viewport',
    'new 2026-12-23 (spec Q15, Q16, Q17): the add-item dialog - the HTTPS-link or PDF-upload choice, the link field, a short required title, the description with its 280-character count, the sub-activity scope, the optional visible-until, Copy to future occurrences with its own-token copy, and the shareable-by-link / no-member-personal-data warning',
  ],
  [
    '49-media-post',
    'viewport',
    'new 2026-12-23 (spec Q22): the Post confirmation for a draft PDF - occurrence and date, the projected reach per channel, the copy that the notice carries the title and the short link while WhatsApp carries the title alone and no file is attached on any channel, and the typed acknowledgement 128 SMS requires',
  ],
  [
    '50-media-post-no-notice',
    'viewport',
    'new 2026-12-23 (spec Q9): Post with the frozen revision carrying no media_posted content - the fact is recorded, every channel reads 0, nothing is queued, and the item is still visible at its link; Post stays available',
  ],
  [
    '51-media-withdraw',
    'viewport',
    'new 2026-12-23 (spec Q8, Q18): the withdraw dialog - the optional reason, the optional visible-until (a date keeps it live until then instead of stopping it now), and the effect copy: the link answers 404, the item leaves USSD and the member’s list, and the row and its revision are kept',
  ],
  [
    '53-occurrence-row-menu',
    'page',
    'new 2026-12-24 (owner ruling on the row affordance): the occurrence row menu drawn open on today’s date - Mark opened, Sub-activities, Media, the separator and the destructive Cancel - with the panel’s clip lifted so the card is whole, while every other row keeps its menu closed and its compact height',
  ],
  [
    '52-occurrence-readonly',
    'page',
    'new 2026-12-23 (spec Q21, Q8): a cancelled occurrence read-only - 20 Dec cancelled with its pending opening cleared, the banner giving the reason, and both panels drawn without a write verb and with a Read-only chip, stating that nothing is surfaced or deleted and that an archived event reads the same way',
  ],
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const only = process.argv.slice(2);
const noteOverride = only.length > 1 && only[1].length > 30 ? only[1] : null;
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
    note: state === '02-event-detail' && noteOverride !== null ? noteOverride : note,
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
