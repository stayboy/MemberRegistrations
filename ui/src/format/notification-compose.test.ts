import { describe, expect, it } from 'vitest';
import type { EventParentDetailItem } from '../api/events';
import type { NotificationChangeReason } from '../api/notification-change';
import type {
  NotificationPlan,
  NotificationPlanInstance,
  NotificationSuppression,
} from '../api/notification-plans';
import {
  emailSubjectProblem,
  noReasonNotice,
  orderChangeReasons,
  noticeBodyProblem,
  reasonOptions,
  reasonSentenceProblem,
  sentSplitText,
  composeDateFacts,
  SCRATCH_CAPTION,
  SCRATCH_LABEL,
  SCRATCH_OPTION_VALUE,
  refusalField,
  SCHEDULED_NOTICE_TEXT,
  CHANNEL_STATE_WORDS,
  NOTICE_WHATSAPP_PARAMETER_NAMES,
  PLAN_NO_NEXT_SEND,
  PLAN_SEND_AFTER_START,
  TIMING_NOW_LABEL,
  UNTOUCHED_LINE,
  composeChannelState,
  inboxCounterText,
  noticeReachWarning,
  reviewCountsLine,
  smsCounterText,
  suppressedCountGrammar,
  suppressedRenderNote,
  suppressionExplanation,
  suppressionLine,
  timingWithPlanLabel,
  whatsappBindingProblem,
  withPlanAvailability,
} from './notification-compose';

/**
 * The composer's pure facts (FR-83; drawings 31, 32, 59, 72): the reason order,
 * the scratch entry, the one sentence's rules and the band's split.
 */

function reason(overrides: Partial<NotificationChangeReason> = {}): NotificationChangeReason {
  return {
    id: 'reason-1',
    label: 'Cancellation - weather',
    about: 'date',
    content: { body: 'The session is cancelled: {{reason}}' },
    usedInCount: 0,
    retiredAt: null,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-03T09:00:00.000Z',
    ...overrides,
  };
}

