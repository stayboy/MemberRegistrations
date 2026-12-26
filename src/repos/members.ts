import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import {
  CardInUseError,
  ConflictError,
  ContactInUseError,
  GuardianChainCycleError,
  GuardianChainTooLongError,
  GuardianChainUnreachableError,
  GuardianNotEligibleError,
  GuardianRequiredError,
  NoContactOrGuardianError,
  NotFoundError,
  SessionClosedError,
  ValidationError,
} from '../errors/domain-errors.js';
import { ageInMonths, ageInYears } from '../domain/age.js';
import { summariseAttendance, type AttendanceCounts } from '../domain/attendance.js';
import {
  assertDate,
  maskContactValue,
  normalizeContactValue,
  type ContactKind,
} from '../domain/contacts.js';
import { seriesStart, todayIn } from '../domain/series.js';
import type { PhotoContentType } from '../domain/photos.js';
import {
  cancelPendingMemberEventRemindersForMember,
  cancelPendingRemindersForMember,
} from './reminders.js';
import { reconcileMemberDateOccurrences } from './member-date-occurrences.js';
import { legacyProjection } from '../domain/audiences.js';
import type { AudienceMember } from '../domain/audience-evaluator.js';
import { memberMatchesEventAudiences } from '../domain/event-audiences.js';
import type { AudienceRule } from '../schemas/audiences.js';
import { audienceMember } from './audience-members.js';
import { audienceRules, eventAudiencesFor } from './event-audiences.js';
import { sessionIsClosed } from './captures.js';
import type { Db, DbClient, OrmClient, ReadDb, Row } from '../db/sql.js';
import {
  memberContactLinks,
  memberContacts,
  members,
  ministryPositions,
  presbyterTitles,
  subscriptionCoverage,
  subscriptions as subscriptionsTable,
} from '../db/schema.js';
import { sqlConstraint, sqlState } from '../errors/sqlstate.js';
import { loadContacts, type ContactDto } from './contacts.js';
import {
  loadActiveConfirmation,
  loadVerifiedContacts,
  type VerifiedContact,
} from './verification.js';
import {
  ShepherdingRepository,
  type OverviewCallsDto,
  type OverviewShepherdDto,
} from './shepherding.js';
import {
  loadCalendar,
  resolveCalendarOccurrences,
  resolveSeriesOccurrences,
} from './occurrences.js';

import {
  GENDERS,
  RELATIONSHIP_TYPES,
  type Gender,
  type RelationshipType,
} from '../domain/member-types.js';
import {
  SubscriptionRepository,
  SUBSCRIPTION_KINDS,
  type SubscriptionDto,
  type SubscriptionKind,
} from './subscriptions.js';

export {
  GENDERS,
  RELATIONSHIP_TYPES,
  SUBSCRIPTION_KINDS,
  type Gender,
  type RelationshipType,
  type SubscriptionDto,
  type SubscriptionKind,
};

export interface MinistryPositionDto {
  code: string;
  label: string;
}

export interface MinistryDto {
  code: string;
  name: string;
  /** The duty the member carries in this ministry; null when none is recorded. */
  position: MinistryPositionDto | null;
}

/** The office a member holds, with the label it had when the title was given. */
export interface PresbyterTitleDto {
  code: string;
  label: string;
  titledOn: string | null;
}

/**
 * The immediate guardian a member's chain starts at, plus the contact the chain
 * resolves to (MR-41). `via` names the members passed after the guardian, so a
 * direct guardian carries an empty list and a two-link chain names its end.
 */
export interface GuardianDto {
  memberNo: string;
  name: string;
  contactMasked: string;
  via: string[];
}

export interface RelationshipDto {
  id: string;
  type: RelationshipType;
  isDependent: boolean;
  memberNo: string;
  name: string;
  gender: Gender;
  age: number | null;
  archived: boolean;
}

export interface AttendanceEntryDto {
  id: string;
  date: string;
  source: 'import' | 'manual';
  /** The event instance this row belongs to, on both series and standalone rows. */
  eventId: string;
  eventName: string;
}

export interface AttendanceSeriesDto extends AttendanceCounts {
  /** Null on a standalone event row, whose entries share one `eventId`. */
  seriesId: string | null;
  seriesName: string | null;
  ministry: string | null;
  entries: AttendanceEntryDto[];
}

/** Page-level attendance for one series; `lastAttendedOn` is in the same window. */
export interface MemberAttendanceSummary extends AttendanceCounts {
  seriesId: string;
  seriesName: string;
  lastAttendedOn: string | null;
}

export interface MemberSubscriptionSummary {
  id: string;
  kind: SubscriptionKind | null;
  scope: 'individual' | 'household';
  status: 'active' | 'ended';
  role: 'policyholder' | 'covered';
  policyholderMemberNo: string;
  coveredCount: number;
}

export interface MemberPhoto {
  /** The stored number, in the row's own casing; the ETag is derived from it. */
  memberNo: string;
  bytes: Buffer;
  contentType: PhotoContentType;
  updatedAt: string;
}

export interface MemberContributionWindow {
  from: string;
  to: string;
  paidMinor: number;
}

export interface MemberContributionSummary {
  currency: string;
  week: MemberContributionWindow;
  quarter: MemberContributionWindow;
  year: MemberContributionWindow;
  topEvents: Array<{ eventId: string; name: string; paidMinor: number }>;
}

export interface MemberAttendanceWindow {
  from: string;
  to: string;
  attended: number;
  expected: number;
  events: Array<{ eventId: string; name: string; sessionDate: string }>;
}

export interface MemberProfile {
  memberNo: string;
  name: string;
  gender: Gender;
  age: number | null;
  ministries: string[];
  shepherd: {
    memberNo: string;
    name: string;
    gender: Gender;
    age: number | null;
  } | null;
  attendance: {
    status: 'regular' | 'non_regular' | 'not_enough_data';
    attended: number;
    expected: number;
    window: 5;
    lastAttendedOn: string | null;
  };
}

interface ScopedSession {
  eventId: string;
  name: string;
  sessionDate: string;
  startTime: string | null;
  attended: boolean;
}

/**
 * How many candidate rows one scoped-session read asks the database for. The
 * scope is the predicate, which needs each row's rule and date, so the page
 * cannot be taken in SQL; it is taken here, one bounded batch at a time.
 */
const SCOPED_SESSION_PAGE = 100;

interface ScopedSessionRow extends Row {
  event_id: string;
  name: string;
  session_date: string | Date;
  start_time: string | null;
  attended: boolean;
}

/** One recurring event's evaluated window, decided before the member's read. */
interface SeriesAttendanceWindow {
  id: string;
  name: string;
  rules: AudienceRule[];
  windowStart: string;
  windowEnd: string;
  endsOn: string | null;
  today: string;
}

export interface MemberSummary {
  memberNo: string;
  firstName: string;
  lastName: string;
  otherNames: string | null;
  gender: Gender;
  /** Derived current age, or null when `dob` is missing or in the future. */
  age: number | null;
  /** The same derivation in completed months; the picker says `8m` rather than `0y`. */
  ageMonths: number | null;
  placeOfResidence: string | null;
  joinedOn: string | null;
  weddingOn: string | null;
  isPresbyter: boolean;
  /** Null when the member holds no office; never a missing key. */
  title: PresbyterTitleDto | null;
  /**
   * The instant the current profile photo was stored, or null when there is
   * none (MR-18). The list and detail carry the timestamp, never a URL.
   */
  photoUpdatedAt: string | null;
  archivedAt: string | null;
  /** Count only; the list never carries contact values. */
  contactCount: number;
  ministries: MinistryDto[];
  /** Present only when the list is requested with `include=attendance&seriesId=`. */
  attendance?: MemberAttendanceSummary | null;
  /** Present only when the list is requested with `include=subscriptions`. */
  subscriptions?: MemberSubscriptionSummary[];
}

export interface MemberDetail extends Omit<MemberSummary, 'attendance' | 'subscriptions'> {
  id: string;
  /** Senior presbyter rank; valid only while `isPresbyter` is true. */
  presbyterRank: number | null;
  /** Detail-only back-office card number; null when not on file. */
  membershipCardNo: string | null;
  /** The proven own contacts; each carries its masked value and the proof instant (MR-34). */
  verifiedContacts: VerifiedContact[];
  /** The latest non-withdrawn officer confirmation; null when none (MR-52). */
  confirmedAt: string | null;
  maidenName: string | null;
  alias: string | null;
  dob: string | null;
  weddingOn: string | null;
  addressLine: string | null;
  /** UTC date the member joined this assembly; distinct from `joinedOn`. */
  assemblyJoinedOn: string | null;
  cameFrom: string | null;
  /** UTC date the member moved out; null while they are still here. */
  movedOutOn: string | null;
  movedToAssembly: string | null;
  /** The current shepherd, from the same projection `/shepherding` reads. */
  shepherd: OverviewShepherdDto | null;
  /** The active guardian and the contact its chain resolves to; null when there is none. */
  guardian: GuardianDto | null;
  /** All-time call counts for the member's shepherding history; null dates mean no such call. */
  calls: OverviewCallsDto;
  purgedAt: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  contacts: ContactDto[];
  subscriptions: SubscriptionDto[];
  relationships: RelationshipDto[];
  attendance: AttendanceSeriesDto[];
  profileHistory: Array<{
    id: string;
    kind: 'birth' | 'death' | 'wedding';
    subject: string | null;
    lifeEventDate: string;
    ceremonyDate: string;
    venue: string;
    eventId: string | null;
    occurrenceId: string | null;
    eventName: string;
  }>;
}

export interface ContactInput {
  kind: ContactKind;
  value: string;
  displayOrder?: number;
}

export interface CreateMemberInput {
  memberNo: string;
  firstName: string;
  lastName: string;
  otherNames?: string | null;
  maidenName?: string | null;
  alias?: string | null;
  dob?: string | null;
  gender?: Gender;
  /** `visitor` or `active`; `archived` is derived from `archivedAt` (MR-34). */
  membershipStatus?: 'visitor' | 'active';
  placeOfResidence?: string | null;
  addressLine?: string | null;
  joinedOn?: string | null;
  weddingOn?: string | null;
  assemblyJoinedOn?: string | null;
  cameFrom?: string | null;
  movedOutOn?: string | null;
  movedToAssembly?: string | null;
  isPresbyter?: boolean;
  presbyterRank?: number | null;
  /** Trimmed, 1-32 characters, case-insensitively unique when present. */
  membershipCardNo?: string | null;
  /** The presbyter office; a retired title is never assignable (O-6, MR-11). */
  titleCode?: string | null;
  /** UTC calendar date the office was taken; never in the future, and cleared with the title. */
  titledOn?: string | null;
  contacts?: ContactInput[];
  ministries?: string[];
  /**
   * Create only: the guardian of a member who records no own contact. The link
   * is written in the same transaction as the member and its contacts (MR-38).
   */
  guardianMemberNo?: string | null;
}

export type UpdateMemberInput = Partial<
  Omit<CreateMemberInput, 'memberNo' | 'contacts' | 'ministries' | 'guardianMemberNo'>
>;

export const LIST_INCLUDES = ['attendance', 'subscriptions'] as const;
export type ListInclude = (typeof LIST_INCLUDES)[number];

export interface ListQuery {
  q?: string;
  contact?: string;
  status?: 'active' | 'archived';
  /** Deprecated alias for active + archived. */
  includeArchived?: boolean;
  /** Active members with no active shepherding assignment (FR-8a). */
  unassigned?: boolean;
  include?: ListInclude[];
  seriesId?: string;
  limit?: number;
  cursor?: string;
}

interface SummaryOptions {
  includeAttendance?: boolean;
  includeSubscriptions?: boolean;
  seriesId?: string;
}

export interface SubscriptionInput {
  kind: SubscriptionKind;
  scope: 'individual' | 'household';
  reference?: string | null;
  startedOn?: string;
  coveredMemberNos?: string[];
}

/** The guardian link cap from MR-40: a member reaches an own contact in three links or fewer. */
const GUARDIAN_CHAIN_LIMIT = 3;

/**
 * How a duplicate contact value is reported. Member create and the direct
 * contact endpoints document the generic `conflict`; registration approval
 * documents `contact_in_use`, because the number being bound is the caller's
 * own and a race with another approval must not read as a member-number clash
 * (MR-53).
 */
type DuplicateContactCode = 'conflict' | 'contact_in_use';

/** A member as the guardian walk sees it. */
interface GuardianMemberRow extends Row {
  id: string;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  other_names: string | null;
  dob: string | Date | null;
}

/** The outcome of walking a member's guardian chain (MR-40, MR-41). */
interface GuardianChain {
  reachable: boolean;
  failure: 'none' | 'cycle' | 'unreachable' | 'too_long';
  /** Guardian links used from the start member. */
  steps: number;
  /** The members passed after the immediate guardian, ending at the contact holder. */
  via: string[];
  contact: { kind: ContactKind; value: string } | null;
}

