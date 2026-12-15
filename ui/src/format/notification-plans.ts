import type {
  NotificationCoverage,
  NotificationCoverageReason,
  NotificationPlan,
  NotificationPlanInstance,
  NotificationPlanListRow,
  NotificationPlanMatchingTemplate,
  NotificationPlanSlot,
  NotificationPlanState,
  NotificationSuppression,
} from '../api/notification-plans';
import type { NotificationChannel, NotificationSlotKind } from '../api/notification-templates';

/**
 * The plans surface's vocabulary and its derivations (FR-97, FR-49, N-12,
 * FR-80, FR-99).
 *
 * Every number the landing and the plan page show is derived here, from the
 * rows the read returned - the chip counts and the panel meta over the
 * search-scoped rows (FR-97), the coverage caption and the sent words
 * (FR-80, FR-99). Nothing composes a label or a count in a view.
 */

/** The landing's chip filters, in the order the bar draws them (FR-97). */
export const PLAN_STATE_FILTERS = ['all', 'in_force', 'not_revised', 'cancelled'] as const;

export type PlanStateFilter = (typeof PLAN_STATE_FILTERS)[number];

/** The chip's own label, as the filter bar draws it. */
export const PLAN_STATE_CHIP_LABELS: Readonly<Record<PlanStateFilter, string>> = {
  all: 'All',
  in_force: 'In force',
  not_revised: 'Not revised',
  cancelled: 'Cancelled',
};

/**
 * The filter's **short** label, as the empty-state sentence reads it: "No
 * <state> events". The chip's own label would read "No All events", so the
 * sentence takes these words instead - and the `all` chip, whose rows are every
 * active event, reads `active`.
 */
export const PLAN_STATE_FILTER_SHORT_LABELS: Readonly<Record<PlanStateFilter, string>> = {
  all: 'active',
  in_force: 'in force',
  not_revised: 'not revised',
  cancelled: 'cancelled',
};

export function planStateFilterLabel(filter: PlanStateFilter): string {
  return PLAN_STATE_FILTER_SHORT_LABELS[filter];
}

/** The chip's own badge label: the plan's state in the officer's words. */
export const PLAN_STATE_LABELS: Readonly<Record<NotificationPlanState, string>> = {
  in_force: 'In force',
  not_revised: 'Not revised',
  cancelled: 'Cancelled',
};

export function planStateLabel(state: NotificationPlanState): string {
  return PLAN_STATE_LABELS[state];
}

/**
 * FR-99's four coverage words, in the officer's language. A cancelled plan
 * never reads one: its `coverage` is null and it reads its plan state
 * (`Cancelled`), because a cancel is the officer's own answer rather than an
 * absence of coverage.
 */
export const COVERAGE_LABELS: Readonly<Record<NotificationCoverage, string>> = {
  covered: 'Covered',
  waiting: 'Waiting',
  uncovered: 'Uncovered',
  held: 'Held',
};

export function coverageLabel(coverage: NotificationCoverage): string {
  return COVERAGE_LABELS[coverage];
}

/**
 * A held reason in the officer's words (FR-80, FR-99): the two structural
 * opening faults and the event-level fact a series unarchive holds on. The
 * wording here is the build's and the plan page renders it after `Held - `;
 * the wire keeps the code.
 */
export const COVERAGE_REASON_SENTENCES: Readonly<Record<NotificationCoverageReason, string>> = {
  duplicate_slot_time: 'a slot instant is computed twice',
  cadence_too_coarse: 'the cadence is too coarse for a starts slot',
  event_has_no_future_occurrence: 'the event has no future occurrence',
  template_not_ready: 'the selected template has no ready revision',
  template_archived: 'the selected template is archived',
  template_ready_to_open: 'a ready template is waiting to be opened',
};

/**
 * How many rows carry each chip's state; every count comes from the rows the
 * read returned, never from a second read (FR-97).
 */
export function planStateCounts(
  rows: readonly NotificationPlanListRow[],
): Readonly<Record<PlanStateFilter, number>> {
  const counts: Record<PlanStateFilter, number> = {
    all: rows.length,
    in_force: 0,
    not_revised: 0,
    cancelled: 0,
  };
  for (const row of rows) counts[row.state] += 1;
  return counts;
}

/** The rows a chip shows: the fetched rows, filtered client-side. */
export function rowsForPlanState(
  rows: readonly NotificationPlanListRow[],
  filter: PlanStateFilter,
): readonly NotificationPlanListRow[] {
  return filter === 'all' ? rows : rows.filter((row) => row.state === filter);
}

