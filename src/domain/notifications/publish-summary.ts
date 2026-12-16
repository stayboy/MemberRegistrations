import type {
  NotificationSlotKind,
  NotificationTemplateContent,
  NotificationTemplateScope,
  NotificationTemplateScheduleSlot,
} from '../../schemas/notifications.js';

/**
 * The publish summary compiler (FR-87, the template-revision-description
 * amendment; the 2026-12-15 grill's Q2/Q3).
 *
 * Publishing a template revision freezes a **change summary** against the ready
 * revision it supersedes. The compiler diffs the **resolved** per-slot payloads
 * - `slotOverrides[slotId] ?? kinds[kind]`, exactly the resolution the preview
 * and fan-out use - never the stored JSONB directly, and names the structural
 * moves separately: a slot added, removed or retimed, and a kind's content
 * ownership moving to a new first slot. An inheriting slot whose effective
 * payload moved because its owning first slot changed reads **through the first
 * <Kind>**, not as a change of its own.
 *
 * Three sections only: Applies to, Schedule, Messages. Variables (derived) and
 * the record's name/description never produce a line, and an email payload's
 * derived `bodyText` is never compared - the authored subject and document are.
 *
 * The compiled text is what the revision stores frozen (`publish_summary`); the
 * preview read serves the same text beside its grouped sections.
 */

export type PublishSummarySectionId = 'applies-to' | 'schedule' | 'messages';

/** One section of the compiled summary, as the publisher's dialog groups it. */
export interface PublishSummarySection {
  readonly id: PublishSummarySectionId;
  readonly title: string;
  readonly lines: readonly string[];
}

export interface PublishSummary {
  readonly sections: readonly PublishSummarySection[];
  /** True when a baseline exists and no resolved content moved. */
  readonly unchanged: boolean;
  /** The rendered text stored on the revision (sections, or the no-change line). */
  readonly text: string;
}

/** The revision shape the compiler reads; a read or stored revision both fit. */
export interface PublishSummaryRevision {
  readonly revision: number;
  readonly scope: NotificationTemplateScope;
  readonly schedule: readonly NotificationTemplateScheduleSlot[];
  readonly content:
    | NotificationTemplateContent
    | {
        readonly kinds: NotificationTemplateContent['kinds'];
        readonly slotOverrides?: NotificationTemplateContent['slotOverrides'];
      };
}

const SECTION_TITLES: Readonly<Record<PublishSummarySectionId, string>> = {
  'applies-to': 'Applies to',
  schedule: 'Schedule',
  messages: 'Messages',
};

const KIND_ORDER: readonly NotificationSlotKind[] = ['announce', 'reminder', 'starts', 'last'];

const KIND_LABELS: Readonly<Record<NotificationSlotKind, string>> = {
  announce: 'Announce',
  reminder: 'Reminder',
  starts: 'Starts',
  last: 'Last',
};

/** The scope target type in the officer's words (the editor's own labels). */
const TARGET_TYPE_LABELS: Readonly<Record<string, string>> = {
  event: 'Event',
  period: 'Period',
  audience: 'Audience',
  venueType: 'Venue type',
  weekday: 'Weekday',
  tag: 'Tag',
};

const ANCHOR_WORDS: Readonly<Record<NotificationTemplateScheduleSlot['anchor'], string>> = {
  event_start: 'the event',
  event_end: "the event's end",
  occurrence_start: 'each occurrence',
  occurrence_end: "each occurrence's end",
  revision: 'when the template is revised',
};

const OFFSET_UNITS = [
  { unit: 'week', minutes: 10080 },
  { unit: 'day', minutes: 1440 },
  { unit: 'hour', minutes: 60 },
  { unit: 'minute', minutes: 1 },
] as const;

const VENUE_LABELS: Readonly<Record<string, string>> = {
  auditorium: 'Auditorium',
  virtual: 'Virtual',
  hybrid: 'Hybrid',
};

const WEEKDAY_LABELS: Readonly<Record<string, string>> = {
  MONDAY: 'Monday',
  TUESDAY: 'Tuesday',
  WEDNESDAY: 'Wednesday',
  THURSDAY: 'Thursday',
  FRIDAY: 'Friday',
  SATURDAY: 'Saturday',
  SUNDAY: 'Sunday',
};

const CHANNEL_WORDS: Readonly<Record<'email' | 'whatsapp' | 'sms' | 'ussd', string>> = {
  email: 'email',
  whatsapp: 'WhatsApp',
  sms: 'SMS',
  ussd: 'inbox',
};

