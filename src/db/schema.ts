import { sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import type { VerificationDestination } from '../domain/verification.js';
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

/**
 * `bytea` has no first-class Drizzle column. The photo is the only binary value
 * in the register; both drivers (pg and PGlite) hand back a `Uint8Array`, so the
 * custom type normalises it to a Buffer behind the repository (MR-14).
 */
const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType() {
    return 'bytea';
  },
  fromDriver(value) {
    return Buffer.from(value);
  },
});

/**
 * Drizzle mirror of the Ministries slice of `0001_init`. The embedded SQL
 * migrations remain the source of truth; this schema exists so CRUD
 * repositories can build queries without regenerating DDL.
 */
export const ministries = pgTable(
  'ministries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('ministries_code_ci').on(sql`lower(${table.code})`)],
);

/**
 * The office a presbyter holds. Reference data in `0021_officer_titles`:
 * adding a title is an insert and retiring one is `active = false`, so an
 * existing holder keeps rendering the label it was given.
 */
export const presbyterTitles = pgTable(
  'presbyter_titles',
  {
    code: text('code').primaryKey(),
    label: text('label').notNull(),
    genderRestriction: text('gender_restriction'),
    active: boolean('active').notNull().default(true),
  },
  (table) => [
    check(
      'presbyter_titles_gender_restriction_check',
      sql`${table.genderRestriction} in ('male','female')`,
    ),
  ],
);

/** The duty a member carries inside one ministry; the same data-not-code rules apply. */
export const ministryPositions = pgTable('ministry_positions', {
  code: text('code').primaryKey(),
  label: text('label').notNull(),
  active: boolean('active').notNull().default(true),
});

export const members = pgTable(
  'members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberNo: text('member_no').notNull(),
    firstName: text('first_name'),
    lastName: text('last_name'),
    otherNames: text('other_names'),
    maidenName: text('maiden_name'),
    alias: text('alias'),
    dob: date('dob'),
    gender: text('gender').notNull().default('undisclosed'),
    placeOfResidence: text('place_of_residence'),
    addressLine: text('address_line'),
    joinedOn: date('joined_on'),
    /** UTC date the member joined this assembly; distinct from `joinedOn`. */
    assemblyJoinedOn: date('assembly_joined_on'),
    /** Where the member came from, free text; null when not recorded. */
    cameFrom: text('came_from'),
    /** UTC date the member moved out; null while they are still here. */
    movedOutOn: date('moved_out_on'),
    /** The assembly the member moved to, free text; null when not recorded. */
    movedToAssembly: text('moved_to_assembly'),
    /** The person kind: `visitor` or `active`; archived is `archivedAt` (A-7). */
    membershipStatus: text('membership_status').notNull().default('active'),
    isPresbyter: boolean('is_presbyter').notNull().default(false),
    presbyterRank: integer('presbyter_rank'),
    /** The member's office; nullable and independent of `isPresbyter` (O-4). */
    titleCode: text('title_code').references(() => presbyterTitles.code),
    /** UTC calendar date the office was taken; cleared with the title. */
    titledOn: date('titled_on'),
    membershipCardNo: text('membership_card_no'),
    /** One square photograph per member; null when none is stored (MR-14). */
    photo: bytea('photo'),
    /** The stored media type; null exactly when `photo` is null. */
    photoContentType: text('photo_content_type'),
    /** The instant the current bytes were stored; drives the wire ETag. */
    photoUpdatedAt: timestamp('photo_updated_at', { withTimezone: true }),
    /** Inert history: the officer confirmation audit is the source (MR-52). */
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    purgedAt: timestamp('purged_at', { withTimezone: true }),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdBy: text('created_by').notNull(),
    updatedBy: text('updated_by').notNull(),
  },
  (table) => [
    uniqueIndex('members_member_no_ci').on(sql`lower(${table.memberNo})`),
    uniqueIndex('members_membership_card_no_ci')
      .on(sql`lower(${table.membershipCardNo})`)
      .where(sql`${table.membershipCardNo} is not null`),
    index('members_title')
      .on(table.titleCode)
      .where(sql`${table.titleCode} is not null`),
    check(
      'members_membership_status_check',
      sql`${table.membershipStatus} in ('visitor','active')`,
    ),
    check(
      'members_photo_content_type_check',
      sql`${table.photoContentType} in ('image/webp','image/jpeg','image/png')`,
    ),
  ],
);

/**
 * An audience is reference data: exactly one operator over a flat clause list
 * (A-1). A seeded row is `system = true` and read-only; the combination
 * audiences the migration derives from a legacy ministry + presbyter pair are
 * custom rows so an operator can rename them.
 */
export const audiences = pgTable(
  'audiences',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    system: boolean('system').notNull().default(false),
    systemKey: text('system_key'),
    active: boolean('active').notNull().default(true),
    rule: jsonb('rule').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    createdBy: text('created_by'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: text('updated_by'),
  },
  (table) => [
    uniqueIndex('audiences_system_key')
      .on(table.systemKey)
      .where(sql`${table.systemKey} is not null`),
    uniqueIndex('audiences_name_ci').on(sql`lower(${table.name})`),
  ],
);

/**
 * The event parent. `ministry_id` and `presbyter_only` are the audience
 * round's read-only legacy projections; `event_audiences` (below) is the
 * applicability, and `audience_id` is the write-only revert shim that mirrors
 * its primary row.
 */
export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventNo: text('event_no').notNull(),
    name: text('name').notNull(),
    audienceId: uuid('audience_id')
      .notNull()
      .references(() => audiences.id),
    ministryId: uuid('ministry_id').references(() => ministries.id),
    presbyterOnly: boolean('presbyter_only').notNull().default(false),
    timezone: text('timezone').notNull().default('UTC'),
    description: text('description'),
    venueType: text('venue_type').notNull().default('auditorium'),
    venueName: text('venue_name'),
    startTime: text('start_time'),
    endTime: text('end_time'),
    tracksMembers: boolean('tracks_members').notNull().default(true),
    status: text('status').notNull().default('active'),
    /**
     * The provenance of a period-created event (`0029_event_period`). A one-off
     * period carries `periodCycle`; a monthly rule carries `periodFrequency` and
     * an optional `periodDays` set (`0034_event_period_days`). The checks keep
     * the shapes coherent.
     */
    periodId: text('period_id'),
    periodCycle: text('period_cycle'),
    periodName: text('period_name'),
    /** The catalogue prose as it was written at save (`0033_event_period_definition`). */
    periodDefinition: text('period_definition'),
    periodFrequency: text('period_frequency'),
    periodDays: text('period_days').array(),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('events_event_no').on(table.eventNo),
    index('events_period_id').on(table.periodId),
    check('events_venue_type_check', sql`${table.venueType} in ('auditorium','virtual','hybrid')`),
    check('events_status_check', sql`${table.status} in ('draft','active','archived')`),
    check(
      'events_period_identity_check',
      sql`(${table.periodId} is null) = (${table.periodName} is null)`,
    ),
    check(
      'events_period_days_check',
      sql`${table.periodDays} is null or ${table.periodDays} <@ array['MON','TUE','WED','THU','FRI','SAT','SUN']::text[]`,
    ),
    check(
      'events_period_days_cardinality_check',
      sql`${table.periodDays} is null or cardinality(${table.periodDays}) between 1 and 7`,
    ),
    check(
      'events_period_frequency_check',
      sql`${table.periodFrequency} is null or ${table.periodFrequency} = 'monthly'`,
    ),
    check(
      'events_period_shape_check',
      sql`not (${table.periodCycle} is not null and ${table.periodFrequency} is not null)`,
    ),
    check(
      'events_period_days_frequency_check',
      sql`${table.periodDays} is null or ${table.periodFrequency} is not null`,
    ),
    check(
      'events_period_rule_identity_check',
      sql`(${table.periodCycle} is null or ${table.periodId} is not null) and (${table.periodFrequency} is null or ${table.periodId} is not null)`,
    ),
  ],
);

