import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createPgliteDb } from '../../src/db/pglite.js';
import { createPgDb } from '../../src/db/pg.js';
import { migrate } from '../../src/db/migrate.js';
import type { Db } from '../../src/db/sql.js';
import { OccurrenceAccessCodeRepository } from '../../src/repos/occurrence-access-codes.js';
import { MemberRepository } from '../../src/repos/members.js';
import { hashAccessCode } from '../../src/domain/occurrence-access.js';
import { mediaShortCode } from '../../src/domain/occurrence-media.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { createScratchDatabase } from '../helpers/scratch-db.js';

/**
 * Occurrence access codes and verified-read engine on both drivers: persisted
 * hash-only rows, transactional single active code, expiry rules, statuses and
 * void conflict, audit rows, live eligibility, aggregate redemption
 * idempotency, rate limit, no side-effect rows and purge retention.
 */

const PEPPER = 'test-event-access-pepper';
const SHORT_BASE = 'https://bit.ly';
const NOW = new Date('2099-01-10T08:00:00.000Z');

function sequenceCodes(...codes: string[]): () => string {
  let index = 0;
  return () => codes[Math.min(index++, codes.length - 1)]!;
}

async function newOccurrence(
  db: Db,
  options: {
    name?: string;
    timezone?: string;
    date?: string;
    startTime?: string | null;
    endTime?: string | null;
    presbyterOnly?: boolean;
    status?: 'draft' | 'active' | 'archived';
    sessionEndTime?: string | null;
  } = {},
): Promise<{ eventId: string; occurrenceId: string }> {
  const date = options.date ?? '2099-01-10';
  const seeded = await seedEvent(db, {
    name: options.name ?? `Access probe ${randomUUID().slice(0, 8)}`,
    timezone: options.timezone ?? 'UTC',
    startDate: date,
    endDate: date,
    startTime: options.startTime === undefined ? '09:00' : options.startTime,
    endTime: options.endTime === undefined ? '12:00' : options.endTime,
    presbyterOnly: options.presbyterOnly ?? false,
    ...(options.status && options.status !== 'active' ? { status: options.status } : {}),
    sessions: [
      {
        date,
        startTime: options.startTime === undefined ? '09:00' : options.startTime,
        endTime:
          options.sessionEndTime !== undefined
            ? options.sessionEndTime
            : options.endTime === undefined
              ? '12:00'
              : options.endTime,
      },
    ],
  });
  return { eventId: seeded.eventId, occurrenceId: seeded.occurrenceIds[date]! };
}

async function insertMedia(
  db: Db,
  occurrenceId: string,
  input: {
    title: string;
    kind?: 'link' | 'pdf';
    status?: 'draft' | 'published' | 'withdrawn';
    visibleUntil?: string | null;
    allowVerifiedAnonymous?: boolean;
    subActivityId?: string | null;
  },
): Promise<{ id: string; token: string }> {
  const token = randomUUID().replaceAll('-', '') + randomUUID().replaceAll('-', '');
  const status = input.status ?? 'published';
  const flag = input.allowVerifiedAnonymous ?? false;
  const [row] = await db.query<{ id: string }>(
    `insert into occurrence_media_items
       (occurrence_id, sub_activity_id, kind, title, description, status, visible_until,
        allow_verified_anonymous, allow_verified_anonymous_by, allow_verified_anonymous_at,
        token, posted_at, posted_by, withdrawn_at, withdrawn_by, created_by, updated_by)
     values (
       $1, $2, $3, $4, null, $5, $6,
       $7, case when $7 then 'seed' else null end, case when $7 then now() else null end,
       $8,
       case when $5 in ('published','withdrawn') then now() else null end,
       case when $5 in ('published','withdrawn') then 'seed' else null end,
       case when $5 = 'withdrawn' then now() else null end,
       case when $5 = 'withdrawn' then 'seed' else null end,
       'seed', 'seed'
     )
     returning id`,
    [
      occurrenceId,
      input.subActivityId ?? null,
      input.kind ?? 'link',
      input.title,
      status,
      input.visibleUntil ?? null,
      flag,
      token,
    ],
  );
  return { id: row!.id, token };
}

async function insertSubActivity(
  db: Db,
  occurrenceId: string,
  name: string,
  startTime: string,
  endTime: string | null = null,
  status: 'scheduled' | 'cancelled' = 'scheduled',
): Promise<{ id: string }> {
  const [row] = await db.query<{ id: string }>(
    `insert into occurrence_sub_activities
       (occurrence_id, name, start_time, end_time, status, cancelled_at, cancelled_by,
        created_by, updated_by)
     values ($1, $2, $3::time, $4::time, $5,
             case when $5 = 'cancelled' then now() else null end,
             case when $5 = 'cancelled' then 'seed' else null end,
             'seed', 'seed')
     returning id`,
    [occurrenceId, name, startTime, endTime, status],
  );
  return row!;
}

async function insertMemberScopedOccurrence(
  db: Db,
  eventId: string,
  date: string,
): Promise<string> {
  const memberNo = `M-ACC-${randomUUID().slice(0, 8)}`;
  const [member] = await db.query<{ id: string }>(
    `insert into members (member_no, created_by, updated_by)
     values ($1, 'seed', 'seed') returning id`,
    [memberNo],
  );
  const [occurrence] = await db.query<{ id: string }>(
    `insert into event_occurrences (event_id, date, status, member_id)
     values ($1, $2, 'scheduled', $3) returning id`,
    [eventId, date, member!.id],
  );
  return occurrence!.id;
}