interface MemberRow extends Row {
  id: string;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  other_names: string | null;
  maiden_name: string | null;
  alias: string | null;
  dob: string | null;
  gender: Gender;
  place_of_residence: string | null;
  address_line: string | null;
  joined_on: string | null;
  wedding_on: string | null;
  assembly_joined_on: string | null;
  came_from: string | null;
  moved_out_on: string | null;
  moved_to_assembly: string | null;
  is_presbyter: boolean;
  presbyter_rank: number | null;
  title_code: string | null;
  titled_on: string | null;
  membership_card_no: string | null;
  photo_updated_at: Date | string | null;
  archived_at: Date | string | null;
  purged_at: Date | string | null;
  version: number;
  created_at: Date | string;
  updated_at: Date | string;
}

const MEMBER_NO_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/;

/** Aliases keep the snake_case `MemberRow` shape the raw queries returned. */
const memberColumns = {
  id: members.id,
  member_no: members.memberNo,
  first_name: members.firstName,
  last_name: members.lastName,
  other_names: members.otherNames,
  maiden_name: members.maidenName,
  alias: members.alias,
  dob: members.dob,
  gender: members.gender,
  place_of_residence: members.placeOfResidence,
  address_line: members.addressLine,
  joined_on: members.joinedOn,
  wedding_on: members.weddingOn,
  assembly_joined_on: members.assemblyJoinedOn,
  came_from: members.cameFrom,
  moved_out_on: members.movedOutOn,
  moved_to_assembly: members.movedToAssembly,
  is_presbyter: members.isPresbyter,
  presbyter_rank: members.presbyterRank,
  title_code: members.titleCode,
  titled_on: members.titledOn,
  membership_card_no: members.membershipCardNo,
  photo_updated_at: members.photoUpdatedAt,
  archived_at: members.archivedAt,
  purged_at: members.purgedAt,
  version: members.version,
  created_at: members.createdAt,
  updated_at: members.updatedAt,
} as const;

/**
 * The list reads the member row without `photo`: the bytes stay behind the
 * photo endpoint, while `photo_updated_at` tells the client whether one exists.
 */
const MEMBER_ROW_COLUMNS = `m.id, m.member_no, m.first_name, m.last_name, m.other_names,
  m.maiden_name, m.alias, m.dob, m.gender, m.place_of_residence, m.address_line,
  m.joined_on, m.wedding_on, m.assembly_joined_on, m.came_from, m.moved_out_on, m.moved_to_assembly,
  m.is_presbyter, m.presbyter_rank, m.title_code, m.titled_on, m.membership_card_no,
  m.photo_updated_at, m.archived_at, m.purged_at, m.version,
  m.created_at, m.updated_at`;

type Statement = ReturnType<typeof sql>;

type MemberSet = Partial<
  Omit<typeof members.$inferInsert, 'version' | 'updatedAt' | 'updatedBy'>
> & {
  version: Statement;
  updatedAt: Statement;
  updatedBy: string;
};

function isoDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

function isoTimestamp(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function parseJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function requiredText(value: string | null | undefined, field: string): string {
  const trimmed = value?.trim();
  if (!trimmed) throw new ValidationError(`${field} is required`);
  return trimmed;
}

function optionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** First + last, with other names only when both are empty. */
function displayName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
  otherNames: string | null | undefined,
): string {
  const first = firstName?.trim() ?? '';
  const last = lastName?.trim() ?? '';
  if (first || last) return [first, last].filter(Boolean).join(' ');
  return otherNames?.trim() ?? '';
}

function assertMemberNo(value: string): string {
  if (!MEMBER_NO_PATTERN.test(value)) {
    throw new ValidationError(
      'memberNo must be 1-32 characters and contain only letters, digits, hyphens or underscores',
    );
  }
  return value;
}

/** A present card is trimmed to 1-32 characters; blank input clears it. */
function normalizeCardNo(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > 32) {
    throw new ValidationError('membershipCardNo must be 1-32 characters');
  }
  return trimmed;
}

/** A title's gender rule is enforced wherever the title is written, not in the form. */
function assertTitleGender(
  title: { label: string; genderRestriction: string | null },
  gender: Gender,
): void {
  if (title.genderRestriction !== null && title.genderRestriction !== gender) {
    throw new ValidationError(`${title.label} is restricted to ${title.genderRestriction} members`);
  }
}

/** Bumps the optimistic-concurrency version after any change to the aggregate. */
async function touch(client: DbClient, memberId: string, actor: string): Promise<void> {
  await client.query(
    'update members set version = version + 1, updated_at = now(), updated_by = $2 where id = $1',
    [memberId, actor],
  );
}

export class MemberRepository {
  constructor(
    private readonly db: Db,
    /**
     * `DEFAULT_COUNTRY_CODE`, so a proven contact is masked exactly as the
     * verification dialog and the USSD message mask it (MR-24, MR-34).
     */
    private readonly countryCode: string,
    private readonly readDb: ReadDb = db,
  ) {}

  async list(query: ListQuery): Promise<{ items: MemberSummary[]; nextCursor?: string }> {
    const limit = Math.min(Math.max(query.limit ?? 25, 1), 100);
    const params: unknown[] = [];
    const where: string[] = [];

    if (query.unassigned) {
      // FR-8a: the same predicate the church report counts, and it implies active.
      where.push(
        `m.archived_at is null and m.purged_at is null
         and not exists (
           select 1 from shepherding_assignments a
           where a.member_id = m.id and a.ended_on is null
         )`,
      );
    } else if (query.status === 'archived') {
      where.push('m.archived_at is not null and m.purged_at is null');
    } else if (query.status === 'active') {
      where.push('m.archived_at is null and m.purged_at is null');
    } else if (query.includeArchived) {
      // Deprecated alias: active + archived, never purged.
      where.push('m.purged_at is null');
    } else {
      where.push('m.archived_at is null and m.purged_at is null');
    }

    if (query.q) {
      params.push(`%${query.q}%`);
      const p = `$${params.length}`;
      where.push(`(
        m.member_no ilike ${p} or m.first_name ilike ${p} or m.last_name ilike ${p}
        or m.other_names ilike ${p} or m.alias ilike ${p} or m.maiden_name ilike ${p}
      )`);
    }

    if (query.contact) {
      const normalized = new Set<string>();
      for (const kind of ['phone', 'whatsapp', 'email'] as const) {
        try {
          normalized.add(normalizeContactValue(kind, query.contact));
        } catch {
          // Not a valid value for this channel; try the next one.
        }
      }
      if (normalized.size === 0) {
        throw new ValidationError('contact must be a phone number or email address');
      }

      params.push([...normalized]);
      const p = `$${params.length}`;
      where.push(`(
        exists (select 1 from member_contacts c where c.member_id = m.id and c.normalized_value = any(${p}::text[]))
        or exists (
          select 1 from member_contact_links l join member_contacts c on c.id = l.contact_id
          where l.member_id = m.id and c.normalized_value = any(${p}::text[])
        )
      )`);
    }

    if (query.cursor) {
      params.push(query.cursor);
      where.push(`lower(m.member_no) > lower($${params.length})`);
    }

    params.push(limit + 1);
    const rows = await this.db.query<MemberRow>(
      `select ${MEMBER_ROW_COLUMNS} from members m
       ${where.length ? `where ${where.join(' and ')}` : ''}
       order by lower(m.member_no) asc
       limit $${params.length}`,
      params,
    );

    const page = rows.slice(0, limit);
    const include = new Set(query.include ?? []);
    const items = await this.toSummaries(page, {
      includeAttendance: include.has('attendance'),
      includeSubscriptions: include.has('subscriptions'),
      seriesId: query.seriesId,
    });

    return {
      items,
      ...(rows.length > limit ? { nextCursor: page[page.length - 1]?.member_no } : {}),
    };
  }

  async get(memberNo: string, includeArchived = false): Promise<MemberDetail | null> {
    const row = await this.findRow(memberNo, includeArchived);
    return row ? this.toDetail(row) : null;
  }

  // -- photo ---------------------------------------------------------------

  /**
   * The stored bytes and the instant they were written (MR-14, MR-17). The
   * member row is found even when archived; a purged member has no photo.
   */
  async getPhoto(memberNo: string): Promise<MemberPhoto | null> {
    const [row] = await this.db.orm
      .select({
        memberNo: members.memberNo,
        photo: members.photo,
        contentType: members.photoContentType,
        updatedAt: members.photoUpdatedAt,
      })
      .from(members)
      .where(and(sql`lower(${members.memberNo}) = lower(${memberNo})`, isNull(members.purgedAt)))
      .limit(1);
    if (!row) throw new NotFoundError(`Member ${memberNo} was not found`);
    if (!row.photo || !row.contentType || !row.updatedAt) return null;
    return {
      memberNo: row.memberNo,
      bytes: Buffer.from(row.photo),
      contentType: row.contentType as PhotoContentType,
      updatedAt: isoTimestamp(row.updatedAt)!,
    };
  }

  /**
   * Stores one photo, replacing any previous bytes (MR-14). The photo has its
   * own endpoint, so it does not bump the member's optimistic-concurrency
   * version; an open edit form stays valid while its dialog uploads.
   *
   * Archived members are read-only here: `requireRow` excludes them, so the
   * route answers 404 while `getPhoto` above still serves the stored bytes.
   */
  async setPhoto(memberNo: string, bytes: Buffer, contentType: PhotoContentType): Promise<string> {
    const row = await this.requireRow(memberNo);
    const [updated] = await this.db.orm
      .update(members)
      .set({
        photo: bytes,
        photoContentType: contentType,
        photoUpdatedAt: sql`now()`,
      })
      .where(eq(members.id, row.id))
      .returning({ photoUpdatedAt: members.photoUpdatedAt });
    return isoTimestamp(updated!.photoUpdatedAt)!;
  }

  /**
   * Removes the photo; initials become the avatar again (MR-17). Archived
   * members are read-only like {@link setPhoto}, so the route answers 404.
   */
  async clearPhoto(memberNo: string): Promise<void> {
    const row = await this.requireRow(memberNo);
    await this.db.orm
      .update(members)
      .set({ photo: null, photoContentType: null, photoUpdatedAt: null })
      .where(eq(members.id, row.id));
  }

  /**
   * One member-scoped aggregate for the USSD "My payments" screen: paid member
   * gifts only (visitor gifts never appear), UTC calendar windows ending today,
   * and the three events with the highest paid amount this year.
   */
  async contributionsSummary(memberNo: string): Promise<MemberContributionSummary> {
    await this.requireRow(memberNo);
    const today = todayIn('UTC');

    const [row] = await this.readDb.query<{
      week_from: unknown;
      quarter_from: unknown;
      year_from: unknown;
      to_date: unknown;
      week_paid: number | string;
      quarter_paid: number | string;
      year_paid: number | string;
      currency: string;
      top_events: unknown;
    }>(
      `with bounds as (
         select $1::date as to_date,
                date_trunc('week', $1::date)::date as week_from,
                date_trunc('quarter', $1::date)::date as quarter_from,
                date_trunc('year', $1::date)::date as year_from
       ),
       chosen as (
         -- One currency per summary (no FX); the member's largest paid currency wins.
         select coalesce((
           select c2.currency
             from contributions c2
             join members m2 on m2.id = c2.member_id
            where lower(m2.member_no) = lower($2)
              and c2.status = 'paid'
            group by c2.currency
            order by sum(c2.amount_minor) desc, c2.currency asc
            limit 1
         ), 'GHS') as currency
       ),
       totals as (
         select
           coalesce(sum(c.amount_minor) filter (where c.session_date >= b.week_from), 0)
             as week_paid,
           coalesce(sum(c.amount_minor) filter (where c.session_date >= b.quarter_from), 0)
             as quarter_paid,
           coalesce(sum(c.amount_minor) filter (where c.session_date >= b.year_from), 0)
             as year_paid
         from contributions c
         join members m on m.id = c.member_id
         cross join bounds b
         cross join chosen ch
         where lower(m.member_no) = lower($2)
           and c.status = 'paid'
           and c.currency = ch.currency
       ),
       top as (
         select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'eventId', t.event_id,
               'name', t.name,
               'paidMinor', t.paid
             )
             order by t.paid desc, t.name asc, t.event_id asc
           ),
           '[]'::jsonb
         ) as items
         from (
           select e.id as event_id, e.name, sum(c.amount_minor)::bigint as paid
             from contributions c
             join members m on m.id = c.member_id
             join events e on e.id = c.event_id
             cross join bounds b
             cross join chosen ch
            where lower(m.member_no) = lower($2)
              and c.status = 'paid'
              and c.session_date >= b.year_from
              and c.currency = ch.currency
            group by e.id, e.name
            order by paid desc, e.name asc, e.id asc
            limit 3
         ) t
       )
       select b.week_from, b.quarter_from, b.year_from, b.to_date,
              totals.week_paid, totals.quarter_paid, totals.year_paid, chosen.currency,
              top.items as top_events
         from bounds b
         cross join chosen
         cross join totals
         cross join top`,
      [today, memberNo],
    );

    const to = isoDate(row!.to_date)!;
    const topEvents = (
      parseJsonArray(row!.top_events) as Array<{
        eventId: string;
        name: string;
        paidMinor: number | string;
      }>
    ).map((event) => ({
      eventId: event.eventId,
      name: event.name,
      paidMinor: Number(event.paidMinor),
    }));

    return {
      currency: row!.currency,
      week: {
        from: isoDate(row!.week_from)!,
        to,
        paidMinor: Number(row!.week_paid),
      },
      quarter: {
        from: isoDate(row!.quarter_from)!,
        to,
        paidMinor: Number(row!.quarter_paid),
      },
      year: {
        from: isoDate(row!.year_from)!,
        to,
        paidMinor: Number(row!.year_paid),
      },
      topEvents,
    };
  }

