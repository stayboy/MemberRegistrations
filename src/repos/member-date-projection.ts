import type { DbClient } from '../db/sql.js';
import { memberMatchesEventAudiences } from '../domain/event-audiences.js';
import { audienceRegister } from './audience-members.js';
import { audienceRules, eventAudiences } from './event-audiences.js';

/**
 * Projected member-date sends on the publish preview (member-notifications spec
 * Q18): eligible audience count × occurrence-anchored slots per year, across the
 * member-date events a template selects. There is no hard cap; a warning is
 * shown above the threshold.
 */
export const MEMBER_DATE_SEND_WARNING_THRESHOLD = 300;

export interface MemberDateProjectionSlot {
  anchor: string;
}

export interface MemberDateProjection {
  projectedMemberDateSends: number;
  memberDateSendWarning: boolean;
  memberDateSendWarningThreshold: number;
}

function occurrenceSlotsPerYear(slots: readonly MemberDateProjectionSlot[]): number {
  const occurrenceAnchored = slots.filter(
    (slot) => slot.anchor === 'occurrence_start' || slot.anchor === 'occurrence_end',
  ).length;
  // The member-date default plan is announce + reminder per occurrence.
  return slots.length === 0 ? 2 : occurrenceAnchored;
}

export async function projectedMemberDateSends(
  db: DbClient,
  eventIds: readonly string[],
  slots: readonly MemberDateProjectionSlot[],
  now: Date = new Date(),
): Promise<MemberDateProjection> {
  if (eventIds.length === 0) {
    return {
      projectedMemberDateSends: 0,
      memberDateSendWarning: false,
      memberDateSendWarningThreshold: MEMBER_DATE_SEND_WARNING_THRESHOLD,
    };
  }
  const events = await db.query<{
    id: string;
    member_date_field: 'dob' | 'joined_on' | 'wedding_on';
  }>(
    `select e.id, e.member_date_field
       from events e
      where e.id = any($1::uuid[])
        and e.event_type = 'non_attended'
        and e.occurrence_source = 'member_date'
        and e.status <> 'archived'`,
    [eventIds],
  );
  if (events.length === 0) {
    return {
      projectedMemberDateSends: 0,
      memberDateSendWarning: false,
      memberDateSendWarningThreshold: MEMBER_DATE_SEND_WARNING_THRESHOLD,
    };
  }
  const today = now.toISOString().slice(0, 10);
  const register = await audienceRegister(db, today);
  const perYear = occurrenceSlotsPerYear(slots);
  let total = 0;
  for (const event of events) {
    const rules = audienceRules(await eventAudiences(db, event.id));
    const eligible = register.filter((member) => {
      const anchor =
        event.member_date_field === 'joined_on'
          ? member.joinedOn
          : event.member_date_field === 'wedding_on'
            ? (member.weddingOn ?? null)
            : member.dob;
      return anchor !== null && memberMatchesEventAudiences(rules, member, today);
    }).length;
    total += eligible * perYear;
  }
  return {
    projectedMemberDateSends: total,
    memberDateSendWarning: total > MEMBER_DATE_SEND_WARNING_THRESHOLD,
    memberDateSendWarningThreshold: MEMBER_DATE_SEND_WARNING_THRESHOLD,
  };
}
