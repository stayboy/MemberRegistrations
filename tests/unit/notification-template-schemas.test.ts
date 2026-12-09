import { describe, expect, it } from 'vitest';
import {
  canonicalTemplateRevisionEtag,
  checkNotificationTemplateDraft,
  NOTIFICATION_TEMPLATE_MAX_SLOTS,
  NOTIFICATION_TEMPLATE_SCOPE_TARGET_TYPES,
  notificationTemplateContentSchema,
  notificationTemplateListQuerySchema,
  notificationTemplateScheduleInputSchema,
  notificationTemplateScheduleSchema,
  notificationTemplateScopeSchema,
  notificationTemplateUpdateSchema,
} from '../../src/schemas/notifications.js';

const scope = { include: [], exclude: [] };

const announce = {
  sms: { bodyText: '{{firstName}}, the service is on {{eventDate}}.' },
  ussd: { bodyText: '{{firstName}}, the service is on {{eventDate}}.' },
};

const content = notificationTemplateContentSchema.parse({ kinds: { announce } });

const schedule = notificationTemplateScheduleSchema.parse([
  { slotId: 'slot_announce', kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
  { slotId: 'slot_reminder_1', kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
  { slotId: 'slot_reminder_2', kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -2880 },
]);

describe('the template schedule', () => {
  it('holds 1-20 slots and stops at the cap', () => {
    const slots = Array.from({ length: NOTIFICATION_TEMPLATE_MAX_SLOTS }, (_, index) => ({
      slotId: `slot_${index}`,
      kind: 'announce',
      anchor: 'revision',
      offsetMinutes: 0,
    }));

    expect(notificationTemplateScheduleSchema.safeParse(slots).success).toBe(true);
    expect(
      notificationTemplateScheduleSchema.safeParse([
        ...slots,
        { slotId: 'one_too_many', kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
      ]).success,
    ).toBe(false);
  });

  it('allows an empty draft schedule but refuses the 21st slot on a write', () => {
    expect(notificationTemplateScheduleSchema.safeParse([]).success).toBe(true);
    expect(
      notificationTemplateScheduleInputSchema.safeParse(
        Array.from({ length: NOTIFICATION_TEMPLATE_MAX_SLOTS + 1 }, () => ({
          kind: 'reminder',
          anchor: 'occurrence_start',
          offsetMinutes: 0,
        })),
      ).success,
    ).toBe(false);
  });

  it('bounds the offset at +/- 20160 minutes', () => {
    for (const offsetMinutes of [-20160, 20160]) {
      expect(
        notificationTemplateScheduleInputSchema.safeParse([
          { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes },
        ]).success,
      ).toBe(true);
    }
    for (const offsetMinutes of [-20161, 20161]) {
      expect(
        notificationTemplateScheduleInputSchema.safeParse([
          { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes },
        ]).success,
      ).toBe(false);
    }
  });

  it('carries the template anchor set, where `revision` replaces `publish`', () => {
    expect(
      notificationTemplateScheduleInputSchema.safeParse([
        { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
      ]).success,
    ).toBe(true);
    expect(
      notificationTemplateScheduleInputSchema.safeParse([
        { kind: 'announce', anchor: 'publish', offsetMinutes: 0 },
      ]).success,
    ).toBe(false);
  });

  it('keeps `slotId` server-assigned and read-only on the client', () => {
    expect(notificationTemplateUpdateSchema.safeParse({ scope, schedule, content }).success).toBe(
      false,
    );
    // The write slot shape is the same row without `slotId`.
    expect(
      notificationTemplateUpdateSchema.safeParse({
        scope,
        schedule: schedule.map(({ kind, anchor, offsetMinutes }) => ({
          kind,
          anchor,
          offsetMinutes,
        })),
        content,
      }).success,
    ).toBe(true);
  });
});

describe('the library list filter', () => {
  it('defaults to every state and accepts the four filters', () => {
    expect(notificationTemplateListQuerySchema.parse({})).toEqual({ state: 'all' });
    for (const state of ['all', 'draft', 'ready', 'archived']) {
      expect(notificationTemplateListQuerySchema.parse({ state, q: 'reminder' }).state).toBe(state);
    }
  });

  it('refuses a state outside the closed set', () => {
    expect(notificationTemplateListQuerySchema.safeParse({ state: 'superseded' }).success).toBe(
      false,
    );
  });
});

describe('the Applies-to scope', () => {
  it('accepts the six target types, `tag` included', () => {
    expect(NOTIFICATION_TEMPLATE_SCOPE_TARGET_TYPES).toEqual([
      'event',
      'period',
      'audience',
      'venueType',
      'weekday',
      'tag',
    ]);

    const include = NOTIFICATION_TEMPLATE_SCOPE_TARGET_TYPES.map((type) => ({
      type,
      id: `${type}-id`,
      label: `${type} label`,
    }));
    expect(notificationTemplateScopeSchema.safeParse({ include, exclude: [] }).success).toBe(true);
  });

  it('refuses a type outside the closed set', () => {
    expect(
      notificationTemplateScopeSchema.safeParse({
        include: [{ type: 'venue_name', id: 'Main Auditorium' }],
        exclude: [],
      }).success,
    ).toBe(false);
  });
});

describe('the save-time rules that span schedule and content', () => {
  it('refuses an override on the first slot of its kind', () => {
    expect(
      checkNotificationTemplateDraft({
        schedule,
        content: notificationTemplateContentSchema.parse({
          kinds: {},
          slotOverrides: { slot_reminder_1: { sms: { bodyText: 'Second copy' } } },
        }),
      }),
    ).toEqual([{ code: 'slot_override_invalid', slotId: 'slot_reminder_1' }]);
  });

  it('refuses an override on a slot the schedule does not carry', () => {
    expect(
      checkNotificationTemplateDraft({
        schedule,
        content: notificationTemplateContentSchema.parse({
          kinds: {},
          slotOverrides: { slot_absent: { sms: { bodyText: 'Orphan' } } },
        }),
      }),
    ).toEqual([{ code: 'slot_override_invalid', slotId: 'slot_absent' }]);
  });

  it('accepts an override on a later slot of its kind', () => {
    expect(
      checkNotificationTemplateDraft({
        schedule,
        content: notificationTemplateContentSchema.parse({
          kinds: {},
          slotOverrides: { slot_reminder_2: { sms: { bodyText: 'Last call' } } },
        }),
      }),
    ).toEqual([]);
  });

  it('refuses a `ussd` body with no `sms` body to inherit', () => {
    expect(
      checkNotificationTemplateDraft({
        schedule,
        content: notificationTemplateContentSchema.parse({
          kinds: { reminder: { ussd: { bodyText: 'Inbox only' } } },
        }),
      }),
    ).toEqual([{ code: 'inbox_without_sms', slotId: null }]);
  });

  it('accepts a `ussd` body beside its `sms` body', () => {
    expect(checkNotificationTemplateDraft({ schedule, content })).toEqual([]);
  });
});

describe('the canonical revision ETag', () => {
  const draft = { revision: 4, scope, schedule, content };

  it('hashes the same draft to the same ETag and a changed one to a new ETag', () => {
    const reordered = {
      revision: 4,
      // Same values, different key order: the canonical form sorts them.
      content: { slotOverrides: content.slotOverrides, kinds: content.kinds },
      schedule,
      scope: { exclude: scope.exclude, include: scope.include },
    };

    const token = canonicalTemplateRevisionEtag(draft);
    expect(token).toBe(canonicalTemplateRevisionEtag(reordered));
    expect(token).toMatch(/^r4\.[0-9a-f]{64}$/);

    const changed = canonicalTemplateRevisionEtag({
      ...draft,
      content: notificationTemplateContentSchema.parse({
        kinds: { announce: { ...announce, sms: { bodyText: 'A different body.' } } },
      }),
    });
    expect(changed).not.toBe(token);
    expect(changed).toMatch(/^r4\.[0-9a-f]{64}$/);
  });

  it('keeps the token for an identical re-save of the same draft', () => {
    expect(canonicalTemplateRevisionEtag({ ...draft })).toBe(canonicalTemplateRevisionEtag(draft));
  });

  it('names the revision it belongs to', () => {
    const next = canonicalTemplateRevisionEtag({ ...draft, revision: 5 });
    expect(next.startsWith('r5.')).toBe(true);
    expect(next).not.toBe(canonicalTemplateRevisionEtag(draft));
  });
});