/**
 * The ordered audience set: the only authority for who an event is for
 * (A-2a). The first row is the primary and mirrors into `events.audience_id`.
 */
export const eventAudiences = pgTable(
  'event_audiences',
  {
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    audienceId: uuid('audience_id')
      .notNull()
      .references(() => audiences.id),
    sortOrder: integer('sort_order').notNull(),
  },
  (table) => [primaryKey({ columns: [table.eventId, table.audienceId] })],
);

export const eventRecurrenceVersions = pgTable(
  'event_recurrence_versions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    effectiveFrom: date('effective_from').notNull(),
    rrule: text('rrule').notNull(),
    endsOn: date('ends_on'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    createdBy: text('created_by').notNull(),
  },
  (table) => [
    uniqueIndex('event_recurrence_versions_event_effective').on(table.eventId, table.effectiveFrom),
    check(
      'event_recurrence_versions_ends_check',
      sql`${table.endsOn} is null or ${table.endsOn} >= ${table.effectiveFrom}`,
    ),
  ],
);

export const eventRecurrenceExceptions = pgTable(
  'event_recurrence_exceptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    kind: text('kind').notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    createdBy: text('created_by').notNull(),
  },
  (table) => [
    index('event_recurrence_exceptions_lookup').on(table.eventId, table.date, table.createdAt),
    check('event_recurrence_exceptions_kind_check', sql`${table.kind} in ('cancelled','extra')`),
  ],
);

export const eventOccurrences = pgTable(
  'event_occurrences',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    startTime: text('start_time'),
    endTime: text('end_time'),
    status: text('status').notNull().default('scheduled'),
    note: text('note'),
    venueType: text('venue_type'),
    legacyEventNo: text('legacy_event_no'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('event_occurrences_event_date').on(table.eventId, table.date),
    index('event_occurrences_event').on(table.eventId),
    check(
      'event_occurrences_status_check',
      sql`${table.status} in ('scheduled','held','cancelled')`,
    ),
    check(
      'event_occurrences_venue_type_check',
      sql`${table.venueType} is null or ${table.venueType} in ('auditorium','virtual','hybrid')`,
    ),
  ],
);

/** Append-only officer promotion of a visitor; the only status action this round. */
export const memberStatusEvents = pgTable(
  'member_status_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    fromStatus: text('from_status').notNull(),
    toStatus: text('to_status').notNull(),
    reason: text('reason'),
    actor: text('actor').notNull(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('member_status_events_member').on(table.memberId, table.at),
    check('member_status_events_kind_check', sql`${table.kind} in ('promoted')`),
  ],
);

/** Append-only link from a first-time visitor gift's phone hash to the member. */
export const firstTimeVisitorIdentities = pgTable('first_time_visitor_identities', {
  phoneHash: text('phone_hash').primaryKey(),
  memberId: uuid('member_id')
    .notNull()
    .references(() => members.id),
  linkedBy: text('linked_by').notNull(),
  linkedAt: timestamp('linked_at', { withTimezone: true }).notNull().defaultNow(),
});

export const memberContacts = pgTable(
  'member_contacts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    value: text('value').notNull(),
    normalizedValue: text('normalized_value').notNull(),
    displayOrder: integer('display_order').notNull(),
    /** Set when a code sent to this one contact was accepted; cleared on a change (MR-26). */
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('member_contacts_value').on(table.normalizedValue),
    uniqueIndex('member_contacts_order').on(table.memberId, table.displayOrder),
    index('member_contacts_member').on(table.memberId),
  ],
);

export const memberContactLinks = pgTable(
  'member_contact_links',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    contactId: uuid('contact_id')
      .notNull()
      .references(() => memberContacts.id, { onDelete: 'cascade' }),
    displayOrder: integer('display_order').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('member_contact_links_pair').on(table.memberId, table.contactId)],
);

export const subscriptionProducts = pgTable(
  'subscription_products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    premiumMinor: bigint('premium_minor', { mode: 'number' }).notNull(),
    currency: text('currency').notNull(),
    active: boolean('active').notNull().default(true),
    paymentMode: text('payment_mode').notNull(),
    periodMonths: integer('period_months').notNull(),
    covers: text('covers').notNull(),
    maxDependents: integer('max_dependents').notNull().default(0),
    allowedRelationships: text('allowed_relationships')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    minMembershipDays: integer('min_membership_days').notNull().default(0),
    requiresCard: boolean('requires_card').notNull().default(false),
    requiresVerified: boolean('requires_verified').notNull().default(false),
    gender: text('gender'),
    minAge: integer('min_age'),
    maxAge: integer('max_age'),
    createdBy: text('created_by').notNull(),
    updatedBy: text('updated_by'),
    updatedAt: timestamp('updated_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('subscription_products_code_ci').on(sql`lower(${table.code})`)],
);

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: text('kind'),
    productId: uuid('product_id').references(() => subscriptionProducts.id),
    policyholderMemberId: uuid('policyholder_member_id')
      .notNull()
      .references(() => members.id),
    scope: text('scope').notNull(),
    status: text('status').notNull().default('active'),
    paidBy: text('paid_by'),
    premiumMinor: bigint('premium_minor', { mode: 'number' }),
    reference: text('reference'),
    startedOn: date('started_on').notNull(),
    endedOn: date('ended_on'),
    periodStart: date('period_start'),
    periodEnd: date('period_end'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    createdBy: text('created_by').notNull(),
    updatedBy: text('updated_by'),
    updatedAt: timestamp('updated_at', { withTimezone: true }),
  },
  (table) => [index('subscriptions_policyholder').on(table.policyholderMemberId)],
);

