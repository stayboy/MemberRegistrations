import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { NotificationTemplateRevision } from '../../api/notification-templates';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { renderWithProviders } from '../../test/render';
import { RevisionHistoryPanel } from './RevisionHistoryPanel';

/**
 * The Revisions pane (FR-87; drawings 39 and 39f). The discriminating cases:
 * the grid's four columns and newest-first order, the head revision bold with
 * its instant and every other row date-only, the ready revision marked
 * `serving`, the reason clamped to one line, and the compiled summary opened
 * by a **hover card** - never a tooltip and never an expanded row.
 *
 * The hover card is Fluent's `Popover` in its hover mode, so the testable
 * surface is Fluent's own: the trigger is a button (Fluent's enhancement) whose
 * `aria-expanded` flips, and the `PopoverSurface` appears beside it. The card's
 * content is asserted from the surface, not from a hidden copy in the row.
 */

function revision(
  overrides: Partial<NotificationTemplateRevision> = {},
): NotificationTemplateRevision {
  return {
    revision: 3,
    state: 'ready',
    scope: { include: [], exclude: [] },
    schedule: [],
    content: { kinds: {} },
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-05T10:20:00.000Z',
    publishedBy: 'officer_ada',
    publishedAt: '2026-12-05T10:20:00.000Z',
    publishSummary: null,
    publishReason: null,
    frozenAt: null,
    ...overrides,
  };
}

const HEAD_DRAFT = revision({
  revision: 4,
  state: 'draft',
  publishedAt: null,
  updatedAt: '2026-12-01T10:40:00.000Z',
});
const READY = revision({ revision: 3, state: 'ready', publishedAt: '2026-11-26T09:00:00.000Z' });
const SUPERSEDED = revision({
  revision: 2,
  state: 'superseded',
  publishedAt: '2026-11-12T09:00:00.000Z',
  updatedAt: '2026-11-12T09:00:00.000Z',
});
const OLDEST = revision({
  revision: 1,
  state: 'superseded',
  publishedAt: '2026-11-03T09:00:00.000Z',
  updatedAt: '2026-11-03T09:00:00.000Z',
});

/** The frozen summary the publish compiles, in its stored title-plus-bullets form. */
const SUMMARY =
  'Applies to\n- Weekday Sunday — added\n\nSchedule\n- Reminder, 2 days before each occurrence — added';

function renderPanel({
  revisions = [HEAD_DRAFT, READY, SUPERSEDED, OLDEST],
  headRevision = HEAD_DRAFT,
  readyRevision = READY,
  inForceCountByRevision = [
    { revision: 3, count: 3 },
    { revision: 2, count: 1 },
  ],
}: {
  revisions?: readonly NotificationTemplateRevision[];
  headRevision?: NotificationTemplateRevision;
  readyRevision?: NotificationTemplateRevision | null;
  inForceCountByRevision?: readonly { revision: number; count: number }[] | null;
} = {}) {
  return renderWithProviders(
    <DateTimeProvider>
      <RevisionHistoryPanel
        revisions={revisions}
        headRevision={headRevision}
        readyRevision={readyRevision}
        inForceCountByRevision={inForceCountByRevision}
      />
    </DateTimeProvider>,
  );
}

function bodyRows(): HTMLElement[] {
  const table = screen.getByRole('table', {
    name: "The template's revisions, newest first",
  });
  return within(table).getAllByRole('row').slice(1);
}

