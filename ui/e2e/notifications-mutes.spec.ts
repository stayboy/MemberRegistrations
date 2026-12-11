import { expect, open, seedSession, test } from './fixtures';

/**
 * The Mutes & blocks slice's own e2e (N-12, FR-44, FR-50; AC-54, AC-107): the
 * grouped landing, its client filter and pager, the member's detail with its
 * lift, and the one create dialog with the picker inline.
 *
 * The shell's top-nav and sub-nav shape is `shell.spec.ts`'s, and the a11y
 * screens are `axe.spec.ts`'s.
 */
test.describe('mutes and blocks', () => {
  test.beforeEach(async ({ page }) => {
    await seedSession(page);
  });

  test('the landing lists one row per member with the counts, the meta and the pager', async ({
    page,
  }) => {
    await open(page, '/notifications/mutes-blocks');

    await expect(page.getByRole('heading', { level: 1, name: 'Mutes & blocks' })).toBeVisible();
    const table = page.getByRole('table', { name: 'Live mutes and blocks' });
    await expect(table).toBeVisible();

    // The chips count members, so Mutes and Blocks add up past All.
    await expect(page.getByRole('button', { name: 'All 13' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mutes 12' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Blocks 5' })).toBeVisible();
    await expect(page.getByText('10 of 13 in view')).toBeVisible();
    await expect(page.getByText('Page 1 of 2 · 10 per page')).toBeVisible();

    // The identity links to the member's own detail page.
    await expect(table.getByRole('link', { name: 'Adaeze Okonkwo (Female, 34y)' })).toHaveAttribute(
      'href',
      '#/notifications/mutes-blocks/M-0431',
    );
    await expect(table.getByText('Muted 2')).toBeVisible();
    await expect(table.getByText('Blocked 1').first()).toBeVisible();

    // The landing carries no lift: the row's menu opens the member's record.
    await table.getByRole('button', { name: 'Actions for Adaeze Okonkwo' }).click();
    await expect(page.getByRole('menuitem', { name: 'Open member record' })).toBeVisible();
    await expect(
      page.getByRole('menuitem', { name: 'New mute or block for this member' }),
    ).toBeVisible();
  });

  test('the chips and the search narrow the same response', async ({ page }) => {
    await open(page, '/notifications/mutes-blocks');
    await expect(page.getByRole('table', { name: 'Live mutes and blocks' })).toBeVisible();

    await page.getByRole('button', { name: 'Blocks 5' }).click();
    await expect(page.getByText('5 of 5 in view')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Chukwuemeka Obi (Male, 33y)' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ama Serwaa (Female, 31y)' })).toHaveCount(0);

    await page.getByRole('button', { name: 'All 13' }).click();
    await expect(page.getByText('10 of 13 in view')).toBeVisible();

    await page.getByRole('searchbox').fill('balogun');
    await expect(page.getByText('1 of 1 in view')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Emeka Balogun (Male, 41y)' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ama Serwaa (Female, 31y)' })).toHaveCount(0);
  });

  test('the member detail lists the preferences and lifts one', async ({ page }) => {
    await open(page, '/notifications/mutes-blocks/M-0431');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Adaeze Okonkwo (Female, 34y)' }),
    ).toBeVisible();
    const table = page.getByRole('table', {
      name: 'Live mutes and blocks for Adaeze Okonkwo',
    });
    await expect(table).toBeVisible();
    await expect(table.getByText('Communion Week (period)')).toBeVisible();
    await expect(table.getByText('Sunday Service (event)')).toBeVisible();
    await expect(table.getByText('WhatsApp')).toBeVisible();
    // Every row carries its own verb.
    await expect(table.getByRole('button', { name: 'Unmute' }).first()).toBeVisible();
    await expect(table.getByRole('button', { name: 'Unblock' })).toBeVisible();

    await table.getByRole('button', { name: 'Unmute' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Unmute Communion Week?' });
    await expect(dialog).toBeVisible();
    // The method is never preselected, and the confirm waits for both.
    await expect(dialog.getByRole('radio', { name: 'In person' })).not.toBeChecked();
    await expect(dialog.getByRole('radio', { name: 'By phone' })).not.toBeChecked();
    await expect(dialog.getByRole('button', { name: 'Unmute' })).toBeDisabled();

    await dialog.getByRole('radio', { name: 'In person' }).click();
    await dialog.getByRole('textbox', { name: 'Reference' }).fill('Asked at the desk');
    await dialog.getByRole('button', { name: 'Unmute' }).click();

    await expect(page.getByText('Preference lifted')).toBeVisible();
    await expect(dialog).toHaveCount(0);
  });

  test('the create dialog is one dialog with the member picker inline', async ({ page }) => {
    await open(page, '/notifications/mutes-blocks');

    await page.getByRole('button', { name: 'New mute or block' }).click();
    const dialog = page.getByRole('dialog', { name: 'New mute or block' });
    await expect(dialog).toBeVisible();
    // The picker is inline: one dialog, never a second one.
    await expect(dialog.getByRole('combobox', { name: 'Member' })).toBeVisible();
    await expect(dialog.getByRole('radio', { name: 'Mute an event' })).toBeVisible();
    await expect(dialog.getByRole('radio', { name: 'Mute a period' })).toBeVisible();
    await expect(dialog.getByRole('radio', { name: 'Block a channel' })).toBeVisible();
    // The kinds live in the event branch; the occurrence control is nowhere.
    await expect(dialog.getByRole('checkbox', { name: 'Reminders' })).toBeVisible();
    await expect(dialog.getByText(/occurrence/i)).toHaveCount(0);

    // The block branch carries the channel, the duration and the reason.
    await dialog.getByRole('radio', { name: 'Block a channel' }).click();
    await expect(dialog.getByRole('checkbox', { name: 'Reminders' })).toHaveCount(0);
    await expect(dialog.getByRole('radio', { name: 'SMS' })).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: /Reason/ })).toBeVisible();
    await expect(dialog.getByText('0/200')).toBeVisible();
  });

  test('a create lands the officer on that member detail', async ({ page }) => {
    await open(page, '/notifications/mutes-blocks');

    await page.getByRole('button', { name: 'New mute or block' }).click();
    const dialog = page.getByRole('dialog', { name: 'New mute or block' });
    await dialog.getByRole('combobox', { name: 'Member' }).click();
    await dialog.getByRole('combobox', { name: 'Member' }).fill('Kwame');
    await page.getByRole('option', { name: /Kwame Asante/ }).click();
    await dialog.getByRole('combobox', { name: 'Event' }).click();
    await page.getByRole('option', { name: 'Sunday Service' }).click();
    await dialog.getByRole('checkbox', { name: 'Reminders' }).click();
    await dialog.getByRole('radio', { name: '90 days' }).click();
    await dialog.getByRole('radio', { name: 'In person' }).click();
    await dialog.getByRole('textbox', { name: 'Reference' }).fill('Asked at the desk');
    await dialog.getByRole('button', { name: 'Set mute' }).click();

    await expect(page).toHaveURL(/#\/notifications\/mutes-blocks\/M-1001$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Kwame Asante' })).toBeVisible();
  });
});
