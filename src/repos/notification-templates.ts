import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import {
  ConflictError,
  DeliveryUnavailableError,
  FlierTooLargeError,
  NotFoundError,
  UnsupportedFlierError,
  ValidationError,
} from '../errors/domain-errors.js';
import { sqlState, sqlConstraint } from '../errors/sqlstate.js';
import {
  EMAIL_TEXT_VARIABLES,
  NOTIFICATION_BODY_VARIABLES,
  assertKnownVariables,
  resolvedValues,
  substitutePlain,
  weekdayName,
  wholeDaysBetween,
  type NotificationValues,
} from '../domain/notifications/variables.js';
import {
  DEFAULT_USSD_BUDGET,
  emailDocumentText,
  inboxBody,
  renderEmail,
  renderSms,
  renderUssd,
  renderWhatsApp,
  smsSegments,
  validateEmailDocument,
  type EmailNode,
  type FlierReference,
} from '../domain/notifications/render.js';
import {
  reminderPositions,
  resolveSlot,
  type PlanEventFacts,
} from '../domain/notifications/plan.js';
import { memberMatchesEventAudiences } from '../domain/event-audiences.js';
import { PHOTO_MAX_BYTES, mediaTypeOf, sniffPhotoType } from '../domain/photos.js';
import { audienceRegister, type RegisterMember } from './audience-members.js';
import { audienceRules, eventAudiences } from './event-audiences.js';
import { resolveRecipients } from './notification-recipients.js';
import {
  canonicalTemplateRevisionEtag,
  checkNotificationTemplateDraft,
  notificationTemplateContentReadSchema,
  notificationTemplateContentSchema,
  notificationTemplateScheduleSchema,
  notificationTemplateScopeSchema,
  storedContent,
  type NotificationSlotKind,
  type NotificationTemplateContent,
  type NotificationTemplateCreate,
  type NotificationTemplateDetail,
  type NotificationTemplateEventList,
  type NotificationTemplateInForceList,
  type NotificationTemplateList,
  type NotificationTemplateListQuery,
  type NotificationTemplatePreview,
  type NotificationTemplatePreviewBlock,
  type NotificationTemplatePreviewSlot,
  type NotificationTemplateRecord,
  type NotificationTemplateRevision,
  type NotificationTemplateSaveIssue,
  type NotificationTemplateScheduleSlot,
  type NotificationTemplateScheduleSlotInput,
  type NotificationTemplateScope,
  type NotificationTemplateScopeTarget,
  type NotificationTemplateUpdate,
} from '../schemas/notifications.js';
import type { Db, DbClient, Row } from '../db/sql.js';
import { flierStorageKey, type FlierLocator, type FlierStore } from '../storage/flier-store.js';
import { decodeCursor, encodeCursor, cursorTimestampSchema } from './cursors.js';

const CHANNEL_ORDER = ['email', 'whatsapp', 'sms', 'ussd'] as const;
const KIND_ORDER = ['announce', 'reminder', 'starts', 'last'] as const;
const VENUE_TYPE_LABELS: Record<string, string> = {
  auditorium: 'Auditorium',
  virtual: 'Virtual',
  hybrid: 'Hybrid',
};
const WEEKDAY_LABELS: Record<string, string> = {
  MON: 'Monday',
  TUE: 'Tuesday',
  WED: 'Wednesday',
  THU: 'Thursday',
  FRI: 'Friday',
  SAT: 'Saturday',
  SUN: 'Sunday',
};

interface TemplateRow extends Row {
  id: string;
  name: string;
  description: string;
  archived_at: Date | string | null;
  archived_by: string | null;
  created_by: string;
  created_at: Date | string;
  updated_by: string;
  updated_at: Date | string;
}

interface RevisionRow extends Row {
  template_id: string;
  revision: number;
  state: 'draft' | 'ready' | 'superseded';
  scope: unknown;
  schedule: unknown;
  content: unknown;
  created_by: string;
  created_at: Date | string;
  updated_by: string;
  updated_at: Date | string;
  published_by: string | null;
  published_at: Date | string | null;
  frozen_at: Date | string | null;
}

interface ListRow extends TemplateRow {
  head_revision: number;
  head_state: 'draft' | 'ready' | 'superseded';
  scope: unknown;
  content: unknown;
  matching_event_count: number | string;
  in_force_count: number | string;
  in_force_older_count: number | string;
}

interface FlierRow extends Row {
  token: string;
  storage: 's3' | 'db';
  storage_key: string | null;
  bytes: Uint8Array | null;
  content_type: 'image/webp' | 'image/jpeg' | 'image/png';
  byte_size: number;
  sha256: string;
  uploaded_at: Date | string;
}

interface SampleEventRow extends Row {
  id: string;
  event_no: string;
  name: string;
  status: 'draft' | 'active' | 'archived';
  start_time: string | null;
  end_time: string | null;
  timezone: string;
  venue_name: string | null;
  period_name: string | null;
  start_date: string;
  end_date: string;
}

export interface TemplateFlierMeta {
  token: string;
  contentType: 'image/webp' | 'image/jpeg' | 'image/png';
  byteSize: number;
  sha256: string;
  url: string;
  uploadedAt: string;
}

function isoTimestamp(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function flierUrl(token: string): string {
  return `/fliers/${token}`;
}

function displayName(
  firstName: string | null,
  lastName: string | null,
  otherNames: string | null,
): string {
  return [firstName, lastName, otherNames].filter((part) => part && part.trim()).join(' ');
}

/**
 * The scope's SQL predicate over the `events e` alias. Include targets are
 * conjunctive (each must match) and exclude targets are subtractive, which is
 * what AC-95's audience *and* venueType include states. A `tag` target matches
 * nothing because its entity does not exist yet (FR-89).
 */
export function scopePredicate(scopeExpression: string): string {
  const matches = (target: string): string => `(
    (${target}->>'type' = 'event' and e.id::text = ${target}->>'id')
    or (${target}->>'type' = 'period' and e.period_id = ${target}->>'id')
    or (${target}->>'type' = 'audience' and exists (
      select 1 from event_audiences ea
       where ea.event_id = e.id and ea.audience_id::text = ${target}->>'id'))
    or (${target}->>'type' = 'venueType' and e.venue_type = ${target}->>'id')
    or (${target}->>'type' = 'weekday' and exists (
      select 1 from event_occurrences o
       where o.event_id = e.id
         and upper(to_char(o.date, 'DY')) = upper(${target}->>'id')))
    or (${target}->>'type' = 'tag' and false)
  )`;
  return `(
    not exists (
      select 1 from jsonb_array_elements(coalesce(${scopeExpression}->'include', '[]'::jsonb)) inc
       where not ${matches('inc')}
    )
    and not exists (
      select 1 from jsonb_array_elements(coalesce(${scopeExpression}->'exclude', '[]'::jsonb)) exc
       where ${matches('exc')}
    )
  )`;
}

/**
 * The server assigns `slotId` from the kind and its 1-based position in that
 * kind (FR-70). A kind that appears once carries no suffix (`slot_announce`); a
 * repeated kind is numbered in schedule order (`slot_reminder_1`,
 * `slot_reminder_2`). Deriving it rather than storing a random id keeps a
 * schedule stable across a save that edits only content, so a `slotOverrides`
 * key still names the same slot.
 */
function withSlotIds(
  schedule: readonly NotificationTemplateScheduleSlotInput[],
): NotificationTemplateScheduleSlot[] {
  const totals = new Map<NotificationSlotKind, number>();
  for (const slot of schedule) totals.set(slot.kind, (totals.get(slot.kind) ?? 0) + 1);
  const positions = new Map<NotificationSlotKind, number>();
  return schedule.map((slot) => {
    const next = (positions.get(slot.kind) ?? 0) + 1;
    positions.set(slot.kind, next);
    const suffix = (totals.get(slot.kind) ?? 1) > 1 ? `_${next}` : '';
    return { ...slot, slotId: `slot_${slot.kind}${suffix}` };
  });
}

function toRecord(row: TemplateRow): NotificationTemplateRecord {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    archivedAt: isoTimestamp(row.archived_at),
    archivedBy: row.archived_by,
    createdBy: row.created_by,
    createdAt: isoTimestamp(row.created_at)!,
    updatedBy: row.updated_by,
    updatedAt: isoTimestamp(row.updated_at)!,
  };
}