async function memberDateOccurrence(db: Db): Promise<{ eventId: string; occurrenceId: string }> {
  const [existing] = await db.query<{ id: string }>(
    `select id from events
      where event_type = 'non_attended' and occurrence_source = 'member_date'
        and status <> 'archived'
      limit 1`,
  );
  let eventId = existing?.id;
  if (!eventId) {
    const [audience] = await db.query<{ id: string }>(
      "select id from audiences where system_key = 'everyone'",
    );
    const [event] = await db.query<{ id: string }>(
      `insert into events
         (event_no, name, status, audience_id, event_type, occurrence_source,
          member_date_field, start_date, end_date)
       values ($1, 'Member date access probe', 'active', $2, 'non_attended', 'member_date',
               'dob', '2099-01-10', null)
       returning id`,
      [`EVT-MD-${randomUUID().slice(0, 8)}`, audience!.id],
    );
    eventId = event!.id;
  }
  const date = '2099-01-10';
  const [existingOcc] = await db.query<{ id: string }>(
    `select id from event_occurrences where event_id = $1 and date = $2`,
    [eventId, date],
  );
  if (existingOcc) return { eventId, occurrenceId: existingOcc.id };
  const [occurrence] = await db.query<{ id: string }>(
    `insert into event_occurrences (event_id, date, status)
     values ($1, $2, 'scheduled') returning id`,
    [eventId, date],
  );
  return { eventId, occurrenceId: occurrence!.id };
}

async function auditActions(
  db: Db,
  occurrenceId: string,
): Promise<
  Array<{
    action: string;
    media_item_id: string | null;
    access_code_id: string | null;
    actor: string;
    reason: string | null;
  }>
> {
  return db.query(
    `select action, media_item_id, access_code_id, actor, reason
       from occurrence_access_events
      where occurrence_id = $1
      order by at, id`,
    [occurrenceId],
  );
}

async function expectDomainError(promise: Promise<unknown>, code: string): Promise<void> {
  await expect(promise).rejects.toMatchObject({ code });
}

