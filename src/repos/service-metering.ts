import type { Db, DbClient, Row } from '../db/sql.js';

/**
 * SP-FR-4 shared admission for notification plan instances (Q24).
 *
 * One admission point in shared fan-out for slots and triggers alike: reserve
 * one `channel_out` unit per projected delivery on each channel, refuse the
 * whole instance atomically with `plan_allowance` when any channel's allowance
 * is short, and finalise to the actual `sent` delivery count (0 on a failed,
 * skipped or cancelled delivery). The `service_usage` ledger's non-adjustment
 * reservation key is one row per (kind, channel, instance_ref), so an instance
 * carries one reservation row per channel with the quantity it reserved.
 */

const CHANNELS = ['email', 'sms', 'whatsapp'] as const;
export type MeteringChannel = (typeof CHANNELS)[number];
export type ProjectedCounts = Record<MeteringChannel, number>;

export function instanceMeteringRef(instanceId: string, channel: string): string {
  return `instance:${instanceId}:${channel}`;
}

function utcMonthStart(now: Date): string {
  return `${now.toISOString().slice(0, 7)}-01`;
}

interface ActivePlan extends Row {
  plan_id: string;
  limits: unknown;
}

async function activePlan(
  client: DbClient,
): Promise<{ planId: string; limits: Record<string, unknown> } | null> {
  const [row] = await client.query<ActivePlan>(
    `select s.plan_id, p.limits
       from service_plan_settings s
       join service_plans p on p.id = s.plan_id
      where s.id = 'church'`,
  );
  if (!row) return null;
  const limits =
    typeof row.limits === 'string'
      ? (JSON.parse(row.limits) as Record<string, unknown>)
      : ((row.limits ?? {}) as Record<string, unknown>);
  return { planId: row.plan_id, limits };
}

export interface MeteringAdmission {
  admitted: boolean;
  /** Per-channel units over the active limit, when refused. */
  shortfall: Record<string, number>;
  message: string | null;
}

/**
 * Reserve one unit per projected delivery on each channel for one instance, in
 * one transaction. Any channel short rolls the whole reservation back and the
 * result names each shortfall; the caller cancels the instance with
 * `plan_allowance` and writes no inbox or delivery row.
 */
export async function admitInstanceMetering(
  db: Db,
  instanceId: string,
  projected: Partial<ProjectedCounts>,
  now: Date = new Date(),
): Promise<MeteringAdmission> {
  const periodStart = utcMonthStart(now);
  try {
    return await db.transaction(async (tx) => {
      const plan = await activePlan(tx);
      if (!plan) return { admitted: true, shortfall: {}, message: null };
      const shortfall: Record<string, number> = {};

      for (const channel of CHANNELS) {
        const quantity = Math.max(0, Math.floor(Number(projected[channel] ?? 0)));
        if (quantity === 0) continue;
        const rawLimit = plan.limits[channel];
        if (rawLimit === undefined || rawLimit === null) continue;
        const limit = Number(rawLimit);
        const ref = instanceMeteringRef(instanceId, channel);

        const [existing] = await tx.query<{ id: string }>(
          `select id from service_usage
            where kind = 'channel_out' and channel = $1::text and instance_ref = $2::text
              and adjustment = false
            limit 1`,
          [channel, ref],
        );
        if (!existing) {
          await tx.query(
            `insert into service_usage
               (plan_id, kind, channel, period_start, instance_ref, quantity, status, adjustment)
             values ($1::text, 'channel_out', $2::text, $3::date, $4::text, $5::int,
                     'reserved', false)`,
            [plan.planId, channel, periodStart, ref, quantity],
          );
        }

        const [sum] = await tx.query<{ used: number | string }>(
          `select coalesce(sum(quantity), 0)::int as used
             from service_usage
            where kind = 'channel_out' and channel = $1::text and period_start = $2::date`,
          [channel, periodStart],
        );
        const used = Number(sum?.used ?? 0);
        if (used > limit) shortfall[channel] = used - limit;
      }

      if (Object.keys(shortfall).length > 0) {
        // Roll back the reservations inserted above: the transaction must leave
        // no reservation behind on a refused instance.
        throw { allowanceShortfall: shortfall };
      }
      return { admitted: true, shortfall: {}, message: null };
    });
  } catch (error) {
    const shortfall = (error as { allowanceShortfall?: Record<string, number> }).allowanceShortfall;
    if (shortfall) {
      const named = Object.entries(shortfall)
        .map(([channel, units]) => `${channel} short by ${units}`)
        .join(', ');
      return {
        admitted: false,
        shortfall,
        message: `The active plan allowance is exhausted for this notice: ${named}`,
      };
    }
    throw error;
  }
}

/**
 * The read-only projection the trigger preview/response uses to name a
 * shortfall before fan-out runs. It never reserves anything.
 */
export async function projectedAllowanceShortfall(
  db: DbClient,
  projected: Partial<ProjectedCounts>,
  now: Date = new Date(),
): Promise<Record<string, number>> {
  const plan = await activePlan(db);
  if (!plan) return {};
  const periodStart = utcMonthStart(now);
  const shortfall: Record<string, number> = {};
  for (const channel of CHANNELS) {
    const quantity = Math.max(0, Math.floor(Number(projected[channel] ?? 0)));
    if (quantity === 0) continue;
    const rawLimit = plan.limits[channel];
    if (rawLimit === undefined || rawLimit === null) continue;
    const limit = Number(rawLimit);
    const [sum] = await db.query<{ used: number | string }>(
      `select coalesce(sum(quantity), 0)::int as used
         from service_usage
        where kind = 'channel_out' and channel = $1::text and period_start = $2::date`,
      [channel, periodStart],
    );
    const used = Number(sum?.used ?? 0);
    if (used + quantity > limit) shortfall[channel] = used + quantity - limit;
  }
  return shortfall;
}

/**
 * Finalise an instance's channel reservation to the actual `sent` count. The
 * instance-level reservation is updated in place as deliveries settle, so
 * skipped, failed and cancelled rows contribute zero.
 */
export async function syncInstanceMetering(
  db: DbClient,
  instanceId: string,
  channel: string,
  now: Date = new Date(),
): Promise<void> {
  const ref = instanceMeteringRef(instanceId, channel);
  const [row] = await db.query<{ id: string; status: string }>(
    `select id, status from service_usage
      where kind = 'channel_out' and channel = $1::text and instance_ref = $2::text
        and adjustment = false
      limit 1`,
    [channel, ref],
  );
  if (!row) return;
  const [count] = await db.query<{ sent: number | string }>(
    `select count(*) filter (where status = 'sent')::int as sent
       from notification_deliveries
      where instance_id = $1 and channel = $2`,
    [instanceId, channel],
  );
  const sent = Number(count?.sent ?? 0);
  await db.query(
    `update service_usage
        set quantity = $2::int, status = 'final',
            finalized_at = coalesce(finalized_at, $3::timestamptz)
      where id = $1`,
    [row.id, sent, now],
  );
}

/** Finalise every reserved channel of an instance (after fan-out writes rows). */
export async function syncInstanceMeteringAll(
  db: DbClient,
  instanceId: string,
  now: Date = new Date(),
): Promise<void> {
  for (const channel of CHANNELS) await syncInstanceMetering(db, instanceId, channel, now);
}
