import { ageInYears } from '../domain/age.js';
import { memberMatchesEventAudiences } from '../domain/event-audiences.js';
import type { DbClient, Row } from '../db/sql.js';
import { audienceMember } from './audience-members.js';
import { audienceRules, eventAudiences } from './event-audiences.js';

/**
 * A-4 visibility for member-facing occurrence reads (event-audience spec; the
 * occurrence-media round's auth/visibility gate).
 *
 * An occurrence is visible to a member when they match the event's whole
 * audience set at the occurrence date. A minor's occurrence is also visible to
 * that minor's **direct** `guardian` edge (only the direct edge; chains are
 * out of scope). Anonymous callers get no occurrence media listing at all.
 */

interface ViewerRow extends Row {
  id: string;
  dob: string | null;
}

export async function memberViewer(db: DbClient, memberNo: string): Promise<ViewerRow | null> {
  const [row] = await db.query<ViewerRow>(
    `select id, dob::text as dob
       from members
      where lower(member_no) = lower($1) and purged_at is null and archived_at is null`,
    [memberNo],
  );
  return row ?? null;
}

export async function directGuardianChildIds(
  db: DbClient,
  guardianMemberId: string,
): Promise<string[]> {
  const rows = await db.query<{ id: string }>(
    `select m.id
       from member_relationships r
       join members m on m.id = r.member_id
      where r.type = 'guardian'
        and r.related_member_id = $1
        and m.purged_at is null
        and m.archived_at is null`,
    [guardianMemberId],
  );
  return rows.map((row) => row.id);
}

/**
 * True when `viewerMemberId` sees the event at `occurrenceDate`: directly
 * through the event's audience at that date, or because the viewer is the
 * direct guardian of an under-18 member who matches there.
 */
export async function occurrenceVisibleToMember(
  db: DbClient,
  viewerMemberId: string,
  eventId: string,
  occurrenceDate: string,
): Promise<boolean> {
  const rules = audienceRules(await eventAudiences(db, eventId));
  const viewer = await audienceMember(db, viewerMemberId, occurrenceDate);
  if (viewer && memberMatchesEventAudiences(rules, viewer, occurrenceDate)) return true;

  const children = await directGuardianChildIds(db, viewerMemberId);
  for (const childId of children) {
    const [childRow] = await db.query<{ dob: string | null }>(
      `select dob::text as dob from members where id = $1`,
      [childId],
    );
    const age = ageInYears(childRow?.dob ?? null, occurrenceDate);
    if (age === null || age >= 18) continue;
    const child = await audienceMember(db, childId, occurrenceDate);
    if (child && memberMatchesEventAudiences(rules, child, occurrenceDate)) return true;
  }
  return false;
}

/** The same A-4 check when the viewer's AudienceMember was already loaded (USSD). */
export async function occurrenceVisibleViaDirectMinor(
  db: DbClient,
  viewerMemberId: string,
  eventId: string,
  occurrenceDate: string,
): Promise<boolean> {
  const children = await directGuardianChildIds(db, viewerMemberId);
  if (children.length === 0) return false;
  const rules = audienceRules(await eventAudiences(db, eventId));
  for (const childId of children) {
    const [childRow] = await db.query<{ dob: string | null }>(
      `select dob::text as dob from members where id = $1`,
      [childId],
    );
    const age = ageInYears(childRow?.dob ?? null, occurrenceDate);
    if (age === null || age >= 18) continue;
    const child = await audienceMember(db, childId, occurrenceDate);
    if (child && memberMatchesEventAudiences(rules, child, occurrenceDate)) return true;
  }
  return false;
}
