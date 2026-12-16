import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { NotificationPlanInstance } from '../../api/notification-plans';
import {
  DEFAULT_DATE_TIME_PREFERENCE,
  formatCalendarDate,
  formatInstantDate,
} from '../../format/datetime';
import { utcToday } from '../../format/member-form';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { InstancesPanel } from './InstancesPanel';

/**
 * AC-92's grouped Instances tab (the U4a amendment): one group per occurrence
 * date plus the undated `At revise` group pinned first, the UTC-today divider,
 * the header facts (date, count, status summary, next send, failed count), the
 * collapse rule (terminal rows and none failed) and the panel head's counts with
 * a cancelled date excluded.
 */
const TODAY = utcToday();

const DAY_MS = 24 * 60 * 60 * 1000;

function dateOffset(days: number): string {
  return new Date(Date.parse(`${TODAY}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function instance(overrides: Partial<NotificationPlanInstance> = {}): NotificationPlanInstance {
  return {
    id: 'instance-1',
    planId: 'plan-1',
    kind: 'announce',
    revision: 1,
    occurrenceDate: null,
    sendAt: '2026-12-02T10:15:00.000Z',
    deliveryAt: '2026-12-02T10:15:00.000Z',
    status: 'sent',
    recipientCount: 132,
    sentCount: 120,
    skippedCount: 12,
    failedCount: 0,
    inboxSkipped: false,
    noticeId: null,
    cancellationCode: null,
    cancellationReason: null,
    cancelledAt: null,
    cancelledBy: null,
    ...overrides,
  };
}

function calendarText(date: string): string {
  return formatCalendarDate(date, DEFAULT_DATE_TIME_PREFERENCE);
}

function instantText(instant: string): string {
  return formatInstantDate(instant, DEFAULT_DATE_TIME_PREFERENCE);
}

function renderPanel(instances: readonly NotificationPlanInstance[]): void {
  renderWithProviders(
    <ThemeProvider>
      <DateTimeProvider>
        <InstancesPanel
          instances={instances}
          today={TODAY}
          formatDate={(value) => formatCalendarDate(value, DEFAULT_DATE_TIME_PREFERENCE)}
          formatInstantDate={(value) => formatInstantDate(value, DEFAULT_DATE_TIME_PREFERENCE)}
        />
      </DateTimeProvider>
    </ThemeProvider>,
  );
}

describe('InstancesPanel', () => {
  it('pins the At revise group first and names its instant', async () => {
    const reviseSend = '2026-12-02T10:15:00.000Z';
    renderPanel([
      instance({ id: 'revise', occurrenceDate: null, sendAt: reviseSend, status: 'scheduled' }),
      instance({
        id: 'future',
        occurrenceDate: dateOffset(5),
        sendAt: dateOffset(4) + 'T09:00:00.000Z',
      }),
    ]);

    const table = await screen.findByRole('table', { name: 'Plan instances' });
    const headers = within(table).getAllByRole('button');
    expect(headers[0]?.textContent).toContain(`At revise · ${instantText(reviseSend)}`);
    expect(headers[1]?.textContent).toContain(calendarText(dateOffset(5)));
  });

  it('names the count, the status summary, the next send and any failures in the header', async () => {
    const nextSend = '2026-12-06T10:00:00.000Z';
    renderPanel([
      instance({
        id: 'sent',
        occurrenceDate: dateOffset(7),
        sendAt: '2026-12-06T08:00:00.000Z',
        status: 'sent',
      }),
      instance({
        id: 'failed',
        occurrenceDate: dateOffset(7),
        sendAt: '2026-12-06T09:00:00.000Z',
        status: 'failed',
        failedCount: 4,
      }),
      instance({
        id: 'next',
        occurrenceDate: dateOffset(7),
        sendAt: nextSend,
        status: 'scheduled',
      }),
      instance({
        id: 'other',
        occurrenceDate: dateOffset(12),
        sendAt: dateOffset(11) + 'T09:00:00.000Z',
        status: 'scheduled',
      }),
    ]);

    const table = await screen.findByRole('table', { name: 'Plan instances' });
    const group = within(table).getByRole('button', {
      expanded: true,
      name: new RegExp(calendarText(dateOffset(7))),
    });
    // A mixed group counts its states and sums its failures; the failed row
    // keeps it expanded.
    expect(group).toHaveTextContent('3 instances');
    expect(group).toHaveTextContent('Sent 1');
    expect(group).toHaveTextContent('Failed 1');
    expect(group).toHaveTextContent('Scheduled 1');
    expect(group).toHaveTextContent('4 failed');
    expect(group).toHaveTextContent(`next send ${instantText(nextSend)}`);
  });

  it('collapses a clean terminal group and expands it on the header button', async () => {
    const past = dateOffset(-10);
    renderPanel([
      instance({ id: 'a', occurrenceDate: past, sendAt: past + 'T08:00:00.000Z', status: 'sent' }),
      instance({ id: 'b', occurrenceDate: past, sendAt: past + 'T09:00:00.000Z', status: 'sent' }),
      instance({
        id: 'c',
        occurrenceDate: dateOffset(3),
        sendAt: dateOffset(2) + 'T09:00:00.000Z',
        status: 'scheduled',
      }),
    ]);

    const table = await screen.findByRole('table', { name: 'Plan instances' });
    const header = within(table).getByRole('button', {
      expanded: false,
      name: new RegExp(calendarText(past)),
    });
    expect(header).toHaveTextContent('2 instances');
    // The group's rows are not drawn while it is collapsed.
    expect(within(table).queryAllByText(/^announce/)).toHaveLength(1);

    await userEvent.click(header);
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(within(table).getAllByText(/^announce/)).toHaveLength(3);
    // A kind repeated inside one group is told apart by its revision.
    expect(within(table).getAllByText('announce · r1')).toHaveLength(2);
  });

  it('expands a group with a failure and states a cancelled group’s reason once, in the header', async () => {
    const cancelledDate = dateOffset(16);
    const failedDate = dateOffset(9);
    renderPanel([
      instance({
        id: 'failed',
        occurrenceDate: failedDate,
        sendAt: failedDate + 'T09:00:00.000Z',
        status: 'failed',
        failedCount: 2,
      }),
      instance({
        id: 'cancelled',
        occurrenceDate: cancelledDate,
        sendAt: cancelledDate + 'T09:00:00.000Z',
        status: 'cancelled',
        cancellationCode: 'occurrence_cancelled',
        cancellationReason: 'The date moved to the 23rd.',
      }),
    ]);

    const table = await screen.findByRole('table', { name: 'Plan instances' });
    // A failed row is terminal but never clean, so its group starts expanded.
    expect(
      within(table).getByRole('button', { name: new RegExp(calendarText(failedDate)) }),
    ).toHaveAttribute('aria-expanded', 'true');
    // A cancelled group is terminal and clean: collapsed, with its one reason in
    // the header and no row restating it.
    const cancelledHeader = within(table).getByRole('button', {
      expanded: false,
      name: new RegExp(calendarText(cancelledDate)),
    });
    expect(cancelledHeader).toHaveTextContent('The date moved to the 23rd.');
    expect(within(table).queryByText('cancelled - occurrence cancelled')).not.toBeInTheDocument();

    await userEvent.click(cancelledHeader);
    // The row states its code, and the reason appears once - in the header.
    expect(within(table).getByText('cancelled - occurrence cancelled')).toBeInTheDocument();
    expect(within(table).getAllByText(/The date moved to the 23rd\./)).toHaveLength(1);
  });

  it('puts the UTC-today divider between the last past group and the first upcoming one', async () => {
    const past = dateOffset(-3);
    const upcoming = dateOffset(4);
    renderPanel([
      instance({ id: 'past', occurrenceDate: past, sendAt: past + 'T08:00:00.000Z' }),
      instance({ id: 'upcoming', occurrenceDate: upcoming, sendAt: upcoming + 'T08:00:00.000Z' }),
    ]);

    const table = await screen.findByRole('table', { name: 'Plan instances' });
    const divider = within(table).getByText(`Today · ${calendarText(TODAY)}`);
    const pastHeader = within(table).getByRole('button', { name: new RegExp(calendarText(past)) });
    const upcomingHeader = within(table).getByRole('button', {
      name: new RegExp(calendarText(upcoming)),
    });
    // The divider sits after the past group and before the upcoming one.
    expect(
      pastHeader.compareDocumentPosition(divider) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      divider.compareDocumentPosition(upcomingHeader) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('never restates a plan-cancelled group’s reason, in the header or per row', async () => {
    const date = dateOffset(5);
    renderPanel([
      instance({
        id: 'plan-cancelled-a',
        occurrenceDate: date,
        sendAt: date + 'T08:00:00.000Z',
        status: 'cancelled',
        cancellationCode: 'plan_cancelled',
        cancellationReason: 'The service moved to the 23rd.',
      }),
      instance({
        id: 'plan-cancelled-b',
        occurrenceDate: date,
        sendAt: date + 'T09:00:00.000Z',
        status: 'cancelled',
        cancellationCode: 'plan_cancelled',
        cancellationReason: 'The service moved to the 23rd.',
      }),
    ]);

    const table = await screen.findByRole('table', { name: 'Plan instances' });
    const header = within(table).getByRole('button', { name: new RegExp(calendarText(date)) });
    // The page's own Cancelled line carries the plan's reason: the group and its
    // rows state the code only (AC-92).
    expect(header).not.toHaveTextContent('The service moved to the 23rd.');
    await userEvent.click(header);
    expect(within(table).getAllByText('cancelled - plan cancelled')).toHaveLength(2);
    expect(within(table).queryByText(/The service moved to the 23rd\./)).not.toBeInTheDocument();
  });

  it('counts the queue and its dates without a cancelled date, and keeps its rows', async () => {
    const cancelledDate = dateOffset(-6);
    renderPanel([
      instance({
        id: 'sent',
        occurrenceDate: dateOffset(-9),
        sendAt: dateOffset(-9) + 'T08:00:00.000Z',
      }),
      instance({
        id: 'notice',
        occurrenceDate: dateOffset(2),
        sendAt: dateOffset(1) + 'T09:00:00.000Z',
        kind: 'change',
      }),
      instance({
        id: 'cancelled',
        occurrenceDate: cancelledDate,
        sendAt: cancelledDate + 'T09:00:00.000Z',
        status: 'cancelled',
        cancellationCode: 'occurrence_cancelled',
        cancellationReason: 'Roofing work.',
      }),
    ]);

    expect(
      await screen.findByText('2 in the queue · 2 occurrences · 3 rows, cancelled kept'),
    ).toBeInTheDocument();
    expect(screen.getByText('Horizon 90 days · 366 instances per plan')).toBeInTheDocument();
    // The cancelled date's group is kept even though it is not counted.
    expect(
      screen.getByRole('button', { name: new RegExp(calendarText(cancelledDate)) }),
    ).toBeInTheDocument();
  });
});
