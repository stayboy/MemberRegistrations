import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isGsm7 } from '../../src/domain/gsm7.js';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { seedPlanInForce } from '../helpers/notification-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import {
  FakeNotificationSender,
  type NotificationSenders,
} from '../../src/messaging/notification-sender.js';
import { deliverNotification, fanOutInstance } from '../../src/repos/notification-deliveries.js';

/**
 * The change-notice composer (FR-19, FR-83, FR-94).
 *
 * The draft write stores nothing: it validates, renders with the sample
 * recipient and returns the document and the `composeEtag`. The send carries the
 * document back, re-validates it, re-checks the WhatsApp allowlist and is
 * idempotent on the draft id through the unique index.
 */
let harness: TestApp;
let app: TestApp['app'];
let eventId: string;
let reasonId: string;
const senders: NotificationSenders = {
  email: new FakeNotificationSender('email'),
  sms: new FakeNotificationSender('sms'),
  whatsapp: new FakeNotificationSender('whatsapp'),
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** A UTC calendar date `offsetDays` from `anchor` (AGENTS §4: backend dates are UTC). */
function calendarDate(anchor: string, offsetDays: number): string {
  const base = Date.parse(`${anchor}T00:00:00.000Z`);
  return new Date(base + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Dates drift relative to "now", so the fixture takes its calendar from today:
 * a slot or occurrence at or before the current instant is refused, which is
 * what made hardcoded dates a time bomb. The past event below is derived too,
 * because its whole point is a planned send that falls after its occurrence.
 */
const firstDate = calendarDate(new Date().toISOString().slice(0, 10), 14);
const secondDate = calendarDate(firstDate, 2);
const unknownDate = calendarDate(firstDate, 1);
const pastDate = calendarDate(new Date().toISOString().slice(0, 10), -2);

const REASON = {
  label: 'Cancellation - weather (roofing work)',
  about: 'date',
  content: {
    body: '{{eventName}} on {{eventDate}} is cancelled. {{reason}} Grace Chapel.',
    email: { subject: '{{eventName}} on {{eventDate}} is cancelled - {{reason}}' },
    whatsapp: {
      template: 'service_cancelled_v1',
      parameterMap: { eventName: 1, eventDate: 2, reason: 3 },
    },
  },
};

async function createMember(memberNo: string, firstName: string, lastName: string) {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName,
      lastName,
      joinedOn: '2020-01-01',
      contacts: [
        { kind: 'phone', value: testPhone() },
        { kind: 'email', value: `${memberNo.toLowerCase()}@example.org` },
        { kind: 'whatsapp', value: testPhone() },
      ],
    });
  expect(response.status).toBe(201);
}

async function planInForce(id: string) {
  await seedPlanInForce(harness.db, app, id, {
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
  });
}

function compose(body: Record<string, unknown>, id = eventId) {
  return request(app)
    .put(`/v1/events/${id}/notification-plan/change-notice-draft`)
    .set(writeHeaders)
    .send(body);
}

function send(body: Record<string, unknown>, id = eventId) {
  return request(app)
    .post(`/v1/events/${id}/notification-plan/change`)
    .set(writeHeaders)
    .send(body);
}

async function draft(body: Record<string, unknown>, id = eventId) {
  const response = await compose(body, id);
  if (response.status !== 200) {
    throw new Error(`draft refused ${response.status}: ${JSON.stringify(response.body)}`);
  }
  return response.body as {
    draftId: string;
    composeEtag: string;
    title: string;
    document: {
      sms: { text: string };
      inbox: { text: string };
      email: { subject: string; text: string };
      whatsapp?: { template: string; parameters: string[] };
    };
    sample: {
      recipient: string;
      sms: { body: string; segments: number };
      inbox: { body: string; screens: string[] };
      email: { subject: string; text: string };
      whatsapp: { template: string; parameters: string[] } | null;
    };
  };
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;
  const seeded = await seedEvent(harness.db, {
    name: 'The Convention',
    startDate: firstDate,
    endDate: secondDate,
    startTime: '09:00',
    endTime: '12:00',
    venueName: 'The Auditorium',
    sessions: [{ date: firstDate }, { date: secondDate }],
  });
  eventId = seeded.eventId;

  await createMember('M-CHA-1', 'Ada', 'Mensah');
  await createMember('M-CHA-2', 'Boateng', 'Owusu');

  await planInForce(eventId);

  // The change template must be on the approved allowlist for the send to pass.
  const defaults = await request(app)
    .put('/v1/notification-defaults')
    .set(writeHeaders)
    .send({ whatsappTemplates: { change: 'service_cancelled_v1' } });
  expect(defaults.status).toBe(200);

  const created = await request(app)
    .post('/v1/notification-change-reasons')
    .set(writeHeaders)
    .send(REASON);
  expect(created.status).toBe(201);
  reasonId = created.body.id as string;
});

