import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPgliteDb } from '../../src/db/pglite.js';
import { migrate } from '../../src/db/migrate.js';
import type { Db } from '../../src/db/sql.js';

/**
 * `0037_notification_replay` and `0038_notification_lift_authorisation`
 * (notifications-r3b, FR-50, FR-52): the replay pointer with its partial
 * indexes, the delivery audit with its closed event set, and the lift's
 * authorisation pair. The unit key is recreated as a partial index, so an
 * original and its replay sit beside each other and a second replay of the
 * same original collides.
 */
let db: Db;

beforeAll(async () => {
  db = await createPgliteDb();
  await migrate(db);
});

afterAll(async () => {
  await db?.close();
});

describe('0037_notification_replay on PGlite', () => {
  it('adds a nullable replay_of pointer and recreates the unit key as partial', async () => {
    const columns = await db.query<{ column_name: string; is_nullable: string }>(
      `select column_name, is_nullable from information_schema.columns
        where table_schema = 'public' and table_name = 'notification_deliveries'
          and column_name = 'replay_of'`,
    );
    expect(columns).toEqual([{ column_name: 'replay_of', is_nullable: 'YES' }]);

    const unit = await db.query<{ indexdef: string }>(
      "select indexdef from pg_indexes where indexname = 'notification_deliveries_unit_key'",
    );
    expect(unit[0]?.indexdef).toMatch(/unique index/i);
    expect(unit[0]?.indexdef).toContain('(instance_id, member_id, channel)');
    expect(unit[0]?.indexdef).toContain('WHERE (replay_of IS NULL)');

    const pointer = await db.query<{ indexdef: string }>(
      "select indexdef from pg_indexes where indexname = 'notification_deliveries_replay_of'",
    );
    expect(pointer[0]?.indexdef).toMatch(/unique index/i);
    expect(pointer[0]?.indexdef).toContain('(replay_of)');
    expect(pointer[0]?.indexdef).toContain('WHERE (replay_of IS NOT NULL)');
  });

  it('creates the delivery audit with its closed event set', async () => {
    const columns = await db.query<{ column_name: string; is_nullable: string }>(
      `select column_name, is_nullable from information_schema.columns
        where table_schema = 'public' and table_name = 'notification_delivery_events'
          and column_name in ('delivery_id', 'actor', 'event', 'replay_of', 'at')
        order by ordinal_position`,
    );
    expect(columns.map((column) => column.column_name)).toEqual([
      'delivery_id',
      'actor',
      'event',
      'replay_of',
      'at',
    ]);
    const [check] = await db.query<{ conname: string }>(
      `select c.conname from pg_constraint c
         join pg_class t on t.oid = c.conrelid
        where c.contype = 'c' and t.relname = 'notification_delivery_events'
          and c.conname = 'notification_delivery_events_event_check'`,
    );
    expect(check?.conname).toBe('notification_delivery_events_event_check');
  });

  it('holds one original and at most one replay beside it per unit', async () => {
    const [audience] = await db.query<{ id: string }>(
      "select id from audiences where system_key = 'everyone'",
    );
    const [event] = await db.query<{ id: string }>(
      `insert into events (event_no, name, status, audience_id)
       values ('EVT-0037-1','Replay probe','active',$1) returning id`,
      [audience!.id],
    );
    const [member] = await db.query<{ id: string }>(
      `insert into members (member_no, created_by, updated_by)
       values ('M-0037-1','seed','seed') returning id`,
    );
    const [plan] = await db.query<{ id: string }>(
      `insert into notification_plans (event_id, created_by, updated_by)
       values ($1,'seed','seed') returning id`,
      [event!.id],
    );
    const [template] = await db.query<{ id: string }>(
      `insert into notification_templates (name, description, created_by, updated_by)
       values ('Replay probe template', 'A probe', 'seed', 'seed') returning id`,
    );
    await db.query(
      `insert into notification_template_revisions
         (template_id, revision, state, created_by, updated_by, published_by, published_at)
       values ($1, 1, 'ready', 'seed', 'seed', 'seed', now())`,
      [template!.id],
    );
    const [revision] = await db.query<{ revision: number }>(
      `insert into notification_plan_revisions
         (plan_id, revision, status, template_id, template_revision, created_by, updated_by)
       values ($1,1,'in_force',$2,1,'seed','seed') returning revision`,
      [plan!.id, template!.id],
    );
    const [slot] = await db.query<{ id: string }>(
      `insert into notification_plan_slots
         (plan_id, revision, slot_id, kind, anchor, offset_minutes, sort_order)
       values ($1,$2,'slot_announce','announce','revision',0,0) returning id`,
      [plan!.id, revision!.revision],
    );
    const [instance] = await db.query<{ id: string }>(
      `insert into notification_slot_instances
         (plan_id, slot_id, kind, revision, send_at)
       values ($1,$2,'announce',$3, now()) returning id`,
      [plan!.id, slot!.id, revision!.revision],
    );
    const [message] = await db.query<{ id: string }>(
      `insert into notification_messages
         (kind, instance_id, event_id, member_id, title, body_text)
       values ('event', $1, $2, $3, 'Probe', 'Body') returning id`,
      [instance!.id, event!.id, member!.id],
    );

    const [original] = await db.query<{ id: string }>(
      `insert into notification_deliveries
         (instance_id, member_id, message_id, channel, routed_via, destination_masked, status)
       values ($1,$2,$3,'sms','own','***0000','sent') returning id`,
      [instance!.id, member!.id, message!.id],
    );

    // The replay row carries the same unit triple; the partial unit key
    // admits one beside its original.
    const [replay] = await db.query<{ id: string }>(
      `insert into notification_deliveries
         (instance_id, member_id, message_id, channel, routed_via, destination_masked, status, replay_of)
       values ($1,$2,$3,'sms','own','***0000','pending',$4) returning id`,
      [instance!.id, member!.id, message!.id, original!.id],
    );
    expect(replay!.id).toBeTruthy();

    // The audit accepts the closed set against a real delivery row and
    // refuses anything outside it.
    await expect(
      db.query(
        `insert into notification_delivery_events (delivery_id, actor, event)
         values ($1, 'seed', 'retry_bulk')`,
        [replay!.id],
      ),
    ).resolves.toBeTruthy();
    await expect(
      db.query(
        `insert into notification_delivery_events (delivery_id, actor, event, replay_of)
         values ($1, 'seed', 'replay', $2)`,
        [replay!.id, original!.id],
      ),
    ).resolves.toBeTruthy();
    await expect(
      db.query(
        `insert into notification_delivery_events (delivery_id, actor, event)
         values ($1, 'seed', 'resend')`,
        [replay!.id],
      ),
    ).rejects.toThrow();

    // A second replay of the same original collides with the pointer's
    // partial unique index.
    await expect(
      db.query(
        `insert into notification_deliveries
           (instance_id, member_id, message_id, channel, routed_via, destination_masked, status, replay_of)
         values ($1,$2,$3,'sms','own','***0000','pending',$4)`,
        [instance!.id, member!.id, message!.id, original!.id],
      ),
    ).rejects.toThrow();

    // A second original for the same unit still collides with the unit key:
    // a replay is not a licence for a duplicate original.
    await expect(
      db.query(
        `insert into notification_deliveries
           (instance_id, member_id, message_id, channel, routed_via, destination_masked, status)
         values ($1,$2,$3,'sms','own','***0000','sent')`,
        [instance!.id, member!.id, message!.id],
      ),
    ).rejects.toThrow();
  });
});

