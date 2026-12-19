import { createHash, randomUUID } from 'node:crypto';
import { toGsm7 } from '../domain/gsm7.js';
import { ConflictError, NotFoundError, ValidationError } from '../errors/domain-errors.js';
import {
  DEFAULT_USSD_BUDGET,
  paginateUssd,
  smsCapViolation,
  smsSegments,
} from '../domain/notifications/render.js';
import { NOTIFICATION_BODY_VARIABLES, resolvedValues } from '../domain/notifications/variables.js';
import type { NotificationValues } from '../domain/notifications/variables.js';
import { applySendPolicy, type SendMode } from '../domain/notifications/send-policy.js';
import { zonedWallClockToUtc } from '../domain/notifications/plan.js';
import { recipientsAt } from './notification-recipients.js';
import { toInstance, type InstanceRow } from './notification-instances.js';
import type {
  NotificationChangeAuthoredContent,
  NotificationChangeDraftInput,
  NotificationChangeDraftResult,
  NotificationChangeNoticeList,
  NotificationChangeReason,
  NotificationChangeReasonContent,
  NotificationChangeReasonInput,
  NotificationChangeReasonList,
  NotificationChangeResult,
  NotificationChangeSendInput,
  NotificationInstance,
  NotificationNoticeDocument,
} from '../schemas/notifications.js';
import type { Queue } from '../queue/port.js';
import type { Db, DbClient, Row } from '../db/sql.js';

/**
 * The change notice's composer and the reason catalogue (FR-19, FR-83, FR-94).
 *
 * A notice is authored for **one date** and held client-side under its draft id:
 * `compose` validates and renders with the sample recipient but stores nothing,
 * and `send` writes the notice and its enum-`change` instance in one
 * transaction, idempotent on `(plan_id, draft_id)` through the unique index
 * rather than a read-then-write. `composeEtag` covers the facts the render
 * depends on - the event's values, the reason's instant, the plan revision, the
 * live channel suppressions and the flier - so a fact that moved is re-approved
 * instead of silently changing what sends.
 */

/** FR-57: an inbox body above four screens is refused. */
const INBOX_MAX_SCREENS = 4;
/** FR-83: the only variable a notice's WhatsApp binding adds to the closed set. */
const REASON_VARIABLE = 'reason';

/**
 * AC-92's notice history is the newest 50 with no pager this round, and the
 * immediate-send tolerance that separates a stored `now` instant from a
 * `with_plan` one (see `listNotices`); a `now` notice records both instants
 * equal, so anything above jitter is the plan's tick.
 */
const NOTICE_HISTORY_LIMIT = 50;
const NOTICE_TIMING_TOLERANCE = '60 seconds';

export interface ChangeNoticeDependencies {
  queue?: Queue;
}

interface EventRow extends Row {
  id: string;
  name: string;
  status: string;
  timezone: string;
  venue_name: string | null;
  period_name: string | null;
}

interface PlanRow extends Row {
  id: string;
  revision: number;
}

interface OccurrenceRow extends Row {
  id: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
}

interface ReasonRow extends Row {
  id: string;
  label: string;
  content: unknown;
  about: string;
  /** Present on the catalogue read only; absent on a create/update returning row. */
  used_in_count?: number | null;
  retired_at: Date | string | null;
  created_by: string;
  created_at: Date | string;
  updated_by: string;
  updated_at: Date | string;
}

/** One notice's row plus its instance's status and derived reach (AC-92). */
interface NoticeListRow extends Row {
  id: string;
  title: string;
  occurrence_date: string;
  reason_sent: string | null;
  reason_label: string | null;
  published_by: string;
  published_at: Date | string;
  status: NotificationInstance['status'];
  recipient_count: number;
  timing: 'now' | 'with_plan';
  inbox_count: number;
  email_count: number;
  whatsapp_count: number;
  sms_count: number;
}

interface DefaultsRow extends Row {
  church_name: string;
  whatsapp_templates: unknown;
  send_mode: SendMode;
  send_from: string;
  send_to: string;
  send_hour: string;
  church_timezone: string;
  sms_max_segments: number;
}

/** The facts a compose is approved against; a change to any of them is `409 compose_stale`. */
interface ComposeFacts {
  event: Record<string, string | null>;
  plan: { id: string; revision: number };
  reason: { id: string; updatedAt: string } | null;
  suppression: Record<string, boolean>;
  flier: string | null;
}