afterAll(async () => {
  await harness.close();
});

describe('PUT .../notification-plan/change-notice-draft', () => {
  it('composes from a reason: one body, the sentence substituted last, atoms kept for fan-out', async () => {
    const body = await draft({
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
    });

    expect(body.draftId).toMatch(/^[0-9a-f-]{36}$/);
    expect(body.composeEtag).toMatch(/^[0-9a-f]{64}$/);
    expect(body.title).toBe(REASON.label);

    const expected =
      '{{eventName}} on {{eventDate}} is cancelled. Roofing work is still under way. Grace Chapel.';
    expect(body.document.sms.text).toBe(expected);
    expect(body.document.inbox.text).toBe(expected);
    expect(body.document.email.subject).toBe(
      '{{eventName}} on {{eventDate}} is cancelled - Roofing work is still under way.',
    );
    expect(body.document.email.text).toBe(expected);
    expect(body.document.whatsapp).toEqual({
      template: 'service_cancelled_v1',
      parameters: ['{{eventName}}', '{{eventDate}}', 'Roofing work is still under way.'],
    });

    expect(body.sample.recipient).toBe('Sample recipient');
    expect(body.sample.sms.body).toBe(
      `The Convention on ${firstDate} is cancelled. Roofing work is still under way. Grace Chapel.`,
    );
    expect(body.sample.email.subject).toBe(
      `The Convention on ${firstDate} is cancelled - Roofing work is still under way.`,
    );
    expect(body.sample.whatsapp?.parameters).toEqual([
      'The Convention',
      firstDate,
      'Roofing work is still under way.',
    ]);
  });

  it('shows the inbox preview in the basic GSM 03.38 table, as the inbox row will', async () => {
    const body = await draft({
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way… Café “open” late.',
    });

    const inbox = body.sample.inbox;
    // The preview body is the text the screens are cut from, and both are the
    // transliterated USSD body — a non-ASCII glyph never reaches the inbox.
    expect(inbox.body).toBe(
      `The Convention on ${firstDate} is cancelled. Roofing work is still under way... Cafe "open" late. Grace Chapel.`,
    );
    expect(inbox.screens.join(' ')).toContain(inbox.body);
    for (const character of inbox.body) {
      expect(isGsm7(character), `inbox body carries ${character}`).toBe(true);
    }
  });

  it('stores nothing and sends nothing', async () => {
    const [notices] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_change_notices',
    );
    expect(Number(notices!.count)).toBe(0);
    const [instances] = await harness.db.query<{ count: number }>(
      `select count(*)::int as count from notification_slot_instances where kind = 'change'`,
    );
    expect(Number(instances!.count)).toBe(0);
  });

  it('composes from scratch: one body plus a subject, with no reason', async () => {
    const body = await draft({
      occurrenceDate: firstDate,
      title: 'Sunday Service on 29 Nov is cancelled',
      content: { body: 'Sunday Service on 29 Nov is cancelled. {{firstName}}, sorry.' },
    });

    expect(body.title).toBe('Sunday Service on 29 Nov is cancelled');
    expect(body.document.sms.text).toBe(
      'Sunday Service on 29 Nov is cancelled. {{firstName}}, sorry.',
    );
    expect(body.document.email.subject).toBe('Sunday Service on 29 Nov is cancelled');
    expect(body.document.whatsapp).toBeUndefined();
    expect(body.sample.sms.body).toContain('Ada');
  });

  it('refuses an empty sentence, a brace and an unknown date', async () => {
    const empty = await compose({ occurrenceDate: firstDate, reasonId, reason: '   ' });
    expect(empty.status).toBe(422);
    expect(empty.body.code).toBe('reason_empty');

    const braces = await compose({
      occurrenceDate: firstDate,
      reasonId,
      reason: 'See {{firstName}}',
    });
    expect(braces.status).toBe(422);
    expect(braces.body.code).toBe('reason_not_plain');

    const missing = await compose({ occurrenceDate: unknownDate, reasonId, reason: 'Rain.' });
    expect(missing.status).toBe(422);
    expect(missing.body.code).toBe('occurrence_not_found');
  });

  it('refuses a body above the SMS segment cap, naming the channel', async () => {
    const response = await compose({
      occurrenceDate: firstDate,
      title: 'A long one',
      content: { body: 'a'.repeat(700) },
    });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('reason_too_long');
    expect(JSON.stringify(response.body)).toContain('SMS');
  });

  it('follows a raised segment cap instead of a hardcoded three', async () => {
    const raised = await request(app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ smsMaxSegments: 5 });
    expect(raised.status).toBe(200);

    try {
      // Four UCS-2 segments (134 emoji = 268 code units at 67 each): refused
      // under the old hardcoded 3, allowed under 5. The emoji fold to one USSD
      // character each, so the inbox stays well inside its four screens.
      const four = await compose({
        occurrenceDate: firstDate,
        title: 'Four segments',
        content: { body: '🎉'.repeat(134) },
      });
      expect(four.status).toBe(200);

      // Six segments: still over the raised cap, and the refusal names it.
      const six = await compose({
        occurrenceDate: firstDate,
        title: 'Six segments',
        content: { body: '🎉'.repeat(201) },
      });
      expect(six.status).toBe(422);
      expect(six.body.code).toBe('reason_too_long');
      expect(JSON.stringify(six.body)).toContain('the cap is 5');
    } finally {
      await request(app)
        .put('/v1/notification-defaults')
        .set(writeHeaders)
        .send({ smsMaxSegments: 3 });
    }
  });

  it('refuses a WhatsApp binding with a gap in its slots', async () => {
    const response = await compose({
      occurrenceDate: firstDate,
      content: {
        body: 'Cancelled.',
        whatsapp: {
          template: 'service_cancelled_v1',
          parameterMap: { eventName: 1, reason: 3 },
        },
      },
    });
    expect(response.status).toBe(422);
  });

  it('refuses either flier name in a notice document (FR-14, FR-83)', async () => {
    for (const name of ['flierUrl', 'flierImage']) {
      const response = await compose({
        occurrenceDate: firstDate,
        content: { body: `Cancelled. See {{${name}}}` },
      });
      expect(response.status).toBe(422);
      expect(response.body.code).toBe('unknown_variable');
    }
  });
});

