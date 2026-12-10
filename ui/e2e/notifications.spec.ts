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
});