  /**
   * Windowed attendance over held, member-trackable sessions that apply to the
   * member. Absences are never fabricated: `events` carries attended rows only.
   */
  async attendanceSummary(
    memberNo: string,
    from: string,
    to: string,
  ): Promise<MemberAttendanceWindow> {
    const row = await this.requireRow(memberNo);
    const fromDate = assertDate(from, 'from');
    const toDate = assertDate(to, 'to');
    if (fromDate > toDate) throw new ValidationError('from must not be after to');

    const sessions = await this.scopedSessions(this.readDb, row.id, fromDate, toDate, null);
    const attended = sessions
      .filter((session) => session.attended)
      .sort(
        (a, b) =>
          b.sessionDate.localeCompare(a.sessionDate) ||
          (b.startTime ?? '').localeCompare(a.startTime ?? '') ||
          a.eventId.localeCompare(b.eventId),
      );

    return {
      from: fromDate,
      to: toDate,
      attended: attended.length,
      expected: sessions.length,
      events: attended.map((session) => ({
        eventId: session.eventId,
        name: session.name,
        sessionDate: session.sessionDate,
      })),
    };
  }

  /**
   * Identity, up to three ministries, the active shepherd and regularity over
   * the last five held scoped sessions. Floors are shared with the summary.
   */
  async profile(memberNo: string): Promise<MemberProfile> {
    const row = await this.requireRow(memberNo);

    const ministries = (await this.ministriesFor(row.id, this.readDb))
      .slice(0, 3)
      .map((item) => item.name);
    const sessions = await this.scopedSessions(this.readDb, row.id, null, null, 5);
    const attended = sessions.filter((session) => session.attended);
    const lastAttendedOn = attended.length
      ? attended
          .map((session) => session.sessionDate)
          .reduce((latest, date) => (date > latest ? date : latest))
      : null;

    const status: MemberProfile['attendance']['status'] =
      sessions.length < 3
        ? 'not_enough_data'
        : attended.length / sessions.length >= 0.6
          ? 'regular'
          : 'non_regular';

    const [shepherd] = await this.readDb.query<{
      member_no: string;
      first_name: string | null;
      last_name: string | null;
      other_names: string | null;
      gender: Gender;
      dob: string | Date | null;
    }>(
      `select o.member_no, o.first_name, o.last_name, o.other_names, o.gender, o.dob
         from shepherding_assignments a
         join members o on o.id = a.officer_member_id
        where a.member_id = $1 and a.ended_on is null
        order by a.assigned_on desc, a.created_at desc
        limit 1`,
      [row.id],
    );

    return {
      memberNo: row.member_no,
      name: displayName(row.first_name, row.last_name, row.other_names),
      gender: row.gender,
      age: ageInYears(isoDate(row.dob)),
      ministries,
      shepherd: shepherd
        ? {
            memberNo: shepherd.member_no,
            name: displayName(shepherd.first_name, shepherd.last_name, shepherd.other_names),
            gender: shepherd.gender,
            age: ageInYears(isoDate(shepherd.dob)),
          }
        : null,
      attendance: {
        status,
        attended: attended.length,
        expected: sessions.length,
        window: 5,
        lastAttendedOn,
      },
    };
  }

  /**
   * One scoped-session read shared by the window and the profile. A session is
   * in scope when it is held (on or before the event's today), not cancelled,
   * member-trackable, and the member matches that event's audience at the
   * session's date - the same predicate the roster uses (A-3, A-4). The
   * register's own join rule is the only floor: the ministry `assigned_on` floor
   * and the general/ministry scope are gone.
   *
   * The scope cannot be a SQL predicate, so the rows are read in bounded pages
   * and the page is taken after the filter. Two things keep the scan finite:
   * the register's join floor becomes a per-occurrence date pre-filter (a session
   * before the member joined can never match), and each query asks for at most
   * {@link SCOPED_SESSION_PAGE} candidates, stopping as soon as `limit` scoped
   * sessions are found.
   */
  private async scopedSessions(
    db: ReadDb,
    memberId: string,
    from: string | null,
    to: string | null,
    limit: number | null,
  ): Promise<ScopedSession[]> {
    const sql = `select e.id as event_id,
              e.name,
              o.date as session_date,
              e.start_time,
              exists (
                select 1 from attendance a
                 where a.occurrence_id = o.id
                   and a.member_id = $1
              ) as attended
         from events e
         join event_occurrences o on o.event_id = e.id
         join members m
           on m.id = $1
          and (m.joined_on is null or m.joined_on <= o.date)
        where e.status = 'active'
          and coalesce(e.tracks_members, true)
          and o.status <> 'cancelled'
          and o.date <= (now() at time zone e.timezone)::date
          and ($2::date is null or o.date >= $2::date)
          and ($3::date is null or o.date <= $3::date)
        order by o.date desc,
                 coalesce(e.start_time, '') desc,
                 e.id desc
        limit $4::int offset $5::int`;

    const scoped: ScopedSession[] = [];
    // The register is read once, as of the newest held session; only its
    // in-register check is date-dependent, and every candidate is on or after
    // the join date, so one read serves the whole scan.
    let register: AudienceMember | null = null;
    let offset = 0;

    for (;;) {
      const rows = await db.query<ScopedSessionRow>(sql, [
        memberId,
        from,
        to,
        SCOPED_SESSION_PAGE,
        offset,
      ]);
      if (rows.length === 0) return scoped;

      if (!register) {
        register = await audienceMember(db, memberId, isoDate(rows[0]!.session_date)!);
        if (!register) return [];
      }
      const member = register;
      const rulesByEvent = new Map(
        [
          ...(await eventAudiencesFor(
            db,
            rows.map((row) => row.event_id),
          )),
        ].map(([eventId, audiences]) => [eventId, audienceRules(audiences)] as const),
      );

      for (const row of rows) {
        const sessionDate = isoDate(row.session_date)!;
        if (
          !memberMatchesEventAudiences(rulesByEvent.get(row.event_id) ?? [], member, sessionDate)
        ) {
          continue;
        }
        scoped.push({
          eventId: row.event_id,
          name: row.name,
          sessionDate,
          startTime: row.start_time,
          attended: row.attended,
        });
        if (limit !== null && scoped.length >= limit) return scoped;
      }

      if (rows.length < SCOPED_SESSION_PAGE) return scoped;
      offset += rows.length;
    }
  }

  async create(input: CreateMemberInput, actor: string): Promise<MemberDetail> {
    const id = await this.db.transaction(async (tx) => {
      const createdId = await this.createWithin(tx, input, actor);
      // MR-38: a member must be reachable. The guardian link and the contacts are
      // written by `createWithin`, so the whole aggregate is judged together and a
      // refusal rolls every row back.
      await this.assertReachable(tx, createdId);
      return createdId;
    });
    const detail = await this.findById(id);
    return detail!;
  }

  /**
   * The member create path inside a caller-owned transaction, so approval can
   * create the member and mark its request in one unit of work.
   *
   * `duplicateContact` names the error a duplicate contact value raises: the
   * member API documents `conflict`, approval documents `contact_in_use` (MR-53).
   */
  async createWithin(
    db: DbClient,
    input: CreateMemberInput,
    actor: string,
    duplicateContact: DuplicateContactCode = 'conflict',
  ): Promise<string> {
    const memberNo = assertMemberNo(requiredText(input.memberNo, 'memberNo'));
    const gender = input.gender ?? 'undisclosed';
    if (!GENDERS.includes(gender)) throw new ValidationError('gender is not recognised');
    const joinedOn = input.joinedOn ? assertDate(input.joinedOn, 'joinedOn') : todayIn('UTC');
    const weddingOn = input.weddingOn ? assertDate(input.weddingOn, 'weddingOn') : null;
    const assemblyJoinedOn = input.assemblyJoinedOn
      ? assertDate(input.assemblyJoinedOn, 'assemblyJoinedOn')
      : null;
    const movedOutOn = input.movedOutOn ? assertDate(input.movedOutOn, 'movedOutOn') : null;
    const dob = input.dob ? assertDate(input.dob, 'dob') : null;
    const isPresbyter = input.isPresbyter ?? false;
    const presbyterRank = input.presbyterRank ?? null;
    if (presbyterRank !== null && !isPresbyter) {
      throw new ValidationError('presbyterRank is valid only when isPresbyter is true');
    }
    if (presbyterRank !== null && (!Number.isInteger(presbyterRank) || presbyterRank < 1)) {
      throw new ValidationError('presbyterRank must be a positive integer');
    }
    const membershipCardNo = normalizeCardNo(input.membershipCardNo);

    // MR-11: the create contract accepts the same title rules the update applies.
    let titleCode: string | null = null;
    let titledOn: string | null = null;
    if (input.titleCode !== undefined && input.titleCode !== null) {
      const title = await this.requireAssignableTitle(input.titleCode, db);
      assertTitleGender(title, gender);
      titleCode = title.code;
    }
    if (input.titledOn !== undefined && input.titledOn !== null) {
      if (titleCode === null) throw new ValidationError('titledOn requires a title');
      const dated = assertDate(input.titledOn, 'titledOn');
      if (dated > todayIn('UTC')) {
        throw new ValidationError('titledOn must not be in the future');
      }
      titledOn = dated;
    }

    try {
      const [row] = await db.orm
        .insert(members)
        .values({
          memberNo,
          firstName: requiredText(input.firstName, 'firstName'),
          lastName: requiredText(input.lastName, 'lastName'),
          otherNames: optionalText(input.otherNames),
          maidenName: optionalText(input.maidenName),
          alias: optionalText(input.alias),
          dob,
          gender,
          membershipStatus: input.membershipStatus ?? 'active',
          placeOfResidence: optionalText(input.placeOfResidence),
          addressLine: optionalText(input.addressLine),
          joinedOn,
          weddingOn,
          assemblyJoinedOn,
          cameFrom: optionalText(input.cameFrom),
          movedOutOn,
          movedToAssembly: optionalText(input.movedToAssembly),
          isPresbyter,
          presbyterRank,
          titleCode,
          titledOn,
          membershipCardNo,
          // MR-33: verification is read-only and set only by the verification
          // service, so a new member is never verified.
          verifiedAt: null,
          createdBy: actor,
          updatedBy: actor,
        })
        .returning({ id: members.id });

      for (const [index, contact] of (input.contacts ?? []).entries()) {
        await this.insertContact(db, row!.id, contact, index, duplicateContact);
      }
      for (const code of input.ministries ?? []) {
        await this.assignMinistryTx(db, row!.id, code);
      }
      // MR-38: the guardian link rides the same transaction, so a member with no
      // own contact either arrives with its guardian or writes nothing at all.
      if (input.guardianMemberNo) {
        const guardian = await this.assertGuardianEligible(db, row!.id, input.guardianMemberNo);
        await this.insertGuardianLink(db, row!.id, guardian.id, actor);
      }
      return row!.id;
    } catch (error) {
      if (sqlState(error) === '23505') {
        const constraint = sqlConstraint(error);
        if (constraint === 'members_membership_card_no_ci') {
          throw new CardInUseError(
            `Membership card ${membershipCardNo} already belongs to a member`,
          );
        }
        throw new ConflictError(`A member with number ${memberNo} already exists`);
      }
      throw error;
    }
  }

