import type { Page } from 'playwright/test';
import { openScreen, settlePaint } from './capture-shared';
import { expect, seedSession, test } from './fixtures';

/**
 * The final mock assertion: the asserting twin of `capture.spec.ts` for the
 * plans/event-detail screens. Where the capture suite writes the committed
 * baselines under `e2e/baseline/`, this suite re-renders the same screens and
 * pixel-compares against those committed files. Run it last, after the
 * capture shoot and before committing, from `ui/`:
 * `npx playwright test --config playwright.verify.config.ts`. A
 * layout or copy change that moves a covered screen fails here instead of
 * landing silently. When a screen changes on purpose: re-shoot with
 * `npm run ui:capture`, compare against the signed drawing, commit the new
 * PNG, and re-run this gate green.
 *
 * Run it as the final step after shooting, from `ui/`:
 * `npx playwright test --config playwright.verify.config.ts` (its own
 * config mirroring the capture config's pins). It is a shooting-machine
 * gate by design — the baselines
 * are rendered with this machine's font stack, so CI does not pixel-compare
 * them across platforms; CI's mock assertions are the meta suites and the
 * behaviour specs.
 *
 * `MAX_DIFF_PIXELS` stays at zero: calibrated 2026-12-15, all eleven screens
 * pass at zero tolerance on the shooting machine after `settlePaint`
 * (fonts + paint frames + finished animations). Re-shoots can differ in PNG
 * bytes (±35 B encoding jitter observed) without moving a pixel.
 */
const MAX_DIFF_PIXELS = 0;

async function assertBaseline(page: Page, name: string): Promise<void> {
  await settlePaint(page);
  await expect(page).toHaveScreenshot(`${name}.png`, {
    animations: 'disabled',
    caret: 'hide',
    maxDiffPixels: MAX_DIFF_PIXELS,
  });
}

test.beforeEach(async ({ page }) => {
  await seedSession(page);
});

const PLANS_DAY = '2026-12-06T12:00:00.000Z';
const DELIVERIES_DAY = '2026-11-26T12:00:00.000Z';

test('verify mock: event detail (02)', async ({ page }) => {
  await openScreen(page, '/events/event-1', { width: 1440, height: 900 });
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday Service' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Event occurrences' })).toBeVisible();
  // AC-52: the notifications card sits under the identity (round
  // `notifications-plans-port`).
  await expect(page.getByTestId('plan-status-card')).toBeVisible();
  await assertBaseline(page, 'event-detail');
});

test('verify mock: event detail occurrence surfaces (38)', async ({ page }) => {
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
  await assertBaseline(page, 'event-detail-occurrences');
});

test('verify mock: event mark opened reach (39)', async ({ page, gateway }) => {
  gateway.triggerPreview = 'reach';
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-04T12:00:00.000Z',
  });
  await page.getByRole('button', { name: 'More actions for Jan 4, 2026' }).click();
  await page.getByRole('menuitem', { name: 'Mark opened' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/members of this event's audience at this date/)).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: /Type .* to confirm/ })).toHaveCount(0);
  await assertBaseline(page, 'event-mark-opened-reach');
});

test('verify mock: event mark opened acknowledgement (40)', async ({ page, gateway }) => {
  gateway.triggerPreview = 'ack';
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-04T12:00:00.000Z',
  });
  await page.getByRole('button', { name: 'More actions for Jan 4, 2026' }).click();
  await page.getByRole('menuitem', { name: 'Mark opened' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('textbox', { name: 'Type 128 to confirm' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Mark opened' })).toBeDisabled();
  await assertBaseline(page, 'event-mark-opened-acknowledgement');
});

test('verify mock: event record opening (41)', async ({ page, gateway }) => {
  gateway.triggerPreview = 'no-notice';
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-04T12:00:00.000Z',
  });
  await page.getByRole('button', { name: 'More actions for Jan 4, 2026' }).click();
  await page.getByRole('menuitem', { name: 'Mark opened' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: /Record the opening/ })).toBeVisible();
  await expect(
    dialog.getByText(
      'No notification plan is in force for this event, so no trigger notice will send.',
    ),
  ).toBeVisible();
  await assertBaseline(page, 'event-record-opening');
});

