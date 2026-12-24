import { expect, open, openActions, seedSession, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await seedSession(page);
});

test('the events list shows one parent row with its audience, next occurrence and window figures', async ({
  page,
}) => {
  await open(page, '/events');

  const table = page.getByRole('table', { name: 'Events' });
  await expect(table).toBeVisible();
  // A series is the event parent (FR-1/FR-5), so its row is one row with a Repeats mark, the
  // server-rendered audience summary, the server's next occurrence and the window figures.
  await expect(table.locator('a[href="#/events/series-1"]')).toBeVisible();
  await expect(table.getByText('Repeats', { exact: true }).first()).toBeVisible();
  // The first cell is the number and its venue (falling back to the venue type).
  await expect(table.getByText('EVT-2026-001 · Main auditorium', { exact: true })).toBeVisible();
  // The audience is a tag carrying the audience name; the full rule sentence is its title.
  await expect(table.getByTitle('Choir - all of ministry CHR')).toHaveText('Choir');
  await expect(table.getByText(/Jan 4, 2026/).first()).toBeVisible();
  // The ratio is the summary's own window figures, never a per-session total; the bar is
  // decorative and the text carries the value.
  await expect(table.getByText('9/12 · 75%')).toBeVisible();
  await expect(table.getByRole('progressbar', { includeHidden: true }).first()).toHaveAttribute(
    'aria-valuenow',
    '0.75',
  );
  await expect(table.getByText('2 attached')).toBeVisible();
  await expect(table.getByRole('link', { name: 'Leaders retreat' })).toBeVisible();
  await expect(table.getByText('EVT-2026-777 · Main auditorium', { exact: true })).toBeVisible();
  // The footer counts the loaded rows themselves by the event axes.
  await expect(
    page.getByText(
      '4 events in this window · 4 attended · 0 non-attended · 0 member-date · 0 open-ended',
      { exact: true },
    ),
  ).toBeVisible();
  // The dead series filter is gone; the shipped landing carries search, the axis filters
  // and the Open-ended toggle.
  await expect(page.getByRole('combobox', { name: 'Series filter' })).toHaveCount(0);
  const search = page.getByRole('searchbox', {
    name: 'Search events by name, event number, venue or subject',
  });
  await expect(search).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Event type filter' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Occurrence source filter' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Member-date anchor filter' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Event status filter' })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Open-ended' })).toHaveCount(1);
  // The free-text search narrows the loaded window rows without a server round-trip.
  await search.fill('Leaders retreat');
  await expect(table.getByRole('link', { name: 'Leaders retreat' })).toBeVisible();
  await expect(table.getByRole('link', { name: 'Sunday Service' })).toHaveCount(0);
  await search.fill('');
  // FR-5/FR-2: the recurring row names the schedule it repeats.
  await expect(table.getByText('Weekly on Sunday', { exact: true }).first()).toBeVisible();
});

test('the event detail shows schedule versions, exceptions, occurrences and the summary rail', async ({
  page,
}) => {
  await open(page, '/events/event-1');

  // AC-5: one detail carries the summary as the rail's four facts, with the
  // recurrence grid beside the Active offerings list in the main column and the
  // occurrence table above them. The Occurrences fact counts the same list the
  // table renders (FR-6b/FR-6e).
  const summary = page.getByRole('region', { name: 'Event summary' });
  await expect(summary).toBeVisible();
  for (const tile of ['Next occurrence', 'Occurrences', 'Attendance', 'Offerings']) {
    await expect(summary.getByText(tile, { exact: true })).toBeVisible();
  }

  // FR-6 (owner, 2026-12-08): one grid carries the schedule versions and the
  // exceptions, ordered by date, in the Recurrence tab.
  await expect(page.getByRole('table', { name: 'Event occurrences' })).toBeVisible();
  await page.getByRole('tab', { name: /^Recurrence/ }).click();
  await expect(page.getByRole('table', { name: 'Recurrence' })).toBeVisible();
});

test('marks today’s occurrence opened from the row kebab with the typed acknowledgement', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-01-04T12:00:00.000Z'));
  await open(page, '/events/event-1');
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday Service' })).toBeVisible();

  await page.getByRole('button', { name: 'More actions for Jan 4, 2026' }).click();
  await page.getByRole('menuitem', { name: 'Mark opened' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/members of this event's audience at this date/)).toBeVisible();
  await expect(dialog.getByText(/Email 97 · WhatsApp 54 · SMS 128/)).toBeVisible();
  const confirm = dialog.getByRole('button', { name: 'Mark opened' });
  await expect(confirm).toBeDisabled();
  await dialog.getByRole('textbox', { name: 'Type 128 to confirm' }).fill('128');
  await expect(confirm).toBeEnabled();
  await confirm.click();

  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('table', { name: 'Event occurrences' }).getByText(/Opened · /),
  ).toBeVisible();
  await page.getByRole('button', { name: 'More actions for Jan 4, 2026' }).click();
  await expect(page.getByRole('menuitem', { name: 'Void opening' })).toBeVisible();
});