function toRevision(row: RevisionRow): NotificationTemplateRevision {
  return {
    revision: Number(row.revision),
    state: row.state,
    scope: notificationTemplateScopeSchema.parse(row.scope ?? { include: [], exclude: [] }),
    schedule: notificationTemplateScheduleSchema.parse(row.schedule ?? []),
    // Parsed as a read: an email payload stored before `bodyTextGenerated`
    // existed normalises to `false` (edited) instead of failing (FR-61).
    content: notificationTemplateContentReadSchema.parse(row.content ?? { kinds: {} }),
    createdBy: row.created_by,
    createdAt: isoTimestamp(row.created_at)!,
    updatedBy: row.updated_by,
    updatedAt: isoTimestamp(row.updated_at)!,
    publishedBy: row.published_by,
    publishedAt: isoTimestamp(row.published_at),
    frozenAt: isoTimestamp(row.frozen_at),
  };
}

function emptyScope(): NotificationTemplateScope {
  return { include: [], exclude: [] };
}

function kindChannels(
  payload: NotificationTemplateContent['kinds'][NotificationSlotKind] | undefined,
): string[] {
  if (!payload) return [];
  return CHANNEL_ORDER.filter((channel) => payload[channel] !== undefined);
}

/** The `kind -> channel -> payload` bodies a revision carries, in a stable order. */
function contentKinds(content: NotificationTemplateContent): NotificationSlotKind[] {
  return KIND_ORDER.filter((kind) => content.kinds[kind] !== undefined);
}

function contentChannels(content: NotificationTemplateContent): string[] {
  const present = new Set<string>();
  for (const payload of Object.values(content.kinds)) {
    for (const channel of kindChannels(payload)) present.add(channel);
  }
  return CHANNEL_ORDER.filter((channel) => present.has(channel));
}

function emailTexts(node: EmailNode): string[] {
  const texts: string[] = [];
  const visit = (current: EmailNode): void => {
    if (typeof current.text === 'string') texts.push(current.text);
    for (const child of current.content ?? []) visit(child);
  };
  visit(node);
  return texts;
}

/** One kind's payloads as the write schema models them, which is what a save stores. */
type StoredPayload = NonNullable<NotificationTemplateContent['kinds'][NotificationSlotKind]>;

/**
 * FR-61's generation step: an email payload saved with a body and **no**
 * plain-text alternative gets one derived from that body, recorded as
 * generated. It runs on the **stored** content - after `storedContent()` has
 * dropped a client's echoed flag - so the server's own `true` survives the
 * strip, and it runs before `assertNonEmptyBodies`, so the derived text is not
 * seen as missing. An explicit alternative (including an empty one) is kept
 * verbatim, and the save rule then refuses it if it is blank.
 */
function withGeneratedEmailText(content: NotificationTemplateContent): NotificationTemplateContent {
  const payload = (entry: StoredPayload | undefined): StoredPayload | undefined => {
    if (!entry?.email || entry.email.bodyText !== undefined) return entry;
    return {
      ...entry,
      email: {
        ...entry.email,
        bodyText: emailDocumentText(entry.email.body as unknown as EmailNode),
        bodyTextGenerated: true,
      },
    };
  };

  const kinds: NotificationTemplateContent['kinds'] = {};
  for (const [kind, entry] of Object.entries(content.kinds) as Array<
    [NotificationSlotKind, StoredPayload | undefined]
  >) {
    const generated = payload(entry);
    if (generated) kinds[kind] = generated;
  }
  if (!content.slotOverrides) return { kinds };

  const slotOverrides: Record<string, StoredPayload> = {};
  for (const [slotId, entry] of Object.entries(content.slotOverrides)) {
    const generated = payload(entry);
    if (generated) slotOverrides[slotId] = generated;
  }
  return { kinds, slotOverrides };
}

function mapTemplateError(error: unknown): unknown {
  const state = sqlState(error);
  const constraint = sqlConstraint(error);
  if (state === '23505') {
    if (constraint?.includes('notification_templates_name_key')) {
      return new ConflictError('A template with that name already exists', 'template_name_in_use');
    }
    return new ConflictError('A unique value is already in use', 'conflict');
  }
  if (state === '23503') {
    return new NotFoundError('A referenced template revision was not found');
  }
  if (state === '23514') {
    return new ValidationError('A database constraint rejected the value', 'validation_error');
  }
  return error;
}

/**
 * The template library (member-registrations-event-notifications.md N-15,
 * FR-64-FR-89, 2026-12-02).
 *
 * The record owns the name and description; a revision owns scope, schedule and
 * content and moves only `draft -> ready -> superseded`. A save overwrites the
 * one draft in place or writes the next number beside a ready revision, and the
 * `If-Match` token is the canonical hash of the head revision's content, so a
 * peer's save is seen while an officer's own failed save is not punished.
 */
export class NotificationTemplateRepository {
  constructor(
    private readonly db: Db,
    private readonly flierStore: FlierStore,
  ) {}

  private async recordRow(client: DbClient, id: string): Promise<TemplateRow | null> {
    const [row] = await client.query<TemplateRow>(
      `select id, name, description, archived_at, archived_by,
              created_by, created_at, updated_by, updated_at
         from notification_templates
        where id = $1`,
      [id],
    );
    return row ?? null;
  }

  private async requireRecord(client: DbClient, id: string): Promise<TemplateRow> {
    const row = await this.recordRow(client, id);
    if (!row) throw new NotFoundError(`Template ${id} was not found`);
    return row;
  }

  private async revisionRows(client: DbClient, templateId: string): Promise<RevisionRow[]> {
    return client.query<RevisionRow>(
      `select template_id, revision, state, scope, schedule, content,
              created_by, created_at, updated_by, updated_at,
              published_by, published_at, frozen_at
         from notification_template_revisions
        where template_id = $1
        order by revision desc`,
      [templateId],
    );
  }

  private async detailWith(client: DbClient, id: string): Promise<NotificationTemplateDetail> {
    const record = await this.requireRecord(client, id);
    const revisions = (await this.revisionRows(client, id)).map(toRevision);
    if (revisions.length === 0) {
      throw new ConflictError('The template has no revision', 'template_not_ready');
    }
    const head = revisions[0]!;
    return {
      ...toRecord(record),
      revisionCount: head.revision,
      headRevision: head,
      readyRevision: revisions.find((revision) => revision.state === 'ready') ?? null,
      revisions,
    };
  }

