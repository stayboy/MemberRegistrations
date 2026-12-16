import {
  Badge,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  type BadgeProps,
} from '@fluentui/react-components';
import type {
  NotificationTemplateRevision,
  NotificationTemplateRevisionState,
} from '../../api/notification-templates';
import { frozenByLine, type InForceRevisionCount } from '../../format/notification-in-force';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { TemplateSaveFootnote } from './TemplateSaveFootnote';
import { useTemplateStyles } from './templates-styles';

type BadgeColor = NonNullable<BadgeProps['color']>;

function revisionColor(state: NotificationTemplateRevisionState): BadgeColor {
  if (state === 'ready') return 'success';
  if (state === 'superseded') return 'subtle';
  return 'informative';
}

function revisionDate(row: NotificationTemplateRevision): string {
  return row.publishedAt ?? row.updatedAt;
}

/** The stored summary's blocks: a section title and its `- ` lines. */
export interface StoredSummaryBlock {
  readonly title: string;
  readonly lines: readonly string[];
}

/**
 * Split the frozen summary text back into its sections (FR-87). The text is the
 * stored form: a title line followed by `- ` lines, blocks separated by a blank
 * line; a no-change summary is one line with no bullets and reads as a note.
 */
export function storedSummaryBlocks(text: string): {
  readonly blocks: readonly StoredSummaryBlock[];
  readonly note: string | null;
} {
  const parts = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  const blocks: StoredSummaryBlock[] = [];
  for (const part of parts) {
    const lines = part
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    const title = lines[0] ?? '';
    const bullets = lines
      .slice(1)
      .filter((line) => line.startsWith('- '))
      .map((line) => line.slice(2));
    if (bullets.length === 0 && lines.length === 1) {
      return { blocks: [], note: title };
    }
    blocks.push({ title, lines: bullets });
  }
  return { blocks, note: null };
}

/**
 * The compiled summary flattened to the one line the grid clips: each section's
 * title before its lines, sections and lines separated by a middot. It is the
 * Description the hover card explains in full (grill Q9 - the compiled
 * `publishSummary`, never a new per-revision field).
 */
function descriptionLine(summary: string): string {
  const { blocks, note } = storedSummaryBlocks(summary);
  if (note !== null) return note;
  return blocks
    .map((block) =>
      block.lines.length === 0
        ? block.title
        : block.lines.map((line) => `${block.title} - ${line}`).join(' · '),
    )
    .join(' · ');
}

function summaryHeading(previousRevision: number | null): string {
  return previousRevision === null
    ? 'What the first publish set'
    : `What changed since r${previousRevision}`;
}

export interface RevisionHistoryPanelProps {
  /** Every revision the read carried, newest first. */
  readonly revisions: readonly NotificationTemplateRevision[];
  readonly headRevision: NotificationTemplateRevision;
  /** The revision the plans offer until a newer one is published; marked `serving`. */
  readonly readyRevision: NotificationTemplateRevision | null;
  /**
   * The in-force read counted per revision, or **null** when it has not landed
   * or failed. Null draws no `frozen by` line: an unread count is not a zero.
   */
  readonly inForceCountByRevision: readonly InForceRevisionCount[] | null;
}

/**
 * Notifications → Templates → the editor's **Revisions** pane (FR-87; drawings
 * 39 and 39f). The rail could not carry this ledger at ~300 px, so it is a pane
 * of the editor's own strip: `Revision · State · Date · Reason`, newest first.
 *
 * The head revision is bold and carries its **instant**; every other row is
 * date-only, and the ready revision is marked `serving` - the revision new
 * plans adopt until it is superseded.
 *
 * The Reason column is the officer's reason clamped to one line, with the
 * compiled summary beneath it clipped to one line and opened by a **hover
 * card** (never a tooltip, never an expanded row - grill Q4). Fluent has no
 * `HoverCard` in the installed suite (the package is not published), so the
 * card is Fluent's `Popover` in its hover mode: `openOnHover` opens a raised
 * `PopoverSurface` on pointer enter and closes it on leave, and the trigger
 * keeps Fluent's button enhancement so a keyboard reaches it and
 * `aria-expanded` states whether it is open.
 */