type Payload = NonNullable<NotificationTemplateContent['kinds'][NotificationSlotKind]>;

/**
 * Compile the summary. `baseline` is the ready revision the draft supersedes
 * (null on a first publish, when the sections list what the template sets).
 */
export function compilePublishSummary(
  baseline: PublishSummaryRevision | null,
  draft: PublishSummaryRevision,
): PublishSummary {
  const sections = baseline ? diffSummary(baseline, draft) : firstPublishSummary(draft);

  if (baseline && sections.every((section) => section.lines.length === 0)) {
    const text = `No content changed since revision ${baseline.revision}.`;
    return { sections: [], unchanged: true, text };
  }

  const populated = sections.filter((section) => section.lines.length > 0);
  return {
    sections: populated,
    unchanged: false,
    text: populated
      .map((section) => `${section.title}\n${section.lines.map((line) => `- ${line}`).join('\n')}`)
      .join('\n\n'),
  };
}

function diffSummary(
  baseline: PublishSummaryRevision,
  draft: PublishSummaryRevision,
): PublishSummarySection[] {
  return [
    { id: 'applies-to', title: SECTION_TITLES['applies-to'], lines: scopeLines(baseline, draft) },
    { id: 'schedule', title: SECTION_TITLES.schedule, lines: scheduleLines(baseline, draft) },
    { id: 'messages', title: SECTION_TITLES.messages, lines: messageLines(baseline, draft) },
  ];
}

function firstPublishSummary(draft: PublishSummaryRevision): PublishSummarySection[] {
  const appliesTo = firstPublishScopeLines(draft.scope);
  const slots = draft.schedule.map((slot) => `${slotLabel(slot)} — added`);
  const messages: string[] = [];
  for (const kind of KIND_ORDER) {
    const slots = draft.schedule.filter((slot) => slot.kind === kind);
    if (slots.length === 0) continue;
    for (const slot of slots) {
      const payload = effectivePayload(draft, slot);
      if (!payload) continue;
      // The first slot owns the kind's body; a later slot is listed only when it
      // carries its own override, because an inheriting one sets nothing new.
      const owner = slots[0]!;
      const own = draft.content.slotOverrides?.[slot.slotId] !== undefined;
      if (slot.slotId !== owner.slotId && !own) continue;
      const channels = payloadChannels(payload);
      if (channels.length === 0) continue;
      messages.push(`${slotLabel(slot)} — sets ${joinWords(channels)}`);
    }
  }
  return [
    { id: 'applies-to', title: SECTION_TITLES['applies-to'], lines: appliesTo },
    { id: 'schedule', title: SECTION_TITLES.schedule, lines: slots },
    { id: 'messages', title: SECTION_TITLES.messages, lines: messages },
  ];
}

function firstPublishScopeLines(scope: NotificationTemplateScope): string[] {
  const lines: string[] = [];
  if (scope.include.length === 0) {
    lines.push('Every event — included');
  } else {
    for (const target of scope.include) lines.push(`${targetName(target)} — included`);
  }
  for (const target of scope.exclude) lines.push(`${targetName(target)} — excepted`);
  return lines;
}

function scopeLines(baseline: PublishSummaryRevision, draft: PublishSummaryRevision): string[] {
  const lines: string[] = [];
  const baseInclude = targetKeys(baseline.scope.include);
  const draftInclude = targetKeys(draft.scope.include);
  for (const target of draft.scope.include) {
    if (!baseInclude.has(targetKey(target))) lines.push(`${targetName(target)} — added`);
  }
  for (const target of baseline.scope.include) {
    if (!draftInclude.has(targetKey(target))) lines.push(`${targetName(target)} — removed`);
  }
  const baseExclude = targetKeys(baseline.scope.exclude);
  const draftExclude = targetKeys(draft.scope.exclude);
  for (const target of draft.scope.exclude) {
    if (!baseExclude.has(targetKey(target))) lines.push(`${targetName(target)} — excepted`);
  }
  for (const target of baseline.scope.exclude) {
    if (!draftExclude.has(targetKey(target))) {
      lines.push(`${targetName(target)} — no longer excepted`);
    }
  }
  return lines;
}

/**
 * Schedule lines, in draft schedule order for what the draft does (added,
 * retimed) and baseline order for what it stops doing (removed). A kind whose
 * first slot changed also names the ownership move once, after its slot lines.
 */
