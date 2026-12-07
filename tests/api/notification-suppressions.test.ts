import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import { fanOutInstance, deliverNotification } from '../../src/repos/notification-deliveries.js';
import {
  FakeNotificationSender,
  type NotificationSenders,
} from '../../src/messaging/notification-sender.js';

/**
 * Send suppressions (FR-90..FR-94): a kind or slot suppression cancels the
 * scheduled instances it covers and writes no delivery; a channel suppression
 * skips that channel's pending deliveries and leaves the inbox. A suppression
 * is live, applied to work already scheduled, and revoked rather than deleted.
 */
let harness: TestApp;
let app: TestApp['app'];

interface InstanceRow {
  id: string;
  kind: string;
  occurrenceDate: string | null;
  sendAt: string;
  status: string;
  cancellationCode: string | null;
  cancellationReason: string | null;
  cancelledBy: string | null;
}

interface SuppressionRow {
  id: string;
  eventId: string;
  axis: string;
  kind: string | null;
  positionInKind: number | null;
  channel: string | null;
  note: string | null;
  createdBy: string;
  createdAt: string;
  revokedBy: string | null;
  revokedAt: string | null;
}

const NOTE = 'Pastor asked us to hold this one';

const DAY_MS = 24 * 60 * 60 * 1000;

/** A UTC calendar date `offsetDays` from `anchor` (AGENTS §4: backend dates are UTC). */
function calendarDate(anchor: string, offsetDays: number): string {
  const base = Date.parse(`${anchor}T00:00:00.000Z`);
  return new Date(base + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Dates drift relative to "now", so the fixture takes its calendar from today:
 * the publish route refuses a slot before the current instant, which is what
 * made a hardcoded date a time bomb.
 */
const anchorDate = calendarDate(new Date().toISOString().slice(0, 10), 14);

const senders: NotificationSenders = {
  email: new FakeNotificationSender('email'),
  sms: new FakeNotificationSender('sms'),
  whatsapp: new FakeNotificationSender('whatsapp'),
};

interface Slot {
  kind: string;
  anchor: string;
  offsetMinutes: number;
}

function createMember(memberNo: string, contacts: Array<{ kind: 'phone'; value: string }>) {
  return request(app).post('/v1/members').set(writeHeaders).send({
    memberNo,
    firstName: 'Suppress',
    lastName: 'Member',
    joinedOn: '2020-01-01',
    dob: '1985-01-01',
    contacts,
  });
}

async function planFor(name: string, slots: Slot[]) {
  const seeded = await seedEvent(harness.db, {
    name,
    startDate: anchorDate,
    endDate: anchorDate,
    startTime: '09:00',
    endTime: '12:00',
    venueName: 'The Hall',
    sessions: [{ date: anchorDate }],
  });

  const saved = await request(app)
    .put(`/v1/events/${seeded.eventId}/notification-plan`)
    .set(writeHeaders)
    .send({
      slots,
      templates: [
        { channel: 'sms', bodyText: '{{eventName}} on {{eventDate}}' },
        { channel: 'ussd', bodyText: '{{eventName}} is on {{eventDate}}.' },
      ],
    });
  expect(saved.status, JSON.stringify(saved.body)).toBe(200);

  const published = await request(app)
    .post(`/v1/events/${seeded.eventId}/notification-plan/publish`)
    .set(writeHeaders)
    .send({});
  expect(published.status, JSON.stringify(published.body)).toBe(200);

  return {
    eventId: seeded.eventId,
    instances: published.body.instances as InstanceRow[],
  };
}

async function readInstances(eventId: string): Promise<InstanceRow[]> {
  const response = await request(app)
    .get(`/v1/events/${eventId}/notification-plan/instances`)
    .set(readHeaders);
  expect(response.status).toBe(200);
  return response.body.instances as InstanceRow[];
}

function suppress(eventId: string, body: Record<string, unknown>) {
  return request(app)
    .post(`/v1/events/${eventId}/notification-suppressions`)
    .set(writeHeaders)
    .send(body);
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;

  const member = await createMember('M-SUPPRESS-1', [{ kind: 'phone', value: testPhone() }]);
  expect(member.status, JSON.stringify(member.body)).toBe(201);
});

afterAll(async () => {
  await harness.close();
});

describe('send suppressions (FR-90..FR-94)', () => {
  it('cancels every scheduled instance of a suppressed kind and leaves the others alone', async () => {
    const { eventId, instances } = await planFor('Kind Suppression', [
      { kind: 'reminder', anchor: 'event_start', offsetMinutes: -120 },
      { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
      { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
      { kind: 'last', anchor: 'occurrence_end', offsetMinutes: -60 },
    ]);
    expect(instances.filter((instance) => instance.kind === 'reminder')).toHaveLength(2);

    const created = await suppress(eventId, { axis: 'kind', kind: 'reminder', note: NOTE });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body).toMatchObject({
      eventId,
      axis: 'kind',
      kind: 'reminder',
      positionInKind: null,
      channel: null,
      note: NOTE,
      createdBy: 'test-admin',
      revokedAt: null,
    });

    const rows = await readInstances(eventId);
    const reminders = rows.filter((instance) => instance.kind === 'reminder');
    expect(reminders).toHaveLength(2);
    for (const reminder of reminders) {
      expect(reminder).toMatchObject({
        status: 'cancelled',
        cancellationCode: 'kind_suppressed',
        cancellationReason: NOTE,
        cancelledBy: 'test-admin',
      });
    }

    for (const other of rows.filter((instance) => instance.kind !== 'reminder')) {
      expect(other.status).toBe('scheduled');
      expect(other.cancellationCode).toBeNull();
    }
  });

  it('cancels only the named slot position and leaves the first reminder scheduled', async () => {
    const { eventId, instances } = await planFor('Slot Suppression', [
      { kind: 'reminder', anchor: 'event_start', offsetMinutes: -120 },
      { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
      { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
    ]);
    const reminders = instances
      .filter((instance) => instance.kind === 'reminder')
      .sort((left, right) => left.sendAt.localeCompare(right.sendAt));
    expect(reminders).toHaveLength(2);

    const created = await suppress(eventId, {
      axis: 'slot',
      kind: 'reminder',
      positionInKind: 2,
      note: NOTE,
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body).toMatchObject({ axis: 'slot', kind: 'reminder', positionInKind: 2 });

    const rows = await readInstances(eventId);
    const after = rows
      .filter((instance) => instance.kind === 'reminder')
      .sort((left, right) => left.sendAt.localeCompare(right.sendAt));

    expect(after[0]).toMatchObject({ id: reminders[0]!.id, status: 'scheduled' });
    expect(after[0]!.cancellationCode).toBeNull();
    expect(after[1]).toMatchObject({
      id: reminders[1]!.id,
      status: 'cancelled',
      cancellationCode: 'slot_suppressed',
      cancellationReason: NOTE,
      cancelledBy: 'test-admin',
    });
    expect(rows.filter((instance) => instance.status === 'cancelled')).toHaveLength(1);

    const starts = rows.find((instance) => instance.kind === 'starts')!;
    expect(starts).toMatchObject({ status: 'scheduled' });
    expect(starts.cancellationCode).toBeNull();
  });

  it('skips a suppressed channel’s pending deliveries and keeps the inbox row', async () => {
    const { eventId, instances } = await planFor('Channel Suppression', [
      { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
    ]);
    const instance = instances[0]!;

    await fanOutInstance(harness.db, instance.id);

    const before = await harness.db.query<{ channel: string; status: string }>(
      'select channel, status from notification_deliveries where instance_id = $1',
      [instance.id],
    );
    expect(before).toHaveLength(3);
    expect(before.every((row) => row.status === 'pending')).toBe(true);

    const created = await suppress(eventId, { axis: 'channel', channel: 'sms', note: NOTE });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body).toMatchObject({ axis: 'channel', channel: 'sms', kind: null });

    const after = await harness.db.query<{
      channel: string;
      status: string;
      skip_reason: string | null;
    }>(
      `select channel, status, skip_reason
         from notification_deliveries where instance_id = $1 order by channel`,
      [instance.id],
    );
    for (const row of after) {
      if (row.channel === 'sms') {
        expect(row).toMatchObject({ status: 'skipped', skip_reason: 'event_suppressed' });
      } else {
        expect(row).toMatchObject({ status: 'pending', skip_reason: null });
      }
    }

    const [inbox] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_messages where instance_id = $1',
      [instance.id],
    );
    expect(Number(inbox!.count)).toBe(1);
  });

  it('skips a channel suppressed before fan-out when the send handler runs', async () => {
    const { eventId, instances } = await planFor('Suppressed Before Fan-out', [
      { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
    ]);
    const instance = instances[0]!;

    // The suppression arrives before the fan-out, so `applyLive` has no pending
    // row to move: only the send handler's own check can stop this delivery.
    const created = await suppress(eventId, { axis: 'channel', channel: 'sms', note: NOTE });
    expect(created.status, JSON.stringify(created.body)).toBe(201);

    await fanOutInstance(harness.db, instance.id);
    const [sms] = await harness.db.query<{ id: string }>(
      `select id from notification_deliveries where instance_id = $1 and channel = 'sms'`,
      [instance.id],
    );
    expect(sms).toBeDefined();

    await deliverNotification(harness.db, senders, sms!.id);

    const [row] = await harness.db.query<{ status: string; skip_reason: string | null }>(
      'select status, skip_reason from notification_deliveries where id = $1',
      [sms!.id],
    );
    expect(row, JSON.stringify(row)).toMatchObject({
      status: 'skipped',
      skip_reason: 'event_suppressed',
    });
  });

  it('answers 422 suppression_invalid for an unclosed axis value', async () => {
    const { eventId } = await planFor('Invalid Suppression', [
      { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
    ]);

    const cases: Array<Record<string, unknown>> = [
      { axis: 'channel', channel: 'ussd', note: NOTE },
      { axis: 'slot', kind: 'reminder', positionInKind: 0, note: NOTE },
      { axis: 'slot', kind: 'reminder', positionInKind: 21, note: NOTE },
      { axis: 'kind', kind: 'nudge', note: NOTE },
    ];

    for (const body of cases) {
      const response = await suppress(eventId, body);
      expect(response.status, JSON.stringify(body)).toBe(422);
      expect(response.body.code, JSON.stringify(body)).toBe('suppression_invalid');
    }

    const list = await request(app)
      .get(`/v1/events/${eventId}/notification-suppressions`)
      .set(readHeaders);
    expect(list.status).toBe(200);
    expect(list.body.suppressions).toHaveLength(0);
  });

  it('revokes once, refuses a second revoke with 409 and an unknown id with 404', async () => {
    const { eventId } = await planFor('Revoke Suppression', [
      { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
    ]);

    const created = await suppress(eventId, { axis: 'kind', kind: 'last', note: NOTE });
    expect(created.status).toBe(201);
    const id = created.body.id as string;

    const revoked = await request(app)
      .delete(`/v1/events/${eventId}/notification-suppressions/${id}`)
      .set(writeHeaders);
    expect(revoked.status).toBe(200);
    expect(revoked.body).toMatchObject({ id, revokedAt: expect.any(String) });

    const again = await request(app)
      .delete(`/v1/events/${eventId}/notification-suppressions/${id}`)
      .set(writeHeaders);
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('suppression_revoked');

    const unknown = await request(app)
      .delete(`/v1/events/${eventId}/notification-suppressions/${randomUUID()}`)
      .set(writeHeaders);
    expect(unknown.status).toBe(404);

    const list = await request(app)
      .get(`/v1/events/${eventId}/notification-suppressions`)
      .set(readHeaders);
    expect(list.status).toBe(200);
    expect(list.body.suppressions).toEqual([]);
  });

  it('returns the same row when the same live suppression is added twice', async () => {
    const { eventId } = await planFor('Duplicate Suppression', [
      { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
    ]);

    const first = await suppress(eventId, { axis: 'kind', kind: 'announce', note: NOTE });
    expect(first.status).toBe(201);
    const second = await suppress(eventId, {
      axis: 'kind',
      kind: 'announce',
      note: 'Another note',
    });
    expect(second.status).toBe(201);
    expect(second.body.id).toBe(first.body.id);

    const list = await request(app)
      .get(`/v1/events/${eventId}/notification-suppressions`)
      .set(readHeaders);
    expect(list.status).toBe(200);
    expect(list.body.suppressions as SuppressionRow[]).toHaveLength(1);
  });
});
