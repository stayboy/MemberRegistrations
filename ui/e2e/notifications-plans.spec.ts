import { expect, open, seedSession, test } from './fixtures';

/**
 * The plans surfaces (round `notifications-plans-port`).
 *
 * The landing, the event's plan page and the event detail's notifications
 * card: the three surfaces this round builds, asserted against the live build
 * over the stubbed gateway (FR-97, FR-46, FR-18, FR-99, AC-52, AC-106,
 * AC-109).
 */
test.beforeEach(async ({ page }) => {
  await seedSession(page);
});

test('the plans landing lists one row per active event and links the plan page', async ({
  page,
}) => {
  await open(page, '/notifications/plans');

  await expect(page.getByRole('heading', { level: 1, name: 'Notification plans' })).toBeVisible();
  const table = page.getByRole('table', { name: 'Plans' });
  await expect(table).toBeVisible();
  await expect(table.getByRole('row')).toHaveCount(8);

  // The chips count the fetched rows (FR-97), and every row's state is the one
  // its plan read states.
  await expect(page.getByRole('button', { name: /^All/ })).toContainText('7');
  await expect(page.getByRole('button', { name: /^In force/ })).toContainText('1');
  await expect(page.getByRole('button', { name: /^Not revised/ })).toContainText('5');
  await expect(page.getByRole('button', { name: /^Cancelled/ })).toContainText('1');
  await expect(page.getByText('7 of 7 in view · 1 sending')).toBeVisible();

  // The Event cell is the row's identity link to the plan page (P-1). The app
  // routes on the hash, so the href carries the fragment.
  const link = table.getByRole('link', { name: 'Sunday Service' });
  await expect(link).toHaveAttribute('href', '#/events/event-1/notifications');

  // The trailing menu carries Open event only.
  await table.getByRole('button', { name: 'Actions for Sunday Service' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem')).toHaveCount(1);
  await expect(menu.getByRole('menuitem', { name: 'Open event' })).toBeVisible();
});

test('the plan page reads the in-force plan with its instances and revisions', async ({ page }) => {
  await open(page, '/events/event-1/notifications');

  await expect(page.getByRole('heading', { level: 1, name: 'Notifications plan' })).toBeVisible();
  // FR-99: a revision in force reads Covered, and the plan line carries the
  // frozen template as a link (AC-52, AC-92).
  await expect(page.getByText('Covered')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sunday reminder · r3' }).first()).toHaveAttribute(
    'href',
    '#/notifications/templates/template-1',
  );
  await expect(page.getByRole('tab', { name: 'Instances' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Revisions' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Plan instances' })).toBeVisible();

  // The Revisions tab lists the four seeded revisions (one cancelled, carrying
  // its reason).
  await page.getByRole('tab', { name: 'Revisions' }).click();
  const revisions = page.getByRole('table', { name: 'Plan revisions' });
  await expect(revisions).toBeVisible();
  await expect(revisions.getByRole('row')).toHaveCount(5);
});

// AC-109, FR-80: the nothing-in-force states carry the derived coverage with
// exactly one caption from the closed vocabulary.
test('the plan page reads Waiting with its ready-to-open caption', async ({ page }) => {
  await open(page, '/events/event-live/notifications');

  await expect(page.getByText('Not revised')).toBeVisible();
  await expect(page.getByText('Waiting')).toBeVisible();
  await expect(page.getByText('Matches «Sunday reminder» - ready to open')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Revise' })).toBeEnabled();
  // The rail's event panel is the seeded parent, not a failed read: the panel's
  // facts and its link name the event.
  const rail = page.getByRole('region', { name: 'Event' });
  await expect(rail).toContainText('Main auditorium');
  await expect(rail.getByRole('link', { name: 'Open the event' })).toHaveAttribute(
    'href',
    '#/events/event-live',
  );
  await expect(page.getByText('Live service').first()).toBeVisible();
});

test('the plan page reads Uncovered when no template matches the event', async ({ page }) => {
  await open(page, '/events/event-ended/notifications');

  await expect(page.getByText('Uncovered')).toBeVisible();
  await expect(page.getByText('No template matches this event')).toBeVisible();
  const rail = page.getByRole('region', { name: 'Event' });
  await expect(rail.getByRole('link', { name: 'Open the event' })).toHaveAttribute(
    'href',
    '#/events/event-ended',
  );
  await expect(page.getByText('Ended service').first()).toBeVisible();
});

test('the plan page reads Cancelled and never a coverage word', async ({ page }) => {
  await open(page, '/events/event-cancelled/notifications');

  await expect(page.getByRole('tab', { name: 'Instances' })).toBeVisible();
  await expect(page.getByText(/Service moved to the 23rd/).first()).toBeVisible();
  await expect(page.getByText('Covered')).toHaveCount(0);
  await expect(page.getByText('Waiting')).toHaveCount(0);
});

test('the cancel confirmation refuses a blank reason and names the future instances', async ({
  page,
}) => {
  await open(page, '/events/event-1/notifications');

  await page.getByRole('button', { name: 'Cancel plan' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Members will not be told\./)).toBeVisible();
  // AC-92: the confirmation names the channels the frozen plan serves, minus
  // the one a live suppression has switched off (SMS is off for this event).
  await expect(dialog.getByText(/The plan serves Email and Inbox\./)).toBeVisible();

  // A blank reason never reaches the API (AC-64).
  await dialog.getByRole('button', { name: 'Cancel plan' }).click();
  await expect(dialog.getByText('A cancellation reason is required.')).toBeVisible();

  await dialog.getByLabel('Cancellation reason').fill('Wrong template pick.');
  await dialog.getByRole('button', { name: 'Cancel plan' }).click();
  await expect(page.getByText('Plan cancelled')).toBeVisible();
});

test('the event detail carries the notifications card and its plan link', async ({ page }) => {
  await open(page, '/events/event-1');
  const card = page.getByTestId('plan-status-card');
  await expect(card).toBeVisible();
  await expect(card.getByText('In force').first()).toBeVisible();
  // AC-52: the card names the derived coverage, and its link is its only
  // control.
  await expect(card.getByText('Covered')).toBeVisible();
  await expect(card.getByRole('link', { name: 'Open plan' })).toHaveAttribute(
    'href',
    '#/events/event-1/notifications',
  );
});

test('the event detail card reads Not notified yet with the coverage on a draft event', async ({
  page,
}) => {
  await open(page, '/events/event-draft');
  const card = page.getByTestId('plan-status-card');
  await expect(card).toBeVisible();
  await expect(card.getByText('Not notified yet')).toBeVisible();
  await expect(card.getByText('Waiting')).toBeVisible();
  await expect(card.getByText('Matches «Sunday announcement» - ready to open')).toBeVisible();
  await expect(card.getByText(/The event is draft/)).toBeVisible();
});

test('the plan page carries the built surfaces and the change-notices door', async ({ page }) => {
  await open(page, '/events/event-1/notifications');

  // U4a built the Send controls panel and the five-tab strip; U4b's general
  // door is a menu in the Change notices panel head, so the page draws the
  // door and no composer until it is used.
  await expect(page.getByRole('tab', { name: 'Instances' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Deliveries' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Change notices' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Poster designs' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Revisions' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Send controls' })).toBeVisible();

  await page.getByRole('tab', { name: 'Change notices' }).click();
  await expect(page.getByRole('button', { name: 'Add notice' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
