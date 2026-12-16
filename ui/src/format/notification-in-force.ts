import type { NotificationTemplateInForceRow } from '../api/notification-templates';

/**
 * How many plans hold each revision the template is frozen at (FR-82). The
 * editor reads the in-force list once and counts it once: the Revisions card's
 * `frozen by N plans` line and the page's plan line are the same read, so they
 * can never disagree.
 */
export interface InForceRevisionCount {
  /** The template revision a plan froze. */
  readonly revision: number;
  /** How many plans on the read hold that revision. */
  readonly count: number;
}

/** Newest frozen revision first; the rows of one page counted per revision. */
export function inForceCountsByRevision(
  rows: readonly NotificationTemplateInForceRow[],
): InForceRevisionCount[] {
  const counts = new Map<number, number>();
  for (const row of rows) counts.set(row.revision, (counts.get(row.revision) ?? 0) + 1);
  return [...counts.entries()]
    .sort(([left], [right]) => right - left)
    .map(([revision, count]) => ({ revision, count }));
}

function plansWord(count: number): string {
  return count === 1 ? '1 plan' : `${count} plans`;
}

/**
 * The Revisions card's head line: `frozen by 4 plans`. **Null** while the read
 * has not landed, after it failed, and when it holds nothing - a zero the page
 * cannot prove is never drawn, and a count that is not read is not a zero.
 */
export function frozenByLine(counts: readonly InForceRevisionCount[] | null): string | null {
  if (!counts) return null;
  const total = counts.reduce((sum, entry) => sum + entry.count, 0);
  return total === 0 ? null : `frozen by ${plansWord(total)}`;
}

/**
 * The plan line's frozen clause: `4 plans frozen: 3 at r7, 1 still at r6`. The
 * newest frozen revision leads and is named with its count; the plans still on
 * an older revision are named by that revision when all of them share one, and
 * as "earlier revisions" when they do not - a revision number names exactly
 * the plans it holds. Null when nothing is frozen, or nothing was read.
 */
export function frozenPlansLine(counts: readonly InForceRevisionCount[] | null): string | null {
  if (!counts || counts.length === 0) return null;
  const total = counts.reduce((sum, entry) => sum + entry.count, 0);
  if (total === 0) return null;

  const newest = counts[0]!;
  const older = total - newest.count;
  const line = `${plansWord(total)} frozen: ${newest.count} at r${newest.revision}`;
  if (older === 0) return line;

  const second = counts[1];
  return counts.length === 2 && second
    ? `${line}, ${second.count} still at r${second.revision}`
    : `${line}, ${older} still on earlier revisions`;
}