function instance(overrides: Partial<NotificationPlanInstance> = {}): NotificationPlanInstance {
  return {
    id: 'instance-1',
    planId: 'plan-1',
    kind: 'announce',
    revision: 4,
    occurrenceDate: '2026-12-13',
    sendAt: '2026-12-10T09:00:00.000Z',
    deliveryAt: null,
    status: 'scheduled',
    recipientCount: 128,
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

function plan(instances: readonly NotificationPlanInstance[]): NotificationPlan {
  return {
    planId: 'plan-1',
    eventId: 'event-1',
    revision: 4,
    status: 'in_force',
    template: { id: 'template-1', revision: 4, name: 'Sunday', description: 'Sunday service' },
    matchingTemplates: [],
    coverage: 'covered',
    coverageReason: null,
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances,
    designSets: [],
    revisions: [],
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
    note: 'SMS budget this month',
    createdBy: 'officer_ada',
    createdAt: '2026-12-02T14:02:00.000Z',
    revokedBy: null,
    revokedAt: null,
    ...overrides,
  };
}

function event(overrides: Partial<EventParentDetailItem> = {}): EventParentDetailItem {
  return {
    id: 'event-1',
    eventNo: 'EVT-2026-002',
    name: 'Sunday Service',
    audienceIds: [],
    audiences: [],
    audienceId: '',
    audience: { id: 'a', name: 'Everyone', system: true, summary: 'Everyone' },
    period: null,
    ministry: null,
    presbyterOnly: false,
    timezone: 'Africa/Accra',
    description: null,
    venueType: 'auditorium',
    venueName: null,
    startDate: '2026-01-04',
    endDate: null,
    startTime: '09:00',
    endTime: '11:30',
    tracksMembers: true,
    status: 'active',
    schedule: { locked: false, reasons: [] },
    recurrence: null,
    occurrences: [],
    offerings: [],
    stats: {
      attachedEvents: 0,
      pledgedMinor: 0,
      paidMinor: 0,
      pendingMinor: 0,
      honorRate: 0,
      contributionCount: 0,
    },
    summary: {
      from: '2026-01-04',
      to: '2027-01-04',
      nextOccurrence: '2026-12-13',
      attendance: {
        memberSessions: { held: 0, expected: 0, present: 0, rate: null },
        lastHeld: null,
        headcountSessions: { held: 0 },
        cancelled: 0,
        upcoming: 0,
      },
      offerings: {
        attachedCount: 0,
        currency: 'GHS',
        paidMinor: 0,
        pledgedMinor: 0,
        outstandingMinor: 0,
        countedMinor: 0,
        visitors: { count: 0, paidMinor: 0 },
      },
    },
    ...overrides,
  };
}

/** The officer's date preference is the caller's, so the facts take two formatters. */
const format = {
  date: (value: string | null | undefined) => (value === '2026-12-13' ? 'Sun 13 Dec 2026' : ''),
  time: (value: string | null | undefined) => (value ? value.slice(0, 5) : ''),
};

describe('the reason dropdown order (FR-83)', () => {
  it('puts a stopped kind first, then date, then plan, then the rest', () => {
    const ordered = orderChangeReasons(
      [
        reason({ id: 'plan', label: 'Plan cancelled', about: 'plan' }),
        reason({ id: 'date', label: 'Date moved', about: 'date' }),
        reason({ id: 'last', label: 'Last call moved', about: 'last' }),
        reason({ id: 'reminder', label: 'Reminder retired', about: 'reminder' }),
      ],
      ['announce', 'reminder', 'starts'],
    );
    expect(ordered.map((entry) => entry.id)).toEqual(['reminder', 'date', 'plan', 'last']);
  });

  it('orders the same rank by updatedAt descending and then by label', () => {
    const ordered = orderChangeReasons(
      [
        reason({ id: 'older', label: 'Alpha', updatedAt: '2026-12-01T09:00:00.000Z' }),
        reason({ id: 'newer', label: 'Zulu', updatedAt: '2026-12-05T09:00:00.000Z' }),
        reason({ id: 'newest', label: 'Beta', updatedAt: '2026-12-05T09:00:00.000Z' }),
      ],
      [],
    );
    expect(ordered.map((entry) => entry.id)).toEqual(['newest', 'newer', 'older']);
  });

  it('never offers a retired reason, and never filters by about', () => {
    const ordered = orderChangeReasons(
      [
        reason({ id: 'retired', retiredAt: '2026-12-02T09:00:00.000Z' }),
        reason({ id: 'live', about: 'last' }),
      ],
      ['announce'],
    );
    expect(ordered.map((entry) => entry.id)).toEqual(['live']);
  });
});

describe('the scratch entry', () => {
  it('leads the list in every state, with its caption', () => {
    const withReasons = reasonOptions([reason()], ['reminder']);
    expect(withReasons[0]).toEqual({
      value: SCRATCH_OPTION_VALUE,
      label: SCRATCH_LABEL,
      caption: SCRATCH_CAPTION,
      reasonId: null,
    });
    expect(withReasons).toHaveLength(2);

    const alone = reasonOptions([], ['reminder']);
    expect(alone).toHaveLength(1);
    expect(alone[0]?.label).toBe(SCRATCH_LABEL);
  });

  it('says so when no live reason exists, in the signed drawing’s words', () => {
    expect(noReasonNotice('Sun 13 Dec 2026')).toBe(
      'No reason template fits this date: every non-retired reason is about a kind Sun 13 Dec 2026 did not stop.',
    );
  });
});

describe('the one sentence (FR-83)', () => {
  it('is required, trimmed and never carries a brace', () => {
    expect(reasonSentenceProblem('   ')).toBe('Enter the one sentence the notice carries.');
    expect(reasonSentenceProblem('Roofing work: {{reason}}')).toContain('must not contain {{');
    expect(reasonSentenceProblem('  Roofing work is still under way.  ')).toBeNull();
  });

  it('caps the subject and requires it from scratch', () => {
    expect(emailSubjectProblem('')).toBe('An email subject is required.');
    expect(emailSubjectProblem('Sunday Service on 13 Dec is cancelled')).toBeNull();
  });

  it('requires a body from scratch', () => {
    expect(noticeBodyProblem('  ')).toBe('Write the notice body.');
    expect(noticeBodyProblem('Sunday Service is cancelled.')).toBeNull();
  });

  it('lands each refusal on its own field', () => {
    expect(refusalField('reason_empty')).toBe('reason');
    expect(refusalField('reason_not_plain')).toBe('reason');
    expect(refusalField('reason_not_found')).toBe('reason');
    expect(refusalField('body_empty')).toBe('body');
    expect(refusalField('whatsapp_parameter_gap')).toBe('whatsapp');
    expect(refusalField('plan_not_in_force')).toBe('form');
  });
});

describe('the Content step (FR-83; drawings 56, 58)', () => {
  it('marks a page off over own over ready', () => {
    expect(composeChannelState({ suppressed: true, own: true })).toBe('off');
    expect(composeChannelState({ suppressed: false, own: true })).toBe('own');
    expect(composeChannelState({ suppressed: false, own: false })).toBe('ready');
    expect(CHANNEL_STATE_WORDS).toEqual({
      ready: 'ready',
      off: 'off · suppressed',
      own: 'own',
    });
  });

  it('states the sample’s count against the cap, never a range', () => {
    expect(smsCounterText(1, 3)).toBe('Sample recipient · 1 segment · the cap is 3');
    expect(smsCounterText(2, 3)).toBe('Sample recipient · 2 segments · the cap is 3');
    expect(inboxCounterText(2)).toBe('Sample recipient · 2 screens · the cap is 4');
  });

  it('warns over the cap and stays quiet at or under it', () => {
    expect(smsCounterText(3, 3)).toBe('Sample recipient · 3 segments · the cap is 3');
    expect(smsCounterText(4, 3)).toBe(
      'Sample recipient · 4 segments · the cap is 3 · over the cap',
    );
    // In flight: no cap and no warning, never a zero fallback.
    expect(smsCounterText(2, undefined)).toBe('Sample recipient · 2 segments');
  });

  it('offers the closed body names plus reason as the notice’s WhatsApp grammar', () => {
    expect(NOTICE_WHATSAPP_PARAMETER_NAMES[0]).toBe('reason');
    expect(NOTICE_WHATSAPP_PARAMETER_NAMES).toHaveLength(17);
    expect(NOTICE_WHATSAPP_PARAMETER_NAMES).toContain('firstName');
  });

  it('refuses a binding that names a template but no parameter', () => {
    expect(whatsappBindingProblem('', 0)).toBeNull();
    expect(whatsappBindingProblem('service_cancelled_v1', 1)).toBeNull();
    expect(whatsappBindingProblem('service_cancelled_v1', 0)).toContain('at least one parameter');
  });

  it('states a suppressed page without offering a control', () => {
    expect(suppressionLine('SMS')).toBe('SMS is off for this event - 0 will send.');
    expect(suppressionExplanation('sms')).toContain('The inbox keeps the SMS body');
    expect(suppressionExplanation('email')).toContain('turn Email back on');
    expect(suppressedRenderNote('sms')).toContain('the inbox still receives this body');
    expect(suppressedRenderNote('email')).toBe('Suppressed: 0 will send while Email is off.');
  });
});

describe('the date band', () => {
  it('splits the date by what sent and what the cancellation stopped', () => {
    const facts = composeDateFacts({
      plan: plan([
        instance({ id: 'announce', kind: 'announce', status: 'sent', sentCount: 128 }),
        instance({
          id: 'reminder',
          kind: 'reminder',
          status: 'cancelled',
          cancellationCode: 'occurrence_cancelled',
        }),
        instance({
          id: 'starts',
          kind: 'starts',
          status: 'cancelled',
          cancellationCode: 'occurrence_cancelled',
        }),
        // Another date's rows never reach this band.
        instance({ id: 'other', kind: 'last', occurrenceDate: '2026-12-20', status: 'sent' }),
      ]),
      event: event(),
      date: '2026-12-13',
      suppressions: [],
      format,
    });

    expect(facts.sentKinds).toEqual(['announce']);
    expect(facts.stoppedKinds).toEqual(['reminder', 'starts']);
    expect(sentSplitText(facts)).toEqual(['already sent: announce', 'stopped: reminder, starts']);
    expect(facts.cancelled).toBe(true);
  });

  it('reads the occurrence time, the venue and the live channel state', () => {
    const facts = composeDateFacts({
      plan: plan([]),
      event: event({
        venueName: 'Grace Chapel',
        occurrences: [
          {
            id: 'occurrence-1',
            date: '2026-12-13',
            startTime: '09:00',
            endTime: '11:30',
            status: 'cancelled',
            note: null,
            capture: null,
            present: 0,
            expected: 0,
            importedRows: 0,
            source: 'none',
            legacyEventNo: null,
          },
        ],
      }),
      date: '2026-12-13',
      suppressions: [
        suppression({ channel: 'sms' }),
        suppression({ id: 'revoked', channel: 'email', revokedAt: '2026-12-03T09:00:00.000Z' }),
      ],
      format,
    });

    expect(facts.dateLabel).toBe('Sun 13 Dec 2026');
    expect(facts.timeLabel).toBe('09:00–11:30');
    expect(facts.venue).toBe('Grace Chapel');
    expect(facts.channelsOff).toEqual(['SMS off for this event']);
    expect(facts.cancelled).toBe(false);
  });

  it('names a scheduled notice for the date, which the stop will cancel', () => {
    const facts = composeDateFacts({
      plan: plan([
        instance({
          id: 'notice',
          kind: 'change',
          status: 'scheduled',
          noticeId: 'notice-1',
        }),
      ]),
      event: event(),
      date: '2026-12-13',
      suppressions: [],
      format,
    });

    expect(facts.scheduledNotice).toBe(true);
    expect(SCHEDULED_NOTICE_TEXT).toBe(
      'a notice is scheduled for this date · cancelling the date stops it',
    );
    // A change notice is never one of the split's kinds.
    expect(facts.sentKinds).toEqual([]);
    expect(facts.stoppedKinds).toEqual([]);
  });
});

describe('the Review and send step (FR-83; drawings 57, 60, 73)', () => {
  it('warns that a kind or plan reason reaches everyone, and not a date', () => {
    expect(noticeReachWarning('date', 'Sun 13 Dec 2026')).toBeNull();
    expect(noticeReachWarning(null, 'Sun 13 Dec 2026')).toBeNull();
    expect(noticeReachWarning('reminder', 'Sun 13 Dec 2026')).toBe(
      'This notice reaches everyone on Sun 13 Dec 2026. The reason is about the reminder notification, so it is not limited to the people that notification reached.',
    );
    expect(noticeReachWarning('starts', 'Sun 13 Dec 2026')).toContain(
      'about the start notification',
    );
    expect(noticeReachWarning('plan', 'Sun 13 Dec 2026')).toBe(
      'This notice reaches everyone on Sun 13 Dec 2026. The reason is about the plan, so it is not limited to the people one notification reached.',
    );
  });

  it('reads a suppressed channel as 0 - off, never a bare zero', () => {
    const counts = { audience: 150, email: 97, whatsapp: 54, sms: 128, ussd: 128 };
    expect(reviewCountsLine(counts, [])).toBe(
      '150 on the audience · Inbox 128 · Email 97 · SMS 128 · WhatsApp 54',
    );
    expect(reviewCountsLine(counts, ['sms'])).toBe(
      '150 on the audience · Inbox 128 · Email 97 · SMS 0 - off · WhatsApp 54',
    );
    expect(reviewCountsLine(counts, ['sms', 'email'])).toContain('Email 0 - off');
  });

  it('names the zero’s reason, in the singular and the plural', () => {
    expect(suppressedCountGrammar([])).toBeNull();
    expect(suppressedCountGrammar(['sms'])).toBe(
      'A suppressed channel never disappears from this count: SMS reads 0 - off with its reason, so a zero is never a silence.',
    );
    expect(suppressedCountGrammar(['sms', 'email'])).toBe(
      'A suppressed channel never disappears from this count: SMS and Email read 0 - off with their reasons, so a zero is never a silence.',
    );
  });

  it('offers the plan timing up to the date’s start, in the event’s zone', () => {
    expect(
      withPlanAvailability({
        nextSendAt: '2026-12-13T08:59:00.000Z',
        occurrenceDate: '2026-12-13',
        startTime: '09:00',
        timeZone: 'Africa/Accra',
      }),
    ).toEqual({ available: true, reason: null });
    // The server refuses only a send **strictly after** the start
    // (`notification-change-notices.ts`), so an instant at the start is offered.
    expect(
      withPlanAvailability({
        nextSendAt: '2026-12-13T09:00:00.000Z',
        occurrenceDate: '2026-12-13',
        startTime: '09:00',
        timeZone: 'Africa/Accra',
      }),
    ).toEqual({ available: true, reason: null });
    expect(
      withPlanAvailability({
        nextSendAt: '2026-12-13T09:01:00.000Z',
        occurrenceDate: '2026-12-13',
        startTime: '09:00',
        timeZone: 'Africa/Accra',
      }),
    ).toEqual({ available: false, reason: PLAN_SEND_AFTER_START });
    expect(
      withPlanAvailability({
        nextSendAt: '2026-12-14T08:00:00.000Z',
        occurrenceDate: '2026-12-13',
        startTime: '09:00',
        timeZone: 'Africa/Accra',
      }).available,
    ).toBe(false);
    expect(
      withPlanAvailability({
        nextSendAt: null,
        occurrenceDate: '2026-12-13',
        startTime: '09:00',
        timeZone: 'Africa/Accra',
      }),
    ).toEqual({ available: false, reason: PLAN_NO_NEXT_SEND });
  });

  it('labels the two timings as the drawing does', () => {
    expect(TIMING_NOW_LABEL).toContain('Send now');
    expect(timingWithPlanLabel('5 Dec 2026, 09:00')).toBe('Send with the plan - 5 Dec 2026, 09:00');
    expect(UNTOUCHED_LINE).toBe('The plan and every other date are untouched.');
  });
});
