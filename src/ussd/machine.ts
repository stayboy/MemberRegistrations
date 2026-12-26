import { randomBytes } from 'node:crypto';
import { SEPARATOR, toGsm7 } from '../domain/gsm7.js';
import { normalizeAccessCode } from '../domain/occurrence-access.js';
import {
  ConflictError,
  DeliveryUnavailableError,
  NotFoundError,
  RateLimitedError,
  ValidationError,
} from '../errors/domain-errors.js';
import type {
  MemberNotificationSettings,
  NotificationInboxList,
  NotificationInboxMessage,
  NotificationPreferenceRow,
} from '../schemas/notifications.js';
import { full, t, type GlossaryKey } from './glossary.js';
import { compactDate, money, parseAmount, parseUssdDate, shortDate, truncate } from './format.js';
import { domainState, isStateBlocked, type UssdDomainKey, type UssdScreenKey } from './screens.js';

/** Every state the shipped menu tree can occupy, in registry order. */
export const STATES = [
  'main',
  'offerings',
  'offerings.name',
  'offerings.amount',
  'offerings.select',
  'offerings.split',
  'offerings.confirm',
  'offerings.done',
  'offerings.pledge_date',
  'offerings.pledge_confirm',
  'pledges.list',
  'pledges.detail',
  'pledges.confirm',
  'pledges.done',
  'payments.summary',
  'welfare.list',
  'welfare.product',
  'welfare.dependents',
  'welfare.confirm',
  'welfare.done',
  'welfare.services',
  'activities',
  'activities.week',
  'activities.date',
  'activities.event',
  'activities.media',
  'attendance',
  'attendance.day',
  'attendance.period',
  'attendance.status',
  'attendance.event',
  'attendance.code',
  'attendance.clocking',
  'attendance.clock',
  'attendance.headcount',
  'attendance.headcount.mode',
  'attendance.headcount.entry',
  'attendance.headcount.confirm',
  'attendance.headcount.done',
  'attendance.delegate',
  'attendance.delegate_reason',
  'attendance.done',
  'notifications',
  'notifications.upcoming',
  'notifications.item',
  'notifications.body',
  'notifications.duration',
  'notifications.muted',
  'notifications.settings',
  'notifications.muted_items',
  'notifications.mute',
  'notifications.blocked',
  'notifications.block_channel',
  'notifications.block_done',
  'notifications.block',
  'notifications.event_reminders',
  'notifications.member_date_reminders',
  'notifications.pledge_reminders',
  'notifications.reminder',
  'notifications.reminder_add',
  'notifications.reminder_date',
  'notifications.reminder_channel',
  'notifications.reminder_cancel',
  'notifications.quiet',
  'notifications.quiet_start',
  'notifications.quiet_hours',
  'profile',
  'verify.sent',
  'register.code',
  'register.first',
  'register.last',
  'register.done',
  'access.code',
  'access.event',
  'access.activities',
  'access.media',
  'error',
] as const;

export type UssdState = (typeof STATES)[number];

export interface UssdEvent {
  id: string;
  name: string;
  /** The session date the gift or pledge is recorded against. */
  sessionDate: string;
}

export interface UssdOffering {
  id: string;
  name: string;
  currency: string;
}

export interface UssdPledge {
  id: string;
  offeringId: string;
  offeringName: string;
  eventId: string;
  sessionDate: string | null;
  amountMinor: number;
  currency: string;
  expectedOn: string;
  officerName?: string;
}

export interface PaidWindow {
  from: string;
  to: string;
  paidMinor: number;
}

export interface MemberPayments {
  currency: string;
  week: PaidWindow;
  quarter: PaidWindow;
  year: PaidWindow;
  topEvents: Array<{ eventId: string; name: string; paidMinor: number }>;
}

export type UssdGender = 'male' | 'female' | 'other' | 'undisclosed';

/** One published, non-expired occurrence media item visible to the caller. */
export interface UssdOccurrenceMedia {
  id: string;
  title: string;
  kind: 'link' | 'pdf';
  /** `<short-host>/<10-char code>`, no scheme. */
  shortPath: string;
}

/** One scheduled sub-activity of a verified occurrence. */
export interface UssdVerifiedSubActivity {
  id: string;
  name: string;
  startTime: string;
  endTime: string | null;
}

/**
 * The live verified occurrence the anonymous Event access flow reads
 * (member-registrations-verified-anonymous-access.md Q7, Q14). It carries no
 * PII: the occurrence context, scheduled sub-activities and allowed live media.
 */
export interface UssdVerifiedAccess {
  codeId: string;
  occurrenceId: string;
  eventId: string;
  eventName: string;
  occurrenceDate: string;
  timezone: string;
  startTime: string | null;
  endTime: string | null;
  venue: string;
  subActivities: UssdVerifiedSubActivity[];
  media: UssdOccurrenceMedia[];
}

/** One held event session in Activities. */
export interface UssdActivity {
  id: string;
  /** The occurrence row id (the same event may have several dates). */
  occurrenceId?: string;
  name: string;
  sessionDate: string;
  tracksMembers: boolean;
  /** The current non-superseded count; present only for a headcount-only event. */
  headcount?: number;
  eventType?: 'attended' | 'non_attended';
  occurrenceSource?: 'series' | 'manual' | 'member_date' | null;
  memberDateField?: 'dob' | 'joined_on' | 'wedding_on' | null;
  hasOffering?: boolean;
  venue?: string;
  subject?: string | null;
  memberId?: string | null;
  startTime?: string | null;
}

/** The optional member identity that scopes Activities eligibility. */
export interface UssdActivityViewer {
  memberNo: string | null;
  pageSize: number;
}

export interface UssdActivities {
  /** Every applicable session on the requested date, already ordered. */
  items: UssdActivity[];
  /** There are more sessions in the seven-day window. */
  moreThisWeek: boolean;
  /** The next applicable day inside the 14-day horizon, when the day is empty. */
  next: { date: string; count: number } | null;
}

export interface UssdAttendance {
  from: string;
  to: string;
  attended: number;
  expected: number;
  events: Array<{ eventId: string; name: string; sessionDate: string }>;
}