export const subscriptionPayments = pgTable(
  'subscription_payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    subscriptionId: uuid('subscription_id')
      .notNull()
      .references(() => subscriptions.id, { onDelete: 'cascade' }),
    periodStart: date('period_start').notNull(),
    periodEnd: date('period_end').notNull(),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
    currency: text('currency').notNull(),
    channel: text('channel').notNull(),
    reference: text('reference').notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }).notNull().defaultNow(),
    recordedBy: text('recorded_by').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('subscription_payments_period').on(table.subscriptionId, table.periodStart),
    uniqueIndex('subscription_payments_reference').on(table.reference),
    uniqueIndex('subscription_payments_idempotency').on(table.idempotencyKey),
  ],
);

export const subscriptionClaims = pgTable(
  'subscription_claims',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    subscriptionId: uuid('subscription_id')
      .notNull()
      .references(() => subscriptions.id, { onDelete: 'cascade' }),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
    reason: text('reason').notNull(),
    status: text('status').notNull(),
    recordedBy: text('recorded_by').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
    decidedBy: text('decided_by'),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    decisionNote: text('decision_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('subscription_claims_subscription').on(table.subscriptionId, table.recordedAt, table.id),
  ],
);

export const subscriptionCoverage = pgTable(
  'subscription_coverage',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    subscriptionId: uuid('subscription_id')
      .notNull()
      .references(() => subscriptions.id, { onDelete: 'cascade' }),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    addedOn: date('added_on').notNull(),
    removedOn: date('removed_on'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('subscription_coverage_active')
      .on(table.subscriptionId, table.memberId)
      .where(sql`${table.removedOn} is null`),
    index('subscription_coverage_member').on(table.memberId),
  ],
);

export const shepherdingCalls = pgTable(
  'shepherding_calls',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    assignmentId: uuid('assignment_id').notNull(),
    calledOn: date('called_on').notNull(),
    outcome: text('outcome').notNull(),
    stillInChurch: text('still_in_church').notNull().default('unknown'),
    feedback: text('feedback'),
    issue: text('issue'),
    recordedBy: text('recorded_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('shepherding_calls_assignment').on(table.assignmentId, table.calledOn),
    index('shepherding_calls_called_on').on(table.calledOn),
  ],
);

/**
 * One live verification code per member (MR-25): the HMAC of the six digits, the
 * one masked destination, the contact it binds to and that value's hash (MR-26),
 * the single-use token hash, the expiry and the attempt count. Consumed rows stay
 * for history, and the partial unique index keeps a single live code.
 */
export const memberVerificationCodes = pgTable(
  'member_verification_codes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    codeHash: text('code_hash').notNull(),
    /** `{ channel, masked }`: the wire form, never a delivery address. */
    destination: jsonb('destination').$type<VerificationDestination>().notNull(),
    /** The one contact the code is bound to; a deleted contact leaves it null (MR-26). */
    contactId: uuid('contact_id').references(() => memberContacts.id, {
      onDelete: 'set null',
    }),
    /** The bound value's hash at issue time; `accept` re-checks it (MR-26). */
    destinationValueHash: text('destination_value_hash').notNull(),
    /** SHA-256 of the acceptance-page token; every live code has one (MR-51). */
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('member_verification_codes_live')
      .on(table.memberId)
      .where(sql`${table.consumedAt} is null`),
  ],
);

/**
 * The officer confirmation, append-only (MR-52). A row is active while
 * `withdrawnAt` is null; `confirmedAt` on the member reads the latest active row
 * and never the inert `members.verified_at`.
 */
export const memberConfirmations = pgTable(
  'member_confirmations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    confirmedBy: text('confirmed_by').notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }).notNull().defaultNow(),
    reason: text('reason').notNull(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
    withdrawnBy: text('withdrawn_by'),
  },
  (table) => [index('member_confirmations_member').on(table.memberId, table.confirmedAt)],
);

/**
 * An anonymous USSD registration request. The caller's number is retained
 * encrypted (`phoneEncrypted`, AES-256-GCM under `REGISTRATION_PHONE_KEY`) for
 * approval and erased on the decision; the hash remains for the rate limit
 * (MR-53). No member exists until the request is approved.
 */
export const registrationRequests = pgTable('registration_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  reference: text('reference').notNull().unique(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  phoneHash: text('phone_hash').notNull(),
  phoneEncrypted: text('phone_encrypted'),
  occurrenceId: uuid('occurrence_id')
    .notNull()
    .references(() => eventOccurrences.id, { onDelete: 'cascade' }),
  /** Kept denormalised from the occurrence for the existing wire. */
  sessionDate: date('session_date').notNull(),
  codeId: uuid('code_id').notNull(),
  status: text('status').notNull().default('pending'),
  memberId: uuid('member_id').references(() => members.id),
  reason: text('reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  decidedBy: text('decided_by'),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
});

/**
 * Provider correlation and the append-only headcount observations. The
 * machine still keys sessions by the internal uuid; `externalId` is the
 * gateway's SESSIONID when an adapter supplies one.
 */
export const ussdSessions = pgTable(
  'ussd_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    phoneHash: text('phone_hash').notNull(),
    memberId: uuid('member_id').references(() => members.id),
    anonymous: boolean('anonymous').notNull(),
    state: text('state').notNull(),
    context: jsonb('context')
      .notNull()
      .default(sql`'{}'::jsonb`),
    lastInputSeq: integer('last_input_seq').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    provider: text('provider').notNull().default('hmac'),
    externalId: text('external_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('ussd_sessions_phone_hash').on(table.phoneHash),
    index('ussd_sessions_expires_at').on(table.expiresAt),
    uniqueIndex('ussd_sessions_provider_external_id')
      .on(table.provider, table.externalId)
      .where(sql`${table.externalId} is not null`),
  ],
);

/**
 * Headcount modes are reference data from `0022_headcount_lanes`: adding one is
 * an insert and retiring one is `retired = true`. `mixed` is seeded retired so
 * a legacy observation keeps its label and its lines stay readable.
 */
export const headcountModes = pgTable('headcount_modes', {
  code: text('code').primaryKey(),
  label: text('label').notNull(),
  entryLabel: text('entry_label').notNull(),
  retired: boolean('retired').notNull().default(false),
});

/** A mode arrives with its buckets; the pair is the natural key a line points at. */
export const headcountBuckets = pgTable(
  'headcount_buckets',
  {
    modeCode: text('mode_code')
      .notNull()
      .references(() => headcountModes.code),
    code: text('code').notNull(),
    label: text('label').notNull(),
    sortOrder: integer('sort_order').notNull(),
  },
  (table) => [primaryKey({ columns: [table.modeCode, table.code] })],
);

