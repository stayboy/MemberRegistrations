import type {
  NotificationDeliveryKind,
  NotificationDeliveryRow,
} from '../api/notification-deliveries';
import type {
  NotificationPlan,
  NotificationPlanDesign,
  NotificationPlanSlot,
} from '../api/notification-plans';
import { isRetryableFailure, isTerminalFailure } from './notification-deliveries';
import { slotKindWord } from './notification-plans';

/**
 * The plan page's follow-on tabs' vocabulary (AC-92; FR-19, FR-22, FR-49,
 * FR-53): the deliveries tree's assembly, the notice row's words and counts,
 * and the poster grid's per-slot state. Every derivation the three tabs draw
 * lives here, so the views compose no count and no label.
 */

// -- the Deliveries tab's tree ------------------------------------------------

/** A delivery row's terminal state; a group can collapse only when all rows are. */
const TERMINAL_DELIVERY_STATUSES: ReadonlySet<NotificationDeliveryRow['status']> = new Set([
  'sent',
  'skipped',
  'failed',
]);

/** One instance's branch: its rows and the facts the parent row names. */
export interface PlanDeliveryGroup {
  readonly instanceId: string;
  readonly rows: readonly NotificationDeliveryRow[];
  readonly kind: NotificationDeliveryKind;
  /** The plan read's occurrence date and resolved instant, joined by instanceId. */
  readonly occurrenceDate: string | null;
  readonly sendAt: string | null;
  /** Rows whose status is `failed`, retryable or terminal alike. */
  readonly failed: number;
  /** The failed rows a retry can fix, which the branch's dialog sends. */
  readonly retryable: readonly NotificationDeliveryRow[];
  /** Failed rows a retry cannot fix; named and never sent. */
  readonly terminal: readonly NotificationDeliveryRow[];
  /** Collapsed when every row is terminal and none failed. */
  readonly collapsed: boolean;
}

export interface PlanDeliveryAssembly {
  readonly groups: readonly PlanDeliveryGroup[];
  readonly rows: number;
  readonly retryable: readonly NotificationDeliveryRow[];
  readonly terminal: readonly NotificationDeliveryRow[];
}

/**
 * Assemble the fetched pages into one branch per instance, in **first-appearance
 * order** (the read is newest first). The page's instance rows are joined by
 * `instanceId` for the occurrence date and resolved instant the delivery row
 * itself does not carry; a row whose instance the plan read no longer serves
 * (a purged plan, a stale page) falls back to its own `createdAt`.
 *
 * The tab pages to exhaustion before assembling. A page boundary can always cut
 * a branch (the read is keyset-ordered, not grouped), so completeness is taken
 * from the cursor - every branch is fully loaded - rather than guessed from row
 * order. A plan log large enough to matter is the landing's read, not this tab's.
 */
export function assemblePlanDeliveries(
  rows: readonly NotificationDeliveryRow[],
  instances: readonly {
    readonly id: string;
    readonly kind: NotificationDeliveryKind;
    readonly occurrenceDate: string | null;
    readonly sendAt: string;
  }[],
): PlanDeliveryAssembly {
  const byId = new Map(instances.map((instance) => [instance.id, instance]));
  const groups = new Map<string, NotificationDeliveryRow[]>();
  for (const row of rows) {
    const branch = groups.get(row.instanceId) ?? [];
    branch.push(row);
    groups.set(row.instanceId, branch);
  }

  const assembled: PlanDeliveryGroup[] = [];
  const retryable: NotificationDeliveryRow[] = [];
  const terminal: NotificationDeliveryRow[] = [];
  for (const [instanceId, branch] of groups) {
    const failedRows = branch.filter((row) => row.status === 'failed');
    const branchRetryable = failedRows.filter(isRetryableFailure);
    const branchTerminal = failedRows.filter(isTerminalFailure);
    retryable.push(...branchRetryable);
    terminal.push(...branchTerminal);
    const instance = byId.get(instanceId);
    assembled.push({
      instanceId,
      rows: branch,
      kind: instance?.kind ?? branch[0]!.kind,
      occurrenceDate: instance?.occurrenceDate ?? null,
      sendAt: instance?.sendAt ?? null,
      failed: failedRows.length,
      retryable: branchRetryable,
      terminal: branchTerminal,
      collapsed: deliveryGroupCollapsed(branch),
    });
  }

  return { groups: assembled, rows: rows.length, retryable, terminal };
}

/**
 * The shared collapse rule (the Instances tab's derivation, in delivery terms):
 * every row terminal and none failed. A pending or in-flight row keeps its
 * branch open; so does any failure.
 */
