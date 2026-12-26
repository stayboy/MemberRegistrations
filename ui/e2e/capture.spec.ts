import { Buffer } from 'node:buffer';
import { join } from 'node:path';
import type { Page } from 'playwright/test';
import { BASELINE_DIR, openScreen, settlePaint } from './capture-shared';
import { expect, seedSession, seedTheme, test } from './fixtures';

/**
 * Screenshot baseline for the live build. This file is deliberately excluded
 * from `ui:e2e`: it writes the committed images under `e2e/baseline/` instead of
 * asserting, and it is run with `npm run ui:capture` when a screen changes.
 * The asserting twin is `capture-verify.spec.ts`: run it after shooting
 * (from `ui/`, `npx playwright test --config playwright.verify.config.ts`)
 * to pixel-compare the same screens against these committed baselines.
 *
 * Every name, viewport and route is mirrored in `e2e/baseline/README.md`.
 */
async function capture(page: Page, name: string): Promise<void> {
  await settlePaint(page);
  await page.screenshot({
    path: join(BASELINE_DIR, `${name}.png`),
    animations: 'disabled',
    caret: 'hide',
  });
}

/**
 * The create form's period arm: Repeats on (the builder renders only then), the
 * named period chosen, and the resolved-dates summary settled. The fixture's
 * preview resolves no occurrences, so its empty line is the settled summary.
 */
async function chooseNamedPeriod(page: Page, name: string): Promise<void> {
  await page.getByRole('switch', { name: 'Repeats' }).click();
  await page.getByRole('combobox', { name: 'Named period' }).click();
  await page.getByRole('option', { name }).click();
  await expect(page.getByLabel(/^Cycle month/)).toBeVisible();
  await expect(page.getByText('No dates resolve in the next 90 days')).toBeVisible();
}

/**
 * The create form's rule arm: Repeats on, the cadence chosen, and the preview
 * settled on the cadence's own body. The stub resolves no occurrences for a
 * rule, so its empty line is the settled summary.
 */
async function chooseCadence(page: Page, label: string, rruleMarker: string): Promise<void> {
  await page.getByRole('switch', { name: 'Repeats' }).click();
  const settled = page.waitForResponse(
    (response) =>
      response.url().includes('/v1/events/preview') &&
      (response.request().postData() ?? '').includes(rruleMarker),
  );
  await page.getByRole('combobox', { name: 'Repeats' }).click();
  await page.getByRole('option', { name: label }).click();
  await settled;
  await expect(page.getByText('No dates resolve in the next 90 days')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await seedSession(page);
});

// --- Shell -----------------------------------------------------------------

test('shell light', async ({ page }) => {
  await openScreen(page, '/members', { width: 1440, height: 900 });
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Members' })).toBeVisible();
  await capture(page, 'shell-light');
});

test('shell dark', async ({ page }) => {
  await openScreen(page, '/members', { width: 1440, height: 900, scheme: 'dark' });
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Members' })).toBeVisible();
  await capture(page, 'shell-dark');
});

test('shell collapsed', async ({ page }) => {
  await openScreen(page, '/members', { width: 1440, height: 900, collapsed: true });
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await capture(page, 'shell-collapsed');
});

test('shell mobile', async ({ page }) => {
  await openScreen(page, '/members', { width: 390, height: 844, collapsed: true });
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sections' })).toBeVisible();
  await capture(page, 'shell-mobile');
});

test('shell meadow accent', async ({ page }) => {
  await openScreen(page, '/members', { width: 1440, height: 900, accent: 'meadow' });
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Members' })).toBeVisible();
  await capture(page, 'shell-meadow');
});

// --- Members ---------------------------------------------------------------

test('members list', async ({ page }) => {
  await openScreen(page, '/members', { width: 1440, height: 900 });
  await expect(page.getByRole('table', { name: 'Members' })).toBeVisible();
  await capture(page, 'members-list');
});

test('member detail', async ({ page }) => {
  await openScreen(page, '/members/M-1001', { width: 1440, height: 900 });
  await expect(
    page.getByRole('heading', { level: 1, name: 'Kwame Asante (Male, 41y)' }),
  ).toBeVisible();
  await expect(page.getByRole('tablist', { name: 'Member record sections' })).toBeVisible();
  // The member-detail mock shows the household-coverage surface.
  await page.getByRole('tab', { name: 'Welfare & Services' }).click();
  await expect(page.getByText('POL-0001')).toBeVisible();
  await capture(page, 'member-detail');
});

test('member detail overview', async ({ page }) => {
  await openScreen(page, '/members/M-1001', { width: 1440, height: 1240 });
  await expect(
    page.getByRole('heading', { level: 1, name: 'Kwame Asante (Male, 41y)' }),
  ).toBeVisible();
  await capture(page, 'member-detail-overview');
});

test('member detail overview empty', async ({ page }) => {
  await openScreen(page, '/members/M-1002', { width: 1440, height: 990 });
  await expect(page.getByRole('heading', { level: 1, name: 'Ama Mensah' })).toBeVisible();
  await capture(page, 'member-detail-overview-empty');
});

test('member detail overview narrow', async ({ page }) => {
  await openScreen(page, '/members/M-1001', { width: 860, height: 1695 });
  await expect(
    page.getByRole('heading', { level: 1, name: 'Kwame Asante (Male, 41y)' }),
  ).toBeVisible();
  await capture(page, 'member-detail-overview-narrow');
});

test('member detail verified', async ({ page }) => {
  await openScreen(page, '/members/M-1010', { width: 1440, height: 900 });
  await expect(
    page.getByRole('heading', { level: 1, name: 'Akosua Boateng (Female, 37y)' }),
  ).toBeVisible();
  // MR-34/AC-MR46: the newest proof names the badge; the title lists every proof.
  const badge = page.getByTestId('member-verified');
  await expect(badge).toHaveAccessibleName('Verified · Officer · Jan 4, 2026');
  await capture(page, 'member-detail-verified');
});

test('add member', async ({ page }) => {
  await openScreen(page, '/members/new', { width: 1440, height: 1123 });
  await expect(page.getByRole('heading', { level: 1, name: 'Person and contact' })).toBeVisible();
  await expect(page.getByLabel('Member number')).toBeVisible();
  await capture(page, 'member-add');
});

// --- Events and series -----------------------------------------------------

test('events list', async ({ page }) => {
  await openScreen(page, '/events', { width: 1440, height: 900 });
  await expect(page.getByRole('table', { name: 'Events' })).toBeVisible();
  await capture(page, 'events-list');
});