export function RevisionHistoryPanel({
  revisions,
  headRevision,
  readyRevision,
  inForceCountByRevision,
}: RevisionHistoryPanelProps) {
  const styles = useTemplateStyles();
  const { formatInstant, formatInstantDate } = useDateTimeFormat();

  const rows = [...revisions].sort((left, right) => right.revision - left.revision);
  const frozen = frozenByLine(inForceCountByRevision);

  function previousPublishedFor(row: NotificationTemplateRevision): number | null {
    // A revision published before 0045 carries no reason: it still anchors the
    // heading, because the compiler diffed against that revision's content.
    const previous = revisions
      .filter((candidate) => candidate.revision < row.revision && candidate.publishedAt !== null)
      .sort((left, right) => right.revision - left.revision)[0];
    return previous?.revision ?? null;
  }

  return (
    <section className={styles.paneCard} aria-label="Revisions">
      <div className={styles.sectionHead}>
        <Text size={200} className={styles.muted}>
          {`${rows.length} ${rows.length === 1 ? 'revision' : 'revisions'} · newest first`}
        </Text>
        {frozen === null ? null : (
          <Text size={200} className={styles.muted}>
            {frozen}
          </Text>
        )}
      </div>

      <div className={styles.tableWrap}>
        <Table
          className={styles.revisionTable}
          size="small"
          aria-label="The template's revisions, newest first"
        >
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Revision</TableHeaderCell>
              <TableHeaderCell>State</TableHeaderCell>
              <TableHeaderCell>Date</TableHeaderCell>
              <TableHeaderCell>Reason</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const isHead = row.revision === headRevision.revision;
              const serving = readyRevision !== null && row.revision === readyRevision.revision;
              const summaryText = row.publishSummary;
              const parsed = summaryText === null ? null : storedSummaryBlocks(summaryText);

              return (
                <TableRow
                  key={row.revision}
                  className={isHead ? styles.revisionHeadRow : undefined}
                >
                  <TableCell>
                    <Text className={styles.revisionNumber}>
                      {isHead ? <strong>{`r${row.revision}`}</strong> : `r${row.revision}`}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <span className={styles.revisionState}>
                      <Badge appearance="tint" size="small" color={revisionColor(row.state)}>
                        {row.state}
                      </Badge>
                      {serving ? (
                        <Text size={200} className={styles.muted}>
                          serving
                        </Text>
                      ) : null}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Text size={200} className={styles.revisionDate}>
                      {isHead
                        ? formatInstant(revisionDate(row))
                        : formatInstantDate(revisionDate(row))}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <div className={styles.revisionReasonCell}>
                      <Text size={200} block className={styles.revisionReasonClamp}>
                        {row.publishReason === null ? '-' : `\u201c${row.publishReason}\u201d`}
                      </Text>
                      {summaryText === null || parsed === null ? null : (
                        <Popover
                          openOnHover
                          withArrow
                          positioning={{ position: 'below', align: 'end' }}
                        >
                          <PopoverTrigger>
                            <span
                              className={styles.revisionDescriptionTrigger}
                              aria-label={`Why r${row.revision} changed`}
                            >
                              <Text size={200} block className={styles.revisionDescription}>
                                {descriptionLine(summaryText)}
                              </Text>
                            </span>
                          </PopoverTrigger>
                          <PopoverSurface className={styles.revisionCard}>
                            <div className={styles.revisionCardHead}>
                              <Text weight="semibold">
                                {summaryHeading(previousPublishedFor(row))}
                              </Text>
                              <Text size={200} className={styles.muted}>
                                {`frozen with r${row.revision}`}
                              </Text>
                            </div>
                            {parsed.note === null ? (
                              parsed.blocks.map((block) => (
                                <div key={block.title} className={styles.revisionCardBlock}>
                                  <Text size={200} className={styles.revisionCardTitle}>
                                    {block.title}
                                  </Text>
                                  {block.lines.map((line, index) => (
                                    <Text size={200} key={index}>
                                      {line}
                                    </Text>
                                  ))}
                                </div>
                              ))
                            ) : (
                              <Text size={200}>{parsed.note}</Text>
                            )}
                            {row.publishReason === null ? null : (
                              <div className={styles.revisionCardBlock}>
                                <Text size={200} className={styles.revisionCardTitle}>
                                  Why this revision?
                                </Text>
                                <Text size={200}>{row.publishReason}</Text>
                              </div>
                            )}
                          </PopoverSurface>
                        </Popover>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <TemplateSaveFootnote head={headRevision} />
    </section>
  );
}
