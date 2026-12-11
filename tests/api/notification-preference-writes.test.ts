import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  capturingSenders,
  createTestApp,
  type CapturingSenders,
  type TestApp,
} from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { createScratchPgDb } from '../helpers/scratch-db.js';
import { migrate } from '../../src/db/migrate.js';
import { normalizeContactValue } from '../../src/domain/contacts.js';
import { ValidationError } from '../../src/errors/domain-errors.js';
import {
  NotificationPreferenceRepository,
  type NotificationPreferenceRepositoryOptions,
} from '../../src/repos/notification-preferences.js';
import { encodeCursor } from '../../src/repos/cursors.js';
import type { Db } from '../../src/db/sql.js';

/**
 * The five shared preference writes (N-10, FR-26, FR-28; AC-22) at the
 * repository seam both the member write routes and the USSD session service
 * call. Assertions are external: the persisted setting, mute and block rows,
 * the audit entry, the system inbox message and the one captured send.
 *
 * `now` is always an explicit `Date`, so an expiry and the notice's sentence
 * are deterministic. A second `describe` runs the same contract on the pooled
 * `pg` driver when `TEST_DATABASE_URL` names a scratch server.
 */

const NOW = new Date('2026-11-09T09:00:00.000Z');
const LATER = new Date('2026-11-09T10:00:00.000Z');
const DAY_MS = 86_400_000;

let contactSeq = 0;

interface SeededMember {
  id: string;
  memberNo: string;
  email: string;
  phone: string;
  whatsapp: string;
}

/** A reachable member with one own contact of each delivery kind. */
async function seedMember(db: Db, memberNo: string, firstName: string): Promise<SeededMember> {
  const [member] = await db.query<{ id: string }>(
    `insert into members
       (member_no, first_name, last_name, gender, joined_on, created_by, updated_by)
     values ($1, $2, 'Pref', 'undisclosed', $3::date, 'seed', 'seed')
     returning id`,
    [memberNo, firstName, '2020-01-01'],
  );
  contactSeq += 1;
  const email = `${memberNo.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${contactSeq}@example.test`;
  const phone = `0244${String(10_000_000 + contactSeq).slice(-7)}`;
  const whatsapp = `0245${String(10_000_000 + contactSeq).slice(-7)}`;
  const contacts = [
    { kind: 'email', value: email, order: 1 },
    { kind: 'whatsapp', value: whatsapp, order: 2 },
    { kind: 'phone', value: phone, order: 3 },
  ] as const;
  for (const contact of contacts) {
    await db.query(
      `insert into member_contacts (member_id, kind, value, normalized_value, display_order)
       values ($1, $2, $3, $4, $5)`,
      [
        member!.id,
        contact.kind,
        contact.value,
        normalizeContactValue(contact.kind, contact.value),
        contact.order,
      ],
    );
  }
  return { id: member!.id, memberNo, email, phone, whatsapp };
}

/** One system inbox row, seeded directly; the write paths are what the tests exercise. */
async function seedSystemMessage(db: Db, memberId: string, title: string): Promise<string> {
  const [row] = await db.query<{ id: string }>(
    `insert into notification_messages (member_id, kind, title, body_text)
     values ($1, 'system', $2, $3)
     returning id`,
    [memberId, title, `${title} body`],
  );
  return row!.id;
}

const SEED_EVENT = {
  name: 'The Convention',
  startDate: '2026-12-06',
  endDate: '2026-12-06',
  startTime: '09:00',
  endTime: '12:00',
  sessions: [{ date: '2026-12-06' }],
};

