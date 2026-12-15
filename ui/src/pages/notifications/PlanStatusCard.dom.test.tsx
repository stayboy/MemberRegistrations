import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  NotificationCoverage,
  NotificationCoverageReason,
  NotificationPlan,
} from '../../api/notification-plans';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { PlanStatusCard } from './PlanStatusCard';

const state = vi.hoisted(() => ({
  plan: null as unknown,
  suppressions: [] as unknown[],
  failPlan: false as boolean,
  failSuppressions: false as boolean,
}));

vi.mock('../../api/notification-plans', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-plans')>();
  return {
    ...actual,
    getNotificationPlan: vi.fn(async () => {
      if (state.failPlan) throw new Error('The plan read failed');
      return state.plan;
    }),
    listNotificationSuppressions: vi.fn(async () => {
      if (state.failSuppressions) throw new Error('The suppressions read failed');
      return { suppressions: state.suppressions };
    }),
  };
});

vi.mock('../../api/gateway', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/gateway')>();
  return {
    ...actual,
    fetchMe: vi.fn(async () => ({
      id: 'officer-1',
      name: 'Efua Boateng',
      email: 'efua@example.test',
      actorId: 'efua',
    })),
    probeGateway: vi.fn(async () => true),
  };
});

function planWith(overrides: Partial<NotificationPlan> = {}): NotificationPlan {
  return {
    planId: 'plan-1',
    eventId: 'event-1',
    revision: 4,
    status: 'in_force',
    template: { id: 'template-1', revision: 7, name: 'Sunday announcement', description: '' },
    matchingTemplates: [],
    coverage: 'covered',
    coverageReason: null,
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [
      {
        id: 'instance-1',
        planId: 'plan-1',
        kind: 'announce',
        revision: 4,
        occurrenceDate: '2026-12-06',
        sendAt: '2026-12-05T09:00:00.000Z',
        deliveryAt: '2026-12-05T09:00:00.000Z',
        status: 'scheduled',
        recipientCount: 150,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: null,
        cancellationReason: null,
        cancelledAt: null,
        cancelledBy: null,
      },
    ],
    designSets: [],
    revisions: [
      {
        revision: 4,
        status: 'in_force',
        templateId: 'template-1',
        templateRevision: 7,
        madeInForceAt: '2026-11-18T14:00:00.000Z',
        madeInForceBy: 'officer.one',
        cancelledAt: null,
        cancelledBy: null,
        cancelReason: null,
        acknowledgement: null,
      },
    ],
    ...overrides,
  };
}

function notRevised(
  coverage: NotificationCoverage | null,
  coverageReason: NotificationCoverageReason | null,
): NotificationPlan {
  return planWith({
    planId: null,
    status: 'not_revised',
    template: null,
    instances: [],
    revisions: [],
    coverage,
    coverageReason,
    matchingTemplates: [
      {
        id: 'template-1',
        name: 'Sunday reminder',
        description: 'Sunday service run-up',
        archived: false,
        readyRevision: coverageReason === 'template_ready_to_open' ? 3 : null,
      },
    ],
  });
}

