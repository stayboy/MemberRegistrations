import { expect, open, openActions, seedSession, test } from './fixtures';

/**
 * The Deliveries sub-page and the member notification drawer (FR-49, FR-51,
 * FR-52, FR-53; AC-49, AC-53, AC-55, AC-57). The shell's routes and the a11y
 * screens are `shell.spec.ts`'s and `axe.spec.ts`'s.
 */
test.describe('deliveries and the member notification drawer', () => {
  test.beforeEach(async ({ page }) => {
    await seedSession(page);
  });

  test('draws the counts, the rail, the filter bar and the nine-column grid', async ({ page }) => {
    await open(page, '/notifications/deliveries');

    await expect(page.getByRole('heading', { level: 1, name: 'Deliveries' })).toBeVisible();
    await expect(page.getByText('12 retryable · 4 terminal', { exact: true })).toBeVisible();
    await expect(page.getByText('8 of 2,134 in view · 12 retryable · 4 terminal')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Today' })).toBeVisible();
    await expect(page.getByRole('button', { name: '7 days' })).toBeVisible();
    await expect(page.getByRole('button', { name: '30 days' })).toBeVisible();
    // No Message search: the full-history search is its own round.
    await expect(page.getByRole('button', { name: 'Message search' })).toHaveCount(0);

    const table = page.getByRole('table', { name: 'Deliveries' });
    await expect(table).toBeVisible();
    await expect(table.getByRole('button', { name: /Kwame Asante/ })).toBeVisible();
    await expect(table.getByRole('link', { name: 'Sunday Service' }).first()).toHaveAttribute(
      'href',
      '#/events/event-1/notifications',
    );
    await expect(table.getByRole('button', { name: 'Replay' }).first()).toBeVisible();
    await expect(table.getByRole('button', { name: 'Retry' }).first()).toBeVisible();
    await expect(table.getByRole('button', { name: 'Open preferences' })).toBeVisible();
  });

  test('the status select and the search narrow the grid server-side', async ({ page }) => {
    await open(page, '/notifications/deliveries');
    await expect(page.getByRole('table', { name: 'Deliveries' })).toBeVisible();

    await page.getByRole('combobox', { name: 'Filter by status' }).click();
    await page.getByRole('option', { name: 'Retryable failures (12)' }).click();

    const table = page.getByRole('table', { name: 'Deliveries' });
    await expect(table.getByText('Adaeze Okonkwo')).toBeVisible();
    await expect(table.getByText('Emeka Balogun')).toHaveCount(0);
    // Selection is offered in the retryable filter, over the retryable rows only.
    await expect(table.getByRole('checkbox')).toHaveCount(13);

    await page.getByRole('combobox', { name: 'Filter by status' }).click();
    await page.getByRole('option', { name: 'Any status' }).click();
    await page.getByRole('searchbox', { name: /Search deliveries/ }).fill('Carols');
    await expect(table.getByText('Adaeze Okonkwo')).toBeVisible();
    await expect(table.getByText('Kwame Asante')).toHaveCount(0);
  });

  test('retries the retryable failures after naming the count and excluding terminal rows', async ({
    page,
  }) => {
    await open(page, '/notifications/deliveries');
    await expect(page.getByRole('table', { name: 'Deliveries' })).toBeVisible();

    await page.getByRole('combobox', { name: 'Filter by status' }).click();
    await page.getByRole('option', { name: 'Failed' }).click();
    await expect(page.getByRole('listbox')).toHaveCount(0);

    const table = page.getByRole('table', { name: 'Deliveries' });
    await expect(table.getByText('Emeka Balogun')).toBeVisible();
    await expect(table.getByRole('checkbox')).toHaveCount(13);
    const selectAll = table.getByRole('checkbox').first();
    await selectAll.click();
    await expect(selectAll).toBeChecked();

    await page.getByRole('button', { name: 'Retry the retryable failures (12)' }).click();
    const dialog = page.getByRole('dialog', { name: 'Retry 12 selected deliveries?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/The other 4 failures are terminal/)).toBeVisible();
    await expect(dialog.getByText(/3 provider rejected/)).toBeVisible();

    await dialog.getByRole('button', { name: 'Retry 12 selected' }).click();
    await expect(page.getByText('Retry complete')).toBeVisible();
    await expect(page.getByText(/12 deliveries were retried/)).toBeVisible();
  });

  test('opens the replay confirmation for a sent delivery', async ({ page }) => {
    await open(page, '/notifications/deliveries');

    const table = page.getByRole('table', { name: 'Deliveries' });
    await table.getByRole('button', { name: 'Replay' }).first().click();

    const dialog = page.getByRole('dialog', { name: 'Replay this notification?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/originally sent/)).toBeVisible();
    await expect(dialog.getByText(/Replay sends a second copy/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toHaveCount(0);
  });

  test('opens the drawer from the grid member cell without leaving the page', async ({ page }) => {
    await open(page, '/notifications/deliveries');

    await page
      .getByRole('table', { name: 'Deliveries' })
      .getByRole('button', { name: /Kwame Asante/ })
      .click();

    const drawer = page.getByRole('dialog', { name: /Member notifications for Kwame Asante/ });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('tab', { name: 'Inbox' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(drawer.getByText('2 pending · 3 messages shown')).toBeVisible();
    await expect(
      drawer.getByText('This Sunday we meet at 09:00 in the Main Hall. Doors open at 08:30.'),
    ).toBeVisible();

    await drawer.getByRole('tab', { name: 'Deliveries' }).click();
    await expect(
      drawer.getByRole('table', { name: 'Deliveries for Sunday Service' }),
    ).toBeVisible();
    await expect(
      drawer.getByRole('button', { name: 'Retry the retryable failures (1)' }),
    ).toBeVisible();

    await drawer.getByRole('button', { name: 'Close' }).click();
    await expect(drawer).toHaveCount(0);
    await expect(page.getByRole('table', { name: 'Deliveries' })).toBeVisible();
  });

  test('opens the same drawer from the member record page and the panel links it', async ({
    page,
  }) => {
    await open(page, '/members/M-1001');
    await expect(page.getByRole('heading', { level: 1, name: /Kwame Asante/ })).toBeVisible();

    const panel = page.getByTestId('member-notifications-panel');
    await expect(panel.getByRole('heading', { name: 'Notifications' })).toBeVisible();
    await expect(panel.getByText('Upcoming')).toBeVisible();
    await expect(panel.getByText('Recently sent')).toBeVisible();
    await expect(panel.getByText('Mutes & blocks')).toBeVisible();
    await expect(panel.getByText(/via In person/)).toBeVisible();
    await expect(panel.getByText(/via By phone/)).toBeVisible();

    await panel.getByRole('button', { name: 'Inbox (2)' }).click();
    const drawer = page.getByRole('dialog', { name: /Member notifications for Kwame Asante/ });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('tab', { name: 'Inbox' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await drawer.getByRole('button', { name: 'Close' }).click();

    await panel.getByRole('button', { name: /Announce · Youth Night/ }).click();
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('tab', { name: 'Deliveries' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await drawer.getByRole('button', { name: 'Close' }).click();

    await openActions(page);
    await page.getByRole('menuitem', { name: 'Notifications' }).click();
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('tab', { name: 'Inbox' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });
});