  private async flierRow(
    client: DbClient,
    templateId: string,
    revision: number,
  ): Promise<FlierRow | null> {
    const [row] = await client.query<FlierRow>(
      `select token, storage, storage_key, bytes, content_type, byte_size, sha256, uploaded_at
         from event_fliers
        where template_id = $1 and template_revision = $2`,
      [templateId, revision],
    );
    return row ?? null;
  }

  private toFlierMeta(row: FlierRow | null): TemplateFlierMeta | null {
    if (!row) return null;
    return {
      token: row.token,
      contentType: row.content_type,
      byteSize: row.byte_size,
      sha256: row.sha256,
      url: flierUrl(row.token),
      uploadedAt: isoTimestamp(row.uploaded_at)!,
    };
  }

  private async labelsFor(
    targets: readonly NotificationTemplateScopeTarget[],
  ): Promise<Map<string, string>> {
    const labels = new Map<string, string>();
    const eventIds = targets
      .filter((target) => target.type === 'event' && isUuid(target.id))
      .map((target) => target.id);
    const audienceIds = targets
      .filter((target) => target.type === 'audience' && isUuid(target.id))
      .map((target) => target.id);
    const periodIds = targets
      .filter((target) => target.type === 'period')
      .map((target) => target.id);

    if (eventIds.length > 0) {
      const rows = await this.db.query<{ id: string; name: string }>(
        'select id::text as id, name from events where id = any($1::uuid[])',
        [eventIds],
      );
      for (const row of rows) labels.set(`event:${row.id}`, row.name);
    }
    if (audienceIds.length > 0) {
      const rows = await this.db.query<{ id: string; name: string }>(
        'select id::text as id, name from audiences where id = any($1::uuid[])',
        [audienceIds],
      );
      for (const row of rows) labels.set(`audience:${row.id}`, row.name);
    }
    if (periodIds.length > 0) {
      const rows = await this.db.query<{ period_id: string; period_name: string }>(
        `select distinct on (period_id) period_id, period_name
           from events
          where period_id = any($1::text[]) and period_name is not null
          order by period_id, updated_at desc`,
        [periodIds],
      );
      for (const row of rows) labels.set(`period:${row.period_id}`, row.period_name);
    }
    for (const target of targets) {
      if (target.type === 'venueType') {
        labels.set(`venueType:${target.id}`, VENUE_TYPE_LABELS[target.id] ?? target.id);
      }
      if (target.type === 'weekday') {
        labels.set(`weekday:${target.id}`, WEEKDAY_LABELS[target.id.toUpperCase()] ?? target.id);
      }
      if (target.type === 'tag') labels.set(`tag:${target.id}`, target.id);
    }
    return labels;
  }

  private withLabels(
    targets: readonly NotificationTemplateScopeTarget[],
    labels: Map<string, string>,
  ): NotificationTemplateScopeTarget[] {
    return targets.map((target) => {
      const label = labels.get(`${target.type}:${target.id}`);
      return label
        ? { type: target.type, id: target.id, label }
        : { type: target.type, id: target.id };
    });
  }

  /** The landing read: one row per template, newest revision as its head. */
  async list(query: NotificationTemplateListQuery): Promise<NotificationTemplateList> {
    const rows = await this.db.query<ListRow>(
      `select t.id, t.name, t.description, t.archived_at, t.archived_by,
              t.created_by, t.created_at, t.updated_by, t.updated_at,
              hr.revision as head_revision, hr.state as head_state, hr.scope, hr.content,
              (select count(*)::int from events e where ${scopePredicate('hr.scope')})
                as matching_event_count,
              (select count(*)::int
                 from notification_plan_revisions r
                where r.status = 'in_force' and r.template_id = t.id) as in_force_count,
              (select count(*)::int
                 from notification_plan_revisions r
                where r.status = 'in_force' and r.template_id = t.id
                  and r.template_revision <
                      (select max(rr.revision) from notification_template_revisions rr
                        where rr.template_id = t.id and rr.state = 'ready'))
                as in_force_older_count
         from notification_templates t
         join lateral (
           select revision, state, scope, content
             from notification_template_revisions
            where template_id = t.id
            order by revision desc
            limit 1
         ) hr on true
        where ($1 = 'all'
            or ($1 = 'archived' and t.archived_at is not null)
            or ($1 = 'draft' and t.archived_at is null and hr.state = 'draft')
            or ($1 = 'ready' and t.archived_at is null and hr.state = 'ready'))
          and ($2::text is null
            or t.name ilike '%' || $2 || '%'
            or t.description ilike '%' || $2 || '%')
        order by t.name, t.id`,
      [query.state, query.q ?? null],
    );

    const scopes = rows.map((row) =>
      notificationTemplateScopeSchema.parse(row.scope ?? emptyScope()),
    );
    const allTargets = scopes.flatMap((scope) => [...scope.include, ...scope.exclude]);
    const labels = await this.labelsFor(allTargets);
    const items = await Promise.all(
      rows.map(async (row, index) => {
        const content = notificationTemplateContentSchema.parse(row.content ?? { kinds: {} });
        const scope = scopes[index]!;
        return {
          id: row.id,
          name: row.name,
          description: row.description,
          state:
            row.archived_at !== null
              ? ('archived' as const)
              : row.head_state === 'draft'
                ? ('draft' as const)
                : ('ready' as const),
          headRevision: Number(row.head_revision),
          kinds: contentKinds(content),
          channels: contentChannels(
            content,
          ) as NotificationTemplateList['items'][number]['channels'],
          scope: {
            include: this.withLabels(scope.include, labels),
            exclude: this.withLabels(scope.exclude, labels),
          },
          matchingEventCount: Number(row.matching_event_count),
          inForceCount: Number(row.in_force_count),
          inForceOlderRevisionCount: Number(row.in_force_older_count),
          lastEditedAt: isoTimestamp(row.updated_at)!,
          archivedAt: isoTimestamp(row.archived_at),
        };
      }),
    );
    return { items, total: items.length };
  }

  /** The record, its head, its newest ready revision and every revision newest first. */
  async read(id: string): Promise<NotificationTemplateDetail> {
    return this.detailWith(this.db, id);
  }

  /** The `If-Match` token the detail read advertises for the head revision. */
  etag(detail: NotificationTemplateDetail): string {
    return canonicalTemplateRevisionEtag(detail.headRevision);
  }

  private assertSaveScope(scope: NotificationTemplateScope): void {
    for (const target of [...scope.include, ...scope.exclude]) {
      if (target.type === 'tag') {
        throw new ValidationError(
          `unknown_target: the tag target (${target.id}) does not exist yet`,
          'unknown_target',
        );
      }
    }
  }

  private assertDraft(
    schedule: NotificationTemplateScheduleSlot[],
    content: NotificationTemplateContent,
  ): void {
    const issue: NotificationTemplateSaveIssue | undefined = checkNotificationTemplateDraft({
      schedule,
      content,
    })[0];
    if (!issue) return;
    const where = issue.slotId ? ` (slot ${issue.slotId})` : '';
    if (issue.code === 'slot_override_invalid') {
      throw new ValidationError(`slot_override_invalid${where}`, 'slot_override_invalid');
    }
    throw new ValidationError(`inbox_without_sms${where}`, 'inbox_without_sms');
  }

