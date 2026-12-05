import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import { fanOutInstance } from '../../src/repos/notification-deliveries.js';

/**
 * FR-96 / FR-4a: cancelling an occurrence writes the occurrence and sweeps the
 * date's instances in one transaction. A repeat with the same trimmed note is a
 * `200`; a different note is a `409` and never rewrites the frozen reason. The
 * recurrence-exception route refuses `kind: 'cancelled'` while a plan exists.
 */
let harness: TestApp;
let app: TestApp['app'];
let eventId: string;
let fannedOutInstance: string;

const NOTE = 'Public holiday - the hall is closed';

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;

  const seeded = await seedEvent(harness.db, {
    name: 'Sweep Convention',
    startDate: '2026-12-06',
    endDate: '2026-12-07',
    startTime: '09:00',
    endTime: '12:00',
    venueName: 'The Hall',
    series: true,
    sessions: [{ date: '2026-12-06' }, { date: '2026-12-07' }],
  });
  eventId = seeded.eventId;

  const member = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      memberNo: 'M-SWEEP-1',
      firstName: 'Ada',
      lastName: 'Sweep',
      joinedOn: '2020-01-01',
      dob: '1985-01-01',
      contacts: [{ kind: 'phone', value: testPhone() }],
    });
  expect(member.status).toBe(201);

  const saved = await request(app)
    .put(`/v1/events/${eventId}/notification-plan`)
    .set(writeHeaders)
    .send({
      slots: [
        { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
        { kind: 'last', anchor: 'occurrence_end', offsetMinutes: -60 },
      ],
      templates: [
        { channel: 'sms', bodyText: '{{eventName}} on {{eventDate}}' },
        { channel: 'ussd', bodyText: '{{eventName}} is on {{eventDate}}.' },
      ],
    });
  expect(saved.status).toBe(200);

  const published = await request(app)
    .post(`/v1/events/${eventId}/notification-plan/publish`)
    .set(writeHeaders)
    .send({});
  expect(published.status, JSON.stringify(published.body)).toBe(200);

  const instances = published.body.instances as Array<{
    id: string;
    kind: string;
    occurrenceDate: string;
  }>;
  fannedOutInstance = instances.find(
    (instance) => instance.kind === 'starts' && instance.occurrenceDate === '2026-12-06',
  )!.id;
  // A fan-out that finished before the cancellation leaves pending deliveries.
  await fanOutInstance(harness.db, fannedOutInstance);
});

afterAll(async () => {
  await harness.close();
});

describe('cancelling an occurrence sweeps its date (FR-96)', () => {
  it('cancels every scheduled instance for the date and leaves the next date alone', async () => {
    const cancelled = await request(app)
      .post(`/v1/events/${eventId}/occurrences/2026-12-06/cancel`)
      .set(writeHeaders)
      .send({ note: NOTE });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body).toMatchObject({ date: '2026-12-06', status: 'cancelled', note: NOTE });

    const read = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/instances`)
      .set(readHeaders);
    expect(read.status).toBe(200);

    const instances = read.body.instances as Array<{
      id: string;
      kind: string;
      occurrenceDate: string;
      status: string;
      cancellationCode: string | null;
      cancellationReason: string | null;
      cancelledBy: string | null;
      noticeId: string | null;
    }>;

    const lastOfTheSixth = instances.find(
      (instance) => instance.kind === 'last' && instance.occurrenceDate === '2026-12-06',
    )!;
    expect(lastOfTheSixth).toMatchObject({
      status: 'cancelled',
      cancellationCode: 'occurrence_cancelled',
      cancellationReason: NOTE,
      cancelledBy: expect.any(String),
      noticeId: null,
    });

    for (const instance of instances.filter((row) => row.occurrenceDate === '2026-12-07')) {
      expect(instance.status).toBe('scheduled');
      expect(instance.cancellationCode).toBeNull();
    }
  });

  it('skips the pending deliveries of a date cancelled mid-flight', async () => {
    const rows = await harness.db.query<{ status: string; skip_reason: string | null }>(
      `select status, skip_reason from notification_deliveries where instance_id = $1`,
      [fannedOutInstance],
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.status === 'skipped')).toBe(true);
    expect(rows.every((row) => row.skip_reason === 'occurrence_cancelled')).toBe(true);
  });

  it('returns 200 for the same trimmed note and 409 for a different one', async () => {
    const same = await request(app)
      .post(`/v1/events/${eventId}/occurrences/2026-12-06/cancel`)
      .set(writeHeaders)
      .send({ note: `  ${NOTE}  ` });
    expect(same.status).toBe(200);
    expect(same.body.note).toBe(NOTE);

    const different = await request(app)
      .post(`/v1/events/${eventId}/occurrences/2026-12-06/cancel`)
      .set(writeHeaders)
      .send({ note: 'A different reason' });
    expect(different.status).toBe(409);
    expect(different.body.code).toBe('cancellation_conflict');

    const [row] = await harness.db.query<{ note: string }>(
      `select note from event_occurrences where event_id = $1 and date = '2026-12-06'`,
      [eventId],
    );
    expect(row?.note).toBe(NOTE);
  });

  it('refuses a cancelled recurrence exception while a plan exists', async () => {
    const response = await request(app)
      .post(`/v1/events/${eventId}/recurrence/exceptions`)
      .set(writeHeaders)
      .send({ date: '2026-12-08', kind: 'cancelled', note: 'One cancel door' });
    expect(response.status, JSON.stringify(response.body)).toBe(409);
    expect(response.body.code).toBe('use_occurrence_cancel');
  });
});