/**
 * The panel's meta line: the visible rows over the fetched ones, and how many
 * of them are sending. A plan in force is the sending plan; the two numbers
 * describe the same rows the table draws (FR-97, AC-106).
 */
export function plansPanelMeta(
  visible: readonly NotificationPlanListRow[],
  fetched: number,
): string {
  const sending = visible.filter((row) => row.state === 'in_force').length;
  return `${visible.length} of ${fetched} in view · ${sending} sending`;
}

/** The Plan cell's date line: when the plan was revised or cancelled. */
export function planStatusLine(
  row: NotificationPlanListRow,
  formatDate: (value: string | null | undefined) => string,
): string | null {
  if (row.state === 'not_revised') return null;
  const date = formatDate(row.statusAt);
  if (!date) return null;
  return row.state === 'cancelled' ? `cancelled ${date}` : `revised ${date}`;
}

/**
 * The Event cell's second line: the event's cycle beside its next occurrence.
 * The wire carries the cycle when the event has one and the next occurrence
 * either way (FR-97).
 */
export function planEventSubLine(
  row: NotificationPlanListRow,
  formatDate: (value: string | null | undefined) => string,
): string {
  const next = formatDate(row.nextOccurrence);
  const cycle = row.eventCycle?.trim();
  if (cycle && next) return `${cycle} · next ${next}`;
  if (cycle) return cycle;
  return next ? `next ${next}` : 'no upcoming date';
}

/** The Template cell: the frozen template and its revision, or the em dash. */
export function planTemplateCell(row: NotificationPlanListRow): {
  readonly heading: string;
  readonly description: string | null;
} {
  if (!row.templateName || !row.templateRevision) {
    return { heading: '—', description: null };
  }
  return {
    heading: `${row.templateName} · template r${row.templateRevision}`,
    description: row.templateDescription?.trim() ? row.templateDescription : null,
  };
}

/** The Next send cell: the date and the kind, or the em dash (FR-97). */
export function planNextSendCell(
  row: NotificationPlanListRow,
  formatDate: (value: string | null | undefined) => string,
): { readonly date: string; readonly kind: string | null } {
  if (!row.nextSendAt) return { date: '—', kind: null };
  return {
    date: formatDate(row.nextSendAt),
    kind: row.nextSendKind ? slotKindWord(row.nextSendKind) : null,
  };
}

const SLOT_KIND_WORDS: Readonly<Record<NotificationSlotKind, string>> = {
  announce: 'announce',
  reminder: 'reminder',
  starts: 'starts',
  last: 'last',
};

/** A kind in the plan's own lower-case words, as the grid draws it. */
export function slotKindWord(kind: NotificationSlotKind | 'change'): string {
  return kind === 'change' ? 'change notice' : SLOT_KIND_WORDS[kind];
}

/** The matching templates a plan page offers, ready ones first (FR-79). */
export function readyMatchingTemplates(
  templates: readonly NotificationPlanMatchingTemplate[],
): readonly NotificationPlanMatchingTemplate[] {
  return templates.filter((template) => template.readyRevision !== null && !template.archived);
}

function quoted(names: readonly string[]): string {
  return names.map((name) => `«${name}»`).join(' and ');
}

/**
 * FR-80's **closed caption vocabulary**, exactly one caption per plan page
 * (AC-52, AC-92, AC-109): the read derives the coverage, and the caption names
 * the reason in the officer's words -
 *
 * - `No template matches this event` (uncovered);
 * - `Matches «X» - not ready yet` (waiting: a head scope selects, no head ready);
 * - `Matches «X» - archived` (waiting: the ready heads that select it are archived);
 * - `Matches «X» - ready to open` (waiting: an offerable head and no plan row);
 * - `Held - <reason>` (held: a structural opening fault, or no future occurrence).
 *
 * A plan in force derives `covered`, which has no caption: the plan line is the
 * answer there. A cancelled plan derives no coverage at all (FR-99), so it
 * reads its own state and this returns null.
 */
