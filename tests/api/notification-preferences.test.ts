import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';

/**
 * The live preference surface and the lifts (FR-44, FR-50, FR-54; AC-54): the
 * one named list of who declined, each row's kind/scope/channel/end date/source,
 * the lift's recorded authorisation pair, the second lift refused, the row
 * revoked rather than deleted, and `no-store` on every personal read.
 */
let harness: TestApp;
let app: TestApp['app'];
let eventId: string;
let memberNo: string;
let secondNo: string;

async function createMember(memberNo: string, firstName: string) {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName,
      lastName: 'Pref',
      joinedOn: '2020-01-01',
      contacts: [{ kind: 'phone', value: testPhone() }],
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;

  const seeded = await seedEvent(harness.db, {
    name: 'The Convention',
    startDate: '2026-12-06',
    endDate: '2026-12-06',
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: '2026-12-06' }],
  });
  eventId = seeded.eventId;

  await createMember('M-PREF-ADA', 'Ada');
  await createMember('M-PREF-KOFI', 'Kofi');
  memberNo = 'M-PREF-ADA';
  secondNo = 'M-PREF-KOFI';
});

afterAll(async () => {
  await harness.close();
});

describe('GET /v1/notification-preferences', () => {
  it('lists the live mutes and blocks with how each was set, and no-store', async () => {
    const [ada] = await harness.db.query<{ id: string }>(
      `select id from members where member_no = 'M-PREF-ADA'`,
    );
    const [kofi] = await harness.db.query<{ id: string }>(
      `select id from members where member_no = 'M-PREF-KOFI'`,
    );
    await harness.db.query(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at, created_by, source)
       values ($1, 'event', $2, 'The Convention', 30, now() + interval '30 days', 'test', 'ussd'),
              ($1, 'period', 'home-cells', 'Home Cells', 90, now() + interval '90 days', 'test', 'admin')`,
      [ada!.id, eventId],
    );
    await harness.db.query(
      `insert into member_channel_blocks
         (member_id, channel, duration_days, expires_at, created_by, source)
       values ($1, 'sms', 30, now() + interval '30 days', 'test', 'ussd')`,
      [kofi!.id],
    );

    const response = await request(app)
      .get('/v1/notification-preferences?live=true')
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    const items = response.body.items as Array<Record<string, unknown>>;
    expect(items.length).toBeGreaterThanOrEqual(3);
    const mute = items.find((item) => item.kind === 'event_mute');
    expect(mute).toMatchObject({
      memberNo: memberNo,
      displayName: 'Ada Pref',
      scope: 'The Convention',
      channel: null,
      source: 'ussd',
    });
    expect(mute!.scopeId).toBe(eventId);
    expect(typeof mute!.expiresAt).toBe('string');
    const period = items.find((item) => item.kind === 'period_mute');
    expect(period).toMatchObject({ scope: 'Home Cells', source: 'admin' });
    const block = items.find((item) => item.kind === 'channel_block');
    expect(block).toMatchObject({
      memberNo: secondNo,
      channel: 'sms',
      scopeId: null,
      scope: null,
    });
  });

  it('accepts the contracted boolean: live=false passes and stays a live read', async () => {
    // `live` is a boolean in the schema, so its other value is a valid one; the
    // contract owns what it means. The read is the live list either way.
    const response = await request(app)
      .get('/v1/notification-preferences?live=false')
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    const items = response.body.items as Array<{ scope: string | null }>;
    expect(items.some((item) => item.scope === 'The Convention')).toBe(true);
  });

  it('hides revoked and expired rows', async () => {
    const [ada] = await harness.db.query<{ id: string }>(
      `select id from members where member_no = 'M-PREF-ADA'`,
    );
    await harness.db.query(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
          created_by, source, revoked_at, revoked_by)
       values ($1, 'event', 'gone-event', 'Gone', 30, now() + interval '30 days',
               'test', 'ussd', now(), 'test')`,
      [ada!.id],
    );
    await harness.db.query(
      `insert into member_channel_blocks
         (member_id, channel, duration_days, expires_at, created_by, source)
       values ($1, 'email', 30, now() - interval '1 day', 'test', 'ussd')`,
      [ada!.id],
    );

    const response = await request(app).get('/v1/notification-preferences').set(readHeaders);
    expect(response.status).toBe(200);
    const items = response.body.items as Array<{
      kind: string;
      scope: string | null;
      memberNo: string;
    }>;
    // The revoked mute and the expired block are invisible; Kofi's live block
    // stays listed.
    expect(items.some((item) => item.scope === 'Gone')).toBe(false);
    expect(items.some((item) => item.memberNo === memberNo && item.kind === 'channel_block')).toBe(
      false,
    );
    expect(items.some((item) => item.memberNo === secondNo && item.kind === 'channel_block')).toBe(
      true,
    );
  });

  it('refuses a non-contracted live value', async () => {
    // The schema's `live` is a boolean: the spellings true and false pass, so
    // the refusal is for a value that is neither.
    const response = await request(app)
      .get('/v1/notification-preferences?live=maybe')
      .set(readHeaders);
    expect(response.status).toBe(422);
  });
});