function iso(value: Date | string | null | undefined): string {
  if (value === null || value === undefined) return '';
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Replaces `{{reason}}` literally: the sentence is opaque and is never re-scanned (FR-83). */
function substituteReason(body: string, sentence: string): string {
  return body.split('{{reason}}').join(sentence);
}

/** Substitutes the closed variable set; an unknown atom renders empty here, never `null`. */
function interpolate(body: string, values: NotificationValues): string {
  return body.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (_match, name: string) => {
    const value = (values as unknown as Record<string, string | null>)[name];
    return value ?? '';
  });
}

export class NotificationChangeRepository {
  constructor(
    private readonly db: Db,
    private readonly dependencies: ChangeNoticeDependencies = {},
  ) {}

  // -- compose ---------------------------------------------------------------

  /**
   * Validate, render and return the document; store nothing (FR-83). The only
   * writes are none at all: the draft lives with the client.
   */
  async compose(
    eventId: string,
    input: NotificationChangeDraftInput,
  ): Promise<NotificationChangeDraftResult> {
    const event = await this.eventRow(this.db, eventId);
    const plan = await this.planInForce(this.db, eventId);
    const occurrence = await this.occurrenceRow(this.db, eventId, input.occurrenceDate);
    const reason = await this.optionalReason(this.db, input.reasonId);
    const defaults = await this.defaults(this.db);

    const content = this.mergeContent(reason, input.content);
    const sentence = this.sentence(input.reason, reason !== null);
    const title = input.title ?? reason?.label ?? event.name;
    const document = this.document(content, sentence, title);

    this.assertKnownVariables(document);
    const audience = await recipientsAt(this.db, eventId, input.occurrenceDate);
    const values = this.values(event, input.occurrenceDate, occurrence, defaults, null, null);
    this.assertBudgets(document, values, audience, defaults.sms_max_segments);

    const flier = await this.flierToken(this.db, plan.id, plan.revision);
    const suppression = await this.suppressionState(this.db, eventId);
    const draftId = input.draftId ?? randomUUID();
    const facts: ComposeFacts = {
      event: {
        name: event.name,
        date: input.occurrenceDate,
        startTime: occurrence.start_time,
        endTime: occurrence.end_time,
        venue: event.venue_name,
        periodName: event.period_name,
        churchName: defaults.church_name,
      },
      plan,
      reason: reason ? { id: reason.id, updatedAt: iso(reason.updated_at) } : null,
      suppression,
      flier,
    };

    return {
      draftId,
      composeEtag: this.composeEtag(draftId, facts),
      document,
      title,
      sample: this.sample(document, event, input.occurrenceDate, occurrence, defaults, audience),
    };
  }

  // -- send ------------------------------------------------------------------