export function coverageCaption(plan: NotificationPlan): string | null {
  switch (plan.coverage) {
    case null:
    case 'covered':
      return null;
    case 'uncovered':
      return 'No template matches this event';
    case 'held': {
      // `Held - <reason>` is FR-80's held caption. A read that carries no
      // reason, or a code this build does not know, derives no caption at all:
      // the vocabulary is closed, so nothing outside it is invented.
      const sentence = plan.coverageReason
        ? COVERAGE_REASON_SENTENCES[plan.coverageReason]
        : undefined;
      return sentence ? `Held - ${sentence}` : null;
    }
    case 'waiting':
      return waitingCaption(plan);
    default:
      // An unrecognised coverage value is a malformed read, not a caption.
      return null;
  }
}

/**
 * `null` whenever the read cannot name the template the caption needs: the
 * vocabulary has no generic branch, so a malformed read reads no caption rather
 * than a sentence this build invented.
 */
function waitingCaption(plan: NotificationPlan): string | null {
  const templates = plan.matchingTemplates;
  if (plan.coverageReason === 'template_archived') {
    const archived = templates.filter((template) => template.archived);
    if (archived.length === 0) return null;
    return `Matches ${quoted(archived.map((template) => template.name))} - archived`;
  }
  if (plan.coverageReason === 'template_ready_to_open') {
    const offerable = readyMatchingTemplates(templates);
    if (offerable.length === 0) return null;
    return `Matches ${quoted(offerable.map((template) => template.name))} - ready to open`;
  }
  const unready = templates.filter((template) => !template.archived && !template.readyRevision);
  const named = unready.length > 0 ? unready : templates;
  if (named.length === 0) return null;
  return `Matches ${quoted(named.map((template) => template.name))} - not ready yet`;
}

/** An instance's status, in the officer's words. */
export function instanceStatusWord(status: NotificationPlanInstance['status']): string {
  switch (status) {
    case 'scheduled':
      return 'Scheduled';
    case 'fanning_out':
      return 'Fanning out';
    case 'sent':
      return 'Sent';
    case 'cancelled':
      return 'Cancelled';
    case 'failed':
      return 'Failed';
  }
}

/**
 * A cancelled instance's line: the code's own word and the reason beneath it
 * (AC-92, AC-104). A code the register does not carry reads as a plain
 * cancellation.
 */
export function instanceCancellationText(instance: NotificationPlanInstance): {
  readonly code: string | null;
  readonly reason: string | null;
} {
  if (instance.status !== 'cancelled') return { code: null, reason: null };
  const code = cancellationCodeWord(instance.cancellationCode);
  const reason = instance.cancellationReason?.trim() || null;
  return { code, reason };
}

function cancellationCodeWord(code: NotificationPlanInstance['cancellationCode']): string | null {
  switch (code) {
    case 'occurrence_cancelled':
      return 'occurrence cancelled';
    case 'kind_suppressed':
      return 'kind suppressed';
    case 'slot_suppressed':
      return 'slot suppressed';
    case 'plan_cancelled':
      return 'plan cancelled';
    default:
      return null;
  }
}

/**
 * The plan page's silent-date line (AC-104, partial this round): the dates
 * whose instances were cancelled **with the occurrence** and that no change
 * notice has named. It is a disclosure, never a verb.
 */
export interface SilentDate {
  readonly date: string;
  readonly reason: string | null;
}

export function silentDates(
  instances: readonly NotificationPlanInstance[],
  today: string,
): readonly SilentDate[] {
  const everSent = instances.some((instance) => instance.status === 'sent');
  if (!everSent) return [];

  const byDate = new Map<string, NotificationPlanInstance[]>();
  for (const instance of instances) {
    if (!instance.occurrenceDate) continue;
    const group = byDate.get(instance.occurrenceDate) ?? [];
    group.push(instance);
    byDate.set(instance.occurrenceDate, group);
  }

  const dates: SilentDate[] = [];
  for (const [date, group] of byDate) {
    if (date < today) continue;
    // Only an **occurrence** cancellation makes a date a cancelled date. A plan
    // cancel, a suppression or a superseded revision's stopped rows are not
    // dates the occurrence lost - FR-18 keeps the plan cancel out of the date
    // split on purpose, and the plan's own reason must never pose as a date's
    // reason (AC-104).
    const cancelled = group.filter(
      (instance) => instance.cancellationCode === 'occurrence_cancelled',
    );
    if (cancelled.length === 0) continue;
    // A date a notice has named is not silent: a notice that reached `sent`
    // or is still `scheduled` has spoken for it (AC-104).
    const named = group.some(
      (instance) =>
        instance.noticeId !== null &&
        (instance.status === 'sent' || instance.status === 'scheduled'),
    );
    if (named) continue;
    dates.push({
      date,
      reason: cancelled.find((instance) => instance.cancellationReason)?.cancellationReason ?? null,
    });
  }
  return dates.sort((left, right) => left.date.localeCompare(right.date));
}

