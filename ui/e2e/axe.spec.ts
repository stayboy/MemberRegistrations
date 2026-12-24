import AxeBuilder from '@axe-core/playwright';
import type { Page } from 'playwright/test';
import type { AccentId, Scheme } from '../src/theme/brand';
import { expect, open, seedSession, seedTheme, test } from './fixtures';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * The `--colorBrandBackground` each seeded theme must resolve to. Fluent maps
 * this token to ramp stop 80 in the light theme and stop 70 in the dark theme,
 * so the map also proves that accent and scheme both reached the page.
 */
const EXPECTED_BRAND_BACKGROUND: Record<AccentId, Record<Scheme, string>> = {
  fluent: { light: '#0f6cbd', dark: '#115ea3' },
  ocean: { light: '#006994', dark: '#005e85' },
  meadow: { light: '#1c7b37', dark: '#196c30' },
  plum: { light: '#9c1c89', dark: '#891878' },
};

/**
 * A wrong or ignored `seedTheme` must fail here, never silently audit Fluent
 * four times: the scheme marker and the resolved brand token are both checked.
 */
async function expectSeededTheme(page: Page, accent: AccentId, scheme: Scheme): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('data-scheme', scheme);

  const brandBackground = await page.evaluate(() => {
    const provider = document.querySelector('.fui-FluentProvider');
    return provider ? getComputedStyle(provider).getPropertyValue('--colorBrandBackground') : '';
  });

  expect(
    brandBackground.trim().toLowerCase(),
    `the ${accent}/${scheme} theme did not reach the page`,
  ).toBe(EXPECTED_BRAND_BACKGROUND[accent][scheme]);
}

/**
 * A failure names every violating rule, its impact and the failing target, so a
 * red run is actionable without opening the HTML report.
 */
async function audit(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page })
    // Tabster (used by Fluent Provider) inserts invisible focus sentinels with
    // `tabindex="0" aria-hidden="true"`; they are library internals, not app
    // markup, so they are removed from the audit scope rather than rule-disabled.
    .exclude('[data-tabster-dummy]')
    .withTags(AXE_TAGS)
    .analyze();

  const summary = results.violations
    .map((violation) => {
      const targets = violation.nodes.map((node) => node.target.join(' ')).join(' | ');
      return `${violation.id} (${violation.impact ?? 'unknown'}) → ${targets}`;
    })
    .join('\n');

  expect(results.violations, `${label} accessibility violations:\n${summary}`).toEqual([]);
}

const SCREENS = [
  { route: '/members', label: 'members', heading: 'Members' },
  { route: '/events', label: 'events', heading: 'Events' },
  { route: '/events/offerings', label: 'offerings', heading: 'Offerings' },
  { route: '/events/event-1', label: 'event detail', heading: 'Sunday Service' },
  {
    route: '/notifications/templates',
    label: 'notification templates',
    heading: 'Notification templates',
  },
  {
    route: '/notifications/mutes-blocks',
    label: 'mutes and blocks',
    heading: 'Mutes & blocks',
  },
  {
    route: '/notifications/deliveries',
    label: 'deliveries',
    heading: 'Deliveries',
  },
] as const;

/**
 * The template editor is a form with no table, so it is not a `SCREENS` row:
 * the loop asserts a table on every screen. Light mode is enough for the form's
 * own controls, as the other dialogs' dedicated audits are.
 */