describe('the notification preference writes (PGlite)', () => {
  let harness: TestApp;
  let db: Db;
  let repo: NotificationPreferenceRepository;
  let senders: CapturingSenders;
  let eventId: string;

  beforeAll(async () => {
    senders = capturingSenders();
    harness = await createTestApp({ senders: senders.senders });
    db = harness.db;
    repo = new NotificationPreferenceRepository(db, { senders: senders.senders });
    const seeded = await seedEvent(db, SEED_EVENT);
    eventId = seeded.eventId;
  });

  afterAll(async () => {
    await harness.close();
  });

  describe('setCadence', () => {
    it('creates the row, returns the payload and audits from the default', async () => {
      const member = await seedMember(db, 'M-WRITE-CAD-1', 'Ada');
      const settings = await repo.setCadence(
        member.memberNo,
        { cadence: 'essential' },
        'ussd',
        `member:${member.memberNo}`,
        NOW,
      );

      expect(settings).toMatchObject({
        memberNo: member.memberNo,
        displayName: 'Ada Pref',
        cadence: 'essential',
        updatedAt: NOW.toISOString(),
      });

      const audit = await db.query<Record<string, string | null>>(
        `select field, from_value, to_value, source, actor
           from notification_preference_events
          where member_id = $1`,
        [member.id],
      );
      expect(audit).toEqual([
        {
          field: 'cadence',
          from_value: 'all',
          to_value: 'essential',
          source: 'ussd',
          actor: `member:${member.memberNo}`,
        },
      ]);
    });

    it('appends a second audit row even when the values are equal', async () => {
      const member = await seedMember(db, 'M-WRITE-CAD-2', 'Bisi');
      await repo.setCadence(member.memberNo, { cadence: 'minimal' }, 'admin', 'officer', NOW);
      await repo.setCadence(member.memberNo, { cadence: 'minimal' }, 'admin', 'officer', LATER);

      const audit = await db.query<Record<string, string | null>>(
        `select from_value, to_value
           from notification_preference_events
          where member_id = $1 and field = 'cadence'
          order by at`,
        [member.id],
      );
      expect(audit).toEqual([
        { from_value: 'all', to_value: 'minimal' },
        { from_value: 'minimal', to_value: 'minimal' },
      ]);
    });

    it('404s an unknown member', async () => {
      await expect(
        repo.setCadence('M-WRITE-NOBODY', { cadence: 'all' }, 'ussd', 'member:nobody', NOW),
      ).rejects.toMatchObject({ code: 'not_found' });
    });
  });

  describe('createMute', () => {
    it('snapshots the event name, computes the expiry and audits the create', async () => {
      const member = await seedMember(db, 'M-WRITE-MUTE-1', 'Kofi');
      const row = await repo.createMute(
        member.memberNo,
        { scopeType: 'event', scopeId: eventId, durationDays: 30 },
        'ussd',
        `member:${member.memberNo}`,
        NOW,
      );

      expect(row).toMatchObject({
        kind: 'event_mute',
        memberNo: member.memberNo,
        displayName: 'Kofi Pref',
        scopeId: eventId,
        scope: 'The Convention',
        channel: null,
        source: 'ussd',
      });
      expect(row.expiresAt).toBe(new Date(NOW.getTime() + 30 * DAY_MS).toISOString());

      const [audit] = await db.query<Record<string, string | null>>(
        `select field, from_value, to_value, source, actor
           from notification_preference_events
          where member_id = $1 and field = 'mute_create'`,
        [member.id],
      );
      expect(audit).toMatchObject({
        field: 'mute_create',
        from_value: null,
        to_value: `event:${eventId}`,
        source: 'ussd',
      });
    });

    it('snapshots a named period and its duration', async () => {
      const member = await seedMember(db, 'M-WRITE-MUTE-2', 'Yaa');
      const row = await repo.createMute(
        member.memberNo,
        { scopeType: 'period', scopeId: 'home-cells', durationDays: 365 },
        'admin',
        'officer',
        NOW,
      );
      expect(row).toMatchObject({
        kind: 'period_mute',
        scopeId: 'home-cells',
        scope: 'Home Cells',
        source: 'admin',
      });
      expect(row.expiresAt).toBe(new Date(NOW.getTime() + 365 * DAY_MS).toISOString());
    });

    it('revokes the live mute of the same scope before inserting the new one', async () => {
      const member = await seedMember(db, 'M-WRITE-MUTE-3', 'Ama');
      const first = await repo.createMute(
        member.memberNo,
        { scopeType: 'event', scopeId: eventId, durationDays: 30 },
        'ussd',
        'member:ama',
        NOW,
      );
      const second = await repo.createMute(
        member.memberNo,
        { scopeType: 'event', scopeId: eventId, durationDays: 90 },
        'ussd',
        'member:ama',
        LATER,
      );

      const [revoked] = await db.query<{ revoked_at: string | null }>(
        `select revoked_at from notification_mutes where id = $1`,
        [first.id],
      );
      expect(revoked!.revoked_at).not.toBeNull();
      expect(second.id).not.toBe(first.id);
      expect(second.expiresAt).toBe(new Date(LATER.getTime() + 90 * DAY_MS).toISOString());

      const [live] = await db.query<{ n: number }>(
        `select (count(*) filter (where revoked_at is null))::int as n
           from notification_mutes where member_id = $1`,
        [member.id],
      );
      expect(live!.n).toBe(1);
    });

    it('404s an unknown member and 422s an unknown event or period', async () => {
      const member = await seedMember(db, 'M-WRITE-MUTE-4', 'Esi');

      await expect(
        repo.createMute(
          'M-WRITE-NOBODY',
          { scopeType: 'event', scopeId: eventId, durationDays: 30 },
          'ussd',
          'member:nobody',
          NOW,
        ),
      ).rejects.toMatchObject({ code: 'not_found' });

      await expect(
        repo.createMute(
          member.memberNo,
          { scopeType: 'event', scopeId: randomUUID(), durationDays: 30 },
          'ussd',
          'member:esi',
          NOW,
        ),
      ).rejects.toBeInstanceOf(ValidationError);

      await expect(
        repo.createMute(
          member.memberNo,
          { scopeType: 'period', scopeId: 'not-a-period', durationDays: 30 },
          'ussd',
          'member:esi',
          NOW,
        ),
      ).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe('createBlock and its notice', () => {
    it('writes the row, the audit and the system message, and sends once on email', async () => {
      const member = await seedMember(db, 'M-WRITE-BLOCK-1', 'Bisi');
      const before = { emails: senders.emails.length, messages: senders.messages.length };

      // SMS is blocked; email stays open and takes the notice.
      const row = await repo.createBlock(
        member.memberNo,
        { channel: 'sms', durationDays: 30, reason: '  Asked in USSD  ' },
        'admin',
        'officer-1',
        NOW,
      );

      expect(row).toMatchObject({
        kind: 'channel_block',
        memberNo: member.memberNo,
        channel: 'sms',
        source: 'admin',
      });
      expect(row.expiresAt).toBe(new Date(NOW.getTime() + 30 * DAY_MS).toISOString());

      const [block] = await db.query<{ reason: string | null }>(
        `select reason from member_channel_blocks where id = $1`,
        [row.id],
      );
      expect(block!.reason).toBe('Asked in USSD');

      const [audit] = await db.query<Record<string, string | null>>(
        `select field, from_value, to_value, source, actor
           from notification_preference_events
          where member_id = $1 and field = 'block_create'`,
        [member.id],
      );
      expect(audit).toMatchObject({
        field: 'block_create',
        from_value: null,
        to_value: 'sms',
        source: 'admin',
        actor: 'officer-1',
      });

      // Exactly one email, carrying the title as its subject.
      expect(senders.emails.length - before.emails).toBe(1);
      expect(senders.messages.length - before.messages).toBe(0);
      expect(senders.emails.at(-1)).toEqual({
        to: member.email,
        subject: 'SMS blocked',
        body: 'Your SMS notifications are blocked until 9 Dec 2026. Reason: Asked in USSD. Inbox messages still arrive.',
      });

      const messages = await db.query<Record<string, unknown>>(
        `select kind, title, body_text, instance_id, event_id
           from notification_messages where member_id = $1`,
        [member.id],
      );
      expect(messages).toEqual([
        {
          kind: 'system',
          title: 'SMS blocked',
          body_text:
            'Your SMS notifications are blocked until 9 Dec 2026. Reason: Asked in USSD. Inbox messages still arrive.',
          instance_id: null,
          event_id: null,
        },
      ]);
    });

    it('skips the blocked channel and sends on the next best one', async () => {
      const member = await seedMember(db, 'M-WRITE-BLOCK-2', 'Nana');
      const before = senders.messages.length;

      // Blocking email makes the notice take WhatsApp.
      const row = await repo.createBlock(
        member.memberNo,
        { channel: 'email', durationDays: 90 },
        'ussd',
        'member:nana',
        NOW,
      );

      expect(row.channel).toBe('email');
      expect(senders.messages.slice(before)).toEqual([
        {
          channel: 'whatsapp',
          to: member.whatsapp,
          body: 'Your Email notifications are blocked until 7 Feb 2027. Inbox messages still arrive.',
        },
      ]);
    });

    it('sends nothing when every channel is blocked, but writes the system message', async () => {
      const member = await seedMember(db, 'M-WRITE-BLOCK-3', 'Kwame');
      await repo.createBlock(
        member.memberNo,
        { channel: 'email', durationDays: 30 },
        'ussd',
        'member:kwame',
        NOW,
      );
      await repo.createBlock(
        member.memberNo,
        { channel: 'whatsapp', durationDays: 30 },
        'ussd',
        'member:kwame',
        NOW,
      );

      const before = { emails: senders.emails.length, messages: senders.messages.length };
      const row = await repo.createBlock(
        member.memberNo,
        { channel: 'sms', durationDays: 30 },
        'ussd',
        'member:kwame',
        NOW,
      );

      expect(row.channel).toBe('sms');
      expect(senders.emails.length - before.emails).toBe(0);
      expect(senders.messages.length - before.messages).toBe(0);

      const [count] = await db.query<{ n: number }>(
        `select count(*)::int as n from notification_messages
          where member_id = $1 and kind = 'system'`,
        [member.id],
      );
      expect(count!.n).toBe(3);
    });

    it('a failed send is logged and never fails the block', async () => {
      const member = await seedMember(db, 'M-WRITE-BLOCK-4', 'Abena');
      const warns: Array<{ fields: unknown; message: string }> = [];
      const logger = {
        warn: (fields: unknown, message: string) => {
          warns.push({ fields, message });
        },
      } as unknown as NotificationPreferenceRepositoryOptions['logger'];
      const failing = new NotificationPreferenceRepository(db, {
        senders: {
          email: {
            async send(): Promise<void> {
              throw new Error('provider down');
            },
          },
          whatsapp: senders.senders.whatsapp,
          sms: senders.senders.sms,
        },
        logger,
      });

      const before = { emails: senders.emails.length, messages: senders.messages.length };
      const row = await failing.createBlock(
        member.memberNo,
        { channel: 'sms', durationDays: 30 },
        'admin',
        'officer-2',
        NOW,
      );

      expect(row.channel).toBe('sms');
      expect(senders.emails.length - before.emails).toBe(0);
      expect(senders.messages.length - before.messages).toBe(0);
      expect(warns).toEqual([
        { fields: { channel: 'email' }, message: 'block notice send failed' },
      ]);

      const [block] = await db.query<{ revoked_at: string | null }>(
        `select revoked_at from member_channel_blocks where id = $1`,
        [row.id],
      );
      expect(block!.revoked_at).toBeNull();
      const [message] = await db.query<{ n: number }>(
        `select count(*)::int as n from notification_messages
          where member_id = $1 and kind = 'system'`,
        [member.id],
      );
      expect(message!.n).toBe(1);
      const [audit] = await db.query<{ n: number }>(
        `select count(*)::int as n from notification_preference_events
          where member_id = $1 and field = 'block_create'`,
        [member.id],
      );
      expect(audit!.n).toBe(1);
    });
  });

  describe('markRead and readAll', () => {
    it('marks once, is member-scoped and writes no audit row', async () => {
      const member = await seedMember(db, 'M-WRITE-READ-1', 'Adjoa');
      const other = await seedMember(db, 'M-WRITE-READ-2', 'Kojo');
      const first = await seedSystemMessage(db, member.id, 'Blocked');
      const second = await seedSystemMessage(db, member.id, 'Another');

      const read = await repo.markRead(member.memberNo, first, NOW);
      expect(read.readAt).toBe(NOW.toISOString());

      const again = await repo.markRead(member.memberNo, first, LATER);
      expect(again.readAt).toBe(NOW.toISOString());

      await expect(repo.markRead(other.memberNo, first, NOW)).rejects.toMatchObject({
        code: 'not_found',
      });
      await expect(repo.markRead(member.memberNo, randomUUID(), NOW)).rejects.toMatchObject({
        code: 'not_found',
      });

      expect(await repo.readAll(member.memberNo, LATER)).toEqual({ marked: 1 });
      expect(await repo.readAll(member.memberNo, LATER)).toEqual({ marked: 0 });
      expect(second).toBeTruthy();

      const [audit] = await db.query<{ n: number }>(
        `select count(*)::int as n from notification_preference_events where member_id = $1`,
        [member.id],
      );
      expect(audit!.n).toBe(0);
    });
  });

  describe('inboxFor', () => {
    it('pages two messages created in the same millisecond without skipping one', async () => {
      const member = await seedMember(db, 'M-WRITE-INBOX-1', 'Naa');
      // Explicit instants a few microseconds apart: a cursor built from the
      // millisecond-truncated `created_at` would place the page boundary after
      // the older row too, and its page would come back empty.
      await db.query(
        `insert into notification_messages (member_id, kind, title, body_text, created_at)
         values ($1, 'system', 'Older', 'Older body', '2026-12-10T09:00:00.123456Z'),
                ($1, 'system', 'Newer', 'Newer body', '2026-12-10T09:00:00.123999Z')`,
        [member.id],
      );

      const first = await repo.inboxFor(member.memberNo, undefined, 1);
      expect(first.items).toHaveLength(1);
      expect(first.items[0]!.title).toBe('Newer');
      expect(first.nextCursor).toBeTruthy();

      const second = await repo.inboxFor(member.memberNo, first.nextCursor, 1);
      expect(second.items).toHaveLength(1);
      expect(second.items[0]!.title).toBe('Older');
    });
  });

  describe('the create’s authorisation pair on live rows', () => {
    it('reads the pair an officer’s create recorded, on the page list and the settings read', async () => {
      const member = await seedMember(db, 'M-WRITE-AUTH-1', 'Ama');
      const mute = await repo.createMute(
        member.memberNo,
        {
          scopeType: 'event',
          scopeId: eventId,
          durationDays: 30,
          authorisedVia: 'in_person',
          reference: 'Asked at the desk',
        },
        'admin',
        'officer',
        NOW,
      );
      const block = await repo.createBlock(
        member.memberNo,
        {
          channel: 'sms',
          durationDays: 30,
          authorisedVia: 'phone',
          reference: 'Called the member',
        },
        'admin',
        'officer',
        NOW,
      );

      const list = await repo.list(NOW);
      expect(list.find((row) => row.id === mute.id)?.authorisedVia).toBe('in_person');
      expect(list.find((row) => row.id === block.id)?.authorisedVia).toBe('phone');

      const settings = await repo.settingsFor(member.memberNo, NOW);
      expect(settings.mutes.find((row) => row.id === mute.id)?.authorisedVia).toBe('in_person');
      expect(settings.blocks.find((row) => row.id === block.id)?.authorisedVia).toBe('phone');
    });

    it('reads null for a member-set row and for a legacy row with no pair', async () => {
      const member = await seedMember(db, 'M-WRITE-AUTH-2', 'Bisi');
      const memberMute = await repo.createMute(
        member.memberNo,
        { scopeType: 'event', scopeId: eventId, durationDays: 30 },
        'ussd',
        `member:${member.memberNo}`,
        NOW,
      );

      // A row shaped the way the register stored one before the pair was ever
      // written: no create event, so no pair to read.
      const [legacy] = await db.query<{ id: string }>(
        `insert into notification_mutes
           (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
            created_by, source, created_at)
         values ($1, 'period', 'home-cells', 'Home Cells', 90, $2, 'officer', 'admin', $3)
         returning id`,
        [member.id, new Date(NOW.getTime() + 90 * DAY_MS), NOW],
      );

      const list = await repo.list(NOW);
      expect(list.find((row) => row.id === memberMute.id)?.authorisedVia).toBeNull();
      expect(list.find((row) => row.id === legacy!.id)?.authorisedVia).toBeNull();
    });

    it('keeps a lift’s pair from overwriting the create’s', async () => {
      const member = await seedMember(db, 'M-WRITE-AUTH-3', 'Esi');
      const first = await repo.createMute(
        member.memberNo,
        {
          scopeType: 'event',
          scopeId: eventId,
          durationDays: 30,
          authorisedVia: 'phone',
          reference: 'Called',
        },
        'admin',
        'officer',
        NOW,
      );
      // The lift records a pair of its own, on a later event.
      await repo.liftMute(
        member.memberNo,
        first.id,
        'admin',
        'officer',
        { authorisedVia: 'in_person', reference: 'Asked at the lift' },
        LATER,
      );
      // A member sets the same scope again: the live row has no pair, and
      // neither the lift’s nor the first create’s pair may leak onto it.
      const second = await repo.createMute(
        member.memberNo,
        { scopeType: 'event', scopeId: eventId, durationDays: 90 },
        'ussd',
        `member:${member.memberNo}`,
        new Date(LATER.getTime() + 60_000),
      );

      const settings = await repo.settingsFor(member.memberNo, new Date(LATER.getTime() + 60_000));
      expect(settings.mutes).toHaveLength(1);
      expect(settings.mutes[0]!.id).toBe(second.id);
      expect(settings.mutes[0]!.authorisedVia).toBeNull();
    });
  });

  describe('the widened lifts', () => {
    it('writes a null pair for a USSD lift', async () => {
      const member = await seedMember(db, 'M-WRITE-LIFT-1', 'Akua');
      const mute = await repo.createMute(
        member.memberNo,
        { scopeType: 'event', scopeId: eventId, durationDays: 30 },
        'admin',
        'officer',
        NOW,
      );

      const lifted = await repo.liftMute(
        member.memberNo,
        mute.id,
        'ussd',
        `member:${member.memberNo}`,
        {},
        LATER,
      );
      expect(lifted).toMatchObject({ id: mute.id, revokedBy: `member:${member.memberNo}` });

      const [audit] = await db.query<Record<string, string | null>>(
        `select source, actor, authorised_via, reference
           from notification_preference_events
          where member_id = $1 and field = 'mute_lift'`,
        [member.id],
      );
      expect(audit).toEqual({
        source: 'ussd',
        actor: `member:${member.memberNo}`,
        authorised_via: null,
        reference: null,
      });
    });

    it('keeps the portal lift pair and its admin source', async () => {
      const member = await seedMember(db, 'M-WRITE-LIFT-2', 'Yaw');
      const block = await repo.createBlock(
        member.memberNo,
        { channel: 'sms', durationDays: 30 },
        'admin',
        'officer',
        NOW,
      );

      const lifted = await repo.liftBlock(
        member.memberNo,
        block.id,
        'admin',
        'officer-3',
        { authorisedVia: 'in_person', reference: 'Asked at the desk' },
        LATER,
      );
      expect(lifted).toMatchObject({ id: block.id, revokedBy: 'officer-3' });

      const [audit] = await db.query<Record<string, string | null>>(
        `select source, actor, authorised_via, reference
           from notification_preference_events
          where member_id = $1 and field = 'block_lift'`,
        [member.id],
      );
      expect(audit).toEqual({
        source: 'admin',
        actor: 'officer-3',
        authorised_via: 'in_person',
        reference: 'Asked at the desk',
      });
    });
  });
});

/**
 * The same contract on the pooled `pg` driver. Set `TEST_DATABASE_URL` to a
 * scratch server (never production) that allows creating databases; the block
 * migrates a database of its own and drops it afterwards. Skipped otherwise.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)('the notification preference writes (pooled pg)', () => {
  let db: Db;
  let repo: NotificationPreferenceRepository;
  let senders: CapturingSenders;
  let eventId: string;

  beforeAll(async () => {
    db = await createScratchPgDb(testDatabaseUrl!);
    await migrate(db);
    senders = capturingSenders();
    repo = new NotificationPreferenceRepository(db, { senders: senders.senders });
    const seeded = await seedEvent(db, SEED_EVENT);
    eventId = seeded.eventId;
  });

  afterAll(async () => {
    await db.close();
  });

  it('runs every write and the block notice against Postgres', async () => {
    const member = await seedMember(db, 'PG-WRITE-1', 'Pam');

    const settings = await repo.setCadence(
      member.memberNo,
      { cadence: 'essential' },
      'ussd',
      'member:pam',
      NOW,
    );
    expect(settings).toMatchObject({ cadence: 'essential', updatedAt: NOW.toISOString() });

    const mute = await repo.createMute(
      member.memberNo,
      { scopeType: 'event', scopeId: eventId, durationDays: 30 },
      'ussd',
      'member:pam',
      NOW,
    );
    expect(mute).toMatchObject({ kind: 'event_mute', scope: 'The Convention' });
    expect(mute.expiresAt).toBe(new Date(NOW.getTime() + 30 * DAY_MS).toISOString());

    // Supersession: the second mute revokes the first, leaving exactly one live.
    const secondMute = await repo.createMute(
      member.memberNo,
      { scopeType: 'event', scopeId: eventId, durationDays: 90 },
      'ussd',
      'member:pam',
      LATER,
    );
    expect(secondMute.id).not.toBe(mute.id);
    const [revoked] = await db.query<{ revoked_at: string | null }>(
      `select revoked_at from notification_mutes where id = $1`,
      [mute.id],
    );
    expect(revoked!.revoked_at).not.toBeNull();
    const [live] = await db.query<{ n: number }>(
      `select (count(*) filter (where revoked_at is null))::int as n
         from notification_mutes where member_id = $1`,
      [member.id],
    );
    expect(live!.n).toBe(1);

    // The create's authorisation pair rides the live row, joined from the
    // create event (FR-50, FR-51) - the same join on the real driver.
    const officerMute = await repo.createMute(
      member.memberNo,
      {
        scopeType: 'period',
        scopeId: 'home-cells',
        durationDays: 30,
        authorisedVia: 'phone',
        reference: 'Called the member',
      },
      'admin',
      'officer',
      LATER,
    );
    const settingsAfter = await repo.settingsFor(member.memberNo, LATER);
    expect(settingsAfter.mutes.find((row) => row.id === officerMute.id)?.authorisedVia).toBe(
      'phone',
    );

    const before = senders.emails.length;
    const block = await repo.createBlock(
      member.memberNo,
      { channel: 'sms', durationDays: 30 },
      'admin',
      'officer',
      NOW,
    );
    expect(block.channel).toBe('sms');
    expect(senders.emails.length - before).toBe(1);
    expect(senders.emails.at(-1)?.body).toBe(
      'Your SMS notifications are blocked until 9 Dec 2026. Inbox messages still arrive.',
    );

    const [message] = await db.query<Record<string, unknown>>(
      `select kind, instance_id, event_id from notification_messages where member_id = $1`,
      [member.id],
    );
    expect(message).toEqual({ kind: 'system', instance_id: null, event_id: null });

    const messageId = await seedSystemMessage(db, member.id, 'A pending message');
    const read = await repo.markRead(member.memberNo, messageId, NOW);
    expect(read.readAt).toBe(NOW.toISOString());
    // Idempotent: the second call keeps the first `readAt`.
    const again = await repo.markRead(member.memberNo, messageId, LATER);
    expect(again.readAt).toBe(NOW.toISOString());

    expect(await repo.readAll(member.memberNo, LATER)).toEqual({ marked: 1 });
    expect(await repo.readAll(member.memberNo, LATER)).toEqual({ marked: 0 });

    await expect(
      repo.createMute(
        member.memberNo,
        { scopeType: 'event', scopeId: randomUUID(), durationDays: 30 },
        'ussd',
        'member:pam',
        NOW,
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('reports the whole inbox’s pending total on every page and honours limit', async () => {
    const member = await seedMember(db, 'PG-INBOX-1', 'Naa');
    for (let index = 1; index <= 3; index += 1) {
      await seedSystemMessage(db, member.id, `Notice ${index}`);
    }

    const first = await repo.inboxFor(member.memberNo, undefined, 1);
    expect(first.pendingCount).toBe(3);
    expect(first.items).toHaveLength(1);
    expect(first.nextCursor).toBeTruthy();

    const second = await repo.inboxFor(member.memberNo, first.nextCursor, 1);
    expect(second.pendingCount).toBe(3);
    expect(second.items).toHaveLength(1);
    expect(second.items[0]!.id).not.toBe(first.items[0]!.id);

    const third = await repo.inboxFor(member.memberNo, second.nextCursor, 1);
    expect(third.pendingCount).toBe(3);
    expect(third.items).toHaveLength(1);

    // The cursor over the last real page's row points past the end: no items,
    // but the member's pending total is still the whole inbox's (N-10).
    const last = third.items[0]!;
    const past = encodeCursor({
      r: last.readAt !== null,
      c: last.createdAt,
      i: last.id,
    });
    const empty = await repo.inboxFor(member.memberNo, past, 1);
    expect(empty.items).toEqual([]);
    expect(empty.pendingCount).toBe(3);
  });

  it('sends nothing when every channel is blocked, but writes the system message', async () => {
    const member = await seedMember(db, 'PG-WRITE-3', 'Adjoa');
    await repo.createBlock(
      member.memberNo,
      { channel: 'email', durationDays: 30 },
      'ussd',
      'member:adjoa',
      NOW,
    );
    await repo.createBlock(
      member.memberNo,
      { channel: 'whatsapp', durationDays: 30 },
      'ussd',
      'member:adjoa',
      NOW,
    );

    const before = { emails: senders.emails.length, messages: senders.messages.length };
    const row = await repo.createBlock(
      member.memberNo,
      { channel: 'sms', durationDays: 30 },
      'ussd',
      'member:adjoa',
      NOW,
    );

    expect(row.channel).toBe('sms');
    expect(senders.emails.length - before.emails).toBe(0);
    expect(senders.messages.length - before.messages).toBe(0);

    const [count] = await db.query<{ n: number }>(
      `select count(*)::int as n from notification_messages
        where member_id = $1 and kind = 'system'`,
      [member.id],
    );
    expect(count!.n).toBe(3);
  });

  it('lifts with the source the caller supplies', async () => {
    const member = await seedMember(db, 'PG-WRITE-2', 'Kweku');
    const block = await repo.createBlock(
      member.memberNo,
      { channel: 'sms', durationDays: 30 },
      'admin',
      'officer',
      NOW,
    );

    await repo.liftBlock(member.memberNo, block.id, 'ussd', 'member:kweku', {}, LATER);

    const [audit] = await db.query<Record<string, string | null>>(
      `select source, actor, authorised_via, reference
         from notification_preference_events
        where member_id = $1 and field = 'block_lift'`,
      [member.id],
    );
    expect(audit).toEqual({
      source: 'ussd',
      actor: 'member:kweku',
      authorised_via: null,
      reference: null,
    });
  });
});
