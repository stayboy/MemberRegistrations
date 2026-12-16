import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type {
  NotificationTemplateDetail,
  NotificationTemplateRevision,
} from '../../api/notification-templates';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { renderWithProviders } from '../../test/render';
import { TemplatePlanLine } from './TemplatePlanLine';

/**
 * The plan line under the page title (drawings 39 and 39f; grill Q7). Its two
 * shapes are the whole contract: a **draft** head says which ready revision is
 * still serving and until when, and a **published** head says which revision it
 * superseded. The frozen clause is drawn from the in-force counts and from
 * nothing else - an unread list omits it rather than claiming a zero.
 */

function revision(
  overrides: Partial<NotificationTemplateRevision> = {},
): NotificationTemplateRevision {
  return {
    revision: 4,
    state: 'ready',
    scope: { include: [], exclude: [] },
    schedule: [],
    content: { kinds: {} },
    createdBy: 'officer_ada',
    createdAt: '2026-11-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-01T09:00:00.000Z',
    publishedBy: 'officer_ada',
    publishedAt: '2026-12-01T09:00:00.000Z',
    publishSummary: null,
    publishReason: null,
    frozenAt: null,
    ...overrides,
  };
}

const READY = revision({ revision: 3, state: 'ready', publishedAt: '2026-11-26T09:00:00.000Z' });
const SUPERSEDED = revision({
  revision: 2,
  state: 'superseded',
  publishedAt: '2026-11-12T09:00:00.000Z',
});

function detail(overrides: Partial<NotificationTemplateDetail> = {}): NotificationTemplateDetail {
  const head = revision({ revision: 4, state: 'ready' });
  return {
    id: 'template-1',
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
    archivedAt: null,
    archivedBy: null,
    createdBy: 'officer_ada',
    createdAt: '2026-11-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-01T09:00:00.000Z',
    revisionCount: 4,
    headRevision: head,
    readyRevision: head,
    revisions: [head, READY, SUPERSEDED],
    ...overrides,
  };
}

function renderLine(
  detailRead: NotificationTemplateDetail,
  counts: readonly { revision: number; count: number }[] | null,
): void {
  renderWithProviders(
    <DateTimeProvider>
      <TemplatePlanLine detail={detailRead} inForceCountByRevision={counts} />
    </DateTimeProvider>,
  );
}

const FROZEN = [
  { revision: 3, count: 3 },
  { revision: 2, count: 1 },
];

describe('TemplatePlanLine', () => {
  it('says which ready revision serves while the head is a draft', () => {
    const draft = revision({ revision: 4, state: 'draft', publishedAt: null });
    renderLine(detail({ headRevision: draft, readyRevision: READY }), FROZEN);

    expect(screen.getByText('r4 · draft')).toBeVisible();
    expect(screen.getByText('r3 · ready is serving until r4 is published')).toBeVisible();
    expect(screen.getByText('4 plans frozen: 3 at r3, 1 still at r2')).toBeVisible();
  });

  it('says which revision the published head superseded', () => {
    renderLine(detail(), FROZEN);

    expect(screen.getByText('r4 · ready')).toBeVisible();
    expect(screen.getByText('r3 · superseded — r4 is what new revisions use')).toBeVisible();
    expect(screen.getByText('4 plans frozen: 3 at r3, 1 still at r2')).toBeVisible();
  });

  it('draws no frozen clause from an unread or empty read', () => {
    renderLine(detail(), null);
    expect(screen.queryByText(/frozen/)).toBeNull();

    renderLine(detail(), []);
    expect(screen.queryByText(/frozen/)).toBeNull();
  });

  it('names one frozen revision, and counts the rest without inventing a revision', () => {
    renderLine(detail(), [{ revision: 3, count: 2 }]);
    expect(screen.getByText('2 plans frozen: 2 at r3')).toBeVisible();
    expect(screen.queryByText(/still at/)).toBeNull();

    renderLine(detail(), [
      { revision: 3, count: 3 },
      { revision: 2, count: 1 },
      { revision: 1, count: 1 },
    ]);
    expect(screen.getByText('5 plans frozen: 3 at r3, 2 still on earlier revisions')).toBeVisible();
  });

  it('draws only the head badge on a first publish', () => {
    const first = revision({ revision: 1, state: 'ready' });
    renderLine(detail({ headRevision: first, readyRevision: first, revisions: [first] }), null);

    expect(screen.getByText('r1 · ready')).toBeVisible();
    expect(screen.queryByText(/is serving until/)).toBeNull();
    expect(screen.queryByText(/superseded/)).toBeNull();
  });
});
