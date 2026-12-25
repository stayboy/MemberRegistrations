import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTestApp,
  readHeaders,
  writeHeaders,
  MemoryQueue,
  type TestApp,
} from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import {
  DEFAULT_CONTENT,
  DEFAULT_SCHEDULE,
  seedPlanInForce,
} from '../helpers/notification-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import {
  FakeNotificationSender,
  type NotificationSenders,
} from '../../src/messaging/notification-sender.js';
import { deliverNotification, fanOutInstance } from '../../src/repos/notification-deliveries.js';
import { failuresForDigest } from '../../src/repos/notification-digest.js';
import { runNotificationTick } from '../../src/queue/handlers.js';
import { mediaShortCode } from '../../src/domain/occurrence-media.js';

const MEDIA_SHORT_BASE_URL = 'https://bit.ly';
const SAMPLE_MEDIA_CODE = mediaShortCode('0123456789abcdef'.repeat(4));

const DAY_MS = 24 * 60 * 60 * 1000;
const today = new Date().toISOString().slice(0, 10);
const tomorrow = new Date(Date.parse(`${today}T00:00:00.000Z`) + DAY_MS).toISOString().slice(0, 10);

const TRIGGER_SCHEDULE: Array<{
  kind: 'announce' | 'starts';
  anchor: 'revision' | 'occurrence_start';
  offsetMinutes: number;
}> = [
  { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
  { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
];

const triggerPayload = {
  email: {
    subject: '{{eventName}} {{mediaTitle}} {{subActivityName}}',
    body: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: '{{firstName}} {{mediaTitle}} {{mediaUrl}}' }],
        },
      ],
    },
    bodyText: '{{firstName}} {{mediaTitle}} {{mediaUrl}}',
  },
  whatsapp: { templateName: 'event_trigger', parameterMap: { mediaTitle: 1, subActivityName: 2 } },
  sms: { bodyText: '{{eventName}}: {{mediaTitle}} {{subActivityName}} {{mediaUrl}}' },
  ussd: { bodyText: '{{eventName}} {{mediaTitle}} {{mediaUrl}}' },
};

const triggerContent = {
  kinds: {
    ...DEFAULT_CONTENT.kinds,
    occurrence_opened: triggerPayload,
    activity_start: triggerPayload,
    media_posted: triggerPayload,
  },
};

let harness: TestApp;
let app: TestApp['app'];
let eventId: string;
let occToday: string;
let occTomorrow: string;
let memberAId: string;
let memberBId: string;
let childId: string;
let lateJoinerId: string;
let minimalMemberId: string;
let mutedMemberId: string;

const senders: NotificationSenders = {
  email: new FakeNotificationSender('email'),
  sms: new FakeNotificationSender('sms'),
  whatsapp: new FakeNotificationSender('whatsapp'),
};

async function createMember(
  memberNo: string,
  extra: Record<string, unknown> = {},
  contacts: Array<{ kind: 'phone' | 'email' | 'whatsapp'; value: string }> = [
    { kind: 'phone', value: testPhone() },
    { kind: 'email', value: `${memberNo.toLowerCase()}@example.org` },
    { kind: 'whatsapp', value: testPhone() },
  ],
) {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      placeOfResidence: 'Accra',
      memberNo,
      firstName: memberNo,
      lastName: 'Trigger',
      joinedOn: '2020-01-01',
      dob: '1990-01-01',
      ...(contacts.length > 0 ? { contacts } : {}),
      ...extra,
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

function callsFor(channel: 'email' | 'sms' | 'whatsapp') {
  return (senders[channel] as FakeNotificationSender).calls;
}

async function deliverAll(instanceId: string, now: Date = new Date()) {
  const rows = await harness.db.query<{ id: string; status: string }>(
    `select id, status from notification_deliveries where instance_id = $1 order by channel, id`,
    [instanceId],
  );
  for (const row of rows) {
    if (row.status === 'pending') {
      await deliverNotification(
        harness.db,
        senders,
        row.id,
        now,
        'https://api.example.test',
        MEDIA_SHORT_BASE_URL,
      );
    }
  }
}

beforeAll(async () => {
  harness = await createTestApp({ mediaShortBaseUrl: MEDIA_SHORT_BASE_URL });
  app = harness.app;
  await harness.db.query(
    `insert into notification_defaults (id, slots, church_name, updated_by, send_mode)
     values ('church', '[]'::jsonb, 'The Church', 'seed', 'always')
     on conflict (id) do update set send_mode = 'always'`,
  );

  const seeded = await seedEvent(harness.db, {
    name: 'Trigger Engine Service',
    timezone: 'UTC',
    startDate: today,
    endDate: tomorrow,
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: today }, { date: tomorrow }],
  });
  eventId = seeded.eventId;
  occToday = seeded.occurrenceIds[today]!;
  occTomorrow = seeded.occurrenceIds[tomorrow]!;

  memberAId = await createMember('M-TR-A');
  memberBId = await createMember('M-TR-B', {}, [{ kind: 'phone', value: testPhone() }]);
  await createMember('M-TR-GUARD');
  childId = await createMember('M-TR-CHILD', { guardianMemberNo: 'M-TR-GUARD' }, []);
  await createMember('M-TR-ARCHIVED');
  await harness.db.query(
    `update members set archived_at = now() where member_no = 'M-TR-ARCHIVED'`,
  );
  lateJoinerId = await createMember('M-TR-LATE');
  await harness.db.query(`update members set joined_on = $2::date where id = $1`, [
    lateJoinerId,
    tomorrow,
  ]);
  minimalMemberId = await createMember('M-TR-MIN');
  await harness.db.query(
    `insert into member_notification_settings (member_id, cadence, updated_by, updated_source)
     values ($1, 'minimal', 'test', 'admin')`,
    [minimalMemberId],
  );
  mutedMemberId = await createMember('M-TR-MUTE');
  await harness.db.query(
    `insert into notification_mutes
       (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
        created_by, source, kinds)
     values ($1, 'event', $2, 'Trigger Engine Service', 30, now() + interval '30 days',
             'test', 'admin', array['media_posted'])`,
    [mutedMemberId, eventId],
  );

  await seedPlanInForce(harness.db, app, eventId, {
    content: triggerContent,
    schedule: TRIGGER_SCHEDULE,
  });
});