function scheduleLines(baseline: PublishSummaryRevision, draft: PublishSummaryRevision): string[] {
  const lines: string[] = [];
  for (const kind of KIND_ORDER) {
    const baseSlots = baseline.schedule.filter((slot) => slot.kind === kind);
    const draftSlots = draft.schedule.filter((slot) => slot.kind === kind);
    if (baseSlots.length === 0 && draftSlots.length === 0) continue;

    const matching = matchSlots(baseSlots, draftSlots);
    for (const entry of matching.entries) {
      if (entry.state === 'added') lines.push(`${slotLabel(entry.draft)} — added`);
      if (entry.state === 'retimed') {
        lines.push(
          `${KIND_LABELS[kind]}, ${offsetInWords(entry.base)} — retimed to ${offsetInWords(
            entry.draft,
          )}`,
        );
      }
    }
    for (const entry of matching.removed) lines.push(`${slotLabel(entry)} — removed`);

    if (baseSlots.length > 0 && draftSlots.length > 0) {
      const baseOwner = baseSlots[0]!;
      const draftOwner = draftSlots[0]!;
      // Ownership moves only when a **different physical slot** becomes first: a
      // retimed first slot stays the owner (its retime line says so), while a new
      // first slot or a removed old owner moves the content.
      const ownerEntry = matching.entries.find(
        (entry): entry is Extract<MatchEntry, { readonly state: 'same' | 'retimed' }> =>
          entry.state !== 'added' && entry.draft.slotId === draftOwner.slotId,
      );
      const moved = ownerEntry === undefined || ownerEntry.base.slotId !== baseOwner.slotId;
      if (moved) {
        lines.push(
          `${KIND_LABELS[kind]} messages now owned by the ${shortSlotPhrase(draftOwner)} slot`,
        );
      }
    }
  }
  return lines;
}

type MatchEntry =
  | {
      readonly state: 'same';
      readonly base: NotificationTemplateScheduleSlot;
      readonly draft: NotificationTemplateScheduleSlot;
    }
  | {
      readonly state: 'retimed';
      readonly base: NotificationTemplateScheduleSlot;
      readonly draft: NotificationTemplateScheduleSlot;
    }
  | { readonly state: 'added'; readonly draft: NotificationTemplateScheduleSlot };

/** Pair a kind's baseline and draft slots: equal instants first, then position. */
function matchSlots(
  baseSlots: readonly NotificationTemplateScheduleSlot[],
  draftSlots: readonly NotificationTemplateScheduleSlot[],
): { entries: MatchEntry[]; removed: NotificationTemplateScheduleSlot[] } {
  const usedBase = new Set<number>();
  const paired = new Map<number, number>();
  for (const [draftIndex, draftSlot] of draftSlots.entries()) {
    const baseIndex = baseSlots.findIndex(
      (candidate, index) => !usedBase.has(index) && sameInstant(candidate, draftSlot),
    );
    if (baseIndex >= 0) {
      usedBase.add(baseIndex);
      paired.set(draftIndex, baseIndex);
    }
  }

  const leftoverBase = baseSlots
    .map((slot, index) => ({ slot, index }))
    .filter((entry) => !usedBase.has(entry.index));
  const leftoverDraft = draftSlots
    .map((slot, index) => ({ slot, index }))
    .filter((entry) => !paired.has(entry.index));

  // The remainder pairs in order as **retimed** slots; an unmatched draft slot
  // is added, an unmatched baseline slot removed.
  const retimedAt = new Map<number, number>();
  const retimedBase = new Set<number>();
  const retimed = Math.min(leftoverBase.length, leftoverDraft.length);
  for (let at = 0; at < retimed; at += 1) {
    retimedAt.set(leftoverDraft[at]!.index, at);
    retimedBase.add(leftoverBase[at]!.index);
  }

  const entries: MatchEntry[] = [];
  for (const [draftIndex, draftSlot] of draftSlots.entries()) {
    const baseIndex = paired.get(draftIndex);
    if (baseIndex !== undefined) {
      entries.push({ state: 'same', base: baseSlots[baseIndex]!, draft: draftSlot });
      continue;
    }
    const pairAt = retimedAt.get(draftIndex);
    if (pairAt !== undefined) {
      entries.push({ state: 'retimed', base: leftoverBase[pairAt]!.slot, draft: draftSlot });
      continue;
    }
    entries.push({ state: 'added', draft: draftSlot });
  }
  const removed = leftoverBase
    .filter((entry) => !retimedBase.has(entry.index))
    .map((entry) => entry.slot);
  return { entries, removed };
}