  async update(
    memberNo: string,
    input: UpdateMemberInput,
    actor: string,
    expectedVersion?: number,
  ): Promise<MemberDetail> {
    const row = await this.requireRow(memberNo);

    if (input.isPresbyter === false && row.is_presbyter) {
      const [active] = await this.db.query<{ count: number }>(
        `select count(*)::int as count from shepherding_assignments
         where officer_member_id = $1 and ended_on is null`,
        [row.id],
      );
      if ((active?.count ?? 0) > 0) {
        throw new ConflictError(
          `Member ${memberNo} still shepherds ${active!.count} member(s); reassign them before clearing the presbyter flag`,
        );
      }
    }

    const fields: Partial<
      Omit<typeof members.$inferInsert, 'version' | 'updatedAt' | 'updatedBy'>
    > = {};

    if (input.firstName !== undefined) {
      fields.firstName = requiredText(input.firstName, 'firstName');
    }
    if (input.lastName !== undefined) {
      fields.lastName = requiredText(input.lastName, 'lastName');
    }
    if (input.otherNames !== undefined) fields.otherNames = input.otherNames;
    if (input.maidenName !== undefined) fields.maidenName = input.maidenName;
    if (input.alias !== undefined) fields.alias = input.alias;
    if (input.dob !== undefined) {
      fields.dob = input.dob ? assertDate(input.dob, 'dob') : null;
    }
    if (input.gender !== undefined) {
      if (!GENDERS.includes(input.gender)) {
        throw new ValidationError('gender is not recognised');
      }
      fields.gender = input.gender;
    }
    if (input.membershipStatus !== undefined) {
      fields.membershipStatus = input.membershipStatus;
    }
    if (input.placeOfResidence !== undefined) fields.placeOfResidence = input.placeOfResidence;
    if (input.addressLine !== undefined) fields.addressLine = input.addressLine;
    if (input.joinedOn !== undefined) {
      fields.joinedOn = input.joinedOn ? assertDate(input.joinedOn, 'joinedOn') : null;
    }
    if (input.weddingOn !== undefined) {
      fields.weddingOn = input.weddingOn ? assertDate(input.weddingOn, 'weddingOn') : null;
    }
    if (input.assemblyJoinedOn !== undefined) {
      fields.assemblyJoinedOn = input.assemblyJoinedOn
        ? assertDate(input.assemblyJoinedOn, 'assemblyJoinedOn')
        : null;
    }
    if (input.cameFrom !== undefined) fields.cameFrom = optionalText(input.cameFrom);
    if (input.movedOutOn !== undefined) {
      fields.movedOutOn = input.movedOutOn ? assertDate(input.movedOutOn, 'movedOutOn') : null;
    }
    if (input.movedToAssembly !== undefined) {
      fields.movedToAssembly = optionalText(input.movedToAssembly);
    }
    if (input.isPresbyter !== undefined) fields.isPresbyter = input.isPresbyter;
    if (input.membershipCardNo !== undefined) {
      fields.membershipCardNo = normalizeCardNo(input.membershipCardNo);
    }

    const nextIsPresbyter = input.isPresbyter ?? row.is_presbyter;
    if (input.isPresbyter === false) {
      // Clearing the flag clears the rank in the same write.
      fields.presbyterRank = null;
    }
    if (input.presbyterRank !== undefined) {
      if (
        input.presbyterRank !== null &&
        (!Number.isInteger(input.presbyterRank) || input.presbyterRank < 1)
      ) {
        throw new ValidationError('presbyterRank must be a positive integer');
      }
      if (input.presbyterRank !== null && !nextIsPresbyter) {
        throw new ValidationError('presbyterRank is valid only when isPresbyter is true');
      }
      fields.presbyterRank = input.presbyterRank;
    }

    // The title is independent of the flag (O-4): writing or clearing it never
    // touches `isPresbyter`, and clearing it clears the date.
    let effectiveTitle = row.title_code;
    if (input.titleCode !== undefined) {
      if (input.titleCode === null) {
        fields.titleCode = null;
        fields.titledOn = null;
        effectiveTitle = null;
      } else {
        const title = await this.requireAssignableTitle(input.titleCode);
        assertTitleGender(title, input.gender ?? row.gender);
        fields.titleCode = title.code;
        effectiveTitle = title.code;
      }
    }
    if (input.titledOn !== undefined) {
      if (effectiveTitle === null) {
        throw new ValidationError('titledOn requires a title');
      }
      if (input.titledOn === null) {
        fields.titledOn = null;
      } else {
        const titledOn = assertDate(input.titledOn, 'titledOn');
        if (titledOn > todayIn('UTC')) {
          throw new ValidationError('titledOn must not be in the future');
        }
        fields.titledOn = titledOn;
      }
    }

    if (Object.keys(fields).length === 0) throw new ValidationError('No fields to update');

    // MR-38: an update may not leave a member with neither an own contact nor a
    // guardian. Contacts and guardian links have their own endpoints, so the
    // state that decides is the one already on the row.
    await this.assertReachable(this.db, row.id);

    const set: MemberSet = {
      ...fields,
      version: sql`${members.version} + 1`,
      updatedAt: sql`now()`,
      updatedBy: actor,
    };

    const updated = await this.db.orm
      .update(members)
      .set(set)
      .where(and(eq(members.id, row.id), eq(members.version, expectedVersion ?? row.version)))
      .returning({ id: members.id })
      .catch((error: unknown) => {
        if (
          sqlState(error) === '23505' &&
          sqlConstraint(error) === 'members_membership_card_no_ci'
        ) {
          throw new CardInUseError(
            `Membership card ${String(fields.membershipCardNo)} already belongs to a member`,
          );
        }
        throw error;
      });

    if (updated.length === 0) {
      throw new ConflictError('The member was modified since the supplied ETag');
    }
    if (input.dob !== undefined || input.joinedOn !== undefined || input.weddingOn !== undefined) {
      // Date-edit reconciliation for member-date occurrences: unannounced future
      // occurrences recompute, announced ones stay as history, a cleared date
      // cancels future occurrences with a recorded reason.
      await reconcileMemberDateOccurrences(this.db, row.id, actor);
    }

    const detail = await this.findById(row.id);
    return detail!;
  }

  async archive(memberNo: string, actor: string): Promise<void> {
    const row = await this.requireRow(memberNo);

    const [active] = await this.db.query<{ count: number }>(
      `select count(*)::int as count from shepherding_assignments
       where officer_member_id = $1 and ended_on is null`,
      [row.id],
    );
    if ((active?.count ?? 0) > 0) {
      throw new ConflictError(
        `Member ${memberNo} still shepherds ${active!.count} member(s); reassign them before archiving`,
      );
    }

    await this.db.transaction(async (tx) => {
      // Archiving the sheep ends their assignment; history stays readable.
      await tx.query(
        `update shepherding_assignments
         set ended_on = $2, ended_by = $3, ended_reason = 'member archived'
         where member_id = $1 and ended_on is null`,
        [row.id, todayIn('UTC'), actor],
      );
      await tx.orm
        .update(members)
        .set({
          archivedAt: sql`now()`,
          version: sql`${members.version} + 1`,
          updatedAt: sql`now()`,
          updatedBy: actor,
        })
        .where(eq(members.id, row.id));
      await cancelPendingRemindersForMember(tx, row.id, 'member_archived', actor, 'admin');
      await cancelPendingMemberEventRemindersForMember(
        tx,
        row.id,
        'member_archived',
        actor,
        'admin',
      );
    });
    await reconcileMemberDateOccurrences(this.db, row.id, actor);
  }

  async restore(memberNo: string, actor: string): Promise<MemberDetail> {
    const rows = await this.db.orm
      .update(members)
      .set({
        archivedAt: null,
        version: sql`${members.version} + 1`,
        updatedAt: sql`now()`,
        updatedBy: actor,
      })
      .where(
        and(
          sql`lower(${members.memberNo}) = lower(${memberNo})`,
          sql`${members.archivedAt} is not null`,
          isNull(members.purgedAt),
        ),
      )
      .returning({ id: members.id });
    if (rows.length === 0) {
      throw new ConflictError(`Member ${memberNo} is not archived, or does not exist`);
    }
    await reconcileMemberDateOccurrences(this.db, rows[0]!.id, actor);
    const detail = await this.findById(rows[0]!.id);
    return detail!;
  }

  async purge(memberNo: string, confirmation: string, actor: string): Promise<void> {
    if (confirmation !== memberNo) {
      throw new ValidationError('confirmation must repeat the member number exactly');
    }
    const row = await this.findAnyRow(memberNo);
    if (!row) throw new NotFoundError(`Member ${memberNo} was not found`);
    if (row.purged_at) throw new ConflictError(`Member ${memberNo} has already been purged`);

    await this.db.transaction(async (tx) => {
      await tx.query('delete from member_contact_links where member_id = $1', [row.id]);
      await tx.query('delete from member_contacts where member_id = $1', [row.id]);
      // Proofs and audit hang off the contacts and the member; purge is PII
      // erasure, so the confirmation rows and codes go with the rest (MR-53).
      await tx.query('delete from member_confirmations where member_id = $1', [row.id]);
      await tx.query('delete from member_verification_codes where member_id = $1', [row.id]);
      // The pending request retains the caller's number encrypted only until a
      // decision; a purge erases it (MR-53).
      await tx.query(
        'update registration_requests set phone_encrypted = null where member_id = $1',
        [row.id],
      );
      await tx.query('delete from subscription_coverage where member_id = $1', [row.id]);
      await tx.query('delete from subscription_claims where member_id = $1', [row.id]);
      await tx.query('delete from subscriptions where policyholder_member_id = $1', [row.id]);
      await tx.query(
        'delete from member_relationships where member_id = $1 or related_member_id = $1',
        [row.id],
      );
      await tx.query('delete from member_ministries where member_id = $1', [row.id]);
      // Assignments are never deleted normally; purge is PII erasure, and the
      // cascade removes their calls too.
      await tx.query(
        'delete from shepherding_assignments where officer_member_id = $1 or member_id = $1',
        [row.id],
      );
      await tx.query('delete from attendance_suppressions where member_id = $1', [row.id]);
      await tx.query('delete from attendance where member_id = $1', [row.id]);
      await tx.orm
        .update(members)
        .set({
          firstName: null,
          lastName: null,
          otherNames: null,
          maidenName: null,
          alias: null,
          dob: null,
          weddingOn: null,
          placeOfResidence: null,
          addressLine: null,
          // Free text the member or an officer typed is PII, like the address;
          // the two movement dates are not, and `joinedOn` stays for the same reason.
          cameFrom: null,
          movedToAssembly: null,
          gender: 'undisclosed',
          isPresbyter: false,
          presbyterRank: null,
          titleCode: null,
          titledOn: null,
          membershipCardNo: null,
          // A face is PII like a name; purge erases it with the rest.
          photo: null,
          photoContentType: null,
          photoUpdatedAt: null,
          // MR-52: the audit is the source, so the inert legacy date goes too.
          verifiedAt: null,
          archivedAt: sql`now()`,
          purgedAt: sql`now()`,
          version: sql`${members.version} + 1`,
          updatedAt: sql`now()`,
          updatedBy: actor,
        })
        .where(eq(members.id, row.id));
      await cancelPendingRemindersForMember(tx, row.id, 'member_purged', actor, 'admin');
      // PII erasure: the member's own event reminders, their ledger entries and
      // their member-date occurrences (dob/joined_on) go; the shared event stays.
      await tx.query(
        `update notification_slot_instances i
            set status = case when i.status = 'scheduled' then 'cancelled' else i.status end,
                cancellation_code = coalesce(i.cancellation_code, 'occurrence_cancelled'),
                cancellation_reason = coalesce(i.cancellation_reason, 'member_purged'),
                cancelled_at = coalesce(i.cancelled_at, now()),
                cancelled_by = coalesce(i.cancelled_by, $2),
                finished_at = case when i.status = 'scheduled' then now() else i.finished_at end
           from event_occurrences o
          where o.id = i.occurrence_id and o.member_id = $1`,
        [row.id, actor],
      );
      await tx.query(
        `delete from reminder_events where member_id = $1 and reminder_kind = 'member'`,
        [row.id],
      );
      await tx.query('delete from member_event_reminders where member_id = $1', [row.id]);
      await tx.query('delete from event_occurrences where member_id = $1', [row.id]);
      await tx.query('delete from occurrence_subjects where member_id = $1', [row.id]);
      await tx.query('delete from member_profile_history where member_id = $1', [row.id]);
    });
  }

  // -- contacts ------------------------------------------------------------

  async addContact(memberNo: string, input: ContactInput, actor: string): Promise<ContactDto> {
    const row = await this.requireRow(memberNo);
    const id = await this.db.transaction(async (tx) => {
      const contact = await this.insertContact(tx, row.id, input);
      await touch(tx, row.id, actor);
      return contact.id;
    });
    const contacts = await this.contactsFor(row.id);
    return contacts.find((contact) => contact.id === id)!;
  }