  private assertPayloadVariables(
    payload: NotificationTemplateContent['kinds'][NotificationSlotKind],
  ): void {
    if (!payload) return;
    if (payload.email) {
      const document = validateEmailDocument(payload.email.body);
      assertKnownVariables(payload.email.subject);
      for (const text of emailTexts(document)) assertKnownVariables(text);
      if (payload.email.bodyText !== undefined) {
        assertKnownVariables(payload.email.bodyText, EMAIL_TEXT_VARIABLES);
      }
    }
    if (payload.whatsapp) {
      for (const name of Object.keys(payload.whatsapp.parameterMap)) {
        if (!(NOTIFICATION_BODY_VARIABLES as readonly string[]).includes(name)) {
          throw new ValidationError(`unknown_variable: {{${name}}}`, 'unknown_variable');
        }
      }
    }
    if (payload.sms) assertKnownVariables(payload.sms.bodyText);
    if (payload.ussd) assertKnownVariables(payload.ussd.bodyText);
  }

  private assertContentVariables(content: NotificationTemplateContent): void {
    for (const payload of Object.values(content.kinds)) this.assertPayloadVariables(payload);
    for (const payload of Object.values(content.slotOverrides ?? {})) {
      this.assertPayloadVariables(payload);
    }
  }

  private assertPublishable(revision: NotificationTemplateRevision): void {
    if (revision.schedule.length === 0) {
      throw new ValidationError('template_schedule_empty', 'template_schedule_empty');
    }
    const scheduledKinds = new Set(revision.schedule.map((slot) => slot.kind));
    for (const kind of scheduledKinds) {
      const payload = revision.content.kinds[kind];
      if (!payload || kindChannels(payload).length === 0) {
        throw new ValidationError(`no_content: the ${kind} kind carries no body`, 'no_content');
      }
    }
    this.assertNonEmptyContent(revision.content, revision.schedule);
  }

  private assertNonEmptyBodies(
    payload: NotificationTemplateContent['kinds'][NotificationSlotKind],
    where?: string,
  ): void {
    if (!payload) return;
    const at = where ? ` (${where})` : '';
    if (payload.email && (!payload.email.subject.trim() || !payload.email.bodyText?.trim())) {
      throw new ValidationError(
        `template_empty: the email subject or body is empty${at}`,
        'template_empty',
      );
    }
    if (payload.whatsapp && !payload.whatsapp.templateName.trim()) {
      throw new ValidationError(
        `template_empty: the whatsapp template name is empty${at}`,
        'template_empty',
      );
    }
    if (payload.sms && !payload.sms.bodyText.trim()) {
      throw new ValidationError(`template_empty: the sms body is empty${at}`, 'template_empty');
    }
    if (payload.ussd && !payload.ussd.bodyText.trim()) {
      throw new ValidationError(
        `template_empty: the ussd (inbox) body is empty${at}`,
        'template_empty',
      );
    }
  }

  /**
   * Save refuses an empty body the officer touched, naming its slot and channel
   * (FR-88, EC-40); publish runs the same rule across the whole revision. A
   * kind's body lives on the first slot of that kind, while an override is
   * keyed by its own `slotId`.
   */
  private assertNonEmptyContent(
    content: NotificationTemplateContent,
    schedule: readonly NotificationTemplateScheduleSlot[],
  ): void {
    const firstSlotOfKind = new Map<NotificationSlotKind, string>();
    for (const slot of schedule) {
      if (!firstSlotOfKind.has(slot.kind)) firstSlotOfKind.set(slot.kind, slot.slotId);
    }
    for (const [kind, payload] of Object.entries(content.kinds)) {
      const slotId = firstSlotOfKind.get(kind as NotificationSlotKind);
      this.assertNonEmptyBodies(payload, slotId ? `slot ${slotId}` : `kind ${kind}`);
    }
    for (const [slotId, payload] of Object.entries(content.slotOverrides ?? {})) {
      this.assertNonEmptyBodies(payload, `slot ${slotId}`);
    }
  }

  private async assertTargetsExist(
    client: DbClient,
    scope: NotificationTemplateScope,
  ): Promise<void> {
    for (const target of [...scope.include, ...scope.exclude]) {
      const missing = async (): Promise<never> => {
        throw new ValidationError(
          `unknown_target: ${target.type} ${target.id} does not exist`,
          'unknown_target',
        );
      };
      switch (target.type) {
        case 'event': {
          if (!isUuid(target.id)) return missing();
          const [row] = await client.query('select 1 from events where id = $1', [target.id]);
          if (!row) return missing();
          break;
        }
        case 'period': {
          const [row] = await client.query('select 1 from events where period_id = $1 limit 1', [
            target.id,
          ]);
          if (!row) return missing();
          break;
        }
        case 'audience': {
          if (!isUuid(target.id)) return missing();
          const [row] = await client.query('select 1 from audiences where id = $1', [target.id]);
          if (!row) return missing();
          break;
        }
        case 'venueType':
          if (!['auditorium', 'virtual', 'hybrid'].includes(target.id)) return missing();
          break;
        case 'weekday':
          if (!(target.id.toUpperCase() in WEEKDAY_LABELS)) return missing();
          break;
        case 'tag':
          return missing();
      }
    }
  }

  /** Create the record and revision 1 as a draft, carrying the whole write. */
  async create(
    input: NotificationTemplateCreate,
    actor: string,
  ): Promise<NotificationTemplateDetail> {
    const scope = input.scope ?? emptyScope();
    const schedule = withSlotIds(input.schedule ?? []);
    // The one boundary a request's content is stored from: an echoed
    // `bodyTextGenerated` is dropped here and never persists, and a missing
    // plain-text alternative is generated after the strip so the server's own
    // `true` survives it (FR-61, AC-72).
    const content = withGeneratedEmailText(storedContent(input.content ?? { kinds: {} }));
    this.assertSaveScope(scope);
    this.assertDraft(schedule, content);
    this.assertContentVariables(content);
    try {
      return await this.db.transaction(async (tx) => {
        const [record] = await tx.query<{ id: string }>(
          `insert into notification_templates (name, description, created_by, updated_by)
           values ($1, $2, $3, $3)
           returning id`,
          [input.name, input.description, actor],
        );
        await tx.query(
          `insert into notification_template_revisions
             (template_id, revision, state, scope, schedule, content, created_by, updated_by)
           values ($1, 1, 'draft', $2::jsonb, $3::jsonb, $4::jsonb, $5, $5)`,
          [
            record!.id,
            JSON.stringify(scope),
            JSON.stringify(schedule),
            JSON.stringify(content),
            actor,
          ],
        );
        return this.detailWith(tx, record!.id);
      });
    } catch (error) {
      throw mapTemplateError(error);
    }
  }