export const eventSessionHeadcounts = pgTable(
  'event_session_headcounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    occurrenceId: uuid('occurrence_id')
      .notNull()
      .references(() => eventOccurrences.id, { onDelete: 'cascade' }),
    sessionDate: date('session_date').notNull(),
    asOf: timestamp('as_of', { withTimezone: true }).notNull(),
    mode: text('mode')
      .notNull()
      .references(() => headcountModes.code),
    total: integer('total').notNull(),
    ended: boolean('ended').notNull().default(false),
    recordedBy: text('recorded_by').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
    supersedesId: uuid('supersedes_id').references((): AnyPgColumn => eventSessionHeadcounts.id),
  },
  (table) => [
    uniqueIndex('event_session_headcounts_supersedes')
      .on(table.supersedesId)
      .where(sql`${table.supersedesId} is not null`),
    index('event_session_headcounts_occurrence').on(table.occurrenceId),
    // No `where supersedes_id is null` unique index: a superseded root keeps
    // that column null, so such an index would guard roots rather than tips.
    // The write path resolves the tip in its transaction with the lane locked
    // (HC-2), and legacy data may hold several tips until the next write (HC-27).
    check('event_session_headcounts_total_check', sql`${table.total} between 0 and 30000`),
  ],
);

/**
 * One line per non-zero bucket of an observation. The bucket is unique only
 * within its mode, so the line carries `mode_code` and the foreign key is the
 * `(mode_code, code)` pair rather than the bare code.
 */
export const headcountLines = pgTable(
  'headcount_lines',
  {
    headcountId: uuid('headcount_id')
      .notNull()
      .references(() => eventSessionHeadcounts.id, { onDelete: 'cascade' }),
    modeCode: text('mode_code').notNull(),
    bucketCode: text('bucket_code').notNull(),
    count: integer('count').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.headcountId, table.bucketCode] }),
    foreignKey({
      columns: [table.modeCode, table.bucketCode],
      foreignColumns: [headcountBuckets.modeCode, headcountBuckets.code],
    }),
    check('headcount_lines_count_check', sql`${table.count} between 0 and 10000`),
  ],
);

/**
 * The offerings engine owns the full `offerings` row; this partial mirror only
 * types the offering-count foreign key and is not in the drift test's list.
 */
export const offerings = pgTable('offerings', {
  id: uuid('id').primaryKey().defaultRandom(),
});

export const eventSessionOfferingCounts = pgTable(
  'event_session_offering_counts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    occurrenceId: uuid('occurrence_id')
      .notNull()
      .references(() => eventOccurrences.id, { onDelete: 'cascade' }),
    offeringId: uuid('offering_id')
      .notNull()
      .references(() => offerings.id),
    sessionDate: date('session_date').notNull(),
    currency: text('currency').notNull(),
    termsVersion: integer('terms_version').notNull(),
    asOf: timestamp('as_of', { withTimezone: true }).notNull(),
    recordedBy: text('recorded_by').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
    supersedesId: uuid('supersedes_id').references(
      (): AnyPgColumn => eventSessionOfferingCounts.id,
    ),
  },
  (table) => [
    uniqueIndex('event_session_offering_counts_supersedes')
      .on(table.supersedesId)
      .where(sql`${table.supersedesId} is not null`),
    index('event_session_offering_counts_occurrence').on(table.occurrenceId, table.offeringId),
  ],
);

export const eventSessionOfferingCountLines = pgTable(
  'event_session_offering_count_lines',
  {
    countId: uuid('count_id')
      .notNull()
      .references(() => eventSessionOfferingCounts.id, { onDelete: 'cascade' }),
    denominationMinor: bigint('denomination_minor', { mode: 'number' }).notNull(),
    pieces: integer('pieces').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.countId, table.denominationMinor] }),
    check(
      'event_session_offering_count_lines_denomination_positive',
      sql`${table.denominationMinor} > 0`,
    ),
    check('event_session_offering_count_lines_pieces_positive', sql`${table.pieces} > 0`),
  ],
);

/**
 * The legacy offering attachment, rekeyed to the event parent during the
 * transition. The session-offerings round replaces it with a per-occurrence
 * `session_offerings` row; until then it stays readable and writable.
 */
export const eventOfferings = pgTable(
  'event_offerings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id),
    /** Null for a series-level or standalone attachment; set for a series-backed instance. */
    occurrenceId: uuid('occurrence_id').references(() => eventOccurrences.id),
    offeringId: uuid('offering_id')
      .notNull()
      .references(() => offerings.id),
    availableUntil: date('available_until'),
    attachedOn: timestamp('attached_on', { withTimezone: true }).notNull().defaultNow(),
    attachedBy: text('attached_by').notNull(),
    detachedOn: timestamp('detached_on', { withTimezone: true }),
    detachedBy: text('detached_by'),
  },
  (table) => [
    index('event_offerings_event').on(table.eventId, table.offeringId),
    uniqueIndex('event_offerings_active_occurrence')
      .on(table.offeringId, table.occurrenceId)
      .where(sql`${table.occurrenceId} is not null and ${table.detachedOn} is null`),
    uniqueIndex('event_offerings_active_event')
      .on(table.offeringId, table.eventId)
      .where(sql`${table.occurrenceId} is null and ${table.detachedOn} is null`),
  ],
);

/**
 * The notification plan (member-registrations-event-notifications.md N-14, the
 * `0030_event_notifications` slice). An event has at most one plan; the plan owns
 * its revisions and every revision carries its own slots and templates, so an
 * edit after publishing writes revision + 1 instead of rewriting a sent message.
 *
 * The constraint names are spelled out on both sides: the SQL migration is the
 * owner and `tests/db/event-notifications-migration.test.ts` compares them.
 */
export const notificationPlans = pgTable(
  'notification_plans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id').notNull(),
    nextRevision: integer('next_revision').notNull().default(1),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: 'notification_plans_event_id_fkey',
      columns: [table.eventId],
      foreignColumns: [events.id],
    }),
    unique('notification_plans_event_id_key').on(table.eventId),
    check('notification_plans_next_revision_check', sql`${table.nextRevision} > 0`),
  ],
);