  async updateContact(
    memberNo: string,
    contactId: string,
    input: Partial<ContactInput>,
    actor: string,
  ): Promise<ContactDto> {
    const row = await this.requireRow(memberNo);
    const [existing] = await this.db.query<{
      kind: ContactKind;
      value: string;
      normalized_value: string;
      display_order: number;
    }>(
      'select kind, value, normalized_value, display_order from member_contacts where id = $1 and member_id = $2',
      [contactId, row.id],
    );
    if (!existing) throw new NotFoundError(`Contact ${contactId} was not found`);

    const kind = input.kind ?? existing.kind;
    const value = input.value ?? existing.value;
    const normalized = normalizeContactValue(kind, value);
    // MR-32: a change of kind or value clears this contact's proof; a reorder
    // alone does not, because the value a code proved is unchanged.
    const proofCleared = kind !== existing.kind || normalized !== existing.normalized_value;

    try {
      await this.db.transaction(async (tx) => {
        await tx.orm
          .update(memberContacts)
          .set({
            kind,
            value: value.trim(),
            normalizedValue: normalized,
            displayOrder: input.displayOrder ?? existing.display_order,
            ...(proofCleared ? { verifiedAt: null } : {}),
            updatedAt: sql`now()`,
          })
          .where(eq(memberContacts.id, contactId));
        await touch(tx, row.id, actor);
      });
    } catch (error) {
      if (sqlState(error) === '23505') {
        throw new ConflictError(`Contact value "${value}" already belongs to a member`);
      }
      throw error;
    }

    const contacts = await this.contactsFor(row.id);
    return contacts.find((contact) => contact.id === contactId)!;
  }

  async removeContact(memberNo: string, contactId: string, actor: string): Promise<void> {
    const row = await this.requireRow(memberNo);

    await this.db.transaction(async (tx) => {
      const deleted = await tx.orm
        .delete(memberContacts)
        .where(and(eq(memberContacts.id, contactId), eq(memberContacts.memberId, row.id)))
        .returning({ id: memberContacts.id });
      if (deleted.length === 0) {
        throw new NotFoundError(`Contact ${contactId} was not found on member ${memberNo}`);
      }
      // MR-38: removing the last own contact of a member with no guardian would
      // make them unreachable, so the delete is rolled back with a 409.
      await this.assertRemovalKeepsReachable(tx, row.id);
      await touch(tx, row.id, actor);
    });
  }

  async linkContact(memberNo: string, contactId: string, actor: string): Promise<ContactDto> {
    const row = await this.requireRow(memberNo);
    const [contact] = await this.db.query<{ member_id: string }>(
      'select member_id from member_contacts where id = $1',
      [contactId],
    );
    if (!contact) throw new NotFoundError(`Contact ${contactId} was not found`);
    if (contact.member_id === row.id) {
      throw new ConflictError('A member already owns this contact');
    }

    try {
      await this.db.transaction(async (tx) => {
        const [next] = await tx.query<{ next: number }>(
          'select coalesce(max(display_order), 0) + 1 as next from member_contact_links where member_id = $1',
          [row.id],
        );
        await tx.orm.insert(memberContactLinks).values({
          memberId: row.id,
          contactId,
          displayOrder: next!.next,
        });
        await touch(tx, row.id, actor);
      });
    } catch (error) {
      if (sqlState(error) === '23505') {
        throw new ConflictError('This contact is already linked to the member');
      }
      throw error;
    }

    const contacts = await this.contactsFor(row.id);
    return contacts.find((item) => item.id === contactId)!;
  }

  async unlinkContact(memberNo: string, contactId: string, actor: string): Promise<void> {
    const row = await this.requireRow(memberNo);
    await this.db.transaction(async (tx) => {
      const deleted = await tx.orm
        .delete(memberContactLinks)
        .where(
          and(eq(memberContactLinks.memberId, row.id), eq(memberContactLinks.contactId, contactId)),
        )
        .returning({ id: memberContactLinks.id });
      if (deleted.length === 0) throw new NotFoundError('This contact is not linked to the member');
      // MR-38: the same refusal as a removal. A link is not an own contact, so
      // unlinking cannot rescue an unreachable member either.
      await this.assertRemovalKeepsReachable(tx, row.id);
      await touch(tx, row.id, actor);
    });
  }

  // -- subscriptions -------------------------------------------------------

  async addSubscription(
    memberNo: string,
    input: SubscriptionInput,
    actor: string,
  ): Promise<SubscriptionDto> {
    const row = await this.requireRow(memberNo);
    const startedOn = input.startedOn ? assertDate(input.startedOn, 'startedOn') : todayIn('UTC');

    const subscriptionId = await this.db.transaction(async (tx) => {
      const [created] = await tx.orm
        .insert(subscriptionsTable)
        .values({
          kind: input.kind,
          policyholderMemberId: row.id,
          scope: input.scope,
          reference: optionalText(input.reference),
          startedOn,
          createdBy: actor,
        })
        .returning({ id: subscriptionsTable.id });

      const covered = input.scope === 'household' ? (input.coveredMemberNos ?? []) : [];
      for (const memberNoToCover of covered) {
        const [coveredRow] = await tx.query<{ id: string }>(
          'select id from members where lower(member_no) = lower($1) and purged_at is null',
          [memberNoToCover],
        );
        if (!coveredRow) throw new NotFoundError(`Member ${memberNoToCover} was not found`);
        await this.insertCoverage(tx, created!.id, coveredRow.id, startedOn);
      }

      await touch(tx, row.id, actor);
      return created!.id;
    });

    const subscriptions = await this.subscriptionsFor(row.id);
    return subscriptions.find((item) => item.id === subscriptionId)!;
  }

  async endSubscription(memberNo: string, subscriptionId: string, actor: string): Promise<void> {
    const row = await this.requireRow(memberNo);
    await this.db.transaction(async (tx) => {
      const updated = await tx.orm
        .update(subscriptionsTable)
        .set({
          status: 'ended',
          endedOn: sql`coalesce(${subscriptionsTable.endedOn}, ${todayIn('UTC')}::date)`,
          updatedBy: actor,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(subscriptionsTable.id, subscriptionId),
            eq(subscriptionsTable.policyholderMemberId, row.id),
            eq(subscriptionsTable.status, 'active'),
          ),
        )
        .returning({ id: subscriptionsTable.id });
      if (updated.length === 0) throw new NotFoundError('Active subscription was not found');
      await touch(tx, row.id, actor);
    });
  }

  // -- ministries ----------------------------------------------------------

  async assignMinistry(memberNo: string, code: string, actor: string): Promise<MinistryDto> {
    const row = await this.requireRow(memberNo);
    await this.db.transaction(async (tx) => {
      await this.assignMinistryTx(tx, row.id, code);
      await touch(tx, row.id, actor);
    });
    const ministries = await this.ministriesFor(row.id);
    return ministries.find((ministry) => ministry.code === code.toUpperCase())!;
  }

  async removeMinistry(memberNo: string, code: string, actor: string): Promise<void> {
    const row = await this.requireRow(memberNo);
    await this.db.transaction(async (tx) => {
      const deleted = await tx.query(
        `delete from member_ministries mm using ministries mi
         where mm.ministry_id = mi.id and mm.member_id = $1 and lower(mi.code) = lower($2)
         returning mm.ministry_id`,
        [row.id, code],
      );
      if (deleted.length === 0) throw new NotFoundError(`Member does not serve in ${code}`);
      await touch(tx, row.id, actor);
    });
  }

  /**
   * Sets, replaces or clears the duty a member carries in one ministry. The
   * membership is the key, so a second position replaces the first rather than
   * adding a row (O-2).
   */
  async setMinistryPosition(
    memberNo: string,
    ministryCode: string,
    positionCode: string | null,
    actor: string,
  ): Promise<MinistryDto> {
    const row = await this.requireRow(memberNo);
    const [membership] = await this.db.query<{ ministry_id: string; code: string; name: string }>(
      `select mm.ministry_id, mi.code, mi.name
         from member_ministries mm
         join ministries mi on mi.id = mm.ministry_id
        where mm.member_id = $1 and lower(mi.code) = lower($2)`,
      [row.id, ministryCode],
    );
    if (!membership) {
      throw new NotFoundError(`Member ${memberNo} does not serve in ${ministryCode}`);
    }

    const position =
      positionCode === null ? null : await this.requireAssignablePosition(positionCode);

    await this.db.transaction(async (tx) => {
      await tx.query(
        'update member_ministries set position_code = $3 where member_id = $1 and ministry_id = $2',
        [row.id, membership.ministry_id, position?.code ?? null],
      );
      await touch(tx, row.id, actor);
    });

    return {
      code: membership.code,
      name: membership.name,
      position: position === null ? null : { code: position.code, label: position.label },
    };
  }

  // -- relationships -------------------------------------------------------

  async addRelationship(
    memberNo: string,
    input: { relatedMemberNo: string; type: RelationshipType; isDependent?: boolean },
    actor: string,
  ): Promise<RelationshipDto> {
    const row = await this.requireRow(memberNo);
    if (!RELATIONSHIP_TYPES.includes(input.type)) {
      throw new ValidationError('relationship type is not recognised');
    }
    const related = await this.requireRow(input.relatedMemberNo);
    const isGuardian = input.type === 'guardian';
    // A guardian link to the member itself is the eligibility rule's own case, so
    // it answers `guardian_not_eligible` rather than the generic self-link refusal.
    if (related.id === row.id && !isGuardian) {
      throw new ValidationError('A member cannot be related to itself');
    }

    try {
      await this.db.transaction(async (tx) => {
        if (isGuardian) {
          // MR-40 and MR-42: a guardian is an eligible adult reached through an
          // own contact or a chain of at most three links, and the edge is always
          // marked dependent whatever the caller sent.
          await this.assertGuardianEligible(tx, row.id, input.relatedMemberNo);
        }
        await tx.query(
          `insert into member_relationships (member_id, related_member_id, type, is_dependent, created_by)
           values ($1,$2,$3,$4,$5)`,
          [row.id, related.id, input.type, isGuardian ? true : (input.isDependent ?? false), actor],
        );
        await touch(tx, row.id, actor);
        await touch(tx, related.id, actor);
      });
    } catch (error) {
      if (sqlState(error) === '23505') {
        throw new ConflictError(
          'This relationship already exists, or the member already has a spouse',
        );
      }
      throw error;
    }

    const relationships = await this.relationshipsFor(row.id);
    return relationships.find((item) => item.memberNo === related.member_no)!;
  }

  async removeRelationship(memberNo: string, relationshipId: string, actor: string): Promise<void> {
    const row = await this.requireRow(memberNo);
    await this.db.transaction(async (tx) => {
      const [edge] = await tx.query<{
        member_id: string;
        related_member_id: string;
        type: RelationshipType;
      }>(
        `select member_id, related_member_id, type from member_relationships
          where id = $1 and (member_id = $2 or related_member_id = $2)`,
        [relationshipId, row.id],
      );
      if (!edge) throw new NotFoundError('Relationship was not found');

      await tx.query('delete from member_relationships where id = $1', [relationshipId]);

      if (edge.type === 'guardian') {
        // MR-39: the link may only go when the member it anchored and every
        // dependant whose chain passed through it stay reachable without it. The
        // delete is inside the transaction, so a refusal leaves the link in place.
        const dependant = edge.member_id;
        const affected = [dependant, ...(await this.descendantIds(tx, dependant))];
        for (const memberId of affected) {
          const chain = await this.resolveChain(tx, memberId, GUARDIAN_CHAIN_LIMIT);
          if (!chain.reachable) {
            throw new GuardianRequiredError(
              'This guardian is the only route from a member to an own contact; record a contact or another guardian first',
            );
          }
        }
      }

      await touch(tx, edge.member_id, actor);
      await touch(tx, edge.related_member_id, actor);
    });
  }

  // -- guardians and reachability ------------------------------------------

  /**
   * The adults who may become `forMemberNo`'s guardian (MR-40): 18 or over, not
   * the member and not one of its descendants, and reachable through an own
   * contact or a chain that ends at one. `via` names the members the chain
   * passes after the guardian, ending at the contact holder.
   */
  async guardianCandidates(forMemberNo?: string): Promise<GuardianDto[]> {
    const subject = forMemberNo ? await this.findRow(forMemberNo, false) : null;
    const excluded = new Set<string>();
    if (subject) {
      excluded.add(subject.id);
      for (const id of await this.descendantIds(this.readDb, subject.id)) excluded.add(id);
    }

    const rows = await this.readDb.query<GuardianMemberRow>(
      `select id, member_no, first_name, last_name, other_names, dob
         from members
        where archived_at is null and purged_at is null and dob is not null
        order by lower(member_no)`,
    );

    const candidates: GuardianDto[] = [];
    for (const row of rows) {
      if (excluded.has(row.id)) continue;
      const age = ageInYears(isoDate(row.dob));
      if (age === null || age < 18) continue;

      const chain = await this.resolveChain(this.readDb, row.id, GUARDIAN_CHAIN_LIMIT - 1);
      if (!chain.reachable) continue;

      candidates.push({
        memberNo: row.member_no,
        name: displayName(row.first_name, row.last_name, row.other_names),
        contactMasked: chain.contact
          ? maskContactValue(chain.contact.kind, chain.contact.value)
          : '',
        via: chain.via,
      });
    }
    return candidates;
  }