describe('GET /v1/members/{memberNo}/notification-settings', () => {
  it('reads the cadence and the live rows with the same row shape', async () => {
    await harness.db.query(
      `insert into member_notification_settings (member_id, cadence, updated_by, updated_source)
       values ((select id from members where member_no = $1), 'essential', 'test', 'admin')`,
      [memberNo],
    );

    const response = await request(app)
      .get(`/v1/members/${memberNo}/notification-settings`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({
      memberNo: memberNo,
      displayName: 'Ada Pref',
      cadence: 'essential',
    });
    expect((response.body.mutes as unknown[]).length).toBeGreaterThanOrEqual(2);
    expect(response.body.blocks).toEqual([]);
  });

  it('answers a member with no settings row with the defaults', async () => {
    const response = await request(app)
      .get(`/v1/members/${secondNo}/notification-settings`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      memberNo: secondNo,
      cadence: 'all',
      updatedAt: null,
      mutes: [],
    });
    expect(response.body.blocks as Array<{ channel: string }>).toEqual([
      expect.objectContaining({ channel: 'sms' }),
    ]);
  });

  it('404s an unknown member', async () => {
    const response = await request(app)
      .get('/v1/members/M-NOBODY/notification-settings')
      .set(readHeaders);
    expect(response.status).toBe(404);
  });
});

describe('POST /v1/members/{memberNo}/notification-mutes/{id}/revoke', () => {
  it('lifts a live mute with the authorisation pair recorded, never deleted', async () => {
    const [muteBefore] = await harness.db.query<{ id: string }>(
      `select mu.id from notification_mutes mu
         join members m on m.id = mu.member_id
        where m.member_no = $1 and mu.scope_type = 'event' and mu.revoked_at is null
        order by mu.created_at limit 1`,
      [memberNo],
    );

    const response = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes/${muteBefore!.id}/revoke`)
      .set(writeHeaders)
      .send({ authorisedVia: 'in_person', reference: 'Asked after the 6 Dec service' });
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({
      id: muteBefore!.id,
      kind: 'event_mute',
      revokedBy: 'test-admin',
    });
    expect(typeof response.body.revokedAt).toBe('string');

    // Revoked, never deleted (AGENTS §5).
    const [row] = await harness.db.query<{ revoked_at: string | null; deleted: number }>(
      `select revoked_at::text, (select count(*) from notification_mutes mu2 where mu2.id = mu.id)::int as deleted
         from notification_mutes mu where mu.id = $1`,
      [muteBefore!.id],
    );
    expect(row!.revoked_at).not.toBeNull();
    expect(row!.deleted).toBe(1);

    // The audit names all three: the channel, the reference and the actor (AC-54).
    const [audit] = await harness.db.query<Record<string, string | null>>(
      `select field, from_value, to_value, source, actor, authorised_via, reference
         from notification_preference_events
        where member_id = (select id from members where member_no = $1)
          and field = 'mute_lift' order by at desc limit 1`,
      [memberNo],
    );
    expect(audit).toMatchObject({
      field: 'mute_lift',
      from_value: 'live',
      to_value: 'revoked',
      source: 'admin',
      actor: 'test-admin',
      authorised_via: 'in_person',
      reference: 'Asked after the 6 Dec service',
    });
  });

  it('refuses a second lift with preference_not_live', async () => {
    const [mute] = await harness.db.query<{ id: string }>(
      `select mu.id from notification_mutes mu
         join members m on m.id = mu.member_id
        where m.member_no = $1 and mu.revoked_at is not null
        order by mu.created_at desc limit 1`,
      [memberNo],
    );
    const response = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes/${mute!.id}/revoke`)
      .set(writeHeaders)
      .send({ authorisedVia: 'phone', reference: 'Tried again' });
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('preference_not_live');
  });

  it('refuses lifting an expired row with preference_not_live', async () => {
    const [ada] = await harness.db.query<{ id: string }>(
      `select id from members where member_no = $1`,
      [memberNo],
    );
    const [expired] = await harness.db.query<{ id: string }>(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at, created_by, source)
       values ($1, 'event', 'past-event', 'Past', 30, now() - interval '1 day', 'test', 'ussd')
       returning id`,
      [ada!.id],
    );
    const response = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes/${expired!.id}/revoke`)
      .set(writeHeaders)
      .send({ authorisedVia: 'in_person', reference: 'Asked' });
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('preference_not_live');
  });

  it('404s a mute that belongs to another member', async () => {
    const [adasMute] = await harness.db.query<{ id: string }>(
      `select mu.id from notification_mutes mu
         join members m on m.id = mu.member_id
        where m.member_no = $1 and mu.revoked_at is null limit 1`,
      [memberNo],
    );
    const response = await request(app)
      .post(`/v1/members/${secondNo}/notification-mutes/${adasMute!.id}/revoke`)
      .set(writeHeaders)
      .send({ authorisedVia: 'in_person', reference: 'Wrong member' });
    expect(response.status).toBe(404);
  });

  it('requires both authorisation fields', async () => {
    const [mute] = await harness.db.query<{ id: string }>(
      `select mu.id from notification_mutes mu
         join members m on m.id = mu.member_id
        where m.member_no = $1 and mu.revoked_at is null limit 1`,
      [memberNo],
    );
    const missingReference = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes/${mute!.id}/revoke`)
      .set(writeHeaders)
      .send({ authorisedVia: 'in_person' });
    expect(missingReference.status).toBe(422);

    const missingChannel = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes/${mute!.id}/revoke`)
      .set(writeHeaders)
      .send({ reference: 'Asked' });
    expect(missingChannel.status).toBe(422);
  });
});