test('verify mock: event sub-activities (44)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Sub-activities/ }).click();
  await expect(
    page.getByRole('table', { name: 'Sub-activities of this occurrence' }),
  ).toBeVisible();
  await assertBaseline(page, 'event-sub-activities');
});

test('verify mock: event media (47)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await expect(page.getByRole('table', { name: 'Occurrence media' })).toBeVisible();
  await assertBaseline(page, 'event-media');
});

test('verify mock: event scheduled open (42)', async ({ page }) => {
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
  await assertBaseline(page, 'event-scheduled-open');
});

test('verify mock: event void opening (43)', async ({ page, gateway }) => {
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
  await assertBaseline(page, 'event-void-opening');
});

test('verify mock: event sub-activity dialog (45)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Sub-activities/ }).click();
  await page.getByRole('button', { name: 'Add sub-activity' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await assertBaseline(page, 'event-sub-activity-dialog');
});

test('verify mock: event sub-activity cancel (46)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Sub-activities/ }).click();
  await page.getByRole('button', { name: 'Cancel Bible study' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await assertBaseline(page, 'event-sub-activity-cancel');
});

test('verify mock: event media add dropzone (48)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await page.getByRole('button', { name: 'Add media' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'PDF upload' }).click();
  await expect(dialog.getByText(/Drop a PDF here/)).toBeVisible();
  await assertBaseline(page, 'event-media-add');
});

test('verify mock: event media post live (49)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await page.getByRole('button', { name: 'More actions for Order of service' }).click();
  await page.getByRole('menuitem', { name: 'Post live…' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('textbox', { name: 'Type 128 to confirm' })).toBeVisible();
  await assertBaseline(page, 'event-media-post-live');
});

test('verify mock: event media post live no notice (50)', async ({ page, gateway }) => {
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
  await expect(dialog.getByText('No trigger notice will send.')).toBeVisible();
  await assertBaseline(page, 'event-media-post-no-notice');
});

test('verify mock: event media stop sharing (51)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('tab', { name: /^Media/ }).click();
  await page.getByRole('button', { name: 'More actions for Watch the service' }).click();
  await page.getByRole('menuitem', { name: 'Stop sharing' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await assertBaseline(page, 'event-media-stop-sharing');
});

test('verify mock: event occurrence readonly (52)', async ({ page }) => {
  await openScreen(page, '/events/event-cancelled', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await expect(page.getByText(/This occurrence is cancelled/)).toBeVisible();
  await page.getByRole('tab', { name: /^Sub-activities/ }).click();
  await expect(page.getByText('Read-only', { exact: true })).toBeVisible();
  await assertBaseline(page, 'event-occurrence-readonly');
});

test('verify mock: event occurrence row menu (53)', async ({ page }) => {
  await openScreen(page, '/events/event-1', {
    width: 1440,
    height: 900,
    now: '2026-01-05T12:00:00.000Z',
  });
  await page.getByRole('button', { name: 'More actions for Jan 18, 2026' }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await assertBaseline(page, 'event-occurrence-row-menu');
});

test('verify mock: event media verified allowed (54)', async ({ page, gateway }) => {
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
  await assertBaseline(page, 'event-media-verified-allowed');
});

test('verify mock: event event access code issued (55)', async ({ page, gateway }) => {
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
  await assertBaseline(page, 'event-event-access-code-issued');
});

test('verify mock: event event access code list (56)', async ({ page, gateway }) => {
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
  await assertBaseline(page, 'event-event-access-code-list');
});

test('verify mock: event media edit (57)', async ({ page, gateway }) => {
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
  await assertBaseline(page, 'event-media-edit');
});

test('verify mock: event media row menu (58)', async ({ page, gateway }) => {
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
  await assertBaseline(page, 'event-media-row-menu');
});

test('verify mock: template trigger kinds (80)', async ({ page }) => {
  await openScreen(page, '/notifications/templates/template-triggers', {
    width: 1440,
    height: 1163,
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday announcement' })).toBeVisible();
  await page.getByRole('tab', { name: 'Triggers 3' }).click();
  await expect(page.getByText('3 trigger kinds · no schedule')).toBeVisible();
  await assertBaseline(page, 'notifications-template-trigger-kinds');
});

test('verify mock: template trigger variables (81)', async ({ page }) => {
  await openScreen(page, '/notifications/templates/template-triggers', {
    width: 1440,
    height: 1700,
  });
  await page.getByRole('tab', { name: 'Content Variables 19' }).click();
  await expect(page.getByText('19 names · 3 groups')).toBeVisible();
  await assertBaseline(page, 'notifications-template-trigger-variables');
});

test('verify mock: template trigger whatsapp refused (82)', async ({ page }) => {
  await openScreen(page, '/notifications/templates/template-triggers', {
    width: 1440,
    height: 900,
  });
  await page.getByRole('tab', { name: 'Triggers 3' }).click();
  await page.getByRole('button', { name: /^WhatsApp: media_post_v1/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Media live · WhatsApp' });
  await expect(dialog.getByText('{{mediaUrl}} is not allowed on WhatsApp')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
  await assertBaseline(page, 'notifications-template-trigger-whatsapp-refused');
});

test('verify mock: template trigger preview (83)', async ({ page }) => {
  await openScreen(page, '/notifications/templates/template-triggers', {
    width: 1440,
    height: 900,
  });
  await page.getByRole('button', { name: 'Preview' }).click();
  const dialog = page.getByRole('dialog', { name: /^Preview · revision 8/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('tablist', { name: 'Trigger kind' })).toBeVisible();
  await expect(dialog.getByText(/No file is attached on any channel/)).toBeVisible();
  await assertBaseline(page, 'notifications-template-trigger-preview');
});

test('verify mock: event detail period (22)', async ({ page }) => {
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
  await expect(identity.getByTestId('event-offerings')).toHaveText(
    '2 (Sunday offering · Building fund)',
  );
  await expect(identity.locator('a')).toHaveCount(2);
  await page.getByRole('tab', { name: /^Occurrences/ }).click();
  await expect(page.getByRole('table', { name: 'Event occurrences' })).toBeVisible();
  await assertBaseline(page, 'event-detail-period');
});

test('verify mock: notifications deliveries (27)', async ({ page }) => {
  await openScreen(page, '/notifications/deliveries', {
    width: 1440,
    height: 960,
    now: DELIVERIES_DAY,
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Deliveries' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Deliveries' })).toBeVisible();
  await expect(page.getByText('12 retryable · 4 terminal', { exact: true })).toBeVisible();
  await assertBaseline(page, 'notifications-deliveries');
});

test('verify mock: notifications plans (61)', async ({ page }) => {
  await openScreen(page, '/notifications/plans', { width: 1440, height: 900, now: PLANS_DAY });
  await expect(page.getByRole('heading', { level: 1, name: 'Notification plans' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Plans' })).toBeVisible();
  await expect(page.getByText('7 of 7 in view · 1 sending')).toBeVisible();
  await assertBaseline(page, 'notifications-plans');
});

test('verify mock: notification plan page (28)', async ({ page }) => {
  await openScreen(page, '/events/event-1/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Notifications plan' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Plan instances' })).toBeVisible();
  await assertBaseline(page, 'notifications-plan-page');
});

test('verify mock: notification plan not revised (44)', async ({ page }) => {
  await openScreen(page, '/events/event-live/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await expect(page.getByText('Not revised')).toBeVisible();
  await expect(page.getByText('Matches «Sunday reminder» - ready to open')).toBeVisible();
  await assertBaseline(page, 'notifications-plan-not-revised');
});

test('verify mock: notification plan not revised none (44b)', async ({ page }) => {
  await openScreen(page, '/events/event-period/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await expect(page.getByText(/not ready yet/)).toBeVisible();
  await assertBaseline(page, 'notifications-plan-not-revised-none');
});

test('verify mock: notification plan not revised several (44c)', async ({ page }) => {
  await openScreen(page, '/events/event-offerings/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await page.getByRole('button', { name: 'Revise' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await assertBaseline(page, 'notifications-plan-not-revised-several');
});

test('verify mock: notification plan cancelled (44d)', async ({ page }) => {
  await openScreen(page, '/events/event-cancelled/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await expect(page.getByText(/Service moved to the 23rd/).first()).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Instances' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Revisions' })).toBeVisible();
  await assertBaseline(page, 'notifications-plan-cancelled');
});

test('verify mock: notification plan cancel (55)', async ({ page }) => {
  await openScreen(page, '/events/event-1/notifications', {
    width: 1440,
    height: 900,
    now: PLANS_DAY,
  });
  await page.getByRole('button', { name: 'Cancel plan' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await assertBaseline(page, 'notifications-plan-cancel');
});

test('verify mock: event detail draft (13)', async ({ page }) => {
  await openScreen(page, '/events/event-draft', { width: 1440, height: 900, now: PLANS_DAY });
  await expect(page.getByTestId('plan-status-card')).toBeVisible();
  await expect(page.getByTestId('plan-status-card')).toContainText('Not notified yet');
  await expect(page.getByTestId('plan-status-card')).toContainText(
    'The event is draft, so a revision cannot be made in force',
  );
  await assertBaseline(page, 'event-detail-draft');
});

/** The seeded publish-door draft over a window that holds its three dates (28-32). */
const PUBLISH_DOOR_ROUTE = '/events/event-publish-door?from=2026-12-01&to=2026-12-31';

async function openPublishDoor(page: Page): Promise<void> {
  await openScreen(page, PUBLISH_DOOR_ROUTE, { width: 1440, height: 900, now: PLANS_DAY });
  await expect(
    page.getByRole('heading', { level: 1, name: 'Sunday Evening Service' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Publish' }).click();
}

test('verify mock: event publish pick dialog (28)', async ({ page, gateway }) => {
  gateway.publishDoor = 'ambiguous';
  await openPublishDoor(page);
  const dialog = page.getByRole('dialog', { name: 'Several templates match this event' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Publish' })).toBeDisabled();
  await assertBaseline(page, 'event-publish-pick-dialog');
});

test('verify mock: event publish acknowledgement (29)', async ({ page, gateway }) => {
  gateway.publishDoor = 'acknowledgement';
  await openPublishDoor(page);
  const dialog = page.getByRole('dialog', { name: 'Type the count to confirm' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Type 128 to confirm' })).toHaveValue('');
  await expect(dialog.getByRole('button', { name: 'Publish' })).toBeDisabled();
  await assertBaseline(page, 'event-publish-acknowledgement');
});

test('verify mock: event publish held (30)', async ({ page, gateway }) => {
  gateway.publishDoor = 'held';
  await openPublishDoor(page);
  const banner = page.getByTestId('publish-outcome');
  await expect(banner).toContainText('Held — the cadence is too coarse for a starts slot');
  await assertBaseline(page, 'event-publish-held');
});

test('verify mock: event publish opened (31)', async ({ page, gateway }) => {
  gateway.publishDoor = 'opened';
  await openPublishDoor(page);
  const banner = page.getByTestId('publish-outcome');
  await expect(banner).toContainText(
    'Sunday announcement · r8 · plan revision r1 · 7 instances · 128 SMS messages',
  );
  await assertBaseline(page, 'event-publish-opened');
});

test('verify mock: event publish refused (32)', async ({ page, gateway }) => {
  gateway.publishDoor = 'no_match';
  await openPublishDoor(page);
  await expect(page.getByTestId('publish-outcome')).toContainText('No matching template');
  await assertBaseline(page, 'event-publish-refused');
});

test('verify mock: notifications reasons (50)', async ({ page, gateway }) => {
  gateway.useChangeReasonsDrawing50();
  await openScreen(page, '/notifications/reasons', { width: 1440, height: 900 });
  await expect(page.getByRole('heading', { level: 1, name: 'Change reasons' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Change reasons' })).toBeVisible();
  await expect(page.getByText('6 of 6 in view · 5 offered in the composer')).toBeVisible();
  await assertBaseline(page, 'notifications-reasons');
});

test('verify mock: notifications reasons empty (77)', async ({ page, gateway }) => {
  gateway.withoutReasons();
  await openScreen(page, '/notifications/reasons', { width: 1440, height: 900 });
  await expect(page.getByText('No reasons yet')).toBeVisible();
  await expect(page.getByText('0 of 0 in view')).toBeVisible();
  await assertBaseline(page, 'notifications-reasons-empty');
});

test('verify mock: notifications reasons search miss (78)', async ({ page, gateway }) => {
  gateway.useChangeReasonsDrawing50();
  await openScreen(page, '/notifications/reasons', { width: 1440, height: 900 });
  await page.getByRole('searchbox', { name: 'Search reasons by label or body' }).fill('harvest');
  await expect(page.getByText('No reason matches')).toBeVisible();
  await assertBaseline(page, 'notifications-reasons-search-miss');
});

test('verify mock: notifications reasons read failure (79)', async ({ page, gateway }) => {
  gateway.failChangeReasonsRead();
  await openScreen(page, '/notifications/reasons', { width: 1440, height: 900 });
  await expect(page.getByText('The reasons could not be read.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await assertBaseline(page, 'notifications-reasons-read-failure');
});

/** The reason editor, opened from drawing 50's own row (see `capture.spec.ts`). */
async function openReasonEditor(page: Page, label: string, height: number): Promise<void> {
  await openScreen(page, '/notifications/reasons', { width: 1440, height });
  await page.getByRole('button', { name: `Actions for ${label}` }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await expect(page.getByRole('dialog', { name: `Edit reason — ${label}` })).toBeVisible();
}

function editorStep(page: Page, name: RegExp) {
  return page.getByRole('navigation', { name: 'Reason steps' }).getByRole('button', { name });
}

test('verify mock: notification reason editor (51)', async ({ page, gateway }) => {
  gateway.useChangeReasonsDrawing50();
  await openReasonEditor(page, 'Cancellation - weather', 1450);
  await expect(page.getByText('Sample recipient · 1 segment')).toBeVisible();
  await assertBaseline(page, 'notification-reason-editor');
});

test('verify mock: notification reason editor email (52)', async ({ page, gateway }) => {
  gateway.useChangeReasonsDrawing50();
  await openReasonEditor(page, 'Cancellation - weather', 1150);
  await editorStep(page, /^Email/).click();
  await expect(page.getByText('Grace Chapel · the church office')).toBeVisible();
  await assertBaseline(page, 'notification-reason-editor-email');
});

test('verify mock: notification reason editor whatsapp (53)', async ({ page, gateway }) => {
  gateway.useChangeReasonsDrawing50();
  await openReasonEditor(page, 'Cancellation - weather', 1150);
  await editorStep(page, /^WhatsApp/).click();
  await expect(page.getByRole('combobox', { name: 'Parameter 3' })).toContainText('reason');
  await assertBaseline(page, 'notification-reason-editor-whatsapp');
});

test('verify mock: notification reason editor review (54)', async ({ page, gateway }) => {
  gateway.useChangeReasonsDrawing50();
  await openReasonEditor(page, 'Cancellation - weather', 1450);
  await editorStep(page, /^Review/).click();
  await expect(page.getByText('Saving does not send.', { exact: true })).toBeVisible();
  await assertBaseline(page, 'notification-reason-editor-review');
});

test('verify mock: notification reason new (75)', async ({ page, gateway }) => {
  gateway.useChangeReasonsDrawing50();
  await openScreen(page, '/notifications/reasons', { width: 1440, height: 1250 });
  await page.getByRole('button', { name: 'New reason' }).click();
  await expect(page.getByRole('dialog', { name: 'New reason' })).toBeVisible();
  await assertBaseline(page, 'notification-reason-new');
});

test('verify mock: notification reason email only (76)', async ({ page, gateway }) => {
  gateway.useChangeReasonsDrawing50();
  await openReasonEditor(page, 'Cancellation - venue unavailable', 1250);
  await editorStep(page, /^Email/).click();
  await page.getByRole('checkbox', { name: 'Write a different body for email' }).click();
  await page
    .getByRole('textbox', { name: 'Email body' })
    .fill(
      'Sunday Service on {{occurrenceDate}} is cancelled. {{reason}} Reply to this email if you need a lift.',
    );
  await expect(page.getByText('subject, own or inherited body')).toBeVisible();
  await assertBaseline(page, 'notification-reason-email-only');
});