/** One row per revision: what "published" means, and what an instance pins. */
export const notificationPlanRevisions = pgTable(
  'notification_plan_revisions',
  {
    planId: uuid('plan_id').notNull(),
    revision: integer('revision').notNull(),
    status: text('status').notNull().default('draft'),
    publishedBy: text('published_by'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    cancelledBy: text('cancelled_by'),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    /** The typed publish acknowledgement, when one was required. */
    acknowledgement: jsonb('acknowledgement'),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    /** When this revision became the one in force (0035, appended by the ALTER). */
    madeInForceAt: timestamp('made_in_force_at', { withTimezone: true }),
    /** The required reason recorded on the cancel stamp (0035, FR-18). Never sent to members. */
    cancelReason: text('cancel_reason'),
  },
  (table) => [
    primaryKey({ columns: [table.planId, table.revision] }),
    foreignKey({
      name: 'notification_plan_revisions_plan_id_fkey',
      columns: [table.planId],
      foreignColumns: [notificationPlans.id],
    }),
    check(
      'notification_plan_revisions_status_check',
      sql`${table.status} in ('draft', 'published', 'superseded', 'cancelled')`,
    ),
    check(
      'notification_plan_revisions_published_check',
      sql`${table.status} <> 'published' or ${table.publishedAt} is not null`,
    ),
    uniqueIndex('notification_plan_one_published')
      .on(table.planId)
      .where(sql`${table.status} = 'published'`),
  ],
);

/** Slots are revision-keyed, so a new revision carries a complete set of its own. */
export const notificationPlanSlots = pgTable(
  'notification_plan_slots',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    planId: uuid('plan_id').notNull(),
    revision: integer('revision').notNull(),
    kind: text('kind').notNull(),
    anchor: text('anchor').notNull(),
    offsetMinutes: integer('offset_minutes').notNull(),
    sortOrder: integer('sort_order').notNull(),
  },
  (table) => [
    foreignKey({
      name: 'notification_plan_slots_revision_fkey',
      columns: [table.planId, table.revision],
      foreignColumns: [notificationPlanRevisions.planId, notificationPlanRevisions.revision],
    }),
    unique('notification_plan_slots_order_key').on(table.planId, table.revision, table.sortOrder),
    check(
      'notification_plan_slots_kind_check',
      sql`${table.kind} in ('announce', 'reminder', 'starts', 'last')`,
    ),
    check(
      'notification_plan_slots_anchor_check',
      sql`${table.anchor} in ('publish', 'event_start', 'event_end', 'occurrence_start', 'occurrence_end')`,
    ),
    check(
      'notification_plan_slots_offset_check',
      sql`${table.offsetMinutes} between -10080 and 10080`,
    ),
  ],
);

/**
 * The plan-scoped per-channel template, renamed aside by `0040`. It is the
 * landed table, kept readable until `0041` deletes its rows and the table; the
 * library of `notification_templates` below replaces it in R2.
 */
export const notificationTemplatesPlanScoped = pgTable(
  'notification_templates_plan_scoped',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    planId: uuid('plan_id').notNull(),
    revision: integer('revision').notNull(),
    channel: text('channel').notNull(),
    subject: text('subject'),
    /** TipTap document, email only. */
    bodyJson: jsonb('body_json'),
    /** The sms/ussd body, and email's stored plain-text alternative. */
    bodyText: text('body_text'),
    templateName: text('template_name'),
    parameterMap: jsonb('parameter_map'),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: 'notification_templates_plan_scoped_revision_fkey',
      columns: [table.planId, table.revision],
      foreignColumns: [notificationPlanRevisions.planId, notificationPlanRevisions.revision],
    }),
    unique('notification_templates_plan_scoped_channel_key').on(
      table.planId,
      table.revision,
      table.channel,
    ),
    check(
      'notification_templates_plan_scoped_channel_check',
      sql`${table.channel} in ('email', 'whatsapp', 'sms', 'ussd')`,
    ),
    check(
      'notification_templates_plan_scoped_no_client_html_check',
      sql`${table.channel} = 'email' or ${table.bodyJson} is null`,
    ),
    check(
      'notification_templates_plan_scoped_email_body_check',
      sql`${table.channel} <> 'email' or (${table.subject} is not null and ${table.bodyJson} is not null and ${table.bodyText} is not null)`,
    ),
    check(
      'notification_templates_plan_scoped_whatsapp_text_check',
      sql`${table.channel} <> 'whatsapp' or ${table.bodyText} is null`,
    ),
    check(
      'notification_templates_plan_scoped_template_name_check',
      sql`(${table.channel} = 'whatsapp') = (${table.templateName} is not null)`,
    ),
  ],
);

/** The library record: name, description and its archived state (N-15, FR-64). */
export const notificationTemplates = pgTable(
  'notification_templates',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    archivedBy: text('archived_by'),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('notification_templates_name_key').on(table.name),
    check(
      'notification_templates_name_check',
      sql`char_length(btrim(${table.name})) between 1 and 120`,
    ),
    check(
      'notification_templates_description_check',
      sql`char_length(btrim(${table.description})) between 1 and 60`,
    ),
    check(
      'notification_templates_archive_pair_check',
      sql`(${table.archivedAt} is null) = (${table.archivedBy} is null)`,
    ),
  ],
);

/**
 * One authored revision: scope, schedule and kind -> channel -> payload. It is
 * immutable in content; only the state transition moves (FR-72, FR-87). A
 * template holds at most one draft and one ready revision.
 */
export const notificationTemplateRevisions = pgTable(
  'notification_template_revisions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    templateId: uuid('template_id').notNull(),
    revision: integer('revision').notNull(),
    state: text('state').notNull().default('draft'),
    scope: jsonb('scope')
      .notNull()
      .default(sql`'{"include": [], "exclude": []}'::jsonb`),
    schedule: jsonb('schedule')
      .notNull()
      .default(sql`'[]'::jsonb`),
    content: jsonb('content')
      .notNull()
      .default(sql`'{"kinds": {}}'::jsonb`),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    publishedBy: text('published_by'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    frozenAt: timestamp('frozen_at', { withTimezone: true }),
  },
  (table) => [
    foreignKey({
      name: 'notification_template_revisions_template_fkey',
      columns: [table.templateId],
      foreignColumns: [notificationTemplates.id],
    }),
    unique('notification_template_revisions_revision_key').on(table.templateId, table.revision),
    check(
      'notification_template_revisions_state_check',
      sql`${table.state} in ('draft', 'ready', 'superseded')`,
    ),
    check('notification_template_revisions_revision_check', sql`${table.revision} > 0`),
    check(
      'notification_template_revisions_publish_pair_check',
      sql`(${table.publishedAt} is null) = (${table.publishedBy} is null)`,
    ),
    check(
      'notification_template_revisions_published_check',
      sql`${table.state} = 'draft' or ${table.publishedAt} is not null`,
    ),
    uniqueIndex('notification_template_revisions_one_draft')
      .on(table.templateId)
      .where(sql`${table.state} = 'draft'`),
    uniqueIndex('notification_template_revisions_one_ready')
      .on(table.templateId)
      .where(sql`${table.state} = 'ready'`),
  ],
);