describe('POST /v1/members/{memberNo}/channel-blocks/{id}/revoke', () => {
  it('lifts a live channel block the same way, by ussd_code', async () => {
    const [block] = await harness.db.query<{ id: string }>(
      `select b.id from member_channel_blocks b
         join members m on m.id = b.member_id
        where m.member_no = $1 and b.revoked_at is null limit 1`,
      [secondNo],
    );

    const response = await request(app)
      .post(`/v1/members/${secondNo}/channel-blocks/${block!.id}/revoke`)
      .set(writeHeaders)
      .send({ authorisedVia: 'ussd_code', reference: 'Code 4832' });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: block!.id,
      kind: 'channel_block',
      channel: 'sms',
      revokedBy: 'test-admin',
    });

    const [audit] = await harness.db.query<Record<string, string | null>>(
      `select authorised_via, reference, actor from notification_preference_events
        where field = 'block_lift' order by at desc limit 1`,
    );
    expect(audit).toMatchObject({
      authorised_via: 'ussd_code',
      reference: 'Code 4832',
      actor: 'test-admin',
    });

    // The row survives the lift: the next matching instance reaches them again.
    const [live] = await harness.db.query<{ n: number }>(
      `select (count(*) filter (where revoked_at is not null))::int as n
         from member_channel_blocks where id = $1`,
      [block!.id],
    );
    expect(live!.n).toBe(1);
  });

  it('refuses a second lift', async () => {
    const [block] = await harness.db.query<{ id: string }>(
      `select b.id from member_channel_blocks b
         join members m on m.id = b.member_id
        where m.member_no = $1 and b.revoked_at is not null limit 1`,
      [secondNo],
    );
    const response = await request(app)
      .post(`/v1/members/${secondNo}/channel-blocks/${block!.id}/revoke`)
      .set(writeHeaders)
      .send({ authorisedVia: 'phone', reference: 'Again' });
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('preference_not_live');
  });
});

it('the authorisation pair check refuses one without the other (0038)', async () => {
  // The migration's pair check is the last line of defence behind the Zod body.
  await expect(
    harness.db.query(
      `insert into notification_preference_events
         (member_id, field, from_value, to_value, source, actor, authorised_via)
       values (null, 'mute_lift', 'live', 'revoked', 'admin', 'test', 'in_person')`,
    ),
  ).rejects.toThrow();
  await expect(
    harness.db.query(
      `insert into notification_preference_events
         (member_id, field, from_value, to_value, source, actor, authorised_via, reference)
       values (null, 'block_lift', 'live', 'revoked', 'admin', 'test', null, null)`,
    ),
  ).resolves.toBeTruthy();
});

it('the closed authorised_via set is enforced by the check too', async () => {
  await expect(
    harness.db.query(
      `insert into notification_preference_events
         (member_id, field, from_value, to_value, source, actor, authorised_via, reference)
       values (null, 'mute_lift', 'live', 'revoked', 'admin', 'test', 'whatsapp', 'x')`,
    ),
  ).rejects.toThrow();
});

describe('notification_change_reasons stays untouched', () => {
  it('no preference endpoint writes a reason row', async () => {
    const before = await harness.db.query<{ n: string | number }>(
      'select count(*)::text as n from notification_change_reasons',
    );
    await request(app).get('/v1/notification-preferences').set(readHeaders);
    await request(app).get(`/v1/members/${memberNo}/notification-settings`).set(readHeaders);
    const after = await harness.db.query<{ n: string | number }>(
      'select count(*)::text as n from notification_change_reasons',
    );
    expect(Number(after[0]!.n)).toBe(Number(before[0]!.n));
  });
});