/**
 * Message lines for slots that exist on both sides. A slot that did not exist in
 * the baseline is **new content** and reports under Schedule only; a removed
 * slot reports its removal there too. An inheriting slot whose resolved payload
 * moved is attributed to its owning first slot.
 */
function messageLines(baseline: PublishSummaryRevision, draft: PublishSummaryRevision): string[] {
  const lines: string[] = [];
  for (const kind of KIND_ORDER) {
    const baseSlots = baseline.schedule.filter((slot) => slot.kind === kind);
    const draftSlots = draft.schedule.filter((slot) => slot.kind === kind);
    if (baseSlots.length === 0 || draftSlots.length === 0) continue;
    const owner = draftSlots[0]!;
    const { entries } = matchSlots(baseSlots, draftSlots);
    for (const entry of entries) {
      if (entry.state === 'added') continue;
      const basePayload = effectivePayload(baseline, entry.base);
      const draftPayload = effectivePayload(draft, entry.draft);
      if (samePayload(basePayload, draftPayload)) continue;
      const inheriting =
        draft.content.slotOverrides?.[entry.draft.slotId] === undefined &&
        entry.draft.slotId !== owner.slotId;
      if (inheriting) {
        lines.push(
          `${slotLabel(entry.draft)} — message changed through the first ${KIND_LABELS[kind]}`,
        );
        continue;
      }
      const changes = payloadChanges(basePayload, draftPayload);
      const line = changesLine(changes);
      if (line) lines.push(`${slotLabel(entry.draft)} — ${line}`);
    }
  }
  return lines;
}

/** The effective payload a slot sends: its own override, else its kind's body. */
function effectivePayload(
  revision: PublishSummaryRevision,
  slot: NotificationTemplateScheduleSlot,
): Payload | undefined {
  return revision.content.slotOverrides?.[slot.slotId] ?? revision.content.kinds[slot.kind];
}

/** The field-level phrases between two payloads; channel presence included. */
function payloadChanges(
  base: Payload | undefined,
  draft: Payload | undefined,
): { nouns: string[]; verbs: string[] } {
  const nouns: string[] = [];
  const verbs: string[] = [];
  for (const channel of ['email', 'whatsapp', 'sms', 'ussd'] as const) {
    const before = base?.[channel];
    const after = draft?.[channel];
    if (!before && after) {
      verbs.push(`${CHANNEL_WORDS[channel]} added`);
      continue;
    }
    if (before && !after) {
      verbs.push(`${CHANNEL_WORDS[channel]} removed`);
      continue;
    }
    if (!before || !after) continue;
    if (channel === 'email') {
      const baseEmail = before as NonNullable<Payload['email']>;
      const draftEmail = after as NonNullable<Payload['email']>;
      if (baseEmail.subject !== draftEmail.subject) nouns.push('email subject');
      // The derived `bodyText` never produces a line; the authored document is
      // compared as canonical JSON.
      if (canonical(baseEmail.body) !== canonical(draftEmail.body)) nouns.push('email body');
      continue;
    }
    if (channel === 'whatsapp') {
      const baseWhatsApp = before as NonNullable<Payload['whatsapp']>;
      const draftWhatsApp = after as NonNullable<Payload['whatsapp']>;
      if (baseWhatsApp.templateName !== draftWhatsApp.templateName) nouns.push('WhatsApp template');
      if (canonical(baseWhatsApp.parameterMap) !== canonical(draftWhatsApp.parameterMap)) {
        nouns.push('WhatsApp parameters');
      }
      continue;
    }
    if (channel === 'sms' || channel === 'ussd') {
      const baseText = (before as { bodyText: string }).bodyText;
      const draftText = (after as { bodyText: string }).bodyText;
      if (baseText !== draftText) nouns.push(`${CHANNEL_WORDS[channel]} message`);
    }
  }
  return { nouns, verbs };
}

/** One clause: `<nouns> changed` for edits, then any added/removed verbs. */
function changesLine(changes: { nouns: string[]; verbs: string[] }): string {
  const parts: string[] = [];
  if (changes.nouns.length > 0) parts.push(`${joinWords(changes.nouns)} changed`);
  parts.push(...changes.verbs);
  return joinWords(parts);
}

