import {
  Button,
  Checkbox,
  Link,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Text,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useState } from 'react';
import {
  getPlanDesignReach,
  markPlanDesignNone,
  removePlanDesign,
} from '../../api/notification-plan-tabs';
import type { NotificationPlan, NotificationPlanDesign } from '../../api/notification-plans';
import { useSession } from '../../auth/SessionProvider';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import {
  defaultPoster,
  designFacts,
  designThumbnailUrl,
  inheritingSlotLabels,
  posterSlotRows,
  posterSummary,
  type PosterSlotRow,
} from '../../format/notification-plan-tabs';
import { writeFailure } from '../../format/write-errors';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { DesignConfirmDialog } from './DesignConfirmDialog';
import { DesignUploadDialog, type DesignTarget } from './DesignUploadDialog';

const useStyles = makeStyles({
  body: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) 220px',
    gap: tokens.spacingHorizontalL,
    alignItems: 'start',
  },
  rows: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
  },
  row: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    paddingBlock: tokens.spacingVerticalM,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  rowTop: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
  },
  rowText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
  },
  rowName: {
    fontWeight: tokens.fontWeightSemibold,
  },
  descriptor: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  rowControls: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
  },
  thumbnail: {
    width: '112px',
    height: '63px',
    objectFit: 'cover',
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground3,
  },
  noPoster: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '112px',
    height: '63px',
    textAlign: 'center',
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} dashed ${tokens.colorNeutralStroke1}`,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
    lineHeight: tokens.lineHeightBase100,
  },
  defaultPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    position: 'sticky',
    top: tokens.spacingVerticalL,
    padding: tokens.spacingHorizontalM,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  defaultHead: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  facts: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  defaultThumb: {
    width: '100%',
    height: '112px',
    objectFit: 'cover',
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  footnote: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacingVerticalS,
    minHeight: '160px',
    padding: tokens.spacingVerticalXXL,
    textAlign: 'center',
  },
});

type Confirm =
  | { readonly kind: 'slot-none'; readonly row: PosterSlotRow; readonly reach: number | undefined }
  | {
      readonly kind: 'slot-remove';
      readonly row: PosterSlotRow;
      readonly reach: number | undefined;
    }
  | { readonly kind: 'default-remove'; readonly reach: number | undefined };

/**
 * The Poster designs tab (AC-92, states 62-64): the plan's own design set, the
 * page's one authoring exception. A default panel sits beside the slot grid;
 * each slot either inherits that default or holds its own, and unticking Inherit
 * writes the explicit-none marker so the slot sends text-only on every date.
 *
 * Only a write that takes a poster away from future sends confirms - untick
 * under a default, a slot's own removal, a default's removal - and the reach
 * read states the ceiling. A tick (back to inheritance), an upload and a
 * replace never confirm. Every write answers the whole plan detail, so the tab
 * names the new revision from the response and refetches through `onChanged`.
 */
export function PosterDesignsTab({
  eventId,
  plan,
  onChanged,
}: {
  readonly eventId: string;
  readonly plan: NotificationPlan;
  readonly onChanged: () => void | Promise<void>;
}) {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();
  const { baseUrl, session } = useSession();
  const { formatInstant } = useDateTimeFormat();
  const token = session?.token ?? '';
  const [uploadTarget, setUploadTarget] = useState<DesignTarget | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const inForce = plan.status === 'in_force';
  const rows = posterSlotRows(plan);
  const summary = posterSummary(plan);
  const poster = defaultPoster(plan);
  const inheriting = inheritingSlotLabels(plan);

  function written(writtenPlan: NotificationPlan): void {
    setNotice(`Revision r${writtenPlan.revision} is in force.`);
    setError(null);
    void onChanged();
  }

  async function writeNone(key: string): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      written(await markPlanDesignNone(baseUrl, token, eventId, key));
    } catch (failure) {
      const refusal = writeFailure(failure, 'The poster change was refused');
      setError(`${refusal.title}. ${refusal.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function deleteKey(key: string): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      written(await removePlanDesign(baseUrl, token, eventId, key));
    } catch (failure) {
      const refusal = writeFailure(failure, 'The poster change was refused');
      setError(`${refusal.title}. ${refusal.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function reachFor(key: string): Promise<number | undefined> {
    try {
      const reach = await getPlanDesignReach(baseUrl, token, eventId, key);
      return reach.futureSendCount;
    } catch (failure) {
      const refusal = writeFailure(failure, 'The reach could not be read');
      setError(`${refusal.title}. ${refusal.message}`);
      return undefined;
    }
  }

  async function untick(row: PosterSlotRow): Promise<void> {
    // Unticking with no default takes nothing away from a send: it writes the
    // marker at once. Under a default it confirms only when the marker takes a
    // poster away from future sends (reach > 0); at reach 0 it writes directly.
    if (!poster) {
      await writeNone(row.key);
      return;
    }
    const reach = await reachFor(row.key);
    if (reach === undefined) return;
    if (reach > 0) {
      setConfirm({ kind: 'slot-none', row, reach });
    } else {
      await writeNone(row.key);
    }
  }

  async function removeOwn(row: PosterSlotRow): Promise<void> {
    const reach = await reachFor(row.key);
    if (reach !== undefined && reach > 0) {
      setConfirm({ kind: 'slot-remove', row, reach });
    } else if (reach === 0) {
      await writeNone(row.key);
    }
  }

  async function removeDefault(): Promise<void> {
    const reach = await reachFor('default');
    if (reach !== undefined && reach > 0) {
      setConfirm({ kind: 'default-remove', reach });
    } else if (reach === 0) {
      await deleteKey('default');
    }
  }

  function openUpload(target: DesignTarget): void {
    setError(null);
    setUploadTarget(target);
  }

  function slotTarget(row: PosterSlotRow): DesignTarget {
    const holdsOwn = row.resolution === 'own';
    return {
      key: row.key,
      title: holdsOwn ? `Replace ${row.label}'s poster` : `Upload a poster for ${row.label}`,
      head: holdsOwn
        ? `${row.label} holds its own poster.`
        : row.resolution === 'plan_default'
          ? `${row.label} inherits the default poster.`
          : row.resolution === 'explicit_none'
            ? `${row.label} is set to send without a poster.`
            : `${row.label} holds no poster.`,
    };
  }

  if (!inForce) {
    return (
      <section className={listStyles.panel} aria-label="Poster designs">
        <div className={listStyles.panelHead}>
          <Text className={listStyles.panelTitle}>Poster designs</Text>
        </div>
        <div className={styles.empty}>
          <Text className={listStyles.emptyTitle}>The plan must be revised first</Text>
          <Text size={200} className={listStyles.muted}>
            A poster set belongs to the revision in force; with none, this tab holds no controls.
          </Text>
        </div>
      </section>
    );
  }

  const confirmTitle =
    confirm?.kind === 'default-remove'
      ? 'Remove the default poster?'
      : confirm?.kind === 'slot-remove'
        ? `${confirm.row.label} · remove its poster?`
        : confirm?.kind === 'slot-none'
          ? `Send ${confirm.row.label} without a poster?`
          : '';
  const confirmEffect =
    confirm?.kind === 'default-remove'
      ? 'Every inheriting slot sends without one until you upload a new default.'
      : confirm?.kind === 'slot-remove'
        ? `The slot stops sending its own poster and sends without one on every date; the marker keeps it from inheriting the default.`
        : confirm?.kind === 'slot-none'
          ? `The slot stops inheriting the default poster and sends text only on every date, even after a default is uploaded.`
          : '';

  return (
    <section className={listStyles.panel} aria-label="Poster designs">
      <div className={listStyles.panelHead}>
        <Text className={listStyles.panelTitle}>Poster designs</Text>
        <Text size={200} className={listStyles.muted}>
          {summary.slots} slot{summary.slots === 1 ? '' : 's'} · {summary.own} own ·{' '}
          {summary.inheriting} inheriting · {summary.without} without a poster
        </Text>
      </div>

      {notice ? (
        <MessageBar intent="success">
          <MessageBarBody>
            <MessageBarTitle>{notice}</MessageBarTitle>
            The poster set moved with it; every slot&apos;s resolution is updated.
          </MessageBarBody>
          <MessageBarActions
            containerAction={
              <Button size="small" appearance="transparent" onClick={() => setNotice(null)}>
                Dismiss
              </Button>
            }
          />
        </MessageBar>
      ) : null}

      {error ? (
        <MessageBar intent="error">
          <MessageBarBody>
            <MessageBarTitle>The poster change did not complete</MessageBarTitle>
            {error}
          </MessageBarBody>
          <MessageBarActions
            containerAction={
              <Button size="small" appearance="transparent" onClick={() => setError(null)}>
                Dismiss
              </Button>
            }
          />
        </MessageBar>
      ) : null}

      <div className={styles.body}>
        <div className={styles.rows} aria-label="Slot posters">
          {rows.length === 0 ? (
            <div className={styles.empty}>
              <Text className={listStyles.emptyTitle}>No scheduled slot</Text>
              <Text size={200} className={listStyles.muted}>
                The revision in force schedules no slot to hold a poster.
              </Text>
            </div>
          ) : (
            rows.map((row) => (
              <div key={row.key || row.slot.slotId} className={styles.row}>
                <div className={styles.rowTop}>
                  <div className={styles.rowText}>
                    <Text className={styles.rowName}>{row.label}</Text>
                    <Text className={styles.descriptor}>{row.descriptor}</Text>
                  </div>
                  <PosterThumbnail
                    design={row.design}
                    baseUrl={baseUrl}
                    label={`${row.label} poster`}
                  />
                </div>
                <div className={styles.rowControls}>
                  <Checkbox
                    checked={row.inheritTicked}
                    disabled={row.inheritDisabled || busy || !row.key}
                    label="Inherit the default poster"
                    aria-label={`Inherit the default poster for ${row.label}`}
                    onChange={(_, data) => {
                      if (data.checked) {
                        void deleteKey(row.key);
                      } else {
                        void untick(row);
                      }
                    }}
                  />
                  <Button
                    size="small"
                    disabled={busy || !row.key}
                    aria-label={`${row.buttonLabel} for ${row.label}`}
                    onClick={() => {
                      openUpload(slotTarget(row));
                    }}
                  >
                    {row.buttonLabel}
                  </Button>
                  {row.canRemove ? (
                    <Link
                      as="button"
                      aria-label={`Remove poster from ${row.label}`}
                      onClick={() => {
                        void removeOwn(row);
                      }}
                    >
                      Remove poster
                    </Link>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>

        <aside className={styles.defaultPanel} aria-label="Default poster">
          <div className={styles.defaultHead}>
            <Text weight="semibold">Default poster</Text>
            <Text className={styles.facts}>
              {summary.inheriting === 0
                ? 'No slot inherits it'
                : `${summary.inheriting} slot${summary.inheriting === 1 ? '' : 's'} inherit${
                    summary.inheriting === 1 ? 's' : ''
                  } it`}
            </Text>
          </div>
          {poster ? (
            <>
              <PosterThumbnail design={poster} baseUrl={baseUrl} label="Default poster" />
              <Text className={styles.facts}>
                {designFacts(poster)}
                {poster.uploadedAt ? ` · ${formatInstant(poster.uploadedAt)}` : ''}
              </Text>
              <div className={styles.actions}>
                <Button
                  size="small"
                  disabled={busy}
                  onClick={() => {
                    openUpload({
                      key: 'default',
                      title: 'Replace the default poster',
                      head: 'Every slot that inherits sends this poster.',
                    });
                  }}
                >
                  Replace poster
                </Button>
                <Link
                  as="button"
                  onClick={() => {
                    void removeDefault();
                  }}
                >
                  Remove poster
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className={styles.noPoster}>no poster</div>
              <Text className={styles.facts}>
                No default poster yet — a slot that inherits sends without one until you upload it.
              </Text>
              <Button
                size="small"
                disabled={busy}
                onClick={() => {
                  openUpload({
                    key: 'default',
                    title: 'Upload a default poster',
                    head: 'No slot inherits a poster until a default is uploaded.',
                  });
                }}
              >
                Upload a default poster
              </Button>
            </>
          )}
        </aside>
      </div>

      <p className={styles.footnote}>
        A poster belongs to this plan, not to the template: the words are the template&apos;s, the
        images are the plan&apos;s (FR-22). A slot either inherits the Default poster or holds its
        own; with neither it sends without one. Unticking Inherit keeps this slot without a poster
        on every date, even after a default poster is uploaded. Each save writes the next plan
        revision in force and names it in one line. WebP, JPEG or PNG up to 2 MiB, stored as
        uploaded and never converted.
      </p>

      {uploadTarget ? (
        <DesignUploadDialog
          open
          eventId={eventId}
          plan={plan}
          target={uploadTarget}
          onClose={() => {
            setUploadTarget(null);
          }}
          onWritten={written}
        />
      ) : null}

      <DesignConfirmDialog
        open={confirm !== null}
        title={confirmTitle}
        effect={confirmEffect}
        reach={confirm?.reach}
        inheriting={confirm?.kind === 'default-remove' ? inheriting : []}
        confirmLabel={confirm?.kind === 'slot-none' ? 'Send without a poster' : 'Remove poster'}
        pending={busy}
        onCancel={() => {
          setConfirm(null);
        }}
        onConfirm={() => {
          if (!confirm) return;
          const target = confirm;
          setConfirm(null);
          if (target.kind === 'default-remove') {
            void deleteKey('default');
          } else {
            void writeNone(target.row.key);
          }
        }}
      />
    </section>
  );
}

/** The resolved poster thumbnail, or the dashed no-poster tile. */
function PosterThumbnail({
  design,
  baseUrl,
  label,
}: {
  readonly design: NotificationPlanDesign | null;
  readonly baseUrl: string;
  readonly label: string;
}) {
  const styles = useStyles();
  const url = designThumbnailUrl(baseUrl, design?.url);
  if (!url) {
    return (
      <div className={styles.noPoster} aria-label={`${label}: no poster, text only`}>
        no poster
        <br />
        text only
      </div>
    );
  }
  return <img className={styles.thumbnail} src={url} alt={label} />;
}
