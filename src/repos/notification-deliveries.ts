import { z } from 'zod';
import { ConflictError, NotFoundError } from '../errors/domain-errors.js';
import { sqlState } from '../errors/sqlstate.js';
import {
  NotificationSendError,
  type NotificationSenders,
} from '../messaging/notification-sender.js';
import {
  DEFAULT_USSD_BUDGET,
  inboxSource,
  renderDerivedInbox,
  renderEmail,
  renderSms,
  renderUssd,
  renderWhatsApp,
  type EmailNode,
  type FlierReference,
} from '../domain/notifications/render.js';
import { flierLinks } from '../domain/notifications/flier-links.js';
import { DEFAULT_PUBLIC_BASE_URL } from '../config/env.js';
import {
  NOTIFICATION_BODY_VARIABLES,
  resolvedValues,
  TRIGGER_EMAIL_BODY_VARIABLES,
  TRIGGER_EMAIL_TEXT_VARIABLES,
  TRIGGER_SMS_VARIABLES,
  TRIGGER_USSD_VARIABLES,
  TRIGGER_WHATSAPP_VARIABLES,
  weekdayName,
  wholeDaysBetween,
  type NotificationValues,
} from '../domain/notifications/variables.js';
import {
  mediaShortAbsoluteUrl,
  mediaShortCode,
  mediaShortDisplayUrl,
} from '../domain/occurrence-media.js';
import {
  admitInstanceMetering,
  syncInstanceMetering,
  syncInstanceMeteringAll,
} from './service-metering.js';
import { reminderPositions, type ReminderInstant } from '../domain/notifications/plan.js';
import {
  cadenceAllows,
  evaluateSkip,
  type Cadence,
  type SkipKind,
} from '../domain/notifications/skip.js';
import {
  DELIVERY_CHANNELS,
  type DeliveryChannel,
  type Destination,
} from '../domain/notifications/recipients.js';
import type {
  NotificationBulkRetryResult,
  NotificationBulkRetryRow,
  NotificationDelivery,
  NotificationDeliveryRow,
  NotificationDeliveryStatusFilter,
  NotificationReplayResult,
  NotificationSummary,
} from '../schemas/notifications.js';
import type { Queue } from '../queue/port.js';
import type { Db, DbClient, ReadDb, Row } from '../db/sql.js';
import {
  eventPeriodId,
  preferenceStates,
  recipientsAt,
  resolveRecipients,
} from './notification-recipients.js';
import { channelSuppressed, suppressionForInstance } from './event-notification-suppressions.js';
import { encodeCursor, decodeCursor, cursorTimestampSchema } from './cursors.js';
import { displayName } from './notification-plans.js';
import { audienceRegister } from './audience-members.js';
import { audienceRules, eventAudiences } from './event-audiences.js';
import { memberMatchesEventAudiences } from '../domain/event-audiences.js';
import { quietHoldUntil } from '../domain/notifications/quiet-hours.js';

/**
 * Fan-out and the send path (N-4, N-5, N-6, N-8; FR-7..FR-11, FR-21).
 *
 * Fan-out writes every inbox message first, in 500-row batches with one
 * transaction per batch, then one delivery per recipient and channel. The
 * skip decision is taken by the send path against live state, so a block set
 * after fan-out still applies; a skipped delivery is never retried.
 */

const FANOUT_BATCH_SIZE = 500;
const MAX_ATTEMPTS = 5;

interface InstanceRow extends Row {
  id: string;
  plan_id: string;
  event_id: string;
  kind: SkipKind;
  revision: number;
  slot_id: string | null;
  occurrence_date: string | null;
  occurrence_id: string | null;
  occurrence_member_id: string | null;
  event_type: string;
  occurrence_source: string | null;
  status: string;
  event_name: string;
  event_timezone: string;
  venue_name: string | null;
  period_name: string | null;
  period_id: string | null;
  start_time: string | null;
  end_time: string | null;
  event_end_date: string;
  change_notice_id: string | null;
  inbox_skipped: boolean;
  /** FR-22: the resolved design row this instance froze (0043). */
  flier_id: string | null;
  /** 0050: the append-only trigger source a slot-less trigger instance came from. */
  trigger_source_id: string | null;
}

interface NoticeRow extends Row {
  id: string;
  title: string;
  body_text: string;
  whatsapp_template: string | null;
  whatsapp_parameters: unknown;
  email_subject: string | null;
  email_body_text: string | null;
  /** The per-channel document; the truth at fan-out (FR-83). */
  content: unknown;
}

/** The notice's validated document as stored; every channel may still carry atoms. */
interface NoticeDocument {
  sms?: { text?: string };
  inbox?: { text?: string };
  email?: { subject?: string; text?: string };
  whatsapp?: { template?: string; parameters?: unknown };
}

function noticeDocument(notice: NoticeRow): NoticeDocument {
  const content = notice.content;
  return content && typeof content === 'object' ? (content as NoticeDocument) : {};
}

/** A frozen template revision's `kind -> channel -> payload` and slot overrides. */
interface FrozenContent {
  kinds: Partial<Record<SkipKind, FrozenPayload>>;
  slotOverrides?: Record<string, FrozenPayload>;
}

interface FrozenPayload {
  email?: { subject: string; body: unknown; bodyText: string };
  whatsapp?: { templateName: string; parameterMap: Record<string, number> };
  sms?: { bodyText: string };
  ussd?: { bodyText: string };
}

interface FrozenRevision {
  template_id: string;
  template_revision: number;
  default_snapshot: Record<string, unknown>;
  content: FrozenContent;
}

interface DeliveryRow extends Row {
  id: string;
  instance_id: string;
  member_id: string;
  member_no: string;
  message_id: string | null;
  channel: DeliveryChannel;
  routed_via: 'own' | 'guardian';
  contact_id: string | null;
  destination_masked: string | null;
  status: 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';
  skip_reason: NotificationDelivery['skipReason'];
  attempts: number;
  last_error_code: NotificationDelivery['lastErrorCode'];
  sent_at: Date | string | null;
  created_at: Date | string;
}

interface MemberRow extends Row {
  id: string;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  other_names: string | null;
}