/**
 * The AC-52 card's one read-only line: the live suppressions, named by channel
 * or kind, joined at most two and then `+N`. No line at all when there are none.
 */
export function suppressionSummaryLine(
  suppressions: readonly NotificationSuppression[],
): string | null {
  const live = suppressions.filter((suppression) => suppression.revokedAt === null);
  if (live.length === 0) return null;
  const named = live.map(suppressionLabel);
  if (named.length <= 2) return named.join(' · ');
  return `${named.slice(0, 2).join(' · ')} · +${named.length - 2}`;
}

function suppressionLabel(suppression: NotificationSuppression): string {
  if (suppression.axis === 'channel' && suppression.channel) {
    // The channel words as AC-52 names them: **SMS off for this event**,
    // **Email off for this event**, **WhatsApp …**, and the inbox reads as
    // **Inbox** (it is the USSD screen sequence, never a delivery channel).
    return `${channelWord(suppression.channel)} off for this event`;
  }
  if (suppression.axis === 'slot' && suppression.kind) {
    const position = suppression.positionInKind ? ` ${suppression.positionInKind}` : '';
    return `${suppressionKindWord(suppression.kind)}${position} off for this event`;
  }
  if (suppression.kind) {
    return `${suppressionKindWord(suppression.kind)} off for this event`;
  }
  return 'a notification control is on';
}

/** A channel as a suppression names it: Email, WhatsApp, SMS, Inbox. */
function channelWord(channel: Exclude<NotificationChannel, 'ussd'>): string {
  switch (channel) {
    case 'email':
      return 'Email';
    case 'whatsapp':
      return 'WhatsApp';
    case 'sms':
      return 'SMS';
  }
}

/**
 * A kind as a suppression names it: **Reminders**, **Announcements**, **Starts**
 * and **Last calls** - AC-52's wording. `starts` is already plural, so it
 * never becomes "startss".
 */
function suppressionKindWord(kind: NotificationSlotKind): string {
  switch (kind) {
    case 'announce':
      return 'Announcements';
    case 'reminder':
      return 'Reminders';
    case 'starts':
      return 'Starts';
    case 'last':
      return 'Last calls';
  }
}

/**
 * N-3's SMS spend guard: above the church's threshold the officer types the
 * count before the revise proceeds. **One rule, in one place** - the page's
 * revise write and the confirmation's Confirm button both read it, so the
 * button and the request can never disagree.
 */
export function smsGuardRequired(smsCount: number, threshold: number): boolean {
  return threshold > 0 && smsCount > threshold;
}

/** The guard is satisfied when the typed text is the count itself. */
export function smsGuardSatisfied(smsCount: number, threshold: number, typed: string): boolean {
  return !smsGuardRequired(smsCount, threshold) || typed.trim() === String(smsCount);
}

/**
 * The plan's next send: its earliest **scheduled** instance (N-12, AC-92). The
 * plan read serves the queue, so this is the same derivation the Instances tab
 * draws - never a second source.
 */
export function planNextSend(
  instances: readonly NotificationPlanInstance[],
): NotificationPlanInstance | null {
  return (
    instances
      .filter((instance) => instance.status === 'scheduled')
      .sort((left, right) => left.sendAt.localeCompare(right.sendAt))[0] ?? null
  );
}

/** The plan's failure total: the failed count of its instances (AC-92). */
export function planFailedCount(instances: readonly NotificationPlanInstance[]): number {
  return instances.reduce((total, instance) => total + instance.failedCount, 0);
}

/**
 * The instances the plan's queue is counting: every non-cancelled row. A
 * cancelled instance is not counted in the tab's own total or the page's
 * summary (AC-92, AC-104), though its row stays in the grid.
 */
export function liveInstanceCount(instances: readonly NotificationPlanInstance[]): number {
  return instances.filter((instance) => instance.status !== 'cancelled').length;
}

/** One instance a Revise would rematerialise, as the confirmation names it. */
export interface RematerialisedInstance {
  readonly slotId: string;
  /** The slot's kind, from the preview's blocks; null when no block serves it. */
  readonly kind: NotificationSlotKind | null;
  /** The slot's first instant against this event, as the preview read serves it. */
  readonly sendAt: string;
  /** How many **further** live instants the slot carries; 0 for a single one. */
  readonly more: number;
}

