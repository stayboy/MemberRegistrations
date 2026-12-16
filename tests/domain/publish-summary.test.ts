import { describe, expect, it } from 'vitest';
import {
  compilePublishSummary,
  type PublishSummaryRevision,
} from '../../src/domain/notifications/publish-summary.js';
import type {
  NotificationSlotKind,
  NotificationTemplateContent,
  NotificationTemplateScheduleSlot,
} from '../../src/schemas/notifications.js';

/**
 * The publish summary compiler (FR-87, the template-revision-description
 * amendment; description grill Q2/Q3). The load-bearing cases are the ones the
 * stored JSONB cannot answer: an inserted first slot of a kind moving which slot
 * owns the body, an inheriting slot changing **through** its owner, and a
 * label-only scope rename changing nothing.
 */
function slot(
  kind: NotificationSlotKind,
  anchor: NotificationTemplateScheduleSlot['anchor'],
  offsetMinutes: number,
  slotId: string,
): NotificationTemplateScheduleSlot {
  return { kind, anchor, offsetMinutes, slotId };
}

const ANNOUNCE = slot('announce', 'revision', 0, 'slot_announce');
const REMINDER_1D = slot('reminder', 'occurrence_start', -1440, 'slot_reminder_1');
const REMINDER_2D = slot('reminder', 'occurrence_start', -2880, 'slot_reminder_2');

const SMS_INBOX = (text: string) => ({
  sms: { bodyText: text },
  ussd: { bodyText: `inbox: ${text}` },
});
const EMAIL = (subject: string, text: string) => ({
  email: {
    subject,
    body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
    bodyText: text,
  },
});

function revision(
  number: number,
  schedule: readonly NotificationTemplateScheduleSlot[],
  content: NotificationTemplateContent,
  scope: PublishSummaryRevision['scope'] = { include: [], exclude: [] },
): PublishSummaryRevision {
  return { revision: number, scope, schedule, content };
}

function sectionLines(
  summary: ReturnType<typeof compilePublishSummary>,
  id: 'applies-to' | 'schedule' | 'messages',
): readonly string[] {
  return summary.sections.find((section) => section.id === id)?.lines ?? [];
}