function iso(value: Date | string | null): string | null {
  if (value === null) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toDelivery(row: DeliveryRow): NotificationDelivery {
  return {
    id: row.id,
    instanceId: row.instance_id,
    memberId: row.member_id,
    memberNo: row.member_no,
    channel: row.channel,
    routedVia: row.routed_via,
    contactId: row.contact_id,
    destinationMasked: row.destination_masked,
    status: row.status,
    skipReason: row.skip_reason,
    attempts: Number(row.attempts),
    lastErrorCode: row.last_error_code,
    sentAt: iso(row.sent_at),
    createdAt: iso(row.created_at)!,
  };
}

const INSTANCE_SQL = `
  select i.id, i.plan_id, i.kind, i.revision, i.slot_id, i.occurrence_date::text as occurrence_date,
         i.occurrence_id, o.member_id as occurrence_member_id,
         i.status, i.change_notice_id, i.inbox_skipped, i.flier_id, i.trigger_source_id,
         p.event_id, e.event_type, e.occurrence_source,
         e.name as event_name, e.timezone as event_timezone, e.venue_name,
         e.period_name, e.period_id, e.start_time, e.end_time,
         coalesce(
           case when e.event_type = 'non_attended' then e.end_date::text else null end,
           (select max(o.date) from event_occurrences o where o.event_id = e.id)::text,
           (e.created_at at time zone e.timezone)::date::text
         ) as event_end_date
    from notification_slot_instances i
    join notification_plans p on p.id = i.plan_id
    join events e on e.id = p.event_id
    left join event_occurrences o on o.id = i.occurrence_id`;

async function loadInstance(client: DbClient, instanceId: string): Promise<InstanceRow | null> {
  const [row] = await client.query<InstanceRow>(`${INSTANCE_SQL} where i.id = $1`, [instanceId]);
  return row ?? null;
}

async function loadNotice(client: DbClient, id: string): Promise<NoticeRow | null> {
  const [row] = await client.query<NoticeRow>(
    `select id, title, body_text, whatsapp_template, whatsapp_parameters,
            email_subject, email_body_text, content
       from notification_change_notices where id = $1`,
    [id],
  );
  return row ?? null;
}

async function member(client: DbClient, memberId: string): Promise<MemberRow | null> {
  const [row] = await client.query<MemberRow>(
    `select id, member_no, first_name, last_name, other_names from members where id = $1`,
    [memberId],
  );
  return row ?? null;
}

async function frozenRevision(
  client: DbClient,
  planId: string,
  revision: number,
): Promise<FrozenRevision | null> {
  const [row] = await client.query<{
    template_id: string;
    template_revision: number;
    default_snapshot: unknown;
    content: unknown;
  }>(
    `select r.template_id, r.template_revision, r.default_snapshot, tr.content
       from notification_plan_revisions r
       join notification_template_revisions tr
         on tr.template_id = r.template_id and tr.revision = r.template_revision
      where r.plan_id = $1 and r.revision = $2`,
    [planId, revision],
  );
  if (!row) return null;
  return {
    template_id: row.template_id,
    template_revision: row.template_revision,
    default_snapshot: (row.default_snapshot as Record<string, unknown>) ?? {},
    content: (row.content as FrozenContent) ?? { kinds: {} },
  };
}

async function templateSlotId(client: DbClient, instance: InstanceRow): Promise<string | null> {
  if (!instance.slot_id) return null;
  const [row] = await client.query<{ slot_id: string }>(
    'select slot_id from notification_plan_slots where id = $1',
    [instance.slot_id],
  );
  return row?.slot_id ?? null;
}

/** The payload a slot sends on a channel: its override, else its kind (FR-13, FR-70). */
function payloadForChannel(
  content: FrozenContent,
  slotId: string | null,
  kind: SkipKind,
): FrozenPayload | undefined {
  const override = slotId ? content.slotOverrides?.[slotId] : undefined;
  return override ?? content.kinds[kind];
}

interface BodyContext {
  title: string;
  /** The inbox body; null when the slot carries no SMS body (FR-84). */
  body: string | null;
  /** True when the inbox body is the SMS body it inherits (N-9 short link). */
  bodyDerived: boolean;
  flier: FlierReference | null;
  /** The event date for the variables; the instance's snapshot when it has one. */
  date: string | null;
  startTime: string | null;
  endTime: string | null;
  eventEndDate: string;
  churchName: string;
  emailSignature: string;
  emailReplyTo: string | null;
  content: FrozenContent;
  slotId: string | null;
  /** A change notice carries WhatsApp only when its document binds a template. */
  noticeWhatsapp: boolean;
  /** The reminder's 1-based position in its run-up and the run-up's size (FR-14). */
  reminderNumber: string | null;
  reminderCount: string | null;
  /** Trigger content values (event-occurrence-media Q14). */
  triggerKind: SkipKind | null;
  subActivityName: string | null;
  mediaTitle: string | null;
  /** The canonical shortened link, absolute `https://<short-host>/<code>`. */
  mediaUrlAbsolute: string | null;
  /** The handset form `<short-host>/<code>` with no scheme (USSD/inbox). */
  mediaUrlDisplay: string | null;
}

interface TriggerSourceRow extends Row {
  kind: string;
  payload: unknown;
}

function triggerValues(
  source: TriggerSourceRow | null,
  mediaShortBaseUrl: string,
): {
  triggerKind: string | null;
  subActivityName: string | null;
  mediaTitle: string | null;
  mediaUrlAbsolute: string | null;
  mediaUrlDisplay: string | null;
} {
  if (!source) {
    return {
      triggerKind: null,
      subActivityName: null,
      mediaTitle: null,
      mediaUrlAbsolute: null,
      mediaUrlDisplay: null,
    };
  }
  const payload =
    source.payload && typeof source.payload === 'object'
      ? (source.payload as Record<string, unknown>)
      : {};
  const subActivityName =
    typeof payload.subActivityName === 'string' ? payload.subActivityName : null;
  const mediaTitle = typeof payload.mediaTitle === 'string' ? payload.mediaTitle : null;
  const token = typeof payload.mediaToken === 'string' ? payload.mediaToken : null;
  const code = token ? mediaShortCode(token) : null;
  return {
    triggerKind: source.kind,
    subActivityName,
    mediaTitle,
    mediaUrlAbsolute: code ? mediaShortAbsoluteUrl(mediaShortBaseUrl, code) : null,
    mediaUrlDisplay: code ? mediaShortDisplayUrl(mediaShortBaseUrl, code) : null,
  };
}

async function bodyContext(
  client: DbClient,
  instance: InstanceRow,
  _now: Date,
  publicBaseUrl: string,
  mediaShortBaseUrl: string = publicBaseUrl,
): Promise<BodyContext> {
  const frozen = await frozenRevision(client, instance.plan_id, instance.revision);
  // FR-22: the instance froze its resolved design row; a marker row has no
  // token and reads text-only, exactly as an absent chain does.
  const flier = instance.flier_id
    ? (
        await client.query<{ token: string; content_type: string }>(
          `select token, content_type from event_fliers
            where id = $1 and token is not null`,
          [instance.flier_id],
        )
      )[0]
    : undefined;
  const flierRef: FlierReference | null = flier
    ? {
        token: flier.token,
        contentType: flier.content_type as FlierReference['contentType'],
        ...flierLinks(publicBaseUrl, flier.token),
      }
    : null;
  const snapshot = frozen?.default_snapshot ?? {};
  const churchName = (snapshot.churchName as string) ?? 'The Church';
  const [triggerSource] = instance.trigger_source_id
    ? await client.query<TriggerSourceRow>(
        `select kind, payload from occurrence_trigger_sources where id = $1`,
        [instance.trigger_source_id],
      )
    : [];
  const trigger = triggerValues(triggerSource ?? null, mediaShortBaseUrl);

  if (instance.kind === 'change' && instance.change_notice_id) {
    const notice = await loadNotice(client, instance.change_notice_id);
    if (!notice) throw new NotFoundError('The change notice was not found');
    return {
      title: notice.title,
      body: noticeDocument(notice).inbox?.text ?? notice.body_text,
      bodyDerived: false,
      flier: flierRef,
      date: instance.occurrence_date,
      startTime: instance.start_time,
      endTime: instance.end_time,
      eventEndDate: instance.event_end_date,
      churchName,
      emailSignature: (snapshot.emailSignature as string) ?? '',
      emailReplyTo: (snapshot.emailReplyTo as string | null) ?? null,
      content: frozen?.content ?? { kinds: {} },
      slotId: null,
      noticeWhatsapp: noticeDocument(notice).whatsapp !== undefined,
      reminderNumber: null,
      reminderCount: null,
      triggerKind: null,
      subActivityName: null,
      mediaTitle: null,
      mediaUrlAbsolute: null,
      mediaUrlDisplay: null,
    };
  }

  const slotId = await templateSlotId(client, instance);
  const payload = payloadForChannel(frozen?.content ?? { kinds: {} }, slotId, instance.kind);
  const reminder = await reminderPosition(client, instance);
  // The one place that decides the inbox body: a customised `ussd` body, else the
  // SMS body the inbox inherits, else null (FR-70, AC-85, AC-90). The preview calls
  // the same helper, so the block an officer sees is the body the member receives.
  const inbox = inboxSource(payload);
  const body = inbox?.text ?? null;
  const bodyDerived = inbox?.derived ?? false;
  const [occurrence] = instance.occurrence_id
    ? await client.query<{ start_time: string | null; end_time: string | null }>(
        `select start_time, end_time from event_occurrences where id = $1`,
        [instance.occurrence_id],
      )
    : instance.occurrence_date
      ? await client.query<{ start_time: string | null; end_time: string | null }>(
          `select start_time, end_time from event_occurrences
            where event_id = $1 and date = $2 and member_id is null`,
          [instance.event_id, instance.occurrence_date],
        )
      : [];
  return {
    title: `${instance.event_name} (${instance.kind})`,
    body,
    bodyDerived,
    flier: flierRef,
    date: instance.occurrence_date,
    startTime: occurrence?.start_time ?? instance.start_time,
    endTime: occurrence?.end_time ?? instance.end_time,
    eventEndDate: instance.event_end_date,
    churchName,
    emailSignature: (snapshot.emailSignature as string) ?? '',
    emailReplyTo: (snapshot.emailReplyTo as string | null) ?? null,
    content: frozen?.content ?? { kinds: {} },
    slotId,
    noticeWhatsapp: false,
    reminderNumber: reminder.number,
    reminderCount: reminder.count,
    triggerKind: (trigger.triggerKind as SkipKind | null) ?? null,
    subActivityName: trigger.subActivityName,
    mediaTitle: trigger.mediaTitle,
    mediaUrlAbsolute: trigger.mediaUrlAbsolute,
    mediaUrlDisplay: trigger.mediaUrlDisplay,
  };
}

/**
 * FR-14's positional names, read through the one resolver the preview also
 * calls: rank the plan revision's scheduled reminders by resolved `sendAt`,
 * then the slot's `sortOrder`, within the slot's own anchor frame.
 */
async function reminderPosition(
  client: DbClient,
  instance: InstanceRow,
): Promise<{ number: string | null; count: string | null }> {
  if (instance.kind !== 'reminder') return { number: null, count: null };
  const rows = await client.query<{
    id: string;
    anchor: string | null;
    sort_order: number | null;
    send_at: Date | string;
    occurrence_date: string | null;
  }>(
    `select i.id, i.occurrence_date::text as occurrence_date, i.send_at,
            s.anchor, s.sort_order
       from notification_slot_instances i
       left join notification_plan_slots s on s.id = i.slot_id
      where i.plan_id = $1 and i.revision = $2 and i.kind = 'reminder'
        and i.status <> 'cancelled'`,
    [instance.plan_id, instance.revision],
  );
  const entries: ReminderInstant[] = rows.map((row) => ({
    key: row.id,
    kind: 'reminder' as const,
    anchor: (row.anchor ?? 'event_start') as ReminderInstant['anchor'],
    sortOrder: Number(row.sort_order ?? 0),
    sendAt: row.send_at instanceof Date ? row.send_at : new Date(row.send_at),
    occurrenceDate: row.occurrence_date,
  }));
  const position = reminderPositions(entries).get(instance.id);
  return {
    number: position ? String(position.reminderNumber) : null,
    count: position ? String(position.reminderCount) : null,
  };
}

interface RenderMember {
  memberNo: string;
  firstName: string | null;
  lastName: string | null;
  otherNames: string | null;
}

function instanceValues(
  memberRow: RenderMember,
  instance: InstanceRow,
  context: BodyContext,
): NotificationValues {
  return resolvedValues({
    firstName: memberRow.firstName,
    fullName: [memberRow.firstName, memberRow.lastName, memberRow.otherNames]
      .filter(Boolean)
      .join(' '),
    eventName: instance.event_name,
    eventDate: context.date,
    startTime: context.startTime,
    endTime: context.endTime,
    venue: instance.venue_name,
    periodName: instance.period_name,
    memberNo: memberRow.memberNo,
    churchName: context.churchName,
    flierUrl: null,
    occurrenceDate: instance.occurrence_date ?? context.date,
    eventEndDate: context.eventEndDate,
    weekday: weekdayName(instance.occurrence_date ?? context.date),
    daysToGo: wholeDaysBetween(instance.occurrence_date ?? context.date, context.date),
    reminderNumber: context.reminderNumber,
    reminderCount: context.reminderCount,
    subActivityName: context.subActivityName,
    mediaTitle: context.mediaTitle,
    mediaUrl: null,
  });
}

/**
 * The same values with the flier and trigger media URL in the channel's form
 * (N-9, event-occurrence-media Q14): email and SMS carry the absolute
 * `https://<short-host>/<code>` shortened link, the derived inbox and USSD
 * body show `<short-host>/<code>` without the scheme, and WhatsApp carries the
 * title alone (no `mediaUrl` parameter).
 */
function withLinks(
  values: NotificationValues,
  flier: FlierReference | null,
  context: BodyContext,
  form: 'long' | 'short' | 'display',
): NotificationValues {
  return {
    ...values,
    flierUrl: flier ? (form === 'long' ? flier.url : flier.shortUrl) : null,
    mediaUrl: form === 'display' ? context.mediaUrlDisplay : context.mediaUrlAbsolute,
  };
}

function isTriggerKind(kind: string | null): boolean {
  return kind === 'occurrence_opened' || kind === 'activity_start' || kind === 'media_posted';
}

function renderBody(
  template: string,
  memberRow: RenderMember,
  instance: InstanceRow,
  context: BodyContext,
): string {
  const values = withLinks(
    instanceValues(memberRow, instance, context),
    context.flier,
    context,
    'display',
  );
  const trigger = isTriggerKind(context.triggerKind);
  if (context.bodyDerived) {
    return renderDerivedInbox(
      template,
      values,
      DEFAULT_USSD_BUDGET,
      trigger ? TRIGGER_SMS_VARIABLES : undefined,
    ).body;
  }
  return renderUssd(
    template,
    values,
    DEFAULT_USSD_BUDGET,
    trigger ? TRIGGER_USSD_VARIABLES : NOTIFICATION_BODY_VARIABLES,
  ).body;
}

interface FanOutDependencies {
  queue?: Queue;
  /**
   * Rows per insert batch. The production value is 500; a test lowers it so the
   * multi-batch path and its per-batch transaction are exercised rather than assumed.
   */
  batchSize?: number;
  /** The public origin the absolute poster links are minted from (N-9). */
  publicBaseUrl?: string;
  /** The shortened first-party media-link origin (Q17/Q20). */
  mediaShortBaseUrl?: string;
}

/**
 * One instance's fan-out. The claim is the cancel race: a cancellation that
 * lands after the enqueue leaves a `cancelled` row, so this update matches
 * nothing and the job drains as a no-op (AC-9).
 */
export async function fanOutInstance(
  db: Db,
  instanceId: string,
  dependencies: FanOutDependencies = {},
  now: Date = new Date(),
): Promise<void> {
  // A kind or slot suppression created after this job was enqueued stops it here
  // (FR-90, FR-92): no inbox row, no delivery, and the instance is cancelled with
  // the control's note and author.
  const suppression = await suppressionForInstance(db, instanceId);
  if (suppression) {
    await db.query(
      `update notification_slot_instances
          set status = 'cancelled', finished_at = $2,
              cancellation_code = coalesce(cancellation_code, $3),
              cancellation_reason = coalesce(cancellation_reason, $4),
              cancelled_at = coalesce(cancelled_at, $2),
              cancelled_by = coalesce(cancelled_by, $5)
        where id = $1 and status = 'scheduled' and cancellation_code is null`,
      [instanceId, now, suppression.code, suppression.note, suppression.actor],
    );
    return;
  }

  const previewInstance = await loadInstance(db, instanceId);
  if (!previewInstance) return;

  const occurrenceDate =
    previewInstance.occurrence_date ?? (await eventStartDate(db, previewInstance.event_id));
  const members = previewInstance.occurrence_member_id
    ? await (async () => {
        // A member-date occurrence targets that member alone; the audience gate
        // still holds at the occurrence date (archived/purged members drop out).
        const rules = audienceRules(await eventAudiences(db, previewInstance.event_id));
        const register = await audienceRegister(db, occurrenceDate);
        const member = register.find((entry) => entry.id === previewInstance.occurrence_member_id);
        return member && memberMatchesEventAudiences(rules, member, occurrenceDate) ? [member] : [];
      })()
    : await recipientsAt(db, previewInstance.event_id, occurrenceDate);

  // Quiet hours hold at fan-out admission for announce/reminder/last and
  // media_posted: recompute the opening outside the member's quiet hours and
  // the church window, record it as the instance's delivery_at, and leave the
  // status scheduled. Opened/activity-start bypass quiet hours like starts.
  if (
    members.length > 0 &&
    (previewInstance.kind === 'announce' ||
      previewInstance.kind === 'reminder' ||
      previewInstance.kind === 'last' ||
      previewInstance.kind === 'media_posted')
  ) {
    const [defaultsRow] = await db.query<{
      send_mode: 'always' | 'window' | 'daily';
      send_from: string;
      send_to: string;
      send_hour: string;
      church_timezone: string;
    }>(
      `select send_mode, send_from::text as send_from, send_to::text as send_to,
              send_hour::text as send_hour, church_timezone
         from notification_defaults where id = 'church'`,
    );
    const defaults = {
      sendMode: defaultsRow?.send_mode ?? 'window',
      sendFrom: (defaultsRow?.send_from ?? '08:00').slice(0, 5),
      sendTo: (defaultsRow?.send_to ?? '20:00').slice(0, 5),
      sendHour: (defaultsRow?.send_hour ?? '14:00').slice(0, 5),
      churchTimezone: defaultsRow?.church_timezone ?? 'Africa/Lagos',
    };
    const periodId = await eventPeriodId(db, previewInstance.event_id);
    const states = await preferenceStates(
      db,
      members.map((entry) => entry.id),
      previewInstance.event_id,
      periodId,
      now,
    );
    let opening = new Date(now.getTime());
    for (const member of members) {
      const state = states.get(member.id);
      if (!state) continue;
      const held = quietHoldUntil(
        now,
        previewInstance.kind,
        { quietFrom: state.quietFrom, quietHours: state.quietHours },
        defaults,
      );
      if (held.getTime() > opening.getTime()) opening = held;
    }
    if (opening.getTime() > now.getTime()) {
      // Record the recomputed opening on the instance; the tick sweeps the
      // still-scheduled instance and enqueues with this delivery_at as startAfter.
      await db.query(
        `update notification_slot_instances
            set delivery_at = $2
          where id = $1 and status = 'scheduled' and cancellation_code is null`,
        [instanceId, opening],
      );
      return;
    }
  }

  const claimed = await db.query<{ id: string }>(
    `update notification_slot_instances
        set status = 'fanning_out', started_at = coalesce(started_at, $2)
      where id = $1 and status in ('scheduled', 'fanning_out')
        and cancellation_code is null
      returning id`,
    [instanceId, now],
  );
  if (claimed.length === 0) return;

  const instance = previewInstance;
  const resolved = await resolveRecipients(
    db,
    members.map((entry) => entry.id),
    now,
  );
  const publicBaseUrl = dependencies.publicBaseUrl ?? DEFAULT_PUBLIC_BASE_URL;
  const mediaShortBaseUrl = dependencies.mediaShortBaseUrl ?? publicBaseUrl;
  const context = await bodyContext(db, instance, now, publicBaseUrl, mediaShortBaseUrl);
  // FR-22: the inbox row copies the instance's frozen design reference verbatim.
  const payload = payloadForChannel(context.content, context.slotId, instance.kind);

  // SP-FR-4 shared admission (Q24): reserve one channel_out unit per projected
  // delivery channel before any inbox or delivery row is written. Any channel
  // short refuses the whole instance atomically with plan_allowance.
  const projected: Record<'email' | 'sms' | 'whatsapp', number> = {
    email: 0,
    sms: 0,
    whatsapp: 0,
  };
  for (const entry of members) {
    const destinations = resolved.destinations.get(entry.id) ?? new Map();
    for (const channel of DELIVERY_CHANNELS) {
      const hasTemplate =
        instance.kind === 'change'
          ? channel !== 'whatsapp' || context.noticeWhatsapp
          : payload?.[channel] !== undefined;
      if (hasTemplate && destinations.has(channel)) projected[channel] += 1;
    }
  }
  const admission = await admitInstanceMetering(db, instance.id, projected, now);
  if (!admission.admitted) {
    await db.query(
      `update notification_slot_instances
          set status = 'cancelled', finished_at = $2,
              cancellation_code = coalesce(cancellation_code, 'plan_allowance'),
              cancellation_reason = coalesce(cancellation_reason, $3),
              cancelled_at = coalesce(cancelled_at, $2),
              cancelled_by = coalesce(cancelled_by, 'system')
        where id = $1 and status <> 'sent'
          and cancellation_code is null`,
      [instance.id, now, admission.message ?? 'The active plan allowance is exhausted.'],
    );
    return;
  }

  // Inbox first, in 500-row batches, one transaction per batch (N-8). This
  // runs before any delivery and before any provider call (FR-7, FR-40). A slot
  // with no SMS body has no inbox body to inherit, so it writes no row (FR-84).
  const messageIds = new Map<string, string>();
  const inbox =
    context.body === null ? [] : members.filter((entry) => resolved.inboxEligible.has(entry.id));
  const batchSize = dependencies.batchSize ?? FANOUT_BATCH_SIZE;
  for (let start = 0; start < inbox.length; start += batchSize) {
    const batch = inbox.slice(start, start + batchSize);
    await db.transaction(async (tx) => {
      for (const entry of batch) {
        const [inserted] = await tx.query<{ id: string }>(
          `insert into notification_messages
             (kind, instance_id, event_id, member_id, title, body_text, flier_id)
           values ('event',$1,$2,$3,$4,$5,$6)
           on conflict do nothing
           returning id`,
          [
            instance.id,
            instance.event_id,
            entry.id,
            context.title,
            renderBody(
              context.body!,
              {
                memberNo: entry.memberNo,
                firstName: entry.firstName,
                lastName: entry.lastName,
                otherNames: entry.otherNames,
              },
              instance,
              context,
            ),
            instance.flier_id ?? null,
          ],
        );
        if (inserted) {
          messageIds.set(entry.id, inserted.id);
        } else {
          const [existing] = await tx.query<{ id: string }>(
            `select id from notification_messages where instance_id = $1 and member_id = $2`,
            [instance.id, entry.id],
          );
          if (existing) messageIds.set(entry.id, existing.id);
        }
      }
    });
  }

  // Then one delivery per recipient and channel. A member reachable only
  // through a guardian has no message and `routed_via = 'guardian'` (FR-47). A
  // channel the frozen kind/override carries no payload for is skipped
  // `no_template` rather than queued (FR-9, FR-69).
  const pending: string[] = [];
  for (const entry of members) {
    const messageId = messageIds.get(entry.id) ?? null;
    const destinations = resolved.destinations.get(entry.id) ?? new Map();
    for (const channel of DELIVERY_CHANNELS) {
      const destination = destinations.get(channel) as Destination | undefined;
      const routedVia = destination?.routedVia ?? (messageId ? 'own' : 'guardian');
      const hasTemplate =
        instance.kind === 'change'
          ? channel !== 'whatsapp' || context.noticeWhatsapp
          : payload?.[channel] !== undefined;
      const [inserted] = await db.query<{ id: string }>(
        `insert into notification_deliveries
           (instance_id, member_id, message_id, channel, routed_via, contact_id,
            destination_masked, status, skip_reason)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         on conflict (instance_id, member_id, channel) where replay_of is null do nothing
         returning id`,
        [
          instance.id,
          entry.id,
          messageId,
          channel,
          routedVia,
          destination?.contactId ?? null,
          destination?.masked ?? null,
          hasTemplate ? 'pending' : 'skipped',
          hasTemplate ? null : 'no_template',
        ],
      );
      if (inserted && hasTemplate) pending.push(inserted.id);
    }
  }

  await db.query(
    `update notification_slot_instances
        set status = 'sent', finished_at = $2, recipient_count = $3, inbox_skipped = $4
      where id = $1 and cancellation_code is null`,
    [instance.id, now, members.length, context.body === null],
  );
  // Finalise the reserved units to the actual sent count (0 at this instant;
  // each delivery settles it as it is sent, skipped, failed or cancelled).
  await syncInstanceMeteringAll(db, instance.id, now);

  const queue = dependencies.queue;
  if (queue) {
    for (const deliveryId of pending) {
      await queue.enqueue(
        'notification.send',
        { deliveryId },
        { singletonKey: `delivery:${deliveryId}` },
      );
    }
  }
}

async function eventStartDate(db: DbClient, eventId: string): Promise<string> {
  const [row] = await db.query<{ date: string }>(
    `select coalesce(
       (select min(o.date) from event_occurrences o where o.event_id = e.id),
       (e.created_at at time zone e.timezone)::date
     )::text as date
       from events e where e.id = $1`,
    [eventId],
  );
  return row?.date ?? new Date().toISOString().slice(0, 10);
}

async function loadDelivery(client: DbClient, deliveryId: string): Promise<DeliveryRow | null> {
  const [row] = await client.query<DeliveryRow>(
    `select d.id, d.instance_id, d.member_id, m.member_no, d.message_id, d.channel,
            d.routed_via, d.contact_id, d.destination_masked, d.status, d.skip_reason,
            d.attempts, d.last_error_code, d.sent_at, d.created_at
       from notification_deliveries d
       join members m on m.id = d.member_id
      where d.id = $1`,
    [deliveryId],
  );
  return row ?? null;
}

interface CadenceContext {
  hasStarts: boolean;
  hasLast: boolean;
  isFirst: boolean;
  isLast: boolean;
}

async function cadenceContext(
  client: DbClient,
  instance: Pick<InstanceRow, 'plan_id' | 'occurrence_date' | 'occurrence_id'>,
  deliveryInstanceRowId: string,
): Promise<CadenceContext> {
  // An event-anchored instance has no occurrence date; it is judged against
  // the whole revision so a publish-anchored `announce` is still filtered by a
  // `minimal` member when the plan has a `starts` or `last`. A member-date
  // occurrence is its own frame, so two members sharing a date stay separate.
  const siblings = await client.query<{ id: string; kind: string }>(
    // A notice is not part of the cadence shape (FR-10): counting it would let a
    // sent notice take a date's first or last stand-in away from a slot. Trigger
    // instances are classified on their own axis and never displace slot slots.
    `select id, kind from notification_slot_instances
      where plan_id = $1 and status <> 'cancelled'
        and kind in ('announce', 'reminder', 'starts', 'last')
        and (
          ($3::uuid is not null and occurrence_id = $3::uuid)
          or ($3::uuid is null and $2::date is not null
              and coalesce(occurrence_date, '0001-01-01'::date) = $2::date
              and occurrence_id is null)
          or ($3::uuid is null and $2::date is null)
        )
      order by send_at, id`,
    [instance.plan_id, instance.occurrence_date, instance.occurrence_id],
  );
  const kinds = new Set(siblings.map((row) => row.kind));
  return {
    hasStarts: kinds.has('starts'),
    hasLast: kinds.has('last'),
    isFirst: siblings[0]?.id === deliveryInstanceRowId,
    isLast: siblings[siblings.length - 1]?.id === deliveryInstanceRowId,
  };
}

async function memberFor(client: DbClient, memberId: string): Promise<MemberRow> {
  const row = await member(client, memberId);
  if (!row) throw new NotFoundError('The delivery member was not found');
  return row;
}

/**
 * One delivery attempt. Skip is decided against live state here, not at
 * fan-out. `channel_unconfigured` and `provider_rejected` are terminal;
 * `transport_unavailable` is stored and thrown so pg-boss backs off.
 */
export async function deliverNotification(
  db: Db,
  senders: NotificationSenders,
  deliveryId: string,
  now: Date = new Date(),
  publicBaseUrl: string = DEFAULT_PUBLIC_BASE_URL,
  mediaShortBaseUrl: string = publicBaseUrl,
): Promise<void> {
  const current = await loadDelivery(db, deliveryId);
  if (!current) return;
  // Only a pending row is claimable. `failed` is terminal under FR-21: a `provider_rejected` or a
  // dead-lettered row must not be re-sent because pg-boss redelivered the job at least once, which
  // it does after a crash between the commit and the ack. `sending` is another worker's claim.
  if (current.status !== 'pending') return;

  // A stamped instance is a cancelled date (FR-96): the sweep may have stamped it
  // after this delivery was created, so the handler closes the row with the closed
  // reason instead of leaving it pending.
  const stamped = await db.query<{ id: string }>(
    `select d.id
       from notification_deliveries d
       join notification_slot_instances i on i.id = d.instance_id
      where d.id = $1 and d.status = 'pending' and i.cancellation_code is not null`,
    [deliveryId],
  );
  if (stamped.length > 0) {
    await db.query(
      `update notification_deliveries
          set status = 'skipped', skip_reason = 'occurrence_cancelled'
        where id = $1 and status = 'pending'`,
      [deliveryId],
    );
    await syncInstanceMetering(db, current.instance_id, current.channel, now);
    return;
  }

  // A cancelled channel is the second reason in FR-9's order, behind a cancelled
  // date, and it is read before the claim: the inbox row stands, and only this
  // channel's delivery is skipped.
  if (await channelSuppressed(db, current.instance_id, current.channel)) {
    await db.query(
      `update notification_deliveries
          set status = 'skipped', skip_reason = 'event_suppressed'
        where id = $1 and status = 'pending'`,
      [deliveryId],
    );
    await syncInstanceMetering(db, current.instance_id, current.channel, now);
    return;
  }

  // The claim re-checks the instance, in the same statement, so a cancelled instance matches
  // nothing.
  const claimed = await db.query<{ id: string }>(
    `update notification_deliveries d
        set status = 'sending'
       from notification_slot_instances i
      where d.id = $1 and d.status = 'pending'
        and i.id = d.instance_id and i.status <> 'cancelled'
      returning d.id`,
    [deliveryId],
  );
  if (claimed.length === 0) return;

  const instance = await loadInstance(db, current.instance_id);
  if (!instance) {
    await db.query(
      `update notification_deliveries set status = 'skipped', skip_reason = 'no_contact' where id = $1`,
      [deliveryId],
    );
    await syncInstanceMetering(db, current.instance_id, current.channel, now);
    return;
  }

  const resolved = await resolveRecipients(db, [current.member_id], now);
  const destination = resolved.destinations.get(current.member_id)?.get(current.channel) ?? null;
  const periodId = instance.period_id ?? (await eventPeriodId(db, instance.event_id));
  const states = await preferenceStates(db, [current.member_id], instance.event_id, periodId, now);
  const state = states.get(current.member_id)!;
  const cadence = state.cadence as Cadence;
  const occurrence = await cadenceContext(db, instance, instance.id);
  const allowed = cadenceAllows(cadence, instance.kind, occurrence);

  const memberDateSend =
    instance.event_type === 'non_attended' && instance.occurrence_source === 'member_date';
  const skip = evaluateSkip({
    channelBlocked: state.blocked.has(current.channel),
    lifeEventOptOut: memberDateSend && state.lifeEventOptOut,
    eventMuted: state.eventMuted,
    eventMutedKinds: [...state.eventMutedKinds],
    periodMuted: state.periodMuted,
    cadenceAllowed: allowed,
    hasDestination: destination !== null,
    kind: instance.kind,
  });

  if (skip) {
    await db.query(
      `update notification_deliveries
          set status = 'skipped', skip_reason = $2, contact_id = null,
              destination_masked = null
        where id = $1`,
      [deliveryId, skip],
    );
    await syncInstanceMetering(db, current.instance_id, current.channel, now);
    return;
  }

  // `destination` is non-null: `evaluateSkip` returned no `no_contact`.
  const target = destination!;
  const sender = senders[current.channel];
  if (!sender) {
    await db.query(
      `update notification_deliveries
          set status = 'failed', last_error_code = 'channel_unconfigured',
              attempts = attempts + 1
        where id = $1`,
      [deliveryId],
    );
    await syncInstanceMetering(db, current.instance_id, current.channel, now);
    return;
  }

  const memberRow = await memberFor(db, current.member_id);
  const context = await bodyContext(db, instance, now, publicBaseUrl, mediaShortBaseUrl);
  const message = current.message_id
    ? (
        await db.query<{ body_text: string }>(
          'select body_text from notification_messages where id = $1',
          [current.message_id],
        )
      )[0]
    : undefined;
  const body =
    message?.body_text ??
    renderBody(
      context.body ?? context.title,
      {
        memberNo: memberRow.member_no,
        firstName: memberRow.first_name,
        lastName: memberRow.last_name,
        otherNames: memberRow.other_names,
      },
      instance,
      context,
    );

  const payload = await payloadFor(db, instance, current.channel, body, context, memberRow);

  try {
    await sender.send(target.value, payload);
    await db.query(
      `update notification_deliveries
          set status = 'sent', sent_at = $2, attempts = attempts + 1,
              contact_id = $3, destination_masked = $4, last_error_code = null
        where id = $1`,
      [deliveryId, now, target.contactId, target.masked],
    );
    await syncInstanceMetering(db, current.instance_id, current.channel, now);
  } catch (error) {
    const code = error instanceof NotificationSendError ? error.code : 'transport_unavailable';
    const attempts = Number(current.attempts) + 1;
    const terminal = code === 'provider_rejected' || attempts >= MAX_ATTEMPTS;
    await db.query(
      `update notification_deliveries
          set status = $2, last_error_code = $3, attempts = attempts + 1
        where id = $1`,
      [deliveryId, terminal ? 'failed' : 'pending', code],
    );
    await syncInstanceMetering(db, current.instance_id, current.channel, now);
    if (code === 'transport_unavailable') throw error;
  }
}

async function payloadFor(
  db: DbClient,
  instance: InstanceRow,
  channel: DeliveryChannel,
  body: string,
  context: BodyContext,
  memberRow: MemberRow,
): Promise<{
  subject?: string;
  html?: string;
  text?: string;
  replyTo?: string | null;
  mediaUrl?: string;
  template?: { name: string; parameters: string[] };
}> {
  if (instance.kind === 'change' && instance.change_notice_id) {
    const notice = await loadNotice(db, instance.change_notice_id);
    if (!notice) throw new NotFoundError('The change notice was not found');
    const document = noticeDocument(notice);
    // FR-83: the document is rendered per member at fan-out; member values exist
    // nowhere else. Ordered WhatsApp parameters keep their positions.
    const values = instanceValues(
      {
        memberNo: memberRow.member_no,
        firstName: memberRow.first_name,
        lastName: memberRow.last_name,
        otherNames: memberRow.other_names,
      },
      instance,
      context,
    );
    const render = (value: unknown): string =>
      interpolate(typeof value === 'string' ? value : '', values);

    if (channel === 'email') {
      const text = render(document.email?.text ?? notice?.email_body_text ?? body);
      return {
        subject: render(document.email?.subject ?? notice?.email_subject ?? context.title),
        text,
        html: `<p>${escapeHtml(text)}</p>`,
        replyTo: context.emailReplyTo,
      };
    }
    if (channel === 'whatsapp') {
      const parameters = Array.isArray(document.whatsapp?.parameters)
        ? document.whatsapp.parameters
        : Array.isArray(notice?.whatsapp_parameters)
          ? (notice?.whatsapp_parameters as unknown[])
          : [];
      return {
        template: {
          name: document.whatsapp?.template ?? notice?.whatsapp_template ?? '',
          parameters: parameters.map(render),
        },
        mediaUrl: context.flier?.url ?? undefined,
      };
    }
    return { text: render(document.sms?.text ?? body) };
  }

  const payload = payloadForChannel(context.content, context.slotId, instance.kind);
  const renderMember: RenderMember = {
    memberNo: memberRow.member_no,
    firstName: memberRow.first_name,
    lastName: memberRow.last_name,
    otherNames: memberRow.other_names,
  };
  const values = instanceValues(renderMember, instance, context);
  const trigger = isTriggerKind(context.triggerKind);

  if (channel === 'email') {
    if (!payload?.email) return { text: body };
    const rendered = renderEmail(
      {
        subject: payload.email.subject,
        body: payload.email.body as unknown as EmailNode,
        bodyText: payload.email.bodyText,
      },
      withLinks(values, context.flier, context, 'long'),
      context.flier,
      context.emailReplyTo,
      null,
      trigger
        ? {
            subject: TRIGGER_EMAIL_BODY_VARIABLES,
            body: TRIGGER_EMAIL_BODY_VARIABLES,
            text: TRIGGER_EMAIL_TEXT_VARIABLES,
          }
        : {},
    );
    // FR-14/N-9: the poster is drawn through the body's `{{flierImage}}`; email
    // attaches nothing, so the officer's placement is the only one.
    return {
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      // FR-78/AC-85: the revision's frozen reply-to travels per message, so the
      // provider header is the value the officer previewed.
      replyTo: context.emailReplyTo,
    };
  }

  if (channel === 'whatsapp') {
    if (!payload?.whatsapp) return { text: body };
    const rendered = renderWhatsApp(
      {
        templateName: payload.whatsapp.templateName,
        parameterMap: payload.whatsapp.parameterMap,
      },
      values,
      context.flier,
      trigger ? TRIGGER_WHATSAPP_VARIABLES : NOTIFICATION_BODY_VARIABLES,
    );
    return {
      template: {
        name: rendered.templateName,
        parameters: rendered.parameters.sort((a, b) => a.slot - b.slot).map((entry) => entry.value),
      },
      mediaUrl: rendered.headerMediaUrl ?? undefined,
    };
  }

  return {
    text: payload?.sms
      ? renderSms(
          payload.sms.bodyText,
          withLinks(values, context.flier, context, 'short'),
          trigger ? TRIGGER_SMS_VARIABLES : undefined,
        ).body
      : body,
  };
}

function interpolate(template: string, values: NotificationValues): string {
  return template.replace(
    /\{\{([a-zA-Z]+)\}\}/g,
    (_match, name: string) => (values as unknown as Record<string, string | null>)[name] ?? '',
  );
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * One audited retry (FR-45). Only a `failed` row whose failure is
 * `transport_unavailable` is accepted; a terminal failure (`provider_rejected`,
 * `channel_unconfigured`) is refused `409 delivery_not_retryable`, because a
 * retry cannot fix a rejected destination or a missing provider. The retry is
 * re-enqueued, and the send path re-checks live mutes and blocks, so a retry
 * may end `skipped`.
 */
export async function retryDelivery(
  db: Db,
  deliveryId: string,
  actor: string,
  queue: Queue | undefined,
  now: Date = new Date(),
): Promise<NotificationDelivery> {
  const current = await loadDelivery(db, deliveryId);
  if (!current) throw new NotFoundError(`Delivery ${deliveryId} was not found`);
  if (current.status !== 'failed') {
    throw new ConflictError(
      `Only a failed delivery can be retried (it is ${current.status})`,
      'delivery_not_failed',
    );
  }
  if (current.last_error_code !== 'transport_unavailable') {
    // FR-45: the retryable code is the dead-lettered one; a row whose failure
    // names a rejected destination, a missing provider, or no cause at all is
    // terminal and not fixed by a retry.
    throw new ConflictError(
      'Only a transport_unavailable failure can be retried',
      'delivery_not_retryable',
    );
  }

  await db.transaction(async (tx) => {
    // A manual retry grants a fresh budget. Without the reset, a dead-lettered row at
    // MAX_ATTEMPTS would be claimed once, increment to six, and terminate immediately - the
    // officer's click would never send.
    await tx.query(
      `update notification_deliveries
          set status = 'pending', last_error_code = null, sent_at = null, attempts = 0
        where id = $1`,
      [deliveryId],
    );
    await tx.query(
      `insert into notification_preference_events
         (member_id, field, from_value, to_value, source, actor, at)
       values ($1, 'delivery_retry', $2, 'pending', 'admin', $3, $4)`,
      [current.member_id, current.status, actor, now],
    );
  });

  if (queue) {
    // A manual retry is a new unit, so it must not share the fan-out's singleton key: `exclusive`
    // dedupes against a completed `delivery:<id>` job, and a second retry of a delivery that failed
    // again would be swallowed. The row's own state machine is the real guard (only `pending`
    // claims), and the timestamp keeps a deliberate retry from being dropped as a duplicate.
    await queue.enqueue(
      'notification.send',
      { deliveryId },
      { singletonKey: `delivery:${deliveryId}:retry:${now.getTime()}` },
    );
  }

  const updated = await loadDelivery(db, deliveryId);
  return toDelivery(updated ?? current);
}

/** The tick's delivery repair: a pending delivery whose instance has fanned out. */
export async function pendingDeliveries(db: Db, now: Date): Promise<string[]> {
  const rows = await db.query<{ id: string }>(
    `select d.id
       from notification_deliveries d
       join notification_slot_instances i on i.id = d.instance_id
      where d.status = 'pending' and i.status = 'sent'
      order by d.created_at, d.id
      limit 500`,
    [],
  );
  void now;
  return rows.map((row) => row.id);
}

// ------------------------------------------------------------------------------
// The Notifications page's reads, replay and bulk retry (R3b; FR-49, FR-51..53)
// ------------------------------------------------------------------------------

/** The grid page size; cursor-paged, newest first, one page at a time. */
const GRID_PAGE_SIZE = 50;

interface GridRow extends Row {
  id: string;
  instance_id: string;
  member_id: string;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  other_names: string | null;
  message_id: string | null;
  channel: DeliveryChannel;
  routed_via: 'own' | 'guardian';
  contact_id: string | null;
  destination_masked: string | null;
  status: NotificationDelivery['status'];
  skip_reason: string | null;
  attempts: number;
  last_error_code: NotificationDelivery['lastErrorCode'];
  sent_at: Date | string | null;
  created_at: Date | string;
  /** Microsecond-exact `created_at`, for the cursor; `created_at` truncates to ms. */
  created_at_exact: string;
  event_id: string;
  event_name: string;
  kind: SkipKind;
  /** The member's read mark on the delivery's own message; null without one. */
  message_read_at: Date | string | null;
}

/** The six-way join every cross-event listing reads through once. */
const GRID_SQL = `
  select d.id, d.instance_id, d.member_id, m.member_no, m.first_name, m.last_name,
         m.other_names, d.message_id, d.channel, d.routed_via, d.contact_id,
         d.destination_masked, d.status, d.skip_reason, d.attempts, d.last_error_code,
         d.sent_at, d.created_at, e.id as event_id, e.name as event_name, i.kind,
         msg.read_at as message_read_at,
         to_char(d.created_at at time zone 'UTC',
                 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as created_at_exact
    from notification_deliveries d
    join notification_slot_instances i on i.id = d.instance_id
    join notification_plans p on p.id = i.plan_id
    join events e on e.id = p.event_id
    join members m on m.id = d.member_id
    left join notification_messages msg on msg.id = d.message_id`;

function toGridRow(row: GridRow): NotificationDeliveryRow {
  // The row schema's skipReason enum now carries every stored value, including
  // the `0035` additions `event_suppressed` and `occurrence_cancelled`.
  const delivery = toDelivery({
    ...row,
    skip_reason: row.skip_reason as NotificationDelivery['skipReason'],
  });
  return {
    ...delivery,
    displayName: displayName(row.first_name, row.last_name, row.other_names),
    eventName: row.event_name,
    eventId: row.event_id,
    kind: row.kind,
    // A sent row carries its message's read mark; a pending, failed or skipped
    // row has no send whose message the member could have read (FR-51).
    readAt: row.status === 'sent' && row.message_read_at !== null ? iso(row.message_read_at) : null,
  };
}

interface GridFilter {
  channel?: DeliveryChannel;
  status?: NotificationDeliveryStatusFilter;
  /** The instance's kind: a slot kind or a `change` notice (FR-49). */
  kind?: SkipKind;
  q?: string;
  /** The range's first UTC date, inclusive; absent means unbounded. */
  from?: string;
  /** The range's last UTC date, inclusive; absent means unbounded. */
  to?: string;
  cursor?: string;
}

async function pageGrid(
  db: ReadDb,
  filter: GridFilter,
  fixed: { memberNo?: string; planId?: string } = {},
): Promise<{ items: NotificationDeliveryRow[]; nextCursor?: string }> {
  const params: unknown[] = [];
  const where: string[] = [];

  if (fixed.memberNo !== undefined) {
    params.push(fixed.memberNo);
    where.push(`lower(m.member_no) = lower($${params.length})`);
  }
  // The plan page's Deliveries tab scopes by the plan, never by the event's
  // name: one event owns one plan, and the instances carry its id.
  if (fixed.planId !== undefined) {
    params.push(fixed.planId);
    where.push(`i.plan_id = $${params.length}`);
  }
  if (filter.channel !== undefined) {
    params.push(filter.channel);
    where.push(`d.channel = $${params.length}`);
  }
  if (filter.kind !== undefined) {
    params.push(filter.kind);
    where.push(`i.kind = $${params.length}`);
  }
  if (filter.status !== undefined) {
    // The two derived options are mapped here, never stored: `queued` is the
    // two in-flight statuses and `retryable` is the dead-lettered failure a
    // retry can fix (FR-45, FR-49). A stored status keeps its exact match.
    if (filter.status === 'queued') {
      where.push(`d.status in ('pending', 'sending')`);
    } else if (filter.status === 'retryable') {
      where.push(`d.status = 'failed' and d.last_error_code = 'transport_unavailable'`);
    } else {
      params.push(filter.status);
      where.push(`d.status = $${params.length}`);
    }
  }
  if (filter.q !== undefined && filter.q.trim() !== '') {
    params.push(`%${filter.q.trim()}%`);
    const p = `$${params.length}`;
    // The cross-event grid joins the event name and the member number (FR-49).
    // The plan page's Deliveries tab is already one plan, so its needle is the
    // member number only: an event-name needle would return every row.
    where.push(
      fixed.planId !== undefined
        ? `m.member_no ilike ${p}`
        : `(e.name ilike ${p} or m.member_no ilike ${p})`,
    );
  }
  // The chosen range scopes the list exactly as it scopes the counts (FR-49,
  // AC-49): UTC calendar dates, either bound optional.
  if (filter.from !== undefined) {
    params.push(filter.from);
    where.push(`(d.created_at at time zone 'UTC')::date >= $${params.length}::date`);
  }
  if (filter.to !== undefined) {
    params.push(filter.to);
    where.push(`(d.created_at at time zone 'UTC')::date <= $${params.length}::date`);
  }
  // The grid applies the counts' own exclusion so its meta total is the
  // summary's population (N-12, FR-49); the drawer keeps the full history,
  // including a date its occurrence cancelled (FR-51). The plan page's
  // Deliveries tab is that plan's **delivery log**, so it too keeps every row
  // its event's instances wrote, a cancelled date included (owner, U4a).
  if (fixed.memberNo === undefined && fixed.planId === undefined) {
    where.push(`i.cancellation_code is distinct from 'occurrence_cancelled'`);
  }

  const cursor = decodeCursor(filter.cursor, {
    c: cursorTimestampSchema,
    i: z.string().uuid(),
  });
  if (cursor) {
    params.push(cursor.c, cursor.i);
    const ts = `$${params.length - 1}::timestamptz`;
    const id = `$${params.length}::uuid`;
    where.push(`(d.created_at, d.id) < (${ts}, ${id})`);
  }

  params.push(GRID_PAGE_SIZE + 1);
  const rows = await db.query<GridRow>(
    `${GRID_SQL}
      ${where.length ? `where ${where.join(' and ')}` : ''}
      order by d.created_at desc, d.id desc
      limit $${params.length}`,
    params,
  );

  const page = rows.slice(0, GRID_PAGE_SIZE);
  const items = page.map(toGridRow);
  const last = page[page.length - 1];
  return {
    items,
    ...(rows.length > GRID_PAGE_SIZE && last
      ? {
          nextCursor: encodeCursor({
            // The exact microsecond value, never the JS Date's milliseconds: a
            // truncated cursor skips a row created later in the same
            // millisecond (FR-49, FR-51).
            c: last.created_at_exact,
            i: last.id,
          }),
        }
      : {}),
  };
}

interface RetrySourceRow extends Row {
  id: string;
  status: NotificationDelivery['status'];
  last_error_code: NotificationDelivery['lastErrorCode'];
  channel: DeliveryChannel;
  instance_id: string;
  cancellation_code: string | null;
}

/**
 * Bulk retry (FR-53, AC-57). Every id is re-checked against the live row - still
 * `failed`, still `transport_unavailable`, no live suppression over its channel,
 * kind or slot - and a refused id is reported with its reason rather than
 * silently retried. Each retried row runs through the audited single-retry path
 * and writes its own `retry_bulk` event with the actor.
 */
export async function retryBulkDeliveries(
  db: Db,
  deliveryIds: readonly string[],
  actor: string,
  queue: Queue | undefined,
  now: Date = new Date(),
): Promise<NotificationBulkRetryResult> {
  const results: NotificationBulkRetryRow[] = [];
  let retried = 0;
  let refused = 0;

  for (const deliveryId of deliveryIds) {
    const [source] = await db.query<RetrySourceRow>(
      `select d.id, d.status, d.last_error_code, d.channel, d.instance_id,
              i.cancellation_code
         from notification_deliveries d
         join notification_slot_instances i on i.id = d.instance_id
        where d.id = $1`,
      [deliveryId],
    );
    const refuse = (reason: NotificationBulkRetryRow['reason']): void => {
      refused += 1;
      results.push({ id: deliveryId, outcome: 'refused', reason });
    };

    if (!source) {
      refuse('not_found');
      continue;
    }
    if (source.status !== 'failed') {
      refuse('delivery_not_failed');
      continue;
    }
    // A rejected destination or a missing provider cannot be fixed by a retry
    // (FR-45) - and neither can a live suppression over the row's channel, kind
    // or slot, the same check the replay path re-runs.
    if (source.last_error_code !== 'transport_unavailable') {
      refuse('delivery_not_retryable');
      continue;
    }
    if (
      (await channelSuppressed(db, source.instance_id, source.channel)) ||
      (await suppressionForInstance(db, source.instance_id)) ||
      source.cancellation_code === 'kind_suppressed' ||
      source.cancellation_code === 'slot_suppressed'
    ) {
      refuse('delivery_not_retryable');
      continue;
    }

    try {
      await retryDelivery(db, deliveryId, actor, queue, now);
    } catch (error) {
      if (error instanceof NotFoundError) {
        refuse('not_found');
        continue;
      }
      if (error instanceof ConflictError) {
        refuse(
          error.code === 'delivery_not_retryable'
            ? 'delivery_not_retryable'
            : 'delivery_not_failed',
        );
        continue;
      }
      throw error;
    }

    retried += 1;
    results.push({ id: deliveryId, outcome: 'retried', reason: null });
    // The actor is recorded per retried row in notification_delivery_events
    // (FR-53); the single-retry path keeps its own preference_events audit.
    await db.query(
      `insert into notification_delivery_events (delivery_id, actor, event)
       values ($1, $2, 'retry_bulk')`,
      [deliveryId, actor],
    );
  }

  return { retried, refused, results };
}

/** One replayable delivery with the instance, event and message facts FR-52's checks read. */
interface ReplaySourceRow extends Row {
  id: string;
  instance_id: string;
  member_id: string;
  member_no: string;
  message_id: string | null;
  channel: DeliveryChannel;
  routed_via: 'own' | 'guardian';
  contact_id: string | null;
  destination_masked: string | null;
  status: NotificationDelivery['status'];
  skip_reason: string | null;
  attempts: number;
  last_error_code: NotificationDelivery['lastErrorCode'];
  sent_at: Date | string | null;
  created_at: Date | string;
  replay_of: string | null;
  anonymised_at: Date | string | null;
  kind: SkipKind;
  change_notice_id: string | null;
  instance_status: string;
  cancellation_code: string | null;
  occurrence_date: string | null;
  occurrence_id: string | null;
  plan_id: string;
  event_id: string;
  event_status: string;
  occurrence_status: string | null;
  period_id: string | null;
  trigger_source_id: string | null;
}

const REPLAY_SQL = `
  select d.id, d.instance_id, d.member_id, m.member_no, d.message_id, d.channel, d.routed_via,
         d.contact_id, d.destination_masked,
         d.status, d.skip_reason, d.attempts, d.last_error_code, d.sent_at, d.created_at,
         d.replay_of, d.anonymised_at,
         i.kind, i.change_notice_id, i.status as instance_status, i.cancellation_code,
         i.occurrence_date::text as occurrence_date, i.occurrence_id, i.plan_id,
         i.trigger_source_id,
         p.event_id, e.status as event_status, e.period_id,
         o.status as occurrence_status
    from notification_deliveries d
    join notification_slot_instances i on i.id = d.instance_id
    join notification_plans p on p.id = i.plan_id
    join events e on e.id = p.event_id
    join members m on m.id = d.member_id
    left join event_occurrences o on o.id = i.occurrence_id
   where d.id = $1`;

/**
 * Replay (FR-52, AC-56). The checks run against live state at the time of the
 * request; every failure is named in one `replay_not_valid` refusal, the
 * original is left untouched, and the happy path writes the new row pointing at
 * its original through `replay_of`, records the actor and the original id in
 * `notification_delivery_events`, and enqueues the send.
 */
export async function replayDelivery(
  db: Db,
  deliveryId: string,
  actor: string,
  queue: Queue | undefined,
  now: Date = new Date(),
): Promise<NotificationReplayResult> {
  const [original] = await db.query<ReplaySourceRow>(REPLAY_SQL, [deliveryId]);
  if (!original) throw new NotFoundError(`Delivery ${deliveryId} was not found`);

  // The failed checks, named in the refusal in the order FR-52 lists them.
  const checks: string[] = [];

  // Only an original is replayable, and each original at most once.
  if (original.replay_of !== null) {
    checks.push('not_an_original');
  } else {
    const [replayed] = await db.query<{ id: string }>(
      `select id from notification_deliveries where replay_of = $1 limit 1`,
      [deliveryId],
    );
    if (replayed) checks.push('already_replayed');
  }

  // A replay that fails is retried, never replayed again, and a row that has
  // not finished its own send is not a broadcast to duplicate.
  if (original.status !== 'sent' && original.status !== 'skipped') {
    checks.push('not_replayable');
  }

  // A change notice describes a change at a moment; a later copy states
  // something false, so it is never replayed.
  if (original.kind === 'change' || original.change_notice_id !== null) {
    checks.push('change_notice');
  }

  // The instance is not cancelled, the event is not archived, the occurrence
  // the instance sits on is not cancelled.
  if (
    original.instance_status === 'cancelled' ||
    original.cancellation_code !== null ||
    original.occurrence_status === 'cancelled'
  ) {
    checks.push('instance_cancelled');
  }
  if (original.event_status === 'archived') checks.push('event_archived');

  // The message still exists and is not anonymised (own rows); a
  // guardian-routed delivery has no message and needs only a live route.
  if (original.anonymised_at !== null) {
    checks.push('message_anonymised');
  } else if (original.routed_via === 'own' && original.message_id === null) {
    checks.push('message_missing');
  }

  // The live route: no answer is an uncontactable member; where it points is
  // how the replay rides (a guardian route moved to an own contact rides own).
  const resolved = await resolveRecipients(db, [original.member_id], now);
  const destination = resolved.destinations.get(original.member_id)?.get(original.channel) ?? null;
  if (!destination) checks.push('no_contact');

  // No live mute covers the event or period, no live channel block applies,
  // and the cadence would not filter it.
  const periodId = original.period_id ?? (await eventPeriodId(db, original.event_id));
  const states = await preferenceStates(db, [original.member_id], original.event_id, periodId, now);
  const state = states.get(original.member_id)!;
  if (state.eventMuted) checks.push('event_muted');
  // A narrowed mute blocks the replay only for the kinds it covers (N-10).
  else if (state.eventMutedKinds.has(original.kind)) checks.push('event_muted');
  if (state.periodMuted) checks.push('period_muted');
  if (state.blocked.has(original.channel)) checks.push('channel_blocked');
  const occurrence = await cadenceContext(db, original, original.instance_id);
  if (!cadenceAllows(state.cadence as Cadence, original.kind, occurrence)) {
    checks.push('cadence_filtered');
  }

  // No live suppression covers the channel, kind or slot.
  if (await channelSuppressed(db, original.instance_id, original.channel)) {
    checks.push('event_suppressed');
  } else if (await suppressionForInstance(db, original.instance_id)) {
    checks.push('event_suppressed');
  }

  // The occurrence is today or later (UTC dates, AGENTS §4). An instance with
  // no own date anchors to the event's start.
  const anchor = original.occurrence_date ?? (await eventStartDate(db, original.event_id));
  if (anchor < now.toISOString().slice(0, 10)) checks.push('past_occurrence');

  // A trigger delivery replays only while its source is still eligible: an
  // opened fact not voided, a sub-activity still scheduled, media still posted
  // and unexpired (event-occurrence-media Q23).
  if (original.trigger_source_id !== null) {
    const [source] = await db.query<{
      id: string;
      kind: string;
      source_id: string;
      occurrence_id: string;
      sub_activity_id: string | null;
      media_item_id: string | null;
    }>(
      `select id, kind, source_id, occurrence_id, sub_activity_id, media_item_id
         from occurrence_trigger_sources where id = $1`,
      [original.trigger_source_id],
    );
    if (!source) {
      checks.push('trigger_source_missing');
    } else if (source.kind === 'occurrence_opened') {
      const [latest] = await db.query<{ id: string; kind: string }>(
        `select id, kind from occurrence_open_facts
          where occurrence_id = $1 and kind in ('occurrence_opened', 'opening_voided')
          order by at desc, id desc limit 1`,
        [source.occurrence_id],
      );
      if (!latest || latest.kind !== 'occurrence_opened' || latest.id !== source.source_id) {
        checks.push('trigger_source_voided');
      }
    } else if (source.kind === 'activity_start') {
      const [activity] = await db.query<{ status: string }>(
        `select status from occurrence_sub_activities where id = $1`,
        [source.sub_activity_id],
      );
      if (!activity || activity.status !== 'scheduled') {
        checks.push('trigger_source_cancelled');
      }
    } else if (source.kind === 'media_posted') {
      const [media] = await db.query<{
        status: string;
        visible_until: Date | string | null;
      }>(`select status, visible_until from occurrence_media_items where id = $1`, [
        source.media_item_id,
      ]);
      if (
        !media ||
        media.status !== 'published' ||
        (media.visible_until !== null && new Date(media.visible_until).getTime() <= now.getTime())
      ) {
        checks.push('trigger_source_withdrawn');
      }
    }
  }

  if (checks.length > 0) {
    throw new ConflictError(
      `The delivery is not replayable: ${checks.join(', ')}`,
      'replay_not_valid',
    );
  }

  // The replay leaves the original untouched and writes one new row beside it:
  // the unit key's partial predicate admits the pair, and the replay pointer's
  // own partial index would refuse a second replay of the same original.
  const routedVia = destination!.routedVia;
  const messageId = routedVia === 'own' ? original.message_id : null;

  let replayId: string;
  try {
    replayId = await db.transaction(async (tx) => {
      const [inserted] = await tx.query<{ id: string }>(
        `insert into notification_deliveries
           (instance_id, member_id, message_id, channel, routed_via, contact_id,
            destination_masked, status, replay_of)
         values ($1,$2,$3,$4,$5,$6,$7,'pending',$8)
         returning id`,
        [
          original.instance_id,
          original.member_id,
          messageId,
          original.channel,
          routedVia,
          destination!.contactId,
          destination!.masked,
          deliveryId,
        ],
      );
      await tx.query(
        `insert into notification_delivery_events (delivery_id, actor, event, replay_of)
         values ($1, $2, 'replay', $3)`,
        [inserted!.id, actor, deliveryId],
      );
      return inserted!.id;
    });
  } catch (error) {
    // Two replays of one original racing through the pre-checks both insert the
    // same `replay_of` pointer; the partial unique index refuses the second
    // (23505). FR-52 answers one refusal for that, never an internal error.
    if (sqlState(error) === '23505') {
      throw new ConflictError(
        'The delivery is not replayable: already_replayed',
        'replay_not_valid',
      );
    }
    throw error;
  }

  if (queue) {
    // A replay is a new unit, so it takes the fan-out's singleton key shape; the
    // row's own state machine is the guard against a second send.
    await queue.enqueue(
      'notification.send',
      { deliveryId: replayId },
      { singletonKey: `delivery:${replayId}` },
    );
  }

  const [row] = await db.query<DeliveryRow>(
    `select d.id, d.instance_id, d.member_id, m.member_no, d.message_id, d.channel,
            d.routed_via, d.contact_id, d.destination_masked, d.status, d.skip_reason,
            d.attempts, d.last_error_code, d.sent_at, d.created_at
       from notification_deliveries d
       join members m on m.id = d.member_id
      where d.id = $1`,
    [replayId],
  );
  return { ...toDelivery(row ?? original), replayOf: deliveryId };
}

/** The route's seam: the retry and the fan-out/send handlers share one repository. */
export class NotificationDeliveryRepository {
  constructor(
    private readonly db: Db,
    private readonly queue?: Queue,
    /** The public origin absolute poster links are minted from (N-9). */
    private readonly publicBaseUrl: string = DEFAULT_PUBLIC_BASE_URL,
    /** The shortened first-party media-link origin (Q17/Q20). */
    private readonly mediaShortBaseUrl: string = DEFAULT_PUBLIC_BASE_URL,
    private readonly readDb: ReadDb = db,
  ) {}

  retry(id: string, actor: string, now: Date = new Date()): Promise<NotificationDelivery> {
    return retryDelivery(this.db, id, actor, this.queue, now);
  }

  fanOut(instanceId: string, now: Date = new Date()): Promise<void> {
    return fanOutInstance(
      this.db,
      instanceId,
      {
        queue: this.queue,
        publicBaseUrl: this.publicBaseUrl,
        mediaShortBaseUrl: this.mediaShortBaseUrl,
      },
      now,
    );
  }

  deliver(senders: NotificationSenders, deliveryId: string, now: Date = new Date()): Promise<void> {
    return deliverNotification(
      this.db,
      senders,
      deliveryId,
      now,
      this.publicBaseUrl,
      this.mediaShortBaseUrl,
    );
  }

  /** One replay (FR-52); the actor and original are recorded. */
  replay(id: string, actor: string, now: Date = new Date()): Promise<NotificationReplayResult> {
    return replayDelivery(this.db, id, actor, this.queue, now);
  }

  /** Bulk retry of the officer's explicit selection (FR-53). */
  retryBulk(
    ids: readonly string[],
    actor: string,
    now: Date = new Date(),
  ): Promise<NotificationBulkRetryResult> {
    return retryBulkDeliveries(this.db, ids, actor, this.queue, now);
  }

  /** The cross-event grid (FR-49, AC-53): newest first, cursor-paged, filtered. */
  page(query: {
    channel?: DeliveryChannel;
    status?: NotificationDeliveryStatusFilter;
    q?: string;
    from?: string;
    to?: string;
    cursor?: string;
  }): Promise<{ items: NotificationDeliveryRow[]; nextCursor?: string }> {
    return pageGrid(this.readDb, query);
  }

  /** One member's delivery rows (FR-51's Deliveries tab), the grid's row shape. */
  async pageForMember(
    memberNo: string,
    cursor: string | undefined,
    status?: NotificationDeliveryStatusFilter,
  ): Promise<{ items: NotificationDeliveryRow[]; nextCursor?: string }> {
    // The member is the 404: an unknown memberNo is not an empty page.
    const [member] = await this.readDb.query<{ id: string }>(
      `select id from members where lower(member_no) = lower($1)`,
      [memberNo],
    );
    if (!member) throw new NotFoundError(`Member ${memberNo} was not found`);
    return pageGrid(this.readDb, { cursor, status }, { memberNo });
  }

  /**
   * The plan page's Deliveries tab (AC-92): that event's plan delivery log,
   * newest first and cursor-paged, with the instance `kind` filter. An unknown
   * event is the 404; an event with no plan row has no log and reads an empty
   * page. Unlike the cross-event grid this keeps a date its occurrence
   * cancelled, because it is the plan's own trace (owner, U4a).
   */
  async pageForEvent(
    eventId: string,
    query: {
      kind?: SkipKind;
      status?: NotificationDeliveryStatusFilter;
      q?: string;
      cursor?: string;
    },
  ): Promise<{ items: NotificationDeliveryRow[]; nextCursor?: string }> {
    const [event] = await this.readDb.query<{ plan_id: string | null }>(
      `select p.id as plan_id
         from events e
         left join notification_plans p on p.event_id = e.id
        where e.id = $1`,
      [eventId],
    );
    if (!event) throw new NotFoundError(`Event ${eventId} was not found`);
    if (event.plan_id === null) return { items: [] };
    return pageGrid(this.readDb, query, { planId: event.plan_id });
  }

  /**
   * The four counts over a UTC date range, overall and per channel, plus the
   * derived retryable sub-count (FR-49, AC-49). Computed live from the rows, no
   * rollup table; `queued` covers `pending` and `sending`, a `skipped` delivery
   * is never a failure, and an instance its own occurrence cancelled (EC-2) is
   * in none of the four. `retryableFailed` is a sub-count of `failed` - the rows
   * a retry can fix - and never a fifth partition.
   */
  async summary(from: string, to: string): Promise<NotificationSummary> {
    const rows = await this.readDb.query<{
      channel: DeliveryChannel;
      sent: number;
      skipped: number;
      failed: number;
      queued: number;
      retryable_failed: number;
    }>(
      `select d.channel,
              (count(*) filter (where d.status = 'sent'))::int as sent,
              (count(*) filter (where d.status = 'skipped'))::int as skipped,
              (count(*) filter (where d.status = 'failed'))::int as failed,
              (count(*) filter (where d.status in ('pending', 'sending')))::int as queued,
              (count(*) filter (
                 where d.status = 'failed' and d.last_error_code = 'transport_unavailable'
               ))::int as retryable_failed
         from notification_deliveries d
         join notification_slot_instances i on i.id = d.instance_id
        where (d.created_at at time zone 'UTC')::date >= $1::date
          and (d.created_at at time zone 'UTC')::date <= $2::date
          and i.cancellation_code is distinct from 'occurrence_cancelled'
        group by d.channel`,
      [from, to],
    );
    const byChannel = new Map(rows.map((row) => [row.channel, row]));
    const counts = (channel: DeliveryChannel) => {
      const row = byChannel.get(channel);
      return {
        channel,
        sent: Number(row?.sent ?? 0),
        skipped: Number(row?.skipped ?? 0),
        failed: Number(row?.failed ?? 0),
        queued: Number(row?.queued ?? 0),
      };
    };
    // `ussd` is the inbox body and never a delivery, so the channels are the
    // three delivery channels; a channel with no rows counts zero.
    const channels = DELIVERY_CHANNELS.map(counts);
    const overall = channels.reduce(
      (sums, channel) => ({
        sent: sums.sent + channel.sent,
        skipped: sums.skipped + channel.skipped,
        failed: sums.failed + channel.failed,
        queued: sums.queued + channel.queued,
      }),
      { sent: 0, skipped: 0, failed: 0, queued: 0 },
    );
    // The retryable sub-count is summed from the same grouped rows: every row
    // has one of the three delivery channels, so no retryable failure is missed.
    const retryableFailed = rows.reduce((sum, row) => sum + Number(row.retryable_failed ?? 0), 0);
    return { from, to, overall, retryableFailed, channels };
  }
}