afterAll(async () => {
  await harness.close();
});

describe('template trigger content validation and preview', () => {
  it('accepts trigger content with the closed variables and refuses mediaUrl in WhatsApp parameters and flier variables', async () => {
    const good = await request(app)
      .post('/v1/notification-templates')
      .set(writeHeaders)
      .send({
        name: 'Trigger content probe',
        description: 'Trigger content',
        schedule: [],
        content: {
          kinds: {
            media_posted: {
              sms: { bodyText: '{{mediaTitle}} {{mediaUrl}}' },
              whatsapp: { templateName: 'probe', parameterMap: { mediaTitle: 1 } },
            },
          },
        },
      });
    expect(good.status).toBe(201);

    const badMediaUrl = await request(app)
      .post('/v1/notification-templates')
      .set(writeHeaders)
      .send({
        name: 'Bad trigger whatsapp',
        description: 'Trigger content',
        schedule: [],
        content: {
          kinds: {
            media_posted: {
              whatsapp: { templateName: 'probe', parameterMap: { mediaUrl: 1 } },
            },
          },
        },
      });
    expect(badMediaUrl.status).toBe(422);
    expect(badMediaUrl.body.code).toBe('media_url_not_allowed');

    const badFlier = await request(app)
      .post('/v1/notification-templates')
      .set(writeHeaders)
      .send({
        name: 'Bad trigger flier var',
        description: 'Trigger content',
        schedule: [],
        content: {
          kinds: {
            media_posted: { sms: { bodyText: '{{flierUrl}}' } },
          },
        },
      });
    expect(badFlier.status).toBe(422);
    expect(badFlier.body.code).toBe('unknown_variable');
  });

  it('pairs the eventId with the occurrence on trigger preview', async () => {
    const mismatch = await request(app)
      .get(
        `/v1/events/00000000-0000-4000-8000-000000000000/occurrences/${occToday}/trigger-preview?kind=media_posted`,
      )
      .set(readHeaders);
    expect(mismatch.status).toBe(404);
  });

  it('previews trigger kinds per channel with sample sub-activity and media values', async () => {
    const created = await request(app)
      .post('/v1/notification-templates')
      .set(writeHeaders)
      .send({
        name: 'Trigger preview probe',
        description: 'Trigger preview',
        scope: { include: [{ type: 'event', id: eventId }], exclude: [] },
        schedule: DEFAULT_SCHEDULE,
        content: triggerContent,
      });
    expect(created.status).toBe(201);
    const preview = await request(app)
      .get(`/v1/notification-templates/${created.body.id}/preview`)
      .set(readHeaders);
    expect(preview.status).toBe(200);
    const triggers = preview.body.triggers as Array<{
      kind: string;
      channel: string;
      body: string;
      templateName: string | null;
    }>;
    expect(triggers.some((block) => block.kind === 'media_posted' && block.channel === 'sms')).toBe(
      true,
    );
    const mediaSms = triggers.find(
      (block) => block.kind === 'media_posted' && block.channel === 'sms',
    )!;
    expect(mediaSms.body).toContain('Sample media');
    expect(mediaSms.body).toContain(`https://bit.ly/${SAMPLE_MEDIA_CODE}`);
    const mediaEmail = triggers.find(
      (block) => block.kind === 'media_posted' && block.channel === 'email',
    )!;
    expect(mediaEmail.body).toContain(`https://bit.ly/${SAMPLE_MEDIA_CODE}`);
    const mediaUssd = triggers.find(
      (block) => block.kind === 'media_posted' && block.channel === 'ussd',
    )!;
    expect(mediaUssd.body).toContain(`bit.ly/${SAMPLE_MEDIA_CODE}`);
    expect(mediaUssd.body).not.toContain('https://');
  });
});