describe('POST .../notification-plan/change', () => {
  it('sends: one append-only notice row and one change instance', async () => {
    const body = await draft({
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
    });

    const response = await send({
      draftId: body.draftId,
      composeEtag: body.composeEtag,
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
      title: body.title,
      document: body.document,
      timing: 'now',
    });

    expect(response.status).toBe(201);
    expect(response.body.created).toBe(true);
    expect(response.body.instance.kind).toBe('change');
    expect(response.body.instance.occurrenceDate).toBe(firstDate);

    const [notice] = await harness.db.query<{
      occurrence_date: string;
      occurrence_id: string;
      draft_id: string;
      reason_id: string;
      reason_sent: string;
      body_text: string;
      email_subject: string;
      whatsapp_template: string;
      content: unknown;
    }>(
      `select occurrence_date::text as occurrence_date, occurrence_id, draft_id, reason_id,
              reason_sent, body_text, email_subject, whatsapp_template, content
         from notification_change_notices where id = $1`,
      [response.body.noticeId],
    );
    expect(notice!.occurrence_date).toBe(firstDate);
    expect(notice!.occurrence_id).toBeTruthy();
    expect(notice!.draft_id).toBe(body.draftId);
    expect(notice!.reason_id).toBe(reasonId);
    expect(notice!.reason_sent).toBe('Roofing work is still under way.');
    expect(notice!.body_text).toBe(body.document.inbox.text);
    expect(notice!.email_subject).toBe(body.document.email.subject);
    expect(notice!.whatsapp_template).toBe('service_cancelled_v1');
    expect(notice!.content).toEqual(body.document);
  });

  it('sends now when the timing is omitted (FR-19: now is the default)', async () => {
    const body = await draft({
      occurrenceDate: secondDate,
      reasonId,
      reason: 'Roofing work is still under way.',
    });
    const response = await send({
      draftId: body.draftId,
      composeEtag: body.composeEtag,
      occurrenceDate: secondDate,
      reasonId,
      reason: 'Roofing work is still under way.',
      title: body.title,
      document: body.document,
    });
    expect(response.status).toBe(201);
    expect(response.body.instance.kind).toBe('change');
    // `now` is immediate: the send instant is this instant, not a window.
    expect(new Date(response.body.instance.sendAt).getTime()).toBeLessThanOrEqual(
      Date.now() + 60_000,
    );
  });

  it('is idempotent on the draft id: a repeat returns the first notice and fans out nothing', async () => {
    const body = await draft({
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
    });
    const payload = {
      draftId: body.draftId,
      composeEtag: body.composeEtag,
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
      title: body.title,
      document: body.document,
      timing: 'now' as const,
    };

    const first = await send(payload);
    const second = await send(payload);
    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.body.created).toBe(false);
    expect(second.body.noticeId).toBe(first.body.noticeId);

    const [notices] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_change_notices where draft_id = $1',
      [body.draftId],
    );
    expect(Number(notices!.count)).toBe(1);
    const [instances] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_slot_instances where change_notice_id = $1',
      [first.body.noticeId],
    );
    expect(Number(instances!.count)).toBe(1);
  });

  it('refuses a moved fact with 409 compose_stale', async () => {
    const body = await draft({
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
    });

    const suppression = await request(app)
      .post(`/v1/events/${eventId}/notification-suppressions`)
      .set(writeHeaders)
      .send({ axis: 'channel', channel: 'sms', note: 'SMS budget this month' });
    expect(suppression.status).toBe(201);

    const stale = await send({
      draftId: body.draftId,
      composeEtag: body.composeEtag,
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
      title: body.title,
      document: body.document,
      timing: 'now',
    });
    expect(stale.status).toBe(409);
    expect(JSON.stringify(stale.body)).toContain('compose_stale');

    // Drafting again against the live suppression is a fresh approval.
    const recomposed = await draft({
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
    });
    expect(recomposed.composeEtag).not.toBe(body.composeEtag);

    // Revoke it so the later fan-out test sees every channel.
    const revoked = await request(app)
      .delete(`/v1/events/${eventId}/notification-suppressions/${suppression.body.id}`)
      .set(writeHeaders);
    expect(revoked.status).toBe(200);
  });

  it('re-checks the WhatsApp template at send time', async () => {
    const body = await draft({
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
    });

    const before = await request(app).get('/v1/notification-defaults').set(readHeaders);
    await request(app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ whatsappTemplates: {} });

    const retired = await send({
      draftId: body.draftId,
      composeEtag: body.composeEtag,
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
      title: body.title,
      document: body.document,
      timing: 'now',
    });
    expect(retired.status).toBe(409);
    expect(JSON.stringify(retired.body)).toContain('whatsapp_template_retired');

    await request(app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ whatsappTemplates: before.body.whatsappTemplates });
  });

  it('renders the document per member at fan-out, WhatsApp parameters in order', async () => {
    const body = await draft({
      occurrenceDate: firstDate,
      title: 'Sunday Service on 29 Nov is cancelled',
      content: {
        body: '{{firstName}}, Sunday Service on 29 Nov is cancelled.',
        whatsapp: {
          template: 'service_cancelled_v1',
          parameterMap: { firstName: 1, eventName: 2 },
        },
      },
    });
    const sent = await send({
      draftId: body.draftId,
      composeEtag: body.composeEtag,
      occurrenceDate: firstDate,
      title: body.title,
      document: body.document,
      timing: 'now',
    });
    expect(sent.status).toBe(201);

    await fanOutInstance(
      harness.db,
      sent.body.instance.id as string,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );

    const deliveries = await harness.db.query<{ id: string; channel: string; member_no: string }>(
      `select d.id, d.channel, m.member_no
         from notification_deliveries d join members m on m.id = d.member_id
        where d.instance_id = $1 order by d.channel, m.member_no`,
      [sent.body.instance.id],
    );
    expect(deliveries.length).toBeGreaterThan(0);

    for (const delivery of deliveries) {
      await deliverNotification(harness.db, senders, delivery.id);
    }

    const smsCalls = (senders.sms as FakeNotificationSender).calls;
    expect(smsCalls.some((call) => (call.payload as { text?: string }).text?.includes('Ada'))).toBe(
      true,
    );
    expect(
      smsCalls.some((call) => (call.payload as { text?: string }).text?.includes('Boateng')),
    ).toBe(true);

    const whatsappCalls = (senders.whatsapp as FakeNotificationSender).calls;
    expect(whatsappCalls.length).toBeGreaterThan(0);
    const parameters = whatsappCalls.map((call) => call.payload.template!.parameters);
    expect(parameters).toContainEqual(['Ada', 'The Convention']);
    expect(parameters).toContainEqual(['Boateng', 'The Convention']);
  });

  it('reaches a minimal member: cadence never filters a notice (FR-10)', async () => {
    const [boateng] = await harness.db.query<{ id: string }>(
      "select id from members where member_no = 'M-CHA-2'",
    );
    await harness.db.query(
      `insert into member_notification_settings (member_id, cadence, updated_by, updated_source)
       values ($1,'minimal','test','admin')`,
      [boateng!.id],
    );

    const body = await draft({
      occurrenceDate: secondDate,
      title: 'The Convention is cancelled',
      content: { body: '{{firstName}}, Sunday 8 Dec is cancelled.' },
    });
    const sent = await send({
      draftId: body.draftId,
      composeEtag: body.composeEtag,
      occurrenceDate: secondDate,
      title: body.title,
      document: body.document,
      timing: 'now',
    });
    expect(sent.status).toBe(201);

    await fanOutInstance(
      harness.db,
      sent.body.instance.id as string,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    const deliveries = await harness.db.query<{ id: string; member_no: string }>(
      `select d.id, m.member_no
         from notification_deliveries d join members m on m.id = d.member_id
        where d.instance_id = $1 and d.channel = 'sms'`,
      [sent.body.instance.id],
    );
    const target = deliveries.find((row) => row.member_no === 'M-CHA-2');
    expect(target).toBeDefined();

    await deliverNotification(harness.db, senders, target!.id);
    const [row] = await harness.db.query<{ status: string; skip_reason: string | null }>(
      'select status, skip_reason from notification_deliveries where id = $1',
      [target!.id],
    );
    expect(row!.status).toBe('sent');
    expect(row!.skip_reason).toBeNull();
  });

  it('queues with the plan and refuses once that instant falls after the occurrence', async () => {
    const body = await draft({
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
    });
    const queued = await send({
      draftId: body.draftId,
      composeEtag: body.composeEtag,
      occurrenceDate: firstDate,
      reasonId,
      reason: 'Roofing work is still under way.',
      title: body.title,
      document: body.document,
      timing: 'with_plan',
    });
    expect(queued.status).toBe(201);
    expect(queued.body.instance.status).toBe('scheduled');
    expect(new Date(queued.body.instance.sendAt).getTime()).toBeGreaterThan(Date.now() - 60_000);

    const seeded = await seedEvent(harness.db, {
      name: 'Past Service',
      startDate: pastDate,
      endDate: pastDate,
      startTime: '09:00',
      endTime: '11:00',
      sessions: [{ date: pastDate }],
    });
    await planInForce(seeded.eventId);

    const late = await draft(
      { occurrenceDate: pastDate, reasonId, reason: 'Roofing work is still under way.' },
      seeded.eventId,
    );
    const refused = await send(
      {
        draftId: late.draftId,
        composeEtag: late.composeEtag,
        occurrenceDate: pastDate,
        reasonId,
        reason: 'Roofing work is still under way.',
        title: late.title,
        document: late.document,
        timing: 'with_plan',
      },
      seeded.eventId,
    );
    expect(refused.status).toBe(422);
    expect(JSON.stringify(refused.body)).toContain('plan_send_after_occurrence');
  });
});