/**
 * The future instances a Revise rematerialises, for the in-force confirmation
 * (AC-92: "adding the future instances it rematerialises"). The preview read is
 * the one source: its `slots[]` carries each schedule slot's first instant
 * (`resolvedAt`) and how many live instants it has (`occurrenceCount`), and its
 * blocks name the slot's kind. A `revision`-anchored slot resolves to null and
 * is not listed, and nothing is invented when the read has not landed.
 */
export function rematerialisedInstances(
  preview:
    | {
        readonly slots: readonly {
          readonly slotId: string;
          readonly resolvedAt: string | null;
          readonly occurrenceCount: number | null;
        }[];
        readonly blocks: readonly {
          readonly slotId: string;
          readonly kind: NotificationSlotKind;
        }[];
      }
    | undefined,
): readonly RematerialisedInstance[] {
  if (!preview) return [];
  const kindBySlot = new Map<string, NotificationSlotKind>();
  for (const block of preview.blocks) {
    if (!kindBySlot.has(block.slotId)) kindBySlot.set(block.slotId, block.kind);
  }
  return preview.slots.flatMap((slot) =>
    slot.resolvedAt
      ? [
          {
            slotId: slot.slotId,
            kind: kindBySlot.get(slot.slotId) ?? null,
            sendAt: slot.resolvedAt,
            more: Math.max((slot.occurrenceCount ?? 1) - 1, 0),
          },
        ]
      : [],
  );
}

/** The channel words a frozen template revision carries content for. */
export interface FrozenContentKinds {
  readonly [kind: string]: Readonly<Record<string, unknown>> | undefined;
}

/**
 * The channels the frozen plan serves, from the template revision it froze:
 * a channel is served when any kind carries content for it, minus the channels
 * a live suppression has switched off (FR-90). The words only - the counts are
 * the audience's, and a suppression is the officer's.
 */
export function servedChannels(
  kinds: FrozenContentKinds | undefined,
  overrides: FrozenContentKinds | undefined,
  suppressed: readonly NotificationSuppression[],
): string[] {
  const served = new Set<string>();
  for (const content of [kinds, overrides]) {
    for (const payloads of Object.values(content ?? {})) {
      for (const [channel, payload] of Object.entries(payloads ?? {})) {
        if (payload !== undefined && payload !== null) served.add(channel);
      }
    }
  }
  const off = new Set<string>(
    suppressed
      .filter((suppression) => suppression.revokedAt === null && suppression.axis === 'channel')
      .map((suppression) => suppression.channel)
      .filter((channel): channel is NonNullable<typeof channel> => channel !== null),
  );
  const words: ReadonlyArray<readonly [string, string]> = [
    ['email', 'Email'],
    ['whatsapp', 'WhatsApp'],
    ['sms', 'SMS'],
    ['ussd', 'Inbox'],
  ];
  return words
    .filter(([channel]) => served.has(channel) && !off.has(channel))
    .map(([, word]) => word);
}

/**
 * The queued change notices the plan read shows: the scheduled `change`
 * instances, one line each (FR-19). The titles come from the cancel response
 * after the act, so the confirmation names the date only.
 */
export function queuedChangeNotices(
  instances: readonly NotificationPlanInstance[],
): Array<{ readonly date: string | null }> {
  return instances
    .filter((instance) => instance.status === 'scheduled' && instance.noticeId !== null)
    .map((instance) => ({ date: instance.occurrenceDate }));
}

/**
 * FR-17's schedule test: a newer ready revision is a **Revise** only when its
 * schedule differs from the plan's own slots. An identical schedule stays a
 * Re-freeze, which moves no instance.
 */
export function scheduleDiffers(
  planSlots: readonly NotificationPlanSlot[],
  templateSlots: readonly {
    readonly slotId: string;
    readonly kind: NotificationSlotKind;
    readonly anchor: string;
    readonly offsetMinutes: number;
  }[],
): boolean {
  if (planSlots.length !== templateSlots.length) return true;
  return planSlots.some((slot, index) => {
    const candidate = templateSlots[index]!;
    return (
      slot.slotId !== candidate.slotId ||
      slot.kind !== candidate.kind ||
      slot.anchor !== candidate.anchor ||
      slot.offsetMinutes !== candidate.offsetMinutes
    );
  });
}