export interface UssdProfile {
  memberNo: string;
  name: string;
  gender: UssdGender;
  age: number | null;
  ministries: string[];
  shepherd: {
    memberNo: string;
    name: string;
    gender: UssdGender;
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

/** One eligible member-payable welfare product in the Subscribe list. */
export interface UssdWelfareProduct {
  code: string;
  name: string;
  premiumMinor: number;
  currency: string;
  periodMonths: number;
  covers: 'individual' | 'household';
  maxDependents: number;
  allowedRelationships: string[];
}

/** A dependent the policyholder may add, already filtered by the product rules. */
export interface UssdWelfareDependent {
  memberNo: string;
  name: string;
  relationship: string;
}

/** One owned or inherited row in "My services". */
export interface UssdWelfareService {
  id: string;
  name: string;
  status: 'active' | 'expired' | 'ended';
  source: 'owned' | 'inherited';
  paidBy: 'member' | 'church' | null;
  periodEnd: string | null;
  claimedTotalMinor: number;
  currency: string | null;
  policyholder: {
    memberNo: string;
    name: string;
    gender: UssdGender;
    age: number | null;
  } | null;
  relationship: string | null;
}

export interface UssdWelfareSubscription {
  id: string;
  paidBy: 'member' | 'church';
}

export interface UssdMemberContext {
  isPresbyter: boolean;
  presbyterRank: number | null;
}

/** The live lanes the phone offers and reads. `mixed` is retired (HC-9). */
export type UssdHeadcountMode = 'adults' | 'children' | 'visitors' | 'presbyters';

/** One non-zero bucket of a headcount, in the mode's declared order. */
export interface UssdHeadcountLine {
  code: string;
  label: string;
  count: number;
}

export interface UssdHeadcount {
  id: string;
  mode: UssdHeadcountMode;
  asOf: string;
  total: number;
  /** The mode's non-zero buckets; an all-zero observation carries none. */
  lines: UssdHeadcountLine[];
}

/** The selected event's register count and the caller's own presence. */
export interface UssdEventAttendance {
  present: number;
  expected: number;
  memberPresent: boolean;
}

/** What the caller's phone identified; never persisted beyond the hash. */
export interface UssdSessionInfo {
  phone: string;
  phoneHash: string;
  member: {
    id: string;
    memberNo: string;
    firstName: string | null;
    lastName: string | null;
    /** At least one owned contact has no proof yet (MR-54). */
    hasUnprovenContact: boolean;
    /** An active officer confirmation; the action is hidden (MR-55). */
    confirmed: boolean;
  } | null;
  anonymous: boolean;
  /** The child screens an officer has blocked church-wide (round 3). */
  blockedScreens?: readonly UssdScreenKey[];
  /** The channel's declared paged-list sizes; the reference is 3 events, 5 offerings, 3 notifications and 2 media. */
  pageSize?: { events: number; offerings: number; notifications: number; media?: number };
  /**
   * The provider's per-message cap for this frame. It travels beside `pageSize`
   * on the session info the adapter rebuilds on every call; it is never stored
   * on the session context or in the session row, so a session that began on
   * one provider cannot carry a stale budget into another.
   */
  budget?: number;
}

/** The destination a member-initiated code went to; the notice's only member data. */
export interface UssdVerificationSent {
  channel: 'email' | 'whatsapp' | 'phone';
  masked: string;
}

/** One row of the member's reminder calendar in USSD (round 2). */
export interface UssdReminder {
  id: string;
  kind: 'pledge' | 'event';
  pledgeId: string | null;
  eventId: string;
  label: string;
  eventName: string;
  scheduledFor: string;
  channel: 'email' | 'sms' | 'whatsapp';
  status: 'pending' | 'failed';
}

export interface UssdReminderEvent {
  id: string;
  name: string;
  startDate: string | null;
}

export interface UssdReminderDraft {
  mode: 'add' | 'move' | 'channel';
  kind?: 'pledge' | 'event';
  id?: string;
  pledgeId?: string;
  eventId?: string;
  label?: string;
  eventName?: string;
  scheduledFor?: string;
  channel?: 'email' | 'sms' | 'whatsapp';
  date?: string;
}

export interface UssdMemberDateNotice {
  kind: 'Notice' | 'Reminder';
  date: string;
  time: string;
}

/** One read-only Upcoming row: event label, plan kind and send_at's UTC date. */
export interface UssdUpcomingRow {
  eventName: string;
  kind:
    | 'announce'
    | 'reminder'
    | 'starts'
    | 'last'
    | 'change'
    | 'occurrence_opened'
    | 'activity_start'
    | 'media_posted';
  /** `YYYY-MM-DD` in UTC. */
  date: string;
}
export interface CreateGroupInput {
  memberNo?: string;
  visitorName?: string;
  visitorPhone?: string;
  eventId: string;
  sessionDate: string;
  currency?: string;
  channel: 'ussd';
  idempotencyKey: string;
  pledgeId?: string;
  items: Array<{ offeringId: string; amountMinor: number }>;
}

export interface CreatePledgeInput {
  memberNo: string;
  offeringId: string;
  eventId: string;
  sessionDate: string;
  amountMinor: number;
  currency?: string;
  expectedOn: string;
  idempotencyKey: string;
}

export interface UssdServices {
  currentEvent(): Promise<UssdEvent | null>;
  offeringsFor(eventId: string, date: string): Promise<UssdOffering[]>;
  createGroup(input: CreateGroupInput): Promise<{ reference: string }>;
  createPledge(input: CreatePledgeInput): Promise<{ id: string; idempotencyKey: string }>;
  listPledges(memberNo: string): Promise<UssdPledge[]>;
  paymentsSummary(memberNo: string): Promise<MemberPayments>;
  offeringById(id: string): Promise<UssdOffering | null>;
  memberContext(memberNo: string): Promise<UssdMemberContext>;
  activities(date: string, viewer: UssdActivityViewer): Promise<UssdActivities>;
  /** Every applicable session in the seven days from `date`, already ordered. */
  activitiesWeek(date: string, viewer: UssdActivityViewer): Promise<UssdActivity[]>;
  /** Q19/Q20: published non-expired media at the occurrence date, visible to the member. */
  occurrenceMedia(memberNo: string, occurrenceId: string): Promise<UssdOccurrenceMedia[]>;
  currentHeadcount(
    eventId: string,
    sessionDate: string,
    mode: UssdHeadcountMode,
  ): Promise<UssdHeadcount | null>;
  recordHeadcount(input: {
    eventId: string;
    sessionDate: string;
    mode: UssdHeadcountMode;
    /** The mode's three numbered buckets, in its declared entry order. */
    counts: readonly [number, number, number];
    supersedesId?: string;
    phoneHash: string;
  }): Promise<UssdHeadcount>;
  attendance(memberNo: string, from: string, to: string): Promise<UssdAttendance>;
  profile(memberNo: string): Promise<UssdProfile>;
  /** MR-54: start a code from My Profile; the acceptance page completes it. */
  startVerification(memberNo: string): Promise<UssdVerificationSent>;
  redeemCode(input: {
    code: string;
    memberNo: string;
    phoneHash: string;
    eventId?: string;
    sessionDate?: string;
  }): Promise<{ eventId: string; sessionDate: string }>;
  createRegistration(input: {
    code: string;
    firstName: string;
    lastName: string;
    phoneHash: string;
    phone: string;
  }): Promise<{ reference: string }>;
  /** Verified anonymous access: redeem a six-digit event code for the session. */
  redeemEventAccess(input: {
    code: string;
    phoneHash: string;
    anonymous: boolean;
  }): Promise<UssdVerifiedAccess>;
  /** Verified anonymous access: re-run the live checks without counting a redemption. */
  readVerifiedEventAccess(input: {
    codeId: string;
    occurrenceId: string;
    anonymous: boolean;
  }): Promise<UssdVerifiedAccess>;
  clockIn(input: {
    eventId: string;
    sessionDate: string;
    memberNo: string;
    actorMemberNo: string;
    phoneHash: string;
  }): Promise<{ memberNo: string; name: string }>;
  delegate(input: {
    eventId: string;
    sessionDate: string;
    fromMemberNo: string;
    toMemberNo: string;
    reason: string;
    phoneHash: string;
  }): Promise<{ toMemberNo: string; toName: string }>;
  memberByNo(memberNo: string): Promise<{ memberNo: string; name: string }>;
  isSenior(memberNo: string): Promise<boolean>;
  /** Active, eligible products whose paymentMode is member, in code order. */
  welfareProducts(memberNo: string): Promise<UssdWelfareProduct[]>;
  welfareDependents(memberNo: string, productCode: string): Promise<UssdWelfareDependent[]>;
  subscribeWelfare(input: {
    memberNo: string;
    productCode: string;
    coveredMemberNos?: string[];
    phoneHash: string;
  }): Promise<UssdWelfareSubscription>;
  welfareServices(memberNo: string): Promise<UssdWelfareService[]>;
  /** N-11: one inbox page, pending first, with the member's pending total. */
  notificationInbox(
    memberNo: string,
    cursor: string | undefined,
    limit: number,
  ): Promise<NotificationInboxList>;
  /** N-11: the member's stored settings and the live mutes and blocks. */
  notificationSettings(memberNo: string): Promise<MemberNotificationSettings>;
  /** Round 3: the caller's materialised scheduled sends, soonest first, gated at send time. */
  notificationUpcoming(memberNo: string): Promise<UssdUpcomingRow[]>;
  /** Round 3: the child screens an officer has blocked church-wide. */
  ussdBlockedScreens(): Promise<UssdScreenKey[]>;
  /** N-11: the event's period, when it carries one the summary can mute. */
  notificationPeriod(eventId: string | null): Promise<{ id: string; name: string } | null>;
  /** N-11: `1 Open` marks read on the keypress, never inside a render. */
  notificationMarkRead(memberNo: string, messageId: string): Promise<NotificationInboxMessage>;
  notificationCreateMute(
    memberNo: string,
    input: { scopeType: 'event' | 'period'; scopeId: string; durationDays: 30 | 90 | 365 },
  ): Promise<NotificationPreferenceRow>;
  notificationCreateBlock(
    memberNo: string,
    input: { channel: 'email' | 'whatsapp' | 'sms'; durationDays: 30 | 90 | 365 },
  ): Promise<NotificationPreferenceRow>;
  notificationLiftMute(memberNo: string, id: string): Promise<NotificationPreferenceRow>;
  notificationLiftBlock(memberNo: string, id: string): Promise<NotificationPreferenceRow>;
  /** Round 2: the member's reminder calendar (pledge reminders + member-added). */
  notificationReminders(memberNo: string): Promise<UssdReminder[]>;
  notificationReminderChannels(
    memberNo: string,
  ): Promise<Array<{ channel: 'email' | 'sms' | 'whatsapp' }>>;
  notificationReminderEvents(memberNo: string): Promise<UssdReminderEvent[]>;
  /** One event's own member-added reminder rows (63), pending/failed only. */
  eventReminders(memberNo: string, eventId: string): Promise<UssdReminder[]>;
  /** One pledge's own reminder rows (69), pending/failed only. */
  pledgeReminders(memberNo: string, pledgeId: string): Promise<UssdReminder[]>;
  /** The caller's own member-date notices (63b read-only rows). */
  memberDateNotices(
    memberNo: string,
    eventId: string,
  ): Promise<{ eventName: string; notices: UssdMemberDateNotice[] }>;
  /** The live event mute expiry for a member, or null when none is live. */
  eventMuteUntil(memberNo: string, eventId: string): Promise<string | null>;
  notificationReminderAdd(
    memberNo: string,
    input: {
      kind: 'pledge' | 'event';
      pledgeId?: string;
      eventId?: string;
      scheduledFor: string;
      channel: 'email' | 'sms' | 'whatsapp';
    },
  ): Promise<UssdReminder>;
  notificationReminderEdit(
    memberNo: string,
    reminder: { kind: 'pledge' | 'event'; id: string },
    input: { scheduledFor?: string; channel?: 'email' | 'sms' | 'whatsapp' },
  ): Promise<UssdReminder>;
  notificationReminderCancel(
    memberNo: string,
    reminder: { kind: 'pledge' | 'event'; id: string },
  ): Promise<{ id: string; status: string }>;
  notificationSettingsUpdate(
    memberNo: string,
    input: {
      quietFrom?: string | null;
      quietHours?: number | null;
      lifeEventOptOut?: boolean;
    },
  ): Promise<MemberNotificationSettings>;
}

/** Everything a screen needs that survives the frame; the raw phone never does. */
export interface UssdContext {
  event?: UssdEvent;
  flow?: 'give' | 'pledge';
  visitorName?: string;
  amountMinor?: number;
  currency?: string;
  offerings?: UssdOffering[];
  offeringPage?: number;
  selected?: string[];
  split?: number[];
  idempotencyKey?: string;
  expectedOn?: string;
  pledges?: UssdPledge[];
  pledgePage?: number;
  selectedPledge?: UssdPledge;
  summary?: MemberPayments;
  groupReference?: string;
  notice?: GlossaryKey;
  /** MR-54: the mask the verify.sent notice names; never the code or token. */
  verification?: UssdVerificationSent;
  invalid?: number;
  returnState?: UssdState;
  messageKey?: GlossaryKey;
  terminal?: boolean;
  activities?: UssdActivity[];
  activitiesPage?: number;
  activitiesDate?: string;
  activitiesMore?: boolean;
  activitiesBack?: UssdState;
  activitiesNext?: { date: string; count: number } | null;
  weekActivities?: UssdActivity[];
  weekPage?: number;
  activity?: UssdActivity;
  /** The occurrence's media visible to this caller, loaded when the detail opens. */
  activityMedia?: UssdOccurrenceMedia[];
  mediaPage?: number;
  attendanceSession?: UssdEvent;
  attendanceEvent?: UssdEventAttendance;
  attendanceSummary?: UssdAttendance;
  attendanceToday?: UssdAttendance;
  attendanceBack?: UssdState;
  attendanceDate?: string;
  attendanceFrom?: string;
  attendanceTo?: string;
  memberContext?: UssdMemberContext;
  profile?: UssdProfile;
  code?: string;
  firstName?: string;
  lastName?: string;
  delegateMemberNo?: string;
  delegateName?: string;
  doneLabel?: string;
  doneKind?: 'clock' | 'delegate' | 'code';
  headcount?: UssdHeadcount | null;
  headcountMode?: UssdHeadcountMode;
  /** The last ordinary lane chosen; specialised lanes never enter this memory. */
  headcountLastMode?: 'adults' | 'children';
  headcountCorrecting?: boolean;
  headcountPending?: {
    mode: UssdHeadcountMode;
    counts: [number, number, number];
  };
  headcountTotal?: number;
  requestReference?: string;
  welfareProducts?: UssdWelfareProduct[];
  welfarePage?: number;
  welfareProduct?: UssdWelfareProduct;
  welfareDependents?: UssdWelfareDependent[];
  welfareDependentsPhase?: 'ask' | 'list' | 'none';
  welfareSelectedDependents?: string[];
  welfareServices?: UssdWelfareService[];
  welfareServicesPage?: number;
  welfareSubscription?: UssdWelfareSubscription;
  // -- N-11: the notification screens ---------------------------------------
  /** The inbox page the screen renders, pending first. */
  notifications?: NotificationInboxMessage[];
  /** The next page's cursor; absent when the rendered page is the last. */
  notificationCursor?: string;
  /** The inbox page index (0-based) and the muted/blocks list page it doubles for. */
  notificationPage?: number;
  /** The whole inbox's pending total, on every page (N-10). */
  pendingCount?: number;
  selectedMessage?: NotificationInboxMessage;
  /** The rendered body's page index. */
  bodyPage?: number;
  settingsView?: MemberNotificationSettings;
  mutes?: NotificationPreferenceRow[];
  blocks?: NotificationPreferenceRow[];
  /** The event's live period, when the summary can offer `3 Mute this period`. */
  notificationPeriod?: { id: string; name: string };
  /** The write the shared duration screen resolves: a mute's scope, or a block's channel. */
  durationScope?:
    | { kind: 'mute'; scopeType: 'event' | 'period'; scopeId: string; name: string }
    | { kind: 'block'; channel: 'email' | 'whatsapp' | 'sms' };
  /** The mute or block a detail screen shows, and the row a confirmation names. */
  selectedPreference?: NotificationPreferenceRow;
  // -- round 2: the reminder calendar and bounded quiet hours ----------------
  reminders?: UssdReminder[];
  selectedReminder?: UssdReminder;
  reminderDraft?: UssdReminderDraft;
  reminderChannels?: Array<{ channel: 'email' | 'sms' | 'whatsapp' }>;
  reminderPledges?: UssdPledge[];
  reminderEvents?: UssdReminderEvent[];
  quietFromDraft?: string;
  quietHoursDraft?: number;
  remindersBack?: UssdState;
  remindersList?: UssdState;
  quietBack?: UssdState;
  memberDateNotices?: UssdMemberDateNotice[];
  eventMuteUntil?: string | null;
  selectedEventReminderContext?: { id: string; name: string };
  memberDateField?: 'dob' | 'joined_on' | 'wedding_on' | null;
  // -- round 3: Upcoming and screen-origin tracking for feature blocks -------
  upcoming?: UssdUpcomingRow[];
  upcomingPage?: number;
  /** Which child screen opened the current derived state, for block staleness. */
  screenOrigin?: UssdScreenKey;
  // -- verified anonymous Event access (host sub-flow) -----------------------
  /** The verified code/occurrence ids stored in the session context only. */
  accessCodeId?: string;
  accessOccurrenceId?: string;
  /** The live verified occurrence data, refreshed on every read/render. */
  accessVerified?: UssdVerifiedAccess;
  accessPage?: number;
}

export interface UssdOption {
  key: string;
  label: string;
}

export interface Rendered {
  state: UssdState;
  text: string;
  done: boolean;
  options: UssdOption[];
  context: UssdContext;
}

export interface AdvanceResult {
  state: UssdState;
  context: UssdContext;
  done: boolean;
  /** Present only for a terminal screen the route should send as-is. */
  text?: string;
}

const OFFERING_PAGE_SIZE = 5;
const PLEDGE_PAGE_SIZE = 3;
/** Two full event rows fit the 182-character budget beside the actions. */
const ATTENDANCE_EVENT_LINES = 2;
/** The reference Subscribe list shows three eligible services plus More. */
const WELFARE_PRODUCT_PAGE_SIZE = 3;
/**
 * My services renders one row per screen: status, payer, period, claimed total
 * and an inherited policyholder identity cannot fit two rows at the maximum
 * dynamic widths inside 182 characters. One row is within the channel's
 * declared events page size (three reference, two Nalo) and still pages with
 * `0 More`.
 */
const WELFARE_SERVICE_PAGE_SIZE = 1;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** The channel declares the row count; the reference is three, Nalo two. */
function activityPageSize(session: UssdSessionInfo): number {
  return Math.max(1, session.pageSize?.events ?? 3);
}

/** The channel declares the offering rows; the reference is five, Nalo three. */
function offeringPageSize(session: UssdSessionInfo): number {
  return Math.max(1, session.pageSize?.offerings ?? OFFERING_PAGE_SIZE);
}

/** The channel declares the media rows; the reference is two, Nalo one. */
function mediaPageSize(session: UssdSessionInfo): number {
  return Math.max(1, session.pageSize?.media ?? 2);
}

/** `HH:MM` from an ISO instant; the headcount screen shows the as-of time. */
function clockTime(iso: string | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(11, 16);
}

interface HeadcountEntry {
  mode: UssdHeadcountMode;
  label: GlossaryKey;
  prompt: GlossaryKey;
  buckets: readonly [GlossaryKey, GlossaryKey, GlossaryKey];
}

/**
 * The four headcount menu entries, in menu order. Adult service and Children
 * service keep the remembered-mode preselect; Visitors and Presbyters are their
 * own lanes with their own bucket vocabulary and never enter that memory
 * (HC-8, HC-26).
 */
const HEADCOUNT_ENTRIES: readonly HeadcountEntry[] = [
  {
    mode: 'adults',
    label: 'headcount.adult_service',
    prompt: 'prompt.headcount_adults',
    buckets: ['label.male', 'label.female', 'label.children'],
  },
  {
    mode: 'children',
    label: 'headcount.children_service',
    prompt: 'prompt.headcount_children',
    buckets: ['label.male', 'label.female', 'label.adults'],
  },
  {
    mode: 'visitors',
    label: 'headcount.visitors_service',
    prompt: 'prompt.headcount_visitors',
    buckets: ['label.male', 'label.female', 'label.children'],
  },
  {
    mode: 'presbyters',
    label: 'headcount.presbyters_service',
    prompt: 'prompt.headcount_presbyters',
    buckets: ['label.elders', 'label.deaconess', 'label.deacons'],
  },
];

function headcountEntry(mode: UssdHeadcountMode): HeadcountEntry {
  return HEADCOUNT_ENTRIES.find((entry) => entry.mode === mode) ?? HEADCOUNT_ENTRIES[0]!;
}

function headcountModeLabel(mode: UssdHeadcountMode): string {
  return t(headcountEntry(mode).label);
}

/** The three-number restatement of an observation's own lines. */
function headcountBucketLine(headcount: {
  lines: readonly { label: string; count: number }[];
}): string {
  return headcount.lines.map((line) => `${line.count} ${line.label}`).join(', ');
}

/** The three-number restatement before save; every bucket is named. */
function headcountPendingLine(pending: {
  mode: UssdHeadcountMode;
  counts: [number, number, number];
}): string {
  return headcountEntry(pending.mode)
    .buckets.map((key, index) => `${pending.counts[index]} ${t(key)}`)
    .join(', ');
}

function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

function quarterStart(date: string): string {
  const month = Number(date.slice(5, 7));
  const first = Math.floor((month - 1) / 3) * 3 + 1;
  return `${date.slice(0, 4)}-${String(first).padStart(2, '0')}-01`;
}

function yearStart(date: string): string {
  return `${date.slice(0, 4)}-01-01`;
}

/** The shared identity label: `FullName (Gender, Ny)`; undisclosed and null age are omitted. */
function identityLabel(
  name: string,
  gender: UssdGender | undefined,
  age: number | null | undefined,
): string {
  const parts: string[] = [];
  if (gender && gender !== 'undisclosed') {
    parts.push(gender.charAt(0).toUpperCase() + gender.slice(1));
  }
  if (age !== null && age !== undefined) parts.push(`${age}y`);
  return parts.length > 0 ? `${name} (${parts.join(', ')})` : name;
}

function memberName(firstName: string | null, lastName: string | null): string {
  return [firstName, lastName].filter(Boolean).join(' ').trim();
}

/** A code error never reveals whether an unknown, expired, used or voided code exists. */
function codeErrorKey(
  error: unknown,
  usedKey: GlossaryKey = 'error.code_invalid',
  attendancePunch = false,
): GlossaryKey {
  const code = (error as { code?: string }).code;
  switch (code) {
    case 'too_many_tries':
      return 'error.too_many_tries';
    case 'already_clocked':
      return 'error.already_clocked';
    case 'code_used':
      return usedKey;
    case 'not_shepherd':
      return 'error.not_shepherd';
    case 'not_senior_presbyter':
      return 'error.not_senior';
    case 'delegate_required':
      return 'error.delegate_required';
    case 'delegation_exists':
      return 'error.delegate_required';
    case 'session_closed':
      return attendancePunch ? 'error.session_closed' : 'error.code_invalid';
    case 'validation_error':
      // Only the punch flow can reach a validation refusal here (its own
      // event/session/member are always supplied), and that refusal is the
      // today rule; registration keeps the opaque code error.
      return attendancePunch ? 'error.session_not_today' : 'error.code_invalid';
    default:
      return 'error.code_invalid';
  }
}

function clockingErrorKey(error: unknown): GlossaryKey {
  const code = (error as { code?: string }).code;
  switch (code) {
    case 'not_shepherd':
      return 'error.not_shepherd';
    case 'not_senior_presbyter':
      return 'error.not_senior';
    case 'delegate_required':
      return 'error.delegate_required';
    case 'already_clocked':
      return 'error.already_clocked';
    default:
      return 'error.try_again';
  }
}

function headcountErrorKey(error: unknown): GlossaryKey {
  const code = (error as { code?: string }).code;
  switch (code) {
    case 'not_presbyter':
    case 'not_senior_presbyter':
      return 'error.not_senior';
    case 'validation_error':
      return 'error.invalid_headcount';
    default:
      return 'error.try_again';
  }
}

const PARENTS: Record<UssdState, UssdState | null> = {
  main: null,
  offerings: 'main',
  'offerings.name': 'offerings',
  'offerings.amount': 'offerings',
  'offerings.select': 'offerings.amount',
  'offerings.split': 'offerings.select',
  'offerings.confirm': 'offerings.select',
  'offerings.done': 'main',
  'offerings.pledge_date': 'offerings.select',
  'offerings.pledge_confirm': 'offerings.pledge_date',
  'pledges.list': 'offerings',
  'pledges.detail': 'pledges.list',
  'pledges.confirm': 'pledges.detail',
  'pledges.done': 'main',
  'payments.summary': 'offerings',
  'welfare.list': 'main',
  'welfare.product': 'welfare.list',
  'welfare.dependents': 'welfare.product',
  'welfare.confirm': 'welfare.product',
  'welfare.done': 'main',
  'welfare.services': 'welfare.list',
  activities: 'main',
  'activities.week': 'activities',
  'activities.date': 'activities',
  'activities.event': 'activities',
  'activities.media': 'activities.event',
  attendance: 'main',
  'attendance.day': 'attendance',
  'attendance.period': 'attendance',
  'attendance.status': 'attendance',
  'attendance.event': 'attendance',
  'attendance.code': 'attendance',
  'attendance.clocking': 'attendance',
  'attendance.clock': 'attendance.clocking',
  'attendance.headcount': 'attendance.clocking',
  'attendance.headcount.mode': 'attendance.headcount',
  'attendance.headcount.entry': 'attendance.headcount',
  'attendance.headcount.confirm': 'attendance.headcount.entry',
  'attendance.headcount.done': 'attendance.clocking',
  'attendance.delegate': 'attendance.clocking',
  'attendance.delegate_reason': 'attendance.delegate',
  'attendance.done': 'main',
  notifications: 'main',
  'notifications.upcoming': 'notifications',
  'notifications.item': 'notifications',
  'notifications.body': 'notifications.item',
  'notifications.duration': 'notifications.item',
  'notifications.muted': 'notifications',
  'notifications.settings': 'profile',
  'notifications.muted_items': 'notifications.settings',
  'notifications.mute': 'notifications.muted_items',
  'notifications.blocked': 'notifications.settings',
  'notifications.block_channel': 'notifications.blocked',
  'notifications.block_done': 'notifications.blocked',
  'notifications.block': 'notifications.blocked',
  'notifications.event_reminders': 'activities.event',
  'notifications.member_date_reminders': 'activities.event',
  'notifications.pledge_reminders': 'pledges.detail',
  'notifications.reminder': 'notifications.event_reminders',
  'notifications.reminder_add': 'notifications.event_reminders',
  'notifications.reminder_date': 'notifications.reminder',
  'notifications.reminder_channel': 'notifications.reminder',
  'notifications.reminder_cancel': 'notifications.reminder',
  'notifications.quiet': 'notifications.event_reminders',
  'notifications.quiet_start': 'notifications.quiet',
  'notifications.quiet_hours': 'notifications.quiet',
  profile: 'main',
  'verify.sent': 'profile',
  'register.code': 'main',
  'register.first': 'register.code',
  'register.last': 'register.first',
  'register.done': 'main',
  'access.code': 'main',
  'access.event': 'main',
  'access.activities': 'access.event',
  'access.media': 'access.event',
  error: null,
};

export function parentOf(state: UssdState, context: UssdContext = {}): UssdState | null {
  if (state === 'error') return context.returnState ?? 'main';
  if (state === 'activities.event' && context.activitiesBack) return context.activitiesBack;
  if (state === 'notifications.duration') return context.returnState ?? 'notifications.item';
  if (state === 'notifications.reminder_channel' && context.reminderDraft?.mode === 'channel') {
    return 'notifications.reminder';
  }
  if (
    state === 'notifications.event_reminders' ||
    state === 'notifications.member_date_reminders'
  ) {
    return context.remindersBack ?? 'activities.event';
  }
  if (state === 'notifications.pledge_reminders') return context.remindersBack ?? 'pledges.detail';
  if (
    state === 'notifications.reminder' ||
    state === 'notifications.reminder_add' ||
    state === 'notifications.reminder_date' ||
    state === 'notifications.reminder_channel' ||
    state === 'notifications.reminder_cancel'
  ) {
    if (state === 'notifications.reminder_date' && context.reminderDraft?.mode === 'add') {
      return 'notifications.reminder_add';
    }
    if (state === 'notifications.reminder_add') {
      return context.remindersList ?? 'notifications.event_reminders';
    }
    return context.remindersList ?? 'notifications.event_reminders';
  }
  if (
    state === 'notifications.quiet' ||
    state === 'notifications.quiet_start' ||
    state === 'notifications.quiet_hours'
  ) {
    return context.quietBack ?? 'profile';
  }
  if ((state === 'attendance.event' || state === 'attendance.code') && context.attendanceBack) {
    return context.attendanceBack;
  }
  return PARENTS[state];
}

function newUssdKey(): string {
  return `USSD-${randomBytes(5).toString('hex').toUpperCase()}`;
}

function baseContext(context: UssdContext): UssdContext {
  return { invalid: context.invalid ?? 0 };
}

/** The member identity the channel carries; never a raw phone. */
async function activityViewer(
  session: UssdSessionInfo,
  services: UssdServices,
): Promise<{ viewer: UssdActivityViewer; memberContext: UssdMemberContext | null }> {
  const memberNo = session.member?.memberNo ?? null;
  const memberContext = memberNo ? await services.memberContext(memberNo) : null;
  return {
    viewer: {
      memberNo,
      pageSize: activityPageSize(session),
    },
    memberContext,
  };
}

function noticeLines(context: UssdContext): string[] {
  return context.notice ? [t(context.notice)] : [];
}

/** MR-55: the service's refusals map to the USSD notices. */
function verificationNotice(error: unknown): GlossaryKey {
  if (error instanceof RateLimitedError) {
    return error.window === 'hour' ? 'error.verify_limit' : 'error.verify_too_soon';
  }
  if (error instanceof DeliveryUnavailableError) return 'error.not_sent';
  return 'error.try_again';
}

function navLines(
  state: UssdState,
  context: UssdContext,
  more: boolean,
  includeMain = true,
): { lines: string[]; options: UssdOption[] } {
  const lines: string[] = [];
  const options: UssdOption[] = [];
  if (more) {
    lines.push(`0 ${t('nav.more')}`);
    options.push({ key: '0', label: t('nav.more') });
  }
  if (parentOf(state, context) !== null) {
    lines.push(`9 ${t('nav.back')}`);
    options.push({ key: '9', label: t('nav.back') });
  }
  if (state !== 'main' && includeMain) {
    lines.push(`00 ${t('nav.main')}`);
    options.push({ key: '00', label: t('nav.main') });
  }
  return { lines, options };
}

function screen(
  state: UssdState,
  context: UssdContext,
  lines: string[],
  options: UssdOption[],
  done = false,
): Rendered {
  return { state, context, text: lines.join('\n'), done, options };
}

/** The reference channel's budget when a frame declares none. */
const DEFAULT_SCREEN_BUDGET = 182;

function screenBudget(session: UssdSessionInfo): number {
  return session.budget ?? DEFAULT_SCREEN_BUDGET;
}

interface ScreenSegments {
  /** Always rendered: notices, headings and the identity the screen opens with. */
  head: string[];
  /** Always rendered: the lines an accepted key names. */
  actions: string[];
  /** Dropped whole from the end when the budget is tight; never cut mid-line. */
  data: string[];
  /** The options that name the `actions`; the footer options are added here. */
  options?: UssdOption[];
  /** Whether the footer offers `0 More`. */
  more?: boolean;
  /** Whether the footer offers `00 Main menu` (the signed occurrence screens omit it). */
  main?: boolean;
}

/**
 * Lay a screen out to the frame's budget. The head, the action lines and the
 * navigation footer (`9 Back`, `00 Main menu`, `0 More`) are protected; whole
 * data lines are dropped from the end until the joined text fits. A screen
 * whose protected sections alone exceed the budget is returned unchanged, so
 * the guard reports it as a defect in that screen's design rather than the code
 * hiding it. A `done` screen never comes through here: its confirmation is
 * protected and is never trimmed.
 */
function fittedScreen(
  state: UssdState,
  context: UssdContext,
  session: UssdSessionInfo,
  segments: ScreenSegments,
): Rendered {
  const nav = navLines(state, context, segments.more ?? false, segments.main ?? true);
  const data = [...segments.data];
  const assemble = (lines: string[]): string =>
    [...segments.head, ...segments.actions, ...lines, ...nav.lines].join('\n');
  while (data.length > 0 && assemble(data).length > screenBudget(session)) data.pop();
  return screen(
    state,
    context,
    [...segments.head, ...segments.actions, ...data, ...nav.lines],
    [...(segments.options ?? []), ...nav.options],
  );
}

function offeringById(context: UssdContext, id: string): UssdOffering | undefined {
  return context.offerings?.find((offering) => offering.id === id);
}

interface OfferingsEntry {
  key: string;
  action: 'give' | 'pledge' | 'pledges' | 'payments';
  screen: UssdScreenKey;
  label: GlossaryKey;
}

function offeringsEntries(session: UssdSessionInfo): OfferingsEntry[] {
  const candidates: Array<{
    action: OfferingsEntry['action'];
    screen: UssdScreenKey;
    label: GlossaryKey;
  }> = session.anonymous
    ? [{ action: 'give', screen: 'offerings.give', label: 'action.give' }]
    : [
        { action: 'give', screen: 'offerings.give', label: 'action.give' },
        { action: 'pledge', screen: 'offerings.pledge', label: 'action.pledge' },
        { action: 'pledges', screen: 'offerings.pledges', label: 'action.my_pledges' },
        { action: 'payments', screen: 'offerings.payments', label: 'action.my_payments' },
      ];
  return candidates
    .filter((entry) => screenIsOpen(session, entry.screen))
    .map((entry, index) => ({ ...entry, key: String(index + 1) }));
}

function renderedOfferings(context: UssdContext, session: UssdSessionInfo): Rendered {
  const event = context.event;
  const head = [...noticeLines(context), truncate('event', event?.name ?? '')];
  const entries = offeringsEntries(session);
  const actions = entries.map((entry) => `${entry.key} ${t(entry.label)}`);
  const options = entries.map((entry) => ({ key: entry.key, label: t(entry.label) }));
  return fittedScreen('offerings', context, session, { head, actions, data: [], options });
}

interface AttendanceEntry {
  key: string;
  action: 'day' | 'period' | 'present' | 'clocking';
  screen: UssdScreenKey;
  label: GlossaryKey;
}

function attendanceEntries(session: UssdSessionInfo, context: UssdContext): AttendanceEntry[] {
  const candidates: Array<{
    action: AttendanceEntry['action'];
    screen: UssdScreenKey;
    label: GlossaryKey;
  }> = [
    { action: 'day', screen: 'attendance.day', label: 'attendance.day' },
    { action: 'period', screen: 'attendance.period', label: 'attendance.period' },
    { action: 'present', screen: 'attendance.present', label: 'attendance.present' },
  ];
  if (context.memberContext?.isPresbyter) {
    candidates.push({
      action: 'clocking',
      screen: 'attendance.clocking',
      label: 'attendance.clocking',
    });
  }
  return candidates
    .filter((entry) => screenIsOpen(session, entry.screen))
    .map((entry, index) => ({ ...entry, key: String(index + 1) }));
}

function renderedAmount(context: UssdContext, session: UssdSessionInfo): Rendered {
  const heading = context.flow === 'pledge' ? t('action.pledge') : t('action.give');
  const head = [
    ...noticeLines(context),
    heading,
    truncate('event', context.event?.name ?? ''),
    t('prompt.amount'),
  ];
  return fittedScreen('offerings.amount', context, session, { head, actions: [], data: [] });
}

function renderedSelect(context: UssdContext, session: UssdSessionInfo): Rendered {
  const page = context.offeringPage ?? 0;
  const all = context.offerings ?? [];
  const size = offeringPageSize(session);
  const visible = all.slice(page * size, (page + 1) * size);
  const more = all.length > (page + 1) * size;
  const head = [...noticeLines(context), t('prompt.offerings')];
  const actions: string[] = [];
  const options: UssdOption[] = [];
  visible.forEach((offering, index) => {
    const key = String(index + 1);
    const name = truncate('offering', offering.name);
    actions.push(`${key} ${name}`);
    options.push({ key, label: name });
  });
  return fittedScreen('offerings.select', context, session, {
    head,
    actions,
    data: [],
    options,
    more,
  });
}

function renderedSplit(context: UssdContext, session: UssdSessionInfo): Rendered {
  const head = [...noticeLines(context), t('prompt.split')];
  const data: string[] = [];
  (context.selected ?? []).forEach((id, index) => {
    data.push(`${index + 1} ${truncate('offering', offeringById(context, id)?.name ?? '')}`);
  });
  data.push(`${t('label.total')} ${money(context.amountMinor ?? 0, context.currency)}`);
  return fittedScreen('offerings.split', context, session, { head, actions: [], data });
}

function giftConfirmLines(context: UssdContext): string[] {
  const { amounts, total, currency } = confirmedAmounts(context);
  const selected = context.selected ?? [];
  if (selected.length === 1) {
    const name = truncate('offering', offeringById(context, selected[0]!)?.name ?? '');
    return [
      `You give ${money(amounts[0]!, currency)} to ${name}. ${t('label.total')} ${money(total, currency)}.`,
    ];
  }
  if (selected.length === 2) {
    const first = truncate('offering', offeringById(context, selected[0]!)?.name ?? '');
    const second = truncate('offering', offeringById(context, selected[1]!)?.name ?? '');
    return [
      `You split ${money(amounts[0]!, currency)} to ${first}, ${money(amounts[1]!, currency)} to ${second}. ${t('label.total')} ${money(total, currency)}.`,
    ];
  }
  return [
    t('prompt.split'),
    ...amounts.map((amount) => money(amount, currency)),
    `${t('label.total')} ${money(total, currency)}`,
  ];
}

/** The amounts a gift or pledge is confirming, in selection order, and their total. */
function confirmedAmounts(context: UssdContext): {
  amounts: number[];
  total: number;
  currency: string;
} {
  const selected = context.selected ?? [];
  const amounts = selected.map((_id, index) => context.split?.[index] ?? context.amountMinor ?? 0);
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  return { amounts, total, currency: context.currency ?? 'GHS' };
}

/**
 * §24d: the compact confirm subject keeps every amount and the total on one
 * line and may omit the offering names the selection screen already named.
 */
function compactConfirmSubject(amounts: number[], total: number, currency: string): string[] {
  return [
    `${amounts.map((amount) => money(amount, currency)).join(', ')}${SEPARATOR}${t('label.total')} ${money(total, currency)}`,
  ];
}

/** Whether the protected head, subject and actions still fit this frame's budget. */
function fitsBudget(
  state: UssdState,
  context: UssdContext,
  session: UssdSessionInfo,
  head: string[],
  subject: string[],
  actions: string[],
): boolean {
  const nav = navLines(state, context, false);
  return [...head, ...subject, ...actions, ...nav.lines].join('\n').length <= screenBudget(session);
}

function renderedConfirm(context: UssdContext, session: UssdSessionInfo): Rendered {
  const head = [...noticeLines(context)];
  const actions = [`1 ${t('action.accept')}`, `2 ${t('action.change')}`];
  const options: UssdOption[] = [
    { key: '1', label: t('action.accept') },
    { key: '2', label: t('action.change') },
  ];
  // §24d: a confirm screen's subject — the amounts it is confirming and their
  // total — is protected. The full sentence keeps the names; when it does not
  // fit, the compact subject keeps every amount and the total and drops only
  // the names, so the screen never shows its actions without its subject.
  const { amounts, total, currency } = confirmedAmounts(context);
  const compact = compactConfirmSubject(amounts, total, currency);
  let subject: string[];
  if (context.flow === 'pledge') {
    const offering = offeringById(context, context.selected?.[0] ?? '');
    const full = [
      t('action.pledge'),
      truncate('offering', offering?.name ?? ''),
      money(context.amountMinor ?? 0, context.currency),
      `${t('prompt.expected_date')} ${shortDate(context.expectedOn ?? '')}`,
    ];
    subject = fitsBudget('offerings.confirm', context, session, head, full, actions)
      ? full
      : compact;
  } else {
    const full = giftConfirmLines(context);
    subject = fitsBudget('offerings.confirm', context, session, head, full, actions)
      ? full
      : compact;
  }
  return fittedScreen('offerings.confirm', context, session, {
    head: [...head, ...subject],
    actions,
    data: [],
    options,
  });
}

function renderedDone(state: 'offerings.done' | 'pledges.done', context: UssdContext): Rendered {
  const heading =
    state === 'offerings.done' && context.flow === 'pledge'
      ? t('action.pledge')
      : t('status.payment_pending');
  const lines = [
    heading,
    `${t('label.reference')} ${truncate('reference', context.groupReference ?? '')}`,
  ];
  return screen(state, context, lines, [], true);
}

function renderedPledgeDate(context: UssdContext, session: UssdSessionInfo): Rendered {
  const offering = offeringById(context, context.selected?.[0] ?? '');
  const head = [
    ...noticeLines(context),
    t('action.pledge'),
    truncate('offering', offering?.name ?? ''),
    money(context.amountMinor ?? 0, context.currency),
    t('prompt.date'),
  ];
  return fittedScreen('offerings.pledge_date', context, session, { head, actions: [], data: [] });
}

function renderedPledgeConfirm(context: UssdContext, session: UssdSessionInfo): Rendered {
  const head = [...noticeLines(context)];
  const actions = [`1 ${t('action.accept')}`, `2 ${t('action.change')}`];
  const options: UssdOption[] = [
    { key: '1', label: t('action.accept') },
    { key: '2', label: t('action.change') },
  ];
  const offering = offeringById(context, context.selected?.[0] ?? '');
  const full = [
    t('action.pledge'),
    truncate('offering', offering?.name ?? ''),
    money(context.amountMinor ?? 0, context.currency),
    `${t('prompt.expected_date')} ${shortDate(context.expectedOn ?? '')}`,
  ];
  // §24d: the amount and its total are the confirm screen's subject and are
  // never dropped; the compact form gives up the name and the due date first.
  const { amounts, total, currency } = confirmedAmounts(context);
  const compact = compactConfirmSubject(amounts, total, currency);
  const subject = fitsBudget('offerings.pledge_confirm', context, session, head, full, actions)
    ? full
    : compact;
  return fittedScreen('offerings.pledge_confirm', context, session, {
    head: [...head, ...subject],
    actions,
    data: [],
    options,
  });
}

function renderedPledges(context: UssdContext, session: UssdSessionInfo): Rendered {
  const page = context.pledgePage ?? 0;
  const all = context.pledges ?? [];
  const visible = all.slice(page * PLEDGE_PAGE_SIZE, (page + 1) * PLEDGE_PAGE_SIZE);
  const more = all.length > (page + 1) * PLEDGE_PAGE_SIZE;
  const head = [...noticeLines(context), t('action.my_pledges')];
  const actions: string[] = [];
  const data: string[] = [];
  const options: UssdOption[] = [];
  visible.forEach((pledge, index) => {
    const key = String(index + 1);
    const name = truncate('offering', pledge.offeringName);
    actions.push(`${key} ${name}`);
    data.push(`${money(pledge.amountMinor, pledge.currency)} ${shortDate(pledge.expectedOn)}`);
    options.push({ key, label: name });
  });
  return fittedScreen('pledges.list', context, session, {
    head,
    actions,
    data,
    options,
    more,
  });
}

function renderedPledgeDetail(context: UssdContext, session: UssdSessionInfo): Rendered {
  const pledge = context.selectedPledge;
  const head = [...noticeLines(context)];
  if (pledge) {
    head.push(
      `${truncate('offering', pledge.offeringName)} ${SEPARATOR} ${money(pledge.amountMinor, pledge.currency)}`,
      `By ${shortDate(pledge.expectedOn)}`,
    );
    if (pledge.officerName) head.push(`Follow-up: ${truncate('member', pledge.officerName)}`);
  }
  return fittedScreen('pledges.detail', context, session, {
    head,
    actions: [`1 ${t('action.pay_now')}`, `2 ${t('notifications.reminders')}`],
    data: [],
    options: [
      { key: '1', label: t('action.pay_now') },
      { key: '2', label: t('notifications.reminders') },
    ],
  });
}

function activityWhenLine(activity: UssdActivity | undefined): string {
  return `${shortDate(activity?.sessionDate ?? '')}${
    activity?.startTime ? `${SEPARATOR}${activity.startTime}` : ''
  }`;
}

function renderedActivityDetail(context: UssdContext, session: UssdSessionInfo): Rendered {
  const activity = context.activity;
  const nonAttended = activity?.eventType === 'non_attended';
  const head = [
    ...noticeLines(context),
    truncate('event', activity?.name ?? ''),
    activityWhenLine(activity),
  ];
  if (activity?.venue) head.push(truncate('event', activity.venue));
  head.push('');
  const actions: string[] = [];
  const options: UssdOption[] = [];
  const media = context.activityMedia ?? [];
  if (nonAttended) {
    // Reminder grill Q5: non-attended detail drops Attendance summary and keeps
    // Give and Reminders. Media follows at 4 when the occurrence has items.
    if (activity?.hasOffering) {
      actions.push(`2 ${full('activities.give')}`);
      options.push({ key: '2', label: full('activities.give') });
    }
    if (session.member) {
      actions.push(`3 ${t('notifications.reminders')}`);
      options.push({ key: '3', label: t('notifications.reminders') });
    }
    if (media.length > 0) {
      actions.push(`4 ${t('activities.media')}`);
      options.push({ key: '4', label: t('activities.media') });
    }
  } else {
    actions.push(`1 ${full('activities.summary')}`);
    options.push({ key: '1', label: full('activities.summary') });
    actions.push(`2 ${full('activities.give')}`);
    options.push({ key: '2', label: full('activities.give') });
    if (media.length > 0) {
      actions.push(`3 ${t('activities.media')}`);
      options.push({ key: '3', label: t('activities.media') });
    }
  }
  return fittedScreen('activities.event', context, session, {
    head,
    actions,
    data: [],
    options,
    main: false,
  });
}

function mediaTypeLabel(kind: UssdOccurrenceMedia['kind']): string {
  return kind === 'pdf' ? t('activities.media_pdf') : t('activities.media_link');
}

/**
 * Fit the media items to the frame without ever cutting a URL. Titles shrink
 * first; when a full shortened link genuinely cannot fit, that item falls back
 * to the glossary's "Link sent by SMS" / "Link by SMS" copy.
 */
function mediaItemLines(
  head: readonly string[],
  nav: readonly string[],
  items: readonly UssdOccurrenceMedia[],
  budget: number,
  fallbackKey: GlossaryKey = 'activities.media_link_sms',
): string[] {
  const titles = items.map((item) => truncateTo(item.title, 24));
  const useLink = items.map(() => true);
  const lines = (): string[] => {
    const out: string[] = [];
    items.forEach((item, index) => {
      out.push(titles[index]!);
      const type = mediaTypeLabel(item.kind);
      const link = useLink[index] && item.shortPath ? item.shortPath : t(fallbackKey);
      out.push(`${type}${SEPARATOR}${link}`);
    });
    return out;
  };
  const fits = (): boolean => [...head, ...lines(), ...nav].join('\n').length <= budget;
  let guard = 0;
  while (!fits() && guard < 200) {
    guard += 1;
    let longestTitle = -1;
    let longestLength = 0;
    titles.forEach((title, index) => {
      if (title.length > longestLength) {
        longestTitle = index;
        longestLength = title.length;
      }
    });
    if (longestLength > 4) {
      titles[longestTitle!] = truncateTo(titles[longestTitle!]!, longestLength - 1);
      continue;
    }
    let linkIndex = -1;
    let longestLink = 0;
    items.forEach((item, index) => {
      if (useLink[index] && item.shortPath && item.shortPath.length > longestLink) {
        longestLink = item.shortPath.length;
        linkIndex = index;
      }
    });
    if (linkIndex >= 0) {
      useLink[linkIndex] = false;
      continue;
    }
    break;
  }
  return lines();
}

function renderedActivitiesMedia(context: UssdContext, session: UssdSessionInfo): Rendered {
  const activity = context.activity;
  const all = context.activityMedia ?? [];
  const budget = screenBudget(session);
  const size = mediaPageSize(session);
  const pageCount = Math.max(1, Math.ceil(all.length / size));
  const page = Math.min(context.mediaPage ?? 0, pageCount - 1);
  const visible = all.slice(page * size, (page + 1) * size);
  const more = all.length > (page + 1) * size;
  const head = [
    ...noticeLines(context),
    `${t('activities.media')}${SEPARATOR}${truncate('event', activity?.name ?? '')}`,
    activityWhenLine(activity),
  ];
  // Nalo 120 drops the venue line so the first item's link stays on the page.
  if (budget > 120 && activity?.venue) head.push(truncate('event', activity.venue));
  head.push('');
  const nav = navLines('activities.media', context, more, false);
  const itemLines = mediaItemLines(head, nav.lines, visible, budget);
  return screen('activities.media', context, [...head, ...itemLines, ...nav.lines], nav.options);
}

/** `9 Nov 2026 - 09:00` in the occurrence's own date/time, no timezone shift. */
function occurrenceWhenLine(date: string, startTime: string | null | undefined): string {
  return `${shortDate(date)}${startTime ? `${SEPARATOR}${startTime}` : ''}`;
}

/** `Events - Today`, `Events - This week` or `Events - 9 Nov 2026` on the wire. */
function eventsHeading(state: 'activities' | 'activities.week', context: UssdContext): string {
  const qualifier =
    state === 'activities.week'
      ? t('activities.this_week')
      : (context.activitiesDate ?? todayIso()) === todayIso()
        ? t('activities.today')
        : shortDate(context.activitiesDate ?? todayIso());
  return `${t('menu.activities')}${SEPARATOR}${qualifier}`;
}

function renderedAccessEvent(context: UssdContext, session: UssdSessionInfo): Rendered {
  const verified = context.accessVerified;
  const head = [
    ...noticeLines(context),
    t('menu.event_access'),
    truncate('event', verified?.eventName ?? ''),
    occurrenceWhenLine(verified?.occurrenceDate ?? '', verified?.startTime),
  ];
  // Nalo 120 drops the venue line so the actions and empty copy stay on the page.
  if (screenBudget(session) > 120 && verified?.venue) {
    head.push(truncate('event', verified.venue));
  }
  head.push('');
  const subActivities = verified?.subActivities ?? [];
  const media = verified?.media ?? [];
  const actions: string[] = [];
  const options: UssdOption[] = [];
  if (subActivities.length > 0) {
    actions.push(`1 ${t('access.activities')}`);
    options.push({ key: '1', label: t('access.activities') });
  }
  if (media.length > 0) {
    actions.push(`2 ${t('activities.media')}`);
    options.push({ key: '2', label: t('activities.media') });
  }
  if (subActivities.length === 0 && media.length === 0) {
    // Signed mock 67 draws the full honest copy on the empty hub.
    actions.push(full('access.empty'));
  }
  return fittedScreen('access.event', context, session, { head, actions, data: [], options });
}

function renderedAccessActivities(context: UssdContext, session: UssdSessionInfo): Rendered {
  const verified = context.accessVerified;
  const all = verified?.subActivities ?? [];
  const size = mediaPageSize(session);
  const pageCount = Math.max(1, Math.ceil(all.length / size));
  const page = Math.min(context.accessPage ?? 0, pageCount - 1);
  const visible = all.slice(page * size, (page + 1) * size);
  const more = all.length > (page + 1) * size;
  const head = [
    ...noticeLines(context),
    t('access.activities'),
    truncate('event', verified?.eventName ?? ''),
    occurrenceWhenLine(verified?.occurrenceDate ?? '', verified?.startTime),
    '',
  ];
  const rows = visible.map((sub) => {
    const range = sub.endTime ? `${sub.startTime}-${sub.endTime}` : sub.startTime;
    return `${truncate('event', sub.name)} ${range}`;
  });
  return fittedScreen('access.activities', context, session, {
    head,
    actions: [],
    data: rows,
    options: [],
    more,
  });
}

function renderedAccessMedia(context: UssdContext, session: UssdSessionInfo): Rendered {
  const verified = context.accessVerified;
  const all = verified?.media ?? [];
  const budget = screenBudget(session);
  const size = mediaPageSize(session);
  const pageCount = Math.max(1, Math.ceil(all.length / size));
  const page = Math.min(context.accessPage ?? 0, pageCount - 1);
  const visible = all.slice(page * size, (page + 1) * size);
  const more = all.length > (page + 1) * size;
  const head = [
    ...noticeLines(context),
    `${t('activities.media')}${SEPARATOR}${truncate('event', verified?.eventName ?? '')}`,
    occurrenceWhenLine(verified?.occurrenceDate ?? '', verified?.startTime),
  ];
  if (budget > 120 && verified?.venue) head.push(truncate('event', verified.venue));
  head.push('');
  const nav = navLines('access.media', context, more, true);
  const itemLines = mediaItemLines(head, nav.lines, visible, budget, 'access.link_fallback');
  return screen('access.media', context, [...head, ...itemLines, ...nav.lines], nav.options);
}

function renderedPledgeConfirmOne(context: UssdContext, session: UssdSessionInfo): Rendered {
  const pledge = context.selectedPledge;
  const head = [
    ...noticeLines(context),
    t('action.pay'),
    truncate('offering', pledge?.offeringName ?? ''),
    money(pledge?.amountMinor ?? 0, pledge?.currency),
    `${t('prompt.expected_date')} ${shortDate(pledge?.expectedOn ?? '')}`,
  ];
  return fittedScreen('pledges.confirm', context, session, {
    head,
    actions: [`1 ${t('action.pay')}`],
    data: [],
    options: [{ key: '1', label: t('action.pay') }],
  });
}

function renderedPayments(context: UssdContext, session: UssdSessionInfo): Rendered {
  const summary = context.summary;
  const currency = summary?.currency ?? 'GHS';
  const head = [...noticeLines(context)];
  const data: string[] = [];
  if (summary) {
    data.push(
      `${t('label.week')} ${money(summary.week.paidMinor, currency)}`,
      `${t('label.quarter')} ${money(summary.quarter.paidMinor, currency)}`,
      `${t('label.year')} ${money(summary.year.paidMinor, currency)}`,
    );
    for (const event of summary.topEvents) {
      data.push(`${truncate('event', event.name)} ${money(event.paidMinor, currency)}`);
    }
  }
  return fittedScreen('payments.summary', context, session, { head, actions: [], data });
}

/** Spouse renders Husband/Wife from the policyholder's gender; other types stay as named. */
function welfareRelationshipLabel(
  relationship: string | null,
  policyholder: UssdWelfareService['policyholder'],
): string | null {
  if (!relationship) return null;
  if (relationship === 'spouse') {
    if (policyholder?.gender === 'female') return t('label.spouse_wife');
    if (policyholder?.gender === 'male') return t('label.spouse_husband');
    return 'Spouse';
  }
  return relationship.charAt(0).toUpperCase() + relationship.slice(1);
}

function welfareCoverLabel(covers: 'individual' | 'household'): string {
  return covers === 'household' ? 'Household' : 'Individual';
}

function renderedWelfareList(context: UssdContext, session: UssdSessionInfo): Rendered {
  const page = context.welfarePage ?? 0;
  const all = context.welfareProducts ?? [];
  const visible = all.slice(
    page * WELFARE_PRODUCT_PAGE_SIZE,
    (page + 1) * WELFARE_PRODUCT_PAGE_SIZE,
  );
  const more = all.length > (page + 1) * WELFARE_PRODUCT_PAGE_SIZE;
  const head = [...noticeLines(context), t('menu.welfare')];
  const actions: string[] = [];
  const data: string[] = [];
  const options: UssdOption[] = [];
  const subscribeOpen = screenIsOpen(session, 'welfare.product');
  if (all.length === 0) {
    data.push(t('welfare.not_eligible'));
  } else if (subscribeOpen) {
    visible.forEach((product, index) => {
      const key = String(index + 1);
      const name = truncate('offering', product.name);
      actions.push(`${key} ${name}`);
      options.push({ key, label: name });
    });
  }
  if (more) {
    actions.push(`0 ${t('nav.more')}`);
    options.push({ key: '0', label: t('nav.more') });
  }
  if (screenIsOpen(session, 'welfare.my_services')) {
    actions.push(`8 ${t('welfare.my_services')}`);
    options.push({ key: '8', label: t('welfare.my_services') });
  }
  return fittedScreen('welfare.list', context, session, {
    head,
    actions,
    data,
    options,
  });
}

function renderedWelfareProduct(context: UssdContext, session: UssdSessionInfo): Rendered {
  const product = context.welfareProduct;
  const head = [
    ...noticeLines(context),
    truncate('event', product?.name ?? ''),
    `${t('welfare.premium')} ${money(product?.premiumMinor ?? 0, product?.currency)}`,
    `${t('welfare.cover')} ${welfareCoverLabel(product?.covers ?? 'individual')}${SEPARATOR}${
      product?.periodMonths ?? 1
    } ${t('label.month')}`,
  ];
  return fittedScreen('welfare.product', context, session, {
    head,
    actions: [`1 ${t('welfare.subscribe')}`],
    data: [],
    options: [{ key: '1', label: t('welfare.subscribe') }],
  });
}

function renderedWelfareDependents(context: UssdContext, session: UssdSessionInfo): Rendered {
  const phase = context.welfareDependentsPhase ?? 'none';
  const head = [...noticeLines(context), t('welfare.cover_dependents')];
  const data: string[] = [];
  const actions: string[] = [];
  const options: UssdOption[] = [];
  if (phase === 'none') {
    head.push(t('welfare.no_dependents'));
    actions.push(`1 ${t('welfare.subscribe')}`);
    options.push({ key: '1', label: t('welfare.subscribe') });
  } else if (phase === 'ask') {
    actions.push(`1 ${t('action.yes')}`, `2 ${t('action.no')}`);
    options.push({ key: '1', label: t('action.yes') }, { key: '2', label: t('action.no') });
  } else {
    (context.welfareDependents ?? []).forEach((dependent, index) => {
      const key = String(index + 1);
      const name = truncate('member', dependent.name);
      actions.push(`${key} ${name}`);
      options.push({ key, label: name });
    });
  }
  return fittedScreen('welfare.dependents', context, session, {
    head,
    actions,
    data,
    options,
  });
}

function renderedWelfareConfirm(context: UssdContext, session: UssdSessionInfo): Rendered {
  const product = context.welfareProduct;
  const selected = context.welfareSelectedDependents ?? [];
  // §24d: the product and its premium are the confirm screen's protected
  // subject, so they travel in `head` and are never trimmed. This full subject
  // fits 120; one that did not would be the design defect the guard reports,
  // not a second compact form.
  const head = [
    ...noticeLines(context),
    t('welfare.subscribe'),
    truncate('offering', product?.name ?? ''),
    `${t('welfare.premium')} ${money(product?.premiumMinor ?? 0, product?.currency)}`,
    `${t('welfare.cover')} ${welfareCoverLabel(product?.covers ?? 'individual')}${
      selected.length > 0 ? ` (${selected.length})` : ''
    }`,
  ];
  return fittedScreen('welfare.confirm', context, session, {
    head,
    actions: [`1 ${t('action.accept')}`, `2 ${t('action.change')}`],
    data: [],
    options: [
      { key: '1', label: t('action.accept') },
      { key: '2', label: t('action.change') },
    ],
  });
}

function renderedWelfareDone(context: UssdContext): Rendered {
  const subscription = context.welfareSubscription;
  const payer =
    subscription?.paidBy === 'church' ? t('welfare.paid_by_church') : t('welfare.payer_member');
  const lines = [
    ...noticeLines(context),
    t('welfare.subscribe'),
    `${t('label.reference')} ${truncate('reference', subscription?.id ?? '')}`,
    payer,
  ];
  return screen('welfare.done', context, lines, [], true);
}

function welfareServicePageSize(_services: UssdWelfareService[], session: UssdSessionInfo): number {
  const declared = Math.max(1, session.pageSize?.events ?? 3);
  return Math.min(WELFARE_SERVICE_PAGE_SIZE, declared);
}

function renderedWelfareServices(context: UssdContext, session: UssdSessionInfo): Rendered {
  const all = context.welfareServices ?? [];
  const size = welfareServicePageSize(all, session);
  const page = context.welfareServicesPage ?? 0;
  const visible = all.slice(page * size, (page + 1) * size);
  const more = all.length > (page + 1) * size;
  const head = [...noticeLines(context), t('welfare.my_services')];
  const data: string[] = [];
  if (all.length === 0) {
    data.push(t('welfare.no_services'));
  }
  for (const [index, service] of visible.entries()) {
    const relationship =
      service.source === 'inherited'
        ? welfareRelationshipLabel(service.relationship, service.policyholder)
        : null;
    const status = service.status === 'expired' ? ` ${t('welfare.expired')}` : '';
    data.push(
      `${index + 1} ${truncate('offering', service.name)}${
        relationship ? ` (${relationship})` : ''
      }${status}`,
    );
    if (service.source === 'inherited' && service.policyholder) {
      data.push(
        identityLabel(
          truncate('member', service.policyholder.name),
          service.policyholder.gender,
          service.policyholder.age,
        ),
      );
    }
    const payer =
      service.paidBy === 'church'
        ? t('welfare.paid_by_church')
        : service.paidBy === 'member'
          ? t('welfare.payer_member')
          : '';
    const until = service.periodEnd ? shortDate(service.periodEnd) : '-';
    data.push(`${payer ? `${payer}${SEPARATOR}` : ''}${t('welfare.until')} ${until}`);
    data.push(
      `${t('welfare.claimed')} ${money(service.claimedTotalMinor, service.currency ?? 'GHS')}`,
    );
  }
  return fittedScreen('welfare.services', context, session, {
    head,
    actions: [],
    data,
    more,
  });
}

// -- N-11: the notification screens ------------------------------------------

/** The channel declares the inbox rows; the reference is three, Nalo two. */
function notificationPageSize(session: UssdSessionInfo): number {
  return Math.max(1, session.pageSize?.notifications ?? 3);
}

/** The signed inbox is the 120-safe shape at both budgets: two rows, older behind 0 More. */
function inboxPageSize(session: UssdSessionInfo): number {
  return Math.min(2, notificationPageSize(session));
}

function blockedOf(session: UssdSessionInfo): ReadonlySet<UssdScreenKey> {
  return new Set(session.blockedScreens ?? []);
}

function screenIsOpen(session: UssdSessionInfo, key: UssdScreenKey): boolean {
  return !blockedOf(session).has(key);
}

function domainIsVisible(session: UssdSessionInfo, domain: UssdDomainKey): boolean {
  return domainState(domain, blockedOf(session)) !== 'blocked';
}

function channelLabel(channel: 'email' | 'whatsapp' | 'sms' | null | undefined): string {
  if (channel === 'email') return t('notifications.channel_email');
  if (channel === 'whatsapp') return t('notifications.channel_whatsapp');
  return t('notifications.channel_sms');
}

/**
 * The join between a mute's scope and its narrowing (N-11). The scope segment
 * reads `<scope> - reminders`, so the narrowing is set apart from the scope by
 * the frame's own separator: the spec's middle dot is not a basic GSM-7
 * character, and the handset's budget test refuses a screen that carries one.
 */
const NARROWING_SEPARATOR = SEPARATOR;

/**
 * The narrowing a muted item names (N-10, N-11): the kinds a narrowed event
 * mute covers, in the canonical order. An empty narrowing is a whole-event
 * mute and names nothing.
 */
function muteNarrowingLabel(kinds: readonly string[] | null | undefined): string {
  if (!kinds || kinds.length === 0) return '';
  const labels: string[] = [];
  for (const kind of kinds) {
    if (kind === 'announce') labels.push(t('notifications.narrow_announce'));
    else if (kind === 'reminder') labels.push(t('notifications.narrow_reminder'));
    else if (kind === 'starts') labels.push(t('notifications.narrow_starts'));
    else if (kind === 'last') labels.push(t('notifications.narrow_last'));
  }
  return labels.join(', ');
}

/** The instant the drawer dates a message by: its due instant, else its creation. */
function messageDate(message: NotificationInboxMessage): string {
  return compactDate(message.sentAt ?? message.createdAt);
}

function messageTitle(message: NotificationInboxMessage): string {
  return truncate('event', message.eventName ?? message.title);
}

/**
 * The inbox row's event-name width is the frame's, not a constant (Q3): 24 at
 * the 182 reference, where three rows fit, and 18 at Nalo's 120, where two rows
 * plus the footer otherwise overflow. It reads the same per-message cap the
 * machine lays every screen out to, so a frame that declares 150 narrows too.
 */
function messageRowWidth(session: UssdSessionInfo): number {
  // The fixed `7 Upcoming` action spends about two characters per row at 120.
  return screenBudget(session) >= 182 ? 24 : 16;
}

/** `truncate` with a caller-chosen width, for the one dynamic width that is not fixed. */
function truncateTo(value: string, width: number): string {
  const text = toGsm7(value);
  if (text.length <= width) return text;
  return `${text.slice(0, Math.max(0, width - 3))}...`;
}

function messageRowName(message: NotificationInboxMessage, session: UssdSessionInfo): string {
  return truncateTo(message.eventName ?? message.title, messageRowWidth(session));
}

/**
 * Pack one message body into screens that reserve the head and the navigation
 * footer and fill the remainder word-safely (N-11). Every page but the last
 * carries `0 More`; nothing is truncated. A single word wider than the whole
 * remainder is carried to its own page rather than cut - the guard, not this
 * function, reports a screen whose protected sections cannot fit.
 */
export function packBody(
  head: readonly string[],
  body: string,
  nav: readonly string[],
  budget: number,
): string[][] {
  const more = `0 ${t('nav.more')}`;
  const text = toGsm7(body).trim();
  if (text === '') return [['']];
  const pages: string[][] = [];
  let rest = text;
  for (;;) {
    if ([...head, ...rest.split('\n'), ...nav].join('\n').length <= budget) {
      pages.push(rest.split('\n'));
      return pages;
    }
    // A page that is not the last also carries `0 More`, whose line and the
    // newlines around the content are part of the budget.
    const room = budget - [...head, more, ...nav].join('\n').length - 2;
    if (room < 1) {
      // The protected sections alone exceed the budget: one page, for the guard.
      pages.push(rest.split('\n'));
      return pages;
    }
    const cut = Math.min(room, rest.length);
    const space = Math.max(rest.lastIndexOf(' ', cut), rest.lastIndexOf('\n', cut));
    let at: number;
    if (space > 0) {
      at = space;
    } else {
      // No break before the cut: carry the whole next word (or everything left)
      // to this page rather than cutting it. A page that then overflows is the
      // design defect the guard reports.
      const nextSpace = rest.indexOf(' ', cut);
      const nextNewline = rest.indexOf('\n', cut);
      const next = [nextSpace, nextNewline].filter((index) => index >= 0);
      at = next.length > 0 ? Math.min(...next) : rest.length;
    }
    const chunk = rest.slice(0, at).trimEnd();
    rest = rest.slice(at).trimStart();
    pages.push(chunk.split('\n'));
    if (rest === '') return pages;
  }
}

function renderedNotifications(context: UssdContext, session: UssdSessionInfo): Rendered {
  const all = (context.notifications ?? []).slice(0, inboxPageSize(session));
  const pending = context.pendingCount ?? 0;
  const heading =
    pending > 0
      ? `${t('menu.notifications')}${SEPARATOR}${t('notifications.pending').replace('{n}', String(pending))}`
      : t('menu.notifications');
  const head = [...noticeLines(context), heading];
  const actions: string[] = [];
  const options: UssdOption[] = [];
  if (all.length === 0) {
    head.push(t('notifications.empty'));
  } else {
    all.forEach((message, index) => {
      const key = String(index + 1);
      const name = messageRowName(message, session);
      actions.push(`${key} ${name}${SEPARATOR}${messageDate(message)}`);
      options.push({ key, label: name });
    });
  }
  if (context.notificationCursor) {
    actions.push(`0 ${t('nav.more')}`);
    options.push({ key: '0', label: t('nav.more') });
  }
  if (screenIsOpen(session, 'notifications.upcoming')) {
    actions.push(`7 ${t('notifications.upcoming')}`);
    options.push({ key: '7', label: t('notifications.upcoming') });
  }
  if (screenIsOpen(session, 'profile.profile')) {
    actions.push(`8 ${t('menu.profile')}`);
    options.push({ key: '8', label: t('menu.profile') });
  }
  return fittedScreen('notifications', context, session, { head, actions, data: [], options });
}

const UPCOMING_NAME_WIDTH = 17;

function upcomingKindLabel(kind: UssdUpcomingRow['kind']): string {
  switch (kind) {
    case 'announce':
      return t('notifications.kind_announce');
    case 'reminder':
      return t('notifications.kind_reminder');
    case 'starts':
      return t('notifications.kind_starts');
    case 'last':
      return t('notifications.kind_last');
    case 'change':
      return t('notifications.kind_change');
    case 'occurrence_opened':
    case 'activity_start':
      return t('notifications.kind_starts');
    case 'media_posted':
      return t('notifications.kind_announce');
  }
}

const UPCOMING_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** `12 Jan` from a UTC calendar date: the signed Upcoming row carries no year. */
function upcomingDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const month = Number(match[2]);
  return `${Number(match[3])} ${UPCOMING_MONTHS[month - 1] ?? match[2]}`;
}

function renderedUpcoming(context: UssdContext, session: UssdSessionInfo): Rendered {
  const all = context.upcoming ?? [];
  const size = notificationPageSize(session);
  const page = context.upcomingPage ?? 0;
  const visible = all.slice(page * size, (page + 1) * size);
  const more = all.length > (page + 1) * size;
  const head = [...noticeLines(context), t('notifications.upcoming')];
  const data: string[] = [];
  if (all.length === 0) {
    data.push(t('notifications.nothing_upcoming'));
  } else {
    for (const row of visible) {
      data.push(
        `${truncateTo(row.eventName, UPCOMING_NAME_WIDTH)}${SEPARATOR}${upcomingKindLabel(row.kind)}${SEPARATOR}${upcomingDate(row.date)}`,
      );
    }
  }
  return fittedScreen('notifications.upcoming', context, session, {
    head,
    actions: [],
    data,
    more,
  });
}

function renderedNotificationItem(context: UssdContext, session: UssdSessionInfo): Rendered {
  const message = context.selectedMessage;
  const head = [...noticeLines(context)];
  if (message) {
    head.push(messageTitle(message));
    // A system message's summary carries no event date, matching its body (N-11).
    if (message.kind !== 'system') head.push(messageDate(message));
  }
  const actions: string[] = [`1 ${t('notifications.open')}`];
  const options: UssdOption[] = [{ key: '1', label: t('notifications.open') }];
  // A system message has no event and no period, so it never offers a mute
  // (N-11); `3` appears only when the event carries a live period. A reminder
  // renders like an event row (member-notifications spec Q18).
  if (message?.kind === 'event' || message?.kind === 'reminder') {
    actions.push(`2 ${t('notifications.mute_event')}`);
    options.push({ key: '2', label: t('notifications.mute_event') });
    if (context.notificationPeriod) {
      actions.push(`3 ${t('notifications.mute_period')}`);
      options.push({ key: '3', label: t('notifications.mute_period') });
    }
  }
  // `4 Mark read` shows only while the message is pending (FR-24).
  if (message && message.readAt === null) {
    actions.push(`4 ${t('notifications.mark_read')}`);
    options.push({ key: '4', label: t('notifications.mark_read') });
  }
  return fittedScreen('notifications.item', context, session, { head, actions, data: [], options });
}

function bodyHead(context: UssdContext): string[] {
  const message = context.selectedMessage;
  const head = [...noticeLines(context)];
  if (message) head.push(messageTitle(message));
  // A system message's body has no event date (N-11).
  if (message && message.kind !== 'system') head.push(messageDate(message));
  return head;
}

function bodyPages(context: UssdContext, session: UssdSessionInfo): string[][] {
  const nav = navLines('notifications.body', context, false);
  return packBody(
    bodyHead(context),
    context.selectedMessage?.bodyText ?? '',
    nav.lines,
    screenBudget(session),
  );
}

function renderedNotificationBody(context: UssdContext, session: UssdSessionInfo): Rendered {
  const head = bodyHead(context);
  const pages = bodyPages(context, session);
  const page = Math.min(context.bodyPage ?? 0, pages.length - 1);
  const more = page < pages.length - 1;
  const nav = navLines('notifications.body', context, false);
  const lines = [
    ...head,
    ...(pages[page] ?? []),
    ...(more ? [`0 ${t('nav.more')}`] : []),
    ...nav.lines,
  ];
  const options: UssdOption[] = [
    ...(more ? [{ key: '0', label: t('nav.more') }] : []),
    ...nav.options,
  ];
  return screen('notifications.body', context, lines, options);
}

function renderedNotificationDuration(context: UssdContext, session: UssdSessionInfo): Rendered {
  const head = [...noticeLines(context), t('notifications.duration')];
  const entries: Array<[string, GlossaryKey]> = [
    ['1', 'notifications.duration_30'],
    ['2', 'notifications.duration_90'],
    ['3', 'notifications.duration_365'],
  ];
  const actions = entries.map(([key, label]) => `${key} ${t(label)}`);
  const options = entries.map(([key, label]) => ({ key, label: t(label) }));
  return fittedScreen('notifications.duration', context, session, {
    head,
    actions,
    data: [],
    options,
  });
}

function renderedNotificationMuted(context: UssdContext, session: UssdSessionInfo): Rendered {
  const row = context.selectedPreference;
  const head = [...noticeLines(context)];
  if (row) {
    head.push(
      `${t('notifications.muted_until')} ${compactDate(row.expiresAt)}`,
      truncate('event', row.scope ?? ''),
    );
  }
  return fittedScreen('notifications.muted', context, session, { head, actions: [], data: [] });
}

function renderedNotificationSettings(context: UssdContext, session: UssdSessionInfo): Rendered {
  const head = [...noticeLines(context), t('notifications.settings')];
  const entries: Array<[string, string]> = [
    ['1', t('notifications.muted_items')],
    ['2', t('notifications.blocked')],
  ];
  return fittedScreen('notifications.settings', context, session, {
    head,
    actions: entries.map(([key, label]) => `${key} ${label}`),
    data: [],
    options: entries.map(([key, label]) => ({ key, label })),
  });
}

function renderedNotificationMutedItems(context: UssdContext, session: UssdSessionInfo): Rendered {
  const all = context.mutes ?? [];
  const size = notificationPageSize(session);
  const page = context.notificationPage ?? 0;
  const visible = all.slice(page * size, (page + 1) * size);
  const more = all.length > (page + 1) * size;
  const head = [...noticeLines(context), t('notifications.muted_items')];
  const data: string[] = all.length === 0 ? [t('notifications.no_mutes')] : [];
  const actions: string[] = [];
  const options: UssdOption[] = [];
  visible.forEach((row, index) => {
    const key = String(index + 1);
    // A narrowed mute names its narrowing beside the scope (N-11): the scope
    // segment reads `<scope> - reminders`, and the end date follows as it does
    // for every other mute.
    const scope = truncate('event', row.scope ?? '');
    const narrowing = muteNarrowingLabel(row.kinds);
    const label = narrowing ? `${scope}${NARROWING_SEPARATOR}${narrowing}` : scope;
    actions.push(`${key} ${label}${SEPARATOR}${compactDate(row.expiresAt)}`);
    options.push({ key, label });
  });
  return fittedScreen('notifications.muted_items', context, session, {
    head,
    actions,
    data,
    options,
    more,
  });
}

function renderedNotificationMute(context: UssdContext, session: UssdSessionInfo): Rendered {
  const row = context.selectedPreference;
  const head = [...noticeLines(context)];
  if (row) {
    // The narrowing rides with the scope here too, so the member reads which
    // kinds the lift would restore (N-11).
    const scope = truncate('event', row.scope ?? '');
    const narrowing = muteNarrowingLabel(row.kinds);
    head.push(
      `${t('notifications.muted_until')} ${compactDate(row.expiresAt)}`,
      narrowing ? `${scope}${NARROWING_SEPARATOR}${narrowing}` : scope,
    );
  }
  return fittedScreen('notifications.mute', context, session, {
    head,
    actions: [`1 ${t('notifications.unmute')}`],
    data: [],
    options: [{ key: '1', label: t('notifications.unmute') }],
  });
}

function renderedNotificationBlocked(context: UssdContext, session: UssdSessionInfo): Rendered {
  const all = context.blocks ?? [];
  const size = notificationPageSize(session);
  const page = context.notificationPage ?? 0;
  const visible = all.slice(page * size, (page + 1) * size);
  const more = all.length > (page + 1) * size;
  const head = [...noticeLines(context), t('notifications.blocked')];
  const data: string[] = all.length === 0 ? [t('notifications.no_blocks')] : [];
  const actions: string[] = [`1 ${t('notifications.add_block')}`];
  const options: UssdOption[] = [{ key: '1', label: t('notifications.add_block') }];
  // The blocks number from 2, so every row is selectable under `1 Add a block`.
  visible.forEach((row, index) => {
    const key = String(index + 2);
    const label = channelLabel(row.channel);
    actions.push(`${key} ${label}${SEPARATOR}${t('welfare.until')} ${compactDate(row.expiresAt)}`);
    options.push({ key, label });
  });
  return fittedScreen('notifications.blocked', context, session, {
    head,
    actions,
    data,
    options,
    more,
  });
}

function renderedNotificationBlockChannel(
  context: UssdContext,
  session: UssdSessionInfo,
): Rendered {
  const entries: Array<[string, GlossaryKey]> = [
    ['1', 'notifications.channel_email'],
    ['2', 'notifications.channel_whatsapp'],
    ['3', 'notifications.channel_sms'],
  ];
  return fittedScreen('notifications.block_channel', context, session, {
    head: [...noticeLines(context), t('notifications.block')],
    actions: entries.map(([key, label]) => `${key} ${t(label)}`),
    data: [],
    options: entries.map(([key, label]) => ({ key, label: t(label) })),
  });
}

function renderedNotificationBlockDone(context: UssdContext, session: UssdSessionInfo): Rendered {
  const row = context.selectedPreference;
  const head = [...noticeLines(context)];
  if (row) {
    head.push(
      channelLabel(row.channel),
      `${t('notifications.block_confirm')} ${shortDate(row.expiresAt.slice(0, 10))}`,
      t('notifications.inbox_still'),
    );
  }
  return fittedScreen('notifications.block_done', context, session, {
    head,
    actions: [],
    data: [],
  });
}

function renderedNotificationBlock(context: UssdContext, session: UssdSessionInfo): Rendered {
  const row = context.selectedPreference;
  const head = [...noticeLines(context)];
  if (row) {
    head.push(channelLabel(row.channel), `${t('welfare.until')} ${compactDate(row.expiresAt)}`);
  }
  return fittedScreen('notifications.block', context, session, {
    head,
    actions: [`1 ${t('notifications.unblock')}`],
    data: [],
    options: [{ key: '1', label: t('notifications.unblock') }],
  });
}

function reminderChannelLabel(channel: 'email' | 'sms' | 'whatsapp' | null | undefined): string {
  if (channel === 'email') return t('notifications.channel_email');
  if (channel === 'whatsapp') return t('notifications.channel_whatsapp');
  return t('notifications.channel_sms');
}

function reminderRowLine(key: string, row: UssdReminder, session: UssdSessionInfo): string {
  void session;
  return `${key} ${shortDate(row.scheduledFor)}${SEPARATOR}${reminderChannelLabel(row.channel)}`;
}

function renderedReminderList(
  state: 'notifications.event_reminders' | 'notifications.pledge_reminders',
  context: UssdContext,
  session: UssdSessionInfo,
): Rendered {
  const all = context.reminders ?? [];
  const size = notificationPageSize(session);
  const page = context.notificationPage ?? 0;
  const visible = all.slice(page * size, (page + 1) * size);
  const more = all.length > (page + 1) * size;
  const event = context.selectedEventReminderContext;
  const pledge = context.selectedPledge;
  const head = [...noticeLines(context)];
  if (state === 'notifications.pledge_reminders') {
    head.push(t('reminders.pledge_title'));
    if (pledge) {
      head.push(
        `${truncate('offering', pledge.offeringName)} ${SEPARATOR} ${money(pledge.amountMinor, pledge.currency)}`,
        `${t('reminders.due')} ${shortDate(pledge.expectedOn)}`,
      );
    }
  } else {
    head.push(t('notifications.reminders'));
    if (event)
      head.push(
        `${truncate('event', event.name)} ${SEPARATOR} ${compactDate(new Date().toISOString())}`,
      );
  }
  const data: string[] = all.length === 0 ? [t('notifications.no_reminders')] : [];
  const actions: string[] = [];
  const options: UssdOption[] = [];
  if (all.length > 0) data.push(t('reminders.your'));
  visible.forEach((row, index) => {
    const key = String(index + 1);
    const label = reminderRowLine(key, row, session);
    actions.push(label);
    options.push({ key, label: `${shortDate(row.scheduledFor)}` });
  });
  actions.push(`4 ${t('reminders.add_title')}`);
  options.push({ key: '4', label: t('reminders.add_title') });
  actions.push(`5 ${t('notifications.quiet')}`);
  options.push({ key: '5', label: t('notifications.quiet') });
  if (state === 'notifications.event_reminders') {
    if (context.eventMuteUntil) {
      actions.push(`6 ${t('reminders.notices_off')} ${compactDate(context.eventMuteUntil)}`);
    } else {
      actions.push(`6 ${t('reminders.mute_event')}`);
      options.push({ key: '6', label: t('reminders.mute_event') });
    }
  }
  return fittedScreen(state, context, session, { head, actions, data, options, more });
}

function renderedMemberDateReminders(context: UssdContext, session: UssdSessionInfo): Rendered {
  const event = context.selectedEventReminderContext;
  const member = session.member;
  const name = member ? [member.firstName, member.lastName].filter(Boolean).join(' ') : '';
  const head = [...noticeLines(context), t('notifications.reminders')];
  if (event)
    head.push(
      `${truncate('event', event.name)}${name ? ` ${SEPARATOR} ${truncate('member', name)}` : ''}`,
    );
  head.push(t('reminders.your_notices'));
  const data: string[] = [];
  for (const notice of context.memberDateNotices ?? []) {
    data.push(`${notice.kind} ${shortDate(notice.date)} ${SEPARATOR} ${notice.time}`);
  }
  const optedOut = context.settingsView?.lifeEventOptOut === true;
  const field = context.memberDateField ?? 'dob';
  const noun = field === 'dob' ? 'birthday' : field === 'wedding_on' ? 'wedding' : 'membership';
  const label = optedOut ? `1 Receive ${noun} notices` : `1 Stop ${noun} notices`;
  return fittedScreen('notifications.member_date_reminders', context, session, {
    head,
    actions: [label],
    data,
    options: [{ key: '1', label }],
  });
}

function renderedReminder(context: UssdContext, session: UssdSessionInfo): Rendered {
  const row = context.selectedReminder;
  const head = [...noticeLines(context), t('reminders.title')];
  if (row) {
    head.push(
      `${truncate('event', row.label)} ${SEPARATOR} ${shortDate(row.scheduledFor)}`,
      `${reminderChannelLabel(row.channel)} ${SEPARATOR} ${row.status}`,
    );
  }
  return fittedScreen('notifications.reminder', context, session, {
    head,
    actions: [
      `1 ${t('notifications.move_date')}`,
      `2 ${t('notifications.change_channel')}`,
      `3 ${t('notifications.cancel')}`,
    ],
    data: [],
    options: [
      { key: '1', label: t('notifications.move_date') },
      { key: '2', label: t('notifications.change_channel') },
      { key: '3', label: t('notifications.cancel') },
    ],
  });
}

function renderedReminderAdd(context: UssdContext, session: UssdSessionInfo): Rendered {
  const draft = context.reminderDraft;
  const channels = context.reminderChannels ?? [];
  const head = [...noticeLines(context), t('reminders.add_title')];
  if (draft?.label) head.push(truncate('event', draft.label));
  if (draft?.date) head.push(`${t('reminders.date')} ${shortDate(draft.date)}`);
  else head.push(t('reminders.date_hint'));
  head.push(t('reminders.channel'));
  const actions: string[] = [];
  const options: UssdOption[] = [];
  const ordered = [...channels].sort((a, b) => {
    const rank: Record<string, number> = { sms: 0, email: 1, whatsapp: 2 };
    return (rank[a.channel] ?? 9) - (rank[b.channel] ?? 9);
  });
  ordered.forEach((entry, index) => {
    const key = String(index + 1);
    const chosen = draft?.channel === entry.channel;
    const label = `${reminderChannelLabel(entry.channel)}${chosen ? ` ${SEPARATOR} ${t('reminders.chosen')}` : ''}`;
    actions.push(`${key} ${label}`);
    options.push({ key, label: reminderChannelLabel(entry.channel) });
  });
  actions.push(`0 ${t('reminders.save')}`);
  options.push({ key: '0', label: t('reminders.save') });
  return fittedScreen('notifications.reminder_add', context, session, {
    head,
    actions,
    data: [],
    options,
  });
}

function renderedReminderDate(context: UssdContext, session: UssdSessionInfo): Rendered {
  const head = [...noticeLines(context)];
  const draft = context.reminderDraft;
  if (draft?.mode === 'move') {
    head.push(t('reminders.move_title'));
    if (draft.label) {
      head.push(
        `${truncate('event', draft.label)} ${SEPARATOR} ${shortDate(draft.scheduledFor ?? '')} ${SEPARATOR} ${reminderChannelLabel(draft.channel)}`,
      );
    }
    head.push(t('reminders.enter_new_date'), t('reminders.as_date'), t('reminders.example'));
  } else {
    head.push(t('reminders.add_title'));
    if (draft?.label) head.push(truncate('event', draft.label));
    head.push(t('reminders.date_hint'));
  }
  return fittedScreen('notifications.reminder_date', context, session, {
    head,
    actions: [],
    data: [],
  });
}

function renderedReminderChannel(context: UssdContext, session: UssdSessionInfo): Rendered {
  const channels = context.reminderChannels ?? [];
  const draft = context.reminderDraft;
  const head = [...noticeLines(context), t('notifications.change_channel')];
  if (draft?.label)
    head.push(
      `${truncate('event', draft.label)} ${SEPARATOR} ${shortDate(draft.scheduledFor ?? '')}`,
    );
  if (draft?.channel) head.push(`${reminderChannelLabel(draft.channel)} ${t('reminders.now')}`);
  if (channels.length === 0) head.push(t('notifications.no_channels'));
  const actions: string[] = [];
  const options: UssdOption[] = [];
  const ordered = [...channels].sort((a, b) => {
    const rank: Record<string, number> = { sms: 0, email: 1, whatsapp: 2 };
    return (rank[a.channel] ?? 9) - (rank[b.channel] ?? 9);
  });
  ordered.forEach((entry, index) => {
    if (draft?.mode === 'channel' && entry.channel === draft.channel) return;
    const key = String(index + 1);
    const label = reminderChannelLabel(entry.channel);
    actions.push(`${key} ${label}`);
    options.push({ key, label });
  });
  return fittedScreen('notifications.reminder_channel', context, session, {
    head,
    actions,
    data: [],
    options,
  });
}

function renderedReminderCancel(context: UssdContext, session: UssdSessionInfo): Rendered {
  const row = context.selectedReminder;
  const head = [...noticeLines(context), t('reminders.cancel_confirm')];
  if (row) {
    head.push(
      `${truncate('event', row.label)} ${SEPARATOR} ${shortDate(row.scheduledFor)} ${SEPARATOR} ${reminderChannelLabel(row.channel)}`,
    );
  }
  return fittedScreen('notifications.reminder_cancel', context, session, {
    head,
    actions: [`1 ${t('reminders.yes_cancel')}`, `2 ${t('reminders.keep_it')}`],
    data: [],
    options: [
      { key: '1', label: t('reminders.yes_cancel') },
      { key: '2', label: t('reminders.keep_it') },
    ],
  });
}

function quietValues(context: UssdContext): {
  from: string;
  hours: number;
  on: boolean;
} {
  const view = context.settingsView;
  const on = Boolean(view?.quietFrom && view?.quietHours);
  return {
    from: context.quietFromDraft ?? view?.quietFrom ?? '21:00',
    hours: context.quietHoursDraft ?? view?.quietHours ?? 3,
    on,
  };
}

function renderedQuiet(context: UssdContext, session: UssdSessionInfo): Rendered {
  const { from, hours, on } = quietValues(context);
  const head = [
    ...noticeLines(context),
    t('notifications.quiet'),
    on ? `${from} ${SEPARATOR} ${hours}h` : t('notifications.quiet_off'),
  ];
  const actions = [
    `1 From ${from}`,
    `2 For ${hours} hours (1-4)`,
    `3 ${on ? t('reminders.turn_off') : t('reminders.turn_on')}`,
  ];
  return fittedScreen('notifications.quiet', context, session, {
    head,
    actions,
    data: [],
    options: [
      { key: '1', label: `From ${from}` },
      { key: '2', label: `For ${hours} hours` },
      { key: '3', label: on ? t('reminders.turn_off') : t('reminders.turn_on') },
    ],
  });
}

function renderedQuietStart(context: UssdContext, session: UssdSessionInfo): Rendered {
  return fittedScreen('notifications.quiet_start', context, session, {
    head: [...noticeLines(context), t('notifications.quiet'), 'From HHMM'],
    actions: [],
    data: [],
  });
}

function renderedQuietHours(context: UssdContext, session: UssdSessionInfo): Rendered {
  const entries: Array<[string, GlossaryKey]> = [
    ['1', 'notifications.hour_1'],
    ['2', 'notifications.hour_2'],
    ['3', 'notifications.hour_3'],
    ['4', 'notifications.hour_4'],
  ];
  const head = [...noticeLines(context), `For ${quietValues(context).hours} hours (1-4)`];
  return fittedScreen('notifications.quiet_hours', context, session, {
    head,
    actions: entries.map(([key, label]) => `${key} ${t(label)}`),
    data: [],
    options: entries.map(([key, label]) => ({ key, label: t(label) })),
  });
}

function renderedError(context: UssdContext, session: UssdSessionInfo): Rendered {
  const done = context.terminal ?? false;
  const head = [t(context.messageKey ?? 'error.try_again')];
  // A terminal error is a done screen: its message is protected, not trimmed.
  if (done) return screen('error', context, head, [], true);
  return fittedScreen('error', context, session, { head, actions: [], data: [] });
}

function activityLine(index: number, activity: UssdActivity): string {
  const suffix = activity.headcount === undefined ? '' : ` (${activity.headcount})`;
  return `${index} ${truncate('event', activity.name)}${suffix}`;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function nextEventLine(next: { date: string; count: number }, base: string): string {
  const noun = next.count === 1 ? t('label.event') : t('label.events');
  const days = daysBetween(base, next.date);
  const when = days === 1 ? t('label.tomorrow') : t('label.in_days').replace('{n}', String(days));
  return `${next.count} ${noun} ${when}`;
}

function listActivities(
  state: 'activities' | 'activities.week',
  context: UssdContext,
  session: UssdSessionInfo,
  all: UssdActivity[],
  page: number,
  size: number,
  more: boolean,
): Rendered {
  const zero = all.length === 0;
  const heading = zero
    ? state === 'activities.week'
      ? t('activities.zero_week')
      : t('activities.zero_today')
    : eventsHeading(state, context);
  const head = [...noticeLines(context), heading];
  const actions: string[] = [];
  const options: UssdOption[] = [];

  const weekOpen = screenIsOpen(session, 'activities.week');
  const dateOpen = screenIsOpen(session, 'activities.date');
  if (zero) {
    if (state === 'activities.week') {
      if (dateOpen) {
        actions.push(`1 ${t('activities.a_date')}`);
        options.push({ key: '1', label: t('activities.a_date') });
      }
    } else {
      if (context.activitiesNext) {
        head.push(nextEventLine(context.activitiesNext, context.activitiesDate ?? todayIso()));
        actions.push(`1 ${t('action.view')}`);
        options.push({ key: '1', label: t('action.view') });
      } else {
        head.push(t('label.no_upcoming'));
      }
      if (weekOpen) {
        actions.push(`2 ${t('activities.this_week')}`);
        options.push({ key: '2', label: t('activities.this_week') });
      }
      if (dateOpen) {
        actions.push(`8 ${t('activities.a_date')}`);
        options.push({ key: '8', label: t('activities.a_date') });
      }
    }
    return fittedScreen(state, context, session, { head, actions, data: [], options });
  }

  all.slice(page * size, (page + 1) * size).forEach((activity, index) => {
    const key = String(index + 1);
    actions.push(activityLine(index + 1, activity));
    options.push({ key, label: truncate('event', activity.name) });
  });
  if ((all.length > (page + 1) * size || more) && weekOpen) {
    actions.push(`0 ${t('nav.more')}`);
    options.push({ key: '0', label: t('nav.more') });
  }
  if (state === 'activities' && dateOpen) {
    actions.push(`8 ${t('activities.a_date')}`);
    options.push({ key: '8', label: t('activities.a_date') });
  }
  return fittedScreen(state, context, session, { head, actions, data: [], options });
}

function attendanceCountLines(summary: UssdAttendance | undefined): string[] {
  const lines = [
    `${t('label.attended')} ${summary?.attended ?? 0} ${t('label.roster')} ${summary?.expected ?? 0}`,
  ];
  const events = summary?.events ?? [];
  for (const event of events.slice(0, ATTENDANCE_EVENT_LINES)) {
    lines.push(`${shortDate(event.sessionDate)} ${truncate('event', event.name)}`);
  }
  return lines;
}

function noAttendance(summary: UssdAttendance | undefined): boolean {
  return !summary || (summary.expected === 0 && summary.events.length === 0);
}

function renderedAttendance(
  context: UssdContext,
  session: UssdSessionInfo,
  withActions: boolean,
): Rendered {
  const summary = withActions
    ? (context.attendanceToday ?? context.attendanceSummary)
    : context.attendanceSummary;
  const head = [...noticeLines(context), t('menu.attendance')];
  const data: string[] = [];
  if (noAttendance(summary)) {
    data.push(t('attendance.no_data'));
  } else {
    data.push(...attendanceCountLines(summary));
  }
  const actions: string[] = [];
  const options: UssdOption[] = [];
  if (withActions) {
    for (const entry of attendanceEntries(session, context)) {
      actions.push(`${entry.key} ${t(entry.label)}`);
      options.push({ key: entry.key, label: t(entry.label) });
    }
    return fittedScreen('attendance', context, session, { head, actions, data, options });
  }
  return fittedScreen('attendance.status', context, session, { head, actions: [], data });
}

function renderedAttendancePeriod(context: UssdContext, session: UssdSessionInfo): Rendered {
  const head = [...noticeLines(context), t('attendance.period')];
  return fittedScreen('attendance.period', context, session, {
    head,
    actions: [`1 ${t('label.month')}`, `2 ${t('label.quarter')}`, `3 ${t('label.year')}`],
    data: [],
    options: [
      { key: '1', label: t('label.month') },
      { key: '2', label: t('label.quarter') },
      { key: '3', label: t('label.year') },
    ],
  });
}

function renderedAttendanceEvent(context: UssdContext, session: UssdSessionInfo): Rendered {
  const event = context.attendanceSession;
  const report = context.attendanceEvent;
  const head = [
    ...noticeLines(context),
    t('menu.attendance'),
    truncate('event', event?.name ?? ''),
    shortDate(event?.sessionDate ?? ''),
    `${t('label.attended')} ${report?.present ?? 0} ${t('label.roster')} ${report?.expected ?? 0}`,
  ];
  const member = session.member;
  if (member) {
    const label = memberName(member.firstName, member.lastName);
    head.push(
      `${truncate('member', label)}${report?.memberPresent ? ` ${t('label.attended')}` : ''}`,
    );
  }
  const actions: string[] = [];
  const options: UssdOption[] = [];
  if (!report?.memberPresent && screenIsOpen(session, 'attendance.present')) {
    actions.push(`1 ${t('attendance.present')}`);
    options.push({ key: '1', label: t('attendance.present') });
  }
  return fittedScreen('attendance.event', context, session, {
    head,
    actions,
    data: [],
    options,
  });
}

function renderedProfile(context: UssdContext, session: UssdSessionInfo): Rendered {
  const profile = context.profile;
  const head = [...noticeLines(context)];
  const data: string[] = [];
  if (profile) {
    // Identity opens the screen; the action follows it, then the data section.
    head.push(identityLabel(truncate('member', profile.name), profile.gender, profile.age));
    data.push(`${t('profile.member_no')} ${profile.memberNo}`);
    if (profile.ministries.length > 0) {
      data.push(`${t('profile.ministries')} ${truncate('member', profile.ministries.join(', '))}`);
    }
    const attendance = profile.attendance;
    if (attendance.expected === 0 && attendance.attended === 0 && !attendance.lastAttendedOn) {
      data.push(t('attendance.no_data'));
    } else {
      const status =
        attendance.status === 'regular'
          ? t('status.regular')
          : attendance.status === 'non_regular'
            ? t('status.non_regular')
            : t('status.not_enough_data');
      const date = attendance.lastAttendedOn
        ? `${SEPARATOR}${compactDate(attendance.lastAttendedOn)}`
        : '';
      data.push(`${status}${SEPARATOR}${attendance.attended} of ${attendance.expected}${date}`);
    }
    data.push(
      `${t('profile.shepherd')} ${
        profile.shepherd ? truncate('member', profile.shepherd.name) : t('profile.not_assigned')
      }`,
    );
  }
  const actions: string[] = [];
  const options: UssdOption[] = [];
  // MR-54/MR-55: the action is offered only while an owned contact is still
  // unproven and no officer confirmation is active.
  if (session.member && session.member.hasUnprovenContact && !session.member.confirmed) {
    actions.push(`1 ${full('action.verify_contact')}`);
    options.push({ key: '1', label: full('action.verify_contact') });
  }
  if (session.member && screenIsOpen(session, 'notifications.settings')) {
    actions.push(`2 ${t('profile.muted_notifications')}`);
    options.push({ key: '2', label: t('profile.muted_notifications') });
  }
  return fittedScreen('profile', context, session, { head, actions, data, options });
}

/** MR-54: the notice after a member-initiated send; it accepts no digits. */
function renderedVerifySent(context: UssdContext, session: UssdSessionInfo): Rendered {
  const head = [...noticeLines(context)];
  if (context.verification) {
    head.push(full('status.verification_sent').replace('<mask>', context.verification.masked));
  }
  return fittedScreen('verify.sent', context, session, { head, actions: [], data: [] });
}

function renderedAttendanceDone(context: UssdContext): Rendered {
  const lines = [...noticeLines(context), t('status.attendance_recorded')];
  if (context.doneKind === 'delegate') {
    lines.push(`${t('attendance.delegate')} ${truncate('member', context.doneLabel ?? '')}`);
  } else if (context.doneLabel) {
    lines.push(truncate('member', context.doneLabel));
  }
  if (context.attendanceSession) {
    lines.push(
      `${truncate('event', context.attendanceSession.name)} ${shortDate(context.attendanceSession.sessionDate)}`,
    );
  }
  return screen('attendance.done', context, lines, [], true);
}

function renderedClocking(context: UssdContext, session: UssdSessionInfo): Rendered {
  return fittedScreen('attendance.clocking', context, session, {
    head: [...noticeLines(context), t('attendance.clocking')],
    actions: [
      `1 ${t('attendance.clock_in')}`,
      `2 ${t('attendance.headcount')}`,
      `3 ${t('attendance.delegate')}`,
    ],
    data: [],
    options: [
      { key: '1', label: t('attendance.clock_in') },
      { key: '2', label: t('attendance.headcount') },
      { key: '3', label: t('attendance.delegate') },
    ],
  });
}

function renderedHeadcount(context: UssdContext, session: UssdSessionInfo): Rendered {
  const headcount = context.headcount ?? null;
  const head = [...noticeLines(context), t('attendance.headcount')];
  const data: string[] = [];
  const actions: string[] = [];
  const options: UssdOption[] = [];
  if (headcount) {
    const buckets = headcountBucketLine(headcount);
    data.push(`${headcountModeLabel(headcount.mode)}${SEPARATOR}${clockTime(headcount.asOf)}`);
    if (buckets) data.push(buckets);
    data.push(`${t('label.total')} ${headcount.total}`);
  } else {
    data.push(t('status.no_headcount'));
  }
  actions.push(`1 ${t('action.new_count')}`);
  options.push({ key: '1', label: t('action.new_count') });
  if (headcount) {
    actions.push(`2 ${t('action.correct')}`);
    options.push({ key: '2', label: t('action.correct') });
  }
  return fittedScreen('attendance.headcount', context, session, {
    head,
    actions,
    data,
    options,
  });
}

function headcountLastMode(context: UssdContext): 'adults' | 'children' {
  if (context.headcountLastMode) return context.headcountLastMode;
  return context.headcount?.mode === 'children' ? 'children' : 'adults';
}

function renderedHeadcountMode(context: UssdContext, session: UssdSessionInfo): Rendered {
  const last = headcountLastMode(context);
  const head = [
    ...noticeLines(context),
    t('attendance.headcount'),
    `${t('label.last_mode')} ${headcountModeLabel(last)}`,
  ];
  const actions: string[] = [];
  const options: UssdOption[] = [];
  HEADCOUNT_ENTRIES.forEach((entry, index) => {
    const key = String(index + 1);
    const label = t(entry.label);
    actions.push(`${key} ${label}`);
    options.push({ key, label });
  });
  return fittedScreen('attendance.headcount.mode', context, session, {
    head,
    actions,
    data: [],
    options,
  });
}

function renderedHeadcountEntry(context: UssdContext, session: UssdSessionInfo): Rendered {
  const mode = context.headcountMode ?? 'adults';
  return renderedPrompt(
    'attendance.headcount.entry',
    context,
    session,
    headcountModeLabel(mode),
    t(headcountEntry(mode).prompt),
  );
}

function renderedHeadcountConfirm(context: UssdContext, session: UssdSessionInfo): Rendered {
  const pending = context.headcountPending;
  const head = [
    ...noticeLines(context),
    t('attendance.headcount'),
    headcountModeLabel(pending?.mode ?? context.headcountMode ?? 'adults'),
  ];
  // §24d: the bucket restatement and its total are the confirm screen's
  // protected subject, so they travel in `head` and are never trimmed.
  if (pending) {
    head.push(headcountPendingLine(pending));
    const total = pending.counts.reduce((sum, count) => sum + count, 0);
    head.push(`${t('label.total')} ${total}`);
  }
  return fittedScreen('attendance.headcount.confirm', context, session, {
    head,
    actions: [`1 ${t('action.save')}`, `2 ${t('action.change')}`],
    data: [],
    options: [
      { key: '1', label: t('action.save') },
      { key: '2', label: t('action.change') },
    ],
  });
}

function renderedHeadcountDone(context: UssdContext, session: UssdSessionInfo): Rendered {
  const head = [
    ...noticeLines(context),
    t('status.headcount_recorded'),
    `${t('label.total')} ${context.headcountTotal ?? 0}`,
  ];
  return fittedScreen('attendance.headcount.done', context, session, {
    head,
    actions: [],
    data: [],
  });
}

function renderedPrompt(
  state: UssdState,
  context: UssdContext,
  session: UssdSessionInfo,
  heading: string,
  prompt: string,
): Rendered {
  const head = [...noticeLines(context), heading, prompt];
  return fittedScreen(state, context, session, { head, actions: [], data: [] });
}

function renderedRegister(
  state: 'register.code' | 'register.first' | 'register.last' | 'register.done',
  context: UssdContext,
  session: UssdSessionInfo,
): Rendered {
  if (state === 'register.done') {
    const lines = [
      ...noticeLines(context),
      t('status.registered'),
      `${t('label.reference')} ${truncate('reference', context.requestReference ?? '')}`,
    ];
    return screen(state, context, lines, [], true);
  }
  return renderedPrompt(
    state,
    context,
    session,
    t('menu.register'),
    state === 'register.code' ? t('prompt.code') : t('prompt.name'),
  );
}

const DOMAIN_MENU_KEY: Record<UssdDomainKey, GlossaryKey> = {
  offerings: 'menu.offerings',
  activities: 'menu.activities',
  attendance: 'menu.attendance',
  welfare: 'menu.welfare',
  notifications: 'menu.notifications',
  profile: 'menu.profile',
  register: 'menu.register',
};

interface MainMenuEntry {
  key: string;
  label: string;
  action: UssdDomainKey | 'exit' | 'event_access';
}

function mainMenuEntries(session: UssdSessionInfo): MainMenuEntry[] {
  const order: UssdDomainKey[] = session.anonymous
    ? ['register', 'offerings', 'activities', 'attendance']
    : ['offerings', 'activities', 'attendance', 'welfare', 'notifications', 'profile'];
  const visible = order.filter((domain) => domainIsVisible(session, domain));
  const entries: MainMenuEntry[] = visible.map((domain, index) => ({
    key: String(index + 1),
    label: t(DOMAIN_MENU_KEY[domain]),
    action: domain,
  }));
  // Q22: Event access stays on the anonymous menu always, with no global existence check.
  if (session.anonymous) {
    entries.push({
      key: String(entries.length + 1),
      label: t('menu.event_access'),
      action: 'event_access',
    });
  }
  entries.push({ key: String(entries.length + 1), label: t('menu.exit'), action: 'exit' });
  return entries;
}

/**
 * The pure screen renderer. Everything it needs is in the context; `services`
 * is part of the signature so a later state can read without widening it.
 */
export function render(
  state: UssdState,
  context: UssdContext,
  session: UssdSessionInfo,
  _services: UssdServices,
): Rendered {
  switch (state) {
    case 'main': {
      const head = [...noticeLines(context), t('nav.main')];
      const entries = mainMenuEntries(session);
      const actions = entries.map((entry) => `${entry.key} ${entry.label}`);
      return fittedScreen('main', context, session, {
        head,
        actions,
        data: [],
        options: entries.map((entry) => ({ key: entry.key, label: entry.label })),
      });
    }
    case 'offerings':
      return renderedOfferings(context, session);
    case 'offerings.name': {
      const head = [
        ...noticeLines(context),
        truncate('event', context.event?.name ?? ''),
        t('prompt.name'),
      ];
      return fittedScreen('offerings.name', context, session, { head, actions: [], data: [] });
    }
    case 'offerings.amount':
      return renderedAmount(context, session);
    case 'offerings.select':
      return renderedSelect(context, session);
    case 'offerings.split':
      return renderedSplit(context, session);
    case 'offerings.confirm':
      return renderedConfirm(context, session);
    case 'offerings.done':
      return renderedDone('offerings.done', context);
    case 'offerings.pledge_date':
      return renderedPledgeDate(context, session);
    case 'offerings.pledge_confirm':
      return renderedPledgeConfirm(context, session);
    case 'pledges.list':
      return renderedPledges(context, session);
    case 'pledges.detail':
      return renderedPledgeDetail(context, session);
    case 'pledges.confirm':
      return renderedPledgeConfirmOne(context, session);
    case 'pledges.done':
      return renderedDone('pledges.done', context);
    case 'payments.summary':
      return renderedPayments(context, session);
    case 'welfare.list':
      return renderedWelfareList(context, session);
    case 'welfare.product':
      return renderedWelfareProduct(context, session);
    case 'welfare.dependents':
      return renderedWelfareDependents(context, session);
    case 'welfare.confirm':
      return renderedWelfareConfirm(context, session);
    case 'welfare.done':
      return renderedWelfareDone(context);
    case 'welfare.services':
      return renderedWelfareServices(context, session);
    case 'activities':
      return listActivities(
        'activities',
        context,
        session,
        context.activities ?? [],
        context.activitiesPage ?? 0,
        activityPageSize(session),
        context.activitiesMore ?? false,
      );
    case 'activities.week':
      return listActivities(
        'activities.week',
        context,
        session,
        context.weekActivities ?? [],
        context.weekPage ?? 0,
        activityPageSize(session),
        (context.weekActivities ?? []).length >
          ((context.weekPage ?? 0) + 1) * activityPageSize(session),
      );
    case 'activities.date':
      return renderedPrompt(
        'activities.date',
        context,
        session,
        t('activities.a_date'),
        t('prompt.date'),
      );
    case 'activities.event':
      return renderedActivityDetail(context, session);
    case 'activities.media':
      return renderedActivitiesMedia(context, session);
    case 'attendance':
      return renderedAttendance(context, session, true);
    case 'attendance.day':
      return renderedPrompt(
        'attendance.day',
        context,
        session,
        t('attendance.day'),
        t('prompt.date'),
      );
    case 'attendance.period':
      return renderedAttendancePeriod(context, session);
    case 'attendance.status':
      return renderedAttendance(context, session, false);
    case 'attendance.event':
      return renderedAttendanceEvent(context, session);
    case 'attendance.code':
      return renderedPrompt(
        'attendance.code',
        context,
        session,
        t('attendance.present'),
        t('prompt.code'),
      );
    case 'attendance.clocking':
      return renderedClocking(context, session);
    case 'attendance.clock':
      return renderedPrompt(
        'attendance.clock',
        context,
        session,
        t('attendance.clock_in'),
        t('profile.member_no'),
      );
    case 'attendance.headcount':
      return renderedHeadcount(context, session);
    case 'attendance.headcount.mode':
      return renderedHeadcountMode(context, session);
    case 'attendance.headcount.entry':
      return renderedHeadcountEntry(context, session);
    case 'attendance.headcount.confirm':
      return renderedHeadcountConfirm(context, session);
    case 'attendance.headcount.done':
      return renderedHeadcountDone(context, session);
    case 'attendance.delegate':
      return renderedPrompt(
        'attendance.delegate',
        context,
        session,
        t('attendance.delegate'),
        t('profile.member_no'),
      );
    case 'attendance.delegate_reason':
      return renderedPrompt(
        'attendance.delegate_reason',
        context,
        session,
        t('attendance.delegate'),
        t('prompt.reason'),
      );
    case 'attendance.done':
      return renderedAttendanceDone(context);
    case 'notifications':
      return renderedNotifications(context, session);
    case 'notifications.upcoming':
      return renderedUpcoming(context, session);
    case 'notifications.item':
      return renderedNotificationItem(context, session);
    case 'notifications.body':
      return renderedNotificationBody(context, session);
    case 'notifications.duration':
      return renderedNotificationDuration(context, session);
    case 'notifications.muted':
      return renderedNotificationMuted(context, session);
    case 'notifications.settings':
      return renderedNotificationSettings(context, session);
    case 'notifications.muted_items':
      return renderedNotificationMutedItems(context, session);
    case 'notifications.mute':
      return renderedNotificationMute(context, session);
    case 'notifications.blocked':
      return renderedNotificationBlocked(context, session);
    case 'notifications.block_channel':
      return renderedNotificationBlockChannel(context, session);
    case 'notifications.block_done':
      return renderedNotificationBlockDone(context, session);
    case 'notifications.block':
      return renderedNotificationBlock(context, session);
    case 'notifications.event_reminders':
    case 'notifications.pledge_reminders':
      return renderedReminderList(state, context, session);
    case 'notifications.member_date_reminders':
      return renderedMemberDateReminders(context, session);
    case 'notifications.reminder':
      return renderedReminder(context, session);
    case 'notifications.reminder_add':
      return renderedReminderAdd(context, session);
    case 'notifications.reminder_date':
      return renderedReminderDate(context, session);
    case 'notifications.reminder_channel':
      return renderedReminderChannel(context, session);
    case 'notifications.reminder_cancel':
      return renderedReminderCancel(context, session);
    case 'notifications.quiet':
      return renderedQuiet(context, session);
    case 'notifications.quiet_start':
      return renderedQuietStart(context, session);
    case 'notifications.quiet_hours':
      return renderedQuietHours(context, session);
    case 'profile':
      return renderedProfile(context, session);
    case 'verify.sent':
      return renderedVerifySent(context, session);
    case 'register.code':
    case 'register.first':
    case 'register.last':
    case 'register.done':
      return renderedRegister(state, context, session);
    case 'access.code':
      return renderedPrompt(
        'access.code',
        context,
        session,
        full('menu.event_access'),
        full('prompt.event_code'),
      );
    case 'access.event':
      return renderedAccessEvent(context, session);
    case 'access.activities':
      return renderedAccessActivities(context, session);
    case 'access.media':
      return renderedAccessMedia(context, session);
    case 'error':
      return renderedError(context, session);
  }
}

function invalid(state: UssdState, context: UssdContext, key: GlossaryKey): AdvanceResult {
  const invalidCount = (context.invalid ?? 0) + 1;
  if (invalidCount >= 5) {
    return {
      state: 'error',
      context: {
        ...baseContext(context),
        invalid: invalidCount,
        messageKey: 'error.too_many_tries',
        returnState: state,
        terminal: true,
      },
      done: true,
    };
  }
  return { state, context: { ...context, invalid: invalidCount, notice: key }, done: false };
}

function noEvent(context: UssdContext, returnState: UssdState): AdvanceResult {
  return {
    state: 'error',
    context: {
      ...context,
      returnState,
      messageKey: 'error.no_event',
      notice: undefined,
    },
    done: false,
  };
}

async function openActivities(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
  date: string,
  screenOrigin: UssdScreenKey = 'activities.today',
): Promise<AdvanceResult> {
  const { viewer, memberContext } = await activityViewer(session, services);
  const activities = await services.activities(date, viewer);
  return {
    state: 'activities',
    context: {
      ...baseContext(context),
      memberContext: memberContext ?? { isPresbyter: false, presbyterRank: null },
      activities: activities.items,
      activitiesPage: 0,
      activitiesDate: date,
      activitiesMore: activities.moreThisWeek,
      activitiesNext: activities.next,
      activity: undefined,
      screenOrigin,
      notice: undefined,
    },
    done: false,
  };
}

async function openWeek(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
  date: string,
): Promise<AdvanceResult> {
  const { viewer, memberContext } = await activityViewer(session, services);
  const week = await services.activitiesWeek(date, viewer);
  return {
    state: 'activities.week',
    context: {
      ...context,
      memberContext: memberContext ?? { isPresbyter: false, presbyterRank: null },
      weekActivities: week,
      weekPage: 0,
      screenOrigin: 'activities.week',
      notice: undefined,
    },
    done: false,
  };
}

async function openAttendance(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
): Promise<AdvanceResult> {
  const memberNo = session.member!.memberNo;
  const today = todayIso();
  const [memberContext, event, summary] = await Promise.all([
    services.memberContext(memberNo),
    services.currentEvent(),
    services.attendance(memberNo, today, today),
  ]);
  return {
    state: 'attendance',
    context: {
      ...baseContext(context),
      memberContext,
      event: event ?? undefined,
      attendanceSummary: summary,
      attendanceToday: summary,
      attendanceDate: today,
      attendanceFrom: today,
      attendanceTo: today,
      notice: undefined,
    },
    done: false,
  };
}

async function openHeadcount(context: UssdContext, services: UssdServices): Promise<AdvanceResult> {
  const event = context.event;
  if (!event) return noEvent(context, 'attendance.clocking');
  // The screen names one lane: the last lane viewed, or the remembered ordinary
  // mode when the session has none yet. The menu offers one entry per lane.
  const lane = context.headcountMode ?? headcountLastMode(context);
  const headcount = await services.currentHeadcount(event.id, event.sessionDate, lane);
  return {
    state: 'attendance.headcount',
    context: { ...context, headcount, notice: undefined },
    done: false,
  };
}

async function openProfile(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
): Promise<AdvanceResult> {
  const profile = await services.profile(session.member!.memberNo);
  return {
    state: 'profile',
    context: { ...baseContext(context), profile, notice: undefined },
    done: false,
  };
}

async function openWelfare(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
): Promise<AdvanceResult> {
  const products = await services.welfareProducts(session.member!.memberNo);
  return {
    state: 'welfare.list',
    context: {
      ...baseContext(context),
      welfareProducts: products,
      welfarePage: 0,
      welfareProduct: undefined,
      welfareDependents: undefined,
      welfareDependentsPhase: undefined,
      welfareSelectedDependents: undefined,
      notice: undefined,
    },
    done: false,
  };
}

async function openWelfareServices(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
): Promise<AdvanceResult> {
  const servicesList = await services.welfareServices(session.member!.memberNo);
  return {
    state: 'welfare.services',
    context: {
      ...baseContext(context),
      welfareServices: servicesList,
      welfareServicesPage: 0,
      notice: undefined,
    },
    done: false,
  };
}

function parseSelection(input: string, count: number): number[] | null {
  const parts = input.split(',').map((part) => part.trim());
  if (parts.length === 0 || parts.some((part) => !/^\d+$/.test(part))) return null;
  const indices = [...new Set(parts.map(Number))];
  if (indices.some((index) => index < 1 || index > count)) return null;
  return indices;
}

function parseIndex(input: string, count: number): number | null {
  if (!/^\d+$/.test(input.trim())) return null;
  const index = Number(input);
  return index >= 1 && index <= count ? index : null;
}

function parseSplit(input: string, count: number): number[] | null {
  const parts = input.split(',').map((part) => part.trim());
  if (parts.length !== count) return null;
  const amounts = parts.map(parseAmount);
  if (amounts.some((amount) => amount === null)) return null;
  return amounts as number[];
}

function errorKey(error: unknown): GlossaryKey {
  const code = (error as { code?: string }).code;
  switch (code) {
    case 'officer_required':
      return 'error.officer_required';
    case 'invalid_expected_date':
      return 'error.invalid_date';
    case 'offering_expired':
    case 'offering_not_on_event':
      return 'error.no_offering';
    case 'session_not_in_event':
      return 'error.no_event';
    default:
      return 'error.try_again';
  }
}

// -- N-11: the notification flows -------------------------------------------

/**
 * A refused preference write's notice (N-11, Q10): a selection that no longer
 * exists is gone, a lift of an ended row is not live, and a validation refusal
 * is the settled retry. Anything else is a real failure and is rethrown, never
 * disguised as a retryable refusal.
 */
function notificationRefusal(error: unknown): GlossaryKey {
  if (error instanceof NotFoundError) return 'notifications.gone';
  if (error instanceof ConflictError) {
    const code = (error as { code?: string }).code;
    if (code === 'preference_not_live') return 'notifications.not_live';
    if (code === 'reminder_cap') return 'notifications.cap';
    if (code === 'reminder_exists' || code === 'reminder_not_failed') return 'notifications.exists';
    if (code === 'reminder_immutable') return 'notifications.immutable';
    if (code === 'member_date_excluded' || code === 'event_not_active') {
      return 'notifications.gone';
    }
    throw error;
  }
  if (error instanceof ValidationError) {
    const code = (error as { code?: string }).code;
    if (code === 'channel_unavailable') return 'notifications.channel_unavailable';
    if (code === 'invalid_reminder_date') return 'error.invalid_date';
    return 'error.try_again';
  }
  throw error;
}

/** Return to the list a refused write came from, with the notice on its first line. */
function notificationRefuse(
  context: UssdContext,
  state: UssdState,
  key: GlossaryKey,
): AdvanceResult {
  return { state, context: { ...context, notice: key }, done: false };
}

/** One inbox page, pending first, with the member's pending total. */
async function openNotifications(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
  page = 0,
  cursor?: string,
): Promise<AdvanceResult> {
  const inbox = await services.notificationInbox(
    session.member!.memberNo,
    cursor,
    inboxPageSize(session),
  );
  return {
    state: 'notifications',
    context: {
      ...baseContext(context),
      notifications: inbox.items,
      notificationPage: page,
      notificationCursor: inbox.nextCursor,
      pendingCount: inbox.pendingCount,
      selectedMessage: undefined,
      notificationPeriod: undefined,
      bodyPage: undefined,
      notice: undefined,
    },
    done: false,
  };
}

async function openUpcoming(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
): Promise<AdvanceResult> {
  const upcoming = await services.notificationUpcoming(session.member!.memberNo);
  return {
    state: 'notifications.upcoming',
    context: {
      ...baseContext(context),
      upcoming,
      upcomingPage: 0,
      screenOrigin: 'notifications.upcoming',
      notice: undefined,
    },
    done: false,
  };
}

async function openEventReminders(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
  activity: UssdActivity,
  back: UssdState,
  notice?: GlossaryKey,
): Promise<AdvanceResult> {
  const memberNo = session.member!.memberNo;
  const settingsView = await services.notificationSettings(memberNo);
  if (activity.eventType === 'non_attended' && activity.occurrenceSource === 'member_date') {
    const details = await services.memberDateNotices(memberNo, activity.id);
    return {
      state: 'notifications.member_date_reminders',
      context: {
        ...context,
        selectedEventReminderContext: { id: activity.id, name: details.eventName || activity.name },
        memberDateNotices: details.notices,
        memberDateField: activity.memberDateField ?? null,
        settingsView,
        remindersBack: back,
        notice,
      },
      done: false,
    };
  }
  const reminders = await services.eventReminders(memberNo, activity.id);
  const muteUntil = await services.eventMuteUntil(memberNo, activity.id);
  return {
    state: 'notifications.event_reminders',
    context: {
      ...context,
      reminders,
      selectedEventReminderContext: { id: activity.id, name: activity.name },
      eventMuteUntil: muteUntil,
      settingsView,
      notificationPage: 0,
      remindersBack: back,
      remindersList: 'notifications.event_reminders',
      selectedReminder: undefined,
      reminderDraft: undefined,
      notice,
    },
    done: false,
  };
}

async function openPledgeReminders(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
  pledge: UssdPledge,
  notice?: GlossaryKey,
): Promise<AdvanceResult> {
  const memberNo = session.member!.memberNo;
  const [rows, settingsView] = await Promise.all([
    services.pledgeReminders(memberNo, pledge.id),
    services.notificationSettings(memberNo),
  ]);
  return {
    state: 'notifications.pledge_reminders',
    context: {
      ...context,
      selectedPledge: pledge,
      reminders: rows,
      settingsView,
      notificationPage: 0,
      remindersBack: 'pledges.detail',
      remindersList: 'notifications.pledge_reminders',
      selectedReminder: undefined,
      reminderDraft: undefined,
      notice,
    },
    done: false,
  };
}

async function refreshReminderList(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
  notice?: GlossaryKey,
): Promise<AdvanceResult> {
  const list = context.remindersList ?? 'notifications.event_reminders';
  if (list === 'notifications.pledge_reminders' && context.selectedPledge) {
    return openPledgeReminders(context, services, session, context.selectedPledge, notice);
  }
  if (list === 'notifications.member_date_reminders') {
    const selected = context.selectedEventReminderContext;
    const activity: UssdActivity = context.activity ?? {
      id: selected?.id ?? '',
      name: selected?.name ?? '',
      sessionDate: todayIso(),
      tracksMembers: false,
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: context.memberDateField ?? null,
    };
    return openEventReminders(
      context,
      services,
      session,
      { ...activity, eventType: 'non_attended', occurrenceSource: 'member_date' },
      context.remindersBack ?? 'activities.event',
      notice,
    );
  }
  const selected = context.selectedEventReminderContext;
  const activity: UssdActivity = context.activity ?? {
    id: selected?.id ?? '',
    name: selected?.name ?? '',
    sessionDate: todayIso(),
    tracksMembers: true,
  };
  return openEventReminders(
    context,
    services,
    session,
    activity,
    context.remindersBack ?? 'activities.event',
    notice,
  );
}

function orderedReminderChannels(
  channels: Array<{ channel: 'email' | 'sms' | 'whatsapp' }>,
): Array<{ channel: 'email' | 'sms' | 'whatsapp' }> {
  const rank: Record<string, number> = { sms: 0, email: 1, whatsapp: 2 };
  return [...channels].sort((a, b) => (rank[a.channel] ?? 9) - (rank[b.channel] ?? 9));
}

async function openQuietHours(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
  back: UssdState,
): Promise<AdvanceResult> {
  const settingsView = await services.notificationSettings(session.member!.memberNo);
  return {
    state: 'notifications.quiet',
    context: {
      ...context,
      settingsView,
      quietBack: back,
      quietFromDraft: undefined,
      quietHoursDraft: undefined,
      notice: undefined,
    },
    done: false,
  };
}

/** The settings screen: the two live lists it opens. */
async function openNotificationSettings(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
): Promise<AdvanceResult> {
  const view = await services.notificationSettings(session.member!.memberNo);
  return {
    state: 'notifications.settings',
    context: {
      ...context,
      settingsView: view,
      mutes: view.mutes,
      blocks: view.blocks,
      notificationPage: 0,
      notice: undefined,
    },
    done: false,
  };
}

/**
 * One accepted frame. Global navigation wins first; the state handler then
 * consumes the input. Any write happens only on an explicit accept.
 */
/** True for the verified sub-flow states whose every read re-checks live access. */
export function isAccessVerifiedState(state: UssdState): boolean {
  return state === 'access.event' || state === 'access.activities' || state === 'access.media';
}

/** Drop the verified context and show the generic invalid-code notice on access.code. */
function clearAccess(_context: UssdContext): UssdContext {
  return { invalid: 0, notice: 'error.code_invalid' };
}

export interface AccessRefresh {
  state: UssdState;
  context: UssdContext;
  invalidated: boolean;
}

/**
 * Re-run the live eligibility checks before an access.* screen or list read
 * (Q8, Q14). A failed read clears the verified code/occurrence ids and returns
 * to `access.code` with the generic `error.code_invalid`, never naming removed
 * items or revealing which check failed.
 */
export async function refreshAccessState(
  state: UssdState,
  context: UssdContext,
  session: UssdSessionInfo,
  services: UssdServices,
): Promise<AccessRefresh> {
  if (!isAccessVerifiedState(state)) return { state, context, invalidated: false };
  const codeId = context.accessCodeId;
  const occurrenceId = context.accessOccurrenceId;
  if (!session.anonymous || !codeId || !occurrenceId) {
    return { state: 'access.code', context: clearAccess(context), invalidated: true };
  }
  try {
    const verified = await services.readVerifiedEventAccess({
      codeId,
      occurrenceId,
      anonymous: true,
    });
    return {
      state,
      context: { ...context, accessVerified: verified, notice: undefined },
      invalidated: false,
    };
  } catch {
    return { state: 'access.code', context: clearAccess(context), invalidated: true };
  }
}

/** `5 Event access`: open the live verified hub, or the code prompt. */
async function openEventAccess(
  context: UssdContext,
  services: UssdServices,
  session: UssdSessionInfo,
): Promise<AdvanceResult> {
  const codeId = context.accessCodeId;
  const occurrenceId = context.accessOccurrenceId;
  if (session.anonymous && codeId && occurrenceId) {
    try {
      const verified = await services.readVerifiedEventAccess({
        codeId,
        occurrenceId,
        anonymous: true,
      });
      return {
        state: 'access.event',
        context: {
          ...baseContext(context),
          accessCodeId: verified.codeId,
          accessOccurrenceId: verified.occurrenceId,
          accessVerified: verified,
          accessPage: 0,
          notice: undefined,
        },
        done: false,
      };
    } catch {
      return { state: 'access.code', context: clearAccess(context), done: false };
    }
  }
  return {
    state: 'access.code',
    context: {
      ...baseContext(context),
      accessCodeId: undefined,
      accessOccurrenceId: undefined,
      accessVerified: undefined,
      accessPage: undefined,
      notice: undefined,
    },
    done: false,
  };
}

export async function advance(
  state: UssdState,
  context: UssdContext,
  input: string,
  session: UssdSessionInfo,
  services: UssdServices,
): Promise<AdvanceResult> {
  const value = input.trim();
  const blocked = blockedOf(session);
  // A stale frame inside a blocked screen or domain returns silently to the
  // main menu, discarding page state: no notice, no domain name, no reason.
  if (isStateBlocked(state, context, blocked)) {
    return { state: 'main', context: baseContext(context), done: false };
  }

  if (value === '00') {
    // A same-session return to main keeps the verified ids so re-entering
    // Event access still live-checks and opens the hub directly (Q8).
    const next = baseContext(context);
    if (state.startsWith('access.')) {
      next.accessCodeId = context.accessCodeId;
      next.accessOccurrenceId = context.accessOccurrenceId;
    }
    return { state: 'main', context: next, done: false };
  }
  if (value === '9') {
    const parent = parentOf(state, context);
    if (parent === null) {
      return {
        state: 'main',
        context: baseContext(context),
        done: true,
        text: t('menu.exit'),
      };
    }
    // N-11: a back from a summary, a body, a mute confirmation or a block
    // confirmation re-reads the inbox's first page, so the pending count, the
    // order and a block's system notice are honest. `notifications.block_done`'s
    // parent is `notifications.blocked`, but Q6 makes its `9 Back` re-read the
    // inbox so the block's system notice appears as a row.
    if (
      state === 'notifications.item' ||
      state === 'notifications.body' ||
      state === 'notifications.muted' ||
      state === 'notifications.block_done'
    ) {
      return openNotifications(context, services, session, 0);
    }
    return {
      state: parent,
      context: { ...context, notice: undefined },
      done: false,
    };
  }

  if (
    state === 'offerings.done' ||
    state === 'pledges.done' ||
    state === 'attendance.done' ||
    state === 'welfare.done' ||
    state === 'register.done'
  ) {
    return { state, context, done: true };
  }
  if (state === 'error' && context.terminal) {
    return { state, context, done: true };
  }

  if (
    session.anonymous &&
    (state === 'profile' ||
      state === 'attendance' ||
      state.startsWith('attendance.') ||
      state.startsWith('pledges.') ||
      state.startsWith('welfare.') ||
      state === 'notifications' ||
      state.startsWith('notifications.') ||
      state === 'payments.summary')
  ) {
    return {
      state: 'error',
      context: {
        ...baseContext(context),
        returnState: 'main',
        messageKey: 'error.invalid_choice',
      },
      done: false,
    };
  }

  if (!session.anonymous && state.startsWith('register.')) {
    return invalid(state, context, 'error.invalid_choice');
  }

  // Q13: an identified member or guardian never reaches the verified anonymous flow.
  if (!session.anonymous && state.startsWith('access.')) {
    return invalid(state, context, 'error.invalid_choice');
  }

  // Every list/detail read in the verified sub-flow re-runs the live checks first.
  if (isAccessVerifiedState(state)) {
    const refreshed = await refreshAccessState(state, context, session, services);
    if (refreshed.invalidated) {
      return { state: refreshed.state, context: refreshed.context, done: false };
    }
    state = refreshed.state;
    context = refreshed.context;
  }

  if (state === 'main') {
    const entry = mainMenuEntries(session).find((candidate) => candidate.key === value);
    if (!entry) return invalid(state, context, 'error.invalid_choice');
    if (entry.action === 'exit') {
      return {
        state: 'main',
        context: baseContext(context),
        done: true,
        text: t('menu.exit'),
      };
    }

    if (session.anonymous) {
      if (entry.action === 'register') {
        return {
          state: 'register.code',
          context: { ...baseContext(context), notice: undefined },
          done: false,
        };
      }
      if (entry.action === 'offerings') {
        const event = await services.currentEvent();
        if (!event) return noEvent(context, 'main');
        return {
          state: 'offerings',
          context: { ...baseContext(context), event, notice: undefined },
          done: false,
        };
      }
      if (entry.action === 'activities') {
        return openActivities(context, services, session, todayIso());
      }
      // Attendance needs a member; the anonymous entry answers Invalid choice.
      if (entry.action === 'attendance') {
        return {
          state: 'error',
          context: {
            ...baseContext(context),
            returnState: 'main',
            messageKey: 'error.invalid_choice',
          },
          done: false,
        };
      }
      if (entry.action === 'event_access') {
        return openEventAccess(context, services, session);
      }
      return invalid(state, context, 'error.invalid_choice');
    }

    if (entry.action === 'offerings') {
      const event = await services.currentEvent();
      if (!event) return noEvent(context, 'main');
      return {
        state: 'offerings',
        context: { ...baseContext(context), event, notice: undefined },
        done: false,
      };
    }
    if (entry.action === 'activities') {
      if (screenIsOpen(session, 'activities.today')) {
        return openActivities(context, services, session, todayIso());
      }
      if (screenIsOpen(session, 'activities.week')) {
        return openWeek(context, services, session, todayIso());
      }
      return {
        state: 'activities.date',
        context: { ...baseContext(context), screenOrigin: 'activities.date', notice: undefined },
        done: false,
      };
    }
    if (entry.action === 'attendance') return openAttendance(context, services, session);
    if (entry.action === 'welfare') {
      if (screenIsOpen(session, 'welfare.list')) return openWelfare(context, services, session);
      if (screenIsOpen(session, 'welfare.my_services')) {
        return openWelfareServices(context, services, session);
      }
      return invalid(state, context, 'error.invalid_choice');
    }
    if (entry.action === 'notifications') {
      if (screenIsOpen(session, 'notifications.inbox')) {
        return openNotifications(context, services, session);
      }
      if (screenIsOpen(session, 'notifications.upcoming')) {
        return openUpcoming(context, services, session);
      }
      if (screenIsOpen(session, 'notifications.settings')) {
        return openNotificationSettings(context, services, session);
      }
      return invalid(state, context, 'error.invalid_choice');
    }
    if (entry.action === 'profile') return openProfile(context, services, session);
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'offerings') {
    const entry = offeringsEntries(session).find((candidate) => candidate.key === value);
    if (!entry) return invalid(state, context, 'error.invalid_choice');
    if (entry.action === 'give') {
      return {
        state: session.anonymous ? 'offerings.name' : 'offerings.amount',
        context: {
          ...context,
          flow: 'give',
          notice: undefined,
          amountMinor: undefined,
          selected: undefined,
          split: undefined,
          idempotencyKey: undefined,
        },
        done: false,
      };
    }
    if (session.anonymous) return invalid(state, context, 'error.invalid_choice');
    if (entry.action === 'pledge') {
      return {
        state: 'offerings.amount',
        context: {
          ...context,
          flow: 'pledge',
          notice: undefined,
          amountMinor: undefined,
          selected: undefined,
          split: undefined,
          idempotencyKey: undefined,
        },
        done: false,
      };
    }
    if (entry.action === 'pledges') {
      const pledges = await services.listPledges(session.member!.memberNo);
      if (pledges.length === 0) {
        return {
          state: 'error',
          context: {
            ...context,
            returnState: 'offerings',
            messageKey: 'error.no_pledges',
            notice: undefined,
          },
          done: false,
        };
      }
      return {
        state: 'pledges.list',
        context: {
          ...context,
          pledges,
          pledgePage: 0,
          selectedPledge: undefined,
          idempotencyKey: undefined,
          notice: undefined,
        },
        done: false,
      };
    }
    if (entry.action === 'payments') {
      const summary = await services.paymentsSummary(session.member!.memberNo);
      return {
        state: 'payments.summary',
        context: { ...context, summary, notice: undefined },
        done: false,
      };
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'offerings.name') {
    const name = value.slice(0, 64);
    if (!name) return invalid(state, context, 'error.invalid_choice');
    return {
      state: 'offerings.amount',
      context: { ...context, visitorName: name, notice: undefined },
      done: false,
    };
  }

  if (state === 'offerings.amount') {
    const amountMinor = parseAmount(value);
    if (amountMinor === null) return invalid(state, context, 'error.invalid_amount');
    const event = context.event!;
    const offerings = await services.offeringsFor(event.id, event.sessionDate);
    if (offerings.length === 0) {
      return {
        state: 'error',
        context: {
          ...context,
          returnState: 'offerings',
          messageKey: 'error.no_offering',
          notice: undefined,
        },
        done: false,
      };
    }
    return {
      state: 'offerings.select',
      context: {
        ...context,
        amountMinor,
        offerings,
        offeringPage: 0,
        selected: undefined,
        split: undefined,
        idempotencyKey: undefined,
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'offerings.select') {
    const page = context.offeringPage ?? 0;
    const all = context.offerings ?? [];
    const size = offeringPageSize(session);
    const visible = all.slice(page * size, (page + 1) * size);
    if (value === '0') {
      if (!(all.length > (page + 1) * size)) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return {
        state,
        context: { ...context, offeringPage: page + 1, notice: undefined },
        done: false,
      };
    }
    const indices = parseSelection(value, visible.length);
    if (!indices || indices.length === 0) {
      return invalid(state, context, 'error.invalid_choice');
    }
    if (context.flow === 'pledge') {
      if (indices.length !== 1) return invalid(state, context, 'error.one_offering');
      const offering = visible[indices[0]! - 1]!;
      return {
        state: 'offerings.pledge_date',
        context: {
          ...context,
          selected: [offering.id],
          currency: offering.currency,
          expectedOn: undefined,
          idempotencyKey: undefined,
          notice: undefined,
        },
        done: false,
      };
    }

    const selected = indices.map((index) => visible[index - 1]!);
    const nextContext: UssdContext = {
      ...context,
      selected: selected.map((offering) => offering.id),
      currency: selected[0]!.currency,
      split: undefined,
      idempotencyKey: undefined,
      notice: undefined,
    };
    if (selected.length === 1) {
      nextContext.idempotencyKey = newUssdKey();
      return { state: 'offerings.confirm', context: nextContext, done: false };
    }
    return { state: 'offerings.split', context: nextContext, done: false };
  }

  if (state === 'offerings.split') {
    const selected = context.selected ?? [];
    const split = parseSplit(value, selected.length);
    if (!split || split.reduce((sum, amount) => sum + amount, 0) !== context.amountMinor) {
      return invalid(state, context, 'error.invalid_amount');
    }
    return {
      state: 'offerings.confirm',
      context: {
        ...context,
        split,
        idempotencyKey: context.idempotencyKey ?? newUssdKey(),
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'offerings.confirm') {
    if (value === '2') {
      if (context.flow === 'pledge') {
        return {
          state: 'offerings.pledge_date',
          context: {
            ...context,
            expectedOn: undefined,
            idempotencyKey: undefined,
            notice: undefined,
          },
          done: false,
        };
      }
      return {
        state: 'offerings.select',
        context: {
          ...context,
          selected: undefined,
          split: undefined,
          idempotencyKey: undefined,
          notice: undefined,
        },
        done: false,
      };
    }
    if (value !== '1') return invalid(state, context, 'error.invalid_choice');

    if (context.flow === 'pledge') {
      if (!session.member) return invalid(state, context, 'error.invalid_choice');
      try {
        const result = await services.createPledge({
          memberNo: session.member.memberNo,
          offeringId: context.selected?.[0] ?? '',
          eventId: context.event!.id,
          sessionDate: context.event!.sessionDate,
          amountMinor: context.amountMinor ?? 0,
          currency: context.currency,
          expectedOn: context.expectedOn ?? '',
          idempotencyKey: context.idempotencyKey ?? newUssdKey(),
        });
        return {
          state: 'offerings.done',
          context: {
            ...context,
            groupReference: result.idempotencyKey,
            notice: undefined,
          },
          done: true,
        };
      } catch (error) {
        return invalid(state, context, errorKey(error));
      }
    }

    const selected = context.selected ?? [];
    const items = selected.map((offeringId, index) => ({
      offeringId,
      amountMinor: context.split?.[index] ?? context.amountMinor ?? 0,
    }));
    try {
      const result = await services.createGroup({
        memberNo: session.member?.memberNo,
        visitorName: session.anonymous ? context.visitorName : undefined,
        visitorPhone: session.anonymous ? session.phone : undefined,
        eventId: context.event!.id,
        sessionDate: context.event!.sessionDate,
        currency: context.currency,
        channel: 'ussd',
        idempotencyKey: context.idempotencyKey ?? newUssdKey(),
        items,
      });
      return {
        state: 'offerings.done',
        context: { ...context, groupReference: result.reference, notice: undefined },
        done: true,
      };
    } catch (error) {
      return invalid(state, context, errorKey(error));
    }
  }

  if (state === 'offerings.pledge_date') {
    const expectedOn = parseUssdDate(value);
    if (!expectedOn) return invalid(state, context, 'error.invalid_date');
    return {
      state: 'offerings.pledge_confirm',
      context: {
        ...context,
        expectedOn,
        idempotencyKey: newUssdKey(),
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'offerings.pledge_confirm') {
    if (value === '2') {
      return {
        state: 'offerings.pledge_date',
        context: {
          ...context,
          expectedOn: undefined,
          idempotencyKey: undefined,
          notice: undefined,
        },
        done: false,
      };
    }
    if (value !== '1') return invalid(state, context, 'error.invalid_choice');
    if (!session.member) return invalid(state, context, 'error.invalid_choice');
    try {
      const result = await services.createPledge({
        memberNo: session.member.memberNo,
        offeringId: context.selected?.[0] ?? '',
        eventId: context.event!.id,
        sessionDate: context.event!.sessionDate,
        amountMinor: context.amountMinor ?? 0,
        currency: context.currency,
        expectedOn: context.expectedOn ?? '',
        idempotencyKey: context.idempotencyKey ?? newUssdKey(),
      });
      return {
        state: 'offerings.done',
        context: { ...context, groupReference: result.idempotencyKey, notice: undefined },
        done: true,
      };
    } catch (error) {
      return invalid(state, context, errorKey(error));
    }
  }

  if (state === 'pledges.list') {
    const page = context.pledgePage ?? 0;
    const all = context.pledges ?? [];
    const visible = all.slice(page * PLEDGE_PAGE_SIZE, (page + 1) * PLEDGE_PAGE_SIZE);
    if (value === '0') {
      if (!(all.length > (page + 1) * PLEDGE_PAGE_SIZE)) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return {
        state,
        context: { ...context, pledgePage: page + 1, notice: undefined },
        done: false,
      };
    }
    if (!/^\d+$/.test(value)) return invalid(state, context, 'error.invalid_choice');
    const index = Number(value);
    if (index < 1 || index > visible.length) {
      return invalid(state, context, 'error.invalid_choice');
    }
    return {
      state: 'pledges.detail',
      context: {
        ...context,
        selectedPledge: visible[index - 1]!,
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'pledges.detail') {
    const pledge = context.selectedPledge;
    if (!pledge) return invalid(state, context, 'error.invalid_choice');
    if (value === '1') {
      return {
        state: 'pledges.confirm',
        context: {
          ...context,
          idempotencyKey: newUssdKey(),
          notice: undefined,
        },
        done: false,
      };
    }
    if (value === '2') {
      try {
        const rows = await services.pledgeReminders(session.member!.memberNo, pledge.id);
        const settingsView = await services.notificationSettings(session.member!.memberNo);
        return {
          state: 'notifications.pledge_reminders',
          context: {
            ...context,
            reminders: rows,
            settingsView,
            notificationPage: 0,
            remindersBack: 'pledges.detail',
            remindersList: 'notifications.pledge_reminders',
            selectedReminder: undefined,
            notice: undefined,
          },
          done: false,
        };
      } catch (error) {
        return notificationRefuse(context, 'pledges.detail', notificationRefusal(error));
      }
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'pledges.confirm') {
    if (value === '2') {
      return {
        state: 'pledges.list',
        context: {
          ...context,
          selectedPledge: undefined,
          idempotencyKey: undefined,
          notice: undefined,
        },
        done: false,
      };
    }
    if (value !== '1') return invalid(state, context, 'error.invalid_choice');
    const pledge = context.selectedPledge;
    if (!pledge || !session.member) return invalid(state, context, 'error.invalid_choice');
    try {
      const result = await services.createGroup({
        memberNo: session.member.memberNo,
        eventId: pledge.eventId,
        sessionDate: pledge.sessionDate ?? context.event?.sessionDate ?? '',
        currency: pledge.currency,
        channel: 'ussd',
        idempotencyKey: context.idempotencyKey ?? newUssdKey(),
        pledgeId: pledge.id,
        items: [{ offeringId: pledge.offeringId, amountMinor: pledge.amountMinor }],
      });
      return {
        state: 'pledges.done',
        context: { ...context, groupReference: result.reference, notice: undefined },
        done: true,
      };
    } catch (error) {
      return invalid(state, context, errorKey(error));
    }
  }

  if (state === 'activities') {
    const all = context.activities ?? [];
    const size = activityPageSize(session);
    const page = context.activitiesPage ?? 0;
    const visible = all.slice(page * size, (page + 1) * size);
    const more = all.length > (page + 1) * size || (context.activitiesMore ?? false);

    if (all.length === 0) {
      if (value === '1' && context.activitiesNext) {
        return openActivities(context, services, session, context.activitiesNext.date);
      }
      if (value === '2') {
        if (!screenIsOpen(session, 'activities.week')) {
          return invalid(state, context, 'error.invalid_choice');
        }
        return openWeek(context, services, session, context.activitiesDate ?? todayIso());
      }
      if (value === '8' && screenIsOpen(session, 'activities.date')) {
        return {
          state: 'activities.date',
          context: { ...context, screenOrigin: 'activities.date', notice: undefined },
          done: false,
        };
      }
      return invalid(state, context, 'error.invalid_choice');
    }

    if (value === '0') {
      if (!more || !screenIsOpen(session, 'activities.week')) {
        return invalid(state, context, 'error.invalid_choice');
      }
      const week = await services.activitiesWeek(
        context.activitiesDate ?? todayIso(),
        (await activityViewer(session, services)).viewer,
      );
      return {
        state: 'activities.week',
        context: {
          ...context,
          weekActivities: week,
          weekPage: 0,
          screenOrigin: 'activities.week',
          notice: undefined,
        },
        done: false,
      };
    }
    if (value === '8') {
      if (!screenIsOpen(session, 'activities.date')) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return {
        state: 'activities.date',
        context: { ...context, screenOrigin: 'activities.date', notice: undefined },
        done: false,
      };
    }
    const index = parseIndex(value, visible.length);
    const activity = index === null ? undefined : visible[index - 1];
    if (!activity) return invalid(state, context, 'error.invalid_choice');
    let activityMedia: UssdOccurrenceMedia[] = [];
    if (session.member && activity.occurrenceId) {
      activityMedia = await services.occurrenceMedia(
        session.member.memberNo,
        activity.occurrenceId,
      );
    }
    return {
      state: 'activities.event',
      context: {
        ...context,
        activity,
        activityMedia,
        mediaPage: 0,
        activitiesDate: activity.sessionDate,
        activitiesBack: 'activities',
        screenOrigin:
          context.screenOrigin === 'activities.date' ? 'activities.date' : 'activities.today',
        attendanceSession: {
          id: activity.id,
          name: activity.name,
          sessionDate: activity.sessionDate,
        },
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'activities.week') {
    const week = context.weekActivities ?? [];
    const size = activityPageSize(session);
    const page = context.weekPage ?? 0;
    const more = week.length > (page + 1) * size;
    if (week.length === 0) {
      if (value === '1' && screenIsOpen(session, 'activities.date')) {
        return {
          state: 'activities.date',
          context: { ...context, screenOrigin: 'activities.date', notice: undefined },
          done: false,
        };
      }
      return invalid(state, context, 'error.invalid_choice');
    }
    if (value === '0') {
      if (!more) return invalid(state, context, 'error.invalid_choice');
      return {
        state,
        context: { ...context, weekPage: page + 1, notice: undefined },
        done: false,
      };
    }
    const visible = week.slice(page * size, (page + 1) * size);
    const index = parseIndex(value, visible.length);
    const activity = index === null ? undefined : visible[index - 1];
    if (!activity) return invalid(state, context, 'error.invalid_choice');
    let activityMedia: UssdOccurrenceMedia[] = [];
    if (session.member && activity.occurrenceId) {
      activityMedia = await services.occurrenceMedia(
        session.member.memberNo,
        activity.occurrenceId,
      );
    }
    return {
      state: 'activities.event',
      context: {
        ...context,
        activity,
        activityMedia,
        mediaPage: 0,
        activitiesDate: activity.sessionDate,
        activitiesBack: 'activities.week',
        screenOrigin: 'activities.week',
        attendanceSession: {
          id: activity.id,
          name: activity.name,
          sessionDate: activity.sessionDate,
        },
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'activities.date') {
    const date = parseUssdDate(value, '0000-01-01');
    if (!date) return invalid(state, context, 'error.invalid_date');
    return openActivities(context, services, session, date, 'activities.date');
  }

  if (state === 'activities.event') {
    const activity = context.activity;
    if (!activity) return invalid(state, context, 'error.invalid_choice');
    const nonAttended = activity.eventType === 'non_attended';
    const openRemindersForActivity = async (): Promise<AdvanceResult> =>
      openEventReminders(
        context,
        services,
        session,
        activity,
        context.activitiesBack ?? 'activities',
      );
    const give = (): AdvanceResult => ({
      state: session.anonymous ? 'offerings.name' : 'offerings.amount',
      context: {
        ...context,
        flow: 'give',
        event: {
          id: activity.id,
          name: activity.name,
          sessionDate: activity.sessionDate,
        },
        amountMinor: undefined,
        selected: undefined,
        split: undefined,
        idempotencyKey: undefined,
        notice: undefined,
      },
      done: false,
    });
    const hasMedia = (context.activityMedia ?? []).length > 0;
    const openMedia = (): AdvanceResult => ({
      state: 'activities.media',
      context: { ...context, mediaPage: 0, notice: undefined },
      done: false,
    });
    if (nonAttended) {
      if (value === '2') {
        if (!activity.hasOffering) return invalid(state, context, 'error.invalid_choice');
        return give();
      }
      if (value === '3') {
        if (!session.member) return invalid(state, context, 'error.invalid_choice');
        return openRemindersForActivity();
      }
      if (value === '4') {
        if (!hasMedia) return invalid(state, context, 'error.invalid_choice');
        return openMedia();
      }
      return invalid(state, context, 'error.invalid_choice');
    }
    if (value === '1') {
      if (session.anonymous) return invalid(state, context, 'error.invalid_choice');
      const summary = await services.attendance(
        session.member!.memberNo,
        activity.sessionDate,
        activity.sessionDate,
      );
      return {
        state: 'attendance.event',
        context: {
          ...context,
          attendanceSession: {
            id: activity.id,
            name: activity.name,
            sessionDate: activity.sessionDate,
          },
          attendanceBack: 'activities.event',
          attendanceEvent: {
            present: summary.attended,
            expected: summary.expected,
            memberPresent: summary.events.some((event) => event.eventId === activity.id),
          },
          notice: undefined,
        },
        done: false,
      };
    }
    if (value === '2') return give();
    if (value === '3') {
      if (!hasMedia) return invalid(state, context, 'error.invalid_choice');
      return openMedia();
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'activities.media') {
    const all = context.activityMedia ?? [];
    const size = mediaPageSize(session);
    const page = context.mediaPage ?? 0;
    if (value === '0') {
      if (!(all.length > (page + 1) * size)) return invalid(state, context, 'error.invalid_choice');
      return {
        state,
        context: { ...context, mediaPage: page + 1, notice: undefined },
        done: false,
      };
    }
    // Read-only: no key selects or authors an item; only `0 More`, `9 Back`
    // and the global `00` are accepted, and those navigation keys are handled above.
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'attendance') {
    if (value === '4' && !context.memberContext?.isPresbyter) {
      return {
        state: 'error',
        context: {
          ...context,
          returnState: 'attendance',
          messageKey: 'error.not_senior',
          notice: undefined,
        },
        done: false,
      };
    }
    const entry = attendanceEntries(session, context).find((candidate) => candidate.key === value);
    if (!entry) return invalid(state, context, 'error.invalid_choice');
    if (entry.action === 'day') {
      return {
        state: 'attendance.day',
        context: { ...context, screenOrigin: 'attendance.day', notice: undefined },
        done: false,
      };
    }
    if (entry.action === 'period') {
      return {
        state: 'attendance.period',
        context: { ...context, screenOrigin: 'attendance.period', notice: undefined },
        done: false,
      };
    }
    if (entry.action === 'present') {
      return {
        state: 'attendance.code',
        context: { ...context, screenOrigin: 'attendance.present', notice: undefined },
        done: false,
      };
    }
    if (entry.action === 'clocking') {
      if (!context.memberContext?.isPresbyter) {
        return {
          state: 'error',
          context: {
            ...context,
            returnState: 'attendance',
            messageKey: 'error.not_senior',
            notice: undefined,
          },
          done: false,
        };
      }
      return {
        state: 'attendance.clocking',
        context: { ...context, screenOrigin: 'attendance.clocking', notice: undefined },
        done: false,
      };
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'attendance.day') {
    const date = parseUssdDate(value, '0000-01-01');
    if (!date) return invalid(state, context, 'error.invalid_date');
    const summary = await services.attendance(session.member!.memberNo, date, date);
    return {
      state: 'attendance.status',
      context: {
        ...context,
        attendanceSummary: summary,
        attendanceDate: date,
        attendanceFrom: date,
        attendanceTo: date,
        screenOrigin: 'attendance.day',
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'attendance.period') {
    const today = todayIso();
    const from =
      value === '1'
        ? monthStart(today)
        : value === '2'
          ? quarterStart(today)
          : value === '3'
            ? yearStart(today)
            : null;
    if (!from) return invalid(state, context, 'error.invalid_choice');
    const summary = await services.attendance(session.member!.memberNo, from, today);
    return {
      state: 'attendance.status',
      context: {
        ...context,
        attendanceSummary: summary,
        attendanceFrom: from,
        attendanceTo: today,
        screenOrigin: 'attendance.period',
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'attendance.status') {
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'attendance.event') {
    if (value !== '1' || !screenIsOpen(session, 'attendance.present')) {
      return invalid(state, context, 'error.invalid_choice');
    }
    if (context.attendanceEvent?.memberPresent) {
      return invalid(state, context, 'error.already_clocked');
    }
    return {
      state: 'attendance.code',
      context: { ...context, screenOrigin: 'attendance.present', notice: undefined },
      done: false,
    };
  }

  if (state === 'attendance.code') {
    if (!/^\d{6}$/.test(value)) return invalid(state, context, 'error.code_invalid');
    const event = context.attendanceSession ?? context.event;
    if (!event) return noEvent(context, 'attendance');
    try {
      const result = await services.redeemCode({
        code: value,
        memberNo: session.member!.memberNo,
        phoneHash: session.phoneHash,
        eventId: event.id,
        sessionDate: event.sessionDate,
      });
      return {
        state: 'attendance.done',
        context: {
          ...context,
          attendanceSession: {
            id: event.id,
            name: event.name,
            sessionDate: result.sessionDate,
          },
          doneLabel: memberName(session.member!.firstName, session.member!.lastName),
          doneKind: 'code',
          notice: undefined,
        },
        done: true,
      };
    } catch (error) {
      const key = codeErrorKey(error, 'error.code_invalid', true);
      if (key === 'error.too_many_tries') {
        return {
          state: 'error',
          context: {
            ...context,
            returnState: 'attendance',
            messageKey: key,
            notice: undefined,
          },
          done: false,
        };
      }
      return invalid(state, context, key);
    }
  }

  if (state === 'attendance.clocking') {
    if (!context.memberContext?.isPresbyter) {
      return {
        state: 'error',
        context: {
          ...context,
          returnState: 'attendance',
          messageKey: 'error.not_senior',
          notice: undefined,
        },
        done: false,
      };
    }
    if (value === '1') {
      return { state: 'attendance.clock', context: { ...context, notice: undefined }, done: false };
    }
    if (value === '2') {
      return openHeadcount(context, services);
    }
    if (value === '3') {
      if (!(await services.isSenior(session.member!.memberNo))) {
        return {
          state: 'error',
          context: {
            ...context,
            returnState: 'attendance.clocking',
            messageKey: 'error.not_senior',
            notice: undefined,
          },
          done: false,
        };
      }
      return {
        state: 'attendance.delegate',
        context: { ...context, notice: undefined },
        done: false,
      };
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'attendance.clock') {
    let target: { memberNo: string; name: string };
    try {
      target = await services.memberByNo(value);
    } catch {
      return invalid(state, context, 'error.invalid_choice');
    }
    const event = context.event;
    if (!event) return noEvent(context, 'attendance');
    try {
      const entry = await services.clockIn({
        eventId: event.id,
        sessionDate: event.sessionDate,
        memberNo: target.memberNo,
        actorMemberNo: session.member!.memberNo,
        phoneHash: session.phoneHash,
      });
      return {
        state: 'attendance.done',
        context: {
          ...context,
          attendanceSession: event,
          doneLabel: entry.name,
          doneKind: 'clock',
          notice: undefined,
        },
        done: true,
      };
    } catch (error) {
      return invalid(state, context, clockingErrorKey(error));
    }
  }

  if (state === 'attendance.headcount') {
    if (!context.memberContext?.isPresbyter) {
      return {
        state: 'error',
        context: {
          ...context,
          returnState: 'attendance',
          messageKey: 'error.not_senior',
          notice: undefined,
        },
        done: false,
      };
    }
    if (value === '1') {
      return {
        state: 'attendance.headcount.mode',
        context: {
          ...context,
          headcountCorrecting: false,
          headcountPending: undefined,
          notice: undefined,
        },
        done: false,
      };
    }
    if (value === '2') {
      if (!context.headcount) return invalid(state, context, 'error.invalid_choice');
      return {
        state: 'attendance.headcount.mode',
        context: {
          ...context,
          headcountCorrecting: true,
          headcountPending: undefined,
          notice: undefined,
        },
        done: false,
      };
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'attendance.headcount.mode') {
    const index = /^\d+$/.test(value) ? Number(value) : 0;
    const entry = HEADCOUNT_ENTRIES[index - 1];
    if (!entry) return invalid(state, context, 'error.invalid_choice');
    const next: UssdContext = {
      ...context,
      headcountMode: entry.mode,
      headcountPending: undefined,
      notice: undefined,
    };
    // The two ordinary lanes share a remembered mode; a specialised lane is its
    // own entry and must not overwrite that memory (HC-26).
    if (entry.mode === 'adults' || entry.mode === 'children') {
      next.headcountLastMode = entry.mode;
    }
    return { state: 'attendance.headcount.entry', context: next, done: false };
  }

  if (state === 'attendance.headcount.entry') {
    const parts = value.split(/[\s,/]+/).filter(Boolean);
    if (parts.length !== 3 || parts.some((part) => !/^\d+$/.test(part))) {
      return invalid(state, context, 'error.invalid_headcount');
    }
    const [first, second, third] = parts.map(Number) as [number, number, number];
    if ([first, second, third].some((count) => count > 10_000)) {
      return invalid(state, context, 'error.invalid_headcount');
    }
    if (first + second + third > 30_000) {
      return invalid(state, context, 'error.invalid_headcount');
    }
    return {
      state: 'attendance.headcount.confirm',
      context: {
        ...context,
        headcountPending: {
          mode: context.headcountMode ?? 'adults',
          counts: [first, second, third],
        },
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'attendance.headcount.confirm') {
    if (value === '2') {
      return {
        state: 'attendance.headcount.entry',
        context: { ...context, headcountPending: undefined, notice: undefined },
        done: false,
      };
    }
    if (value !== '1') return invalid(state, context, 'error.invalid_choice');
    const event = context.event;
    const pending = context.headcountPending;
    if (!event || !pending) return invalid(state, context, 'error.invalid_choice');
    try {
      const headcount = await services.recordHeadcount({
        eventId: event.id,
        sessionDate: event.sessionDate,
        mode: pending.mode,
        counts: pending.counts,
        supersedesId: context.headcountCorrecting ? context.headcount?.id : undefined,
        phoneHash: session.phoneHash,
      });
      return {
        state: 'attendance.headcount.done',
        context: {
          ...context,
          headcount,
          headcountTotal: headcount.total,
          headcountPending: undefined,
          headcountCorrecting: false,
          headcountLastMode:
            pending.mode === 'adults' || pending.mode === 'children'
              ? pending.mode
              : context.headcountLastMode,
          notice: undefined,
        },
        done: false,
      };
    } catch (error) {
      return invalid(state, context, headcountErrorKey(error));
    }
  }

  if (state === 'attendance.headcount.done') {
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'attendance.delegate') {
    let target: { memberNo: string; name: string };
    try {
      target = await services.memberByNo(value);
    } catch {
      return invalid(state, context, 'error.invalid_choice');
    }
    return {
      state: 'attendance.delegate_reason',
      context: {
        ...context,
        delegateMemberNo: target.memberNo,
        delegateName: target.name,
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'attendance.delegate_reason') {
    const reason = value.trim();
    if (reason.length < 3) return invalid(state, context, 'error.invalid_choice');
    const event = context.event;
    if (!event) return noEvent(context, 'attendance');
    try {
      const delegation = await services.delegate({
        eventId: event.id,
        sessionDate: event.sessionDate,
        fromMemberNo: session.member!.memberNo,
        toMemberNo: context.delegateMemberNo ?? '',
        reason,
        phoneHash: session.phoneHash,
      });
      return {
        state: 'attendance.done',
        context: {
          ...context,
          attendanceSession: event,
          doneLabel: delegation.toName,
          doneKind: 'delegate',
          notice: undefined,
        },
        done: true,
      };
    } catch (error) {
      return invalid(state, context, clockingErrorKey(error));
    }
  }

  if (state === 'welfare.list') {
    const page = context.welfarePage ?? 0;
    const all = context.welfareProducts ?? [];
    const visible = all.slice(
      page * WELFARE_PRODUCT_PAGE_SIZE,
      (page + 1) * WELFARE_PRODUCT_PAGE_SIZE,
    );
    if (value === '0') {
      if (!(all.length > (page + 1) * WELFARE_PRODUCT_PAGE_SIZE)) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return {
        state,
        context: { ...context, welfarePage: page + 1, notice: undefined },
        done: false,
      };
    }
    if (value === '8') {
      if (!screenIsOpen(session, 'welfare.my_services')) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return openWelfareServices(context, services, session);
    }
    if (!screenIsOpen(session, 'welfare.product')) {
      return invalid(state, context, 'error.invalid_choice');
    }
    if (!/^\d+$/.test(value)) return invalid(state, context, 'error.invalid_choice');
    const index = Number(value);
    if (index < 1 || index > visible.length) {
      return invalid(state, context, 'error.invalid_choice');
    }
    return {
      state: 'welfare.product',
      context: {
        ...context,
        welfareProduct: visible[index - 1]!,
        welfareDependents: undefined,
        welfareDependentsPhase: undefined,
        welfareSelectedDependents: undefined,
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'welfare.product') {
    if (value !== '1') return invalid(state, context, 'error.invalid_choice');
    const product = context.welfareProduct;
    if (!product) return invalid(state, context, 'error.invalid_choice');
    if (product.covers === 'household') {
      const dependents = await services.welfareDependents(session.member!.memberNo, product.code);
      return {
        state: 'welfare.dependents',
        context: {
          ...context,
          welfareDependents: dependents,
          welfareDependentsPhase: dependents.length === 0 ? 'none' : 'ask',
          welfareSelectedDependents: [],
          notice: undefined,
        },
        done: false,
      };
    }
    return {
      state: 'welfare.confirm',
      context: {
        ...context,
        welfareDependents: undefined,
        welfareDependentsPhase: undefined,
        welfareSelectedDependents: [],
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'welfare.dependents') {
    const phase = context.welfareDependentsPhase ?? 'none';
    const confirm = (selected: string[]): AdvanceResult => ({
      state: 'welfare.confirm',
      context: {
        ...context,
        welfareSelectedDependents: selected,
        notice: undefined,
      },
      done: false,
    });

    if (phase === 'none') {
      if (value !== '1') return invalid(state, context, 'error.invalid_choice');
      return confirm([]);
    }
    if (phase === 'ask') {
      if (value === '1') {
        return {
          state,
          context: { ...context, welfareDependentsPhase: 'list', notice: undefined },
          done: false,
        };
      }
      if (value === '2') return confirm([]);
      return invalid(state, context, 'error.invalid_choice');
    }

    const visible = context.welfareDependents ?? [];
    const indices = parseSelection(value, visible.length);
    if (!indices || indices.length === 0) {
      return invalid(state, context, 'error.invalid_choice');
    }
    return confirm(indices.map((selection) => visible[selection - 1]!.memberNo));
  }

  if (state === 'welfare.confirm') {
    if (value === '2') {
      return {
        state: 'welfare.product',
        context: {
          ...context,
          welfareDependentsPhase: undefined,
          welfareSelectedDependents: undefined,
          notice: undefined,
        },
        done: false,
      };
    }
    if (value !== '1') return invalid(state, context, 'error.invalid_choice');
    const product = context.welfareProduct;
    if (!product) return invalid(state, context, 'error.invalid_choice');
    try {
      const subscription = await services.subscribeWelfare({
        memberNo: session.member!.memberNo,
        productCode: product.code,
        coveredMemberNos: context.welfareSelectedDependents,
        phoneHash: session.phoneHash,
      });
      return {
        state: 'welfare.done',
        context: { ...context, welfareSubscription: subscription, notice: undefined },
        done: true,
      };
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'not_eligible') {
        return {
          state: 'error',
          context: {
            ...context,
            returnState: 'welfare.list',
            messageKey: 'error.not_eligible',
            notice: undefined,
          },
          done: false,
        };
      }
      return invalid(state, context, 'error.try_again');
    }
  }

  if (state === 'welfare.services') {
    if (value === '0') {
      const all = context.welfareServices ?? [];
      const size = welfareServicePageSize(all, session);
      const page = context.welfareServicesPage ?? 0;
      if (!(all.length > (page + 1) * size)) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return {
        state,
        context: { ...context, welfareServicesPage: page + 1, notice: undefined },
        done: false,
      };
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'notifications') {
    const all = context.notifications ?? [];
    if (value === '0') {
      if (!context.notificationCursor) return invalid(state, context, 'error.invalid_choice');
      return openNotifications(
        context,
        services,
        session,
        (context.notificationPage ?? 0) + 1,
        context.notificationCursor,
      );
    }
    if (value === '7') {
      if (!screenIsOpen(session, 'notifications.upcoming')) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return openUpcoming(context, services, session);
    }
    if (value === '8') {
      if (!screenIsOpen(session, 'profile.profile')) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return openProfile(context, services, session);
    }
    if (!screenIsOpen(session, 'notifications.item')) {
      return invalid(state, context, 'error.invalid_choice');
    }
    const index = parseIndex(value, all.length);
    const message = index === null ? undefined : all[index - 1];
    if (!message) return invalid(state, context, 'error.invalid_choice');
    // The summary's `3` is offered only when the event carries a live period.
    const period = await services.notificationPeriod(message.eventId);
    return {
      state: 'notifications.item',
      context: {
        ...context,
        selectedMessage: message,
        notificationPeriod: period ?? undefined,
        bodyPage: undefined,
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'notifications.upcoming') {
    if (value === '0') {
      const all = context.upcoming ?? [];
      const size = notificationPageSize(session);
      const page = context.upcomingPage ?? 0;
      if (!(all.length > (page + 1) * size)) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return {
        state,
        context: { ...context, upcomingPage: page + 1, notice: undefined },
        done: false,
      };
    }
    // Rows are inert display lines; only 0, 9 and 00 accept input.
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'notifications.item') {
    const message = context.selectedMessage;
    if (!message) return invalid(state, context, 'error.invalid_choice');
    if (value === '1') {
      // `1 Open` marks read on the keypress, never inside a render (N-11).
      try {
        const opened =
          message.readAt === null
            ? await services.notificationMarkRead(session.member!.memberNo, message.id)
            : message;
        return {
          state: 'notifications.body',
          context: { ...context, selectedMessage: opened, bodyPage: 0, notice: undefined },
          done: false,
        };
      } catch (error) {
        return notificationRefuse(context, 'notifications', notificationRefusal(error));
      }
    }
    if (value === '2') {
      if ((message.kind !== 'event' && message.kind !== 'reminder') || !message.eventId) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return {
        state: 'notifications.duration',
        context: {
          ...context,
          returnState: 'notifications.item',
          durationScope: {
            kind: 'mute',
            scopeType: 'event',
            scopeId: message.eventId,
            name: message.eventName ?? message.title,
          },
          notice: undefined,
        },
        done: false,
      };
    }
    if (value === '3') {
      const period = context.notificationPeriod;
      if ((message.kind !== 'event' && message.kind !== 'reminder') || !period) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return {
        state: 'notifications.duration',
        context: {
          ...context,
          returnState: 'notifications.item',
          durationScope: {
            kind: 'mute',
            scopeType: 'period',
            scopeId: period.id,
            name: period.name,
          },
          notice: undefined,
        },
        done: false,
      };
    }
    if (value === '4') {
      if (message.readAt !== null) return invalid(state, context, 'error.invalid_choice');
      try {
        await services.notificationMarkRead(session.member!.memberNo, message.id);
        // A read item returns to a refreshed inbox: the pending list stays the focus.
        return openNotifications(context, services, session, 0);
      } catch (error) {
        return notificationRefuse(context, 'notifications', notificationRefusal(error));
      }
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'notifications.body') {
    if (value !== '0') return invalid(state, context, 'error.invalid_choice');
    const page = context.bodyPage ?? 0;
    if (page + 1 >= bodyPages(context, session).length) {
      return invalid(state, context, 'error.invalid_choice');
    }
    return {
      state,
      context: { ...context, bodyPage: page + 1, notice: undefined },
      done: false,
    };
  }

  if (state === 'notifications.duration') {
    const durations: Record<string, 30 | 90 | 365> = { '1': 30, '2': 90, '3': 365 };
    const durationDays = durations[value];
    const scope = context.durationScope;
    if (!durationDays || !scope) return invalid(state, context, 'error.invalid_choice');
    const memberNo = session.member!.memberNo;
    try {
      if (scope.kind === 'mute') {
        const row = await services.notificationCreateMute(memberNo, {
          scopeType: scope.scopeType,
          scopeId: scope.scopeId,
          durationDays,
        });
        if (context.returnState === 'notifications.event_reminders') {
          return refreshReminderList(context, services, session);
        }
        return {
          state: 'notifications.muted',
          context: { ...context, selectedPreference: row, notice: undefined },
          done: false,
        };
      }
      // `createBlock` writes the system inbox message and makes the one
      // best-effort send; the screen never sends a second notice (N-10).
      const row = await services.notificationCreateBlock(memberNo, {
        channel: scope.channel,
        durationDays,
      });
      return {
        state: 'notifications.block_done',
        context: { ...context, selectedPreference: row, notice: undefined },
        done: false,
      };
    } catch (error) {
      return notificationRefuse(
        context,
        scope.kind === 'mute' ? 'notifications' : 'notifications.blocked',
        notificationRefusal(error),
      );
    }
  }

  if (state === 'notifications.muted') {
    // The confirmation accepts no digits; `9` re-reads the inbox and `00` returns.
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'notifications.muted_items' || state === 'notifications.blocked') {
    // handled below
  }

  if (state === 'notifications.settings') {
    if (value === '1') {
      return {
        state: 'notifications.muted_items',
        context: {
          ...context,
          mutes: context.settingsView?.mutes ?? context.mutes ?? [],
          notificationPage: 0,
          notice: undefined,
        },
        done: false,
      };
    }
    if (value === '2') {
      return {
        state: 'notifications.blocked',
        context: {
          ...context,
          blocks: context.settingsView?.blocks ?? context.blocks ?? [],
          notificationPage: 0,
          notice: undefined,
        },
        done: false,
      };
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'notifications.muted_items') {
    const all = context.mutes ?? [];
    const size = notificationPageSize(session);
    const page = context.notificationPage ?? 0;
    const visible = all.slice(page * size, (page + 1) * size);
    if (value === '0') {
      if (!(all.length > (page + 1) * size)) return invalid(state, context, 'error.invalid_choice');
      return {
        state,
        context: { ...context, notificationPage: page + 1, notice: undefined },
        done: false,
      };
    }
    const index = parseIndex(value, visible.length);
    const row = index === null ? undefined : visible[index - 1];
    if (!row) return invalid(state, context, 'error.invalid_choice');
    return {
      state: 'notifications.mute',
      context: { ...context, selectedPreference: row, notice: undefined },
      done: false,
    };
  }

  if (state === 'notifications.mute') {
    const row = context.selectedPreference;
    if (value !== '1' || !row || row.kind === 'channel_block') {
      return invalid(state, context, 'error.invalid_choice');
    }
    try {
      // A member's own lift records no authorisation pair (N-11).
      await services.notificationLiftMute(session.member!.memberNo, row.id);
      const view = await services.notificationSettings(session.member!.memberNo);
      return {
        state: 'notifications.muted_items',
        context: {
          ...context,
          settingsView: view,
          mutes: view.mutes,
          blocks: view.blocks,
          notificationPage: 0,
          selectedPreference: undefined,
          notice: undefined,
        },
        done: false,
      };
    } catch (error) {
      return notificationRefuse(context, 'notifications.muted_items', notificationRefusal(error));
    }
  }

  if (state === 'notifications.blocked') {
    const all = context.blocks ?? [];
    const size = notificationPageSize(session);
    const page = context.notificationPage ?? 0;
    const visible = all.slice(page * size, (page + 1) * size);
    if (value === '1') {
      return {
        state: 'notifications.block_channel',
        context: { ...context, notice: undefined },
        done: false,
      };
    }
    if (value === '0') {
      if (!(all.length > (page + 1) * size)) return invalid(state, context, 'error.invalid_choice');
      return {
        state,
        context: { ...context, notificationPage: page + 1, notice: undefined },
        done: false,
      };
    }
    // The blocks are numbered from 2, under `1 Add a block`.
    const index = /^\d+$/.test(value) ? Number(value) : 0;
    const row = index >= 2 && index <= visible.length + 1 ? visible[index - 2] : undefined;
    if (!row) return invalid(state, context, 'error.invalid_choice');
    return {
      state: 'notifications.block',
      context: { ...context, selectedPreference: row, notice: undefined },
      done: false,
    };
  }

  if (state === 'notifications.block_channel') {
    const channels: Record<string, 'email' | 'whatsapp' | 'sms'> = {
      '1': 'email',
      '2': 'whatsapp',
      '3': 'sms',
    };
    const channel = channels[value];
    if (!channel) return invalid(state, context, 'error.invalid_choice');
    return {
      state: 'notifications.duration',
      context: {
        ...context,
        returnState: 'notifications.block_channel',
        durationScope: { kind: 'block', channel },
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'notifications.block_done') {
    // The confirmation accepts no digits; `9` re-reads the inbox and `00` returns.
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'notifications.block') {
    const row = context.selectedPreference;
    if (value !== '1' || !row || row.kind !== 'channel_block') {
      return invalid(state, context, 'error.invalid_choice');
    }
    try {
      await services.notificationLiftBlock(session.member!.memberNo, row.id);
      const view = await services.notificationSettings(session.member!.memberNo);
      return {
        state: 'notifications.blocked',
        context: {
          ...context,
          settingsView: view,
          mutes: view.mutes,
          blocks: view.blocks,
          notificationPage: 0,
          selectedPreference: undefined,
          notice: undefined,
        },
        done: false,
      };
    } catch (error) {
      return notificationRefuse(context, 'notifications.blocked', notificationRefusal(error));
    }
  }

  if (state === 'notifications.event_reminders' || state === 'notifications.pledge_reminders') {
    const all = context.reminders ?? [];
    const size = notificationPageSize(session);
    const page = context.notificationPage ?? 0;
    if (value === '0') {
      if (!(all.length > (page + 1) * size)) return invalid(state, context, 'error.invalid_choice');
      return refreshReminderList({ ...context, notificationPage: page + 1 }, services, session);
    }
    if (value === '4') {
      const memberNo = session.member!.memberNo;
      try {
        const channels = orderedReminderChannels(
          await services.notificationReminderChannels(memberNo),
        );
        const draft: UssdReminderDraft =
          state === 'notifications.pledge_reminders' && context.selectedPledge
            ? {
                mode: 'add',
                kind: 'pledge',
                pledgeId: context.selectedPledge.id,
                eventId: context.selectedPledge.eventId,
                label: context.selectedPledge.offeringName,
                channel: channels[0]?.channel,
              }
            : {
                mode: 'add',
                kind: 'event',
                eventId: context.selectedEventReminderContext?.id,
                label: context.selectedEventReminderContext?.name,
                channel: channels[0]?.channel,
              };
        return {
          state: 'notifications.reminder_add',
          context: {
            ...context,
            reminderDraft: draft,
            reminderChannels: channels,
            remindersBack: context.remindersBack,
            remindersList: state,
            notice: undefined,
          },
          done: false,
        };
      } catch (error) {
        return notificationRefuse(context, state, notificationRefusal(error));
      }
    }
    if (value === '5') {
      return openQuietHours(context, services, session, state);
    }
    if (state === 'notifications.event_reminders' && value === '6') {
      const event = context.selectedEventReminderContext;
      if (!event || context.eventMuteUntil) return invalid(state, context, 'error.invalid_choice');
      return {
        state: 'notifications.duration',
        context: {
          ...context,
          returnState: 'notifications.event_reminders',
          durationScope: {
            kind: 'mute',
            scopeType: 'event',
            scopeId: event.id,
            name: event.name,
          },
          notice: undefined,
        },
        done: false,
      };
    }
    const visible = all.slice(page * size, (page + 1) * size);
    const index = parseIndex(value, visible.length);
    const row = index === null ? undefined : visible[index - 1];
    if (!row) return invalid(state, context, 'error.invalid_choice');
    return {
      state: 'notifications.reminder',
      context: {
        ...context,
        selectedReminder: row,
        remindersList: state,
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'notifications.member_date_reminders') {
    if (value !== '1' || !session.member) return invalid(state, context, 'error.invalid_choice');
    const optedOut = context.settingsView?.lifeEventOptOut === true;
    try {
      const settingsView = await services.notificationSettingsUpdate(session.member.memberNo, {
        lifeEventOptOut: !optedOut,
      });
      const event = context.selectedEventReminderContext;
      const details = event
        ? await services.memberDateNotices(session.member.memberNo, event.id)
        : { eventName: '', notices: [] };
      return {
        state: 'notifications.member_date_reminders',
        context: {
          ...context,
          settingsView,
          memberDateNotices: details.notices,
          notice: optedOut ? 'notifications.life_opt_in_done' : 'notifications.life_opt_out_done',
        },
        done: false,
      };
    } catch (error) {
      return notificationRefuse(
        context,
        'notifications.member_date_reminders',
        notificationRefusal(error),
      );
    }
  }

  if (state === 'notifications.reminder') {
    const row = context.selectedReminder;
    if (!row) return invalid(state, context, 'error.invalid_choice');
    const memberNo = session.member!.memberNo;
    if (value === '1') {
      return {
        state: 'notifications.reminder_date',
        context: {
          ...context,
          reminderDraft: {
            mode: 'move',
            kind: row.kind,
            id: row.id,
            pledgeId: row.pledgeId ?? undefined,
            eventId: row.eventId,
            label: row.label,
            eventName: row.eventName,
            scheduledFor: row.scheduledFor,
            channel: row.channel,
          },
          notice: undefined,
        },
        done: false,
      };
    }
    if (value === '2') {
      try {
        const channels = orderedReminderChannels(
          await services.notificationReminderChannels(memberNo),
        );
        return {
          state: 'notifications.reminder_channel',
          context: {
            ...context,
            reminderChannels: channels,
            reminderDraft: {
              mode: 'channel',
              kind: row.kind,
              id: row.id,
              label: row.label,
              eventName: row.eventName,
              scheduledFor: row.scheduledFor,
              channel: row.channel,
            },
            notice: undefined,
          },
          done: false,
        };
      } catch (error) {
        return notificationRefuse(context, 'notifications.reminder', notificationRefusal(error));
      }
    }
    if (value === '3') {
      return {
        state: 'notifications.reminder_cancel',
        context: { ...context, selectedReminder: row, notice: undefined },
        done: false,
      };
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'notifications.reminder_add') {
    const draft = context.reminderDraft;
    if (!draft) return invalid(state, context, 'error.invalid_choice');
    const channels = orderedReminderChannels(context.reminderChannels ?? []);
    if (value === '0') {
      if (!draft.date || !draft.channel) return invalid(state, context, 'error.invalid_date');
      try {
        await services.notificationReminderAdd(session.member!.memberNo, {
          kind: draft.kind ?? 'event',
          pledgeId: draft.pledgeId,
          eventId: draft.eventId,
          scheduledFor: draft.date,
          channel: draft.channel,
        });
        return refreshReminderList(context, services, session, 'notifications.reminder_saved');
      } catch (error) {
        return notificationRefuse(
          context,
          'notifications.reminder_add',
          notificationRefusal(error),
        );
      }
    }
    if (/^[0-9\s-]+$/.test(value)) {
      const digits = value.replace(/\D/g, '');
      if (digits.length === 8) {
        const parsed = parseUssdDate(digits, todayIso());
        if (!parsed) return invalid(state, context, 'error.invalid_date');
        return {
          state,
          context: { ...context, reminderDraft: { ...draft, date: parsed }, notice: undefined },
          done: false,
        };
      }
    }
    const index = parseIndex(value, channels.length);
    const choice = index === null ? undefined : channels[index - 1];
    if (choice) {
      return {
        state,
        context: {
          ...context,
          reminderDraft: { ...draft, channel: choice.channel },
          notice: undefined,
        },
        done: false,
      };
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'notifications.reminder_date') {
    const draft = context.reminderDraft;
    if (!draft) return invalid(state, context, 'error.invalid_choice');
    const digits = value.replace(/\D/g, '');
    const date = digits.length === 8 ? parseUssdDate(digits, todayIso()) : null;
    if (!date) return invalid(state, context, 'error.invalid_date');
    if (draft.mode === 'move' && draft.kind && draft.id) {
      try {
        await services.notificationReminderEdit(
          session.member!.memberNo,
          { kind: draft.kind, id: draft.id },
          { scheduledFor: date },
        );
        return refreshReminderList(context, services, session, 'notifications.reminder_saved');
      } catch (error) {
        return notificationRefuse(
          context,
          'notifications.reminder_date',
          notificationRefusal(error),
        );
      }
    }
    return {
      state: 'notifications.reminder_add',
      context: { ...context, reminderDraft: { ...draft, date }, notice: undefined },
      done: false,
    };
  }

  if (state === 'notifications.reminder_channel') {
    const draft = context.reminderDraft;
    if (!draft) return invalid(state, context, 'error.invalid_choice');
    const all = orderedReminderChannels(context.reminderChannels ?? []);
    const visible =
      draft.mode === 'channel' ? all.filter((entry) => entry.channel !== draft.channel) : all;
    const index = parseIndex(value, visible.length);
    const choice = index === null ? undefined : visible[index - 1];
    if (!choice) return invalid(state, context, 'error.invalid_choice');
    if (draft.mode === 'channel' && draft.kind && draft.id) {
      try {
        await services.notificationReminderEdit(
          session.member!.memberNo,
          { kind: draft.kind, id: draft.id },
          { channel: choice.channel },
        );
        return refreshReminderList(context, services, session, 'notifications.reminder_saved');
      } catch (error) {
        return notificationRefuse(
          context,
          'notifications.reminder_channel',
          notificationRefusal(error),
        );
      }
    }
    return {
      state: 'notifications.reminder_add',
      context: {
        ...context,
        reminderDraft: { ...draft, channel: choice.channel },
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'notifications.reminder_cancel') {
    const row = context.selectedReminder;
    if (!row) return invalid(state, context, 'error.invalid_choice');
    if (value === '2') {
      return {
        state: 'notifications.reminder',
        context: { ...context, notice: undefined },
        done: false,
      };
    }
    if (value !== '1') return invalid(state, context, 'error.invalid_choice');
    try {
      await services.notificationReminderCancel(session.member!.memberNo, {
        kind: row.kind,
        id: row.id,
      });
      return refreshReminderList(context, services, session, 'notifications.reminder_cancelled');
    } catch (error) {
      return notificationRefuse(
        context,
        'notifications.reminder_cancel',
        notificationRefusal(error),
      );
    }
  }

  if (state === 'notifications.quiet') {
    if (value === '1') {
      return {
        state: 'notifications.quiet_start',
        context: { ...context, notice: undefined },
        done: false,
      };
    }
    if (value === '2') {
      return {
        state: 'notifications.quiet_hours',
        context: { ...context, notice: undefined },
        done: false,
      };
    }
    if (value === '3') {
      const { from, hours, on } = quietValues(context);
      try {
        const view = await services.notificationSettingsUpdate(session.member!.memberNo, {
          quietFrom: on ? null : from,
          quietHours: on ? null : hours,
        });
        return {
          state: 'notifications.quiet',
          context: {
            ...context,
            settingsView: view,
            quietFromDraft: undefined,
            quietHoursDraft: undefined,
            notice: 'notifications.quiet_saved',
          },
          done: false,
        };
      } catch (error) {
        return notificationRefuse(context, 'notifications.quiet', notificationRefusal(error));
      }
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'notifications.quiet_start') {
    const digits = value.replace(/\D/g, '');
    if (!/^([01]\d|2[0-3])([0-5]\d)$/.test(digits)) {
      return invalid(state, context, 'error.invalid_date');
    }
    const quietFromDraft = `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
    return {
      state: 'notifications.quiet',
      context: { ...context, quietFromDraft, notice: undefined },
      done: false,
    };
  }

  if (state === 'notifications.quiet_hours') {
    const hours = Number(value);
    if (!Number.isInteger(hours) || hours < 1 || hours > 4) {
      return invalid(state, context, 'error.invalid_choice');
    }
    return {
      state: 'notifications.quiet',
      context: { ...context, quietHoursDraft: hours, notice: undefined },
      done: false,
    };
  }

  if (state === 'profile') {
    if (value === '2' && session.member) {
      if (!screenIsOpen(session, 'notifications.settings')) {
        return invalid(state, context, 'error.invalid_choice');
      }
      return openNotificationSettings(context, services, session);
    }
    // MR-54/MR-55: only the offered action is accepted; a hidden action (already
    // proven or confirmed) is an invalid choice.
    if (
      value !== '1' ||
      !session.member ||
      !session.member.hasUnprovenContact ||
      session.member.confirmed
    ) {
      return invalid(state, context, 'error.invalid_choice');
    }
    try {
      const sent = await services.startVerification(session.member.memberNo);
      return {
        state: 'verify.sent',
        context: { ...context, verification: sent, notice: undefined },
        done: false,
      };
    } catch (error) {
      // The service's refusals are the officer action's: contactless, throttled
      // or no sender. The notice names the one that applies and keeps 9 Back.
      return {
        state: 'verify.sent',
        context: { ...context, verification: undefined, notice: verificationNotice(error) },
        done: false,
      };
    }
  }

  if (state === 'verify.sent') {
    // The notice accepts no digits; 9 and 00 were handled by the back block.
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'register.code') {
    if (!session.anonymous) return invalid(state, context, 'error.invalid_choice');
    if (!/^\d{6}$/.test(value)) return invalid(state, context, 'error.code_invalid');
    // The registration code owns its event and session; the menu does not.
    return {
      state: 'register.first',
      context: {
        ...baseContext(context),
        code: value,
        event: undefined,
        notice: undefined,
      },
      done: false,
    };
  }

  if (state === 'register.first') {
    const firstName = value.slice(0, 64).trim();
    if (!firstName) return invalid(state, context, 'error.invalid_choice');
    return {
      state: 'register.last',
      context: { ...context, firstName, notice: undefined },
      done: false,
    };
  }

  if (state === 'register.last') {
    const lastName = value.slice(0, 64).trim();
    if (!lastName) return invalid(state, context, 'error.invalid_choice');
    try {
      const result = await services.createRegistration({
        code: context.code ?? '',
        firstName: context.firstName ?? '',
        lastName,
        phoneHash: session.phoneHash,
        phone: session.phone,
      });
      return {
        state: 'register.done',
        context: {
          ...context,
          requestReference: result.reference,
          notice: undefined,
        },
        done: true,
      };
    } catch (error) {
      return invalid(state, context, codeErrorKey(error, 'error.code_used'));
    }
  }

  if (state === 'access.code') {
    if (!session.anonymous) return invalid(state, context, 'error.invalid_choice');
    const normalized = normalizeAccessCode(value);
    try {
      // Every submission is one redemption attempt; the repository consumes the
      // fixed-window slot before validating and answers the generic refusals.
      const verified = await services.redeemEventAccess({
        code: normalized ?? value,
        phoneHash: session.phoneHash,
        anonymous: true,
      });
      return {
        state: 'access.event',
        context: {
          invalid: 0,
          accessCodeId: verified.codeId,
          accessOccurrenceId: verified.occurrenceId,
          accessVerified: verified,
          accessPage: 0,
          notice: undefined,
        },
        done: false,
      };
    } catch (error) {
      const key: GlossaryKey =
        (error as { code?: string }).code === 'too_many_tries'
          ? 'error.too_many_tries'
          : 'error.code_invalid';
      return {
        state: 'access.code',
        context: {
          ...context,
          accessCodeId: undefined,
          accessOccurrenceId: undefined,
          accessVerified: undefined,
          accessPage: undefined,
          invalid: 0,
          notice: key,
        },
        done: false,
      };
    }
  }

  if (state === 'access.event') {
    const verified = context.accessVerified;
    const hasActivities = (verified?.subActivities.length ?? 0) > 0;
    const hasMedia = (verified?.media.length ?? 0) > 0;
    if (value === '1') {
      if (!hasActivities) return invalid(state, context, 'error.invalid_choice');
      return {
        state: 'access.activities',
        context: { ...context, accessPage: 0, notice: undefined },
        done: false,
      };
    }
    if (value === '2') {
      if (!hasMedia) return invalid(state, context, 'error.invalid_choice');
      return {
        state: 'access.media',
        context: { ...context, accessPage: 0, notice: undefined },
        done: false,
      };
    }
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'access.activities') {
    const all = context.accessVerified?.subActivities ?? [];
    const size = mediaPageSize(session);
    const page = context.accessPage ?? 0;
    if (value === '0') {
      if (!(all.length > (page + 1) * size)) return invalid(state, context, 'error.invalid_choice');
      return {
        state,
        context: { ...context, accessPage: page + 1, notice: undefined },
        done: false,
      };
    }
    // Read-only: rows are not selectable; only 0 More, 9 Back and 00 Main.
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'access.media') {
    const all = context.accessVerified?.media ?? [];
    const size = mediaPageSize(session);
    const page = context.accessPage ?? 0;
    if (value === '0') {
      if (!(all.length > (page + 1) * size)) return invalid(state, context, 'error.invalid_choice');
      return {
        state,
        context: { ...context, accessPage: page + 1, notice: undefined },
        done: false,
      };
    }
    // Read-only: never authoring or selecting an item; only 0 More, 9 Back, 00 Main.
    return invalid(state, context, 'error.invalid_choice');
  }

  if (state === 'payments.summary') {
    return invalid(state, context, 'error.invalid_choice');
  }

  return { state, context, done: false };
}