export function deliveryGroupCollapsed(rows: readonly NotificationDeliveryRow[]): boolean {
  return (
    rows.every((row) => TERMINAL_DELIVERY_STATUSES.has(row.status)) &&
    !rows.some((row) => row.status === 'failed')
  );
}

/** The branch's parent-row facts: kind, the date and instant, failures, count. */
export function deliveryGroupFacts(
  group: PlanDeliveryGroup,
  formatDate: (value: string | null | undefined) => string,
  formatInstant: (value: string | null | undefined) => string,
): string {
  const when = group.occurrenceDate
    ? `${formatDate(group.occurrenceDate)}${group.sendAt ? `, ${formatInstant(group.sendAt)}` : ''}`
    : group.sendAt
      ? `${formatDate(group.sendAt)} ${formatInstant(group.sendAt)}`
      : `${group.rows.length} deliveries`;
  return `${slotKindWord(group.kind)} · ${when} · ${group.rows.length} deliver${
    group.rows.length === 1 ? 'y' : 'ies'
  }`;
}

/** `Retry the 4 failed from this instance` - the branch's own failure total. */
export function perInstanceRetryLabel(failed: number): string {
  return `Retry the ${failed} failed from this instance`;
}

/** `Retry the 5 retryable failures` - the loaded set's retryable total. */
export function bulkRetryLabel(retryable: number): string {
  return `Retry the ${retryable} retryable failure${retryable === 1 ? '' : 's'}`;
}

// -- the Change notices tab ---------------------------------------------------

/** The timing in the officer's words: `Now` or `With the plan` (FR-19). */
export function noticeTimingWord(timing: 'now' | 'with_plan'): string {
  return timing === 'with_plan' ? 'With the plan' : 'Now';
}

/** The status word a notice row's badge carries. */
export function noticeStatusWord(status: string): string {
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
    default:
      return status;
  }
}

/**
 * The counts line, in the drawing's grammar: `Email 97 · WhatsApp 54 · SMS 0 ·
 * Inbox 128`. The row also carries `recipients` (the audience denominator), but
 * the signed 65 state draws the reached counts alone, so no denominator is
 * rendered; the read's field is retained on the wire for a later grammar.
 */
export function noticeCountsLine(counts: {
  readonly inbox: number;
  readonly email: number;
  readonly whatsapp: number;
  readonly sms: number;
}): string {
  return `Email ${counts.email} · WhatsApp ${counts.whatsapp} · SMS ${counts.sms} · Inbox ${counts.inbox}`;
}

// -- the Poster designs tab ---------------------------------------------------

/** A slot's poster state: its own, the marker, the plan default, or nothing. */
export type PosterResolution = 'own' | 'explicit_none' | 'plan_default' | 'text_only';

export interface PosterSlotRow {
  readonly slot: NotificationPlanSlot;
  /** The design key the row writes; absent only for a slot with no position. */
  readonly key: string;
  /** The slot's bold name: `Announce`, `Reminder`, `Starts`, `Last`. */
  readonly label: string;
  /** `at the revise instant · announce, position 1`. */
  readonly descriptor: string;
  readonly resolution: PosterResolution;
  /** The design the row's thumbnail shows: its own, or the plan default it inherits. */
  readonly design: NotificationPlanDesign | null;
  /** Ticked exactly when the key holds no entry of its own. */
  readonly inheritTicked: boolean;
  /** Disabled while the slot holds its own poster. */
  readonly inheritDisabled: boolean;
  readonly buttonLabel: 'Upload a poster' | 'Replace poster';
  /** Only a slot holding its own poster offers Remove. */
  readonly canRemove: boolean;
}

export interface PosterSummary {
  readonly slots: number;
  readonly own: number;
  readonly inheriting: number;
  readonly without: number;
}

/** The plan's current design set, keyed: its in-force revision's own entries. */
export function currentDesignSet(
  plan: NotificationPlan,
): ReadonlyMap<string, NotificationPlanDesign> {
  const set = plan.designSets.find((entry) => entry.revision === plan.revision);
  return new Map((set?.designs ?? []).map((design) => [design.key, design]));
}

/** The plan's default poster, when it holds a design (`default` may be none). */
export function defaultPoster(plan: NotificationPlan): NotificationPlanDesign | null {
  const design = currentDesignSet(plan).get('default');
  return design && design.state === 'design' ? design : null;
}

function designAt(
  plan: NotificationPlan,
  key: string,
  state: PosterResolution,
): NotificationPlanDesign | null {
  const set = currentDesignSet(plan);
  if (state === 'own') {
    const own = set.get(key);
    return own && own.state === 'design' ? own : null;
  }
  if (state === 'plan_default') return defaultPoster(plan);
  return null;
}