describe('RevisionHistoryPanel', () => {
  it('draws the four columns newest first, the head bold on its instant', () => {
    // A scrambled read proves the panel sorts rather than trusting the order.
    renderPanel({ revisions: [SUPERSEDED, OLDEST, HEAD_DRAFT, READY] });

    const table = screen.getByRole('table', {
      name: "The template's revisions, newest first",
    });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['Revision', 'State', 'Date', 'Reason']);
    expect(screen.getByText('4 revisions · newest first')).toBeVisible();

    const rows = bodyRows();
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent('r4');
    expect(rows[1]).toHaveTextContent('r3');
    expect(rows[2]).toHaveTextContent('r2');
    expect(rows[3]).toHaveTextContent('r1');

    // The head is the emphasised revision and carries the instant, not the day.
    expect(within(rows[0]!).getByText('r4').tagName).toBe('STRONG');
    expect(within(rows[0]!).getByText(/\d{1,2}:\d{2}/)).toBeVisible();
    expect(rows[0]).toHaveTextContent('draft');

    // The ready revision is what new plans adopt until it is superseded.
    const servingRow = rows[1]!;
    expect(servingRow).toHaveTextContent('ready');
    expect(within(servingRow).getByText('serving')).toBeVisible();
    // Every other row is date-only.
    expect(within(servingRow).queryByText(/\d{1,2}:\d{2}/)).toBeNull();
    expect(within(rows[2]!).queryByText('serving')).toBeNull();
    expect(rows[2]).toHaveTextContent('superseded');
  });

  it('draws a dash for the head revision that carries no reason', () => {
    renderPanel();

    const row = bodyRows()[0]!;
    expect(row).toHaveTextContent('-');
    expect(within(row).queryByRole('button', { name: /^Why r4 changed$/ })).toBeNull();
  });

  it('clamps the reason to one line and opens the compiled summary on hover', async () => {
    const published = revision({
      revision: 3,
      state: 'ready',
      publishReason: 'Adds a reminder two days out so the message lands earlier.',
      publishSummary: SUMMARY,
    });
    renderPanel({
      revisions: [published, SUPERSEDED, OLDEST],
      headRevision: published,
      readyRevision: published,
    });
    const user = userEvent.setup();

    // The reason is one element holding the true prefix: the clamp is the
    // style (one line, ellipsised), so nothing is cut out of the text itself.
    const reason = screen.getByText('“Adds a reminder two days out so the message lands earlier.”');
    expect(getComputedStyle(reason).whiteSpace).toBe('nowrap');
    // No expanded row: the compiled summary paints only inside the hover card.
    expect(screen.queryByText('What changed since r2')).toBeNull();

    const trigger = screen.getByRole('button', { name: 'Why r3 changed' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.hover(trigger);
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));

    // The grouped summary the publish froze, then the reason in full.
    expect(await screen.findByText('What changed since r2')).toBeVisible();
    expect(screen.getByText('frozen with r3')).toBeVisible();
    expect(screen.getByText('Weekday Sunday — added')).toBeVisible();
    expect(screen.getByText('Reminder, 2 days before each occurrence — added')).toBeVisible();
    expect(screen.getByText('Why this revision?')).toBeVisible();
    expect(
      screen.getByText('Adds a reminder two days out so the message lands earlier.'),
    ).toBeVisible();
  });

  it('names the first publish on a revision with no earlier one', async () => {
    const first = revision({
      revision: 1,
      state: 'ready',
      publishReason: 'The first publish.',
      publishSummary: SUMMARY,
    });
    renderPanel({
      revisions: [first],
      headRevision: first,
      readyRevision: first,
      inForceCountByRevision: null,
    });
    const user = userEvent.setup();

    await user.hover(screen.getByRole('button', { name: 'Why r1 changed' }));
    expect(await screen.findByText('What the first publish set')).toBeVisible();
  });

  it('anchors the heading on the previous publish when this one carries no reason', async () => {
    // A revision published before 0045 keeps its summary but never a reason.
    const legacy = revision({ revision: 3, state: 'ready', publishSummary: SUMMARY });
    renderPanel({
      revisions: [legacy, SUPERSEDED],
      headRevision: legacy,
      readyRevision: legacy,
      inForceCountByRevision: null,
    });
    const user = userEvent.setup();

    await user.hover(screen.getByRole('button', { name: 'Why r3 changed' }));
    expect(await screen.findByText('What changed since r2')).toBeVisible();
    expect(screen.queryByText('Why this revision?')).toBeNull();
  });

  it('draws `frozen by N plans` from the read, and nothing when it is unread', () => {
    const first = renderPanel();
    expect(screen.getByText('frozen by 4 plans')).toBeVisible();
    first.unmount();

    const unread = renderPanel({ inForceCountByRevision: null });
    expect(screen.queryByText(/^frozen by/)).toBeNull();
    unread.unmount();

    renderPanel({ inForceCountByRevision: [] });
    expect(screen.queryByText(/^frozen by/)).toBeNull();
  });
});
