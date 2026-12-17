import type {
  NotificationChangeReason,
  NotificationChangeReasonAbout,
} from '../api/notification-change';

/**
 * The Reasons catalogue page's own vocabulary (FR-83, AC-105; drawing 50).
 * Labels live here so the page, its tests and slice 3's editor read one
 * spelling; no view composes one.
 *
 * The page reads the unfiltered catalogue **once**: the search and the
 * All/Live/Retired chips are derived from the same rows, so every count and the
 * head's meta line describe the response the table draws.
 */

/** The page's chip filters, in the order the bar draws them. */
export const REASON_STATE_FILTERS = ['all', 'live', 'retired'] as const;

export type ReasonStateFilter = (typeof REASON_STATE_FILTERS)[number];

export const REASON_STATE_FILTER_LABELS: Readonly<Record<ReasonStateFilter, string>> = {
  all: 'All',
  live: 'Live',
  retired: 'Retired',
};

export function reasonStateFilterLabel(filter: ReasonStateFilter): string {
  return REASON_STATE_FILTER_LABELS[filter];
}

/**
 * The officer's words for `about` (FR-83; the `notification-reason-about`
 * round): never the wire enum, never the kind labels the composer's slots use.
 */
export const REASON_ABOUT_LABELS: Readonly<Record<NotificationChangeReasonAbout, string>> = {
  date: 'One date',
  announce: 'Announcement',
  reminder: 'Reminder',
  starts: 'Start',
  last: 'Last call',
  plan: 'The whole plan',
};

export function reasonAboutLabel(about: NotificationChangeReasonAbout): string {
  return REASON_ABOUT_LABELS[about];
}

/** A row is retired once the server stamped `retiredAt`; there is no un-retire (FR-83). */
export function reasonIsRetired(reason: NotificationChangeReason): boolean {
  return reason.retiredAt !== null;
}

export function reasonStateLabel(reason: NotificationChangeReason): string {
  return reasonIsRetired(reason) ? 'Retired' : 'Live';
}

/** How many rows carry each chip's state; every count comes from one response. */
export function reasonStateCounts(
  reasons: readonly NotificationChangeReason[],
): Readonly<Record<ReasonStateFilter, number>> {
  const counts: Record<ReasonStateFilter, number> = {
    all: reasons.length,
    live: 0,
    retired: 0,
  };
  for (const reason of reasons) {
    counts[reasonIsRetired(reason) ? 'retired' : 'live'] += 1;
  }
  return counts;
}

/** The chip's client-side filter, over the same rows the read returned. */
export function reasonsForState(
  reasons: readonly NotificationChangeReason[],
  filter: ReasonStateFilter,
): readonly NotificationChangeReason[] {
  if (filter === 'live') return reasons.filter((reason) => !reasonIsRetired(reason));
  if (filter === 'retired') return reasons.filter(reasonIsRetired);
  return reasons;
}

/**
 * The bar's search: a row matches when its label or its body carries the
 * needle, case-insensitively (Q5's "label+body"). The email body is not
 * searched - the page's small line and the composer both name the one body.
 */
export function reasonMatchesSearch(reason: NotificationChangeReason, needle: string): boolean {
  const term = needle.trim().toLowerCase();
  if (!term) return true;
  return `${reason.label} ${reason.content.body}`.toLowerCase().includes(term);
}

/**
 * The head's meta line, exactly as drawing 50 draws it:
 * `the drafting aid for change notices · 6 reasons · 5 live · 1 retired · 20
 * used a reason · 1 from scratch`. An empty catalogue draws the drawn 77 line,
 * which stops after the retired count because no notice used a reason and
 * nothing was written from scratch.
 *
 * The base sentence is also the whole line while the read is pending or has
 * failed (drawing 79 claims no counts).
 */
export const REASON_HEAD_BASE = 'the drafting aid for change notices';

export function reasonHeadMeta(
  reasons: readonly NotificationChangeReason[],
  fromScratchCount: number,
): string {
  if (reasons.length === 0) return `${REASON_HEAD_BASE} · 0 reasons · 0 live · 0 retired`;

  const counts = reasonStateCounts(reasons);
  const used = reasons.reduce((sum, reason) => sum + reason.usedInCount, 0);
  const reasonWord = counts.all === 1 ? 'reason' : 'reasons';
  return [
    REASON_HEAD_BASE,
    `${counts.all} ${reasonWord}`,
    `${counts.live} live`,
    `${counts.retired} retired`,
    `${used} used a reason`,
    `${fromScratchCount} from scratch`,
  ].join(' · ');
}

/**
 * The panel's meta line: how many rows the search and chip left in view, out of
 * the catalogue the read returned, and how many live reasons the composer still
 * offers. An empty catalogue claims only the first pair (drawing 77).
 */
export function reasonsPanelMeta(visible: number, total: number, live: number): string {
  const inView = `${visible} of ${total} in view`;
  return total === 0 ? inView : `${inView} · ${live} offered in the composer`;
}

/**
 * The **Channels it drafts** cell's first line (drawing 50): the SMS body is
 * the reason's own, the inbox renders the same body, and Email joins them only
 * when the reason drafts one.
 */
export function reasonChannelsLine(reason: NotificationChangeReason): string {
  return reason.content.email ? 'SMS, Inbox, Email' : 'SMS, Inbox';
}

/**
 * The cell's small second line (drawing 50): a retired row says what it is kept
 * for rather than repeating a binding it no longer offers, a live row names its
 * WhatsApp template, and a live row with neither email nor WhatsApp says so.
 */
export function reasonChannelsNote(reason: NotificationChangeReason): string {
  if (reasonIsRetired(reason)) return 'kept for the notices that used it';
  if (reason.content.whatsapp) return `WhatsApp: ${reason.content.whatsapp.template}`;
  if (reason.content.email) return 'no WhatsApp template';
  return 'no email or WhatsApp';
}