  /**
   * The whole draft revision. A save carries the head revision's `If-Match`;
   * an absent token is refused rather than treated as `*` (FR-87). A head draft
   * is overwritten in place; a ready head is kept and `revision + 1` is written
   * beside it, carrying the head's flier as a new token with a copied object
   * (FR-61, N-9).
   */
  async save(
    id: string,
    input: NotificationTemplateUpdate,
    actor: string,
    ifMatch?: string,
  ): Promise<NotificationTemplateDetail> {
    await this.requireRecord(this.db, id);
    const revisions = (await this.revisionRows(this.db, id)).map(toRevision);
    if (revisions.length === 0) throw new ConflictError('The template has no revision');
    const head = revisions[0]!;

    const token = stripEtag(ifMatch);
    if (!token) {
      throw new ValidationError('If-Match is required to save a revision', 'if_match_required');
    }
    const expected = canonicalTemplateRevisionEtag(head);
    if (token !== expected) {
      throw new ConflictError(
        'The draft moved past the token in If-Match; read it again before saving',
        'template_revision_stale',
      );
    }

    const schedule = withSlotIds(input.schedule);
    const scope = input.scope;
    // The same boundary create uses: a client's echoed flag is accepted by the
    // write schema and dropped before the revision is stored, then a missing
    // plain-text alternative is generated before the non-empty check runs
    // (FR-61, AC-72).
    const content = withGeneratedEmailText(storedContent(input.content));
    this.assertSaveScope(scope);
    this.assertDraft(schedule, content);
    this.assertContentVariables(content);
    this.assertNonEmptyContent(content, schedule);

    const writesNewRevision = head.state !== 'draft';
    const target = writesNewRevision ? head.revision + 1 : head.revision;
    // Read the flier to copy before the transaction opens (N-9, FR-61).
    const carry = writesNewRevision ? await this.flierToCarry(id, head.revision, target) : null;
    try {
      return await this.db.transaction(async (tx) => {
        await this.requireRecord(tx, id);
        await tx.query(
          `update notification_templates
              set name = coalesce($2, name),
                  description = coalesce($3, description),
                  updated_by = $4, updated_at = now()
            where id = $1`,
          [id, input.name ?? null, input.description ?? null, actor],
        );
        if (head.state === 'draft') {
          await tx.query(
            `update notification_template_revisions
                set scope = $3::jsonb, schedule = $4::jsonb, content = $5::jsonb,
                    updated_by = $6, updated_at = now()
              where template_id = $1 and revision = $2`,
            [
              id,
              target,
              JSON.stringify(scope),
              JSON.stringify(schedule),
              JSON.stringify(content),
              actor,
            ],
          );
        } else {
          await tx.query(
            `insert into notification_template_revisions
               (template_id, revision, state, scope, schedule, content, created_by, updated_by)
             values ($1, $2, 'draft', $3::jsonb, $4::jsonb, $5::jsonb, $6, $6)`,
            [
              id,
              target,
              JSON.stringify(scope),
              JSON.stringify(schedule),
              JSON.stringify(content),
              actor,
            ],
          );
          // A save that writes a new revision carries the head's flier forward
          // as a new token with copied bytes, so the draft displays the poster
          // while the URL a sent message carries keeps resolving (N-9, FR-61).
          await this.insertCarriedFlier(tx, id, target, carry, actor);
        }
        return this.detailWith(tx, id);
      });
    } catch (error) {
      throw mapTemplateError(error);
    }
  }

  /**
   * Flip the head draft to ready and supersede the ready revision it replaces.
   * A head already ready is idempotent and returns untouched (FR-87).
   */
  async publish(id: string, actor: string): Promise<NotificationTemplateDetail> {
    return this.db.transaction(async (tx) => {
      await this.requireRecord(tx, id);
      const revisions = (await this.revisionRows(tx, id)).map(toRevision);
      if (revisions.length === 0) throw new ConflictError('The template has no revision');
      const head = revisions[0]!;
      if (head.state === 'ready') return this.detailWith(tx, id);
      if (head.state !== 'draft') {
        throw new ValidationError('Only a draft revision can be published', 'template_not_ready');
      }
      this.assertPublishable(head);
      await this.assertTargetsExist(tx, head.scope);
      await tx.query(
        `update notification_template_revisions
            set state = 'superseded', updated_by = $2, updated_at = now()
          where template_id = $1 and state = 'ready'`,
        [id, actor],
      );
      await tx.query(
        `update notification_template_revisions
            set state = 'ready', published_by = $3, published_at = now(),
                updated_by = $3, updated_at = now()
          where template_id = $1 and revision = $2`,
        [id, head.revision, actor],
      );
      return this.detailWith(tx, id);
    });
  }

  /** Retire the template; idempotent, and there is no un-archive (FR-75). */
  async archive(id: string, actor: string): Promise<NotificationTemplateDetail> {
    return this.db.transaction(async (tx) => {
      const record = await this.requireRecord(tx, id);
      if (record.archived_at === null) {
        await tx.query(
          `update notification_templates
              set archived_at = now(), archived_by = $2,
                  updated_by = $2, updated_at = now()
            where id = $1`,
          [id, actor],
        );
      }
      return this.detailWith(tx, id);
    });
  }

  private async scopeOf(client: DbClient, id: string): Promise<NotificationTemplateScope> {
    await this.requireRecord(client, id);
    const [row] = await client.query<{ scope: unknown }>(
      `select scope from notification_template_revisions
        where template_id = $1 order by revision desc limit 1`,
      [id],
    );
    if (!row) throw new ConflictError('The template has no revision');
    return notificationTemplateScopeSchema.parse(row.scope ?? emptyScope());
  }

  /** The events the head revision's scope selects, derived at read time (FR-66). */
  async events(id: string): Promise<NotificationTemplateEventList> {
    const scope = await this.scopeOf(this.db, id);
    const rows = await this.db.query<{
      id: string;
      event_no: string;
      name: string;
      status: 'draft' | 'active' | 'archived';
      next_occurrence: string | null;
    }>(
      `select e.id::text as id, e.event_no, e.name, e.status,
              (select min(o.date)::text from event_occurrences o
                where o.event_id = e.id
                  and o.status <> 'cancelled'
                  and o.date >= (now() at time zone 'UTC')::date) as next_occurrence
         from events e
        where ${scopePredicate('$1::jsonb')}
        order by e.event_no, e.id`,
      [JSON.stringify(scope)],
    );
    return {
      items: rows.map((row) => ({
        id: row.id,
        eventNo: row.event_no,
        name: row.name,
        status: row.status,
        nextOccurrence: row.next_occurrence,
      })),
      total: rows.length,
    };
  }