  /**
   * Send the drafted notice (FR-19, FR-83, FR-94). The draft id is the
   * idempotency key: the unique index decides the race, so a repeat - or a
   * concurrent repeat - returns the notice the first write made and fans out
   * nothing.
   */
  async send(
    eventId: string,
    input: NotificationChangeSendInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<NotificationChangeResult> {
    const plan = await this.planRowFor(this.db, eventId);
    if (plan) {
      const existing = await this.noticeForDraft(this.db, plan.id, input.draftId);
      if (existing) return { ...existing, created: false };
    }

    return this.db.transaction(async (tx) => {
      const event = await this.eventRow(tx, eventId);
      if (event.status !== 'active') {
        throw new ConflictError(
          'Only an active event can send a change notice',
          'event_not_active',
        );
      }
      const inForce = await this.planInForce(tx, eventId);
      const occurrence = await this.occurrenceRow(tx, eventId, input.occurrenceDate);
      const reason = await this.optionalReason(tx, input.reasonId);
      const defaults = await this.defaults(tx);
      const flier = await this.flierToken(tx, inForce.id, inForce.revision);
      const suppression = await this.suppressionState(tx, eventId);

      const facts: ComposeFacts = {
        event: {
          name: event.name,
          date: input.occurrenceDate,
          startTime: occurrence.start_time,
          endTime: occurrence.end_time,
          venue: event.venue_name,
          periodName: event.period_name,
          churchName: defaults.church_name,
        },
        plan: inForce,
        reason: reason ? { id: reason.id, updatedAt: iso(reason.updated_at) } : null,
        suppression,
        flier,
      };
      if (this.composeEtag(input.draftId, facts) !== input.composeEtag) {
        throw new ConflictError(
          'A rendered fact moved since this notice was composed; compose it again',
          'compose_stale',
        );
      }

      // FR-83: the send re-validates the carried document - the closed channel
      // set (Zod), every ordered parameter filled, and the body caps - rather
      // than trusting the client's bytes.
      this.assertKnownVariables(input.document);
      const audience = await recipientsAt(tx, eventId, input.occurrenceDate);
      const values = this.values(event, input.occurrenceDate, occurrence, defaults, null, null);
      this.assertBudgets(input.document, values, audience, defaults.sms_max_segments);

      // FR-94: the WhatsApp template is re-checked against the allowlist at send
      // time, so a template the provider withdrew is refused, not sent.
      if (input.document.whatsapp) {
        const allowlist = Object.values(this.whatsappAllowlist(defaults));
        if (!allowlist.includes(input.document.whatsapp.template)) {
          throw new ConflictError(
            `The WhatsApp template ${input.document.whatsapp.template} is not on the approved allowlist`,
            'whatsapp_template_retired',
          );
        }
      }

      const sendAt = this.sendInstant(now, input, occurrence, event, defaults);
      const noticeId = await this.insertNotice(tx, inForce, input, actor, now, occurrence);
      if (!noticeId) {
        // The index decided a concurrent repeat: return the first writer's rows.
        const existing = await this.noticeForDraft(tx, inForce.id, input.draftId);
        if (!existing) {
          throw new ConflictError('The notice could not be written', 'notice_conflict');
        }
        return { ...existing, created: false };
      }

      const instance = await this.insertInstance(tx, inForce, noticeId, input, occurrence, sendAt);
      if (input.timing === 'now') await this.enqueue(instance.id, sendAt);
      return { noticeId, created: true, instance: toInstance(instance) };
    });
  }

  // -- the plan page's notice history (AC-92) --------------------------------

  /**
   * The plan's change notices, newest first, the newest 50 with no pager this
   * round (AC-92). The stored notice row carries neither a timing column nor
   * per-channel counters, so both are derived at read:
   *
   * - **timing**: a `with_plan` notice dispatches on the plan's normal tick, so
   *   its instance `send_at` sits after `published_at`; a `now` notice records
   *   the same instant in both (`sendInstant` returns `now`). `TIMING_TOLERANCE`
   *   absorbs round-trip jitter and is not a stored rule. The derivation cannot
   *   tell a `with_plan` notice whose planned instant had already arrived (a
   *   `daily` send hour already passed, or a send window already open) from a
   *   `now` notice: both record `send_at <= published_at`, and no column
   *   distinguishes them.
   * - **counts**: the instance's own rows are what the notice reached - the
   *   written inbox messages, and the `sent` deliveries per channel; the
   *   instance's audience is the denominator the history reads `121/128`
   *   against.
   */
  async listNotices(eventId: string): Promise<NotificationChangeNoticeList> {
    const [event] = await this.db.query<{ id: string }>('select id from events where id = $1', [
      eventId,
    ]);
    if (!event) throw new NotFoundError(`Event ${eventId} was not found`);

    const rows = await this.db.query<NoticeListRow>(
      `select n.id, n.title, n.occurrence_date::text as occurrence_date,
              n.reason_sent, n.published_by, n.published_at, r.label as reason_label,
              i.status, i.recipient_count,
              case when i.send_at > n.published_at + $2::interval
                   then 'with_plan' else 'now' end as timing,
              (select count(*)::int from notification_messages msg
                where msg.instance_id = i.id) as inbox_count,
              (select count(*)::int from notification_deliveries d
                where d.instance_id = i.id and d.channel = 'email'
                  and d.status = 'sent') as email_count,
              (select count(*)::int from notification_deliveries d
                where d.instance_id = i.id and d.channel = 'whatsapp'
                  and d.status = 'sent') as whatsapp_count,
              (select count(*)::int from notification_deliveries d
                where d.instance_id = i.id and d.channel = 'sms'
                  and d.status = 'sent') as sms_count
         from notification_change_notices n
         join notification_plans p on p.id = n.plan_id
         join notification_slot_instances i on i.change_notice_id = n.id
         left join notification_change_reasons r on r.id = n.reason_id
        where p.event_id = $1
        order by n.published_at desc, n.id desc
        limit ${NOTICE_HISTORY_LIMIT}`,
      [eventId, NOTICE_TIMING_TOLERANCE],
    );

    return {
      notices: rows.map((row) => ({
        id: row.id,
        occurrenceDate: row.occurrence_date,
        title: row.title,
        timing: row.timing,
        status: row.status,
        counts: {
          inbox: Number(row.inbox_count),
          email: Number(row.email_count),
          whatsapp: Number(row.whatsapp_count),
          sms: Number(row.sms_count),
        },
        recipients: Number(row.recipient_count),
        reason: row.reason_label ?? row.reason_sent,
        author: row.published_by,
        sentAt: iso(row.published_at),
      })),
    };
  }

  // -- the reason catalogue --------------------------------------------------

  async listReasons(): Promise<NotificationChangeReasonList> {
    // The reason rows and the from-scratch scalar are one snapshot: a notice
    // sent between the two statements would otherwise make the list's counts
    // disagree with the head meta built from them.
    return this.db.transaction(async (tx) => {
      const rows = await tx.query<ReasonRow>(
        `select r.id, r.label, r.content, r.about, r.retired_at,
                r.created_by, r.created_at, r.updated_by, r.updated_at,
                coalesce(c.used_in_count, 0) as used_in_count
           from notification_change_reasons r
           left join (
                 select reason_id, count(*)::int as used_in_count
                   from notification_change_notices
                  where reason_id is not null
                  group by reason_id
                ) c on c.reason_id = r.id
          order by r.retired_at nulls first, r.label`,
      );
      const [scratch] = await tx.query<{ from_scratch_count: number }>(
        `select count(*)::int as from_scratch_count
           from notification_change_notices
          where reason_id is null`,
      );
      return {
        reasons: rows.map((row) => this.toReason(row)),
        fromScratchCount: Number(scratch?.from_scratch_count ?? 0),
      };
    });
  }

  async createReason(
    input: NotificationChangeReasonInput,
    actor: string,
  ): Promise<NotificationChangeReason> {
    this.assertReasonPlaceholders(input.content);
    const [row] = await this.db.query<ReasonRow>(
      `insert into notification_change_reasons (label, content, about, created_by, updated_by)
       values ($1, $2::jsonb, $3, $4, $4)
       returning id, label, content, about, retired_at, created_by, created_at, updated_by, updated_at`,
      [input.label, JSON.stringify(input.content), input.about, actor],
    );
    return this.toReason(row!);
  }

  async updateReason(
    id: string,
    input: NotificationChangeReasonInput,
    actor: string,
  ): Promise<NotificationChangeReason> {
    this.assertReasonPlaceholders(input.content);
    const [row] = await this.db.query<ReasonRow>(
      `update notification_change_reasons
          set label = $2, content = $3::jsonb, about = $4, updated_by = $5, updated_at = now()
        where id = $1
        returning id, label, content, about, retired_at, created_by, created_at, updated_by, updated_at`,
      [id, input.label, JSON.stringify(input.content), input.about, actor],
    );
    if (!row) throw new NotFoundError('The reason was not found', 'reason_not_found');
    return this.toReason(row, await this.usedInCount(id));
  }

  /** Retire, never delete: a sent notice keeps the document it sent (AGENTS 5). */
  async retireReason(id: string, actor: string): Promise<NotificationChangeReason> {
    const [row] = await this.db.query<ReasonRow>(
      `update notification_change_reasons
          set retired_at = coalesce(retired_at, now()), updated_by = $2, updated_at = now()
        where id = $1
        returning id, label, content, about, retired_at, created_by, created_at, updated_by, updated_at`,
      [id, actor],
    );
    if (!row) throw new NotFoundError('The reason was not found', 'reason_not_found');
    return this.toReason(row, await this.usedInCount(id));
  }

  // -- reads and the facts ---------------------------------------------------

  private async eventRow(client: DbClient, eventId: string): Promise<EventRow> {
    const [row] = await client.query<EventRow>(
      `select id, name, status, timezone, venue_name, period_name from events where id = $1`,
      [eventId],
    );
    if (!row) throw new NotFoundError(`Event ${eventId} was not found`);
    return row;
  }

  private async planRowFor(
    client: DbClient,
    eventId: string,
  ): Promise<{ id: string; next_revision: number } | null> {
    const [row] = await client.query<{ id: string; next_revision: number }>(
      'select id, next_revision from notification_plans where event_id = $1',
      [eventId],
    );
    return row ?? null;
  }

  /** The revision in force, which is what a notice is composed against. */
  private async planInForce(client: DbClient, eventId: string): Promise<PlanRow> {
    const [row] = await client.query<PlanRow>(
      `select p.id, r.revision
         from notification_plans p
         join notification_plan_revisions r on r.plan_id = p.id and r.status = 'in_force'
        where p.event_id = $1
        order by r.revision desc
        limit 1`,
      [eventId],
    );
    if (!row) {
      throw new ConflictError('The plan has no revision in force', 'plan_not_in_force');
    }
    return row;
  }

  private async occurrenceRow(
    client: DbClient,
    eventId: string,
    date: string,
  ): Promise<OccurrenceRow> {
    const [row] = await client.query<OccurrenceRow>(
      `select id, date::text as date, start_time, end_time
         from event_occurrences
        where event_id = $1 and date = $2`,
      [eventId, date],
    );
    if (!row) {
      throw new ValidationError(`The event has no occurrence on ${date}`, 'occurrence_not_found');
    }
    return row;
  }

  private async optionalReason(
    client: DbClient,
    reasonId: string | undefined,
  ): Promise<ReasonRow | null> {
    if (!reasonId) return null;
    const [row] = await client.query<ReasonRow>(
      `select id, label, content, about, retired_at, created_by, created_at, updated_by, updated_at
         from notification_change_reasons where id = $1`,
      [reasonId],
    );
    if (!row) throw new ValidationError('The reason was not found', 'reason_not_found');
    if (row.retired_at) {
      throw new ValidationError('The reason has been retired', 'reason_not_found');
    }
    return row;
  }

  private async defaults(client: DbClient): Promise<DefaultsRow> {
    const [row] = await client.query<DefaultsRow>(
      `select church_name, whatsapp_templates, send_mode, send_from::text as send_from,
              send_to::text as send_to, send_hour::text as send_hour, church_timezone,
              sms_max_segments
         from notification_defaults where id = 'church'`,
    );
    return {
      ...(row ?? {
        church_name: 'The Church',
        whatsapp_templates: {},
        send_mode: 'window' as SendMode,
        send_from: '08:00',
        send_to: '20:00',
        send_hour: '14:00',
        church_timezone: 'Africa/Lagos',
        sms_max_segments: 3,
      }),
      send_from: (row?.send_from ?? '08:00').slice(0, 5),
      send_to: (row?.send_to ?? '20:00').slice(0, 5),
      send_hour: (row?.send_hour ?? '14:00').slice(0, 5),
    };
  }

  private async flierToken(
    client: DbClient,
    planId: string,
    revision: number,
  ): Promise<string | null> {
    const [row] = await client.query<{ token: string }>(
      `select token from event_fliers
        where plan_id = $1 and revision = $2 and design_key = 'default' and token is not null`,
      [planId, revision],
    );
    return row?.token ?? null;
  }

  /**
   * The channel axes live in FR-94; a notice obeys a channel suppression only.
   * The inbox is not a suppressible channel: its row is still written (FR-91).
   */
  private async suppressionState(
    client: DbClient,
    eventId: string,
  ): Promise<Record<string, boolean>> {
    const rows = await client.query<{ channel: string }>(
      `select channel from event_notification_suppressions
        where event_id = $1 and axis = 'channel' and revoked_at is null`,
      [eventId],
    );
    const state: Record<string, boolean> = { sms: false, email: false, whatsapp: false };
    for (const row of rows) {
      if (row.channel in state) state[row.channel] = true;
    }
    return state;
  }

  private composeEtag(draftId: string, facts: ComposeFacts): string {
    // One canonical shape, built the same way by compose and send, so a moved
    // fact changes it and nothing else does.
    return createHash('sha256')
      .update(
        JSON.stringify({
          version: 1,
          draftId,
          event: facts.event,
          plan: facts.plan,
          reason: facts.reason,
          suppression: facts.suppression,
          flier: facts.flier,
        }),
        'utf8',
      )
      .digest('hex');
  }

  // -- composition -----------------------------------------------------------

  /** From a reason, the reason supplies each channel; the officer's entry wins. */
  private mergeContent(
    reason: ReasonRow | null,
    overrides: NotificationChangeAuthoredContent | undefined,
  ): NotificationChangeReasonContent {
    const authored = overrides ?? {};
    if (!reason) {
      if (!authored.body?.trim()) {
        throw new ValidationError('The notice body is empty', 'body_empty');
      }
      return {
        body: authored.body,
        ...(authored.email ? { email: authored.email } : {}),
        ...(authored.whatsapp ? { whatsapp: authored.whatsapp } : {}),
      };
    }
    const base = this.parseContent(reason.content);
    const body = authored.body?.trim() ? authored.body : base.body;
    if (!body.trim()) {
      throw new ValidationError('The notice body is empty', 'body_empty');
    }
    const email = authored.email
      ? {
          subject: authored.email.subject,
          ...((authored.email.body ?? base.email?.body)
            ? { body: authored.email.body ?? base.email?.body }
            : {}),
        }
      : base.email;
    const whatsapp = authored.whatsapp ?? base.whatsapp;
    return {
      body,
      ...(email ? { email } : {}),
      ...(whatsapp ? { whatsapp } : {}),
    };
  }

  private parseContent(content: unknown): NotificationChangeReasonContent {
    const record = (content ?? {}) as Record<string, unknown>;
    return {
      body: text(record.body),
      ...(record.email ? { email: record.email as NotificationChangeReasonContent['email'] } : {}),
      ...(record.whatsapp
        ? { whatsapp: record.whatsapp as NotificationChangeReasonContent['whatsapp'] }
        : {}),
    };
  }

  /** FR-83: empty is `reason_empty`, a brace is `reason_not_plain`, and it is substituted last. */
  private sentence(value: string | undefined, required: boolean): string {
    const sentence = (value ?? '').trim();
    if (sentence.length === 0) {
      if (required) throw new ValidationError('The reason sentence is empty', 'reason_empty');
      return '';
    }
    if (sentence.includes('{{')) {
      throw new ValidationError(
        'The reason sentence must not contain {{; it is substituted last',
        'reason_not_plain',
      );
    }
    return sentence;
  }

  private document(
    content: NotificationChangeReasonContent,
    sentence: string,
    title: string,
  ): NotificationNoticeDocument {
    const body = substituteReason(content.body, sentence);
    const subject = content.email?.subject ?? title;
    const emailBody = content.email?.body ? substituteReason(content.email.body, sentence) : body;
    return {
      sms: { text: body },
      inbox: { text: body },
      email: {
        subject: substituteReason(subject, sentence),
        text: emailBody,
      },
      ...(content.whatsapp
        ? {
            whatsapp: {
              template: content.whatsapp.template,
              parameters: this.parameters(content.whatsapp.parameterMap, sentence),
            },
          }
        : {}),
    };
  }

  /**
   * The reason's name-to-slot map becomes ordered parameters (FR-83): every slot
   * from 1 to the highest is filled, a gap is refused, and `reason` is the only
   * key that carries prose rather than an atom.
   */
  private parameters(parameterMap: Record<string, number>, sentence: string): string[] {
    const entries = Object.entries(parameterMap);
    if (entries.length === 0) {
      throw new ValidationError(
        'The WhatsApp binding names no parameter',
        'whatsapp_parameter_missing',
      );
    }
    const highest = Math.max(...entries.map(([, slot]) => slot));
    const parameters: string[] = [];
    for (let slot = 1; slot <= highest; slot += 1) {
      const match = entries.find(([, value]) => value === slot);
      if (!match) {
        throw new ValidationError(
          `The WhatsApp binding leaves slot ${slot} empty`,
          'whatsapp_parameter_gap',
        );
      }
      const [name] = match;
      if (name === REASON_VARIABLE) {
        parameters.push(sentence);
      } else if ((NOTIFICATION_BODY_VARIABLES as readonly string[]).includes(name)) {
        parameters.push(`{{${name}}}`);
      } else {
        throw new ValidationError(`unknown variable {{${name}}}`, 'unknown_variable');
      }
    }
    if (parameters.some((value) => value.trim().length === 0)) {
      throw new ValidationError('A WhatsApp parameter resolves empty', 'whatsapp_parameter_empty');
    }
    return parameters;
  }

  private assertKnownVariables(document: NotificationNoticeDocument): void {
    for (const value of this.documentTexts(document)) {
      for (const match of value.matchAll(/\{\{([A-Za-z0-9_]+)\}\}/g)) {
        if (!(NOTIFICATION_BODY_VARIABLES as readonly string[]).includes(match[1]!)) {
          throw new ValidationError(`unknown variable {{${match[1]}}}`, 'unknown_variable');
        }
      }
    }
  }

  private documentTexts(document: NotificationNoticeDocument): string[] {
    return [
      document.sms.text,
      document.inbox.text,
      document.email.subject,
      document.email.text,
      ...(document.whatsapp?.parameters ?? []),
    ];
  }

  /**
   * FR-57's budgets, measured against the audience's longest first name: the
   * merged body is what an officer would see, so the cap names the channel that
   * blew it rather than refusing "the notice". The SMS cap is the church's
   * `sms_max_segments`, never a hardcoded constant.
   */
  private assertBudgets(
    document: NotificationNoticeDocument,
    values: NotificationValues,
    audience: readonly { firstName: string | null }[],
    smsMaxSegments: number,
  ): void {
    const longest = [...audience]
      .map((member) => member.firstName ?? '')
      .sort((left, right) => right.length - left.length)[0];
    const measured = resolvedValues({ ...values, firstName: longest || values.firstName });

    const sms = smsCapViolation(document.sms.text, measured, smsMaxSegments);
    if (sms.overCap) {
      throw new ValidationError(
        `SMS: the body needs ${sms.segments} segments; the cap is ${smsMaxSegments}`,
        'reason_too_long',
      );
    }
    const inbox = paginateUssd(interpolate(document.inbox.text, measured), DEFAULT_USSD_BUDGET);
    if (inbox.length > INBOX_MAX_SCREENS) {
      throw new ValidationError(
        `Inbox: the body needs ${inbox.length} screens; the cap is ${INBOX_MAX_SCREENS}`,
        'reason_too_long',
      );
    }
  }

  private values(
    event: EventRow,
    date: string,
    occurrence: OccurrenceRow,
    defaults: DefaultsRow,
    member: { firstName: string | null; memberNo?: string | null } | null | undefined,
    fullName: string | null,
  ): NotificationValues {
    return {
      firstName: member?.firstName ?? null,
      fullName,
      eventName: event.name,
      eventDate: date,
      startTime: occurrence.start_time ?? null,
      endTime: occurrence.end_time ?? null,
      venue: event.venue_name,
      periodName: event.period_name,
      memberNo: member?.memberNo ?? null,
      churchName: defaults.church_name,
      flierUrl: null,
    };
  }

  /** The dialog's panes: what the sample recipient would receive, labelled, never named. */
  private sample(
    document: NotificationNoticeDocument,
    event: EventRow,
    date: string,
    occurrence: OccurrenceRow,
    defaults: DefaultsRow,
    audience: readonly {
      firstName: string | null;
      lastName?: string | null;
      otherNames?: string | null;
      memberNo?: string | null;
    }[],
  ) {
    const member = [...audience].sort((left, right) =>
      (left.memberNo ?? '').localeCompare(right.memberNo ?? ''),
    )[0];
    const fullName = member
      ? [member.firstName, member.lastName, member.otherNames].filter(Boolean).join(' ') || null
      : null;
    // A notice refuses both flier variables, so it carries no flier value (FR-14).
    const values = resolvedValues(this.values(event, date, occurrence, defaults, member, fullName));
    const sms = smsSegments(interpolate(document.sms.text, values));
    // The inbox body is the USSD body: it is transliterated before it is
    // measured, so the preview carries the same text the inbox row will.
    const inboxBody = toGsm7(interpolate(document.inbox.text, values));
    return {
      recipient: 'Sample recipient' as const,
      sms,
      inbox: {
        body: inboxBody,
        screens: paginateUssd(inboxBody, DEFAULT_USSD_BUDGET),
        budget: DEFAULT_USSD_BUDGET,
      },
      email: {
        subject: interpolate(document.email.subject, values),
        text: interpolate(document.email.text, values),
      },
      whatsapp: document.whatsapp
        ? {
            template: document.whatsapp.template,
            parameters: document.whatsapp.parameters.map((value) => interpolate(value, values)),
          }
        : null,
    };
  }

  // -- the writes ------------------------------------------------------------

  private whatsappAllowlist(defaults: DefaultsRow): Record<string, string> {
    const raw = (defaults.whatsapp_templates ?? {}) as Record<string, unknown>;
    const allowlist: Record<string, string> = {};
    for (const [name, value] of Object.entries(raw)) {
      if (typeof value === 'string') allowlist[name] = value;
    }
    return allowlist;
  }

  /**
   * The instant a notice holds (FR-19). "Send now" dispatches immediately and
   * ignores the window; "send with the plan" obeys the window and the send hour
   * but not cadence, so it is the slot policy's ordinary treatment.
   */
  private sendInstant(
    now: Date,
    input: NotificationChangeSendInput,
    occurrence: OccurrenceRow,
    event: EventRow,
    defaults: DefaultsRow,
  ): Date {
    if (input.timing === 'now') return new Date(now.getTime());
    const planned = applySendPolicy(now, 'announce', defaults.send_mode, {
      sendFrom: defaults.send_from,
      sendTo: defaults.send_to,
      sendHour: defaults.send_hour,
      churchTimezone: defaults.church_timezone,
    });
    const startTime = occurrence.start_time ?? '00:00';
    const start = zonedWallClockToUtc(occurrence.date, startTime, event.timezone);
    if (planned.getTime() > start.getTime()) {
      throw new ValidationError(
        `The plan's next send (${planned.toISOString()}) falls after the occurrence starts`,
        'plan_send_after_occurrence',
      );
    }
    return planned;
  }

  private async insertNotice(
    client: DbClient,
    plan: PlanRow,
    input: NotificationChangeSendInput,
    actor: string,
    now: Date,
    occurrence: OccurrenceRow,
  ): Promise<string | null> {
    const document = input.document;
    const [row] = await client.query<{ id: string }>(
      `insert into notification_change_notices
         (plan_id, title, body_text, whatsapp_template, whatsapp_parameters,
          email_subject, email_body_text, published_by, published_at,
          occurrence_date, occurrence_id, draft_id, reason_id, reason_sent, content)
       values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb)
       on conflict (plan_id, draft_id) where draft_id is not null do nothing
       returning id`,
      [
        plan.id,
        input.title,
        document.inbox.text,
        document.whatsapp?.template ?? null,
        JSON.stringify(document.whatsapp?.parameters ?? []),
        document.email.subject,
        document.email.text,
        actor,
        now,
        occurrence.date,
        occurrence.id,
        input.draftId,
        input.reasonId ?? null,
        input.reason?.trim() || null,
        JSON.stringify(document),
      ],
    );
    return row?.id ?? null;
  }

  private async insertInstance(
    client: DbClient,
    plan: PlanRow,
    noticeId: string,
    input: NotificationChangeSendInput,
    occurrence: OccurrenceRow,
    sendAt: Date,
  ): Promise<InstanceRow> {
    // FR-22: a change instance freezes the plan's default design row (or its
    // marker row); absent a default entry it freezes NULL (text-only).
    const [design] = await client.query<{ id: string }>(
      `select id from event_fliers
        where plan_id = $1 and revision = $2 and design_key = 'default'`,
      [plan.id, plan.revision],
    );
    const [row] = await client.query<InstanceRow>(
      `insert into notification_slot_instances
         (plan_id, slot_id, change_notice_id, kind, revision, occurrence_id,
          occurrence_date, send_at, delivery_at, flier_id, status)
       values ($1, null, $2, 'change', $3, $4, $5, $6, $7, $8, 'scheduled')
       returning id, plan_id, kind, revision, occurrence_date::text as occurrence_date,
                 send_at, delivery_at, status, recipient_count, sent_count,
                 skipped_count, failed_count, change_notice_id, inbox_skipped,
                 cancellation_code, cancellation_reason, cancelled_at, cancelled_by`,
      [
        plan.id,
        noticeId,
        plan.revision,
        occurrence.id,
        occurrence.date,
        sendAt,
        sendAt,
        design?.id ?? null,
      ],
    );
    return row!;
  }

  private async noticeForDraft(
    client: DbClient,
    planId: string,
    draftId: string,
  ): Promise<{ noticeId: string; instance: NotificationInstance } | null> {
    const [notice] = await client.query<{ id: string }>(
      `select id from notification_change_notices where plan_id = $1 and draft_id = $2`,
      [planId, draftId],
    );
    if (!notice) return null;
    const [instance] = await client.query<InstanceRow>(
      `select id, plan_id, kind, revision, occurrence_date::text as occurrence_date,
              send_at, delivery_at, status, recipient_count, sent_count,
              skipped_count, failed_count, change_notice_id, inbox_skipped,
              cancellation_code, cancellation_reason, cancelled_at, cancelled_by
         from notification_slot_instances
        where change_notice_id = $1
        order by send_at
        limit 1`,
      [notice.id],
    );
    if (!instance) return null;
    return { noticeId: notice.id, instance: toInstance(instance) };
  }

  private async enqueue(instanceId: string, at: Date): Promise<void> {
    const queue = this.dependencies.queue;
    if (!queue) return;
    await queue.enqueue(
      'notification.fanout',
      { instanceId },
      { singletonKey: `instance:${instanceId}`, startAfter: at },
    );
  }

  /** FR-83: a body or its email subject without `{{reason}}` is refused at the editor. */
  private assertReasonPlaceholders(content: NotificationChangeReasonContent): void {
    if (!content.body.includes('{{reason}}')) {
      throw new ValidationError('The body must carry {{reason}}', 'reason_placeholder_required');
    }
    if (content.email && !content.email.subject.includes('{{reason}}')) {
      throw new ValidationError(
        'The email subject must carry {{reason}}',
        'reason_placeholder_required',
      );
    }
  }

  /** The sent notices one reason used; a write's answer carries it too (FR-83). */
  private async usedInCount(reasonId: string): Promise<number> {
    const [row] = await this.db.query<{ used_in_count: number }>(
      `select count(*)::int as used_in_count
         from notification_change_notices
        where reason_id = $1`,
      [reasonId],
    );
    return Number(row?.used_in_count ?? 0);
  }

  private toReason(row: ReasonRow, usedInCount = 0): NotificationChangeReason {
    return {
      id: row.id,
      label: row.label,
      about: row.about as NotificationChangeReason['about'],
      content: this.parseContent(row.content),
      usedInCount: Number(row.used_in_count ?? usedInCount),
      retiredAt: row.retired_at ? iso(row.retired_at) : null,
      createdBy: row.created_by,
      createdAt: iso(row.created_at),
      updatedBy: row.updated_by,
      updatedAt: iso(row.updated_at),
    };
  }
}