describe('the reason catalogue', () => {
  it('lists the reason with the channels it drafts', async () => {
    const response = await request(app).get('/v1/notification-change-reasons').set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    const reason = (response.body.reasons as Array<{ id: string; about: string }>).find(
      (entry) => entry.id === reasonId,
    );
    expect(reason).toBeDefined();
    expect(reason?.about).toBe('date');
  });

  it('counts the notices that used a reason and those written from scratch', async () => {
    const before = await request(app).get('/v1/notification-change-reasons').set(readHeaders);
    expect(before.status).toBe(200);
    expect(typeof before.body.fromScratchCount).toBe('number');
    const usedBefore = (before.body.reasons as Array<{ id: string; usedInCount: number }>).find(
      (entry) => entry.id === reasonId,
    )?.usedInCount;
    expect(typeof usedBefore).toBe('number');

    const fromReason = await draft({
      occurrenceDate: secondDate,
      reasonId,
      reason: 'Roofing work is still under way.',
    });
    const sentReason = await send({
      draftId: fromReason.draftId,
      composeEtag: fromReason.composeEtag,
      occurrenceDate: secondDate,
      reasonId,
      reason: 'Roofing work is still under way.',
      title: fromReason.title,
      document: fromReason.document,
      timing: 'now',
    });
    expect(sentReason.status).toBe(201);

    const fromScratch = await draft({
      occurrenceDate: secondDate,
      title: 'The hall is closed',
      content: { body: '{{firstName}}, the hall is closed.' },
    });
    const sentScratch = await send({
      draftId: fromScratch.draftId,
      composeEtag: fromScratch.composeEtag,
      occurrenceDate: secondDate,
      title: fromScratch.title,
      document: fromScratch.document,
      timing: 'now',
    });
    expect(sentScratch.status).toBe(201);

    const after = await request(app).get('/v1/notification-change-reasons').set(readHeaders);
    expect(after.status).toBe(200);
    expect(after.body.fromScratchCount).toBe((before.body.fromScratchCount as number) + 1);
    expect(
      (after.body.reasons as Array<{ id: string; usedInCount: number }>).find(
        (entry) => entry.id === reasonId,
      )?.usedInCount,
    ).toBe((usedBefore as number) + 1);
  });

  it('creates with plan and lists about', async () => {
    const created = await request(app)
      .post('/v1/notification-change-reasons')
      .set(writeHeaders)
      .send({
        label: 'The whole plan changes',
        about: 'plan',
        content: { body: 'The whole plan moves. {{reason}}' },
      });
    expect(created.status).toBe(201);
    expect(created.body.about).toBe('plan');

    const response = await request(app).get('/v1/notification-change-reasons').set(readHeaders);
    const listed = (response.body.reasons as Array<{ id: string; about: string }>).find(
      (entry) => entry.id === created.body.id,
    );
    expect(listed?.about).toBe('plan');
  });

  it('changes about on an edit and keeps it through retirement', async () => {
    const created = await request(app)
      .post('/v1/notification-change-reasons')
      .set(writeHeaders)
      .send({
        label: 'Start time moves',
        about: 'date',
        content: { body: '{{reason}}' },
      });
    expect(created.status).toBe(201);
    const id = created.body.id as string;

    const edited = await request(app)
      .put(`/v1/notification-change-reasons/${id}`)
      .set(writeHeaders)
      .send({
        label: 'Start time moves',
        about: 'starts',
        content: { body: '{{reason}} The start time has moved.' },
      });
    expect(edited.status).toBe(200);
    expect(edited.body.about).toBe('starts');

    const retired = await request(app)
      .post(`/v1/notification-change-reasons/${id}/retire`)
      .set(writeHeaders)
      .send({});
    expect(retired.status).toBe(200);
    expect(retired.body.about).toBe('starts');
  });

  it('refuses an omitted about as validation_error naming about', async () => {
    const omitted = await request(app)
      .post('/v1/notification-change-reasons')
      .set(writeHeaders)
      .send({ label: 'No subject', content: { body: '{{reason}}' } });
    expect(omitted.status).toBe(422);
    expect(omitted.body.code).toBe('validation_error');
    expect(omitted.body.detail).toContain('about');

    const wrongType = await request(app)
      .post('/v1/notification-change-reasons')
      .set(writeHeaders)
      .send({ label: 'Wrong type', about: 42, content: { body: '{{reason}}' } });
    expect(wrongType.status).toBe(422);
    expect(wrongType.body.code).toBe('validation_error');
    expect(wrongType.body.detail).toContain('about');
  });

  it('refuses an out-of-set about as about_invalid on create and edit', async () => {
    const created = await request(app)
      .post('/v1/notification-change-reasons')
      .set(writeHeaders)
      .send({ label: 'Bad subject', about: 'moved', content: { body: '{{reason}}' } });
    expect(created.status).toBe(422);
    expect(created.body.code).toBe('about_invalid');
    expect(created.body.detail).toContain('about');

    const live = await request(app)
      .post('/v1/notification-change-reasons')
      .set(writeHeaders)
      .send({ label: 'Starts', about: 'starts', content: { body: '{{reason}}' } });
    expect(live.status).toBe(201);

    const edited = await request(app)
      .put(`/v1/notification-change-reasons/${live.body.id}`)
      .set(writeHeaders)
      .send({ label: 'Starts', about: 'moved', content: { body: '{{reason}}' } });
    expect(edited.status).toBe(422);
    expect(edited.body.code).toBe('about_invalid');
  });

  it('composes from a plan reason on a date whose only stopped kind is reminder', async () => {
    const created = await request(app)
      .post('/v1/notification-change-reasons')
      .set(writeHeaders)
      .send({
        label: 'The plan takes a new shape',
        about: 'plan',
        content: { body: '{{reason}}' },
      });
    expect(created.status).toBe(201);

    const suppression = await request(app)
      .post(`/v1/events/${eventId}/notification-suppressions`)
      .set(writeHeaders)
      .send({ axis: 'kind', kind: 'reminder', note: 'No reminder this cycle' });
    expect(suppression.status).toBe(201);

    const drafted = await compose({
      occurrenceDate: firstDate,
      reasonId: created.body.id as string,
      reason: 'The plan takes a new shape.',
    });
    expect(drafted.status).toBe(200);
    expect(drafted.body.document).toBeTruthy();

    const revoked = await request(app)
      .delete(`/v1/events/${eventId}/notification-suppressions/${suppression.body.id}`)
      .set(writeHeaders);
    expect(revoked.status).toBe(200);
  });

  it('refuses a body or an email subject without {{reason}}', async () => {
    const noBody = await request(app)
      .post('/v1/notification-change-reasons')
      .set(writeHeaders)
      .send({ label: 'No placeholder', about: 'date', content: { body: 'Cancelled.' } });
    expect(noBody.status).toBe(422);
    expect(noBody.body.code).toBe('reason_placeholder_required');

    const noSubject = await request(app)
      .post('/v1/notification-change-reasons')
      .set(writeHeaders)
      .send({
        label: 'No subject placeholder',
        about: 'date',
        content: { body: '{{reason}}', email: { subject: 'Cancelled' } },
      });
    expect(noSubject.status).toBe(422);
    expect(noSubject.body.code).toBe('reason_placeholder_required');
  });

  it('edits and retires, and a retired reason is not offered', async () => {
    const created = await request(app)
      .post('/v1/notification-change-reasons')
      .set(writeHeaders)
      .send({
        label: 'Venue unavailable',
        about: 'date',
        content: { body: '{{eventName}} is cancelled. {{reason}}' },
      });
    expect(created.status).toBe(201);
    const id = created.body.id as string;

    const edited = await request(app)
      .put(`/v1/notification-change-reasons/${id}`)
      .set(writeHeaders)
      .send({
        label: 'Venue unavailable',
        about: 'date',
        content: { body: '{{eventName}} is off. {{reason}}' },
      });
    expect(edited.status).toBe(200);
    expect(edited.body.content.body).toBe('{{eventName}} is off. {{reason}}');

    const retired = await request(app)
      .post(`/v1/notification-change-reasons/${id}/retire`)
      .set(writeHeaders)
      .send({});
    expect(retired.status).toBe(200);
    expect(retired.body.retiredAt).toBeTruthy();

    const composeWithRetired = await compose({
      occurrenceDate: firstDate,
      reasonId: id,
      reason: 'The hall flooded.',
    });
    expect(composeWithRetired.status).toBe(422);
  });
});