  /**
   * The events whose plan revision is in force from this template (FR-82). The
   * frozen revision is the plan revision's own pointer; the template record's
   * name is live. `olderRevisionCount` counts plans still frozen on a revision
   * older than the newest ready one.
   */
  async inForce(id: string, cursor?: string): Promise<NotificationTemplateInForceList> {
    await this.requireRecord(this.db, id);
    const keyset = decodeCursor(cursor, {
      at: cursorTimestampSchema,
      id: z.string().uuid(),
    });
    const rows = await this.db.query<{
      plan_id: string;
      event_id: string;
      event_name: string;
      event_status: 'draft' | 'active' | 'archived';
      revision: number;
      made_in_force_at: Date | string;
    }>(
      `select p.id as plan_id, e.id::text as event_id, e.name as event_name, e.status as event_status,
              r.template_revision as revision, r.made_in_force_at
         from notification_plan_revisions r
         join notification_plans p on p.id = r.plan_id
         join events e on e.id = p.event_id
        where r.template_id = $1 and r.status = 'in_force'
          and ($2::timestamptz is null
            or (r.made_in_force_at, p.id) < ($2::timestamptz, $3::uuid))
        order by r.made_in_force_at desc, p.id desc
        limit 101`,
      [id, keyset?.at ?? null, keyset?.id ?? null],
    );
    const page = rows.slice(0, 100);
    const [older] = await this.db.query<{ count: number }>(
      `select count(*)::int as count
         from notification_plan_revisions r
        where r.template_id = $1 and r.status = 'in_force'
          and r.template_revision <
              (select max(rr.revision) from notification_template_revisions rr
                where rr.template_id = $1 and rr.state = 'ready')`,
      [id],
    );
    return {
      items: page.map((row) => ({
        eventId: row.event_id,
        eventName: row.event_name,
        eventStatus: row.event_status,
        revision: Number(row.revision),
        inForceSince: isoTimestamp(row.made_in_force_at)!,
      })),
      total: page.length,
      olderRevisionCount: Number(older?.count ?? 0),
      ...(rows.length > 100 && page.length > 0
        ? {
            nextCursor: encodeCursor({
              at: isoTimestamp(page[page.length - 1]!.made_in_force_at),
              id: page[page.length - 1]!.plan_id,
            }),
          }
        : {}),
    };
  }

  private async previewValues(
    client: DbClient,
    event: SampleEventRow,
    at: string,
    flier: FlierReference | null,
    firstName: string,
    fullName: string,
  ): Promise<NotificationValues> {
    const [occurrence] = await client.query<{ start_time: string | null; end_time: string | null }>(
      `select start_time, end_time from event_occurrences
        where event_id = $1 and date = $2`,
      [event.id, at],
    );
    const [defaults] = await client.query<{ church_name: string }>(
      "select church_name from notification_defaults where id = 'church'",
    );
    return resolvedValues({
      firstName,
      fullName,
      eventName: event.name,
      eventDate: at,
      startTime: occurrence?.start_time ?? event.start_time,
      endTime: occurrence?.end_time ?? event.end_time,
      venue: event.venue_name,
      periodName: event.period_name,
      memberNo: null,
      churchName: defaults?.church_name ?? 'The Church',
      flierUrl: flier ? flierUrl(flier.token) : null,
      occurrenceDate: at,
      eventEndDate: event.end_date,
      weekday: weekdayName(at),
      daysToGo: wholeDaysBetween(at, at),
    });
  }

  /**
   * The sample event's facts in the shape the plan resolver takes, so the
   * preview resolves a slot's instant exactly as materialisation does.
   */
  private async sampleFacts(client: DbClient, sample: SampleEventRow): Promise<PlanEventFacts> {
    const occurrences = await client.query<{
      date: string;
      start_time: string | null;
      end_time: string | null;
      status: string;
    }>(
      `select date::text as date, start_time, end_time, status
         from event_occurrences
        where event_id = $1
        order by date`,
      [sample.id],
    );
    return {
      startDate: sample.start_date,
      endDate: sample.end_date,
      startTime: sample.start_time,
      endTime: sample.end_time,
      timezone: sample.timezone,
      occurrences: occurrences.map((occurrence) => ({
        date: occurrence.date,
        startTime: occurrence.start_time,
        endTime: occurrence.end_time,
        status: occurrence.status,
      })),
    };
  }

  /**
   * One block per slot per content channel, with the sample event's real values
   * and a fixed placeholder name; it writes nothing and calls no provider
   * (FR-78). The sample defaults to the first matching event, and the revision
   * previewed defaults to the head one.
   */
  async preview(
    id: string,
    sampleEventId?: string,
    revisionNumber?: number,
  ): Promise<NotificationTemplatePreview> {
    const detail = await this.read(id);
    const revision =
      revisionNumber === undefined
        ? detail.headRevision
        : detail.revisions.find((row) => row.revision === revisionNumber);
    if (!revision) {
      throw new ValidationError(
        `Template ${id} has no revision ${revisionNumber}`,
        'template_revision_not_found',
      );
    }
    const scope = revision.scope;

    const sample = sampleEventId
      ? await this.sampleEvent(this.db, id, scope, sampleEventId)
      : await this.firstMatchingEvent(this.db, scope);
    if (!sample) {
      // Branch (i) of FR-78: the request names no sample and the scope selects
      // no event, which is a valid read with nothing to show - not an error.
      return {
        revision: revision.revision,
        sampleEventId: null,
        sampleEventTimezone: null,
        slots: [],
        blocks: [],
        counts: { audience: 0, email: 0, whatsapp: 0, sms: 0, ussd: 0 },
        smsSegmentRange: { min: 0, max: 0 },
      };
    }

    const at = sample.start_date;
    const flier = this.toFlierMeta(await this.flierRow(this.db, id, revision.revision));
    const flierRef: FlierReference | null = flier
      ? { url: flier.url, contentType: flier.contentType, token: flier.token }
      : null;

    const values = await this.previewValues(
      this.db,
      sample,
      at,
      flierRef,
      'Sample recipient',
      'Sample recipient',
    );

    // The preview numbers a reminder by its resolved instant, exactly as the
    // materialised instance ranks it (FR-14, FR-16, FR-78). One representative
    // instant per slot is enough: an offset-stable slot holds the same position
    // in every occurrence. The same resolution answers `slots[]`, so the read
    // never runs a second path (FR-78).
    const now = new Date();
    const facts = await this.sampleFacts(this.db, sample);
    const resolvedSlots = revision.schedule.map((slot, sortOrder) => ({
      slot,
      sortOrder,
      instants: resolveSlot(
        { kind: slot.kind, anchor: slot.anchor, offsetMinutes: slot.offsetMinutes, sortOrder },
        facts,
        now,
      ),
    }));
    const positions = reminderPositions(
      resolvedSlots.flatMap(({ slot, sortOrder, instants }) => {
        const [instant] = instants;
        return instant
          ? [
              {
                key: slot.slotId,
                kind: slot.kind,
                anchor: slot.anchor,
                sortOrder,
                sendAt: instant.instant,
                occurrenceDate: instant.occurrenceDate,
              },
            ]
          : [];
      }),
    );
    const slots: NotificationTemplatePreviewSlot[] = resolvedSlots.map(({ slot, instants }) => ({
      slotId: slot.slotId,
      // A `revision` slot resolves at the act of revising, so it has no instant
      // against the sample event and nothing to count (FR-78).
      resolvedAt:
        slot.anchor === 'revision' || !instants[0] ? null : instants[0].instant.toISOString(),
      occurrenceCount: slot.anchor === 'revision' ? null : instants.length,
    }));

    const blocks: NotificationTemplatePreviewBlock[] = [];
    const smsBodies: string[] = [];
    for (const slot of revision.schedule) {
      const payload =
        revision.content.slotOverrides?.[slot.slotId] ?? revision.content.kinds[slot.kind];
      if (!payload) continue;
      const position = positions.get(slot.slotId);
      const slotValues = position
        ? {
            ...values,
            reminderNumber: String(position.reminderNumber),
            reminderCount: String(position.reminderCount),
          }
        : values;
      if (payload.email) {
        const rendered = renderEmail(
          {
            subject: payload.email.subject,
            body: payload.email.body as unknown as EmailNode,
            bodyText: payload.email.bodyText,
          },
          slotValues,
          flierRef,
          null,
        );
        blocks.push({
          slotId: slot.slotId,
          kind: slot.kind,
          anchor: slot.anchor,
          offsetMinutes: slot.offsetMinutes,
          channel: 'email',
          subject: rendered.subject,
          body: rendered.text,
          screens: [],
          headerMediaUrl: null,
        });
      }
      if (payload.sms) {
        const rendered = renderSms(payload.sms.bodyText, slotValues);
        smsBodies.push(payload.sms.bodyText);
        blocks.push({
          slotId: slot.slotId,
          kind: slot.kind,
          anchor: slot.anchor,
          offsetMinutes: slot.offsetMinutes,
          channel: 'sms',
          subject: null,
          body: rendered.body,
          screens: [],
          headerMediaUrl: null,
        });
      }
      // The inbox body is the stored `ussd` payload, or the SMS body when the slot
      // carries no stored `ussd` - the one helper the fan-out also calls, so the
      // block previewed here is the body a member receives (FR-70, FR-78, AC-85,
      // AC-90). A slot therefore previews one block per content channel, never two
      // on `ussd`.
      const inboxText = inboxBody(payload);
      if (inboxText) {
        const rendered = renderUssd(inboxText, slotValues, DEFAULT_USSD_BUDGET);
        blocks.push({
          slotId: slot.slotId,
          kind: slot.kind,
          anchor: slot.anchor,
          offsetMinutes: slot.offsetMinutes,
          channel: 'ussd',
          subject: null,
          body: rendered.body,
          screens: rendered.screens,
          headerMediaUrl: null,
        });
      }
      if (payload.whatsapp) {
        const rendered = renderWhatsApp(
          {
            templateName: payload.whatsapp.templateName,
            parameterMap: payload.whatsapp.parameterMap,
          },
          slotValues,
          flierRef,
        );
        blocks.push({
          slotId: slot.slotId,
          kind: slot.kind,
          anchor: slot.anchor,
          offsetMinutes: slot.offsetMinutes,
          channel: 'whatsapp',
          subject: null,
          body: rendered.body,
          screens: [],
          headerMediaUrl: rendered.headerMediaUrl,
        });
      }
    }

    const rules = audienceRules(await eventAudiences(this.db, sample.id));
    const register = await audienceRegister(this.db, at);
    const matched = register.filter((member) => memberMatchesEventAudiences(rules, member, at));
    const resolved = await resolveRecipients(
      this.db,
      matched.map((member) => member.id),
      new Date(),
    );
    const counts = {
      audience: matched.length,
      email: matched.filter((member) => resolved.destinations.get(member.id)?.has('email')).length,
      whatsapp: matched.filter((member) => resolved.destinations.get(member.id)?.has('whatsapp'))
        .length,
      sms: matched.filter((member) => resolved.destinations.get(member.id)?.has('sms')).length,
      ussd: matched.filter((member) => resolved.inboxEligible.has(member.id)).length,
    };

    return {
      revision: revision.revision,
      sampleEventId: sample.id,
      sampleEventTimezone: sample.timezone,
      slots,
      blocks,
      counts,
      smsSegmentRange: this.smsSegmentRange(smsBodies, matched, values),
    };
  }

