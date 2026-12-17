import { expect, open, seedSession, test } from './fixtures';

/**
 * The Notifications slice's own e2e: the landing renders its library from one
 * read and filters it, and **New template** reaches the editor. The shell's
 * top-nav and sub-nav shape is `shell.spec.ts`'s, and the a11y screens are
 * `axe.spec.ts`'s.
 */
test.describe('notifications', () => {
  test.beforeEach(async ({ page }) => {
    await seedSession(page);
  });

  test('the templates landing lists the library, its chips and its meta', async ({ page }) => {
    await open(page, '/notifications/templates');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Notification templates' }),
    ).toBeVisible();
    const table = page.getByRole('table', { name: 'Notification templates' });
    await expect(table).toBeVisible();

    // One unfiltered read: every chip carries a real count and the meta is
    // derived from the same rows.
    await expect(page.getByText('8 of 8 in view · 11 matching events · 8 in force')).toBeVisible();
    await expect(page.getByRole('button', { name: 'All 8' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Draft 2' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ready 4' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Archived 2' })).toBeVisible();

    // P-1: the identity is the name and the archived row carries no trigger.
    await expect(table.getByRole('link', { name: 'Sunday reminder' })).toHaveAttribute(
      'href',
      '#/notifications/templates/template-1',
    );
    await expect(table.getByRole('button', { name: 'Actions for Sunday reminder' })).toBeVisible();
    await expect(table.getByRole('button', { name: 'Actions for Old pattern' })).toHaveCount(0);
    await expect(table.getByText('archived · in force on 3')).toBeVisible();
  });

  test('the chips and the search narrow the same response', async ({ page }) => {
    await open(page, '/notifications/templates');
    await expect(page.getByRole('table', { name: 'Notification templates' })).toBeVisible();

    await page.getByRole('button', { name: 'Draft 2' }).click();
    await expect(page.getByText('2 of 8 in view · 3 matching events · 1 in force')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Leaders retreat' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sunday reminder' })).toHaveCount(0);

    await page.getByRole('button', { name: 'All 8' }).click();
    await expect(page.getByRole('link', { name: 'Sunday reminder' })).toBeVisible();

    await page.getByRole('searchbox').fill('communion');
    await expect(page.getByRole('link', { name: 'Communion Week announce' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sunday reminder' })).toHaveCount(0);
    await expect(page.getByText('1 of 1 in view · 3 matching events · 0 in force')).toBeVisible();
  });

  test('New template reaches the record editor', async ({ page }) => {
    await open(page, '/notifications/templates');

    await page.getByRole('button', { name: 'New template' }).click();

    await expect(page).toHaveURL(/#\/notifications\/templates\/new$/);
    await expect(page.getByRole('heading', { level: 1, name: 'New template' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Description' })).toBeVisible();
    // One verb: Save draft renders visibly and no `Actions` menu is drawn (AC-50).
    await expect(page.getByRole('button', { name: 'Save draft' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Actions' })).toHaveCount(0);
    // U1b-1 leg 4.2: the schedule panel arrived, and a new template honestly
    // says its slots are stored with its first save instead.
    await expect(page.getByText('Schedule & content')).toBeVisible();
    await expect(page.getByText('Save the draft first')).toBeVisible();
    await expect(page.getByText('Arrives with the next slice')).toHaveCount(0);
  });

  test('the editor strip carries three panes and the Revisions grid', async ({ page }) => {
    await open(page, '/notifications/templates/template-1');
    await expect(page.getByRole('heading', { level: 1, name: 'Sunday reminder' })).toBeVisible();

    // The page-level strip replaces the retired wrapper panel: Title Case labels
    // with the count appended (P-4), landing on Schedule.
    await expect(page.getByRole('tab', { name: 'Schedule 2', selected: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Content Variables 16' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Revisions 3' })).toBeVisible();
    // The plan line under the title says which revision serves and how many
    // plans hold which revision, from the same read the Revisions card counts.
    await expect(page.getByText('r2 · superseded — r3 is what new revisions use')).toBeVisible();
    await expect(page.getByText('4 plans frozen: 3 at r3, 1 still at r2')).toBeVisible();

    // The rail carries Matching events and In force only: no Revisions disclosure.
    await expect(page.getByRole('region', { name: 'Matching events' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Revisions/ })).toHaveCount(0);

    // Content Variables is its own pane, the sixteen names in two groups.
    await page.getByRole('tab', { name: 'Content Variables 16' }).click();
    const variables = page.getByRole('tabpanel', { name: 'Content Variables 16' });
    await expect(variables.getByText('16 names · 2 groups')).toBeVisible();
    await expect(variables.getByText('{{firstName}}')).toBeVisible();
    await expect(variables.getByText('{{reminderCount}}')).toBeVisible();

    // The Revisions pane: four columns newest first, the head bold on its
    // instant, the ready revision serving, the reason clamped and the compiled
    // summary behind a hover card (no tooltip, no expanded row).
    await page.getByRole('tab', { name: 'Revisions 3' }).click();
    const pane = page.getByRole('tabpanel', { name: 'Revisions 3' });
    await expect(pane.getByText('3 revisions · newest first')).toBeVisible();
    await expect(pane.getByText('frozen by 4 plans')).toBeVisible();
    const table = pane.getByRole('table', { name: "The template's revisions, newest first" });
    await expect(table.getByRole('columnheader', { name: 'Revision' })).toBeVisible();
    const headRow = table.getByRole('row').nth(1);
    await expect(headRow.locator('strong')).toHaveText('r3');
    await expect(headRow).toContainText('serving');
    await expect(pane.getByText(/A save writes a draft/)).toBeVisible();

    await pane.getByRole('button', { name: 'Why r3 changed' }).hover();
    await expect(page.getByText('What changed since r2')).toBeVisible();
    await expect(page.getByText('Why this revision?')).toBeVisible();
  });

  test('the preview draws one slot on one channel and sends the sample it shows', async ({
    page,
  }) => {
    await open(page, '/notifications/templates/template-1');
    await expect(page.getByRole('table', { name: 'Slots' })).toBeVisible();

    // The sample the picker shows is the id the request carries (FR-78, AC-85).
    const requested = page.waitForRequest(
      (request) =>
        request.url().includes('/notification-templates/template-1/preview') &&
        request.url().includes('sampleEventId=event-1'),
    );
    await page.getByRole('button', { name: 'Preview' }).click();
    await requested;

    const dialog = page.getByRole('dialog', { name: /Preview · revision 3/ });
    await expect(dialog).toBeVisible();
    // One pair at a time: the pager names the channels and the block draws the
    // chosen one; the email is the server's document in a sandboxed frame.
    await expect(dialog.getByRole('tab', { name: 'Email' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const frame = dialog.frameLocator(
      'iframe[title="The email as it sends, in a sandboxed frame"]',
    );
    await expect(frame.getByRole('heading', { name: 'Sunday Service' })).toBeVisible();

    await dialog.getByRole('tab', { name: 'SMS' }).click();
    await expect(
      dialog.getByText('Sample recipient, Sunday Service is on 2026-01-04.'),
    ).toBeVisible();
  });

  test('Save and preview renders the stored revision the save produced', async ({ page }) => {
    await open(page, '/notifications/templates/template-1');
    const row = page.getByRole('row').filter({ hasText: 'Reminder' }).first();
    await row.getByRole('button', { name: /^SMS: / }).click();

    const dialog = page.getByRole('dialog', { name: 'Reminder · slot 2' });
    await expect(dialog).toBeVisible();
    // The gate is shut until this wizard saves (FR-78, AC-111).
    await expect(dialog.getByRole('button', { name: /^Preview/ })).toBeDisabled();

    const written = page.waitForResponse(
      (response) =>
        response.request().method() === 'PUT' &&
        response.url().includes('/notification-templates/template-1'),
    );
    await dialog.getByRole('button', { name: 'Save and preview' }).click();
    await written;

    // The step stays open on the stored revision, named from the PUT's identity.
    await expect(dialog.getByRole('button', { name: /^Preview/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
    await expect(dialog.getByText('revision 4', { exact: false })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Full preview' })).toBeEnabled();
  });

  test('the Reasons page retires a reason and the composer stops offering it', async ({ page }) => {
    // AC-105: the catalogue is managed here, and a retired reason leaves the
    // composer while its row stays readable (FR-83, drawing 50).
    await open(page, '/notifications/reasons');
    await expect(page.getByRole('heading', { level: 1, name: 'Change reasons' })).toBeVisible();
    const table = page.getByRole('table', { name: 'Change reasons' });
    await expect(table).toBeVisible();

    const row = table.getByRole('row').filter({ hasText: 'Public holiday' });
    await row.getByRole('button', { name: 'Actions for Public holiday' }).click();
    await page.getByRole('menuitem', { name: 'Retire' }).click();

    // Retire is immediate: the row stays, now Retired, and the chips follow.
    await expect(row.getByText('Retired')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retired 2' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Live 3' })).toBeVisible();

    // A retired row's menu holds Edit only.
    await row.getByRole('button', { name: 'Actions for Public holiday' }).click();
    await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Retire' })).toHaveCount(0);

    // The composer reads "today" to decide whether the date still stands; pin
    // the clock to the composer fixture's own day (2026-12-06) before opening it.
    await page.clock.setFixedTime(new Date('2026-12-06T12:00:00.000Z'));
    await open(page, '/events/event-compose/notifications?compose=2026-12-13');
    await expect(
      page.getByRole('dialog', { name: 'Send a change notice - Sunday Service' }),
    ).toBeVisible();
    await page.getByRole('combobox', { name: 'Reason template' }).click();
    await expect(
      page.getByRole('option', { name: 'Cancellation - venue unavailable' }),
    ).toBeVisible();
    await expect(page.getByRole('option', { name: 'Public holiday' })).toHaveCount(0);
  });

  test('the editor creates a reason and the composer offers it', async ({ page }) => {
    // AC-105 (grill Q3, Q11): one dialog creates a reason, and the composer's
    // Why dropdown - which reads the same catalogue - offers it next.
    await open(page, '/notifications/reasons');
    await expect(page.getByRole('table', { name: 'Change reasons' })).toBeVisible();

    await page.getByRole('button', { name: 'New reason' }).click();
    const dialog = page.getByRole('dialog', { name: 'New reason' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('textbox', { name: 'Label' }).fill('Roofing finished');
    await dialog.getByRole('combobox', { name: 'About' }).click();
    await page.getByRole('option', { name: 'One date' }).click();
    await dialog
      .getByRole('textbox', { name: 'Body' })
      .fill('Sunday Service on {{occurrenceDate}} is cancelled. {{reason}}');
    // The fixed sample renders the body the officer wrote, measured, uncapped.
    await expect(dialog.getByText(/Sample recipient · \d+ segments?/)).toBeVisible();

    await dialog.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(dialog.getByText('Saving does not send.', { exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Save reason' }).click();

    // The save closes the dialog and the page refetches: the new row is drawn
    // and the chips count it.
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('table', { name: 'Change reasons' })).toContainText(
      'Roofing finished',
    );
    await expect(page.getByRole('button', { name: 'Live 5' })).toBeVisible();

    await page.clock.setFixedTime(new Date('2026-12-06T12:00:00.000Z'));
    await open(page, '/events/event-compose/notifications?compose=2026-12-13');
    await expect(
      page.getByRole('dialog', { name: 'Send a change notice - Sunday Service' }),
    ).toBeVisible();
    await page.getByRole('combobox', { name: 'Reason template' }).click();
    await expect(page.getByRole('option', { name: 'Roofing finished' })).toBeVisible();
  });

  test('an edit to a reason’s body reaches the composer’s render', async ({ page }) => {
    // AC-105 (grill Q7): Edit writes the same catalogue the composer reads, so
    // the next notice composed from that reason renders the edited body.
    await open(page, '/notifications/reasons');
    const row = page
      .getByRole('table', { name: 'Change reasons' })
      .getByRole('row')
      .filter({ hasText: 'Cancellation - leader unavailable' });
    await row
      .getByRole('button', { name: 'Actions for Cancellation - leader unavailable' })
      .click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();

    const dialog = page.getByRole('dialog', {
      name: 'Edit reason — Cancellation - leader unavailable',
    });
    await expect(dialog).toBeVisible();
    await dialog
      .getByRole('textbox', { name: 'Body' })
      .fill('Our leader is unavailable: {{reason}} Roofing finished early.');
    // The rail's own Review step: the reason drafts an email, so Next would land
    // on Email rather than Review.
    await dialog
      .getByRole('navigation', { name: 'Reason steps' })
      .getByRole('button', { name: /^Review/ })
      .click();
    await expect(
      dialog.getByText('Our leader is unavailable: {{reason}} Roofing finished early.'),
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'Save reason' }).click();
    await expect(dialog).toHaveCount(0);

    await page.clock.setFixedTime(new Date('2026-12-06T12:00:00.000Z'));
    await open(page, '/events/event-compose/notifications?compose=2026-12-13');
    await page.getByRole('combobox', { name: 'Reason template' }).click();
    await page.getByRole('option', { name: 'Cancellation - leader unavailable' }).click();
    await page.getByLabel('Reason for the change').fill('Roofing finished early.');
    await page.getByRole('button', { name: 'Next', exact: true }).click();

    // Content's SMS page draws the composed date's own render.
    await expect(page.getByText('What each channel sends', { exact: true })).toBeVisible();
    await expect(
      page.getByText(/Our leader is unavailable: Roofing finished early\./),
    ).toBeVisible();
  });
});