describe('0038_notification_lift_authorisation on PGlite', () => {
  it('adds the authorisation pair with its closed set and pair checks', async () => {
    const columns = await db.query<{ column_name: string; is_nullable: string }>(
      `select column_name, is_nullable from information_schema.columns
        where table_schema = 'public' and table_name = 'notification_preference_events'
          and column_name in ('authorised_via', 'reference')
        order by ordinal_position`,
    );
    expect(columns).toEqual([
      { column_name: 'authorised_via', is_nullable: 'YES' },
      { column_name: 'reference', is_nullable: 'YES' },
    ]);

    const checks = await db.query<{ conname: string }>(
      `select c.conname from pg_constraint c
         join pg_class t on t.oid = c.conrelid
        where c.contype = 'c' and t.relname = 'notification_preference_events'
        order by c.conname`,
    );
    const names = checks.map((row) => row.conname);
    expect(names).toContain('notification_preference_events_authorised_via_check');
    expect(names).toContain('notification_preference_events_authorisation_pair_check');
    expect(names).toContain('notification_preference_events_source_check');

    // Both null together is the ordinary preference write; one without the
    // other is refused; the closed set refuses an unknown channel.
    const pair = (authorisedVia: string | null, reference: string | null) =>
      db.query(
        `insert into notification_preference_events
           (field, source, actor, authorised_via, reference)
         values ('mute_lift','admin','seed',$1,$2)`,
        [authorisedVia, reference],
      );
    await expect(pair(null, null)).resolves.toBeTruthy();
    await expect(pair('in_person', 'Asked after the service')).resolves.toBeTruthy();
    await expect(pair('in_person', null)).rejects.toThrow();
    await expect(pair(null, 'Only a reference')).rejects.toThrow();
    await expect(pair('whatsapp', 'Not a channel')).rejects.toThrow();
  });
});