/** One flier per revision; the bytes live in the store the row names (N-9). */
export const eventFliers = pgTable(
  'event_fliers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    planId: uuid('plan_id'),
    revision: integer('revision'),
    token: text('token').notNull(),
    storage: text('storage').notNull(),
    storageKey: text('storage_key'),
    bytes: bytea('bytes'),
    contentType: text('content_type').notNull(),
    byteSize: integer('byte_size').notNull(),
    sha256: text('sha256').notNull(),
    uploadedBy: text('uploaded_by').notNull(),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).notNull().defaultNow(),
    /** The template revision shape, added by `0040`; exactly one shape per row. */
    templateId: uuid('template_id'),
    templateRevision: integer('template_revision'),
  },
  (table) => [
    foreignKey({
      name: 'event_fliers_revision_fkey',
      columns: [table.planId, table.revision],
      foreignColumns: [notificationPlanRevisions.planId, notificationPlanRevisions.revision],
    }),
    foreignKey({
      name: 'event_fliers_template_revision_fkey',
      columns: [table.templateId, table.templateRevision],
      foreignColumns: [
        notificationTemplateRevisions.templateId,
        notificationTemplateRevisions.revision,
      ],
    }),
    unique('event_fliers_token_key').on(table.token),
    unique('event_fliers_revision_key').on(table.planId, table.revision),
    uniqueIndex('event_fliers_template_key')
      .on(table.templateId, table.templateRevision)
      .where(sql`${table.templateId} is not null`),
    check('event_fliers_storage_check', sql`${table.storage} in ('s3', 'db')`),
    check(
      'event_fliers_content_type_check',
      sql`${table.contentType} in ('image/webp', 'image/jpeg', 'image/png')`,
    ),
    check(
      'event_fliers_byte_size_check',
      sql`${table.byteSize} > 0 and ${table.byteSize} <= 2097152`,
    ),
    check(
      'event_fliers_storage_shape_check',
      sql`(${table.storage} = 'db') = (${table.bytes} is not null) and (${table.storage} = 's3') = (${table.storageKey} is not null)`,
    ),
    check(
      'event_fliers_shape_check',
      sql`((${table.planId} is not null and ${table.revision} is not null and ${table.templateId} is null and ${table.templateRevision} is null) or (${table.planId} is null and ${table.revision} is null and ${table.templateId} is not null and ${table.templateRevision} is not null))`,
    ),
  ],
);

/** The one `church` row: the standard slot template and the officer-facing defaults. */
export const notificationDefaults = pgTable(
  'notification_defaults',
  {
    id: text('id').primaryKey().default('church'),
    slots: jsonb('slots').notNull(),
    churchName: text('church_name').notNull(),
    emailSignature: text('email_signature').notNull().default(''),
    emailReplyTo: text('email_reply_to'),
    smsConfirmThreshold: integer('sms_confirm_threshold').notNull().default(250),
    whatsappTemplates: jsonb('whatsapp_templates').notNull().default({}),
    sendMode: text('send_mode').notNull().default('window'),
    sendFrom: time('send_from').notNull().default('08:00'),
    sendTo: time('send_to').notNull().default('20:00'),
    sendHour: time('send_hour').notNull().default('14:00'),
    churchTimezone: text('church_timezone').notNull().default('Africa/Lagos'),
    digestHour: time('digest_hour').notNull().default('09:00'),
    failureDigestTo: text('failure_digest_to'),
    failureDigestEnabled: boolean('failure_digest_enabled').notNull().default(true),
    lastDigestAt: timestamp('last_digest_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: text('updated_by').notNull(),
    /** Scratch change notices still bind an approved WhatsApp template (0035, N-7). */
    changeWhatsapp: jsonb('change_whatsapp'),
  },
  (table) => [
    check('notification_defaults_id_check', sql`${table.id} = 'church'`),
    check(
      'notification_defaults_sms_confirm_threshold_check',
      sql`${table.smsConfirmThreshold} >= 0`,
    ),
    check(
      'notification_defaults_send_mode_check',
      sql`${table.sendMode} in ('always', 'window', 'daily')`,
    ),
  ],
);

/**
 * Officer-defined change-notice reasons (0035, FR-85). Retiring sets `retiredAt`; a
 * reason is never deleted, because a notice that used one keeps pointing at it.
 */
export const notificationChangeReasons = pgTable(
  'notification_change_reasons',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    label: text('label').notNull(),
    content: jsonb('content').notNull().default({}),
    retiredAt: timestamp('retired_at', { withTimezone: true }),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    /** What the sentence is about (0039, FR-83); the officer asserts it. */
    about: text('about').notNull().default('date'),
  },
  (table) => [
    check(
      'notification_change_reasons_about_check',
      sql`${table.about} in ('date', 'announce', 'reminder', 'starts', 'last', 'plan')`,
    ),
  ],
);

/**
 * The send side of N-14 (`0032_notification_send`, R3). One instance per slot
 * and occurrence, one inbox message per eligible recipient, one delivery per
 * channel, and the member's settings, blocks, mutes and audit. The SQL
 * migration is the owner; `tests/db/notification-send-migration.test.ts`
 * compares every column, check and index by name.
 */
export const notificationChangeNotices = pgTable(
  'notification_change_notices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    planId: uuid('plan_id').notNull(),
    title: text('title').notNull(),
    bodyText: text('body_text').notNull(),
    /** The approved WhatsApp template and its ordered parameters (N-7). */
    whatsappTemplate: text('whatsapp_template'),
    whatsappParameters: jsonb('whatsapp_parameters').notNull().default([]),
    emailSubject: text('email_subject'),
    emailBodyText: text('email_body_text'),
    publishedBy: text('published_by').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
    /** The occurrence the notice is about, and its date snapshot (0035, FR-83). */
    occurrenceDate: date('occurrence_date'),
    occurrenceId: uuid('occurrence_id'),
    /** The composer draft; the plan cannot send one draft twice. */
    draftId: uuid('draft_id'),
    reasonId: uuid('reason_id'),
    /** The reason sentence as sent, so a later edit cannot rewrite history. */
    reasonSent: text('reason_sent'),
    /** The per-channel bodies the notice sent (FR-83). */
    content: jsonb('content').notNull().default({}),
  },
  (table) => [
    foreignKey({
      name: 'notification_change_notices_plan_id_fkey',
      columns: [table.planId],
      foreignColumns: [notificationPlans.id],
    }),
    foreignKey({
      name: 'notification_change_notices_occurrence_id_fkey',
      columns: [table.occurrenceId],
      foreignColumns: [eventOccurrences.id],
    }),
    foreignKey({
      name: 'notification_change_notices_reason_id_fkey',
      columns: [table.reasonId],
      foreignColumns: [notificationChangeReasons.id],
    }),
    uniqueIndex('notification_change_notices_draft_key')
      .on(table.planId, table.draftId)
      .where(sql`${table.draftId} is not null`),
  ],
);

