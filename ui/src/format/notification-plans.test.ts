import { describe, expect, it } from 'vitest';
import type { EventOccurrenceItem } from '../api/events';
import type {
  NotificationPlan,
  NotificationPlanInstance,
  NotificationPlanMatchingTemplate,
  NotificationSuppression,
} from '../api/notification-plans';
import {
  coverageCaption,
  groupPlanInstances,
  liveInstanceCount,
  noticeDoorDates,
  rematerialisedInstances,
  suppressionSummaryLine,
} from './notification-plans';

function plan(overrides: Partial<NotificationPlan> = {}): NotificationPlan {
  return {
    planId: 'plan-1',
    eventId: 'event-1',
    revision: 1,
    status: 'not_revised',
    template: null,
    matchingTemplates: [],
    coverage: 'waiting',
    coverageReason: 'template_ready_to_open',
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [],
    designSets: [],
    revisions: [],
    ...overrides,
  };
}

function matching(
  overrides: Partial<NotificationPlanMatchingTemplate> = {},
): NotificationPlanMatchingTemplate {
  return {
    id: 'template-1',
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
    archived: false,
    readyRevision: 3,
    ...overrides,
  };
}

function instance(overrides: Partial<NotificationPlanInstance> = {}): NotificationPlanInstance {
  return {
    id: 'instance-1',
    planId: 'plan-1',
    kind: 'announce',
    revision: 1,
    occurrenceDate: null,
    sendAt: '2026-12-02T10:15:00.000Z',
    deliveryAt: null,
    status: 'scheduled',
    recipientCount: 1,
    sentCount: 0,
    skippedCount: 0,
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

function occurrence(overrides: Partial<EventOccurrenceItem> = {}): EventOccurrenceItem {
  return {
    id: 'occurrence-1',
    date: '2026-12-20',
    startTime: '09:00',
    endTime: '11:00',
    status: 'scheduled',
    venueType: 'auditorium',
    capture: null,
    note: null,
    present: 0,
    expected: 0,
    importedRows: 0,
    source: 'none',
    legacyEventNo: null,
    ...overrides,
  };
}

function suppression(overrides: Partial<NotificationSuppression> = {}): NotificationSuppression {
  return {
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
    ...overrides,
  };
}

describe('coverageCaption', () => {
  it('names the covered and cancelled states with no caption', () => {
    expect(coverageCaption(plan({ coverage: 'covered', coverageReason: null }))).toBeNull();
    expect(coverageCaption(plan({ coverage: null, coverageReason: null }))).toBeNull();
  });

  it('names the uncovered caption', () => {
    expect(coverageCaption(plan({ coverage: 'uncovered', coverageReason: null }))).toBe(
      'No template matches this event',
    );
  });

  it('names the three waiting captions from the matching entries', () => {
    expect(
      coverageCaption(
        plan({
          coverage: 'waiting',
          coverageReason: 'template_ready_to_open',
          matchingTemplates: [matching()],
        }),
      ),
    ).toBe('Matches «Sunday reminder» - ready to open');
    expect(
      coverageCaption(
        plan({
          coverage: 'waiting',
          coverageReason: 'template_not_ready',
          matchingTemplates: [matching({ readyRevision: null })],
        }),
      ),
    ).toBe('Matches «Sunday reminder» - not ready yet');
    expect(
      coverageCaption(
        plan({
          coverage: 'waiting',
          coverageReason: 'template_archived',
          matchingTemplates: [matching({ archived: true })],
        }),
      ),
    ).toBe('Matches «Sunday reminder» - archived');
  });

  // P3-12: the vocabulary is closed. A malformed read derives **no** caption
  // rather than a sentence this build invented.
  it('derives no caption for a waiting read with no template to name', () => {
    expect(coverageCaption(plan({ coverage: 'waiting', matchingTemplates: [] }))).toBeNull();
    expect(
      coverageCaption(
        plan({
          coverage: 'waiting',
          coverageReason: 'template_ready_to_open',
          matchingTemplates: [matching({ readyRevision: null })],
        }),
      ),
    ).toBeNull();
    expect(
      coverageCaption(
        plan({
          coverage: 'waiting',
          coverageReason: 'template_archived',
          matchingTemplates: [matching({ archived: false })],
        }),
      ),
    ).toBeNull();
  });

  it('names a held reason, and no held caption without one', () => {
    expect(
      coverageCaption(plan({ coverage: 'held', coverageReason: 'event_has_no_future_occurrence' })),
    ).toBe('Held - the event has no future occurrence');
    expect(coverageCaption(plan({ coverage: 'held', coverageReason: null }))).toBeNull();
    expect(
      coverageCaption(
        plan({
          coverage: 'held',
          // A code this build does not know: no invented sentence.
          coverageReason: 'something_else' as unknown as NotificationPlan['coverageReason'],
        }),
      ),
    ).toBeNull();
  });
});

describe('suppressionSummaryLine', () => {
  it('capitalises the channel words', () => {
    expect(suppressionSummaryLine([suppression({ channel: 'email' })])).toBe(
      'Email off for this event',
    );
    expect(suppressionSummaryLine([suppression({ channel: 'whatsapp' })])).toBe(
      'WhatsApp off for this event',
    );
    expect(suppressionSummaryLine([suppression({ channel: 'sms' })])).toBe(
      'SMS off for this event',
    );
  });

  it('joins at most two labels and then +N', () => {
    expect(
      suppressionSummaryLine([
        suppression({ id: 's1', channel: 'sms' }),
        suppression({ id: 's2', channel: 'email' }),
        suppression({ id: 's3', channel: 'whatsapp' }),
      ]),
    ).toBe('SMS off for this event · Email off for this event · +1');
  });
});

describe('liveInstanceCount', () => {
  // AC-92/AC-104: a cancelled instance is counted nowhere.
  it('excludes cancelled rows from the count', () => {
    expect(
      liveInstanceCount([
        instance({ id: 'a' }),
        instance({ id: 'b', status: 'sent' }),
        instance({ id: 'c', status: 'cancelled', cancellationCode: 'plan_cancelled' }),
      ]),
    ).toBe(2);
  });
});

describe('rematerialisedInstances', () => {
  it('names each slot once with its first instant and the further dates', () => {
    expect(
      rematerialisedInstances({
        slots: [
          { slotId: 'slot_announce', resolvedAt: '2026-12-20T09:00:00.000Z', occurrenceCount: 1 },
          { slotId: 'slot_reminder', resolvedAt: '2026-12-19T09:00:00.000Z', occurrenceCount: 3 },
          { slotId: 'slot_at_revise', resolvedAt: null, occurrenceCount: null },
        ],
        blocks: [
          { slotId: 'slot_announce', kind: 'announce' },
          { slotId: 'slot_reminder', kind: 'reminder' },
        ],
      }),
    ).toEqual([
      {
        slotId: 'slot_announce',
        kind: 'announce',
        sendAt: '2026-12-20T09:00:00.000Z',
        more: 0,
      },
      {
        slotId: 'slot_reminder',
        kind: 'reminder',
        sendAt: '2026-12-19T09:00:00.000Z',
        more: 2,
      },
    ]);
  });

  it('lists nothing before the preview read lands', () => {
    expect(rematerialisedInstances(undefined)).toEqual([]);
  });
});

describe('noticeDoorDates', () => {
  it('offers only today-or-later dates inside the 90-day window', () => {
    expect(
      noticeDoorDates(
        [
          occurrence({ id: 'past', date: '2026-12-15' }),
          occurrence({ id: 'today', date: '2026-12-16' }),
          occurrence({ id: 'inside', date: '2027-03-15' }),
          occurrence({ id: 'beyond', date: '2027-03-17' }),
        ],
        [],
        '2026-12-16',
      ).map((entry) => entry.date),
    ).toEqual(['2026-12-16', '2027-03-15']);
  });

  it('marks a cancelled date with its reason and names a date carrying no notification', () => {
    const entries = noticeDoorDates(
      [
        occurrence({
          id: 'cancelled',
          date: '2026-12-20',
          status: 'cancelled',
          note: 'Roofing work',
        }),
        occurrence({ id: 'scheduled', date: '2026-12-27' }),
        occurrence({ id: 'silent', date: '2027-01-03' }),
      ],
      [
        instance({ occurrenceDate: '2026-12-27', status: 'scheduled' }),
        instance({
          occurrenceDate: '2026-12-20',
          status: 'cancelled',
          cancellationCode: 'occurrence_cancelled',
        }),
      ],
      '2026-12-16',
    );

    expect(entries).toEqual([
      { date: '2026-12-20', cancelled: true, tag: 'cancelled · Roofing work' },
      { date: '2026-12-27', cancelled: false, tag: 'scheduled' },
      { date: '2027-01-03', cancelled: false, tag: 'no notifications' },
    ]);
  });
});

describe('groupPlanInstances by (date, venue|member) (facelift row 37)', () => {
  it('keeps same-day different-venue occurrences in separate groups', () => {
    const grouping = groupPlanInstances(
      [
        instance({ id: 'a', occurrenceDate: '2026-12-26', occurrenceVenue: 'Ridge Chapel' }),
        instance({ id: 'b', occurrenceDate: '2026-12-26', occurrenceVenue: "St. Peter's, Tema" }),
      ],
      '2026-12-16',
    );
    const groups = grouping.entries.filter((entry) => entry.type === 'group');
    expect(groups).toHaveLength(2);
    expect(grouping.occurrenceCount).toBe(2);
    expect(
      groups.flatMap((entry) => (entry.type === 'group' ? [entry.group.venue] : [])).sort(),
    ).toEqual(['Ridge Chapel', "St. Peter's, Tema"]);
  });

  it('never collapses same-day member-date occurrences into one mega-group', () => {
    const grouping = groupPlanInstances(
      [
        instance({
          id: 'a',
          occurrenceDate: '2027-01-01',
          memberNo: 'M-1006',
          memberName: 'Kwame Asante',
        }),
        instance({
          id: 'b',
          occurrenceDate: '2027-01-01',
          memberNo: 'M-1002',
          memberName: 'Ama Mensah',
        }),
      ],
      '2026-12-16',
    );
    const groups = grouping.entries.filter((entry) => entry.type === 'group');
    expect(groups).toHaveLength(2);
    expect(grouping.occurrenceCount).toBe(2);
    expect(
      groups.flatMap((entry) =>
        entry.type === 'group' ? [`${entry.group.memberName} (${entry.group.memberNo})`] : [],
      ),
    ).toEqual(['Ama Mensah (M-1002)', 'Kwame Asante (M-1006)']);
  });
});
