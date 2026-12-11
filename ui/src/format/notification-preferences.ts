import type {
  NotificationMuteKind,
  NotificationPreferenceRow,
} from '../api/notification-preferences';
import type { Gender } from '../api/members';
import { memberLabelFromName } from './member';

/**
 * The Mutes & blocks page's own labels (N-12, FR-44, FR-50; AC-54, AC-107).
 *
 * The landing is **one row per member**, so the row's facts are derived here
 * from the live preference rows: the identity label, the Status counts, what is
 * covered and the next end date. The detail page carries the per-preference
 * facts, which are the rows themselves.
 */

/** The Status column's two values (N-12). */
export const PREFERENCE_STATUS_LABELS = {
  muted: 'Muted',
  blocked: 'Blocked',
} as const;

/** How it was set: the member's own handset, or an officer at the desk. */
export const PREFERENCE_SOURCE_LABELS = {
  ussd: 'Member',
  admin: 'Officer',
} as const;

/** The muteable kinds' labels, as the create dialog's checkboxes read them. */
export const MUTE_KIND_LABELS: Readonly<Record<NotificationMuteKind, string>> = {
  announce: 'Announcements',
  reminder: 'Reminders',
  starts: 'Starts',
  last: 'Last call',
};

/** The block channels' labels, as the create dialog's radios read them. */
export const BLOCK_CHANNEL_LABELS = {
  email: 'Email',
  whatsapp: 'WhatsApp',
  sms: 'SMS',
} as const;

/** The three durations, as both dialogs read them. */
export const DURATION_LABELS = {
  30: '30 days',
  90: '90 days',
  365: 'A year',
} as const;

export type PreferenceDuration = keyof typeof DURATION_LABELS;

/** One member's live preferences, the landing's row and the detail's list. */
export interface MemberPreferenceGroup {
  readonly memberNo: string;
  readonly displayName: string;
  readonly gender: Gender | null;
  readonly age: number | null;
  readonly mutes: readonly NotificationPreferenceRow[];
  readonly blocks: readonly NotificationPreferenceRow[];
  /** The earliest end date over the member's rows; null without a live row. */
  readonly nextToEnd: string | null;
}

/**
 * The shared identity label (FR-22a): the name with its gender and age, and
 * the member number beneath it. A row without a gender or an age falls back
 * to the plain name (N-12).
 */
export function preferenceIdentityLabel(
  displayName: string,
  gender: Gender | null,
  age: number | null,
): string {
  return memberLabelFromName(displayName, gender ?? undefined, age);
}

/** The Status cell: `Muted` for a mute, `Blocked` for a channel block. */
export function preferenceStatusLabel(row: NotificationPreferenceRow): string {
  return row.kind === 'channel_block'
    ? PREFERENCE_STATUS_LABELS.blocked
    : PREFERENCE_STATUS_LABELS.muted;
}

/** How the row was set: the member's own handset, or an officer. */
export function preferenceSourceLabel(row: NotificationPreferenceRow): string {
  return PREFERENCE_SOURCE_LABELS[row.source];
}

/**
 * The scope or channel a row covers: the scope's name for a mute, the
 * channel's name for a block. Never an id (FR-44).
 */
export function preferenceScopeLabel(row: NotificationPreferenceRow): string {
  if (row.kind === 'channel_block') {
    return row.channel ? BLOCK_CHANNEL_LABELS[row.channel] : '—';
  }
  return row.scope ?? '—';
}

/**
 * The scope or channel with its shape beside it, as the detail's column
 * reads it: `Communion Week (period)` and `WhatsApp` for a block.
 */
export function preferenceScopeWithKindLabel(row: NotificationPreferenceRow): string {
  if (row.kind === 'channel_block') return preferenceScopeLabel(row);
  const shape = row.kind === 'period_mute' ? 'period' : 'event';
  return `${row.scope ?? '—'} (${shape})`;
}

/** The narrowing a row carries, or null when it is a whole mute (N-10). */
export function preferenceNarrowingLabel(row: NotificationPreferenceRow): string | null {
  if (!row.kinds || row.kinds.length === 0) return null;
  return row.kinds.map((kind) => MUTE_KIND_LABELS[kind]).join(', ');
}

/**
 * The landing's row: one member, their mutes and their blocks, and the
 * earliest end date over both. The order is by name and then member number
 * (N-12), never the API's order.
 */