test('events new', async ({ page }) => {
  await openScreen(page, '/events/new', { width: 1440, height: 1123 });
  await expect(page.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
  await capture(page, 'events-new');
});

test('events new daily', async ({ page }) => {
  await openScreen(page, '/events/new', { width: 1440, height: 1148 });
  await expect(page.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
  await chooseCadence(page, 'Daily', 'FREQ=DAILY');
  await expect(page.getByLabel('Interval in days')).toHaveValue('1');
  await capture(page, 'events-new-daily');
});

test('events new monthly', async ({ page }) => {
  await openScreen(page, '/events/new', { width: 1440, height: 1215 });
  await expect(page.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
  await chooseCadence(page, 'Monthly on the day', 'FREQ=MONTHLY;BYMONTHDAY');
  // The positional arm the drawing shows: first Saturday, not a day number. Wait
  // for its own preview body so the shot is the settled positional summary.
  const positional = page.waitForResponse(
    (response) =>
      response.url().includes('/v1/events/preview') &&
      (response.request().postData() ?? '').includes('BYSETPOS'),
  );
  await page.getByRole('radio', { name: 'On the first or last weekday of the month' }).click();
  await positional;
  await expect(page.getByRole('combobox', { name: 'Which one' })).toContainText('First');
  await expect(page.getByRole('combobox', { name: 'Weekday' })).toContainText('Saturday');
  await capture(page, 'events-new-monthly');
});

test('events new no match', async ({ page }) => {
  // The empty intersection: Everyone (96) plus the zero-member Visitors group.
  // The period still resolves its dates, so the warning - not an empty preview -
  // is what the shot records, and it is also the settled-preview gate.
  await openScreen(page, '/events/new', { width: 1440, height: 1237 });
  await expect(page.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
  await chooseNamedPeriod(page, 'Communion Week');
  await page.getByRole('combobox', { name: 'Audience' }).click();
  await page.getByRole('option', { name: 'Visitors - all of membership status visitor' }).click();
  await expect(page.getByText('No member matches every audience at these dates')).toBeVisible();
  await expect(page.getByText(/0 members on /)).toBeVisible();
  await capture(page, 'events-new-no-match');
});

test('events new period', async ({ page }) => {
  await openScreen(page, '/events/new', { width: 1440, height: 1176 });
  await expect(page.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
  await chooseNamedPeriod(page, 'Communion Week');
  // The one-cycle arm resolves its own week server-side. Wait for that body, not for the empty
  // line, which the previous preview body also renders - that race is what shot the old state.
  await page.waitForResponse(
    (response) =>
      response.url().includes('/v1/events/preview') &&
      (response.request().postData() ?? '').includes('"cycleMonth"'),
  );
  await expect(page.getByText(/7 dates ·/)).toBeVisible();
  await capture(page, 'events-new-period');
});

test('events new period monthly', async ({ page }) => {
  await openScreen(page, '/events/new', { width: 1440, height: 1242 });
  await expect(page.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
  await chooseNamedPeriod(page, 'Communion Week');
  await page.getByRole('radio', { name: 'Monthly' }).click();
  const group = page.getByRole('group', { name: /Days inside the period/ });
  await group.getByRole('button', { name: 'Tuesday' }).click();
  await group.getByRole('button', { name: 'Thursday' }).click();
  await expect(page.getByLabel(/^Cycle month/)).toHaveCount(0);
  // The monthly arm resolves one date per chosen day per cycle; wait for that body.
  await page.waitForResponse(
    (response) =>
      response.url().includes('/v1/events/preview') &&
      (response.request().postData() ?? '').includes('"frequency":"monthly"'),
  );
  await expect(page.getByText(/\d+ dates ·/)).toBeVisible();
  await capture(page, 'events-new-period-monthly');
});

test('events new period four days', async ({ page }) => {
  await openScreen(page, '/events/new', { width: 1440, height: 1259 });
  await expect(page.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
  await chooseNamedPeriod(page, 'Communion Week');
  await page.getByRole('radio', { name: 'Monthly' }).click();
  const group = page.getByRole('group', { name: /Days inside the period/ });
  for (const day of ['Monday', 'Tuesday', 'Thursday', 'Friday']) {
    await group.getByRole('button', { name: day }).click();
  }
  await page.waitForResponse(
    (response) =>
      response.url().includes('/v1/events/preview') &&
      (response.request().postData() ?? '').includes('"frequency":"monthly"'),
  );
  await expect(page.getByText(/Mondays, Tuesdays, Thursdays & Fridays/)).toBeVisible();
  await expect(page.getByText(/\d+ dates ·/)).toBeVisible();
  await capture(page, 'events-new-period-four-days');
});

test('event edit', async ({ page }) => {
  // FR-42b: the same form serves the edit route, with Event number and Members
  // tracking read-only.
  await openScreen(page, '/events/event-1/edit', { width: 1440, height: 1123 });
  await expect(page.getByRole('heading', { level: 1, name: 'Edit event' })).toBeVisible();
  await expect(page.getByLabel(/^Event number/)).toHaveAttribute('readonly', '');
  await expect(page.getByRole('switch', { name: 'Members tracking' })).toBeDisabled();
  await capture(page, 'event-edit');
});

test('event edit cycle', async ({ page }) => {
  // Drawing 16: a one-cycle period event offers one control - the Cycle month
  // picker - beside the range it resolves to and Preview dates, with no
  // frequency, day or per-date input. The fixture seeds the December cycle, all
  // of it ahead of the pinned today, so the guard is open.
  await openScreen(page, '/events/event-period-cycle/edit', { width: 1440, height: 1123 });
  await expect(page.getByRole('heading', { level: 1, name: 'Edit event' })).toBeVisible();
  await expect(page.getByLabel(/^Cycle month/)).toBeVisible();
  await expect(page.getByText(/^Resolves to 7 dates/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Preview dates' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Monthly' })).toHaveCount(0);
  await capture(page, 'event-edit-cycle');
});

test('event detail', async ({ page }) => {
  await openScreen(page, '/events/event-1', { width: 1440, height: 900 });
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday Service' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Event occurrences' })).toBeVisible();
  // AC-52: the notifications card sits under the identity (round
  // `notifications-plans-port`).
  await expect(page.getByTestId('plan-status-card')).toBeVisible();
  await capture(page, 'event-detail');
});

test('event detail occurrence surfaces', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await expect(page.getByRole('tab', { name: /^Occurrences 3/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('tab', { name: /^Sub-activities 2/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /^Media 3/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next 90' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await capture(page, 'event-detail-occurrences');
});

async function openMarkOpened(
  page: Page,
  gateway: { triggerPreview: 'ack' | 'reach' | 'no-notice' },
  mode: 'ack' | 'reach' | 'no-notice',
): Promise<ReturnType<Page['getByRole']>> {
  gateway.triggerPreview = mode;
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-04T12:00:00.000Z',
  });
  await page.getByRole('button', { name: 'More actions for Jan 4, 2026' }).click();
  await page.getByRole('menuitem', { name: 'Mark opened' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

test('event mark opened reach (39)', async ({ page, gateway }) => {
  const dialog = await openMarkOpened(page, gateway, 'reach');
  await expect(dialog.getByText(/members of this event's audience at this date/)).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: /Type .* to confirm/ })).toHaveCount(0);
  await capture(page, 'event-mark-opened-reach');
});

test('event mark opened acknowledgement (40)', async ({ page, gateway }) => {
  const dialog = await openMarkOpened(page, gateway, 'ack');
  await expect(dialog.getByRole('textbox', { name: 'Type 128 to confirm' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Mark opened' })).toBeDisabled();
  await capture(page, 'event-mark-opened-acknowledgement');
});

test('event record opening (41)', async ({ page, gateway }) => {
  const dialog = await openMarkOpened(page, gateway, 'no-notice');
  await expect(dialog.getByRole('heading', { name: /Record the opening/ })).toBeVisible();
  await expect(
    dialog.getByText(
      'No notification plan is in force for this event, so no trigger notice will send.',
    ),
  ).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Record opening' })).toBeVisible();
  await capture(page, 'event-record-opening');
});

test('event sub-activities', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Sub-activities/ }).click();
  await expect(
    page.getByRole('table', { name: 'Sub-activities of this occurrence' }),
  ).toBeVisible();
  await capture(page, 'event-sub-activities');
});

test('event media', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await expect(page.getByRole('table', { name: 'Occurrence media' })).toBeVisible();
  await capture(page, 'event-media');
});

test('event scheduled open', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('button', { name: 'More actions for Jan 18, 2026' }).click();
  await page.getByRole('menuitem', { name: 'Scheduled open' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Currently set:/)).toBeVisible();
  await capture(page, 'event-scheduled-open');
});

test('event void opening (43)', async ({ page, gateway }) => {
  gateway.openedOccurrence = true;
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('button', { name: 'More actions for Jan 4, 2026' }).click();
  await page.getByRole('menuitem', { name: 'Void opening' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/by officer-1/)).toBeVisible();
  await capture(page, 'event-void-opening');
});

test('event sub-activity dialog (45)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Sub-activities/ }).click();
  await page.getByRole('button', { name: 'Add sub-activity' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await capture(page, 'event-sub-activity-dialog');
});

test('event sub-activity cancel (46)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Sub-activities/ }).click();
  await page.getByRole('button', { name: 'Cancel Bible study' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await capture(page, 'event-sub-activity-cancel');
});

test('event media add dropzone (48)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await page.getByRole('button', { name: 'Add media' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('tab', { name: 'PDF upload' }).click();
  await expect(dialog.getByText(/Drop a PDF here/)).toBeVisible();
  await capture(page, 'event-media-add');
});

test('event media post live (49)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await page.getByRole('button', { name: 'More actions for Order of service' }).click();
  await page.getByRole('menuitem', { name: 'Post live…' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Type 128 to confirm' })).toBeVisible();
  await capture(page, 'event-media-post-live');
});

test('event media post live no notice (50)', async ({ page, gateway }) => {
  gateway.triggerPreview = 'no-notice';
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await page.getByRole('button', { name: 'More actions for Order of service' }).click();
  await page.getByRole('menuitem', { name: 'Post live…' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('No trigger notice will send.')).toBeVisible();
  await capture(page, 'event-media-post-no-notice');
});

test('event media stop sharing (51)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await page.getByRole('button', { name: 'More actions for Watch the service' }).click();
  await page.getByRole('menuitem', { name: 'Stop sharing' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await capture(page, 'event-media-stop-sharing');
});

test('event occurrence readonly (52)', async ({ page }) => {
  await openScreen(page, '/events/event-cancelled', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await expect(page.getByText(/This occurrence is cancelled/)).toBeVisible();
  await page.getByRole('tab', { name: /^Sub-activities/ }).click();
  await expect(page.getByText('Read-only', { exact: true })).toBeVisible();
  await capture(page, 'event-occurrence-readonly');
});

test('event occurrence row menu (53)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('button', { name: 'More actions for Jan 18, 2026' }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await capture(page, 'event-occurrence-row-menu');
});

test('event media verified allowed (54)', async ({ page, gateway }) => {
  gateway.mediaVerifiedAllowed = true;
  gateway.accessCodeHistory = true;
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-04T10:30:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  const table = page.getByRole('table', { name: 'Occurrence media' });
  await expect(table).toBeVisible();
  await expect(table.getByText('Allowed', { exact: true })).toHaveCount(2);
  await expect(table.getByText('Off', { exact: true })).toHaveCount(1);
  await expect(table.getByText('read-only', { exact: true })).toHaveCount(1);
  const panel = page.getByRole('region', { name: 'Event access code' });
  await expect(panel.getByText('48***1')).toBeVisible();
  await expect(panel.getByText(/37 is not 37 people/)).toBeVisible();
  await capture(page, 'event-media-verified-allowed');
});

test('event event access code issued (55)', async ({ page, gateway }) => {
  gateway.mediaVerifiedAllowed = true;
  gateway.accessCodeHistory = true;
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-04T10:30:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await page.getByRole('button', { name: 'Issue code' }).click();
  const issueDialog = page.getByRole('dialog', { name: 'Issue event access code' });
  await expect(issueDialog).toBeVisible();
  await expect(issueDialog.getByText('This supersedes the active code 48***1.')).toBeVisible();
  await issueDialog.getByRole('button', { name: 'Issue and supersede' }).click();
  const issued = page.getByRole('dialog', { name: 'Event access code issued' });
  await expect(issued).toBeVisible();
  await expect(issued.getByText('482911', { exact: true })).toBeVisible();
  await expect(issued.getByText(/Active from now until Jan 4, 2026, 11:00 AM\./)).toBeVisible();
  await capture(page, 'event-event-access-code-issued');
});

test('event event access code list (56)', async ({ page, gateway }) => {
  gateway.mediaVerifiedAllowed = true;
  gateway.accessCodeHistory = true;
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-04T10:30:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  const panel = page.getByRole('region', { name: 'Event access code' });
  await expect(panel.getByText('48***1')).toBeVisible();
  await panel.getByRole('button', { name: 'View all codes' }).click();
  const dialog = page.getByRole('dialog', { name: 'Event access codes' });
  await expect(dialog).toBeVisible();
  const table = dialog.getByRole('table', { name: 'Event access codes' });
  await expect(table.getByText('48***1')).toBeVisible();
  await expect(table.getByText('73***6')).toBeVisible();
  await expect(table.getByText('21***9')).toBeVisible();
  await expect(dialog.getByText(/Shared in the wrong group chat/)).toBeVisible();
  await capture(page, 'event-event-access-code-list');
});

test('event media edit (57)', async ({ page, gateway }) => {
  gateway.mediaVerifiedAllowed = true;
  gateway.accessCodeHistory = true;
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-04T10:30:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await page.getByRole('button', { name: 'More actions for Watch the evening service' }).click();
  await page.getByRole('menuitem', { name: 'Edit media…' }).click();
  const dialog = page.getByRole('dialog', { name: "Edit media 'Watch the evening service'" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('checkbox', { name: 'Allow verified anonymous access' }),
  ).toBeChecked();
  await expect(dialog.getByText(/stays shareable by anyone who holds its link/)).toBeVisible();
  await capture(page, 'event-media-edit');
});

test('event media row menu (58)', async ({ page, gateway }) => {
  gateway.mediaVerifiedAllowed = true;
  gateway.accessCodeHistory = true;
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-04T10:30:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await page.getByRole('button', { name: 'More actions for Watch the evening service' }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Edit media…' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Replace…' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Stop sharing' })).toBeVisible();
  await capture(page, 'event-media-row-menu');
});

test('attendance dialog', async ({ page }) => {
  await openScreen(page, '/events/event-1', { width: 1440, height: 900 });
  await page.getByRole('link', { name: 'View attendance rows for Jan 4, 2026' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('table', { name: 'Attendance rows' })).toBeVisible();
  await expect(dialog.getByText('Kwame Asante (Male, 41y)')).toBeVisible();
  await capture(page, 'event-attendance-dialog');
});

test('headcount dialog', async ({ page }) => {
  await openScreen(page, '/events/event-1', { width: 1440, height: 900 });
  await page.getByRole('button', { name: 'Record headcount' }).first().click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Record a headcount', { exact: false })).toBeVisible();
  await capture(page, 'event-headcount-dialog');
});

test('import panel', async ({ page }) => {
  await openScreen(page, '/events/event-1', { width: 1440, height: 900 });
  await page.getByRole('button', { name: 'Import' }).first().click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Selected occurrence', { exact: true })).toBeVisible();
  await capture(page, 'event-import-panel');
});

test('event detail period', async ({ page }) => {
  // The seeded period event (round `detail-grammar`): the named-period block sits
  // at the foot of the identity card with the period's name and the catalogue's
  // definition, and the occurrence table is the stored record - the detail draws no
  // preview (Q1). The window is explicit because the page's default ends today and
  // this event's dates are the three Sundays ahead of it.
  await openScreen(page, '/events/event-period?from=2026-01-01&to=2026-04-30', {
    width: 1440,
    height: 900,
  });
  await expect(
    page.getByRole('heading', { level: 1, name: 'Miracle Sunday choir ministration' }),
  ).toBeVisible();
  const identity = page.getByTestId('event-identity');
  await expect(page.getByTestId('event-provenance')).toContainText('Communion Week');
  await page.getByRole('tab', { name: /^Recurrence/ }).click();
  const recurrence = page.getByRole('region', { name: 'Recurrence' });
  await expect(recurrence.getByTestId('event-period-provenance')).toHaveText('Communion Week');
  await expect(recurrence.getByTestId('event-period-definition')).toContainText(
    'week of the monthly communion service',
  );
  await expect(recurrence.getByRole('table', { name: 'Period rule' })).toBeVisible();
  // The offerings summary is the count and the bracketed names, each an anchor,
  // with no grid below it (owner, 2026-11-26).
  await expect(identity.getByTestId('event-offerings')).toHaveText(
    '2 (Sunday offering · Building fund)',
  );
  await expect(identity.locator('a')).toHaveCount(2);
  await page.getByRole('tab', { name: /^Occurrences/ }).click();
  await expect(page.getByRole('table', { name: 'Event occurrences' })).toBeVisible();
  await capture(page, 'event-detail-period');
});

test('series detail', async ({ page }) => {
  // The series detail retired; the series id is the event parent, so this is the
  // event detail under the same baseline name (AC-51).
  await openScreen(page, '/events/series-1', { width: 1440, height: 1000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday Service' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Event occurrences' })).toBeVisible();
  await capture(page, 'series-detail');
});

// --- Shepherding and contacts ----------------------------------------------

test('shepherding officers', async ({ page }) => {
  await openScreen(page, '/shepherding/officers', { width: 1440, height: 900 });
  await expect(page.getByRole('heading', { level: 1, name: 'Shepherding officers' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Shepherding officers' })).toBeVisible();
  await capture(page, 'shepherding-officers');
});

test('shepherding roster', async ({ page }) => {
  await openScreen(page, '/shepherding/roster?officer=M-1001', { width: 1440, height: 900 });
  await expect(page.getByRole('heading', { level: 1, name: 'Shepherding roster' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Officer roster' })).toBeVisible();
  await capture(page, 'shepherding-roster');
});

test('shepherding report', async ({ page }) => {
  await openScreen(page, '/shepherding/report', { width: 1440, height: 900 });
  await expect(page.getByRole('heading', { level: 1, name: 'Church report' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Per-officer report' })).toBeVisible();
  await capture(page, 'shepherding-report');
});

test('contacts dialog', async ({ page }) => {
  await openScreen(page, '/members', { width: 1440, height: 900 });
  await page.getByRole('button', { name: 'Contacts · 2 for Kwame Asante (Male, 41y)' }).click();

  const dialog = page.getByRole('dialog', { name: 'Contacts' });
  await expect(dialog).toBeVisible();
  // The flat list's first row: kind, value and status live in one row (FR-78).
  await expect(dialog.getByRole('listitem').filter({ hasText: '+233 20 000 0001' })).toBeVisible();
  await capture(page, 'contacts-dialog');
});

test('contacts editable', async ({ page }) => {
  await openScreen(page, '/members/M-1001', { width: 1440, height: 900 });
  await page.getByRole('button', { name: 'View Contacts (2)' }).click();

  const dialog = page.getByRole('dialog', { name: 'Contacts' });
  await expect(dialog).toBeVisible();
  // AC-53: the add row sits above the list, and an owned row carries its named
  // Edit and Remove glyph actions (FR-78, FR-81).
  await expect(dialog.getByRole('textbox', { name: 'Contact value' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Edit phone +233 20 000 0001' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Remove phone +233 20 000 0001' })).toBeVisible();
  await capture(page, 'contacts-editable');
});

// --- Public member acceptance page -----------------------------------------

test('acceptance entry', async ({ page }) => {
  // FR-25b/MR-51: the standalone page, outside the officer shell and the `#/`
  // router. Preview serves it from `v.html`; production maps `/v` to the same
  // document (nginx.conf), and the base is `VERIFICATION_LINK_BASE`.
  await page.clock.setFixedTime(new Date('2026-01-05T12:00:00.000Z'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await seedTheme(page, 'fluent', 'light');
  await page.goto('v.html#t=capture-token');
  await expect(page.getByRole('heading', { level: 1, name: 'Verify your contact' })).toBeVisible();
  await expect(page.getByLabel('Six-digit code')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Verify my contact' })).toBeDisabled();
  await capture(page, 'acceptance');
});

// --- Imports and settings --------------------------------------------------

test('imports members', async ({ page }) => {
  await openScreen(page, '/imports/members', { width: 1440, height: 1150 });
  await expect(page.getByRole('heading', { level: 1, name: 'Member database' })).toBeVisible();
  await expect(page.getByText('Choose a CSV or the Excel template')).toBeVisible();
  await capture(page, 'imports-members');
});

test('imports batch lookup', async ({ page }) => {
  await openScreen(page, '/imports/batches', { width: 1440, height: 900 });
  await expect(page.getByRole('heading', { level: 1, name: 'Batch lookup' })).toBeVisible();
  await expect(page.getByText("This tab's imports")).toBeVisible();
  await capture(page, 'imports-batches');
});

test('settings', async ({ page }) => {
  await openScreen(page, '/settings', { width: 1440, height: 1150 });
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Date and time' })).toBeVisible();
  await capture(page, 'settings');
});

// --- Notifications ---------------------------------------------------------

test('notification templates', async ({ page }) => {
  // The landing: the P-2 bar over the P-1 grid, eight fixture rows from one read.
  await openScreen(page, '/notifications/templates', { width: 1440, height: 900 });
  await expect(
    page.getByRole('heading', { level: 1, name: 'Notification templates' }),
  ).toBeVisible();
  await expect(page.getByRole('table', { name: 'Notification templates' })).toBeVisible();
  await expect(page.getByText('8 of 8 in view · 11 matching events · 8 in force')).toBeVisible();
  await capture(page, 'notifications-templates');
});

test('template trigger kinds (80)', async ({ page }) => {
  await openScreen(page, '/notifications/templates/template-triggers', {
    width: 1440,
    height: 1163,
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday announcement' })).toBeVisible();
  await page.getByRole('tab', { name: 'Triggers 3' }).click();
  await expect(page.getByText('3 trigger kinds · no schedule')).toBeVisible();
  await capture(page, 'notifications-template-trigger-kinds');
});

test('template trigger variables (81)', async ({ page }) => {
  await openScreen(page, '/notifications/templates/template-triggers', {
    width: 1440,
    height: 1700,
  });
  await page.getByRole('tab', { name: 'Content Variables 19' }).click();
  await expect(page.getByText('19 names · 3 groups')).toBeVisible();
  await capture(page, 'notifications-template-trigger-variables');
});

test('template trigger whatsapp refused (82)', async ({ page }) => {
  await openScreen(page, '/notifications/templates/template-triggers', {
    width: 1440,
    height: 900,
  });
  await page.getByRole('tab', { name: 'Triggers 3' }).click();
  await page.getByRole('button', { name: /^WhatsApp: media_post_v1/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Media live · WhatsApp' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('{{mediaUrl}} is not allowed on WhatsApp')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
  await capture(page, 'notifications-template-trigger-whatsapp-refused');
});

test('template trigger preview (83)', async ({ page }) => {
  await openScreen(page, '/notifications/templates/template-triggers', {
    width: 1440,
    height: 900,
  });
  await page.getByRole('button', { name: 'Preview' }).click();
  const dialog = page.getByRole('dialog', { name: /^Preview · revision 8/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('tablist', { name: 'Trigger kind' })).toBeVisible();
  await expect(dialog.getByText(/No file is attached on any channel/)).toBeVisible();
  await capture(page, 'notifications-template-trigger-preview');
});

test('notification template editor', async ({ page }) => {
  // Drawing 39 v26 (re-cut 2026-12-16, round template-editor-revisions-tab): the
  // page-level strip landing on Schedule, the card under it whose head row car-
  // ries the schedule's counts and Add a slot, the plan line under the title, and
  // the rail's Matching events then In force. The wrapper panel is retired.
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1163 });
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday reminder' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Schedule 2', selected: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Content Variables 16' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Revisions 3' })).toBeVisible();
  await expect(page.getByText('2 of 20 slots · 2 kinds · 0 inherit')).toBeVisible();
  await expect(page.getByRole('table', { name: 'Slots' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Matching events' })).toBeVisible();
  await capture(page, 'notifications-template-editor');
});

test('notification template revisions', async ({ page }) => {
  // Drawing 39f v3: the Revisions pane in the card under the strip - the grid
  // Revision · State · Date · Reason newest first, the head bold on its instant,
  // the ready revision marked serving, the clamped reason with the compiled
  // description beneath it, and the hover card drawn open (Q4), because the
  // drawing is the only moment a revision carries a reason and a summary.
  // the head row's description, and the drawing's frame fits the card below it
  // rather than flipping it above the grid (the built page itself is shorter).
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1067 });
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday reminder' })).toBeVisible();
  await page.getByRole('tab', { name: 'Revisions 3' }).click();

  const pane = page.getByRole('tabpanel', { name: 'Revisions 3' });
  await expect(pane.getByText('3 revisions · newest first')).toBeVisible();
  await expect(
    pane.getByRole('table', { name: "The template's revisions, newest first" }),
  ).toBeVisible();
  // The hover card, open on the head row: hover is the built door (no tooltip,
  // no expanded row).
  await page.getByRole('button', { name: 'Why r3 changed' }).hover();
  await expect(page.getByText('What changed since r2')).toBeVisible();
  await expect(page.getByText('Why this revision?')).toBeVisible();
  await capture(page, 'notifications-template-revisions');
});

test('notification variables', async ({ page }) => {
  // Drawing 39d v5: the Content Variables pane as its own page-level tab - the
  // card under the strip with its 16 names · 2 groups head, the reference body
  // and the save footnote. The viewport fits the built page, which is taller
  // than the drawing's because the reference is one column here.
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1634 });
  await page.getByRole('tab', { name: 'Content Variables 16' }).click();
  await expect(page.getByText('16 names · 2 groups')).toBeVisible();
  await expect(
    page.getByText('body names, filtered by the kinds this revision carries', { exact: false }),
  ).toBeVisible();
  await capture(page, 'notifications-variables');
});

test('notification template publish dialog', async ({ page }) => {
  // Drawing 69 v4: Publish opens the confirmation for the saved draft - the
  // compiled summary grouped by section, the plans that keep their frozen
  // revision, and the required reason with Publish disabled until it is typed.
  // The draft is made with the editor's own Save draft, so the dialog publishes
  // only what the read served (the page's Publish verb is dirty-gated). The
  // backdrop is 39 v26's page.
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 900 });
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday reminder' })).toBeVisible();
  await page.getByRole('button', { name: 'Actions' }).click();
  await page.getByRole('menuitem', { name: 'Save draft' }).click();
  await expect(page.getByRole('button', { name: 'Publish' })).toBeVisible();
  await page.getByRole('button', { name: 'Publish' }).click();

  const dialog = page.getByRole('dialog', { name: /^Publish r/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/supersedes r/)).toBeVisible();
  await expect(dialog.getByText('What changed since r')).toBeVisible();
  await expect(dialog.getByText('Weekday Sunday — added')).toBeVisible();
  await expect(dialog.getByText(/plans keep their frozen revision until/)).toBeVisible();
  await expect(dialog.getByLabel('Why this revision?')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Publish' })).toBeDisabled();
  await capture(page, 'notifications-template-publish-dialog');
});

test('notification template applies to', async ({ page }) => {
  // Drawing 42 v18: the two-pane picker over the editor, on Event, with Tag
  // present, disabled and explained. The backdrop is 39 v26's page: Applies to
  // sits above the strip, so the landing tab is the honest backdrop.
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1163 });
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday reminder' })).toBeVisible();
  await page.getByRole('button', { name: 'Add include' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add an include target' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('option', { name: 'Event' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(dialog.getByRole('option', { name: /^Tag/ })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await capture(page, 'notifications-applies-to');
});

test('notification slot wizard', async ({ page }) => {
  // The wizard's Message step: Add a slot opens its kind, anchor, offset and
  // preset fields on a fresh `reminder` at the event's start (FR-70, AC-96).
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1327 });
  await page.getByRole('button', { name: 'Add a slot' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a slot' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Kind')).toBeVisible();
  await expect(dialog.getByLabel('Anchor')).toBeVisible();
  await capture(page, 'notifications-slot-wizard');
});

test('notification slot dialog sms', async ({ page }) => {
  // Drawing 46 v10: the wizard's Content step on the reminder's SMS line - the
  // editable body and its live counter, with the rail on Message -> Content
  // (FR-57, AC-64). The backdrop is 39 v26's page.
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1163 });
  const row = page.getByRole('row').filter({ hasText: 'Reminder' });
  await row.getByRole('button', { name: /^SMS: / }).click();
  const dialog = page.getByRole('dialog', { name: 'Reminder · slot 2' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('tab', { name: 'SMS', selected: true })).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Body' })).toHaveValue(
    '{{firstName}}, a reminder: {{eventName}} starts {{eventDate}}.',
  );
  await capture(page, 'notifications-slot-dialog-sms');
});

test('notification slot dialog email', async ({ page }) => {
  // Drawing 47 v8 (signed 2026-12-16): the wizard's Content step on Email, opened
  // from the reminder row's own Email line - its subject, the rich body with its
  // atoms, the server's generated plain-text alternative and its two verbs. The
  // crash that made this pane unshootable is fixed in #353 (`fd4e7cd`); the case
  // was withheld until that fix landed. The viewport is the drawing's own 1480,
  // so the wizard's pane does not scroll its alternative out of frame.
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1480 });
  const row = page.getByRole('row').filter({ hasText: 'Reminder' });
  await row.getByRole('button', { name: /^Email: / }).click();
  const dialog = page.getByRole('dialog', { name: 'Reminder · slot 2' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('tab', { name: 'Email', selected: true })).toBeVisible();
  await expect(dialog.getByLabel('Subject')).toHaveValue(
    'Reminder: {{eventName}} on {{eventDate}}',
  );
  await expect(dialog.getByText('Plain-text alternative')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Regenerate' })).toBeVisible();
  await capture(page, 'notifications-slot-dialog-email');
});

test('notification slot dialog inbox', async ({ page }) => {
  // Drawing 48 v8: the wizard's Content step on Inbox - the slot's SMS body as
  // the source, the screen count and the Customise verb, with the rail on
  // Message -> Content.
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1163 });
  const row = page.getByRole('row').filter({ hasText: 'Reminder' });
  await row.getByRole('button', { name: /^Inbox: / }).click();
  const dialog = page.getByRole('dialog', { name: 'Reminder · slot 2' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('tab', { name: 'Inbox', selected: true })).toBeVisible();
  await expect(dialog.getByText("Source · the slot's SMS body")).toBeVisible();
  await capture(page, 'notifications-slot-dialog-inbox');
});

test('notification template whatsapp', async ({ page }) => {
  // Drawing 40 v23: the wizard's Content step on WhatsApp - the approved
  // template and its ordered parameters. The fixture's reminder carries no
  // WhatsApp body, so the built pane is reached from the row's Edit through the
  // Content step and opens with no template and no parameter - a recorded drift
  // from the drawing, whose fixture owns a template with three parameters.
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1163 });
  await page.getByRole('button', { name: /^Edit slot 2, Reminder/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Reminder · slot 2' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Next' }).click();
  await dialog.getByRole('tab', { name: 'WhatsApp' }).click();
  await expect(dialog.getByRole('tab', { name: 'WhatsApp', selected: true })).toBeVisible();
  await expect(dialog.getByRole('combobox', { name: 'Approved template name' })).toContainText(
    'Choose an approved template',
  );
  await capture(page, 'notifications-template-whatsapp');
});

test('notification create', async ({ page }) => {
  // The new-template page: the record and Applies to live, and the honest note
  // where the schedule and content land after the first save (FR-76).
  await openScreen(page, '/notifications/templates/new', { width: 1440, height: 1131 });
  await expect(page.getByRole('heading', { level: 1, name: 'New template' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
  await expect(page.getByText('Save the draft first')).toBeVisible();
  await capture(page, 'notifications-create');
});

test('notification preview dialog', async ({ page }) => {
  // Drawing 29 v22: one slot on one channel, the sample picker, slot chooser,
  // channel toggles and recipient counts on the right rail, and the email drawn
  // as it sends in its sandboxed frame (FR-78, AC-85).
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1286 });
  await page.getByRole('button', { name: 'Preview' }).click();
  const dialog = page.getByRole('dialog', { name: /Preview · revision 3/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('combobox', { name: 'Sample event' })).toContainText(
    'Sunday Service',
  );
  const frame = dialog.frameLocator('iframe[title="The email as it sends, in a sandboxed frame"]');
  await expect(frame.getByRole('heading', { name: 'Sunday Service' })).toBeVisible();
  await capture(page, 'notifications-preview');
});

test('notification wizard preview step', async ({ page }) => {
  // Drawing 39e: Save and preview from Content lands on the stored revision's
  // own render, with the rail's Preview step current (FR-78, AC-111). The
  // fixture's slot carries SMS in the revision while the preview read serves
  // every channel, so the email render is reached on the pager's own Email tab.
  await openScreen(page, '/notifications/templates/template-1', { width: 1440, height: 1327 });
  const row = page.getByRole('row').filter({ hasText: 'Reminder' }).first();
  await row.getByRole('button', { name: /^SMS: / }).click();
  const dialog = page.getByRole('dialog', { name: 'Reminder · slot 2' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Save and preview' }).click();
  await expect(dialog.getByRole('button', { name: /^Preview/ })).toHaveAttribute(
    'aria-current',
    'step',
  );
  await dialog.getByRole('tab', { name: 'Email' }).click();
  const frame = dialog.frameLocator('iframe[title="The email as it sends, in a sandboxed frame"]');
  await expect(frame.getByRole('heading', { name: 'Sunday Service' })).toBeVisible();
  await capture(page, 'notifications-wizard-preview');
});

// --- Mutes & blocks ---------------------------------------------------------

test('notifications mutes and blocks', async ({ page }) => {
  // The grouped landing: one row per member, the Status counts, the covers,
  // the next end date and the pager (drawing 43, v10).
  await openScreen(page, '/notifications/mutes-blocks', { width: 1440, height: 960 });
  await expect(page.getByRole('heading', { level: 1, name: 'Mutes & blocks' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Live mutes and blocks' })).toBeVisible();
  await capture(page, 'notifications-mutes-blocks');
});

test('notifications mutes and blocks detail', async ({ page }) => {
  // The member's own list, with the lift verb on every row (drawing 43d).
  await openScreen(page, '/notifications/mutes-blocks/M-0431', { width: 1440, height: 960 });
  await expect(
    page.getByRole('heading', { level: 1, name: 'Adaeze Okonkwo (Female, 34y)' }),
  ).toBeVisible();
  await expect(
    page.getByRole('table', { name: 'Live mutes and blocks for Adaeze Okonkwo' }),
  ).toBeVisible();
  await capture(page, 'notifications-mutes-blocks-detail');
});

test('notifications add mute', async ({ page }) => {
  // The create dialog's event branch, with the narrowing and the member fixed
  // (drawing 43b, v4).
  await openScreen(page, '/notifications/mutes-blocks', { width: 1440, height: 960 });
  await page.getByRole('button', { name: 'Actions for Adaeze Okonkwo' }).click();
  await page.getByRole('menuitem', { name: 'New mute or block for this member' }).click();
  const dialog = page.getByRole('dialog', { name: 'New mute or block' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('combobox', { name: 'Event' }).click();
  await page.getByRole('option', { name: 'Leaders retreat' }).click();
  await dialog.getByRole('checkbox', { name: 'Reminders' }).click();
  await capture(page, 'notifications-mutes-blocks-add-mute');
});

test('notifications add block', async ({ page }) => {
  // The create dialog's block branch, with the channel, the duration and the
  // reason (drawing 43c, v3).
  await openScreen(page, '/notifications/mutes-blocks', { width: 1440, height: 960 });
  await page.getByRole('button', { name: 'Actions for Adaeze Okonkwo' }).click();
  await page.getByRole('menuitem', { name: 'New mute or block for this member' }).click();
  const dialog = page.getByRole('dialog', { name: 'New mute or block' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('radio', { name: 'Block a channel' }).click();
  await dialog.getByRole('radio', { name: 'SMS' }).click();
  await capture(page, 'notifications-mutes-blocks-add-block');
});

test('notifications unmute', async ({ page }) => {
  // The lift dialog: the scope-named title, the member emphasized beneath it,
  // the authorisation pair and the reference (drawing 33, v17).
  await openScreen(page, '/notifications/mutes-blocks/M-0431', { width: 1440, height: 960 });
  await page.getByRole('button', { name: 'Unmute' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Unmute Communion Week?' });
  await expect(dialog).toBeVisible();
  await capture(page, 'notifications-mutes-blocks-unmute');
});

// --- Reasons ----------------------------------------------------------------

test('notifications reasons', async ({ page, gateway }) => {
  // Drawing 50: the six-row catalogue, its head meta, the All/Live/Retired
  // chips and the panel's own count. The page's read swaps in the drawing's
  // story; the composer's fixture is untouched.
  gateway.useChangeReasonsDrawing50();
  await openScreen(page, '/notifications/reasons', { width: 1440, height: 900 });
  await expect(page.getByRole('heading', { level: 1, name: 'Change reasons' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Change reasons' })).toBeVisible();
  await expect(page.getByText('6 of 6 in view · 5 offered in the composer')).toBeVisible();
  await capture(page, 'notifications-reasons');
});

test('notifications reasons empty', async ({ page, gateway }) => {
  // Drawing 77: no reasons yet, the zeroed chips and the panel's bare count.
  gateway.withoutReasons();
  await openScreen(page, '/notifications/reasons', { width: 1440, height: 900 });
  await expect(page.getByText('No reasons yet')).toBeVisible();
  await expect(page.getByText('0 of 0 in view')).toBeVisible();
  await capture(page, 'notifications-reasons-empty');
});

test('notifications reasons search miss', async ({ page, gateway }) => {
  // Drawing 78: a search matching no label or body, the chips still counting
  // the whole catalogue.
  gateway.useChangeReasonsDrawing50();
  await openScreen(page, '/notifications/reasons', { width: 1440, height: 900 });
  await page.getByRole('searchbox', { name: 'Search reasons by label or body' }).fill('harvest');
  await expect(page.getByText('No reason matches')).toBeVisible();
  await capture(page, 'notifications-reasons-search-miss');
});

test('notifications reasons read failure', async ({ page, gateway }) => {
  // Drawing 79: the failed read claims nothing - no bar, no chips, no counts -
  // and the panel is the MessageBar with its retry.
  gateway.failChangeReasonsRead();
  await openScreen(page, '/notifications/reasons', { width: 1440, height: 900 });
  await expect(page.getByText('The reasons could not be read.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await capture(page, 'notifications-reasons-read-failure');
});

/**
 * The reason editor (drawings 51–54, 75, 76). Every capture opens from drawing
 * 50's catalogue, whose rows carry the drawings' own copy, and drives the real
 * dialog: the row's Edit, then the step the drawing names.
 */
async function openReasonEditor(page: Page, label: string, height: number): Promise<void> {
  await openScreen(page, '/notifications/reasons', { width: 1440, height });
  await expect(page.getByRole('table', { name: 'Change reasons' })).toBeVisible();
  await page.getByRole('button', { name: `Actions for ${label}` }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await expect(page.getByRole('dialog', { name: `Edit reason — ${label}` })).toBeVisible();
}

/** The editor's rail step, by its leading word (the hint follows it). */
function editorStep(page: Page, name: RegExp) {
  return page.getByRole('navigation', { name: 'Reason steps' }).getByRole('button', { name });
}

test('notification reason editor', async ({ page, gateway }) => {
  // Drawing 51 v9: the Reason step of drawing 50's weather reason - its label,
  // About, the body with its single-click palette, both channel toggles ticked,
  // and the measured SMS and Inbox samples beneath. The caps lock-banner the
  // earlier cut drew is gone (AC-105, corrected 2026-12-09); the SMS counter now
  // states the cap and warns over it (FR-57 observe-first, 2026-12-19).
  gateway.useChangeReasonsDrawing50();
  await openReasonEditor(page, 'Cancellation - weather', 1450);

  await expect(page.getByRole('textbox', { name: 'Label' })).toHaveValue('Cancellation - weather');
  await expect(page.getByRole('checkbox', { name: 'Also draft email' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Bind a WhatsApp template' })).toBeChecked();
  await expect(
    page.getByRole('checkbox', { name: 'Write a different body for email' }),
  ).toHaveCount(0);
  await expect(page.getByText('Sample recipient · 1 segment')).toBeVisible();
  await expect(page.getByText('Sample recipient · 2 screens')).toBeVisible();
  await expect(page.getByText(/the cap is/)).toBeVisible();
  await capture(page, 'notification-reason-editor');
});

test('notification reason editor email', async ({ page, gateway }) => {
  // Drawing 52: the Email step - the subject carrying {{reason}} and its own
  // palette, the deviation unticked so the shared body renders, and the email
  // card with its signature and shell foot.
  gateway.useChangeReasonsDrawing50();
  await openReasonEditor(page, 'Cancellation - weather', 1150);
  await editorStep(page, /^Email/).click();

  await expect(page.getByRole('textbox', { name: 'Subject' })).toHaveValue(
    'Cancelled: {{eventName}} on {{occurrenceDate}} - {{reason}}',
  );
  await expect(
    page.getByRole('checkbox', { name: 'Write a different body for email' }),
  ).not.toBeChecked();
  await expect(page.getByText('Grace Chapel · the church office')).toBeVisible();
  await expect(
    page.getByText(
      'Sent to Sample recipient · reply-to the office · the shell and signature are injected',
    ),
  ).toBeVisible();
  await capture(page, 'notification-reason-editor-email');
});

test('notification reason editor whatsapp', async ({ page, gateway }) => {
  // Drawing 53: the WhatsApp step - the approved template and its three ordered
  // parameters, each with the sample value it resolves, and the bubble beneath.
  gateway.useChangeReasonsDrawing50();
  await openReasonEditor(page, 'Cancellation - weather', 1150);
  await editorStep(page, /^WhatsApp/).click();

  await expect(page.getByRole('combobox', { name: 'Template' })).toContainText(
    'service_cancelled_v1',
  );
  await expect(page.getByRole('combobox', { name: 'Parameter 1' })).toContainText('eventName');
  await expect(page.getByRole('combobox', { name: 'Parameter 3' })).toContainText('reason');
  await expect(page.getByText('Sample recipient', { exact: true })).toBeVisible();
  await capture(page, 'notification-reason-editor-whatsapp');
});

test('notification reason editor review', async ({ page, gateway }) => {
  // Drawing 54: Review last - the six field lines, the saving note, the retired
  // sentence and every channel's sample in one frame. Saving does not send.
  gateway.useChangeReasonsDrawing50();
  await openReasonEditor(page, 'Cancellation - weather', 1450);
  await editorStep(page, /^Review/).click();

  await expect(page.getByText('Saving does not send.', { exact: true })).toBeVisible();
  await expect(
    page.getByText(
      'A retired reason is not offered in the composer and still reads on every notice that used it.',
    ),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save reason' })).toBeVisible();
  await expect(page.getByText('Sample recipient · 2 screens')).toBeVisible();
  await capture(page, 'notification-reason-editor-review');
});

test('notification reason new', async ({ page, gateway }) => {
  // Drawing 75: the create form - two steps (Reason, Review), both toggles
  // unticked, empty fields and the palette at the body.
  gateway.useChangeReasonsDrawing50();
  await openScreen(page, '/notifications/reasons', { width: 1440, height: 1250 });
  await page.getByRole('button', { name: 'New reason' }).click();
  await expect(page.getByRole('dialog', { name: 'New reason' })).toBeVisible();

  await expect(page.getByRole('textbox', { name: 'Label' })).toHaveValue('');
  await expect(page.getByRole('textbox', { name: 'Body' })).toHaveValue('');
  await expect(editorStep(page, /^Email/)).toHaveCount(0);
  await expect(editorStep(page, /^WhatsApp/)).toHaveCount(0);
  await expect(page.getByText('Nothing to preview yet.').first()).toBeVisible();
  await capture(page, 'notification-reason-new');
});

test('notification reason email only', async ({ page, gateway }) => {
  // Drawing 76: an email-only reason's Email step - Reason, Email, Review, no
  // WhatsApp step - with the deviation ticked and its own body written.
  gateway.useChangeReasonsDrawing50();
  await openReasonEditor(page, 'Cancellation - venue unavailable', 1250);
  await expect(editorStep(page, /^WhatsApp/)).toHaveCount(0);
  await editorStep(page, /^Email/).click();

  await page.getByRole('checkbox', { name: 'Write a different body for email' }).click();
  await page
    .getByRole('textbox', { name: 'Email body' })
    .fill(
      'Sunday Service on {{occurrenceDate}} is cancelled. {{reason}} Reply to this email if you need a lift.',
    );
  await expect(page.getByText('subject, own or inherited body')).toBeVisible();
  await expect(
    page.getByText(
      'Sunday Service on 29 Nov 2026 is cancelled. Roofing work is still under way, so the auditorium is not ready. Reply to this email if you need a lift.',
    ),
  ).toBeVisible();
  await capture(page, 'notification-reason-email-only');
});

// --- Deliveries and the member drawer ---------------------------------------

const DELIVERIES_DAY = '2026-11-26T12:00:00.000Z';

test('notifications deliveries', async ({ page }) => {
  await openScreen(page, '/notifications/deliveries', {
    width: 1440,
    height: 960,
    now: DELIVERIES_DAY,
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Deliveries' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Deliveries' })).toBeVisible();
  await expect(page.getByText('12 retryable · 4 terminal', { exact: true })).toBeVisible();
  await capture(page, 'notifications-deliveries');
});

test('notifications member inbox', async ({ page }) => {
  await openScreen(page, '/notifications/deliveries', {
    width: 1440,
    height: 960,
    now: DELIVERIES_DAY,
  });
  await page
    .getByRole('table', { name: 'Deliveries' })
    .getByRole('button', { name: /Kwame Asante/ })
    .click();
  const drawer = page.getByRole('dialog', { name: /Member notifications for Kwame Asante/ });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('tab', { name: 'Inbox' })).toHaveAttribute('aria-selected', 'true');
  await capture(page, 'notifications-member-inbox');
});

test('notifications member deliveries', async ({ page }) => {
  await openScreen(page, '/notifications/deliveries', {
    width: 1440,
    height: 960,
    now: DELIVERIES_DAY,
  });
  await page
    .getByRole('table', { name: 'Deliveries' })
    .getByRole('button', { name: /Kwame Asante/ })
    .click();
  const drawer = page.getByRole('dialog', { name: /Member notifications for Kwame Asante/ });
  await drawer.getByRole('tab', { name: 'Deliveries' }).click();
  await expect(drawer.getByRole('table', { name: 'Deliveries for Sunday Service' })).toBeVisible();
  await capture(page, 'notifications-member-deliveries');
});

test('notifications replay', async ({ page }) => {
  await openScreen(page, '/notifications/deliveries', {
    width: 1440,
    height: 960,
    now: DELIVERIES_DAY,
  });
  await page
    .getByRole('table', { name: 'Deliveries' })
    .getByRole('button', { name: 'Replay' })
    .first()
    .click();
  await expect(page.getByRole('dialog', { name: 'Replay this notification?' })).toBeVisible();
  await capture(page, 'notifications-replay');
});

test('notifications retry all', async ({ page }) => {
  await openScreen(page, '/notifications/deliveries', {
    width: 1440,
    height: 960,
    now: DELIVERIES_DAY,
  });
  await page.getByRole('combobox', { name: 'Filter by status' }).click();
  await page.getByRole('option', { name: 'Failed' }).click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  const table = page.getByRole('table', { name: 'Deliveries' });
  await expect(table).toBeVisible();
  await expect(table.getByRole('checkbox')).toHaveCount(13);
  const selectAll = table.getByRole('checkbox').first();
  await selectAll.click();
  await expect(selectAll).toBeChecked();
  await page.getByRole('button', { name: 'Retry the retryable failures (12)' }).click();
  await expect(page.getByRole('dialog', { name: 'Retry 12 selected deliveries?' })).toBeVisible();
  await capture(page, 'notifications-retry-all');
});

test('member overview no notifications', async ({ page }) => {
  await openScreen(page, '/members/M-1002', { width: 1440, height: 1145, now: DELIVERIES_DAY });
  await expect(page.getByRole('heading', { level: 1, name: 'Ama Mensah' })).toBeVisible();
  const panel = page.getByTestId('member-notifications-panel');
  await expect(panel.getByText('No notifications yet')).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Inbox' })).toBeVisible();
  await capture(page, 'member-overview-no-notifications');
});

// --- Plans (round `notifications-plans-port`) --------------------------------

const PLANS_DAY = '2026-12-06T12:00:00.000Z';

test('notifications plans', async ({ page }) => {
  // The landing: one row per active event, the four chips over the fetched
  // rows and the panel's meta (drawing 61, v6).
  await openScreen(page, '/notifications/plans', { width: 1440, height: 900, now: PLANS_DAY });
  await expect(page.getByRole('heading', { level: 1, name: 'Notification plans' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Plans' })).toBeVisible();
  await expect(page.getByText('7 of 7 in view · 1 sending')).toBeVisible();
  await capture(page, 'notifications-plans');
});

test('notification plan page', async ({ page }) => {
  // The in-force state re-shot for U4a: the plan line, the event strip, Send
  // controls at the rail top and the full five-tab strip over the grouped
  // Instances tab (drawing 28 v51).
  await openScreen(page, '/events/event-1/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Notifications plan' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Event' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Send controls' })).toBeVisible();
  for (const tab of ['Instances', 'Deliveries', 'Change notices', 'Poster designs', 'Revisions']) {
    await expect(page.getByRole('tab', { name: tab })).toBeVisible();
  }
  await expect(page.getByRole('table', { name: 'Plan instances' })).toBeVisible();
  await capture(page, 'notifications-plan-page');
});

test('notification plan not revised', async ({ page }) => {
  // The one-ready-match state (drawing 44): Waiting, ready to open. The event
  // is an active one - a draft event reads the draft reason instead.
  await openScreen(page, '/events/event-live/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await expect(page.getByText('Not revised')).toBeVisible();
  await expect(page.getByText('Matches «Sunday reminder» - ready to open')).toBeVisible();
  await capture(page, 'notifications-plan-not-revised');
});

test('notification plan not revised none', async ({ page }) => {
  // The not-ready-yet state (drawing 44b).
  await openScreen(page, '/events/event-period/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await expect(page.getByText(/not ready yet/)).toBeVisible();
  await capture(page, 'notifications-plan-not-revised-none');
});

test('notification plan not revised several', async ({ page }) => {
  // The several-ready-matches state, with the picker open (drawing 44c).
  await openScreen(page, '/events/event-offerings/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await page.getByRole('button', { name: 'Revise' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await capture(page, 'notifications-plan-not-revised-several');
});

test('notification plan cancelled', async ({ page }) => {
  // The cancelled shell (drawing 44d): the chip, the reason line, the history
  // and the Instances|Revisions tabs, which the cancelled state mounts on the
  // same shell.
  await openScreen(page, '/events/event-cancelled/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await expect(page.getByText(/Service moved to the 23rd/).first()).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Instances' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Revisions' })).toBeVisible();
  await capture(page, 'notifications-plan-cancelled');
});

test('notification plan cancel', async ({ page }) => {
  // The cancel confirmation (drawing 55).
  await openScreen(page, '/events/event-1/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await page.getByRole('button', { name: 'Cancel plan' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await capture(page, 'notifications-plan-cancel');
});

/** The plan page at a given height, pinned to the plans day. */
async function openPlanPage(page: Page, height = 900): Promise<void> {
  await openScreen(page, '/events/event-1/notifications', {
    width: 1440,
    height,
    now: PLANS_DAY,
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Notifications plan' })).toBeVisible();
}

/**
 * A decodable still image for the upload dialog, drawn on the page's own canvas
 * (Chromium encodes WebP), so the staged row proves its dimensions from a real
 * decode. The register serves uploaded bytes; the harness needs a file, not a
 * fixture route.
 */
async function stillPoster(page: Page, width: number, height: number): Promise<Buffer> {
  const dataUrl = await page.evaluate(
    ({ width: canvasWidth, height: canvasHeight }) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#12324f';
      context.fillRect(0, 0, canvasWidth, canvasHeight);
      context.fillStyle = '#ffffff';
      context.textAlign = 'center';
      context.font = `${Math.round(canvasWidth / 16)}px Georgia, serif`;
      context.fillText('Sunday Service', canvasWidth / 2, canvasHeight * 0.42);
      context.fillStyle = '#dbe6ef';
      context.font = `${Math.round(canvasWidth / 40)}px Georgia, serif`;
      context.fillText('Every Sunday · 09:00', canvasWidth / 2, canvasHeight * 0.56);
      return canvas.toDataURL('image/webp', 0.92);
    },
    { width, height },
  );
  return Buffer.from(dataUrl.split(',')[1] ?? '', 'base64');
}

test('notification plan add control', async ({ page }) => {
  // Drawing 49: the Add control dialog on its Slot axis, a slot named by kind
  // and position in kind, and the optional note (FR-90).
  await openPlanPage(page);
  await page.getByRole('button', { name: 'Add control' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a send control' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('radio', { name: /Slot/ }).click();
  await dialog.getByRole('combobox', { name: 'Slot' }).click();
  await page.getByRole('option', { name: 'Reminder, first in kind' }).click();
  await dialog.getByLabel('Note').fill('Second reminder is redundant');
  await expect(dialog.getByText(/Named by its kind and its 1-based position/)).toBeVisible();
  await capture(page, 'notifications-plan-add-control');
});

test('notification plan poster designs', async ({ page }) => {
  // Drawing 62: the default panel beside the slot grid, the per-slot inherit
  // checkboxes and the resolved thumbnails.
  await openPlanPage(page, 1200);
  await page.getByRole('tab', { name: 'Poster designs' }).click();
  const panel = page.getByRole('region', { name: 'Poster designs' });
  await expect(
    panel.getByText('3 slots · 1 own · 1 inheriting · 1 without a poster'),
  ).toBeVisible();
  await expect(panel.getByText('1 slot inherits it')).toBeVisible();
  await expect(panel.getByRole('checkbox', { name: /Inherit the default poster/ })).toHaveCount(3);
  await capture(page, 'notifications-plan-poster-designs');
});

test('notification plan design upload', async ({ page }) => {
  // Drawing 63: the upload dialog for the inheriting reminder, a still staged,
  // the reach line and the no-member-data warning.
  await openPlanPage(page);
  await page.getByRole('tab', { name: 'Poster designs' }).click();
  const panel = page.getByRole('region', { name: 'Poster designs' });
  await panel
    .getByRole('button', { name: /Upload a poster/ })
    .first()
    .click();
  const dialog = page.getByRole('dialog', { name: 'Upload a poster for Reminder' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Poster file').setInputFiles({
    name: 'advent-2026-poster.webp',
    mimeType: 'image/webp',
    buffer: await stillPoster(page, 1200, 630),
  });
  await expect(dialog.getByText(/1200 × 630/)).toBeVisible();
  await expect(dialog.getByText('Re-points up to 2 future sends.')).toBeVisible();
  await capture(page, 'notifications-plan-design-upload');
});

test('notification plan design refused', async ({ page }) => {
  // Drawing 64: the server's animated refusal, the staged row tagged refused,
  // nothing written, and the write verb disabled.
  await openPlanPage(page);
  await page.getByRole('tab', { name: 'Poster designs' }).click();
  const panel = page.getByRole('region', { name: 'Poster designs' });
  await panel
    .getByRole('button', { name: /Upload a poster/ })
    .first()
    .click();
  const dialog = page.getByRole('dialog', { name: 'Upload a poster for Reminder' });
  await dialog.getByLabel('Poster file').setInputFiles({
    name: 'service-motion.webp',
    mimeType: 'image/webp',
    buffer: await stillPoster(page, 2400, 1260),
  });
  await dialog.getByRole('button', { name: 'Upload poster' }).click();
  await expect(dialog.getByText('Animated file refused. Pick a still image.')).toBeVisible();
  await expect(dialog.getByText('refused', { exact: true })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Upload poster' })).toBeDisabled();
  await capture(page, 'notifications-plan-design-refused');
});

test('notification plan deliveries', async ({ page }) => {
  // Drawing 66: the plan's delivery trace, one branch per instance, the branch
  // retry verbs and the bulk retry over the loaded retryable set (AC-92).
  await openPlanPage(page, 1200);
  await page.getByRole('tab', { name: 'Deliveries' }).click();
  const panel = page.getByRole('region', { name: 'Deliveries' });
  await expect(panel.getByText('8 rows · 3 instances · 5 retryable')).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Retry the 5 retryable failures' })).toBeEnabled();
  await capture(page, 'notifications-plan-deliveries');
});

test('notification plan revisions', async ({ page }) => {
  // Drawing 68: the four revisions, the cancelled one carrying its reason,
  // author and instant (FR-18, AC-92).
  await openPlanPage(page, 1200);
  await page.getByRole('tab', { name: 'Revisions' }).click();
  const panel = page.getByRole('region', { name: 'Revisions' });
  await expect(panel.getByText('4 in the history · nothing deleted')).toBeVisible();
  await expect(panel.getByText('Venue double-booked')).toBeVisible();
  await capture(page, 'notifications-plan-revisions');
});

test('notification plan channel suppress', async ({ page }) => {
  // Drawing 67: the Email switch's confirmation over the plan page, the live
  // SMS control in the rail (FR-90). The switch never changes alone: the write
  // happens only on confirm, which this capture never sends.
  await openPlanPage(page);
  await expect(page.getByRole('switch', { name: 'SMS sends' })).not.toBeChecked();
  await page.getByRole('switch', { name: 'Email sends' }).click();
  const dialog = page.getByRole('dialog', { name: 'Suppress email?' });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByText('Stops email on every date not yet sent; nothing already sent changes.'),
  ).toBeVisible();
  await capture(page, 'notifications-plan-channel-suppress');
});

test('event detail draft with the notifications card', async ({ page }) => {
  // The draft event's detail (drawing 13 v11): the card reads **Not notified
  // yet**, names the draft as the reason and matches the signed **Sunday
  // announcement**; the head's primary verb is **Publish** (the rename this
  // round). `event-draft` is seeded for this state.
  await openScreen(page, '/events/event-draft', { width: 1440, height: 900, now: PLANS_DAY });
  await expect(page.getByRole('button', { name: 'Publish' })).toBeVisible();
  await expect(page.getByTestId('plan-status-card')).toBeVisible();
  await expect(page.getByTestId('plan-status-card')).toContainText('Not notified yet');
  await expect(page.getByTestId('plan-status-card')).toContainText(
    'The event is draft, so a revision cannot be made in force',
  );
  await expect(page.getByTestId('plan-status-card')).toContainText(
    'Matches «Sunday announcement» - ready to open',
  );
  await capture(page, 'event-detail-draft');
});

// --- The publish door's five refused/held/opened states (28-32) ------------

/** The door's own draft, over a window that holds its three December dates. */
const PUBLISH_DOOR_ROUTE = '/events/event-publish-door?from=2026-12-01&to=2026-12-31';

async function openPublishDoor(page: Page): Promise<void> {
  await openScreen(page, PUBLISH_DOOR_ROUTE, { width: 1440, height: 900, now: PLANS_DAY });
  await expect(
    page.getByRole('heading', { level: 1, name: 'Sunday Evening Service' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Publish' }).click();
}

test('event publish pick dialog', async ({ page, gateway }) => {
  // Drawing 28 v5: `422 template_ambiguous` opens the pick over the draft, no
  // default selection, the primary unavailable until one is named. The list is
  // opened once so both offerable matches are proven reachable, then closed so
  // the dialog's foot reads in the shot.
  gateway.publishDoor = 'ambiguous';
  await openPublishDoor(page);

  const dialog = page.getByRole('dialog', { name: 'Several templates match this event' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Publish' })).toBeDisabled();
  await expect(dialog.getByText(/no_matching_template/)).toBeVisible();
  await dialog.getByRole('combobox', { name: 'Template' }).click();
  await expect(page.getByRole('option', { name: /Evening welcome/ })).toBeVisible();
  // The portal list overlays the dialog's own foot; close it again so the shot
  // proves the state that matters - no default, and Publish unavailable.
  await dialog.getByRole('combobox', { name: 'Template' }).click();
  await expect(page.getByRole('option', { name: /Evening welcome/ })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Publish' })).toBeDisabled();
  await capture(page, 'event-publish-pick-dialog');
});

test('event publish acknowledgement', async ({ page, gateway }) => {
  // Drawing 29 v5: the typed check over the draft - the API's own reach/threshold
  // sentence, the count framed as an arbitrary confirmation token, the empty
  // field and Publish unavailable until something is typed.
  gateway.publishDoor = 'acknowledgement';
  await openPublishDoor(page);

  const dialog = page.getByRole('dialog', { name: 'Type the count to confirm' });
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId('plan-status-card')).toContainText(
    'Matches «Sunday announcement» - ready to open',
  );
  await expect(dialog).toContainText(
    'This act reaches 128 SMS messages, above the 100 the church confirms',
  );
  await expect(dialog.getByRole('textbox', { name: 'Type 128 to confirm' })).toHaveValue('');
  await expect(dialog.getByText(/arbitrary check that you’ve read the reach/)).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Publish' })).toBeDisabled();
  await capture(page, 'event-publish-acknowledgement');
});

test('event publish held', async ({ page, gateway }) => {
  // Drawing 30 v2: the structural fault publishes the event active with no plan
  // row; the warning names the coverage reason, and the card reads Held.
  gateway.publishDoor = 'held';
  await openPublishDoor(page);

  const banner = page.getByTestId('publish-outcome');
  await expect(banner).toContainText('The event is active, but no plan opened');
  await expect(banner).toContainText('Held — the cadence is too coarse for a starts slot');
  await expect(page.getByTestId('plan-status-card')).toContainText('Held');
  await expect(page.getByRole('button', { name: 'Publish' })).toHaveCount(0);
  await capture(page, 'event-publish-held');
});

test('event publish opened', async ({ page, gateway }) => {
  // Drawing 31 v2: the publish opened revision 1; the banner carries the four
  // facts and links to the plan, and the card reads In force / Covered.
  gateway.publishDoor = 'opened';
  await openPublishDoor(page);

  const banner = page.getByTestId('publish-outcome');
  await expect(banner).toContainText('Plan opened');
  await expect(banner).toContainText(
    'Sunday announcement · r8 · plan revision r1 · 7 instances · 128 SMS messages',
  );
  await expect(banner.getByRole('link', { name: 'Open plan' })).toBeVisible();
  await expect(page.getByTestId('plan-status-card')).toContainText('In force');
  await capture(page, 'event-publish-opened');
});

test('event publish refused', async ({ page, gateway }) => {
  // Drawing 32 v4: `422 no_matching_template` banners under its own title with
  // the repair pointer to Templates; the event stays a draft and Publish remains.
  gateway.publishDoor = 'no_match';
  await openPublishDoor(page);

  const banner = page.getByTestId('publish-outcome');
  await expect(banner).toContainText('No matching template');
  await expect(banner.getByRole('link', { name: 'Open templates' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Publish' })).toBeVisible();
  await capture(page, 'event-publish-refused');
});

// --- The change-notice composer (round `notifications-u4b-composer`) --------

/**
 * The composer captures stand on their own event and plan (`event-compose`), so
 * the event-1 baselines never move for them. The day is the plans day: the
 * handoff's `?compose=` is accepted for a date from today, and the dialog strips
 * the parameter on mount.
 */
const COMPOSE_DAY = '2026-12-06T12:00:00.000Z';
const ROOFING = 'Roofing work is still under way, so the auditorium is not ready.';

async function openComposer(
  page: Page,
  date: string,
  options: { readonly height?: number } = {},
): Promise<void> {
  await openScreen(page, `/events/event-compose/notifications?compose=${date}`, {
    width: 1440,
    height: options.height ?? 900,
    now: COMPOSE_DAY,
  });
  await expect(
    page.getByRole('dialog', { name: 'Send a change notice - Sunday Service' }),
  ).toBeVisible();
  // Transport, not state: the handoff is consumed and dropped from the URL.
  await expect(page).not.toHaveURL(/compose=/);
}

/** Why → Content on the composer's first page (SMS). */
async function toContent(page: Page, sentence = ROOFING): Promise<void> {
  await page.getByLabel('Reason for the change').fill(sentence);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('What each channel sends', { exact: true })).toBeVisible();
}

/** Content → Review through the dialog foot's own Next. */
async function toReview(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(
    page.getByText('The final render, read-only: this is what the officer approves.'),
  ).toBeVisible();
}

test('notification compose why', async ({ page }) => {
  // Drawing 31 v27: the Why step from the leading reason, the band's split, the
  // one sentence and the door while the date stands.
  await openComposer(page, '2026-12-13');
  await page.getByLabel('Reason for the change').fill(ROOFING);
  await expect(page.getByText('already sent: announce')).toBeVisible();
  await expect(page.getByText('stopped: reminder, starts')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeEnabled();
  await capture(page, 'notifications-compose-why');
});

test('notification compose scratch', async ({ page }) => {
  // Drawing 32 v14: scratch, with the dropdown open on its leading entry and its
  // caption, the one body and the email subject beneath.
  await openComposer(page, '2026-12-13');
  await page.getByRole('combobox', { name: 'Reason template' }).click();
  await page.getByRole('option', { name: /Write it from scratch/ }).click();
  await expect(page.getByLabel('Email subject')).toBeVisible();
  await page.getByLabel('Email subject').fill('Sunday Service on 13 Dec is cancelled');
  await page
    .getByLabel('The notice')
    .fill(
      'Sunday Service on 13 Dec is cancelled. Roofing work is still under way, so the auditorium is not ready. Grace Chapel.',
    );
  await page.getByRole('combobox', { name: 'Reason template' }).click();
  const menu = page.getByRole('listbox');
  await expect(menu.getByRole('option').first()).toContainText('Write it from scratch');
  await expect(menu.getByText('No reason template - you write the notice yourself')).toBeVisible();
  await capture(page, 'notifications-compose-scratch');
});

test('notification compose content', async ({ page }) => {
  // Drawing 56 v13: Content on the suppressed SMS page - its state, its note and
  // the render for this date, with no takeover line.
  await openComposer(page, '2026-12-13');
  await toContent(page);
  await expect(page.getByRole('tab', { name: 'SMS' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('off · suppressed')).toBeVisible();
  await expect(page.getByText('SMS is off for this event - 0 will send.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Write this channel myself' })).toHaveCount(0);
  await expect(page.getByText('Sample recipient · 1 segment · the cap is 3')).toBeVisible();
  await capture(page, 'notifications-compose-content');
});

test('notification compose whatsapp', async ({ page }) => {
  // Drawing 58 v11: the WhatsApp page from the reason - its bound template and
  // ordered parameters, the actual render beneath and Next: Review and send.
  // The taller viewport is the drawing's: the pane's render footer and Next sit
  // below the 900px fold otherwise, and the capture would clip them.
  await openComposer(page, '2026-12-13', { height: 1250 });
  await toContent(page);
  await page.getByRole('tab', { name: 'WhatsApp' }).click();
  await expect(page.getByText('service_cancelled_v1').first()).toBeVisible();
  await expect(page.getByText('Parameter 1')).toBeVisible();
  await expect(page.getByText('Parameter 3')).toBeVisible();
  await expect(
    page.getByText('Sample recipient · approved template, parameters filled'),
  ).toBeVisible();
  await expect(page.getByText('Next: Review and send')).toBeVisible();
  await capture(page, 'notifications-compose-whatsapp');
});

test('notification compose review', async ({ page }) => {
  // Drawing 57 v10: Review and send from a **date** reason, so no reach warning -
  // every channel's render, the counts with SMS `0 - off`, the untouched line and
  // the two timings.
  await openComposer(page, '2026-12-13', { height: 1900 });
  await page.getByRole('combobox', { name: 'Reason template' }).click();
  await page.getByRole('option', { name: 'Cancellation - venue unavailable' }).click();
  await toContent(page);
  await toReview(page);
  await expect(page.getByText('SMS 0 - off')).toBeVisible();
  await expect(page.getByText('The plan and every other date are untouched.')).toBeVisible();
  await expect(page.getByText(/This notice reaches everyone on/)).toHaveCount(0);
  await capture(page, 'notifications-compose-review');
});

test('notification compose review kind', async ({ page }) => {
  // Drawing 60 v4: the same Review from a reason whose `about` is a kind, so the
  // reach warning sits above the counts.
  await openComposer(page, '2026-12-13', { height: 1900 });
  await toContent(page);
  await toReview(page);
  await expect(page.getByText(/This notice reaches everyone on/)).toBeVisible();
  await expect(page.getByText(/about the start notification/)).toBeVisible();
  await capture(page, 'notifications-compose-review-kind');
});

test('notification compose why cancel', async ({ page }) => {
  // Drawing 59 v4: Why on a date that still stands - the band's split, the one
  // door, and Next unavailable until the date is cancelled.
  await openComposer(page, '2026-12-27');
  await page.getByLabel('Reason for the change').fill(ROOFING);
  await expect(page.getByText('already sent: announce')).toBeVisible();
  await expect(page.getByText('stopped: reminder, starts')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancel this date…' })).toBeVisible();
  await expect(page.getByText('Next needs the date cancelled first.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
  await capture(page, 'notifications-compose-why-cancel');
});

test('notification compose reasons empty', async ({ page, gateway }) => {
  // Drawing 72 v3: no live reason. The scratch entry alone, the message that no
  // non-retired reason fits the date, and the scratch fields as the drawing has
  // them written (the officer types them: there is no template to prefill from).
  // The taller viewport gives the open listbox its room, so the "no reason fits"
  // row is not clipped by the field's own position near the dialog's foot.
  gateway.withoutReasons();
  await openComposer(page, '2026-12-13', { height: 1250 });
  await page.getByRole('combobox', { name: 'Reason template' }).click();
  await page.getByRole('option', { name: /Write it from scratch/ }).click();
  await page.getByLabel('Email subject').fill('Sunday Service on 13 Dec is cancelled');
  await page
    .getByLabel('The notice')
    .fill(
      'Sunday Service on 13 Dec is cancelled. Roofing work is still under way, so the auditorium is not ready. Grace Chapel.',
    );
  await page.getByRole('combobox', { name: 'Reason template' }).click();
  const menu = page.getByRole('listbox');
  await expect(menu.getByRole('option')).toHaveCount(1);
  await expect(page.getByText(/No reason template fits this date/)).toBeVisible();
  await capture(page, 'notifications-compose-reasons-empty');
});

test('notification compose stale', async ({ page, gateway }) => {
  // Drawing 73: a send refused `409 compose_stale`. The dialog re-composes the
  // same draft and holds the refresh, so the earlier draft stays on screen, the
  // banner says so, and the foot demotes Send notice behind Review again. The
  // pane caps at `56vh`: at 2000 that is 1120 px against 1156 px of content, so
  // the second timing row fell 34 px past the edge; at 2200 the cap (1232 px)
  // clears the content and both timings are drawn (2 px of scroll remain).
  await openComposer(page, '2026-12-13', { height: 2200 });
  await toContent(page);
  await toReview(page);
  gateway.staleNextSend();
  await page.getByRole('button', { name: 'Send notice' }).click();
  await expect(page.getByText('This review is stale')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Review again' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send notice' })).toBeVisible();
  await capture(page, 'notifications-compose-stale');
});

test('notification plan change notices with the door', async ({ page }) => {
  // Drawing 65 v9 re-shot: the notices list, the general door in the panel head,
  // and the caption naming the date still without a notice. This case replaces
  // the former event-1 capture of the same file (one writer per baseline) and
  // carries the drawings' own story, so 70 and 74 share its subject.
  await openScreen(page, '/events/event-compose/notifications', {
    width: 1440,
    height: 1200,
    now: COMPOSE_DAY,
  });
  await page.getByRole('tab', { name: 'Change notices' }).click();
  const panel = page.getByRole('region', { name: 'Change notices' });
  await expect(panel.getByText('2 notices · newest first')).toBeVisible();
  await expect(panel.getByText(/The newest 50, no pager this round/)).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Add notice' })).toBeVisible();
  await capture(page, 'notifications-plan-change-notices');
});

test('notification plan notice door', async ({ page }) => {
  // Drawing 70: the general door's menu open on the Change notices tab, one row
  // per date with its state trailing.
  await openScreen(page, '/events/event-compose/notifications', {
    width: 1440,
    height: 900,
    now: COMPOSE_DAY,
  });
  await page.getByRole('tab', { name: 'Change notices' }).click();
  await page.getByRole('button', { name: 'Add notice' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByText(/From today, within 90 days/)).toBeVisible();
  await expect(menu.getByRole('menuitem').first()).toBeVisible();
  await expect(menu.getByText(/cancelled · roofing work/)).toBeVisible();
  await capture(page, 'notifications-plan-notice-door');
});

test('notification plan cancelled dates', async ({ page }) => {
  // Drawing 71 v4: the rail's cancelled-dates disclosure on the Instances tab -
  // the date, its read-only stopped rows and its one Send a Change Notice verb.
  await openScreen(page, '/events/event-compose/notifications', {
    width: 1440,
    height: 1425,
    now: COMPOSE_DAY,
  });
  const panel = page.getByRole('region', { name: 'Cancelled dates' });
  await expect(panel.getByText('1 cancelled date')).toBeVisible();
  await expect(panel.getByText(/cancelled · roofing work/)).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Send a Change Notice' })).toBeVisible();
  await expect(panel.getByText('reminder · cancelled')).toBeVisible();
  await expect(panel.getByText('starts · cancelled')).toBeVisible();
  await capture(page, 'notifications-plan-cancelled-dates');
});

test('notification plan change notices empty with the door', async ({ page }) => {
  // Drawing 74: an in-force plan with no notice yet - the empty state and the
  // live door. `event-compose-empty` is the same plan and parent with no notices.
  await openScreen(page, '/events/event-compose-empty/notifications', {
    width: 1440,
    height: 900,
    now: COMPOSE_DAY,
  });
  await page.getByRole('tab', { name: 'Change notices' }).click();
  const panel = page.getByRole('region', { name: 'Change notices' });
  await expect(panel.getByText('0 notices · newest first')).toBeVisible();
  await expect(panel.getByText('No notice has been sent for this plan')).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Add notice' })).toBeVisible();
  await capture(page, 'notifications-plan-change-notices-empty');
});