export const notificationSlotInstances = pgTable(
  'notification_slot_instances',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    planId: uuid('plan_id').notNull(),
    slotId: uuid('slot_id'),
    changeNoticeId: uuid('change_notice_id'),
    kind: text('kind').notNull(),
    revision: integer('revision').notNull(),
    occurrenceId: uuid('occurrence_id'),
    occurrenceDate: date('occurrence_date'),
    /** The resolved instant, before the send policy. */
    sendAt: timestamp('send_at', { withTimezone: true }).notNull(),
    /** What the enqueued job holds; null until enqueued (N-8). */
    deliveryAt: timestamp('delivery_at', { withTimezone: true }),
    status: text('status').notNull().default('scheduled'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    recipientCount: integer('recipient_count').notNull().default(0),
    sentCount: integer('sent_count').notNull().default(0),
    skippedCount: integer('skipped_count').notNull().default(0),
    failedCount: integer('failed_count').notNull().default(0),
    /** The closed cancellation code and the free-text note (0035, FR-9/FR-96). */
    cancellationCode: text('cancellation_code'),
    cancellationReason: text('cancellation_reason'),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    cancelledBy: text('cancelled_by'),
  },
  (table) => [
    foreignKey({
      name: 'notification_slot_instances_plan_id_fkey',
      columns: [table.planId],
      foreignColumns: [notificationPlans.id],
    }),
    foreignKey({
      name: 'notification_slot_instances_slot_id_fkey',
      columns: [table.slotId],
      foreignColumns: [notificationPlanSlots.id],
    }),
    foreignKey({
      name: 'notification_slot_instances_change_notice_id_fkey',
      columns: [table.changeNoticeId],
      foreignColumns: [notificationChangeNotices.id],
    }),
    foreignKey({
      name: 'notification_slot_instances_occurrence_id_fkey',
      columns: [table.occurrenceId],
      foreignColumns: [eventOccurrences.id],
    }),
    check(
      'notification_slot_instances_kind_check',
      sql`${table.kind} in ('announce', 'reminder', 'starts', 'last', 'change')`,
    ),
    check(
      'notification_slot_instances_status_check',
      sql`${table.status} in ('scheduled', 'fanning_out', 'sent', 'cancelled', 'failed')`,
    ),
    check(
      'notification_slot_instances_slot_or_notice_check',
      sql`(${table.slotId} is not null) <> (${table.changeNoticeId} is not null)`,
    ),
    check(
      'notification_slot_instances_change_kind_check',
      sql`(${table.kind} = 'change') = (${table.changeNoticeId} is not null)`,
    ),
    check(
      'notification_slot_instances_cancellation_code_check',
      sql`${table.cancellationCode} is null or ${table.cancellationCode} in ('occurrence_cancelled', 'kind_suppressed', 'slot_suppressed', 'plan_cancelled')`,
    ),
    uniqueIndex('notification_slot_instances_key')
      .on(table.planId, sql`coalesce(${table.occurrenceDate}, '0001-01-01'::date)`, table.sendAt)
      .where(sql`${table.status} <> 'cancelled'`),
    index('notification_slot_instances_due')
      .on(table.status, table.sendAt)
      .where(sql`${table.status} = 'scheduled'`),
  ],
);

export const notificationMessages = pgTable(
  'notification_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: text('kind').notNull(),
    instanceId: uuid('instance_id'),
    eventId: uuid('event_id'),
    memberId: uuid('member_id').notNull(),
    title: text('title').notNull(),
    bodyText: text('body_text').notNull(),
    flierId: uuid('flier_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    readAt: timestamp('read_at', { withTimezone: true }),
  },
  (table) => [
    foreignKey({
      name: 'notification_messages_instance_fkey',
      columns: [table.instanceId],
      foreignColumns: [notificationSlotInstances.id],
    }),
    foreignKey({
      name: 'notification_messages_event_fkey',
      columns: [table.eventId],
      foreignColumns: [events.id],
    }),
    foreignKey({
      name: 'notification_messages_member_fkey',
      columns: [table.memberId],
      foreignColumns: [members.id],
    }),
    foreignKey({
      name: 'notification_messages_flier_fkey',
      columns: [table.flierId],
      foreignColumns: [eventFliers.id],
    }),
    check('notification_messages_kind_check', sql`${table.kind} in ('event', 'system')`),
    check(
      'notification_messages_event_shape_check',
      sql`${table.kind} <> 'event' or (${table.instanceId} is not null and ${table.eventId} is not null)`,
    ),
    check(
      'notification_messages_system_shape_check',
      sql`${table.kind} <> 'system' or (${table.instanceId} is null and ${table.eventId} is null)`,
    ),
    uniqueIndex('notification_messages_instance_member')
      .on(table.instanceId, table.memberId)
      .where(sql`${table.instanceId} is not null`),
    index('notification_messages_inbox').on(
      table.memberId,
      sql`(${table.readAt} is not null)`,
      table.createdAt.desc(),
      table.id.desc(),
    ),
  ],
);

export const notificationDeliveries = pgTable(
  'notification_deliveries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    instanceId: uuid('instance_id').notNull(),
    memberId: uuid('member_id').notNull(),
    messageId: uuid('message_id'),
    channel: text('channel').notNull(),
    routedVia: text('routed_via').notNull().default('own'),
    contactId: uuid('contact_id'),
    destinationMasked: text('destination_masked'),
    anonymisedAt: timestamp('anonymised_at', { withTimezone: true }),
    status: text('status').notNull().default('pending'),
    skipReason: text('skip_reason'),
    attempts: integer('attempts').notNull().default(0),
    lastErrorCode: text('last_error_code'),
    providerRef: text('provider_ref'),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    // 0037 appended the replay pointer; ALTER TABLE adds it after created_at,
    // so the mirror keeps the migration's column order.
    replayOf: uuid('replay_of'),
  },
  (table) => [
    foreignKey({
      name: 'notification_deliveries_instance_fkey',
      columns: [table.instanceId],
      foreignColumns: [notificationSlotInstances.id],
    }),
    foreignKey({
      name: 'notification_deliveries_replay_fkey',
      columns: [table.replayOf],
      foreignColumns: [table.id],
    }),
    foreignKey({
      name: 'notification_deliveries_member_fkey',
      columns: [table.memberId],
      foreignColumns: [members.id],
    }),
    foreignKey({
      name: 'notification_deliveries_message_fkey',
      columns: [table.messageId],
      foreignColumns: [notificationMessages.id],
    }),
    foreignKey({
      name: 'notification_deliveries_contact_fkey',
      columns: [table.contactId],
      foreignColumns: [memberContacts.id],
    }),
    check(
      'notification_deliveries_channel_check',
      sql`${table.channel} in ('email', 'sms', 'whatsapp')`,
    ),
    check(
      'notification_deliveries_routed_via_check',
      sql`${table.routedVia} in ('own', 'guardian')`,
    ),
    check(
      'notification_deliveries_status_check',
      sql`${table.status} in ('pending', 'sending', 'sent', 'failed', 'skipped')`,
    ),
    check(
      'notification_deliveries_skip_reason_check',
      sql`${table.skipReason} in ('channel_blocked', 'event_muted', 'period_muted', 'cadence_filtered', 'no_contact', 'event_suppressed', 'occurrence_cancelled')`,
    ),
    check(
      'notification_deliveries_last_error_code_check',
      sql`${table.lastErrorCode} in ('channel_unconfigured', 'transport_unavailable', 'provider_rejected')`,
    ),
    uniqueIndex('notification_deliveries_unit_key')
      .on(table.instanceId, table.memberId, table.channel)
      .where(sql`${table.replayOf} is null`),
    uniqueIndex('notification_deliveries_replay_of')
      .on(table.replayOf)
      .where(sql`${table.replayOf} is not null`),
    check(
      'notification_deliveries_own_message_check',
      sql`${table.routedVia} <> 'own' or ${table.messageId} is not null or ${table.anonymisedAt} is not null`,
    ),
    index('notification_deliveries_failed')
      .on(table.createdAt.desc())
      .where(sql`${table.status} = 'failed'`),
  ],
);