function payloadChannels(payload: Payload): string[] {
  const channels: string[] = [];
  if (payload.email) channels.push(CHANNEL_WORDS.email);
  if (payload.whatsapp) channels.push(CHANNEL_WORDS.whatsapp);
  if (payload.sms) channels.push(CHANNEL_WORDS.sms);
  if (payload.ussd) channels.push(CHANNEL_WORDS.ussd);
  return channels;
}

/** `Kind, <offset in words>`: the schedule line's own prefix. */
function slotLabel(slot: NotificationTemplateScheduleSlot): string {
  return `${KIND_LABELS[slot.kind]}, ${offsetInWords(slot)}`;
}

/**
 * The offset in the editor's words (`offsetInWords` in the UI's
 * `notification-offset.ts`): `<n> <unit> before|after <anchor>`, zero as
 * `at <anchor>`, and a revision-anchored slot as `when the template is revised`.
 * The server cannot import the UI module, so this is the one mirrored copy.
 */
export function offsetInWords(slot: NotificationTemplateScheduleSlot): string {
  const anchor = slot.anchor;
  if (anchor === 'revision') return ANCHOR_WORDS.revision;
  const minutes = Math.abs(slot.offsetMinutes);
  if (minutes === 0) return `at ${ANCHOR_WORDS[anchor]}`;
  const { value, unit } = largestWholeUnit(minutes);
  const noun = value === 1 ? unit : `${unit}s`;
  const direction = slot.offsetMinutes < 0 ? 'before' : 'after';
  return `${value} ${noun} ${direction} ${ANCHOR_WORDS[anchor]}`;
}

function largestWholeUnit(minutes: number): { value: number; unit: string } {
  for (const candidate of OFFSET_UNITS) {
    if (minutes >= candidate.minutes && minutes % candidate.minutes === 0) {
      return { value: minutes / candidate.minutes, unit: candidate.unit };
    }
  }
  return { value: minutes, unit: 'minute' };
}

/** `2-day`, `1-hour`, `30-minute`: the ownership line's compact slot phrase. */
function shortSlotPhrase(slot: NotificationTemplateScheduleSlot): string {
  if (slot.anchor === 'revision') return 'revise-instant';
  const minutes = Math.abs(slot.offsetMinutes);
  if (minutes === 0) {
    return slot.anchor === 'event_start'
      ? 'event-start'
      : slot.anchor === 'event_end'
        ? 'event-end'
        : 'occurrence-start';
  }
  const { value, unit } = largestWholeUnit(minutes);
  return `${value}-${unit}`;
}

function sameInstant(
  left: NotificationTemplateScheduleSlot,
  right: NotificationTemplateScheduleSlot,
): boolean {
  return left.anchor === right.anchor && left.offsetMinutes === right.offsetMinutes;
}

function samePayload(base: Payload | undefined, draft: Payload | undefined): boolean {
  if (!base && !draft) return true;
  if (!base || !draft) return false;
  return canonical(storedPayload(base)) === canonical(storedPayload(draft));
}

/** A payload without the derived email flag or text, for a stable comparison. */
function storedPayload(payload: Payload): Record<string, unknown> {
  const email = payload.email
    ? {
        subject: payload.email.subject,
        body: payload.email.body,
      }
    : undefined;
  return {
    ...(email ? { email } : {}),
    ...(payload.whatsapp ? { whatsapp: payload.whatsapp } : {}),
    ...(payload.sms ? { sms: payload.sms } : {}),
    ...(payload.ussd ? { ussd: payload.ussd } : {}),
  };
}

function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entry]) => entry !== undefined)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${canonical(entry)}`).join(',')}}`;
}

function targetKey(target: NotificationTemplateScope['include'][number]): string {
  return `${target.type}:${target.id}`;
}

function targetKeys(targets: readonly NotificationTemplateScope['include'][number][]): Set<string> {
  return new Set(targets.map(targetKey));
}

/** A target's identity in the officer's words; the stored label when present. */
function targetName(target: NotificationTemplateScope['include'][number]): string {
  const type = TARGET_TYPE_LABELS[target.type] ?? target.type;
  const label = target.label?.trim();
  if (label) return `${type} ${label}`;
  if (target.type === 'venueType') return `${type} ${VENUE_LABELS[target.id] ?? target.id}`;
  if (target.type === 'weekday') {
    return `${type} ${WEEKDAY_LABELS[target.id.toUpperCase()] ?? target.id}`;
  }
  return `${type} ${target.id}`;
}

/** `a`, `a and b`, `a, b and c` - the sections' own list grammar. */
function joinWords(parts: readonly string[]): string {
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]!}`;
}