test.describe('the template editor', () => {
  test.beforeEach(async ({ page }) => {
    await seedSession(page);
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`/notifications/templates/new passes WCAG 2.2 AA in ${scheme} mode`, async ({ page }) => {
      await seedTheme(page, 'fluent', scheme);
      await open(page, '/notifications/templates/new');
      await expect(page.getByRole('heading', { level: 1, name: 'New template' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Add except' })).toBeVisible();
      await expectSeededTheme(page, 'fluent', scheme);
      await audit(page, `new template (${scheme})`);
    });
  }
});

/**
 * The Mutes & blocks dialogs are their own screens (the create dialog's member
 * picker and its grouped controls, the lift dialog's radios and its reference),
 * so they are audited where they are opened rather than on the landing.
 */
test.describe('the Mutes & blocks dialogs', () => {
  test.beforeEach(async ({ page }) => {
    await seedSession(page);
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`the create dialog passes WCAG 2.2 AA in ${scheme} mode`, async ({ page }) => {
      await seedTheme(page, 'fluent', scheme);
      await open(page, '/notifications/mutes-blocks');
      await expect(page.getByRole('heading', { level: 1, name: 'Mutes & blocks' })).toBeVisible();

      await page.getByRole('button', { name: 'New mute or block' }).click();
      const dialog = page.getByRole('dialog', { name: 'New mute or block' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('combobox', { name: 'Member' })).toBeVisible();
      await expect(dialog.getByRole('checkbox', { name: 'Reminders' })).toBeVisible();

      await expectSeededTheme(page, 'fluent', scheme);
      await audit(page, `mutes and blocks create dialog (${scheme})`);
    });

    test(`the lift dialog passes WCAG 2.2 AA in ${scheme} mode`, async ({ page }) => {
      await seedTheme(page, 'fluent', scheme);
      await open(page, '/notifications/mutes-blocks/M-0431');
      await expect(
        page.getByRole('heading', { level: 1, name: 'Adaeze Okonkwo (Female, 34y)' }),
      ).toBeVisible();

      await page.getByRole('button', { name: 'Unmute' }).first().click();
      const dialog = page.getByRole('dialog', { name: 'Unmute Communion Week?' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('radio', { name: 'In person' })).toBeVisible();
      await expect(dialog.getByRole('textbox', { name: 'Reference' })).toBeVisible();

      await expectSeededTheme(page, 'fluent', scheme);
      await audit(page, `mutes and blocks lift dialog (${scheme})`);
    });
  }
});

/**
 * The event detail's occurrence dialogs are opened states, not the detail
 * screen itself, so the Mark opened confirmation is audited where it is opened.
 */
test.describe('the event detail occurrence dialogs', () => {
  test.beforeEach(async ({ page }) => {
    await seedSession(page);
  });

  test('the Mark opened confirmation passes WCAG 2.2 AA in light mode', async ({ page }) => {
    await seedTheme(page, 'fluent', 'light');
    await page.clock.setFixedTime(new Date('2026-01-04T12:00:00.000Z'));
    await open(page, '/events/event-1');
    await expect(page.getByRole('heading', { level: 1, name: 'Sunday Service' })).toBeVisible();
    await page.getByRole('button', { name: 'More actions for Jan 4, 2026' }).click();
    await page.getByRole('menuitem', { name: 'Mark opened' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/members of this event's audience at this date/)).toBeVisible();
    await expectSeededTheme(page, 'fluent', 'light');
    await audit(page, 'event detail mark opened dialog (light)');
  });
});

/**
 * The member notification drawer and its group retry are their own screens: the
 * tabs, the rendered bodies and the shared retry dialog are opened states, not
 * the Deliveries landing's. The panel's own card is audited with the member
 * record page it lives on.
 */
test.describe('the member notification drawer', () => {
  test.beforeEach(async ({ page }) => {
    await seedSession(page);
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`the drawer passes WCAG 2.2 AA in ${scheme} mode`, async ({ page }) => {
      await seedTheme(page, 'fluent', scheme);
      await open(page, '/notifications/deliveries');
      await expect(page.getByRole('table', { name: 'Deliveries' })).toBeVisible();

      await page
        .getByRole('table', { name: 'Deliveries' })
        .getByRole('button', { name: /Kwame Asante/ })
        .click();
      const drawer = page.getByRole('dialog', { name: /Member notifications for Kwame Asante/ });
      await expect(drawer).toBeVisible();
      await expectSeededTheme(page, 'fluent', scheme);
      await audit(page, `member drawer inbox (${scheme})`);

      await drawer.getByRole('tab', { name: 'Deliveries' }).click();
      await expect(
        drawer.getByRole('table', { name: 'Deliveries for Sunday Service' }),
      ).toBeVisible();
      await audit(page, `member drawer deliveries (${scheme})`);
    });
  }
});

test.describe('accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await seedSession(page);
  });

  for (const screen of SCREENS) {
    test(`${screen.label} passes WCAG 2.2 AA in light mode`, async ({ page }) => {
      await seedTheme(page, 'fluent', 'light');
      await open(page, screen.route);
      await expect(page.getByRole('heading', { level: 1, name: screen.heading })).toBeVisible();
      await expect(page.getByRole('table').first()).toBeVisible();
      await expectSeededTheme(page, 'fluent', 'light');
      await audit(page, `${screen.label} (light)`);
    });

    test(`${screen.label} passes WCAG 2.2 AA in dark mode`, async ({ page }) => {
      await seedTheme(page, 'fluent', 'dark');
      await open(page, screen.route);
      await expect(page.getByRole('heading', { level: 1, name: screen.heading })).toBeVisible();
      await expect(page.getByRole('table').first()).toBeVisible();
      await expectSeededTheme(page, 'fluent', 'dark');
      await audit(page, `${screen.label} (dark)`);
    });
  }

  for (const accent of ['fluent', 'ocean', 'meadow', 'plum'] as const) {
    for (const scheme of ['light', 'dark'] as const) {
      test(`the shell at 1440 px passes WCAG 2.2 AA with the ${accent} accent in ${scheme} mode`, async ({
        page,
      }) => {
        await seedTheme(page, accent, scheme);
        await open(page, '/members');
        await expect(page.getByRole('table', { name: 'Members' })).toBeVisible();
        await expectSeededTheme(page, accent, scheme);
        await audit(page, `shell (${accent} accent, ${scheme})`);
      });
    }
  }

  for (const scheme of ['light', 'dark'] as const) {
    test(`the Offerings count page passes WCAG 2.2 AA in ${scheme} mode`, async ({ page }) => {
      await seedTheme(page, 'fluent', scheme);
      await open(page, '/ussd/offerings');
      await expect(page.getByRole('heading', { level: 1, name: 'Offerings count' })).toBeVisible();

      await page.getByRole('combobox', { name: 'Event' }).click();
      await page.getByRole('option', { name: /Foundation service/ }).click();
      await expect(page.getByText('Current counted cash')).toBeVisible();
      await expect(page.getByRole('table', { name: 'Offering count observations' })).toBeVisible();

      await expectSeededTheme(page, 'fluent', scheme);
      await audit(page, `offerings count (${scheme})`);

      // The record entry is a modal grid; audit it in the same seeded theme.
      await page.getByRole('button', { name: 'Record count' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.getByLabel('Pieces of GHS 200.00')).toBeVisible();
      await audit(page, `offerings count record dialog (${scheme})`);
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });
  }

  /**
   * The contacts dialog's own screen, owed since the backlog row's trigger ("the
   * next change to `ContactsDialog.tsx`"). It audits the editable variant with a row
   * in edit mode and the 409 link offer visible, because those are the states this
   * round added; light mode is enough.
   */
  test('the contacts dialog passes WCAG 2.2 AA in light mode while editing and offering a link', async ({
    page,
  }) => {
    await seedTheme(page, 'fluent', 'light');
    await open(page, '/members/M-1001');
    await page.getByRole('button', { name: 'View Contacts (2)' }).click();

    const dialog = page.getByRole('dialog', { name: 'Contacts' });
    await expect(dialog).toBeVisible();

    // One row in edit mode: Save/Cancel and the prefilled value beside the list.
    await dialog.getByRole('button', { name: 'Edit phone +233 20 000 0001' }).click();
    await expect(dialog.getByRole('textbox', { name: 'Edit contact value' })).toBeVisible();

    // The 409 offer, resolved from the fixture's other owner (AC-54).
    await dialog
      .getByRole('textbox', { name: 'Contact value', exact: true })
      .fill('+233 20 000 0002');
    await dialog.getByRole('button', { name: 'Add' }).click();
    await expect(dialog.getByRole('button', { name: "Link the household's value" })).toBeVisible();

    await expectSeededTheme(page, 'fluent', 'light');
    await audit(page, 'contacts dialog editable (light)');
  });
});

/**
 * The sign-in gate is unauthenticated, so it cannot be a row in `SCREENS`: that list runs inside the
 * shell, behind `RequireSession`. It gets its own entry point, and the release claim names the states
 * audited here and the ones it does not reach.
 */
test.describe('the sign-in gate', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`/connect passes WCAG 2.2 AA in ${scheme} mode`, async ({ page }) => {
      await seedTheme(page, 'fluent', scheme);
      await open(page, '/connect');
      await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
      await expectSeededTheme(page, 'fluent', scheme);
      await audit(page, `sign-in idle (${scheme})`);

      // The address was accepted: the success bar joins the form.
      await page.getByLabel('Officer email').fill('efua@example.test');
      await page.getByRole('button', { name: /email me a sign-in link/i }).click();
      await expect(page.getByText(/a sign-in link has been sent/i)).toBeVisible();
      await audit(page, `sign-in link sent (${scheme})`);

      // An expired session adds the warning bar; the gate is reachable by URL with the reason.
      await open(page, '/connect?reason=expired');
      await expect(page.getByText(/your session expired or was revoked/i)).toBeVisible();
      await audit(page, `sign-in expired (${scheme})`);
    });
  }
});