describe('occurrence triggers and fan-out', () => {
  let openedInstanceId: string;

  it('fires occurrence_opened once on Mark opened, slot-less and linked to the append-only source', async () => {
    const opened = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/open`)
      .set(writeHeaders)
      .send({});
    expect(opened.status).toBe(201);
    expect(opened.body.notice.status).toBe('queued');
    openedInstanceId = opened.body.notice.instanceId as string;
    expect(openedInstanceId).toBeTruthy();

    const [instance] = await harness.db.query<{
      kind: string;
      slot_id: string | null;
      change_notice_id: string | null;
      trigger_source_id: string | null;
      occurrence_id: string;
      occurrence_date: string;
      revision: number;
      status: string;
    }>(
      `select kind, slot_id, change_notice_id, trigger_source_id, occurrence_id,
              occurrence_date::text as occurrence_date, revision, status
         from notification_slot_instances where id = $1`,
      [openedInstanceId],
    );
    expect(instance).toMatchObject({
      kind: 'occurrence_opened',
      slot_id: null,
      change_notice_id: null,
      occurrence_id: occToday,
      occurrence_date: today,
      revision: 1,
      status: 'scheduled',
    });
    expect(instance!.trigger_source_id).toBeTruthy();

    const repeat = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/open`)
      .set(writeHeaders)
      .send({});
    expect(repeat.body.created).toBe(false);
    expect(repeat.body.notice.status).toBe('already_notified');
    const count = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from notification_slot_instances
        where kind = 'occurrence_opened'`,
    );
    expect(Number(count[0]!.count)).toBe(1);
  });

  it('fans out to the audience at the occurrence date with guardian routing and rendered variables', async () => {
    await fanOutInstance(
      harness.db,
      openedInstanceId,
      { publicBaseUrl: 'https://api.example.test', mediaShortBaseUrl: MEDIA_SHORT_BASE_URL },
      new Date(`${today}T12:00:00.000Z`),
    );
    const deliveries = await harness.db.query<{
      member_id: string;
      channel: string;
      routed_via: string;
      message_id: string | null;
      status: string;
    }>(
      `select member_id, channel, routed_via, message_id, status
         from notification_deliveries where instance_id = $1`,
      [openedInstanceId],
    );
    expect(deliveries.some((row) => row.member_id === memberAId)).toBe(true);
    expect(deliveries.some((row) => row.member_id === memberBId)).toBe(true);
    // Archived, not-yet-joined members are outside the audience at the date.
    const excluded = deliveries.filter((row) => row.member_id === lateJoinerId);
    expect(excluded).toHaveLength(0);
    // The child has no own contacts: mail rides the direct guardian route and
    // no inbox row is written for them (N-4).
    const childRows = deliveries.filter((row) => row.member_id === childId);
    expect(childRows.length).toBeGreaterThan(0);
    for (const row of childRows) {
      expect(row.routed_via).toBe('guardian');
      expect(row.message_id).toBeNull();
    }
    const childInbox = await harness.db.query<{ id: string }>(
      `select id from notification_messages where instance_id = $1 and member_id = $2`,
      [openedInstanceId, childId],
    );
    expect(childInbox).toHaveLength(0);

    await deliverAll(openedInstanceId, new Date(`${today}T12:00:00.000Z`));
    expect(callsFor('sms').length).toBeGreaterThan(0);
  });

  it('posts media once, renders title and shortened media URL per channel (SMS/email absolute https, USSD display host/path, WhatsApp title only), and does not retrigger', async () => {
    const created = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media`)
      .set(writeHeaders)
      .send({ kind: 'link', title: 'Sunday stream', linkUrl: 'https://example.org/stream' });
    expect(created.status).toBe(201);
    const item = created.body.item as { id: string; token: string; shortToken: string };
    const posted = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}/post`)
      .set(writeHeaders)
      .send({});
    expect(posted.status).toBe(200);
    expect(posted.body.notice.status).toBe('queued');
    const instanceId = posted.body.notice.instanceId as string;

    await fanOutInstance(
      harness.db,
      instanceId,
      { publicBaseUrl: 'https://api.example.test', mediaShortBaseUrl: MEDIA_SHORT_BASE_URL },
      new Date(`${today}T12:00:00.000Z`),
    );
    const messages = await harness.db.query<{ member_id: string; body_text: string }>(
      `select member_id, body_text from notification_messages where instance_id = $1`,
      [instanceId],
    );
    const code = mediaShortCode(item.token);
    expect(code).toBe(item.shortToken);
    const messageA = messages.find((row) => row.member_id === memberAId);
    expect(messageA?.body_text).toContain(`bit.ly/${code}`);
    expect(messageA?.body_text).not.toContain('https://');
    expect(messageA?.body_text).toContain('Sunday stream');

    await deliverAll(instanceId, new Date(`${today}T12:00:00.000Z`));
    const smsCall = callsFor('sms').find((call) => call.payload.text?.includes('Sunday stream'));
    expect(smsCall).toBeDefined();
    expect(smsCall!.payload.text).toContain(`https://bit.ly/${code}`);
    const emailCall = callsFor('email').find((call) =>
      call.payload.text?.includes('Sunday stream'),
    );
    expect(emailCall?.payload.text).toContain(`https://bit.ly/${code}`);
    expect(emailCall?.payload.text).not.toContain(`/m/${item.token}`);
    expect(emailCall?.payload.subject).toContain('Sunday stream');
    expect(emailCall?.payload.html).toContain('Sunday stream');
    const whatsappCall = callsFor('whatsapp').find((call) =>
      call.payload.template?.parameters.includes('Sunday stream'),
    );
    expect(whatsappCall?.payload.template?.name).toBe('event_trigger');
    expect(whatsappCall?.payload.template?.parameters).toContain('Sunday stream');
    expect(whatsappCall?.payload.template?.parameters.join(' ')).not.toContain('https://');

    // Editing or replacing the posted item never creates another trigger.
    await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}`)
      .set(writeHeaders)
      .send({ title: 'Sunday stream updated' });
    const repeated = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}/post`)
      .set(writeHeaders)
      .send({});
    expect(repeated.body.notice.status).toBe('already_notified');
    const instances = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from notification_slot_instances where kind = 'media_posted'`,
    );
    expect(Number(instances[0]!.count)).toBe(1);
  });

  it('applies minimal cadence and narrowed event mutes to trigger kinds', async () => {
    const rows = await harness.db.query<{
      member_id: string;
      channel: string;
      status: string;
      skip_reason: string | null;
      instance_id: string;
    }>(
      `select d.member_id, d.channel, d.status, d.skip_reason, d.instance_id
         from notification_deliveries d
         join notification_slot_instances i on i.id = d.instance_id
        where i.kind = 'media_posted'`,
    );
    await deliverAll(rows[0]!.instance_id, new Date(`${today}T12:00:00.000Z`));
    const after = await harness.db.query<{
      member_id: string;
      channel: string;
      status: string;
      skip_reason: string | null;
    }>(
      `select d.member_id, d.channel, d.status, d.skip_reason
         from notification_deliveries d
         join notification_slot_instances i on i.id = d.instance_id
        where i.kind = 'media_posted'`,
    );
    const minimal = after.filter(
      (row) => row.member_id === minimalMemberId && row.channel === 'sms',
    );
    expect(minimal[0]?.status).toBe('skipped');
    expect(minimal[0]?.skip_reason).toBe('cadence_filtered');
    const muted = after.filter((row) => row.member_id === mutedMemberId && row.channel === 'sms');
    expect(muted[0]?.status).toBe('skipped');
    expect(muted[0]?.skip_reason).toBe('event_muted');
  });

  it('shows projected counts in the preview and requires a typed acknowledgement above sms_confirm_threshold', async () => {
    await harness.db.query(
      `update notification_defaults set sms_confirm_threshold = 0 where id = 'church'`,
    );
    const preview = await request(app)
      .get(`/v1/events/${eventId}/occurrences/${occToday}/trigger-preview?kind=media_posted`)
      .set(readHeaders);
    expect(preview.status).toBe(200);
    expect(preview.body.willNotify).toBe(true);
    expect(preview.body.projected.recipients).toBeGreaterThan(0);
    expect(preview.body.projected.channels.sms).toBeGreaterThan(0);
    expect(preview.body.acknowledgementRequired).toBe(true);
    expect(preview.body.message).toMatch(/will send/i);

    const created = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media`)
      .set(writeHeaders)
      .send({ kind: 'link', title: 'Ack probe', linkUrl: 'https://example.org/ack' });
    const noAck = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${created.body.item.id}/post`)
      .set(writeHeaders)
      .send({});
    expect(noAck.status).toBe(422);
    expect(noAck.body.code).toBe('acknowledgement_required');
    const withAck = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${created.body.item.id}/post`)
      .set(writeHeaders)
      .send({ acknowledgement: { note: 'Confirmed the blast' } });
    expect(withAck.status).toBe(200);
    await harness.db.query(
      `update notification_defaults set sms_confirm_threshold = 250 where id = 'church'`,
    );
  });

  it('reports no trigger notice when there is no content for the kind', async () => {
    const noContentEvent = await seedEvent(harness.db, {
      name: 'No content trigger probe',
      timezone: 'UTC',
      startDate: today,
      endDate: tomorrow,
      sessions: [{ date: today }, { date: tomorrow }],
    });
    const noContent = {
      kinds: DEFAULT_CONTENT.kinds,
    };
    await seedPlanInForce(harness.db, app, noContentEvent.eventId, {
      content: noContent,
      schedule: TRIGGER_SCHEDULE,
    });
    const preview = await request(app)
      .get(
        `/v1/events/${noContentEvent.eventId}/occurrences/${noContentEvent.occurrenceIds[today]}/trigger-preview?kind=occurrence_opened`,
      )
      .set(readHeaders);
    expect(preview.status).toBe(200);
    expect(preview.body.willNotify).toBe(false);
    expect(preview.body.reason).toBe('no_content');
    expect(preview.body.acknowledgementRequired).toBe(false);
    expect(preview.body.message).toMatch(/no trigger notice will send/i);
  });

  it('suppresses a pending trigger on void, keeps trigger instances in cancellations, and refuses replay once the source is withdrawn', async () => {
    const cancelEvent = await seedEvent(harness.db, {
      name: 'Void and cancel probe',
      timezone: 'UTC',
      startDate: today,
      endDate: tomorrow,
      sessions: [{ date: today }, { date: tomorrow }],
    });
    await seedPlanInForce(harness.db, app, cancelEvent.eventId, {
      content: triggerContent,
      schedule: TRIGGER_SCHEDULE,
    });
    const occ = cancelEvent.occurrenceIds[today]!;
    const opened = await request(app)
      .post(`/v1/events/${cancelEvent.eventId}/occurrences/${occ}/open`)
      .set(writeHeaders)
      .send({});
    const instanceId = opened.body.notice.instanceId as string;
    const voided = await request(app)
      .post(`/v1/events/${cancelEvent.eventId}/occurrences/${occ}/open/void`)
      .set(writeHeaders)
      .send({ reason: 'Accidental' });
    expect(voided.body.created).toBe(true);
    expect(voided.body.suppressedInstance).toBe(true);
    const [instance] = await harness.db.query<{ status: string; cancellation_code: string }>(
      `select status, cancellation_code from notification_slot_instances where id = $1`,
      [instanceId],
    );
    expect(instance).toMatchObject({ status: 'cancelled', cancellation_code: 'trigger_voided' });

    // Cancel an occurrence carrying a posted media trigger: the FR-96 sweep
    // includes the slot-less trigger instance.
    const posted = await request(app)
      .post(`/v1/events/${cancelEvent.eventId}/occurrences/${occ}/media`)
      .set(writeHeaders)
      .send({ kind: 'link', title: 'Will cancel', linkUrl: 'https://example.org/cancel' });
    const postedTrigger = await request(app)
      .post(
        `/v1/events/${cancelEvent.eventId}/occurrences/${occ}/media/${posted.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    await request(app)
      .post(`/v1/events/${cancelEvent.eventId}/occurrences/${today}/cancel`)
      .set(writeHeaders)
      .send({ note: 'Weather' });
    const [cancelledInstance] = await harness.db.query<{
      status: string;
      cancellation_code: string;
    }>(`select status, cancellation_code from notification_slot_instances where id = $1`, [
      postedTrigger.body.notice.instanceId,
    ]);
    expect(cancelledInstance).toMatchObject({
      status: 'cancelled',
      cancellation_code: 'occurrence_cancelled',
    });
  });

  it('fires activity_start from the tick once and ignores a past or cancelled sub-activity', async () => {
    const sub = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occTomorrow}/sub-activities`)
      .set(writeHeaders)
      .send({ name: 'Sermon', startTime: '09:00' });
    expect(sub.status).toBe(201);
    const queue = new MemoryQueue();
    await runNotificationTick(harness.db, queue, new Date(`${tomorrow}T09:01:00.000Z`));
    const instances = await harness.db.query<{
      id: string;
      kind: string;
      trigger_source_id: string;
      send_at: Date | string;
    }>(
      `select id, kind, trigger_source_id, send_at from notification_slot_instances
        where kind = 'activity_start' and occurrence_id = $1`,
      [occTomorrow],
    );
    expect(instances).toHaveLength(1);
    const [source] = await harness.db.query<{ payload: Record<string, unknown> }>(
      `select payload from occurrence_trigger_sources where id = $1`,
      [instances[0]!.trigger_source_id],
    );
    expect(source?.payload.subActivityName).toBe('Sermon');

    await runNotificationTick(harness.db, queue, new Date(`${tomorrow}T09:02:00.000Z`));
    const again = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from notification_slot_instances
        where kind = 'activity_start' and occurrence_id = $1`,
      [occTomorrow],
    );
    expect(Number(again[0]!.count)).toBe(1);

    // Creating after the start instant records no trigger.
    const past = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/sub-activities`)
      .set(writeHeaders)
      .send({ name: 'Already started', startTime: '00:00' });
    expect(past.status).toBe(201);
    await runNotificationTick(harness.db, queue, new Date());
    const pastTrigger = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from occurrence_trigger_sources
        where kind = 'activity_start' and sub_activity_id = $1`,
      [past.body.id],
    );
    expect(Number(pastTrigger[0]!.count)).toBe(0);

    // Retime before start, then cancel: neither creates a trigger.
    const moved = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occTomorrow}/sub-activities`)
      .set(writeHeaders)
      .send({ name: 'Moved', startTime: '10:00' });
    await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occTomorrow}/sub-activities/${moved.body.id}`)
      .set(writeHeaders)
      .send({ startTime: '11:00' });
    await runNotificationTick(harness.db, queue, new Date(`${tomorrow}T10:01:00.000Z`));
    const early = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from occurrence_trigger_sources
        where kind = 'activity_start' and sub_activity_id = $1`,
      [moved.body.id],
    );
    expect(Number(early[0]!.count)).toBe(0);
    const cancelled = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occTomorrow}/sub-activities`)
      .set(writeHeaders)
      .send({ name: 'Cancelled', startTime: '12:00' });
    await request(app)
      .post(
        `/v1/events/${eventId}/occurrences/${occTomorrow}/sub-activities/${cancelled.body.id}/cancel`,
      )
      .set(writeHeaders)
      .send({ reason: 'No room' });
    await runNotificationTick(harness.db, queue, new Date(`${tomorrow}T12:30:00.000Z`));
    const cancelledSource = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from occurrence_trigger_sources
        where kind = 'activity_start' and sub_activity_id = $1`,
      [cancelled.body.id],
    );
    expect(Number(cancelledSource[0]!.count)).toBe(0);
  });

  it('fires an officer-set scheduled open from the tick at its instant and once only', async () => {
    const scheduledEvent = await seedEvent(harness.db, {
      name: 'Scheduled open probe',
      timezone: 'UTC',
      startDate: tomorrow,
      endDate: tomorrow,
      sessions: [{ date: tomorrow }],
    });
    await seedPlanInForce(harness.db, app, scheduledEvent.eventId, {
      content: triggerContent,
      schedule: TRIGGER_SCHEDULE,
    });
    const occurrenceId = scheduledEvent.occurrenceIds[tomorrow]!;
    const scheduledFor = `${tomorrow}T08:00:00.000Z`;
    const set = await request(app)
      .put(`/v1/events/${scheduledEvent.eventId}/occurrences/${occurrenceId}/open-schedule`)
      .set(writeHeaders)
      .send({ scheduledFor });
    expect(set.status).toBe(200);
    expect(set.body.scheduledFor).toBe(scheduledFor);

    const queue = new MemoryQueue();
    await runNotificationTick(harness.db, queue, new Date(`${tomorrow}T08:00:30.000Z`));
    const facts = await harness.db.query<{
      kind: string;
      scheduled: boolean;
      scheduled_for: Date | string;
      opened_by: string;
    }>(
      `select kind, scheduled, scheduled_for, opened_by from occurrence_open_facts
        where occurrence_id = $1 and kind = 'occurrence_opened'`,
      [occurrenceId],
    );
    expect(facts).toHaveLength(1);
    expect(facts[0]).toMatchObject({ scheduled: true, opened_by: 'test-admin' });
    const instances = await harness.db.query<{ id: string; kind: string; send_at: Date | string }>(
      `select id, kind, send_at from notification_slot_instances
        where occurrence_id = $1 and kind = 'occurrence_opened'`,
      [occurrenceId],
    );
    expect(instances).toHaveLength(1);
    expect(new Date(instances[0]!.send_at).toISOString()).toBe(scheduledFor);

    await runNotificationTick(harness.db, queue, new Date(`${tomorrow}T08:01:00.000Z`));
    const after = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from occurrence_open_facts
        where occurrence_id = $1 and kind = 'occurrence_opened'`,
      [occurrenceId],
    );
    expect(Number(after[0]!.count)).toBe(1);
    const instancesAfter = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from notification_slot_instances
        where occurrence_id = $1 and kind = 'occurrence_opened'`,
      [occurrenceId],
    );
    expect(Number(instancesAfter[0]!.count)).toBe(1);
  });

  it('holds media_posted for quiet hours and the church window while occurrence_opened bypasses', async () => {
    await harness.db.query(
      `update notification_defaults
          set send_mode = 'window', send_from = '08:00', send_to = '20:00',
              church_timezone = 'UTC'
        where id = 'church'`,
    );
    const late = new Date(`${today}T22:00:00.000Z`);
    const quietEvent = await seedEvent(harness.db, {
      name: 'Quiet opened probe',
      timezone: 'UTC',
      startDate: today,
      endDate: tomorrow,
      sessions: [{ date: today }, { date: tomorrow }],
    });
    await seedPlanInForce(harness.db, app, quietEvent.eventId, {
      content: triggerContent,
      schedule: TRIGGER_SCHEDULE,
    });
    const opened = await request(app)
      .post(`/v1/events/${quietEvent.eventId}/occurrences/${quietEvent.occurrenceIds[today]}/open`)
      .set(writeHeaders)
      .send({});
    expect(opened.status).toBe(201);
    const openedInstance = opened.body.notice.instanceId as string;
    await fanOutInstance(harness.db, openedInstance, {}, late);
    const [openedRow] = await harness.db.query<{ status: string }>(
      `select status from notification_slot_instances where id = $1`,
      [openedInstance],
    );
    expect(openedRow!.status).toBe('sent');

    // Media posted: at 22:00 it is held to 08:00 the next morning.
    const created = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media`)
      .set(writeHeaders)
      .send({ kind: 'link', title: 'Quiet check', linkUrl: 'https://example.org/quiet' });
    const posted = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${created.body.item.id}/post`)
      .set(writeHeaders)
      .send({});
    const mediaInstance = posted.body.notice.instanceId as string;
    await fanOutInstance(harness.db, mediaInstance, {}, late);
    const [held] = await harness.db.query<{ status: string; delivery_at: Date | string }>(
      `select status, delivery_at from notification_slot_instances where id = $1`,
      [mediaInstance],
    );
    expect(held!.status).toBe('scheduled');
    expect(new Date(held!.delivery_at).getTime()).toBeGreaterThan(late.getTime());

    await harness.db.query(
      `update notification_defaults set send_mode = 'always' where id = 'church'`,
    );
  });

  it('refuses an instance atomically with plan_allowance and names the shortfall, leaving the fact committed', async () => {
    await harness.db.query(`delete from service_usage`);
    await harness.db.query(
      `update service_plans set limits = jsonb_set(limits, '{sms}', '1'::jsonb) where id = 'standard'`,
    );
    const created = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media`)
      .set(writeHeaders)
      .send({ kind: 'link', title: 'Allowance probe', linkUrl: 'https://example.org/allow' });
    const posted = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${created.body.item.id}/post`)
      .set(writeHeaders)
      .send({});
    expect(posted.status).toBe(200);
    expect(posted.body.item.status).toBe('published');
    expect(posted.body.notice.status).toBe('plan_allowance');
    expect(posted.body.notice.shortfall.sms).toBeGreaterThan(0);
    expect(posted.body.notice.message).toMatch(/sms short by/i);
    const instanceId = posted.body.notice.instanceId as string;

    await fanOutInstance(harness.db, instanceId, {}, new Date(`${today}T12:00:00.000Z`));
    const [instance] = await harness.db.query<{ status: string; cancellation_code: string }>(
      `select status, cancellation_code from notification_slot_instances where id = $1`,
      [instanceId],
    );
    expect(instance).toMatchObject({ status: 'cancelled', cancellation_code: 'plan_allowance' });
    const messages = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from notification_messages where instance_id = $1`,
      [instanceId],
    );
    expect(Number(messages[0]!.count)).toBe(0);
    const deliveries = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from notification_deliveries where instance_id = $1`,
      [instanceId],
    );
    expect(Number(deliveries[0]!.count)).toBe(0);
    const usage = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from service_usage where instance_ref like $1`,
      [`instance:${instanceId}%`],
    );
    expect(Number(usage[0]!.count)).toBe(0);

    // An existing plan slot follows the same refusal.
    const [slotInstance] = await harness.db.query<{ id: string }>(
      `select id from notification_slot_instances
        where plan_id = (select id from notification_plans where event_id = $1)
          and kind = 'announce' and status = 'scheduled'
        limit 1`,
      [eventId],
    );
    expect(slotInstance).toBeDefined();
    await fanOutInstance(harness.db, slotInstance!.id, {}, new Date(`${today}T12:00:00.000Z`));
    const [slotRow] = await harness.db.query<{ status: string; cancellation_code: string }>(
      `select status, cancellation_code from notification_slot_instances where id = $1`,
      [slotInstance!.id],
    );
    expect(slotRow).toMatchObject({ status: 'cancelled', cancellation_code: 'plan_allowance' });
    await harness.db.query(
      `update service_plans set limits = jsonb_set(limits, '{sms}', '12000'::jsonb) where id = 'standard'`,
    );
    await harness.db.query(`delete from service_usage`);
  });

  it('reserves per projected channel and finalises to the actual sent count', async () => {
    await harness.db.query(`delete from service_usage`);
    const created = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media`)
      .set(writeHeaders)
      .send({ kind: 'link', title: 'Meter probe', linkUrl: 'https://example.org/meter' });
    const posted = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${created.body.item.id}/post`)
      .set(writeHeaders)
      .send({});
    const instanceId = posted.body.notice.instanceId as string;
    await fanOutInstance(harness.db, instanceId, {}, new Date(`${today}T12:00:00.000Z`));
    const reserved = await harness.db.query<{ channel: string; status: string; quantity: number }>(
      `select channel, status, quantity from service_usage
        where instance_ref like $1 order by channel`,
      [`instance:${instanceId}%`],
    );
    expect(reserved.length).toBeGreaterThan(0);
    expect(reserved.every((row) => row.status === 'final')).toBe(true);

    await deliverAll(instanceId, new Date(`${today}T12:00:00.000Z`));
    const sentCounts = await harness.db.query<{ channel: string; sent: string }>(
      `select channel, count(*) filter (where status = 'sent')::text as sent
         from notification_deliveries where instance_id = $1 group by channel`,
      [instanceId],
    );
    const sentByChannel = new Map(sentCounts.map((row) => [row.channel, Number(row.sent)]));
    const finalRows = await harness.db.query<{ channel: string; quantity: number }>(
      `select channel, quantity from service_usage
        where instance_ref like $1 order by channel`,
      [`instance:${instanceId}%`],
    );
    for (const row of finalRows) {
      expect(Number(row.quantity)).toBe(sentByChannel.get(row.channel) ?? 0);
    }
    await harness.db.query(`delete from service_usage`);
  });

  it('applies live kind and channel suppressions to triggers, and archive sweeps include slot-less instances', async () => {
    const suppressEvent = await seedEvent(harness.db, {
      name: 'Suppression trigger probe',
      timezone: 'UTC',
      startDate: today,
      endDate: tomorrow,
      sessions: [{ date: today }, { date: tomorrow }],
    });
    await seedPlanInForce(harness.db, app, suppressEvent.eventId, {
      content: triggerContent,
      schedule: TRIGGER_SCHEDULE,
    });
    const kindSuppression = await request(app)
      .post(`/v1/events/${suppressEvent.eventId}/notification-suppressions`)
      .set(writeHeaders)
      .send({ axis: 'kind', kind: 'media_posted', note: 'No media blasts' });
    expect(kindSuppression.status).toBe(201);
    const created = await request(app)
      .post(
        `/v1/events/${suppressEvent.eventId}/occurrences/${suppressEvent.occurrenceIds[today]}/media`,
      )
      .set(writeHeaders)
      .send({ kind: 'link', title: 'Suppressed post', linkUrl: 'https://example.org/sup' });
    const posted = await request(app)
      .post(
        `/v1/events/${suppressEvent.eventId}/occurrences/${suppressEvent.occurrenceIds[today]}/media/${created.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    const instanceId = posted.body.notice.instanceId as string;
    await fanOutInstance(harness.db, instanceId, {}, new Date(`${today}T12:00:00.000Z`));
    const [instance] = await harness.db.query<{ status: string; cancellation_code: string }>(
      `select status, cancellation_code from notification_slot_instances where id = $1`,
      [instanceId],
    );
    expect(instance).toMatchObject({ status: 'cancelled', cancellation_code: 'kind_suppressed' });
    const suppressedMessages = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from notification_messages where instance_id = $1`,
      [instanceId],
    );
    expect(Number(suppressedMessages[0]!.count)).toBe(0);

    await request(app)
      .delete(
        `/v1/events/${suppressEvent.eventId}/notification-suppressions/${kindSuppression.body.id}`,
      )
      .set(writeHeaders)
      .expect(200);
    const channelSuppression = await request(app)
      .post(`/v1/events/${suppressEvent.eventId}/notification-suppressions`)
      .set(writeHeaders)
      .send({ axis: 'channel', channel: 'sms', note: 'Pause SMS' });
    expect(channelSuppression.status).toBe(201);
    const created2 = await request(app)
      .post(
        `/v1/events/${suppressEvent.eventId}/occurrences/${suppressEvent.occurrenceIds[today]}/media`,
      )
      .set(writeHeaders)
      .send({ kind: 'link', title: 'Channel suppressed', linkUrl: 'https://example.org/chan' });
    const posted2 = await request(app)
      .post(
        `/v1/events/${suppressEvent.eventId}/occurrences/${suppressEvent.occurrenceIds[today]}/media/${created2.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    const instance2 = posted2.body.notice.instanceId as string;
    await fanOutInstance(harness.db, instance2, {}, new Date(`${today}T12:00:00.000Z`));
    await deliverAll(instance2, new Date(`${today}T12:00:00.000Z`));
    const smsRows = await harness.db.query<{ status: string; skip_reason: string }>(
      `select status, skip_reason from notification_deliveries
        where instance_id = $1 and channel = 'sms'`,
      [instance2],
    );
    expect(smsRows.length).toBeGreaterThan(0);
    expect(
      smsRows.every((row) => row.status === 'skipped' && row.skip_reason === 'event_suppressed'),
    ).toBe(true);
    const inboxRows = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from notification_messages where instance_id = $1`,
      [instance2],
    );
    expect(Number(inboxRows[0]!.count)).toBeGreaterThan(0);

    const archiveEvent = await seedEvent(harness.db, {
      name: 'Archive trigger probe',
      timezone: 'UTC',
      startDate: tomorrow,
      endDate: tomorrow,
      sessions: [{ date: tomorrow }],
    });
    await seedPlanInForce(harness.db, app, archiveEvent.eventId, {
      content: triggerContent,
      schedule: TRIGGER_SCHEDULE,
    });
    const archiveMedia = await request(app)
      .post(
        `/v1/events/${archiveEvent.eventId}/occurrences/${archiveEvent.occurrenceIds[tomorrow]}/media`,
      )
      .set(writeHeaders)
      .send({ kind: 'link', title: 'Archived post', linkUrl: 'https://example.org/arch' });
    const archivePost = await request(app)
      .post(
        `/v1/events/${archiveEvent.eventId}/occurrences/${archiveEvent.occurrenceIds[tomorrow]}/media/${archiveMedia.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    await request(app)
      .post(`/v1/events/${archiveEvent.eventId}/archive`)
      .set(writeHeaders)
      .expect(200);
    const [archivedInstance] = await harness.db.query<{
      status: string;
      cancellation_code: string;
      cancellation_reason: string;
    }>(
      `select status, cancellation_code, cancellation_reason
         from notification_slot_instances where id = $1`,
      [archivePost.body.notice.instanceId],
    );
    expect(archivedInstance).toMatchObject({
      status: 'cancelled',
      cancellation_code: 'plan_cancelled',
      cancellation_reason: 'event_archived',
    });
  });

  it('replays trigger deliveries only while the source is eligible, and lists/digests/retries trigger kinds', async () => {
    const replayEvent = await seedEvent(harness.db, {
      name: 'Replay trigger probe',
      timezone: 'UTC',
      startDate: today,
      endDate: tomorrow,
      sessions: [{ date: today }, { date: tomorrow }],
    });
    await seedPlanInForce(harness.db, app, replayEvent.eventId, {
      content: triggerContent,
      schedule: TRIGGER_SCHEDULE,
    });
    const occ = replayEvent.occurrenceIds[today]!;
    const created = await request(app)
      .post(`/v1/events/${replayEvent.eventId}/occurrences/${occ}/media`)
      .set(writeHeaders)
      .send({ kind: 'link', title: 'Replay post', linkUrl: 'https://example.org/replay' });
    const posted = await request(app)
      .post(
        `/v1/events/${replayEvent.eventId}/occurrences/${occ}/media/${created.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    const instanceId = posted.body.notice.instanceId as string;
    await fanOutInstance(harness.db, instanceId, {}, new Date(`${today}T12:00:00.000Z`));
    await deliverAll(instanceId, new Date(`${today}T12:00:00.000Z`));
    const sent = await harness.db.query<{ id: string; channel: string }>(
      `select id, channel from notification_deliveries
        where instance_id = $1 and member_id = $2 and status = 'sent'
        order by channel`,
      [instanceId, memberAId],
    );
    const sms = sent.find((row) => row.channel === 'sms');
    const email = sent.find((row) => row.channel === 'email');
    expect(sms).toBeDefined();
    expect(email).toBeDefined();

    const replayed = await request(app)
      .post(`/v1/notification-deliveries/${sms!.id}/replay`)
      .set(writeHeaders)
      .send({});
    expect(replayed.status).toBe(201);
    expect(replayed.body.replayOf).toBe(sms!.id);

    const grid = await request(app)
      .get(`/v1/events/${replayEvent.eventId}/notification-plan/deliveries?kind=media_posted`)
      .set(readHeaders);
    expect(grid.status).toBe(200);
    expect(grid.body.items.length).toBeGreaterThan(0);
    expect(grid.body.items.every((row: { kind: string }) => row.kind === 'media_posted')).toBe(
      true,
    );
    const emptyGrid = await request(app)
      .get(`/v1/events/${replayEvent.eventId}/notification-plan/deliveries?kind=occurrence_opened`)
      .set(readHeaders);
    expect(emptyGrid.body.items).toEqual([]);

    await request(app)
      .post(
        `/v1/events/${replayEvent.eventId}/occurrences/${occ}/media/${created.body.item.id}/withdraw`,
      )
      .set(writeHeaders)
      .send({ reason: 'Broken link' })
      .expect(200);
    const refused = await request(app)
      .post(`/v1/notification-deliveries/${email!.id}/replay`)
      .set(writeHeaders)
      .send({});
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('replay_not_valid');
    expect(refused.body.detail).toContain('trigger_source_withdrawn');

    // Digest and retry accept trigger kinds through the shared delivery paths.
    await harness.db.query(
      `update notification_deliveries set status = 'failed', last_error_code = 'provider_rejected'
        where id = $1`,
      [sms!.id],
    );
    const digest = await failuresForDigest(harness.db, null);
    expect(digest.some((line) => line.kind === 'media_posted')).toBe(true);
    await harness.db.query(
      `update notification_deliveries set status = 'failed', last_error_code = 'transport_unavailable'
        where id = $1`,
      [email!.id],
    );
    const retried = await request(app)
      .post(`/v1/notification-deliveries/${email!.id}/retry`)
      .set(writeHeaders)
      .send({});
    expect(retried.status).toBe(200);
    expect(retried.body.status).toBe('pending');

    // Replay of an opened trigger is refused once the opening is voided.
    const openResponse = await request(app)
      .post(`/v1/events/${replayEvent.eventId}/occurrences/${occ}/open`)
      .set(writeHeaders)
      .send({});
    const openInstance = openResponse.body.notice.instanceId as string;
    await fanOutInstance(harness.db, openInstance, {}, new Date(`${today}T12:00:00.000Z`));
    await deliverAll(openInstance, new Date(`${today}T12:00:00.000Z`));
    const [openSms] = await harness.db.query<{ id: string }>(
      `select id from notification_deliveries
        where instance_id = $1 and member_id = $2 and channel = 'sms' and status = 'sent'
        limit 1`,
      [openInstance, memberAId],
    );
    await request(app)
      .post(`/v1/events/${replayEvent.eventId}/occurrences/${occ}/open/void`)
      .set(writeHeaders)
      .send({ reason: 'Voided before replay' })
      .expect(200);
    const voidRefused = await request(app)
      .post(`/v1/notification-deliveries/${openSms!.id}/replay`)
      .set(writeHeaders)
      .send({});
    expect(voidRefused.status).toBe(409);
    expect(voidRefused.body.detail).toContain('trigger_source_voided');
  });
});