test('the event detail opens the occurrence attendance dialog with the API rows', async ({
  page,
}) => {
  await open(page, '/events/event-1');

  await expect(page.getByRole('heading', { level: 1, name: 'Sunday Service' })).toBeVisible();
  await expect(page.getByText('EVT-2026-001', { exact: true })).toBeVisible();

  const occurrences = page.getByRole('table', { name: 'Event occurrences' });
  const january = occurrences.getByRole('row', { name: /Jan 4, 2026/ });
  await expect(january.getByText('3 present')).toBeVisible();
  await expect(january.getByText('Roster 42')).toBeVisible();
  await occurrences.getByRole('link', { name: 'View attendance rows for Jan 4, 2026' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/^Attendance ·/)).toBeVisible();

  // Counts are the API's fields verbatim: 3 present, 42 expected, 2 imported.
  await expect(dialog.getByText('Present', { exact: true })).toBeVisible();
  await expect(dialog.getByText('3', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Roster', { exact: true })).toBeVisible();
  await expect(dialog.getByText('42', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Imported rows', { exact: true })).toBeVisible();
  await expect(dialog.getByText('2', { exact: true })).toBeVisible();

  const rows = dialog.getByRole('table', { name: 'Attendance rows' }).getByRole('row');
  await expect(rows).toHaveCount(4); // header plus the three API rows
  await expect(dialog.getByText('Kwame Asante (Male, 41y)')).toBeVisible();
  await expect(dialog.getByText('Yaw Owusu (Male, 35y)')).toBeVisible();
  await expect(dialog.getByText('Import', { exact: true })).toHaveCount(2);
  await expect(dialog.getByText('Manual', { exact: true })).toHaveCount(1);

  // No client-derived arithmetic: 42 - 3 is never rendered.
  await expect(dialog.getByText('39', { exact: true })).toHaveCount(0);

  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a cancelled occurrence shows its reason, and a legacy one says it is missing', async ({
  page,
}) => {
  await open(page, '/events/event-cancelled');

  const occurrences = page.getByRole('table', { name: 'Event occurrences' });
  await expect(occurrences.getByText('Reason: Venue flooded')).toBeVisible();
  await expect(occurrences.getByText('No reason recorded')).toBeVisible();
});

test('the retired attendance route lands on the activity with its date', async ({ page }) => {
  await open(page, '/imports/attendance?event=event-1&date=2026-01-04');

  await expect(page).toHaveURL(/\/events\/event-1\?kind=event&import=2026-01-04/);
  // The redirect's destination mounts under full-suite parallel load; the
  // heading is the first wait that renders it, so it gets the suite's 15 s
  // budget (`toBeVisible` defaults to 5 s) rather than failing on load.
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday Service' })).toBeVisible({
    timeout: 15_000,
  });
});

// Reopened with the panel's mount fix: the surface no longer mounts already open with nothing
// focusable, so tabster keeps it in the accessibility tree under a parallel run.
test('the retired attendance route opens the panel for its date', async ({ page }) => {
  await open(page, '/imports/attendance?event=event-1&date=2026-01-04');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  await expect(dialog.getByText(/Jan 4, 2026/)).toBeVisible();
});

test('a bare retired attendance route lands on the member import', async ({ page }) => {
  await open(page, '/imports/attendance');
  await expect(page).toHaveURL(/\/imports\/members$/);
});

test('a standalone event offers the attendance import on each member-tracking occurrence', async ({
  page,
}) => {
  await open(page, '/events/event-2');

  await expect(page.getByRole('heading', { level: 1, name: 'Leaders retreat' })).toBeVisible();
  // FR-8 retired the series-only rule: a standalone member-tracking occurrence imports exactly
  // like a recurring one, so both rows offer it inside the occurrence table.
  const occurrences = page.getByRole('table', { name: 'Event occurrences' });
  await expect(occurrences.getByRole('button', { name: 'Import' })).toHaveCount(2);
  // The row's Import stays a row control; the page's own verbs live in the single
  // Actions menu with Refresh as the bare utility (FR-9a, FR-42e).
  await expect(page.getByRole('button', { name: 'Actions', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Refresh' })).toBeVisible();
});

test('the event detail summarises its offerings in the identity card, with no grid', async ({
  page,
}) => {
  await open(page, '/events/event-1');

  // Owner, 2026-11-26: the count, then each name as an anchor in brackets,
  // middle-dot separated - inline in the meta value. Names only, and no grid.
  const identity = page.getByTestId('event-identity');
  await expect(identity.getByTestId('event-offerings')).toHaveText(
    '3 (Tithe · Missions · Building fund)',
  );
  await expect(identity.getByText('Tithe')).toHaveJSProperty('tagName', 'A');
  await expect(identity.getByText('Building fund')).toHaveJSProperty('tagName', 'A');

  // The offerings live in their own tab; View terms is offered per row.
  await page.getByRole('tab', { name: /^Offerings/ }).click();
  await expect(page.getByRole('button', { name: /^View terms for / })).toHaveCount(3);
  await expect(
    page.getByRole('region', { name: 'Event summary' }).getByText('attached to this event'),
  ).toBeVisible();
});

test('the events list offers New event as its single visible verb', async ({ page }) => {
  await open(page, '/events');

  // AC-55 as amended (2026-11-22): the series form retired, so the list has one
  // verb — rendered visibly, with no Actions menu — and Refresh stays a bare icon.
  await expect(page.getByRole('button', { name: 'New event' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Refresh' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Actions' })).toHaveCount(0);
  await expect(page.getByRole('menuitem', { name: 'New series' })).toHaveCount(0);

  await page.getByRole('button', { name: 'New event' }).click();
  await expect(page).toHaveURL(/\/events\/new$/);
  await expect(page.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
});

test('the New event form creates a parent event and publishes it', async ({ page, gateway }) => {
  await open(page, '/events');
  await page.getByRole('button', { name: 'New event' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
  // FR-9a: a form's commit/cancel pair replaces the page's Actions menu.
  await expect(page.getByRole('button', { name: 'Actions' })).toHaveCount(0);
  // AC 8: the create form has no event-number control at any point; the server
  // mints the number, and the read-only field exists only on the edit view.
  await expect(page.getByLabel(/^Event number/)).toHaveCount(0);

  await page.getByLabel(/^Name/).fill('Strategic Conference');
  await page.getByLabel(/^Start time/).fill('09:00');
  await page.getByLabel('End time (optional)').fill('17:00');
  await page.getByRole('combobox', { name: 'Venue type' }).click();
  await page.getByRole('option', { name: 'Auditorium' }).click();
  await page.getByLabel('Venue name (optional)').fill('Main Auditorium');
  await page.getByLabel('Description (optional)').fill('Annual leadership conference.');
  await page.getByLabel('Occurrence 1 date').fill('2026-01-15');
  // FR-42c/AC 7: the picker opens on the seeded Everyone audience as an ordered
  // set - a Dropdown that adds audiences, and a chip carrying that audience's own
  // count and the Primary marker.
  await expect(page.getByRole('combobox', { name: 'Audience' })).toContainText(
    'Choose an audience to add',
  );
  const chosen = page.getByRole('toolbar', { name: 'Chosen audiences' });
  await expect(chosen.getByText('Everyone', { exact: true })).toBeVisible();
  await expect(chosen.getByText('Primary · 96 members')).toBeVisible();

  await page.getByRole('button', { name: 'Save and publish' }).click();

  await expect(page).toHaveURL(/\/events\/created-EVT-2026-\d+$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Strategic Conference' })).toBeVisible();

  // FR-98/AC-56: the same publish opened the plan, and the detail arrival shows
  // the summary the create door handed over - it is not re-fetched or guessed.
  const opened = page.getByTestId('publish-outcome');
  await expect(opened).toContainText('Plan opened');
  await expect(opened).toContainText('Sunday announcement · r8 · plan revision r1');
  await expect(opened.getByRole('link', { name: 'Open plan' })).toBeVisible();

  // AC-56: the recorded wire carries the parent fields, the ordered audience set
  // and one occurrence, and never the retired, API-derived or minted ones.
  const body = gateway.lastEventCreate as Record<string, unknown>;
  expect(body).toMatchObject({
    name: 'Strategic Conference',
    audienceIds: ['aud-everyone'],
    startTime: '09:00',
    endTime: '17:00',
    venueType: 'auditorium',
    venueName: 'Main Auditorium',
    description: 'Annual leadership conference.',
    tracksMembers: true,
  });
  expect(body.occurrences).toEqual([{ date: '2026-01-15' }]);
  for (const key of [
    'eventNo',
    'audienceId',
    'sessions',
    'startDate',
    'endDate',
    'ministry',
    'presbyterOnly',
    'status',
  ]) {
    expect(body).not.toHaveProperty(key);
  }
  // Save and publish is a second request carrying status alone (FR-42b).
  expect(gateway.lastEventPatch).toEqual({ status: 'active' });
});

test('a create 409 is the form banner, not a field error', async ({ page, gateway }) => {
  // AC 8: the create's only 409 is the server-minted number's collision, and the
  // form has no number field to bind it to.
  gateway.simulateMintCollision = true;

  await open(page, '/events/new');
  await expect(page.getByLabel(/^Event number/)).toHaveCount(0);
  await page.getByLabel(/^Name/).fill('Duplicate conference');
  await expect(
    page.getByRole('toolbar', { name: 'Chosen audiences' }).getByText('Everyone', { exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Save draft' }).click();

  await expect(page).toHaveURL(/\/events\/new$/);
  const banner = page.getByRole('group', { name: 'The event was not saved' });
  await expect(banner).toBeVisible();
  await expect(banner.getByText('Event number EVT-2026-901 is already in use')).toBeVisible();
  // No Field renders a validation message: the 409 is never a field-level error.
  await expect(page.locator('form').getByRole('alert')).toHaveCount(0);
});

// --- The period detail's facts, and the edit route (FR-6e, FR-42b) -------------

test('a period event’s detail renders the Dates and Roster facts, not the window pair', async ({
  page,
}) => {
  await open(page, '/events/event-period');

  const summary = page.getByRole('region', { name: 'Event summary' });
  await expect(summary).toBeVisible();
  // FR-6e (owner 2026-12-01): a period's first two facts are Dates and Roster.
  await expect(summary.getByText('Dates', { exact: true })).toBeVisible();
  await expect(summary.getByText('Roster', { exact: true })).toBeVisible();
  await expect(summary.getByText('Next occurrence')).toHaveCount(0);
  await expect(summary.getByText('Occurrences', { exact: true })).toHaveCount(0);
  // The roster is the list's own figure, stated once with the audience's name.
  await expect(summary.getByText(/Choir, at every date/)).toBeVisible();
});

test('the edit form saves the identity and draws a standalone event’s dates read-only', async ({
  page,
  gateway,
}) => {
  await open(page, '/events/event-2/edit');

  await expect(page.getByRole('heading', { level: 1, name: 'Edit event' })).toBeVisible();
  // FR-42b (owner 2026-11-25): the edit carries no occurrence write, so the stored
  // dates are values - no date or time input, no Add date, no row verb.
  const dates = page.getByRole('table', { name: 'Event dates' });
  await expect(dates).toBeVisible();
  await expect(dates.getByRole('textbox')).toHaveCount(0);
  await expect(dates.getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add date' })).toHaveCount(0);

  await page.getByLabel(/^Name/).fill('Leaders retreat, renamed');
  await page.getByRole('button', { name: 'Save changes' }).click();

  await expect(page).toHaveURL(/\/events\/event-2$/);
  expect(gateway.lastEventPatch).toMatchObject({ name: 'Leaders retreat, renamed' });
});

// --- The detail's write verbs (FR-42e, AC-62) -------------------------------

test('Archive makes the event read-only and removes every write verb', async ({
  page,
  gateway,
}) => {
  await open(page, '/events/event-1');
  await expect(page.getByRole('heading', { level: 1, name: 'Sunday Service' })).toBeVisible();

  // An active parent offers Edit and Archive in the one menu, with Refresh bare.
  await expect(page.getByRole('button', { name: 'Refresh' })).toBeVisible();
  await openActions(page);
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem', { name: 'Edit' })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Publish' })).toHaveCount(0);
  await menu.getByRole('menuitem', { name: 'Archive' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Archive this event?' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Archive event' }).click();

  // AC-62: every write verb is absent, no Restore is offered, and the page says it is read-only.
  await expect(page.getByText('This event is archived')).toBeVisible();
  await expect(
    page.getByTestId('event-identity').getByText('Archived', { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Actions', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Refresh' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Restore' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Cancel / })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add schedule version' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add exception' })).toHaveCount(0);

  expect(gateway.lastEventArchive).toEqual({ eventId: 'event-1' });
});

test('the draft detail publishes through the pick when two templates match', async ({
  page,
  gateway,
}) => {
  // FR-98/AC-56: two offerable matches answer `422 template_ambiguous`; the pick
  // opens with no default, and the retry carries the chosen `templateId`.
  gateway.publishDoor = 'ambiguous';
  await open(page, '/events/event-publish-door');

  await page.getByRole('button', { name: 'Publish' }).click();
  const dialog = page.getByRole('dialog', { name: 'Several templates match this event' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Publish' })).toBeDisabled();
  await expect(dialog.getByText(/no_matching_template/)).toBeVisible();

  await dialog.getByRole('combobox', { name: 'Template' }).click();
  await page.getByRole('option', { name: /Evening welcome/ }).click();
  await dialog.getByRole('button', { name: 'Publish' }).click();

  await expect(page.getByTestId('publish-outcome')).toContainText('Plan opened');
  await expect(page.getByTestId('publish-outcome')).toContainText('Evening welcome · r3');
  expect(gateway.lastEventPatch).toEqual({ status: 'active', templateId: 'template-welcome' });
});

test('the pick and the typed acknowledgement travel together when both are required', async ({
  page,
  gateway,
}) => {
  // P1/FR-98: the server resolves the template before the acknowledgement check,
  // so two matches AND a reach over the threshold refuse twice. The last retry
  // must carry the pick and the note: dropping either loops the door forever.
  gateway.publishDoor = 'ambiguous-acknowledgement';
  await open(page, '/events/event-publish-door');

  await page.getByRole('button', { name: 'Publish' }).click();
  const pick = page.getByRole('dialog', { name: 'Several templates match this event' });
  await expect(pick).toBeVisible();
  await pick.getByRole('combobox', { name: 'Template' }).click();
  await page.getByRole('option', { name: /Evening welcome/ }).click();
  await pick.getByRole('button', { name: 'Publish' }).click();

  // The pick's retry answers `acknowledgement_required`; the typed check opens
  // and the pick is still held - the body that produced it carried the pick alone.
  const ack = page.getByRole('dialog', { name: 'Type the count to confirm' });
  await expect(ack).toBeVisible();
  expect(gateway.lastEventPatch).toEqual({ status: 'active', templateId: 'template-welcome' });

  await ack.getByRole('textbox', { name: 'Type 96 to confirm' }).fill('96');
  await ack.getByRole('button', { name: 'Publish' }).click();

  await expect(page.getByTestId('publish-outcome')).toContainText('Plan opened');
  await expect(page.getByTestId('publish-outcome')).toContainText('Evening welcome · r3');
  expect(gateway.lastEventPatch).toEqual({
    status: 'active',
    templateId: 'template-welcome',
    acknowledgement: { note: '96' },
  });
});

test('a held publish warns, names the coverage reason and claims no plan', async ({
  page,
  gateway,
}) => {
  // FR-98/FR-99: a structural fault publishes the event active with no plan row;
  // the door re-reads the plan and the warning names the derived hold.
  gateway.publishDoor = 'held';
  await open(page, '/events/event-publish-door');

  await page.getByRole('button', { name: 'Publish' }).click();

  const held = page.getByTestId('publish-outcome');
  await expect(held).toContainText('The event is active, but no plan opened');
  await expect(held).toContainText('Held — the cadence is too coarse for a starts slot');
  await expect(held).toContainText('nothing is in force and nothing was sent');
  await expect(page.getByText('Plan opened', { exact: true })).toHaveCount(0);
  // Active now, so the draft's Publish verb is gone; Open plan stays the card's.
  await expect(page.getByRole('button', { name: 'Publish' })).toHaveCount(0);
  await expect(page.getByTestId('plan-status-card')).toContainText('Held');
});

test('Cancel on an occurrence row collects a reason and shows it in the row', async ({
  page,
  gateway,
}) => {
  await open(page, '/events/event-2');
  const occurrences = page.getByRole('table', { name: 'Event occurrences' });
  await occurrences.getByRole('button', { name: 'More actions for Jan 10, 2026' }).click();
  await page.getByRole('menuitem', { name: 'Cancel' }).click();

  const dialog = page.getByRole('dialog', { name: 'Cancel this date' });
  await expect(dialog).toBeVisible();
  // AC-64: a blank reason is refused here, so `reason_required` is never reached.
  await dialog.getByRole('button', { name: 'Cancel date' }).click();
  await expect(dialog.getByText('Enter a reason for cancelling this date.')).toBeVisible();
  expect(gateway.lastOccurrenceCancel).toBeNull();

  await dialog.getByRole('textbox', { name: 'Reason' }).fill('Public holiday');
  await dialog.getByRole('button', { name: 'Cancel date' }).click();

  // AC-62: the success state names the cancelled date, states that no plan is
  // in force for this event, and offers Close (the change-notice door only
  // appears when a revision is in force).
  const success = page.getByRole('dialog', { name: 'Date cancelled' });
  await expect(success).toBeVisible();
  await expect(
    success.getByText('No plan is in force for this event, so there is no change notice to send.'),
  ).toBeVisible();
  await success.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const january = occurrences.getByRole('row', { name: /Jan 10, 2026/ });
  await expect(january.getByText('Cancelled', { exact: true }).first()).toBeVisible();
  await expect(january.getByText('Reason: Public holiday')).toBeVisible();

  expect(gateway.lastOccurrenceCancel).toEqual({
    eventId: 'event-2',
    date: '2026-01-10',
    body: { note: 'Public holiday' },
  });
});

test('Add schedule version appends a version built from the closed vocabulary', async ({
  page,
  gateway,
}) => {
  await open(page, '/events/series-1');
  await page.getByRole('tab', { name: /^Recurrence/ }).click();
  await page.getByRole('button', { name: 'Add schedule version' }).click();

  const dialog = page.getByRole('dialog', { name: 'Add schedule version' });
  await expect(dialog).toBeVisible();
  // AC-63: the form never offers a raw RRULE field.
  await expect(dialog.getByRole('textbox', { name: /Recurrence rule/ })).toHaveCount(0);

  await dialog.getByLabel('Effective from').fill('2026-06-07');
  await dialog.getByRole('combobox', { name: 'Repeats' }).click();
  // Fluent portals the option list outside the dialog surface.
  await page.getByRole('option', { name: 'Fortnightly' }).click();
  await dialog.getByRole('button', { name: 'Add version' }).click();

  const versions = page.getByRole('table', { name: 'Recurrence' });
  await expect(versions.getByText('Fortnightly', { exact: true })).toBeVisible();
  await expect(versions.getByText('Jun 7, 2026', { exact: true })).toBeVisible();

  // FR-42f: a weekly rule that carries INTERVAL is stored with WKST=SU, because
  // RFC 5545 counts interval weeks from the week start while the church week
  // begins on Sunday.
  expect(gateway.lastScheduleVersion).toEqual({
    eventId: 'series-1',
    body: {
      effectiveFrom: '2026-06-07',
      rrule: 'FREQ=WEEKLY;INTERVAL=2;WKST=SU;BYDAY=SU',
      endsOn: null,
    },
  });
});

test('Add exception offers extra dates only and shows the added date', async ({
  page,
  gateway,
}) => {
  await open(page, '/events/series-1');
  await page.getByRole('tab', { name: /^Recurrence/ }).click();
  await page.getByRole('button', { name: 'Add exception' }).click();

  const dialog = page.getByRole('dialog', { name: 'Add exception' });
  await expect(dialog).toBeVisible();
  // FR-42e: the cancelled kind is not authored from the UI.
  await expect(dialog.getByRole('combobox', { name: /Kind/ })).toHaveCount(0);

  await dialog.getByLabel('Date').fill('2026-11-29');
  await dialog.getByLabel('Note (optional)').fill('Harvest thanksgiving');
  await dialog.getByRole('button', { name: 'Add extra date' }).click();

  const exceptions = page.getByRole('table', { name: 'Recurrence' });
  await expect(exceptions.getByText('Nov 29, 2026', { exact: true })).toBeVisible();
  await expect(exceptions.getByText('Harvest thanksgiving')).toBeVisible();

  expect(gateway.lastException).toEqual({
    eventId: 'series-1',
    body: { date: '2026-11-29', kind: 'extra', note: 'Harvest thanksgiving' },
  });
});

test("Remove deletes one date's exception directive", async ({ page, gateway }) => {
  await open(page, '/events/series-1');
  await page.getByRole('tab', { name: /^Recurrence/ }).click();
  const recurrence = page.getByRole('table', { name: 'Recurrence' });
  await recurrence.getByRole('button', { name: 'Remove exception on Jan 11, 2026' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Remove exception' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Remove exception' }).click();

  await expect(recurrence.getByRole('row', { name: /Jan 11, 2026/ })).toHaveCount(0);
  expect(gateway.lastExceptionDelete).toEqual({ eventId: 'series-1', date: '2026-01-11' });
});