  /** The member's own contacts in resolution order: WhatsApp, email, then phone. */
  private async primaryOwnContact(
    client: ReadDb,
    memberId: string,
  ): Promise<{ kind: ContactKind; value: string } | null> {
    const [row] = await client.query<{ kind: ContactKind; value: string }>(
      `select kind, value from member_contacts
        where member_id = $1
        order by case kind when 'whatsapp' then 0 when 'email' then 1 else 2 end,
                 display_order, created_at
        limit 1`,
      [memberId],
    );
    return row ?? null;
  }

  /**
   * A member's first guardian by creation order. The row's `member_id` is the
   * dependent and `related_member_id` the guardian, whoever opened the link.
   */
  private async guardianRow(client: ReadDb, memberId: string): Promise<GuardianMemberRow | null> {
    const [row] = await client.query<GuardianMemberRow>(
      `select g.id, g.member_no, g.first_name, g.last_name, g.other_names, g.dob
         from member_relationships r
         join members g on g.id = r.related_member_id
        where r.member_id = $1 and r.type = 'guardian'
        order by r.created_at, r.id
        limit 1`,
      [memberId],
    );
    return row ?? null;
  }

  /** Every member whose guardian chain runs through this one, transitively. */
  private async descendantIds(client: ReadDb, ancestorId: string): Promise<string[]> {
    const rows = await client.query<{ id: string }>(
      `with recursive descendants as (
         select r.member_id as id
           from member_relationships r
          where r.type = 'guardian' and r.related_member_id = $1
         union
         select r.member_id
           from member_relationships r
           join descendants d on r.related_member_id = d.id
          where r.type = 'guardian'
       )
       select id from descendants`,
      [ancestorId],
    );
    return rows.map((row) => row.id);
  }

  /**
   * Walks from a member to the own contact that reaches them: the member itself
   * when it holds one, otherwise its guardians in order of creation. `limit` is
   * the number of guardian links the walk may use, so a caller asking about a
   * candidate passes one fewer than the member's total allowance.
   */
  private async resolveChain(
    client: ReadDb,
    startId: string,
    limit: number,
  ): Promise<GuardianChain> {
    const visited = new Set<string>([startId]);
    const via: string[] = [];
    let currentId = startId;
    let steps = 0;

    for (;;) {
      const contact = await this.primaryOwnContact(client, currentId);
      if (contact) return { reachable: true, failure: 'none', steps, via, contact };

      const guardian = await this.guardianRow(client, currentId);
      if (!guardian) {
        return { reachable: false, failure: 'unreachable', steps, via, contact: null };
      }
      if (visited.has(guardian.id)) {
        return { reachable: false, failure: 'cycle', steps, via, contact: null };
      }

      steps += 1;
      if (steps > limit) {
        return { reachable: false, failure: 'too_long', steps, via, contact: null };
      }

      visited.add(guardian.id);
      via.push(displayName(guardian.first_name, guardian.last_name, guardian.other_names));
      currentId = guardian.id;
    }
  }

  /** MR-38: the member must have an own contact or a guardian chain that ends at one. */
  /**
   * MR-38: the member plus its contacts and guardian link form one aggregate, and the
   * aggregate must be reachable. `create` calls this after `createWithin`; the
   * registration-request approval builds its own transaction, so it calls this too.
   */
  async assertReachable(client: DbClient, memberId: string): Promise<void> {
    const chain = await this.resolveChain(client, memberId, GUARDIAN_CHAIN_LIMIT);
    if (!chain.reachable) throw new NoContactOrGuardianError();
  }

  /**
   * MR-38's removal rule: taking the last own contact of a member with no
   * guardian is a conflict, not a validation failure, because the request is
   * well formed and the record is what cannot hold it.
   */
  private async assertRemovalKeepsReachable(client: DbClient, memberId: string): Promise<void> {
    const chain = await this.resolveChain(client, memberId, GUARDIAN_CHAIN_LIMIT);
    if (!chain.reachable) throw new GuardianRequiredError();
  }

  /**
   * MR-40's eligibility rules, in the order the contract names them: an existing
   * active member, aged 18 or over, not the member itself, not a descendant, and
   * reachable through a chain that neither cycles nor exceeds the link cap.
   */
  private async assertGuardianEligible(
    client: DbClient,
    dependentId: string,
    guardianMemberNo: string,
  ): Promise<GuardianMemberRow> {
    const [guardian] = await client.query<GuardianMemberRow>(
      `select id, member_no, first_name, last_name, other_names, dob
         from members
        where lower(member_no) = lower($1) and archived_at is null and purged_at is null`,
      [guardianMemberNo],
    );
    if (!guardian) throw new NotFoundError(`Member ${guardianMemberNo} was not found`);

    if (guardian.id === dependentId) {
      throw new GuardianNotEligibleError('A member cannot be their own guardian');
    }

    const age = ageInYears(isoDate(guardian.dob));
    if (age === null || age < 18) {
      throw new GuardianNotEligibleError(
        `Member ${guardian.member_no} is under 18 and cannot be a guardian`,
      );
    }

    const descendants = await this.descendantIds(client, dependentId);
    if (descendants.includes(guardian.id)) {
      throw new GuardianNotEligibleError(
        `Member ${guardian.member_no} already depends on this member and cannot be its guardian`,
      );
    }

    const chain = await this.resolveChain(client, guardian.id, GUARDIAN_CHAIN_LIMIT - 1);
    if (chain.failure === 'cycle') throw new GuardianChainCycleError();
    if (chain.failure === 'too_long') throw new GuardianChainTooLongError();
    if (!chain.reachable) throw new GuardianChainUnreachableError();

    return guardian;
  }

  /** The guardian edge, always dependent (MR-42), written inside the caller's transaction. */
  private async insertGuardianLink(
    client: DbClient,
    dependentId: string,
    guardianId: string,
    actor: string,
  ): Promise<void> {
    try {
      await client.query(
        `insert into member_relationships (member_id, related_member_id, type, is_dependent, created_by)
         values ($1,$2,'guardian',true,$3)`,
        [dependentId, guardianId, actor],
      );
    } catch (error) {
      if (sqlState(error) === '23505') {
        throw new ConflictError('This relationship already exists');
      }
      throw error;
    }
  }

  /**
   * The detail's `guardian` projection (MR-41): the immediate guardian, the
   * masked contact the chain resolves to, and the members it passes after the
   * guardian. Null when the member has no guardian.
   */
  private async guardianFor(client: DbClient, memberId: string): Promise<GuardianDto | null> {
    const guardian = await this.guardianRow(client, memberId);
    if (!guardian) return null;

    const chain = await this.resolveChain(client, guardian.id, GUARDIAN_CHAIN_LIMIT);
    return {
      memberNo: guardian.member_no,
      name: displayName(guardian.first_name, guardian.last_name, guardian.other_names),
      contactMasked: chain.contact ? maskContactValue(chain.contact.kind, chain.contact.value) : '',
      via: chain.via,
    };
  }

  // -- attendance ----------------------------------------------------------

  async getAttendance(memberNo: string): Promise<AttendanceSeriesDto[]> {
    const row = await this.requireRow(memberNo);
    return this.attendanceFor(row, this.readDb);
  }

  async recordAttendance(
    memberNo: string,
    input: { seriesId: string; date: string },
    actor: string,
  ): Promise<AttendanceEntryDto> {
    const row = await this.requireRow(memberNo);
    const date = assertDate(input.date);

    const [series] = await this.db.query<{ name: string; timezone: string }>(
      `select e.name, e.timezone
         from events e
        where e.id = $1
          and e.archived_at is null
          and e.status = 'active'
          and exists (
            select 1 from event_recurrence_versions rv where rv.event_id = e.id
          )`,
      [input.seriesId],
    );
    if (!series) throw new NotFoundError(`Series ${input.seriesId} was not found`);

    const occurrences = await resolveSeriesOccurrences(this.db, input.seriesId, date, date);
    if (!occurrences.includes(date)) {
      throw new ValidationError(`${date} was not a held occurrence of ${series.name}`);
    }

    // The shared close is checked before the today rule, so a closed past
    // session answers `session_closed`, not a date refusal (AC-33). This path
    // only reads the occurrence; the occurrence is minted inside the transaction.
    const [closedTarget] = await this.db.query<{ id: string }>(
      'select id from event_occurrences where event_id = $1 and date = $2',
      [input.seriesId, date],
    );
    if (closedTarget && (await sessionIsClosed(this.db, input.seriesId, date))) {
      throw new SessionClosedError(
        `The session on ${date} is closed; no further per-member write is accepted`,
      );
    }

    // A manual row is accepted only for a session dated today in the event
    // timezone, and never after a shared close.
    if (date !== todayIn(series.timezone)) {
      throw new ValidationError(
        `Per-member attendance is accepted only for a session dated today in ${series.timezone}`,
      );
    }

    try {
      const eventId = await this.db.transaction(async (tx) => {
        const [occurrence] = await tx.query<{ id: string }>(
          `with inserted as (
             insert into event_occurrences (event_id, date, start_time, end_time, status)
             values ($1, $2, null, null, 'scheduled')
             on conflict (event_id, date, venue) where member_id is null do nothing
             returning id
           )
           select id from inserted
           union all
           select id from event_occurrences where event_id = $1 and date = $2
           limit 1`,
          [input.seriesId, date],
        );
        if (await sessionIsClosed(tx, input.seriesId, date)) {
          throw new SessionClosedError(
            `The session on ${date} is closed; no further per-member write is accepted`,
          );
        }
        await tx.query(
          `insert into attendance (member_id, occurrence_id, source, created_by)
           values ($1,$2,'manual',$3)`,
          [row.id, occurrence!.id, actor],
        );
        await tx.query(
          'delete from attendance_suppressions where member_id = $1 and occurrence_id = $2',
          [row.id, occurrence!.id],
        );
        await touch(tx, row.id, actor);
        return input.seriesId;
      });

      const [entry] = await this.db.query<{
        id: string;
        session_date: string;
        source: 'import' | 'manual';
        event_name: string;
      }>(
        `select a.id, o.date as session_date, a.source, e.name as event_name
           from attendance a
           join event_occurrences o on o.id = a.occurrence_id
           join events e on e.id = o.event_id
          where a.member_id = $1 and o.event_id = $2 and o.date = $3`,
        [row.id, eventId, date],
      );

      return {
        id: entry!.id,
        date: isoDate(entry!.session_date)!,
        source: entry!.source,
        eventId,
        eventName: entry!.event_name,
      };
    } catch (error) {
      if (sqlState(error) === '23505') {
        throw new ConflictError(`Attendance for ${date} is already recorded`);
      }
      throw error;
    }
  }

  async deleteAttendance(memberNo: string, attendanceId: string, actor: string): Promise<void> {
    const row = await this.requireRow(memberNo);
    await this.db.transaction(async (tx) => {
      const [entry] = await tx.query<{
        occurrence_id: string;
        event_id: string;
        session_date: string;
        source: 'import' | 'manual';
      }>(
        `select a.occurrence_id, o.event_id, o.date as session_date, a.source
           from attendance a
           join event_occurrences o on o.id = a.occurrence_id
          where a.id = $1 and a.member_id = $2`,
        [attendanceId, row.id],
      );
      if (!entry) throw new NotFoundError(`Attendance ${attendanceId} was not found`);

      if (await sessionIsClosed(tx, entry.event_id, entry.session_date)) {
        throw new SessionClosedError(
          `The session on ${entry.session_date} is closed; no further per-member write is accepted`,
        );
      }

      await tx.query('delete from attendance where id = $1', [attendanceId]);

      if (entry.source === 'import') {
        await tx.query(
          `insert into attendance_suppressions (member_id, occurrence_id, suppressed_by)
           values ($1,$2,$3) on conflict do nothing`,
          [row.id, entry.occurrence_id, actor],
        );
      }

      await touch(tx, row.id, actor);
    });
  }

  // -- internals -----------------------------------------------------------

  async findRow(memberNo: string, includeArchived: boolean): Promise<MemberRow | null> {
    const where = includeArchived
      ? and(sql`lower(${members.memberNo}) = lower(${memberNo})`, isNull(members.purgedAt))
      : and(
          sql`lower(${members.memberNo}) = lower(${memberNo})`,
          isNull(members.purgedAt),
          isNull(members.archivedAt),
        );
    const [row] = await this.db.orm.select(memberColumns).from(members).where(where).limit(1);
    return (row as MemberRow) ?? null;
  }

  /** Purge has to see its own tombstone to answer "already purged". */
  private async findAnyRow(memberNo: string): Promise<MemberRow | null> {
    const [row] = await this.db.orm
      .select(memberColumns)
      .from(members)
      .where(sql`lower(${members.memberNo}) = lower(${memberNo})`)
      .limit(1);
    return (row as MemberRow) ?? null;
  }