  private smsSegmentRange(
    bodies: readonly string[],
    members: readonly RegisterMember[],
    base: NotificationValues,
  ): { min: number; max: number } {
    if (bodies.length === 0 || members.length === 0) return { min: 0, max: 0 };
    const named = members
      .map((member) => ({
        firstName: member.firstName,
        fullName: displayName(member.firstName, member.lastName, member.otherNames),
      }))
      .sort((left, right) => left.fullName.length - right.fullName.length);
    const shortest = named[0]!;
    const longest = named[named.length - 1]!;
    let min = Number.POSITIVE_INFINITY;
    let max = 0;
    for (const body of bodies) {
      for (const name of [shortest, longest]) {
        const value = resolvedValues({
          ...base,
          firstName: name.firstName,
          fullName: name.fullName,
        });
        const segments = smsSegments(substitutePlain(body, value)).segments;
        min = Math.min(min, segments);
        max = Math.max(max, segments);
      }
    }
    return { min: Number.isFinite(min) ? min : 0, max };
  }

  private async sampleEvent(
    client: DbClient,
    templateId: string,
    scope: NotificationTemplateScope,
    eventId: string,
  ): Promise<SampleEventRow | null> {
    if (!isUuid(eventId)) {
      throw new ValidationError('sampleEventId is not an event id', 'validation_error');
    }
    const [row] = await client.query<SampleEventRow>(
      `select e.id::text as id, e.event_no, e.name, e.status, e.start_time, e.end_time,
              e.timezone, e.venue_name, e.period_name,
              coalesce(
                (select min(o.date) from event_occurrences o
                  where o.event_id = e.id and o.status <> 'cancelled'),
                (e.created_at at time zone e.timezone)::date
              )::text as start_date,
              coalesce(
                (select max(o.date) from event_occurrences o
                  where o.event_id = e.id and o.status <> 'cancelled'),
                (e.created_at at time zone e.timezone)::date
              )::text as end_date
         from events e
        where e.id = $1 and ${scopePredicate('$2::jsonb')}`,
      [eventId, JSON.stringify(scope)],
    );
    if (!row) {
      throw new ValidationError(
        `sampleEventId ${eventId} is not selected by template ${templateId}`,
        'validation_error',
      );
    }
    return row;
  }

  private async firstMatchingEvent(
    client: DbClient,
    scope: NotificationTemplateScope,
  ): Promise<SampleEventRow | null> {
    const [row] = await client.query<SampleEventRow>(
      `select e.id::text as id, e.event_no, e.name, e.status, e.start_time, e.end_time,
              e.timezone, e.venue_name, e.period_name,
              coalesce(
                (select min(o.date) from event_occurrences o
                  where o.event_id = e.id and o.status <> 'cancelled'),
                (e.created_at at time zone e.timezone)::date
              )::text as start_date,
              coalesce(
                (select max(o.date) from event_occurrences o
                  where o.event_id = e.id and o.status <> 'cancelled'),
                (e.created_at at time zone e.timezone)::date
              )::text as end_date
         from events e
        where ${scopePredicate('$1::jsonb')}
        order by e.event_no, e.id
        limit 1`,
      [JSON.stringify(scope)],
    );
    return row ?? null;
  }

  // -- flier (N-9) -----------------------------------------------------------

  /** The newest revision, which a save or a flier write treats as the head. */
  private async headRevisionRow(client: DbClient, id: string): Promise<RevisionRow | null> {
    const [head] = await client.query<RevisionRow>(
      `select template_id, revision, state, scope, schedule, content,
              created_by, created_at, updated_by, updated_at,
              published_by, published_at, frozen_at
         from notification_template_revisions
        where template_id = $1 order by revision desc limit 1`,
      [id],
    );
    return head ?? null;
  }