/**
 * The grid's rows, one per scheduled slot in schedule order (AC-92). The
 * checkbox is ticked exactly when the slot's key holds no entry of its own and
 * disabled only while it holds a design; a marker row is unticked but enabled,
 * because ticking it returns the slot to inheritance (a DELETE, never a write).
 */
export function posterSlotRows(plan: NotificationPlan): readonly PosterSlotRow[] {
  return [...plan.slots]
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((slot) => {
      const key = slot.designKey ?? '';
      const resolution = (slot.designResolution ?? 'text_only') as PosterResolution;
      const holdsOwnEntry = resolution === 'own' || resolution === 'explicit_none';
      return {
        slot,
        key,
        label: slotName(slot.kind),
        descriptor: `${anchorPhrase(slot.anchor, slot.offsetMinutes)} · ${slotKindWord(
          slot.kind,
        )}, position ${slot.positionInKind ?? 1}`,
        resolution,
        design: designAt(plan, key, resolution),
        inheritTicked: !holdsOwnEntry,
        inheritDisabled: resolution === 'own',
        buttonLabel: resolution === 'own' ? 'Replace poster' : 'Upload a poster',
        canRemove: resolution === 'own',
      };
    });
}

/** The panel head's counts: own, inheriting, and without a poster. */
export function posterSummary(plan: NotificationPlan): PosterSummary {
  const rows = posterSlotRows(plan);
  return {
    slots: rows.length,
    own: rows.filter((row) => row.resolution === 'own').length,
    inheriting: rows.filter((row) => row.resolution === 'plan_default').length,
    without: rows.filter(
      (row) => row.resolution === 'explicit_none' || row.resolution === 'text_only',
    ).length,
  };
}

/** The slots that inherit the default poster, named for its removal. */
export function inheritingSlotLabels(plan: NotificationPlan): readonly string[] {
  return posterSlotRows(plan)
    .filter((row) => row.resolution === 'plan_default')
    .map((row) => row.label);
}

/** The instant a design's file was stored, for the panel's facts line. */
export function designFormat(design: NotificationPlanDesign): string {
  switch (design.contentType) {
    case 'image/webp':
      return 'WebP';
    case 'image/jpeg':
      return 'JPEG';
    case 'image/png':
      return 'PNG';
    default:
      return 'image';
  }
}

/** A byte size in the drawing's words: `412 KB`, `1.8 MB`. */
export function formatBytes(bytes: number | undefined): string {
  if (bytes === undefined) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** A design's file facts: the format and the size (the read carries no name/dims). */
export function designFacts(design: NotificationPlanDesign): string {
  return `${designFormat(design)} · ${formatBytes(design.byteSize)}`;
}

/** The next plan revision a design write creates: `r5` for a plan on r4. */
export function nextRevisionLabel(plan: NotificationPlan): string {
  return `r${plan.revision + 1}`;
}

/** A read-relative poster URL resolved against the gateway origin the app talks to. */
export function designThumbnailUrl(baseUrl: string, url: string | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${baseUrl.replace(/\/+$/, '')}${url.startsWith('/') ? '' : '/'}${url}`;
}

/** The slot's bold name: the kind capitalised, `Last` staying a word. */
function slotName(kind: NotificationPlanSlot['kind']): string {
  switch (kind) {
    case 'announce':
      return 'Announce';
    case 'reminder':
      return 'Reminder';
    case 'starts':
      return 'Starts';
    case 'last':
      return 'Last';
  }
}

/**
 * A slot anchor in the officer's words: `at the revise instant`, `1 day before
 * each occurrence`, `30 minutes before each occurrence`. Offsets are negative
 * minutes; the phrase names the lead as a positive span.
 */
export function anchorPhrase(
  anchor: NotificationPlanSlot['anchor'],
  offsetMinutes: number,
): string {
  const lead = offsetMinutes < 0 ? spanWords(Math.abs(offsetMinutes)) : null;
  switch (anchor) {
    case 'revision':
      return 'at the revise instant';
    case 'event_start':
      return lead ? `${lead} before the event starts` : 'at the event start';
    case 'event_end':
      return lead ? `${lead} before the event ends` : 'at the event end';
    case 'occurrence_start':
      return lead ? `${lead} before each occurrence` : 'at each occurrence';
    case 'occurrence_end':
      return lead ? `${lead} before each occurrence ends` : 'at each occurrence’s end';
  }
}

function spanWords(minutes: number): string {
  if (minutes % 1440 === 0) {
    const days = minutes / 1440;
    return `${days} day${days === 1 ? '' : 's'}`;
  }
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} hour${hours === 1 ? '' : 's'}`;
  }
  return `${minutes} minute${minutes === 1 ? '' : 's'}`;
}