async function runSuite(
  label: string,
  setup: () => Promise<{ db: Db; close: () => Promise<void> }>,
): Promise<void> {
  describe(`occurrence access codes and verified reads on ${label}`, () => {
    let db: Db;
    let closeHandle: () => Promise<void>;
    let repo: OccurrenceAccessCodeRepository;

    beforeAll(async () => {
      const handle = await setup();
      db = handle.db;
      closeHandle = handle.close;
      await migrate(db);
      repo = new OccurrenceAccessCodeRepository(db, PEPPER, {
        mediaShortBaseUrl: SHORT_BASE,
      });
    });

    afterAll(async () => {
      await db?.close();
      await closeHandle?.();
    });

    beforeEach(async () => {
      await db.query('delete from auth_rate_limits where key like $1', ['event-access:%']);
    });

    it('issues a hash-only code, shows the plaintext once, and defaults expiry to occurrence end in the event timezone', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db, {
        timezone: 'Africa/Lagos',
        date: '2099-01-10',
        startTime: '09:00',
        endTime: '12:00',
      });
      const issuing = new OccurrenceAccessCodeRepository(db, PEPPER, {
        mediaShortBaseUrl: SHORT_BASE,
        codeFactory: () => '000123',
      });
      const issued = await issuing.issue(
        eventId,
        occurrenceId,
        {},
        'officer-1',
        new Date('2099-01-10T08:00:00.000Z'),
      );
      expect(issued.code).toBe('000123');
      expect(issued.item).toMatchObject({
        occurrenceId,
        status: 'active',
        issuedBy: 'officer-1',
        issuedAt: '2099-01-10T08:00:00.000Z',
        expiresAt: '2099-01-10T11:00:00.000Z',
        voidedAt: null,
        voidedBy: null,
        voidReason: null,
        redemptionCount: 0,
        lastRedeemedAt: null,
        codeHint: '00***3',
      });

      const [stored] = await db.query<Record<string, unknown>>(
        `select * from occurrence_access_codes where id = $1`,
        [issued.item.id],
      );
      expect(stored!.code_hash).toBe(hashAccessCode('000123', PEPPER));
      expect(stored!.code_hint).toBe('00***3');
      expect(stored!.code_hash).not.toBe('000123');
      expect(JSON.stringify(stored)).not.toContain('000123');

      const listed = await issuing.list(
        eventId,
        occurrenceId,
        new Date('2099-01-10T08:30:00.000Z'),
      );
      expect(listed).toEqual([issued.item]);
      expect(JSON.stringify(listed)).not.toMatch(/code_hash|"code"/);
    });

    it('stores the masked NN***N hint for new codes, never plaintext, and maps legacy null rows to codeHint null', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db);
      const fixed = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '482911',
      });
      const issued = await fixed.issue(eventId, occurrenceId, {}, 'officer', NOW);
      expect(issued.code).toBe('482911');
      expect(issued.item.codeHint).toBe('48***1');

      const [stored] = await db.query<{ code_hash: string; code_hint: string | null }>(
        `select code_hash, code_hint from occurrence_access_codes where id = $1`,
        [issued.item.id],
      );
      expect(stored).toEqual({
        code_hash: hashAccessCode('482911', PEPPER),
        code_hint: '48***1',
      });
      const [raw] = await db.query<Record<string, unknown>>(
        `select * from occurrence_access_codes where id = $1`,
        [issued.item.id],
      );
      expect(JSON.stringify(raw)).not.toContain('482911');

      const listed = await fixed.list(eventId, occurrenceId, new Date(NOW.getTime() + 60_000));
      expect(listed[0]!.codeHint).toBe('48***1');
      const voided = await fixed.void(
        eventId,
        occurrenceId,
        issued.item.id,
        {},
        'officer-2',
        new Date(NOW.getTime() + 120_000),
      );
      expect(voided.codeHint).toBe('48***1');

      // Pre-existing rows from before 0052 have no hint and map to codeHint null.
      const legacyOccurrence = await newOccurrence(db);
      const [legacy] = await db.query<{ id: string }>(
        `insert into occurrence_access_codes
           (occurrence_id, code_hash, issued_by, issued_at, expires_at)
         values ($1, $2, 'legacy-officer', $3, $4)
         returning id`,
        [
          legacyOccurrence.occurrenceId,
          hashAccessCode('739216', PEPPER),
          NOW,
          new Date(NOW.getTime() + 3 * 60 * 60 * 1000),
        ],
      );
      expect(legacy!.id).toBeTruthy();
      const legacyListed = await fixed.list(
        legacyOccurrence.eventId,
        legacyOccurrence.occurrenceId,
        new Date(NOW.getTime() + 60_000),
      );
      expect(legacyListed).toHaveLength(1);
      expect(legacyListed[0]).toMatchObject({ id: legacy!.id, codeHint: null });
      expect(JSON.stringify(legacyListed)).not.toMatch(/code_hash|codeHash|"code"/);
    });

    it('falls back to event end time then end of occurrence date in the event timezone', async () => {
      const eventEnd = await newOccurrence(db, {
        timezone: 'Africa/Lagos',
        date: '2099-01-10',
        endTime: '10:30',
      });
      // Clear occurrence end so the event end applies.
      await db.query(`update event_occurrences set end_time = null where id = $1`, [
        eventEnd.occurrenceId,
      ]);
      const withEventEnd = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '100001',
      });
      const issuedEventEnd = await withEventEnd.issue(
        eventEnd.eventId,
        eventEnd.occurrenceId,
        {},
        'officer',
        new Date('2099-01-10T08:00:00.000Z'),
      );
      expect(issuedEventEnd.item.expiresAt).toBe('2099-01-10T09:30:00.000Z');

      const endOfDay = await newOccurrence(db, {
        timezone: 'Africa/Lagos',
        date: '2099-01-11',
        startTime: null,
        endTime: null,
        sessionEndTime: null,
      });
      const withEndOfDay = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '100002',
      });
      const issuedEndOfDay = await withEndOfDay.issue(
        endOfDay.eventId,
        endOfDay.occurrenceId,
        {},
        'officer',
        new Date('2099-01-11T08:00:00.000Z'),
      );
      expect(issuedEndOfDay.item.expiresAt).toBe('2099-01-11T22:59:59.999Z');
    });

    it('evaluates end-of-day expiry across a DST fall-back in the event timezone', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db, {
        timezone: 'America/New_York',
        date: '2099-11-01',
        startTime: null,
        endTime: null,
        sessionEndTime: null,
      });
      const repoDst = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '100003',
      });
      const issued = await repoDst.issue(
        eventId,
        occurrenceId,
        {},
        'officer',
        new Date('2099-11-01T12:00:00.000Z'),
      );
      // 2099-11-01 is the US fall-back day: 23:59:59.999 local is EST (UTC-5),
      // not the pre-transition EDT offset (UTC-4 would give 03:59:59.999Z).
      expect(issued.item.expiresAt).toBe('2099-11-02T04:59:59.999Z');
    });

    it('enforces override, future-only, seven-day cap and explicit expiry after the occurrence ended', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db, {
        timezone: 'UTC',
        date: '2099-01-10',
        endTime: '12:00',
      });
      const beforeEnd = new Date('2099-01-10T08:00:00.000Z');
      const cap = new Date('2099-01-17T12:00:00.000Z');
      const fixed = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '200001',
      });
      await expectDomainError(
        fixed.issue(
          eventId,
          occurrenceId,
          { expiresAt: '2099-01-10T07:00:00.000Z' },
          'officer',
          beforeEnd,
        ),
        'validation_error',
      );
      await expectDomainError(
        fixed.issue(
          eventId,
          occurrenceId,
          { expiresAt: new Date(cap.getTime() + 1).toISOString() },
          'officer',
          beforeEnd,
        ),
        'validation_error',
      );
      const atCap = await fixed.issue(
        eventId,
        occurrenceId,
        { expiresAt: cap.toISOString() },
        'officer',
        beforeEnd,
      );
      expect(atCap.item.expiresAt).toBe(cap.toISOString());

      const afterEnd = new Date('2099-01-10T13:00:00.000Z');
      const fixed2 = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '200002',
      });
      await expectDomainError(
        fixed2.issue(eventId, occurrenceId, {}, 'officer', afterEnd),
        'validation_error',
      );
      const late = await fixed2.issue(
        eventId,
        occurrenceId,
        { expiresAt: '2099-01-17T11:59:59.000Z' },
        'officer',
        afterEnd,
      );
      expect(late.item.status).toBe('active');
      expect(late.item.expiresAt).toBe('2099-01-17T11:59:59.000Z');

      await expectDomainError(
        fixed2.issue(
          eventId,
          occurrenceId,
          { expiresAt: '2099-01-18T00:00:00.000Z' },
          'officer',
          new Date('2099-01-17T12:00:00.000Z'),
        ),
        'validation_error',
      );
      await expectDomainError(
        fixed2.issue(
          eventId,
          occurrenceId,
          { expiresAt: '2099-01-18T00:00:00.000Z' },
          'officer',
          new Date('2099-01-18T00:00:00.000Z'),
        ),
        'validation_error',
      );
    });

    it('retries minting when the deterministic hash already exists', async () => {
      const first = await newOccurrence(db);
      const second = await newOccurrence(db);
      const firstRepo = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '123456',
      });
      await firstRepo.issue(first.eventId, first.occurrenceId, {}, 'officer', NOW);

      const secondRepo = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: sequenceCodes('123456', '123456', '654321'),
      });
      const issued = await secondRepo.issue(
        second.eventId,
        second.occurrenceId,
        {},
        'officer',
        NOW,
      );
      expect(issued.code).toBe('654321');
      const [row] = await db.query<{ code_hash: string }>(
        `select code_hash from occurrence_access_codes where id = $1`,
        [issued.item.id],
      );
      expect(row!.code_hash).toBe(hashAccessCode('654321', PEPPER));
    });

    it('keeps one active code per occurrence by superseding active rows in the transaction with audit', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db);
      const fixed = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: sequenceCodes('111111', '222222', '333333', '444444'),
      });
      const t0 = new Date('2099-01-10T08:00:00.000Z');
      const first = await fixed.issue(eventId, occurrenceId, {}, 'officer-1', t0);
      const second = await fixed.issue(
        eventId,
        occurrenceId,
        {},
        'officer-2',
        new Date(t0.getTime() + 60_000),
      );
      const listed = await fixed.list(eventId, occurrenceId, new Date(t0.getTime() + 120_000));
      expect(listed.map((item) => item.id)).toEqual([second.item.id, first.item.id]);
      expect(listed.map((item) => item.status)).toEqual(['active', 'voided']);
      expect(listed[1]).toMatchObject({
        voidedBy: 'officer-2',
        voidReason: 'superseded',
        voidedAt: '2099-01-10T08:01:00.000Z',
      });

      const audit = await auditActions(db, occurrenceId);
      expect(audit.filter((row) => row.action === 'code_issued')).toHaveLength(2);
      const supersede = audit.filter((row) => row.action === 'code_superseded');
      expect(supersede).toHaveLength(1);
      expect(supersede[0]).toMatchObject({
        access_code_id: first.item.id,
        actor: 'officer-2',
      });

      // An expired code is not superseded: it stays as expired history.
      const expiry = new Date(t0.getTime() + 10 * 60_000).toISOString();
      const third = await fixed.issue(
        eventId,
        occurrenceId,
        { expiresAt: expiry },
        'officer-3',
        new Date(t0.getTime() + 180_000),
      );
      const fourth = await fixed.issue(
        eventId,
        occurrenceId,
        {},
        'officer-4',
        new Date(t0.getTime() + 20 * 60_000),
      );
      const after = await fixed.list(eventId, occurrenceId, new Date(t0.getTime() + 21 * 60_000));
      expect(after.map((item) => item.id)).toEqual([
        fourth.item.id,
        third.item.id,
        second.item.id,
        first.item.id,
      ]);
      expect(after.find((item) => item.id === third.item.id)).toMatchObject({
        status: 'expired',
        voidedAt: null,
        voidedBy: null,
        voidReason: null,
      });
      expect(after.find((item) => item.id === second.item.id)?.status).toBe('voided');
    });

    it('voids an active code with actor, time and optional reason; conflicts on voided or expired; 404 on unknown/wrong occurrence', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db);
      const other = await newOccurrence(db);
      const fixed = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: sequenceCodes('400001', '400002', '400003', '400004'),
      });
      const t0 = new Date('2099-01-10T08:00:00.000Z');
      const code = await fixed.issue(eventId, occurrenceId, {}, 'officer', t0);
      const voided = await fixed.void(
        eventId,
        occurrenceId,
        code.item.id,
        { reason: '  Leaked at venue  ' },
        'officer-2',
        new Date(t0.getTime() + 60_000),
      );
      expect(voided).toMatchObject({
        status: 'voided',
        voidedBy: 'officer-2',
        voidedAt: '2099-01-10T08:01:00.000Z',
        voidReason: 'Leaked at venue',
      });
      const audit = await auditActions(db, occurrenceId);
      expect(audit.find((row) => row.action === 'code_voided')).toMatchObject({
        access_code_id: code.item.id,
        actor: 'officer-2',
        reason: 'Leaked at venue',
      });
      await expectDomainError(
        fixed.void(
          eventId,
          occurrenceId,
          code.item.id,
          {},
          'officer-3',
          new Date(t0.getTime() + 120_000),
        ),
        'code_not_active',
      );
      await expectDomainError(
        fixed.void(eventId, occurrenceId, randomUUID(), {}, 'officer', t0),
        'not_found',
      );
      await expectDomainError(
        fixed.void(other.eventId, other.occurrenceId, code.item.id, {}, 'officer', t0),
        'not_found',
      );

      const expiring = await fixed.issue(
        eventId,
        occurrenceId,
        { expiresAt: new Date(t0.getTime() + 10 * 60_000).toISOString() },
        'officer',
        new Date(t0.getTime() + 180_000),
      );
      await expectDomainError(
        fixed.void(
          eventId,
          occurrenceId,
          expiring.item.id,
          {},
          'officer',
          new Date(t0.getTime() + 20 * 60_000),
        ),
        'code_not_active',
      );

      // Safe revocation remains allowed on archived and cancelled history.
      const archived = await newOccurrence(db);
      const archivedCode = await fixed.issue(
        archived.eventId,
        archived.occurrenceId,
        {},
        'officer',
        new Date(t0.getTime() + 300_000),
      );
      await db.query(`update events set status = 'archived' where id = $1`, [archived.eventId]);
      const archivedVoid = await fixed.void(
        archived.eventId,
        archived.occurrenceId,
        archivedCode.item.id,
        {},
        'officer',
        new Date(t0.getTime() + 360_000),
      );
      expect(archivedVoid.status).toBe('voided');

      const cancelled = await newOccurrence(db);
      const cancelledCode = await fixed.issue(
        cancelled.eventId,
        cancelled.occurrenceId,
        {},
        'officer',
        new Date(t0.getTime() + 400_000),
      );
      await db.query(`update event_occurrences set status = 'cancelled' where id = $1`, [
        cancelled.occurrenceId,
      ]);
      const cancelledVoid = await fixed.void(
        cancelled.eventId,
        cancelled.occurrenceId,
        cancelledCode.item.id,
        { reason: 'Occurrence cancelled' },
        'officer',
        new Date(t0.getTime() + 460_000),
      );
      expect(cancelledVoid.status).toBe('voided');
    });

    it('applies the route error convention and keeps history readable on draft/archived/cancelled', async () => {
      const active = await newOccurrence(db);
      const t0 = new Date('2099-01-10T08:00:00.000Z');
      const fixed = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: sequenceCodes('500001', '500002', '500003'),
      });
      const code = await fixed.issue(active.eventId, active.occurrenceId, {}, 'officer', t0);

      await expectDomainError(fixed.list(randomUUID(), active.occurrenceId, t0), 'not_found');
      await expectDomainError(
        fixed.issue(active.eventId, randomUUID(), {}, 'officer', t0),
        'not_found',
      );
      await expectDomainError(fixed.list(active.eventId, randomUUID(), t0), 'not_found');

      const scoped = await newOccurrence(db);
      const scopedOccurrence = await insertMemberScopedOccurrence(db, scoped.eventId, '2099-01-11');
      await expectDomainError(
        fixed.issue(scoped.eventId, scopedOccurrence, {}, 'officer', t0),
        'occurrence_not_eligible',
      );
      await expectDomainError(
        fixed.list(scoped.eventId, scopedOccurrence, t0),
        'occurrence_not_eligible',
      );
      await expectDomainError(
        fixed.void(scoped.eventId, scopedOccurrence, randomUUID(), {}, 'officer', t0),
        'occurrence_not_eligible',
      );

      const memberDate = await memberDateOccurrence(db);
      await expectDomainError(
        fixed.issue(memberDate.eventId, memberDate.occurrenceId, {}, 'officer', t0),
        'occurrence_not_eligible',
      );
      await expectDomainError(
        fixed.list(memberDate.eventId, memberDate.occurrenceId, t0),
        'occurrence_not_eligible',
      );

      const draft = await newOccurrence(db, { status: 'draft' });
      await expectDomainError(
        fixed.issue(draft.eventId, draft.occurrenceId, {}, 'officer', t0),
        'event_not_active',
      );
      expect(await fixed.list(draft.eventId, draft.occurrenceId, t0)).toEqual([]);

      const archived = await newOccurrence(db);
      await fixed.issue(archived.eventId, archived.occurrenceId, {}, 'officer', t0);
      await db.query(`update events set status = 'archived' where id = $1`, [archived.eventId]);
      await expectDomainError(
        fixed.issue(archived.eventId, archived.occurrenceId, {}, 'officer', t0),
        'event_archived',
      );
      const archivedList = await fixed.list(archived.eventId, archived.occurrenceId, t0);
      expect(archivedList).toHaveLength(1);
      expect(archivedList[0]!.status).toBe('active');

      const cancelled = await newOccurrence(db);
      await fixed.issue(cancelled.eventId, cancelled.occurrenceId, {}, 'officer', t0);
      await db.query(`update event_occurrences set status = 'cancelled' where id = $1`, [
        cancelled.occurrenceId,
      ]);
      await expectDomainError(
        fixed.issue(cancelled.eventId, cancelled.occurrenceId, {}, 'officer', t0),
        'occurrence_cancelled',
      );
      expect(await fixed.list(cancelled.eventId, cancelled.occurrenceId, t0)).toHaveLength(1);

      // Active event history remains readable after a status change.
      await db.query(`update events set status = 'draft' where id = $1`, [active.eventId]);
      const draftHistory = await fixed.list(active.eventId, active.occurrenceId, t0);
      expect(draftHistory.map((item) => item.id)).toEqual([code.item.id]);
    });

    it('verifies an anonymous read for a restricted-audience occurrence with scheduled sub-activities and flagged live media', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db, {
        presbyterOnly: true,
        timezone: 'UTC',
        date: '2099-01-10',
        startTime: '09:00',
        endTime: '12:00',
      });
      const subB = await insertSubActivity(db, occurrenceId, 'Second activity', '10:00', '11:00');
      const subA = await insertSubActivity(db, occurrenceId, 'First activity', '09:30');
      await insertSubActivity(db, occurrenceId, 'Cancelled activity', '09:00', null, 'cancelled');
      const mainMedia = await insertMedia(db, occurrenceId, {
        title: 'Main stream',
        kind: 'link',
        allowVerifiedAnonymous: true,
      });
      const subMedia = await insertMedia(db, occurrenceId, {
        title: 'Activity brochure',
        kind: 'pdf',
        allowVerifiedAnonymous: true,
        subActivityId: subA.id,
      });
      await insertMedia(db, occurrenceId, {
        title: 'Unflagged',
        allowVerifiedAnonymous: false,
      });
      await insertMedia(db, occurrenceId, {
        title: 'Draft flagged',
        status: 'draft',
        allowVerifiedAnonymous: true,
      });
      await insertMedia(db, occurrenceId, {
        title: 'Withdrawn flagged',
        status: 'withdrawn',
        allowVerifiedAnonymous: true,
      });
      await insertMedia(db, occurrenceId, {
        title: 'Expired flagged',
        visibleUntil: '2099-01-10T07:00:00.000Z',
        allowVerifiedAnonymous: true,
      });

      const fixed = new OccurrenceAccessCodeRepository(db, PEPPER, {
        mediaShortBaseUrl: SHORT_BASE,
        codeFactory: () => '000007',
      });
      const issued = await fixed.issue(
        eventId,
        occurrenceId,
        {},
        'officer',
        new Date('2099-01-10T08:00:00.000Z'),
      );
      const redeemNow = new Date('2099-01-10T08:30:00.000Z');
      const redeemed = await fixed.redeem(
        { code: '  00-00 07 ', phoneHash: 'phone-hash-a', anonymous: true },
        redeemNow,
      );
      expect(redeemed).toMatchObject({
        codeId: issued.item.id,
        occurrenceId,
        eventId,
        occurrenceDate: '2099-01-10',
        timezone: 'UTC',
        startTime: '09:00',
        endTime: '12:00',
      });
      expect(redeemed.subActivities.map((item) => item.id)).toEqual([subA.id, subB.id]);
      expect(redeemed.subActivities.map((item) => item.startTime)).toEqual(['09:30', '10:00']);
      expect(redeemed.subActivities[0]).toMatchObject({
        name: 'First activity',
        endTime: null,
      });
      expect(redeemed.media.map((item) => item.title)).toEqual([
        'Main stream',
        'Activity brochure',
      ]);
      expect(redeemed.media.map((item) => item.kind)).toEqual(['link', 'pdf']);
      expect(redeemed.media[0]).toMatchObject({
        id: mainMedia.id,
        shortPath: `${SHORT_BASE.replace('https://', '')}/${mediaShortCode(mainMedia.token)}`,
      });
      expect(redeemed.media[1]).toMatchObject({
        id: subMedia.id,
        shortPath: `${SHORT_BASE.replace('https://', '')}/${mediaShortCode(subMedia.token)}`,
      });

      const [row] = await db.query<{ redemption_count: number; last_redeemed_at: string }>(
        `select redemption_count, last_redeemed_at from occurrence_access_codes where id = $1`,
        [issued.item.id],
      );
      expect(Number(row!.redemption_count)).toBe(1);
      expect(new Date(row!.last_redeemed_at).toISOString()).toBe(redeemNow.toISOString());

      const again = await fixed.readVerified(
        { codeId: issued.item.id, occurrenceId, anonymous: true },
        new Date('2099-01-10T08:31:00.000Z'),
      );
      const again2 = await fixed.readVerified(
        { codeId: issued.item.id, occurrenceId, anonymous: true },
        new Date('2099-01-10T08:32:00.000Z'),
      );
      expect(again.media.map((item) => item.title)).toEqual(['Main stream', 'Activity brochure']);
      expect(again2.subActivities).toHaveLength(2);
      const [afterReads] = await db.query<{ redemption_count: number }>(
        `select redemption_count from occurrence_access_codes where id = $1`,
        [issued.item.id],
      );
      expect(Number(afterReads!.redemption_count)).toBe(1);
    });

    it('re-checks live eligibility on every read and hides removed items without invalidating the code', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db);
      const sub = await insertSubActivity(db, occurrenceId, 'Activity', '09:00');
      const media = await insertMedia(db, occurrenceId, {
        title: 'Allowed stream',
        allowVerifiedAnonymous: true,
      });
      const fixed = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '600001',
      });
      const t0 = new Date('2099-01-10T08:00:00.000Z');
      const issued = await fixed.issue(eventId, occurrenceId, {}, 'officer', t0);
      const redeemed = await fixed.redeem(
        { code: '600001', phoneHash: 'phone-hash-b', anonymous: true },
        new Date(t0.getTime() + 60_000),
      );
      expect(redeemed.media).toHaveLength(1);

      // Unflagging and withdrawing remove one item only.
      await db.query(
        `update occurrence_media_items
            set allow_verified_anonymous = false, allow_verified_anonymous_by = 'officer',
                allow_verified_anonymous_at = now()
          where id = $1`,
        [media.id],
      );
      const unflagged = await fixed.readVerified(
        { codeId: issued.item.id, occurrenceId, anonymous: true },
        new Date(t0.getTime() + 120_000),
      );
      expect(unflagged.media).toEqual([]);
      expect(unflagged.subActivities).toHaveLength(1);

      // Cancel the sub-activity: it leaves subActivities immediately.
      await db.query(
        `update occurrence_sub_activities
            set status = 'cancelled', cancelled_at = now(), cancelled_by = 'officer'
          where id = $1`,
        [sub.id],
      );
      const cancelledSub = await fixed.readVerified(
        { codeId: issued.item.id, occurrenceId, anonymous: true },
        new Date(t0.getTime() + 180_000),
      );
      expect(cancelledSub.subActivities).toEqual([]);

      // Non-anonymous callers cannot use the code.
      await expectDomainError(
        fixed.readVerified(
          { codeId: issued.item.id, occurrenceId, anonymous: false },
          new Date(t0.getTime() + 240_000),
        ),
        'code_invalid',
      );
      await expectDomainError(
        fixed.redeem(
          { code: '600001', phoneHash: 'phone-hash-c', anonymous: false },
          new Date(t0.getTime() + 240_000),
        ),
        'code_invalid',
      );

      // Voiding and expiry invalidate the code.
      await fixed.void(eventId, occurrenceId, issued.item.id, {}, 'officer', t0);
      await expectDomainError(
        fixed.readVerified(
          { codeId: issued.item.id, occurrenceId, anonymous: true },
          new Date(t0.getTime() + 300_000),
        ),
        'code_invalid',
      );

      const expiring = await new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '600002',
      }).issue(
        eventId,
        occurrenceId,
        { expiresAt: new Date(t0.getTime() + 120_000).toISOString() },
        'officer',
        new Date(t0.getTime() + 60_000),
      );
      await expectDomainError(
        fixed.readVerified(
          { codeId: expiring.item.id, occurrenceId, anonymous: true },
          new Date(t0.getTime() + 180_000),
        ),
        'code_invalid',
      );
    });

    it('makes ineligible occurrences unreachable even with a live code and returns generic errors for unknown/invalid codes', async () => {
      const t0 = new Date('2099-01-10T08:00:00.000Z');
      // Cancelled, archived, draft, member-scoped and member-date occurrences
      // are all excluded from the verified read.
      const cancelled = await newOccurrence(db);
      const cancelledCode = await new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '700001',
      }).issue(cancelled.eventId, cancelled.occurrenceId, {}, 'officer', t0);
      await db.query(`update event_occurrences set status = 'cancelled' where id = $1`, [
        cancelled.occurrenceId,
      ]);
      await expectDomainError(
        repo.redeem(
          { code: '700001', phoneHash: 'phone-hash-d', anonymous: true },
          new Date(t0.getTime() + 60_000),
        ),
        'code_invalid',
      );

      const archived = await newOccurrence(db);
      const archivedCode = await new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '700002',
      }).issue(archived.eventId, archived.occurrenceId, {}, 'officer', t0);
      await db.query(`update events set status = 'archived' where id = $1`, [archived.eventId]);
      await expectDomainError(
        repo.redeem(
          { code: '700002', phoneHash: 'phone-hash-e', anonymous: true },
          new Date(t0.getTime() + 60_000),
        ),
        'code_invalid',
      );

      const draft = await newOccurrence(db, { status: 'draft' });
      await db.query(
        `insert into occurrence_access_codes
           (occurrence_id, code_hash, issued_by, issued_at, expires_at)
         values ($1, $2, 'officer', $3, $4)`,
        [
          draft.occurrenceId,
          hashAccessCode('700003', PEPPER),
          t0,
          new Date(t0.getTime() + 3_600_000),
        ],
      );
      await expectDomainError(
        repo.redeem(
          { code: '700003', phoneHash: 'phone-hash-f', anonymous: true },
          new Date(t0.getTime() + 60_000),
        ),
        'code_invalid',
      );

      const scoped = await newOccurrence(db);
      const scopedOccurrence = await insertMemberScopedOccurrence(db, scoped.eventId, '2099-01-11');
      await db.query(
        `insert into occurrence_access_codes
           (occurrence_id, code_hash, issued_by, issued_at, expires_at)
         values ($1, $2, 'officer', $3, $4)`,
        [
          scopedOccurrence,
          hashAccessCode('700004', PEPPER),
          t0,
          new Date(t0.getTime() + 3_600_000),
        ],
      );
      await expectDomainError(
        repo.redeem(
          { code: '700004', phoneHash: 'phone-hash-g', anonymous: true },
          new Date(t0.getTime() + 60_000),
        ),
        'code_invalid',
      );

      const memberDate = await memberDateOccurrence(db);
      await db.query(
        `insert into occurrence_access_codes
           (occurrence_id, code_hash, issued_by, issued_at, expires_at)
         values ($1, $2, 'officer', $3, $4)`,
        [
          memberDate.occurrenceId,
          hashAccessCode('700005', PEPPER),
          t0,
          new Date(t0.getTime() + 3_600_000),
        ],
      );
      await expectDomainError(
        repo.redeem(
          { code: '700005', phoneHash: 'phone-hash-h', anonymous: true },
          new Date(t0.getTime() + 60_000),
        ),
        'code_invalid',
      );

      // Unknown, malformed and invalid inputs all use the same generic code.
      for (const bad of ['999999', '12345', 'abcdef', '1234567']) {
        await expectDomainError(
          repo.redeem(
            { code: bad, phoneHash: `phone-bad-${bad}`, anonymous: true },
            new Date(t0.getTime() + 60_000),
          ),
          'code_invalid',
        );
      }
      void cancelledCode;
      void archivedCode;
    });

    it('limits redemption attempts to 5 per phone hash per 15 minutes in auth_rate_limits without per-code lockout', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db);
      const fixed = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '800001',
      });
      const t0 = new Date('2099-01-10T08:00:00.000Z');
      await fixed.issue(eventId, occurrenceId, {}, 'officer', t0);

      for (let attempt = 0; attempt < 5; attempt += 1) {
        await expectDomainError(
          fixed.redeem(
            { code: '000000', phoneHash: 'limited-phone-hash', anonymous: true },
            new Date(t0.getTime() + 60_000),
          ),
          'code_invalid',
        );
      }
      // The sixth attempt is over the limit even with the live valid code.
      await expectDomainError(
        fixed.redeem(
          { code: '800001', phoneHash: 'limited-phone-hash', anonymous: true },
          new Date(t0.getTime() + 120_000),
        ),
        'too_many_tries',
      );
      const [limitRow] = await db.query<{ key: string; count: number }>(
        `select key, count from auth_rate_limits where key = $1`,
        ['event-access:limited-phone-hash'],
      );
      expect(limitRow?.key).toBe('event-access:limited-phone-hash');
      expect(Number(limitRow?.count)).toBe(6);

      // No per-code lockout: another phone hash still redeems the code.
      const otherPhone = await fixed.redeem(
        { code: '800001', phoneHash: 'other-phone-hash', anonymous: true },
        new Date(t0.getTime() + 120_000),
      );
      expect(otherPhone.codeId).toBeTruthy();

      // The fixed window resets after 15 minutes.
      await db.query(
        `update auth_rate_limits set window_start = now() - interval '16 minutes' where key = $1`,
        ['event-access:limited-phone-hash'],
      );
      const afterWindow = await fixed.redeem(
        { code: '800001', phoneHash: 'limited-phone-hash', anonymous: true },
        new Date(t0.getTime() + 180_000),
      );
      expect(afterWindow.occurrenceId).toBe(occurrenceId);
    });

    it('creates no member, registration, attendance, headcount, contribution or notification rows on redemption or read', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db);
      await insertMedia(db, occurrenceId, {
        title: 'Allowed',
        allowVerifiedAnonymous: true,
      });
      const fixed = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '900001',
      });
      const t0 = new Date('2099-01-10T08:00:00.000Z');
      const issued = await fixed.issue(eventId, occurrenceId, {}, 'officer', t0);
      const tables = [
        'members',
        'registration_requests',
        'attendance',
        'event_session_headcounts',
        'contributions',
        'notification_slot_instances',
        'notification_deliveries',
      ];
      const counts = async (): Promise<Record<string, number>> => {
        const result: Record<string, number> = {};
        for (const table of tables) {
          const [row] = await db.query<{ count: string }>(
            `select count(*)::text as count from ${table}`,
          );
          result[table] = Number(row!.count);
        }
        return result;
      };
      const before = await counts();
      const redeemNow = new Date(t0.getTime() + 60_000);
      await fixed.redeem(
        { code: '900001', phoneHash: 'side-effect-hash', anonymous: true },
        redeemNow,
      );
      await fixed.readVerified(
        { codeId: issued.item.id, occurrenceId, anonymous: true },
        new Date(t0.getTime() + 120_000),
      );
      expect(await counts()).toEqual(before);
    });

    it('leaves access codes and audit rows intact when a member is purged', async () => {
      const { eventId, occurrenceId } = await newOccurrence(db);
      const media = await insertMedia(db, occurrenceId, {
        title: 'Church media',
        allowVerifiedAnonymous: true,
      });
      const fixed = new OccurrenceAccessCodeRepository(db, PEPPER, {
        codeFactory: () => '910001',
      });
      const t0 = new Date('2099-01-10T08:00:00.000Z');
      const issued = await fixed.issue(eventId, occurrenceId, {}, 'officer', t0);

      const memberNo = `M-ACC-PURGE-${randomUUID().slice(0, 8)}`;
      const [member] = await db.query<{ id: string }>(
        `insert into members (member_no, first_name, created_by, updated_by)
         values ($1, 'Purge', 'seed', 'seed') returning id`,
        [memberNo],
      );
      const members = new MemberRepository(db, '233');
      await members.purge(memberNo, memberNo, 'officer');
      const [purged] = await db.query<{ purged_at: string | null; first_name: string | null }>(
        `select purged_at, first_name from members where id = $1`,
        [member!.id],
      );
      expect(purged?.purged_at).toBeTruthy();
      expect(purged?.first_name).toBeNull();

      const [codeRow] = await db.query<{ id: string }>(
        `select id from occurrence_access_codes where id = $1`,
        [issued.item.id],
      );
      expect(codeRow?.id).toBe(issued.item.id);
      const [mediaRow] = await db.query<{ id: string }>(
        `select id from occurrence_media_items where id = $1`,
        [media.id],
      );
      expect(mediaRow?.id).toBe(media.id);
      const audit = await auditActions(db, occurrenceId);
      expect(audit.filter((row) => row.action === 'code_issued')).toHaveLength(1);
    });
  });
}

void runSuite('PGlite', async () => {
  const db = await createPgliteDb();
  return { db, close: async () => {} };
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (testDatabaseUrl) {
  void runSuite('pooled pg', async () => {
    const scratch = await createScratchDatabase(testDatabaseUrl);
    const db = createPgDb(scratch.connectionString);
    return { db, close: scratch.drop };
  });
}