/**
 * The retry/replay audit (`0037_notification_replay`; FR-37, FR-45, FR-52,
 * FR-53). `deliveryId` is the row the event is about - the new replay row, or
 * the retried delivery - and `replayOf` is the original's id, set only for a
 * replay.
 */
export const notificationDeliveryEvents = pgTable(
  'notification_delivery_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    deliveryId: uuid('delivery_id').notNull(),
    actor: text('actor').notNull(),
    event: text('event').notNull(),
    replayOf: uuid('replay_of'),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: 'notification_delivery_events_delivery_fkey',
      columns: [table.deliveryId],
      foreignColumns: [notificationDeliveries.id],
    }).onDelete('cascade'),
    check(
      'notification_delivery_events_event_check',
      sql`${table.event} in ('replay', 'retry', 'retry_bulk')`,
    ),
    index('notification_delivery_events_delivery').on(table.deliveryId, table.at),
  ],
);

/**
 * Send suppressions (FR-90..FR-94, `0036_event_notification_suppressions`). A
 * suppression is live, never copied into a revision, and revoked rather than
 * deleted. A slot is named by its kind and 1-based position, so the row means
 * the same slot after a revision or re-freeze.
 */
export const eventNotificationSuppressions = pgTable(
  'event_notification_suppressions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id').notNull(),
    axis: text('axis').notNull(),
    kind: text('kind'),
    positionInKind: integer('position_in_kind'),
    channel: text('channel'),
    note: text('note'),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    revokedBy: text('revoked_by'),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (table) => [
    foreignKey({
      name: 'event_notification_suppressions_event_fkey',
      columns: [table.eventId],
      foreignColumns: [events.id],
    }),
    check(
      'event_notification_suppressions_axis_check',
      sql`${table.axis} in ('kind', 'slot', 'channel')`,
    ),
    check(
      'event_notification_suppressions_shape_check',
      sql`(${table.axis} = 'kind' and ${table.kind} is not null and ${table.positionInKind} is null and ${table.channel} is null)
        or (${table.axis} = 'slot' and ${table.kind} is not null and ${table.positionInKind} is not null and ${table.channel} is null)
        or (${table.axis} = 'channel' and ${table.channel} is not null and ${table.kind} is null and ${table.positionInKind} is null)`,
    ),
    check(
      'event_notification_suppressions_kind_check',
      sql`${table.kind} is null or ${table.kind} in ('announce', 'reminder', 'starts', 'last')`,
    ),
    check(
      'event_notification_suppressions_channel_check',
      sql`${table.channel} is null or ${table.channel} in ('email', 'sms', 'whatsapp')`,
    ),
    check(
      'event_notification_suppressions_position_check',
      sql`${table.positionInKind} is null or ${table.positionInKind} between 1 and 20`,
    ),
    uniqueIndex('event_notification_suppressions_live_key')
      .on(
        table.eventId,
        table.axis,
        sql`coalesce(${table.kind}, '')`,
        sql`coalesce(${table.positionInKind}, 0)`,
        sql`coalesce(${table.channel}, '')`,
      )
      .where(sql`${table.revokedAt} is null`),
  ],
);

export const memberNotificationSettings = pgTable(
  'member_notification_settings',
  {
    memberId: uuid('member_id').primaryKey(),
    cadence: text('cadence').notNull().default('all'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: text('updated_by').notNull(),
    updatedSource: text('updated_source').notNull(),
  },
  (table) => [
    foreignKey({
      name: 'member_notification_settings_member_fkey',
      columns: [table.memberId],
      foreignColumns: [members.id],
    }),
    check(
      'member_notification_settings_cadence_check',
      sql`${table.cadence} in ('all', 'essential', 'minimal')`,
    ),
    check(
      'member_notification_settings_source_check',
      sql`${table.updatedSource} in ('ussd', 'admin')`,
    ),
  ],
);

export const memberChannelBlocks = pgTable(
  'member_channel_blocks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id').notNull(),
    channel: text('channel').notNull(),
    reason: text('reason'),
    durationDays: integer('duration_days').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    createdBy: text('created_by').notNull(),
    source: text('source').notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokedBy: text('revoked_by'),
  },
  (table) => [
    foreignKey({
      name: 'member_channel_blocks_member_fkey',
      columns: [table.memberId],
      foreignColumns: [members.id],
    }),
    check(
      'member_channel_blocks_channel_check',
      sql`${table.channel} in ('email', 'sms', 'whatsapp')`,
    ),
    check('member_channel_blocks_duration_check', sql`${table.durationDays} in (30, 90, 365)`),
    check('member_channel_blocks_source_check', sql`${table.source} in ('ussd', 'admin')`),
    uniqueIndex('member_channel_blocks_live')
      .on(table.memberId, table.channel)
      .where(sql`${table.revokedAt} is null`),
  ],
);

export const notificationMutes = pgTable(
  'notification_mutes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id').notNull(),
    scopeType: text('scope_type').notNull(),
    scopeId: text('scope_id').notNull(),
    scopeName: text('scope_name').notNull(),
    durationDays: integer('duration_days').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    createdBy: text('created_by').notNull(),
    source: text('source').notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokedBy: text('revoked_by'),
  },
  (table) => [
    foreignKey({
      name: 'notification_mutes_member_fkey',
      columns: [table.memberId],
      foreignColumns: [members.id],
    }),
    check('notification_mutes_scope_type_check', sql`${table.scopeType} in ('event', 'period')`),
    check('notification_mutes_duration_check', sql`${table.durationDays} in (30, 90, 365)`),
    check('notification_mutes_source_check', sql`${table.source} in ('ussd', 'admin')`),
    uniqueIndex('notification_mutes_live')
      .on(table.memberId, table.scopeType, table.scopeId)
      .where(sql`${table.revokedAt} is null`),
  ],
);

export const notificationPreferenceEvents = pgTable(
  'notification_preference_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id'),
    field: text('field').notNull(),
    fromValue: text('from_value'),
    toValue: text('to_value'),
    source: text('source').notNull(),
    actor: text('actor').notNull(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
    // 0038 appended the lift's authorisation pair after `at`.
    authorisedVia: text('authorised_via'),
    reference: text('reference'),
  },
  (table) => [
    foreignKey({
      name: 'notification_preference_events_member_fkey',
      columns: [table.memberId],
      foreignColumns: [members.id],
    }),
    check('notification_preference_events_source_check', sql`${table.source} in ('ussd', 'admin')`),
    check(
      'notification_preference_events_authorised_via_check',
      sql`${table.authorisedVia} is null or ${table.authorisedVia} in ('in_person', 'phone', 'ussd_code')`,
    ),
    check(
      'notification_preference_events_authorisation_pair_check',
      sql`(${table.authorisedVia} is null) = (${table.reference} is null)`,
    ),
  ],
);