describe('compilePublishSummary', () => {
  it('lists what a first publish sets, in the three sections', () => {
    const draft = revision(
      1,
      [ANNOUNCE],
      {
        kinds: {
          announce: {
            ...EMAIL('The service', 'Come and worship.'),
            whatsapp: { templateName: 'service_announce_v1', parameterMap: { firstName: 1 } },
            ...SMS_INBOX('The service is on.'),
          },
        },
      },
      { include: [{ type: 'weekday', id: 'SUNDAY', label: 'Sunday' }], exclude: [] },
    );

    const summary = compilePublishSummary(null, draft);
    expect(summary.unchanged).toBe(false);
    expect(sectionLines(summary, 'applies-to')).toEqual(['Weekday Sunday — included']);
    expect(sectionLines(summary, 'schedule')).toEqual([
      'Announce, when the template is revised — added',
    ]);
    expect(sectionLines(summary, 'messages')).toEqual([
      'Announce, when the template is revised — sets email, WhatsApp, SMS and inbox',
    ]);
    expect(summary.text).toContain('Applies to\n- Weekday Sunday — included');
  });

  it('names an inserted first slot of a kind and the inherited change through its owner', () => {
    const baseline = revision(
      7,
      [ANNOUNCE, REMINDER_1D],
      {
        kinds: {
          announce: SMS_INBOX('The service is on.'),
          reminder: SMS_INBOX('Reminder: the service starts soon.'),
        },
      },
      { include: [{ type: 'weekday', id: 'SUNDAY', label: 'Sunday' }], exclude: [] },
    );
    // A new reminder is inserted before the existing one and the kind's body is
    // edited: the old first slot now inherits the edited body.
    const draft = revision(
      8,
      [ANNOUNCE, REMINDER_2D, REMINDER_1D],
      {
        kinds: {
          announce: SMS_INBOX('The service is on.'),
          reminder: SMS_INBOX('Reminder: the service moved to 15:00.'),
        },
      },
      baseline.scope,
    );

    const summary = compilePublishSummary(baseline, draft);
    expect(sectionLines(summary, 'applies-to')).toEqual([]);
    expect(sectionLines(summary, 'schedule')).toEqual([
      'Reminder, 2 days before each occurrence — added',
      'Reminder messages now owned by the 2-day slot',
    ]);
    expect(sectionLines(summary, 'messages')).toEqual([
      'Reminder, 1 day before each occurrence — message changed through the first Reminder',
    ]);
  });

  it('reports an override added to a later slot as that slot’s own change', () => {
    const second = slot('reminder', 'occurrence_start', -2880, 'slot_reminder_2');
    const baseline = revision(2, [REMINDER_1D, second], {
      kinds: { reminder: SMS_INBOX('Reminder: the service starts soon.') },
    });
    const draft = revision(3, [REMINDER_1D, second], {
      kinds: { reminder: SMS_INBOX('Reminder: the service starts soon.') },
      slotOverrides: {
        [second.slotId]: SMS_INBOX('A second reminder, only three days out.'),
      },
    });

    const summary = compilePublishSummary(baseline, draft);
    expect(sectionLines(summary, 'schedule')).toEqual([]);
    expect(sectionLines(summary, 'messages')).toEqual([
      'Reminder, 2 days before each occurrence — SMS message and inbox message changed',
    ]);
  });

  it('retimes a slot from the baseline phrase to the draft phrase', () => {
    const baseline = revision(2, [REMINDER_1D], {
      kinds: { reminder: SMS_INBOX('Reminder: the service starts soon.') },
    });
    const draft = revision(3, [REMINDER_2D], {
      kinds: { reminder: SMS_INBOX('Reminder: the service starts soon.') },
    });

    const summary = compilePublishSummary(baseline, draft);
    expect(sectionLines(summary, 'schedule')).toEqual([
      'Reminder, 1 day before each occurrence — retimed to 2 days before each occurrence',
    ]);
    // The body did not move, only its instant: no Messages line.
    expect(sectionLines(summary, 'messages')).toEqual([]);
  });

  it('adds and removes slots at the tail of a kind', () => {
    const second = slot('reminder', 'occurrence_start', -2880, 'slot_reminder_2');
    const baseline = revision(2, [REMINDER_1D, second], {
      kinds: { reminder: SMS_INBOX('Reminder: the service starts soon.') },
    });
    const draft = revision(3, [REMINDER_1D], {
      kinds: { reminder: SMS_INBOX('Reminder: the service starts soon.') },
    });
    expect(sectionLines(compilePublishSummary(baseline, draft), 'schedule')).toEqual([
      'Reminder, 2 days before each occurrence — removed',
    ]);

    const added = compilePublishSummary(draft, baseline);
    expect(sectionLines(added, 'schedule')).toEqual([
      'Reminder, 2 days before each occurrence — added',
    ]);
  });

  it('reports an added slot and a removed slot separately, never as a retime', () => {
    // The retime pairing is per kind and only pairs a kind's leftovers with each
    // other; a kind that gains a slot while another loses one reads as an
    // addition plus a removal - the case no other test carries in one summary.
    const baseline = revision(2, [REMINDER_1D], {
      kinds: { reminder: SMS_INBOX('Reminder: the service starts soon.') },
    });
    const draft = revision(3, [ANNOUNCE], {
      kinds: { announce: SMS_INBOX('The service is on.') },
    });

    const schedule = sectionLines(compilePublishSummary(baseline, draft), 'schedule');
    expect(schedule).toEqual([
      'Announce, when the template is revised — added',
      'Reminder, 1 day before each occurrence — removed',
    ]);
    expect(schedule.join('\n')).not.toContain('retimed');
  });

  it('diffs Applies to by target identity: a label-only rename is not a line', () => {
    const scopeWith = (label: string) => ({
      include: [{ type: 'event' as const, id: '00000000-0000-4000-8000-000000000001', label }],
      exclude: [],
    });
    const baseline = revision(
      2,
      [ANNOUNCE],
      { kinds: { announce: SMS_INBOX('On.') } },
      scopeWith('Old name'),
    );
    const renamed = revision(
      3,
      [ANNOUNCE],
      { kinds: { announce: SMS_INBOX('On.') } },
      scopeWith('New name'),
    );

    const same = compilePublishSummary(baseline, renamed);
    expect(same.unchanged).toBe(true);
    expect(same.sections).toEqual([]);
    expect(same.text).toBe('No content changed since revision 2.');

    const added = revision(
      3,
      [ANNOUNCE],
      { kinds: { announce: SMS_INBOX('On.') } },
      {
        include: [...scopeWith('Old name').include, { type: 'weekday', id: 'SUNDAY' }],
        exclude: [],
      },
    );
    expect(sectionLines(compilePublishSummary(baseline, added), 'applies-to')).toEqual([
      'Weekday Sunday — added',
    ]);

    const removed = revision(3, [ANNOUNCE], { kinds: { announce: SMS_INBOX('On.') } });
    expect(sectionLines(compilePublishSummary(baseline, removed), 'applies-to')).toEqual([
      'Event Old name — removed',
    ]);
  });

  it('names the changed email subject and body, and never the derived bodyText', () => {
    const baseline = revision(2, [ANNOUNCE], {
      kinds: { announce: EMAIL('The service', 'Come and worship.') },
    });
    const draft = revision(3, [ANNOUNCE], {
      kinds: { announce: EMAIL('The service moves', 'Come and worship at 15:00.') },
    });
    expect(sectionLines(compilePublishSummary(baseline, draft), 'messages')).toEqual([
      'Announce, when the template is revised — email subject and email body changed',
    ]);

    // Same subject and document, a regenerated plain-text alternative only: no line.
    const regenerated = revision(3, [ANNOUNCE], {
      kinds: {
        announce: {
          ...EMAIL('The service', 'Come and worship.'),
          email: {
            ...EMAIL('The service', 'Come and worship.').email,
            bodyText: 'A different derived alternative.',
          },
        },
      },
    });
    expect(compilePublishSummary(baseline, regenerated).unchanged).toBe(true);
  });

  it('reports an identical revision as unchanged, naming the baseline revision', () => {
    const content = { kinds: { announce: SMS_INBOX('On.') } };
    const baseline = revision(4, [ANNOUNCE], content);
    const summary = compilePublishSummary(baseline, revision(5, [ANNOUNCE], content));
    expect(summary).toEqual({
      sections: [],
      unchanged: true,
      text: 'No content changed since revision 4.',
    });
  });
});