  async requireRow(memberNo: string): Promise<MemberRow> {
    const row = await this.findRow(memberNo, false);
    if (!row) throw new NotFoundError(`Member ${memberNo} was not found`);
    return row;
  }

  private async findById(id: string): Promise<MemberDetail | null> {
    const [row] = await this.db.orm
      .select(memberColumns)
      .from(members)
      .where(eq(members.id, id))
      .limit(1);
    return row ? this.toDetail(row as MemberRow) : null;
  }

  private async toSummaries(
    rows: MemberRow[],
    options: SummaryOptions = {},
  ): Promise<MemberSummary[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);
    const contacts = await this.contactsForMany(ids);
    const ministries = await this.ministriesForMany(ids);
    const labels = await this.titleLabels(
      rows.map((row) => row.title_code).filter((code): code is string => code !== null),
    );

    const attendance = options.includeAttendance
      ? await this.attendanceSummaries(rows, options.seriesId)
      : null;
    const subscriptions = options.includeSubscriptions
      ? await this.subscriptionSummaries(ids)
      : null;

    return rows.map((row) => {
      const summary = this.toSummary(
        row,
        (contacts.get(row.id) ?? []).length,
        ministries.get(row.id) ?? [],
        this.titleFor(row, labels),
      );
      if (attendance) summary.attendance = attendance.get(row.id) ?? null;
      if (subscriptions) summary.subscriptions = subscriptions.get(row.id) ?? [];
      return summary;
    });
  }

  private toSummary(
    row: MemberRow,
    contactCount: number,
    ministries: MinistryDto[],
    title: PresbyterTitleDto | null,
  ): MemberSummary {
    return {
      memberNo: row.member_no,
      firstName: row.first_name ?? '',
      lastName: row.last_name ?? '',
      otherNames: row.other_names,
      gender: row.gender,
      age: ageInYears(isoDate(row.dob)),
      ageMonths: ageInMonths(isoDate(row.dob)),
      placeOfResidence: row.place_of_residence,
      joinedOn: isoDate(row.joined_on),
      weddingOn: isoDate(row.wedding_on),
      isPresbyter: row.is_presbyter,
      title,
      photoUpdatedAt: isoTimestamp(row.photo_updated_at),
      archivedAt: isoTimestamp(row.archived_at),
      contactCount,
      ministries,
    };
  }

  private async toDetail(row: MemberRow): Promise<MemberDetail> {
    const [
      contacts,
      subscriptions,
      ministries,
      relationships,
      attendance,
      labels,
      overview,
      guardian,
      verifiedContacts,
      confirmedAt,
      profileHistory,
    ] = await Promise.all([
      this.contactsFor(row.id),
      this.subscriptionsFor(row.id),
      this.ministriesFor(row.id),
      this.relationshipsFor(row.id),
      this.attendanceFor(row),
      this.titleLabels(row.title_code === null ? [] : [row.title_code]),
      new ShepherdingRepository(this.db).overviewForMember(row.id),
      this.guardianFor(this.db, row.id),
      loadVerifiedContacts(this.db, row.id, this.countryCode),
      loadActiveConfirmation(this.db, row.id),
      this.profileHistoryFor(row.id),
    ]);

    return {
      ...this.toSummary(row, contacts.length, ministries, this.titleFor(row, labels)),
      id: row.id,
      presbyterRank: row.presbyter_rank,
      membershipCardNo: row.membership_card_no,
      verifiedContacts,
      confirmedAt,
      maidenName: row.maiden_name,
      alias: row.alias,
      dob: isoDate(row.dob),
      weddingOn: isoDate(row.wedding_on),
      addressLine: row.address_line,
      assemblyJoinedOn: isoDate(row.assembly_joined_on),
      cameFrom: row.came_from,
      movedOutOn: isoDate(row.moved_out_on),
      movedToAssembly: row.moved_to_assembly,
      shepherd: overview.shepherd,
      guardian,
      calls: overview.calls,
      purgedAt: isoTimestamp(row.purged_at),
      version: row.version,
      createdAt: isoTimestamp(row.created_at)!,
      updatedAt: isoTimestamp(row.updated_at)!,
      contacts,
      subscriptions,
      relationships,
      attendance,
      profileHistory,
    };
  }

  private async profileHistoryFor(memberId: string): Promise<MemberDetail['profileHistory']> {
    const rows = await this.db.query<{
      id: string;
      kind: 'birth' | 'death' | 'wedding';
      subject: string | null;
      life_event_date: string;
      ceremony_date: string;
      venue: string;
      event_id: string | null;
      occurrence_id: string | null;
      event_name: string;
    }>(
      `select id, kind, subject, life_event_date::text as life_event_date,
              ceremony_date::text as ceremony_date, venue, event_id, occurrence_id, event_name
         from member_profile_history
        where member_id = $1
        order by life_event_date desc, id desc`,
      [memberId],
    );
    return rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      subject: row.subject,
      lifeEventDate: row.life_event_date,
      ceremonyDate: row.ceremony_date,
      venue: row.venue,
      eventId: row.event_id,
      occurrenceId: row.occurrence_id,
      eventName: row.event_name,
    }));
  }

  private async contactsFor(memberId: string): Promise<ContactDto[]> {
    return (await this.contactsForMany([memberId])).get(memberId) ?? [];
  }

  /**
   * One calendar load and one attendance query for the whole page; each member
   * is then clipped to their own window with the same rule the detail uses.
   */
  private async attendanceSummaries(
    rows: MemberRow[],
    seriesId: string | undefined,
  ): Promise<Map<string, MemberAttendanceSummary>> {
    if (!seriesId) {
      throw new ValidationError('seriesId is required when include=attendance');
    }

    const [series] = await this.db.query<{ name: string; timezone: string }>(
      `select e.name, e.timezone
         from events e
        where e.id = $1
          and e.archived_at is null
          and e.status = 'active'
          and exists (
            select 1 from event_recurrence_versions rv where rv.event_id = e.id
          )`,
      [seriesId],
    );
    if (!series) throw new NotFoundError(`Series ${seriesId} was not found`);

    const calendar = await loadCalendar(this.db, seriesId);
    const start = seriesStart(calendar.schedules);
    const endsOn = calendar.schedules[calendar.schedules.length - 1]?.endsOn ?? null;
    const today = todayIn(series.timezone);
    const rangeEnd = endsOn ?? today;

    const occurrences =
      start && start <= rangeEnd ? resolveCalendarOccurrences(calendar, start, rangeEnd) : [];

    const ids = rows.map((row) => row.id);
    const attended = await this.db.query<{ member_id: string; session_date: string | Date }>(
      `select a.member_id, o.date as session_date
         from attendance a
         join event_occurrences o on o.id = a.occurrence_id
        where o.event_id = $1 and a.member_id = any($2::uuid[])`,
      [seriesId, ids],
    );

    const byMember = new Map<string, string[]>();
    for (const entry of attended) {
      const dates = byMember.get(entry.member_id) ?? [];
      dates.push(isoDate(entry.session_date)!);
      byMember.set(entry.member_id, dates);
    }

    const summaries = new Map<string, MemberAttendanceSummary>();
    for (const row of rows) {
      const joinedOn = isoDate(row.joined_on) ?? isoDate(row.created_at);
      const windowStart = start ? (joinedOn && joinedOn > start ? joinedOn : start) : today;
      const windowEnd = endsOn && endsOn < today ? endsOn : today;
      const inWindow =
        start && windowStart <= windowEnd
          ? occurrences.filter((date) => date >= windowStart && date <= windowEnd)
          : [];
      const attendedDates = start
        ? (byMember.get(row.id) ?? []).filter((date) => date >= windowStart && date <= windowEnd)
        : [];

      const counts = summariseAttendance({
        occurrences: inWindow,
        attendedDates,
        endsOn,
        today,
      });

      summaries.set(row.id, {
        seriesId,
        seriesName: series.name,
        ...counts,
        lastAttendedOn: attendedDates.length
          ? attendedDates.reduce((latest, date) => (date > latest ? date : latest))
          : null,
      });
    }

    return summaries;
  }

  /** One query for policyholder rows and one for active coverage rows, merged per member. */
  private async subscriptionSummaries(
    memberIds: string[],
  ): Promise<Map<string, MemberSubscriptionSummary[]>> {
    const held = await this.db.query<{
      member_id: string;
      id: string;
      kind: SubscriptionKind | null;
      scope: 'individual' | 'household';
      status: 'active' | 'ended';
      policyholder_member_no: string;
      covered_count: number;
    }>(
      `select s.policyholder_member_id as member_id, s.id, s.kind, s.scope, s.status,
              holder.member_no as policyholder_member_no,
              (select count(*)::int from subscription_coverage sc
                where sc.subscription_id = s.id and sc.removed_on is null) as covered_count
         from subscriptions s
         join members holder on holder.id = s.policyholder_member_id
        where s.policyholder_member_id = any($1::uuid[])`,
      [memberIds],
    );

    const covering = await this.db.query<{
      member_id: string;
      id: string;
      kind: SubscriptionKind | null;
      scope: 'individual' | 'household';
      status: 'active' | 'ended';
      policyholder_member_no: string;
      covered_count: number;
    }>(
      `select sc.member_id, s.id, s.kind, s.scope, s.status,
              holder.member_no as policyholder_member_no,
              (select count(*)::int from subscription_coverage all_sc
                where all_sc.subscription_id = s.id and all_sc.removed_on is null) as covered_count
         from subscription_coverage sc
         join subscriptions s on s.id = sc.subscription_id
         join members holder on holder.id = s.policyholder_member_id
        where sc.member_id = any($1::uuid[]) and sc.removed_on is null`,
      [memberIds],
    );

    const summaries = new Map<string, Map<string, MemberSubscriptionSummary>>();
    const add = (row: (typeof held)[number], role: MemberSubscriptionSummary['role']): void => {
      const bySubscription = summaries.get(row.member_id) ?? new Map();
      // A member can be both policyholder and covered; the policyholder view wins.
      if (bySubscription.has(row.id)) return;
      bySubscription.set(row.id, {
        id: row.id,
        kind: row.kind,
        scope: row.scope,
        status: row.status,
        role,
        policyholderMemberNo: row.policyholder_member_no,
        coveredCount: row.covered_count,
      });
      summaries.set(row.member_id, bySubscription);
    };

    for (const row of held) add(row, 'policyholder');
    for (const row of covering) add(row, 'covered');

    const result = new Map<string, MemberSubscriptionSummary[]>();
    for (const [memberId, bySubscription] of summaries) {
      result.set(
        memberId,
        [...bySubscription.values()].sort((a, b) => {
          if (a.role !== b.role) return a.role === 'policyholder' ? -1 : 1;
          const aKind = a.kind ?? '';
          const bKind = b.kind ?? '';
          if (aKind !== bKind) return aKind < bKind ? -1 : 1;
          return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
        }),
      );
    }
    return result;
  }

  private async contactsForMany(memberIds: string[]): Promise<Map<string, ContactDto[]>> {
    return loadContacts(this.db, memberIds);
  }

  private async ministriesFor(memberId: string, db: ReadDb = this.db): Promise<MinistryDto[]> {
    return (await this.ministriesForMany([memberId], db)).get(memberId) ?? [];
  }

  private async ministriesForMany(
    memberIds: string[],
    db: ReadDb = this.db,
  ): Promise<Map<string, MinistryDto[]>> {
    const rows = await db.query<{
      member_id: string;
      code: string;
      name: string;
      position_code: string | null;
      position_label: string | null;
    }>(
      `select mm.member_id, mi.code, mi.name,
              mp.code as position_code, mp.label as position_label
       from member_ministries mm
       join ministries mi on mi.id = mm.ministry_id
       left join ministry_positions mp on mp.code = mm.position_code
       where mm.member_id = any($1::uuid[])
       order by mi.code`,
      [memberIds],
    );

    const map = new Map<string, MinistryDto[]>();
    for (const row of rows) {
      const list = map.get(row.member_id) ?? [];
      list.push({
        code: row.code,
        name: row.name,
        position:
          row.position_code === null
            ? null
            : { code: row.position_code, label: row.position_label ?? row.position_code },
      });
      map.set(row.member_id, list);
    }
    return map;
  }

  private async subscriptionsFor(memberId: string): Promise<SubscriptionDto[]> {
    return new SubscriptionRepository(this.db).detailSubscriptions(memberId);
  }

  private async relationshipsFor(memberId: string): Promise<RelationshipDto[]> {
    const rows = await this.db.query<{
      id: string;
      type: RelationshipType;
      is_dependent: boolean;
      other_member_no: string;
      first_name: string | null;
      last_name: string | null;
      gender: Gender;
      dob: string | Date | null;
      archived_at: Date | string | null;
    }>(
      `select r.id, r.type, r.is_dependent, other.member_no as other_member_no,
              other.first_name, other.last_name, other.gender, other.dob, other.archived_at
       from member_relationships r
       join members other
         on other.id = case when r.member_id = $1 then r.related_member_id else r.member_id end
       where r.member_id = $1 or r.related_member_id = $1
       order by r.created_at`,
      [memberId],
    );

    return rows.map((row) => ({
      id: row.id,
      type: row.type,
      isDependent: row.is_dependent,
      memberNo: row.other_member_no,
      name: [row.first_name, row.last_name].filter(Boolean).join(' '),
      gender: row.gender,
      age: ageInYears(isoDate(row.dob)),
      archived: row.archived_at !== null,
    }));
  }

  private async attendanceFor(
    row: MemberRow,
    db: ReadDb = this.db,
  ): Promise<AttendanceSeriesDto[]> {
    const joinedOn = isoDate(row.joined_on) ?? isoDate(row.created_at)!;
    const series = await db.query<{
      id: string;
      name: string;
      timezone: string;
    }>(
      // A-4 evaluates every occurrence against the member's register, so an
      // event whose whole life ended before the member joined cannot qualify.
      // That is a pre-filter only - it cannot drop a qualifying event - and the
      // rule itself stays in the predicate.
      `select e.id, e.name, e.timezone
       from events e
       where e.archived_at is null
         and e.status = 'active'
         and exists (
           select 1 from event_recurrence_versions rv where rv.event_id = e.id
         )
         and (
           exists (
             select 1 from event_recurrence_versions rv
              where rv.event_id = e.id
                and (rv.ends_on is null or rv.ends_on >= $1::date)
           )
           or (
             select max(o.date) from event_occurrences o where o.event_id = e.id
           ) >= $1::date
         )
       order by e.name`,
      [joinedOn],
    );

    const audiencesByEvent = await eventAudiencesFor(
      db,
      series.map((item) => item.id),
    );

    // The label a projected ministry code renders as, read once for the page.
    const ministryNames = new Map<string, string>();
    if (series.length > 0) {
      const ministries = await db.query<{ code: string; name: string }>(
        'select code, name from ministries',
      );
      for (const ministry of ministries) {
        ministryNames.set(ministry.code.toLowerCase(), ministry.name);
      }
    }

    const attended = await db.query<{
      id: string;
      series_id: string | null;
      event_id: string;
      event_name: string;
      session_date: string;
      source: 'import' | 'manual';
    }>(
      `select a.id,
              case
                when exists (
                  select 1 from event_recurrence_versions rv where rv.event_id = e.id
                ) then e.id
                else null
              end as series_id,
              e.id as event_id, e.name as event_name,
              o.date as session_date, a.source
         from attendance a
         join event_occurrences o on o.id = a.occurrence_id
         join events e on e.id = o.event_id
        where a.member_id = $1`,
      [row.id],
    );

    const bySeries = new Map<string, AttendanceEntryDto[]>();
    const byEvent = new Map<string, AttendanceEntryDto[]>();
    for (const entry of attended) {
      // Recurring rows group by their series; a standalone row groups by its
      // own event instance, which is the only parent it has.
      const group = entry.series_id === null ? byEvent : bySeries;
      const key = entry.series_id ?? entry.event_id;
      const list = group.get(key) ?? [];
      list.push({
        id: entry.id,
        date: isoDate(entry.session_date)!,
        source: entry.source,
        eventId: entry.event_id,
        eventName: entry.event_name,
      });
      group.set(key, list);
    }

    // Decide each candidate's window first: the register is a single read, as
    // of the latest date any window will be evaluated (A-4 asks the predicate
    // per occurrence, but the member is the same throughout).
    const windows: SeriesAttendanceWindow[] = [];
    for (const item of series) {
      const calendar = await loadCalendar(db, item.id);
      const start = seriesStart(calendar.schedules);
      if (!start) continue;

      const endsOn = calendar.schedules[calendar.schedules.length - 1]?.endsOn ?? null;
      const today = todayIn(item.timezone);
      const windowStart = joinedOn > start ? joinedOn : start;
      const windowEnd = endsOn && endsOn < today ? endsOn : today;
      if (windowStart > windowEnd) continue;

      windows.push({
        id: item.id,
        name: item.name,
        rules: audienceRules(audiencesByEvent.get(item.id) ?? []),
        windowStart,
        windowEnd,
        endsOn,
        today,
      });
    }

    // One register read, many predicates; a member outside the register at the
    // latest window end is outside every window, because the predicate's own
    // join floor drops each earlier date.
    const register =
      windows.length > 0
        ? await audienceMember(
            db,
            row.id,
            windows.reduce(
              (latest, window) => (window.windowEnd > latest ? window.windowEnd : latest),
              windows[0]!.windowEnd,
            ),
          )
        : null;

    const result: AttendanceSeriesDto[] = [];
    for (const window of windows) {
      if (!register) break;

      const occurrences = await resolveSeriesOccurrences(
        db,
        window.id,
        window.windowStart,
        window.windowEnd,
      );
      if (!occurrences.some((date) => memberMatchesEventAudiences(window.rules, register!, date))) {
        continue;
      }

      // The ministry label stays primary-derived for one round (A-2a's stated
      // inaccuracy): it reads the first audience's legacy projection, not the
      // composition, so a multi-audience event still reads as its primary.
      const primaryRule = window.rules[0];
      const projection = primaryRule
        ? legacyProjection(primaryRule)
        : { ministryCode: null, presbyterOnly: false };
      const ministry = projection.ministryCode
        ? (ministryNames.get(projection.ministryCode.toLowerCase()) ?? null)
        : null;
      const entries = (bySeries.get(window.id) ?? []).sort((a, b) => a.date.localeCompare(b.date));
      const counts = summariseAttendance({
        occurrences,
        attendedDates: entries
          .map((entry) => entry.date)
          .filter((date) => date >= window.windowStart && date <= window.windowEnd),
        endsOn: window.endsOn,
        today: window.today,
      });

      result.push({
        seriesId: window.id,
        seriesName: window.name,
        ministry,
        ...counts,
        entries,
      });
    }

    // A standalone event has no series row, so its attendance would otherwise
    // vanish from the detail and the list. One row per event instance, its
    // entries grouped under that `eventId`, is the same shape a series row has
    // with the series half null.
    const standalone = await db.query<{
      event_id: string;
      event_name: string;
      timezone: string;
      start_date: string | Date;
      end_date: string | Date;
    }>(
      `select e.id as event_id, e.name as event_name, e.timezone,
              min(o.date) as start_date, max(o.date) as end_date
         from attendance a
         join event_occurrences o on o.id = a.occurrence_id
         join events e on e.id = o.event_id
        where a.member_id = $1
          and e.status = 'active'
          and not exists (
            select 1 from event_recurrence_versions rv where rv.event_id = e.id
          )
        group by e.id, e.name, e.timezone
        order by lower(e.name), e.id`,
      [row.id],
    );

    const standaloneSessions =
      standalone.length === 0
        ? []
        : await db.query<{ event_id: string; session_date: string | Date }>(
            `select o.event_id, o.date as session_date
               from event_occurrences o
              where o.event_id = any($1::uuid[])
                and o.status <> 'cancelled'
              order by o.event_id, o.date`,
            [standalone.map((event) => event.event_id)],
          );

    const sessionsByEvent = new Map<string, string[]>();
    for (const session of standaloneSessions) {
      const dates = sessionsByEvent.get(session.event_id) ?? [];
      dates.push(isoDate(session.session_date)!);
      sessionsByEvent.set(session.event_id, dates);
    }

    for (const event of standalone) {
      const start = isoDate(event.start_date)!;
      const endsOn = isoDate(event.end_date);
      const today = todayIn(event.timezone);
      const joinedOn = isoDate(row.joined_on) ?? isoDate(row.created_at);
      const windowStart = joinedOn && joinedOn > start ? joinedOn : start;
      const windowEnd = endsOn && endsOn < today ? endsOn : today;
      if (windowStart > windowEnd) continue;

      const entries = (byEvent.get(event.event_id) ?? []).sort((a, b) =>
        a.date.localeCompare(b.date),
      );
      const occurrences = [
        ...new Set(
          (sessionsByEvent.get(event.event_id) ?? []).filter(
            (date) => date >= windowStart && date <= windowEnd,
          ),
        ),
      ].sort();
      const counts = summariseAttendance({
        occurrences,
        attendedDates: entries
          .map((entry) => entry.date)
          .filter((date) => date >= windowStart && date <= windowEnd),
        endsOn,
        today,
      });

      result.push({
        seriesId: null,
        seriesName: null,
        ministry: null,
        ...counts,
        entries,
      });
    }

    return result;
  }

  private async insertContact(
    tx: DbClient,
    memberId: string,
    input: ContactInput,
    fallbackOrder?: number,
    duplicateContact: DuplicateContactCode = 'conflict',
  ): Promise<{ id: string }> {
    const normalized = normalizeContactValue(input.kind, input.value);
    const order =
      input.displayOrder ??
      fallbackOrder ??
      (
        await tx.query<{ next: number }>(
          'select coalesce(max(display_order), 0) + 1 as next from member_contacts where member_id = $1',
          [memberId],
        )
      )[0]!.next;

    try {
      const [row] = await tx.orm
        .insert(memberContacts)
        .values({
          memberId,
          kind: input.kind,
          value: input.value.trim(),
          normalizedValue: normalized,
          displayOrder: order,
        })
        .returning({ id: memberContacts.id });
      return row!;
    } catch (error) {
      if (sqlState(error) !== '23505') throw error;
      const message = `Contact value "${input.value}" already belongs to a member`;
      // MR-53: on the approval path a value another member already owns is
      // `contact_in_use` (the pre-check names the owner; this is the race's
      // generic refusal). Every other caller documents the plain `conflict`.
      if (
        duplicateContact === 'contact_in_use' &&
        sqlConstraint(error) === 'member_contacts_value'
      ) {
        throw new ContactInUseError(message);
      }
      throw new ConflictError(message);
    }
  }

  private async assignMinistryTx(tx: DbClient, memberId: string, code: string): Promise<void> {
    const [ministry] = await tx.query<{ id: string }>(
      'select id from ministries where lower(code) = lower($1) and active',
      [code],
    );
    if (!ministry) throw new NotFoundError(`Ministry ${code} was not found or is inactive`);

    try {
      await tx.query(
        'insert into member_ministries (member_id, ministry_id, assigned_on) values ($1,$2,$3)',
        [memberId, ministry.id, todayIn('UTC')],
      );
    } catch (error) {
      if (sqlState(error) === '23505') {
        throw new ConflictError(`Member already serves in ${code}`);
      }
      throw error;
    }
  }

  /**
   * An assignable title must exist and be active. A retired title keeps
   * rendering on its holder but is never offered for a new assignment (O-6).
   */
  private async requireAssignableTitle(
    code: string,
    client: OrmClient = this.db,
  ): Promise<{
    code: string;
    label: string;
    genderRestriction: string | null;
  }> {
    const [title] = await client.orm
      .select({
        code: presbyterTitles.code,
        label: presbyterTitles.label,
        genderRestriction: presbyterTitles.genderRestriction,
        active: presbyterTitles.active,
      })
      .from(presbyterTitles)
      .where(sql`lower(${presbyterTitles.code}) = lower(${code})`)
      .limit(1);
    if (!title?.active) throw new ValidationError(`Unknown title ${code}`);
    return { code: title.code, label: title.label, genderRestriction: title.genderRestriction };
  }

  private async requireAssignablePosition(code: string): Promise<{ code: string; label: string }> {
    const [position] = await this.db.orm
      .select({
        code: ministryPositions.code,
        label: ministryPositions.label,
        active: ministryPositions.active,
      })
      .from(ministryPositions)
      .where(sql`lower(${ministryPositions.code}) = lower(${code})`)
      .limit(1);
    if (!position?.active) throw new ValidationError(`Unknown position ${code}`);
    return { code: position.code, label: position.label };
  }

  /** Labels for the titles a page of members holds; one query, not one per row. */
  private async titleLabels(codes: string[]): Promise<Map<string, string>> {
    const unique = [...new Set(codes)];
    if (unique.length === 0) return new Map();
    const rows = await this.db.orm
      .select({ code: presbyterTitles.code, label: presbyterTitles.label })
      .from(presbyterTitles)
      .where(inArray(presbyterTitles.code, unique));
    return new Map(rows.map((row) => [row.code, row.label]));
  }

  private titleFor(row: MemberRow, labels: Map<string, string>): PresbyterTitleDto | null {
    if (row.title_code === null) return null;
    return {
      code: row.title_code,
      label: labels.get(row.title_code) ?? row.title_code,
      titledOn: isoDate(row.titled_on),
    };
  }

  private async insertCoverage(
    tx: DbClient,
    subscriptionId: string,
    memberId: string,
    addedOn: string,
  ): Promise<void> {
    await tx.orm.insert(subscriptionCoverage).values({ subscriptionId, memberId, addedOn });
  }
}