  /**
   * Write the next draft beside a ready head, carrying its scope, schedule and content.
   * It deliberately carries **no flier**: its two callers are the flier write
   * (which writes the draft's own object) and the flier delete (which must drop
   * it), while the save's copy-forward is `flierToCarry` (N-9, FR-61).
   */
  private async cloneDraft(
    client: DbClient,
    id: string,
    head: RevisionRow,
    actor: string,
  ): Promise<RevisionRow> {
    const [created] = await client.query<RevisionRow>(
      `insert into notification_template_revisions
         (template_id, revision, state, scope, schedule, content, created_by, updated_by)
       values ($1, $2, 'draft', $3::jsonb, $4::jsonb, $5::jsonb, $6, $6)
       returning template_id, revision, state, scope, schedule, content,
                 created_by, created_at, updated_by, updated_at,
                 published_by, published_at, frozen_at`,
      [
        id,
        head.revision + 1,
        JSON.stringify(head.scope),
        JSON.stringify(head.schedule),
        JSON.stringify(head.content),
        actor,
      ],
    );
    return created!;
  }

  /**
   * FR-61 and N-9: a save that writes a new revision carries the head's flier
   * across as a **new token with a copied object**. A row/pointer copy would
   * leave both revisions naming one object, so a delete on the new draft would
   * remove the image a sent message still points at; the copy goes through
   * `FlierStore`, and the old token keeps resolving to its own bytes. A store
   * that no longer holds the object fails the save (503 `delivery_unavailable`)
   * rather than write a revision whose flier row names nothing.
   *
   * The bytes are read **before** the save opens its transaction: the register
   * adapter loads through the same connection the transaction holds, so a load
   * inside it would wait on itself.
   */
  private async flierToCarry(
    id: string,
    fromRevision: number,
    toRevision: number,
  ): Promise<{ contentType: FlierRow['content_type']; bytes: Uint8Array } | null> {
    const source = await this.flierRow(this.db, id, fromRevision);
    if (!source) return null;
    const bytes = await this.flierStore.load(locatorOf(source));
    if (!bytes) {
      throw new DeliveryUnavailableError(
        `The flier on revision ${fromRevision} is no longer in the store, so it cannot be carried to revision ${toRevision}`,
      );
    }
    return { contentType: source.content_type, bytes };
  }

  /** Write the carried copy's new row, minting the token that names its object. */
  private async insertCarriedFlier(
    client: DbClient,
    id: string,
    revision: number,
    carry: { contentType: FlierRow['content_type']; bytes: Uint8Array } | null,
    actor: string,
  ): Promise<void> {
    if (!carry) return;
    const token = randomBytes(32).toString('hex');
    const write = await this.flierStore.save(token, carry.bytes);
    await client.query(
      `insert into event_fliers
         (template_id, template_revision, token, storage, storage_key, bytes,
          content_type, byte_size, sha256, uploaded_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        id,
        revision,
        token,
        this.flierStore.storage,
        write.storageKey,
        write.inlineBytes,
        carry.contentType,
        carry.bytes.length,
        createHash('sha256').update(carry.bytes).digest('hex'),
        actor,
      ],
    );
  }

  /**
   * The revision a flier write lands on: the head draft, or the next draft
   * cloned from a ready head, so a sent URL keeps resolving to its image.
   */
  private async writableRevision(
    client: DbClient,
    id: string,
    actor: string,
  ): Promise<RevisionRow> {
    await this.requireRecord(client, id);
    const head = await this.headRevisionRow(client, id);
    if (!head) throw new ConflictError('The template has no revision');
    if (head.state === 'draft') return head;
    return this.cloneDraft(client, id, head, actor);
  }

  async readFlier(id: string): Promise<TemplateFlierMeta | null> {
    await this.requireRecord(this.db, id);
    const head = await this.headRevisionRow(this.db, id);
    if (!head) return null;
    return this.toFlierMeta(await this.flierRow(this.db, id, head.revision));
  }

  async writeFlier(
    id: string,
    bytes: Uint8Array,
    contentType: string,
    actor: string,
  ): Promise<TemplateFlierMeta> {
    if (bytes.length === 0) throw new UnsupportedFlierError('The flier body is empty');
    if (bytes.length > PHOTO_MAX_BYTES) throw new FlierTooLargeError();
    const sniffed = sniffPhotoType(bytes);
    if (!sniffed || sniffed !== mediaTypeOf(contentType)) throw new UnsupportedFlierError();
    const token = randomBytes(32).toString('hex');
    const sha256 = createHash('sha256').update(bytes).digest('hex');

    return this.db.transaction(async (tx) => {
      const revision = await this.writableRevision(tx, id, actor);
      const write = await this.flierStore.save(token, bytes);
      const previous = await this.flierRow(tx, id, revision.revision);
      if (previous) await this.flierStore.discard(locatorOf(previous));
      await tx.query('delete from event_fliers where template_id = $1 and template_revision = $2', [
        id,
        revision.revision,
      ]);
      await tx.query(
        `insert into event_fliers
           (template_id, template_revision, token, storage, storage_key, bytes,
            content_type, byte_size, sha256, uploaded_by)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          id,
          revision.revision,
          token,
          this.flierStore.storage,
          write.storageKey,
          write.inlineBytes,
          sniffed,
          bytes.length,
          sha256,
          actor,
        ],
      );
      return this.toFlierMeta(await this.flierRow(tx, id, revision.revision))!;
    });
  }

  /**
   * Whether another row still names the stored object (N-9, FR-61). A carried
   * flier has its own token and key, so this is false in practice; the check
   * keeps the delete honest if two rows ever name one object.
   */
  private async objectIsShared(client: DbClient, row: FlierRow): Promise<boolean> {
    const { storageKey } = locatorOf(row);
    if (!storageKey) return false;
    const [shared] = await client.query(
      'select 1 from event_fliers where storage_key = $1 and token <> $2 limit 1',
      [storageKey, row.token],
    );
    return Boolean(shared);
  }

  async deleteFlier(id: string, actor: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      await this.requireRecord(tx, id);
      const head = await this.headRevisionRow(tx, id);
      if (!head) throw new ConflictError('The template has no revision');
      const row = await this.flierRow(tx, id, head.revision);
      // A missing flier on the head is a no-op, never a reason to clone a ready
      // head and bump the revision.
      if (!row) return;
      if (head.state === 'draft') {
        // The draft's own object, and only when nothing else names it: a flier
        // carried by the save has its own token, so the object the ready
        // revision sent stays put (N-9, FR-61). Delete never carries.
        if (!(await this.objectIsShared(tx, row))) {
          await this.flierStore.discard(locatorOf(row));
        }
        await tx.query(
          'delete from event_fliers where template_id = $1 and template_revision = $2',
          [id, head.revision],
        );
        return;
      }
      // A ready head keeps its image for the URLs already sent; the draft beside
      // it is the working copy that starts with no flier - never a carried one.
      await this.cloneDraft(tx, id, head, actor);
    });
  }
}

function locatorOf(row: FlierRow): FlierLocator {
  return {
    token: row.token,
    storageKey: row.storage_key ?? (row.storage === 's3' ? flierStorageKey(row.token) : null),
    inlineBytes: row.bytes ?? null,
  };
}

function stripEtag(header: string | undefined): string | null {
  if (!header) return null;
  const trimmed = header.trim();
  if (!trimmed) return null;
  return trimmed.replace(/^W\//i, '').replace(/^"|"$/g, '');
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