export function groupPreferencesByMember(
  rows: readonly NotificationPreferenceRow[],
): MemberPreferenceGroup[] {
  const groups = new Map<string, MemberPreferenceGroup>();

  for (const row of rows) {
    const existing = groups.get(row.memberNo);
    const mutes = existing ? [...existing.mutes] : [];
    const blocks = existing ? [...existing.blocks] : [];
    if (row.kind === 'channel_block') blocks.push(row);
    else mutes.push(row);
    groups.set(row.memberNo, {
      memberNo: row.memberNo,
      displayName: row.displayName,
      gender: row.gender,
      age: row.age,
      mutes,
      blocks,
      nextToEnd: null,
    });
  }

  const ordered = [...groups.values()].map((group) => {
    const ends = [...group.mutes, ...group.blocks]
      .map((row) => row.expiresAt)
      .sort((left, right) => left.localeCompare(right));
    return { ...group, nextToEnd: ends[0] ?? null };
  });

  return ordered.sort((left, right) => {
    const byName = left.displayName.localeCompare(right.displayName);
    if (byName !== 0) return byName;
    return left.memberNo.localeCompare(right.memberNo);
  });
}

/**
 * The chip counts, over the **members** the unfiltered rows describe (N-12).
 * Mutes and Blocks may exceed All, because a member carrying both is counted
 * in each; the page states that beside the chips.
 */
export interface PreferenceClassCounts {
  readonly all: number;
  readonly mutes: number;
  readonly blocks: number;
}

export function preferenceClassCounts(
  groups: readonly MemberPreferenceGroup[],
): PreferenceClassCounts {
  return {
    all: groups.length,
    mutes: groups.filter((group) => group.mutes.length > 0).length,
    blocks: groups.filter((group) => group.blocks.length > 0).length,
  };
}

/** The class filter the chips offer. */
export type PreferenceClassFilter = 'all' | 'mutes' | 'blocks';

export const PREFERENCE_CLASS_FILTERS: readonly PreferenceClassFilter[] = [
  'all',
  'mutes',
  'blocks',
];

export const PREFERENCE_CLASS_FILTER_LABELS: Readonly<Record<PreferenceClassFilter, string>> = {
  all: 'All',
  mutes: 'Mutes',
  blocks: 'Blocks',
};

export function preferenceClassFilterLabel(filter: PreferenceClassFilter): string {
  return PREFERENCE_CLASS_FILTER_LABELS[filter];
}

/** The classes a member carries, for the chip filter. */
export function memberMatchesClass(
  group: MemberPreferenceGroup,
  filter: PreferenceClassFilter,
): boolean {
  if (filter === 'mutes') return group.mutes.length > 0;
  if (filter === 'blocks') return group.blocks.length > 0;
  return true;
}

/**
 * What the member's row covers: the first two scope or channel names, then
 * `+N` for the rest (N-12).
 */
export function preferenceCoversLabel(group: MemberPreferenceGroup): string {
  const names = [...group.mutes, ...group.blocks].map(preferenceScopeLabel);
  if (names.length === 0) return '—';
  const shown = names.slice(0, 2).join(', ');
  const rest = names.length - 2;
  return rest > 0 ? `${shown} +${rest}` : shown;
}

/**
 * The panel meta: the current page's members over the filtered members
 * (e.g. `10 of 13 in view`).
 */
export function mutesBlocksPanelMeta(shown: number, filtered: number): string {
  return `${shown} of ${filtered} in view`;
}

/** The pager's own line: `Page 1 of 2 · 10 per page`. */
export function mutesBlocksPagerMeta(page: number, pages: number, perPage: number): string {
  return `Page ${page} of ${pages} · ${perPage} per page`;
}

/** The members a page of the grid shows (N-12): ten members a page. */
export const MUTES_BLOCKS_PAGE_SIZE = 10;

/**
 * The detail's description line: how many live preferences the member
 * carries, and how they split.
 */
export function memberPreferencesSummary(group: MemberPreferenceGroup): string {
  const total = group.mutes.length + group.blocks.length;
  const parts = [`${total} live ${total === 1 ? 'preference' : 'preferences'}`];
  if (group.mutes.length > 0) {
    parts.push(`${group.mutes.length} ${group.mutes.length === 1 ? 'mute' : 'mutes'}`);
  }
  if (group.blocks.length > 0) {
    parts.push(`${group.blocks.length} channel ${group.blocks.length === 1 ? 'block' : 'blocks'}`);
  }
  return parts.join(' · ');
}