function renderCard(eventStatus = 'active'): void {
  renderWithProviders(
    <MemoryRouter initialEntries={['/events/event-1']}>
      <ThemeProvider>
        <DateTimeProvider>
          <PlanStatusCard eventId="event-1" eventStatus={eventStatus} />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('PlanStatusCard', () => {
  beforeEach(() => {
    state.failPlan = false;
    state.failSuppressions = false;
    state.suppressions = [];
    state.plan = planWith();
  });

  it('names the plan, the frozen template, the next send and Covered', async () => {
    renderCard();
    expect(await screen.findByText('In force')).toBeInTheDocument();
    expect(screen.getByText('Covered')).toBeInTheDocument();
    expect(screen.getByText(/Sunday announcement · r7 frozen/)).toBeInTheDocument();
    expect(screen.getByText(/next send/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open plan' })).toHaveAttribute(
      'href',
      '/events/event-1/notifications',
    );
  });

  it('names a live suppression on one read-only line', async () => {
    state.suppressions = [
      {
        id: 'suppression-1',
        eventId: 'event-1',
        axis: 'channel',
        kind: null,
        positionInKind: null,
        channel: 'sms',
        note: null,
        createdBy: 'officer.one',
        createdAt: '2026-11-18T14:00:00.000Z',
        revokedBy: null,
        revokedAt: null,
      },
    ];
    renderCard();
    expect(await screen.findByText('SMS off for this event')).toBeInTheDocument();
  });

  it('reads Not notified yet, Waiting, with the ready-to-open caption', async () => {
    state.plan = notRevised('waiting', 'template_ready_to_open');
    renderCard();
    expect(await screen.findByText('Not notified yet')).toBeInTheDocument();
    expect(screen.getByText('Waiting')).toBeInTheDocument();
    expect(screen.getByText('Matches «Sunday reminder» - ready to open')).toBeInTheDocument();
  });

  it('reads the not-ready-yet caption when the matching head is a draft', async () => {
    state.plan = notRevised('waiting', 'template_not_ready');
    renderCard();
    expect(
      await screen.findByText('Matches «Sunday reminder» - not ready yet'),
    ).toBeInTheDocument();
    expect(screen.getByText('Waiting')).toBeInTheDocument();
  });

  it('reads Uncovered when no template matches the event', async () => {
    state.plan = planWith({
      planId: null,
      status: 'not_revised',
      template: null,
      instances: [],
      revisions: [],
      matchingTemplates: [],
      coverage: 'uncovered',
      coverageReason: null,
    });
    renderCard();
    expect(await screen.findByText('Uncovered')).toBeInTheDocument();
    expect(screen.getByText('No template matches this event')).toBeInTheDocument();
  });

  it('reads Held with its structural reason', async () => {
    state.plan = notRevised('held', 'duplicate_slot_time');
    renderCard();
    expect(await screen.findByText('Held')).toBeInTheDocument();
    expect(screen.getByText('Held - a slot instant is computed twice')).toBeInTheDocument();
  });

  it('names the event status as the reason on a draft event', async () => {
    state.plan = notRevised('waiting', 'template_ready_to_open');
    renderCard('draft');
    expect(
      await screen.findByText(
        'The event is draft, so a revision cannot be made in force: publishing it opens the plan.',
      ),
    ).toBeInTheDocument();
  });

  it('reads Cancelled and never a coverage word', async () => {
    state.plan = planWith({
      status: 'cancelled',
      coverage: null,
      coverageReason: null,
      revisions: [
        {
          revision: 1,
          status: 'cancelled',
          templateId: 'template-1',
          templateRevision: 1,
          madeInForceAt: '2026-12-02T10:15:00.000Z',
          madeInForceBy: 'A. Mensah',
          cancelledAt: '2026-12-09T16:40:00.000Z',
          cancelledBy: 'A. Mensah',
          cancelReason: 'The service moved to the 23rd.',
          acknowledgement: null,
        },
      ],
    });
    renderCard();
    expect(await screen.findAllByText('Cancelled')).not.toHaveLength(0);
    expect(screen.getByText(/The service moved to the 23rd\./)).toBeInTheDocument();
    expect(screen.queryByText('Covered')).not.toBeInTheDocument();
    expect(screen.queryByText('Waiting')).not.toBeInTheDocument();
  });

  it('reads Plan unavailable when either read fails, never as no plan', async () => {
    state.failSuppressions = true;
    renderCard();
    expect(await screen.findByTestId('plan-status-card-state')).toHaveTextContent(
      'Plan unavailable',
    );
    expect(screen.queryByText('Not notified yet')).not.toBeInTheDocument();
  });

  it('reads Plan unavailable when the plan read itself fails', async () => {
    state.failPlan = true;
    renderCard();
    const header = await screen.findByTestId('plan-status-card-state');
    expect(header).toHaveTextContent('Plan unavailable');
    // The header never claims "not revised": the register does not know.
    expect(header).not.toHaveTextContent('not revised');
    expect(screen.queryByText('Not notified yet')).not.toBeInTheDocument();
  });
});
