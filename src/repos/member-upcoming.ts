import type { DbClient, Row } from '../db/sql.js';
import type { Cadence, SkipKind } from '../domain/notifications/skip.js';
import { cadenceAllows, evaluateSkip } from '../domain/notifications/skip.js';
import { DELIVERY_CHANNELS } from '../domain/notifications/recipients.js';
import { memberMatchesEventAudiences } from '../domain/event-audiences.js';
import { horizonEnd } from '../domain/notifications/instances.js';
import { audienceMember } from './audience-members.js';
import { audienceRules, eventAudiencesFor } from './event-audiences.js';
import { preferenceStates, resolveRecipients } from './notification-recipients.js';

export interface UpcomingSendRow {
  eventName: string;
  kind: SkipKind;
  /** `YYYY-MM-DD` in UTC (send_at's calendar date). */
  date: string;
}

interface CandidateRow extends Row {
  id: string;
  plan_id: string;
  kind: string;
  occurrence_id: string | null;
  occurrence_date: string | null;
  send_at: Date | string;
  event_id: string;
  event_name: string;
  event_type: 'attended' | 'non_attended';
  occurrence_source: 'series' | 'manual' | 'member_date' | null;
  period_id: string | null;
  occurrence_member_id: string | null;
  audience_date: string;
}

const CANDIDATE_SQL = `
  select i.id, i.plan_id, i.kind, i.occurrence_id,
         i.occurrence_date::text as occurrence_date,
         i.send_at,
         p.event_id,
         e.name as event_name,
         e.event_type,
         e.occurrence_source,
         e.period_id,
         o.member_id as occurrence_member_id,
         coalesce(
           o.date::text,
           i.occurrence_date::text,
           (select min(oc.date)::text from event_occurrences oc
             where oc.event_id = e.id),
           (e.created_at at time zone e.timezone)::date::text
         ) as audience_date
    from notification_slot_instances i
    join notification_plans p on p.id = i.plan_id
    join events e on e.id = p.event_id
    left join event_occurrences o on o.id = i.occurrence_id
   where i.status = 'scheduled'
     and i.send_at >= $1
     and i.send_at <= $2
     and e.status = 'active'
   order by i.send_at asc, e.name asc, i.kind asc, i.id asc
`;

async function cadenceFrame(
  client: DbClient,
  row: CandidateRow,
  instanceId: string,
): Promise<{ hasStarts: boolean; hasLast: boolean; isFirst: boolean; isLast: boolean }> {
  const siblings = await client.query<{ id: string; kind: string }>(
    `select id, kind from notification_slot_instances
      where plan_id = $1 and status <> 'cancelled' and kind <> 'change'
        and (
          ($3::uuid is not null and occurrence_id = $3::uuid)
          or ($3::uuid is null and $2::date is not null
              and coalesce(occurrence_date, '0001-01-01'::date) = $2::date
              and occurrence_id is null)
          or ($3::uuid is null and $2::date is null)
        )
      order by send_at, id`,
    [row.plan_id, row.occurrence_date, row.occurrence_id],
  );
  const kinds = new Set(siblings.map((sibling) => sibling.kind));
  return {
    hasStarts: kinds.has('starts'),
    hasLast: kinds.has('last'),
    isFirst: siblings[0]?.id === instanceId,
    isLast: siblings[siblings.length - 1]?.id === instanceId,
  };
}

function isoDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return date.toISOString().slice(0, 10);
}

/**
 * The Upcoming read (round 3): materialised scheduled sends within the 90-day
 * horizon on active events, addressed to the caller only, with the dispatch
 * skip gates evaluated at each send's own instant. Quiet-held sends stay on
 * their slot date. Soonest first with deterministic ties.
 */
export async function listUpcomingSends(
  db: DbClient,
  memberNo: string,
): Promise<UpcomingSendRow[]> {
  const [caller] = await db.query<{ id: string }>(
    `select id from members
      where lower(member_no) = lower($1) and archived_at is null and purged_at is null`,
    [memberNo],
  );
  if (!caller) return [];

  const now = new Date();
  const horizon = horizonEnd(now);
  const candidates = await db.query<CandidateRow>(CANDIDATE_SQL, [now, horizon]);
  if (candidates.length === 0) return [];

  const audiencesByEvent = await eventAudiencesFor(
    db,
    candidates.map((row) => row.event_id),
  );
  const registerCache = new Map<string, Awaited<ReturnType<typeof audienceMember>>>();

  const selected: Array<{
    sendAt: number;
    eventName: string;
    kind: SkipKind;
    id: string;
    date: string;
  }> = [];

  for (const row of candidates) {
    const audienceDate = row.audience_date;
    const memberDateEvent =
      row.event_type === 'non_attended' && row.occurrence_source === 'member_date';
    // Caller-only: member-date occurrences belong to their member alone; an
    // ordinary occurrence carrying another member is never the caller's.
    if (memberDateEvent) {
      if (row.occurrence_member_id !== caller.id) continue;
    } else if (row.occurrence_member_id !== null) {
      continue;
    }

    if (!registerCache.has(audienceDate)) {
      registerCache.set(audienceDate, await audienceMember(db, caller.id, audienceDate));
    }
    const member = registerCache.get(audienceDate);
    if (!member) continue;
    const rules = audienceRules(audiencesByEvent.get(row.event_id) ?? []);
    if (!memberMatchesEventAudiences(rules, member, audienceDate)) continue;

    const kind = row.kind as SkipKind;
    if (!['announce', 'reminder', 'starts', 'last', 'change'].includes(kind)) continue;
    const sendAt = row.send_at instanceof Date ? row.send_at : new Date(row.send_at);

    const [resolved, states, cadence] = await Promise.all([
      resolveRecipients(db, [caller.id], sendAt),
      preferenceStates(db, [caller.id], row.event_id, row.period_id, sendAt),
      cadenceFrame(db, row, row.id),
    ]);
    const state = states.get(caller.id);
    if (!state) continue;
    const destinations = resolved.destinations.get(caller.id);
    const allowed = cadenceAllows(state.cadence as Cadence, kind, cadence);
    const memberDateSend = memberDateEvent;

    // The row is visible when at least one channel would deliver it: blocked
    // channels are omitted and a send with no reachable channel is dropped.
    let deliverable = false;
    for (const channel of DELIVERY_CHANNELS) {
      const destination = destinations?.get(channel);
      const skip = evaluateSkip({
        channelBlocked: state.blocked.has(channel),
        lifeEventOptOut: memberDateSend && state.lifeEventOptOut,
        eventMuted: state.eventMuted,
        eventMutedKinds: [...state.eventMutedKinds],
        periodMuted: state.periodMuted,
        cadenceAllowed: allowed,
        hasDestination: destination !== undefined,
        kind,
      });
      if (skip === null) {
        deliverable = true;
        break;
      }
    }
    if (!deliverable) continue;

    selected.push({
      sendAt: sendAt.getTime(),
      eventName: row.event_name,
      kind,
      id: row.id,
      date: isoDate(sendAt),
    });
  }

  selected.sort(
    (a, b) =>
      a.sendAt - b.sendAt ||
      (a.eventName < b.eventName ? -1 : a.eventName > b.eventName ? 1 : 0) ||
      (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );

  return selected.map((row) => ({ eventName: row.eventName, kind: row.kind, date: row.date }));
}
