import {
  Badge,
  Button,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Switch,
  Text,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useState } from 'react';
import {
  createNotificationSuppression,
  revokeNotificationSuppression,
  type NotificationPlanSlot,
  type NotificationSuppression,
  type NotificationSuppressionInput,
} from '../../api/notification-plans';
import { useSession } from '../../auth/SessionProvider';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { writeFailure } from '../../format/write-errors';
import {
  channelSuppression,
  liveSuppressions,
  sendChannelCards,
  suppressionAxisWord,
  suppressionValue,
} from '../../format/notification-plans';
import { AddControlDialog } from './AddControlDialog';
import { SendControlDialog } from './SendControlDialog';

const useStyles = makeStyles({
  panel: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalM}`,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  headFacts: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalS,
  },
  title: {
    fontWeight: tokens.fontWeightSemibold,
  },
  cards: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalS,
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalS}`,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  cardHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalXS,
  },
  cardLabel: {
    fontWeight: tokens.fontWeightSemibold,
  },
  count: {
    fontSize: tokens.fontSizeBase500,
    lineHeight: tokens.lineHeightBase500,
    fontWeight: tokens.fontWeightSemibold,
  },
  caption: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  suppressed: {
    color: tokens.colorPaletteMarigoldForeground1,
    fontSize: tokens.fontSizeBase200,
  },
  explain: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  controls: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  control: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    paddingTop: tokens.spacingVerticalS,
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  controlHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  controlTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    fontWeight: tokens.fontWeightSemibold,
  },
  note: {
    fontSize: tokens.fontSizeBase200,
  },
  meta: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

type Channel = 'email' | 'whatsapp' | 'sms';

/**
 * The Send controls panel (FR-90..FR-94, AC-92; the U4a amendment): the four
 * channel cards with a switch each - the inbox has none, it is not a delivery
 * channel - the live controls with their Revoke, and one Add control for the
 * kind, slot and channel axes.
 *
 * A switch never edits on its own. Toggling opens the confirmation (state 67's
 * grammar) and the suppression or revocation is written only on confirm; the
 * switch is controlled by the live suppressions, so Cancel - and a refusal -
 * leave it where the server says it is. Refetching the plan and the suppressions
 * after a write is the page's call (the `onChanged` seam).
 */
export function SendControlsPanel({
  eventId,
  suppressions,
  slots,
  counts,
  onChanged,
}: {
  readonly eventId: string;
  readonly suppressions: readonly NotificationSuppression[];
  /** The in-force revision's slots, for the slot axis; empty when none. */
  readonly slots: readonly NotificationPlanSlot[];
  readonly counts:
    | {
        readonly email: number;
        readonly whatsapp: number;
        readonly sms: number;
        readonly ussd: number;
      }
    | undefined;
  readonly onChanged: () => void | Promise<void>;
}) {
  const styles = useStyles();
  const { baseUrl, session } = useSession();
  const { formatInstant } = useDateTimeFormat();
  const token = session?.token ?? '';
  const live = liveSuppressions(suppressions);
  const cards = sendChannelCards(counts, suppressions);

  const [channelDialog, setChannelDialog] = useState<{
    readonly card: (typeof cards)[number];
    readonly suppress: boolean;
  } | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<NotificationSuppression | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function openChannel(card: (typeof cards)[number], checked: boolean): void {
    setError(null);
    setNote('');
    setChannelDialog({ card, suppress: !checked });
  }

  async function confirmChannel(): Promise<void> {
    if (!channelDialog) return;
    setBusy(true);
    setError(null);
    try {
      if (channelDialog.suppress) {
        const trimmed = note.trim();
        await createNotificationSuppression(baseUrl, token, eventId, {
          axis: 'channel',
          channel: channelDialog.card.channel as Channel,
          ...(trimmed.length > 0 ? { note: trimmed } : {}),
        });
      } else {
        // Switch-on ends the channel's live control; when a re-read says there
        // is none, there is nothing to revoke and the switch is already on.
        const liveControl = channelSuppression(suppressions, channelDialog.card.channel as Channel);
        if (liveControl) {
          await revokeNotificationSuppression(baseUrl, token, eventId, liveControl.id);
        }
      }
      setChannelDialog(null);
      setNote('');
      await onChanged();
    } catch (failure) {
      // The switch snaps back because it never left the server's state.
      const written = writeFailure(failure, 'The send control was refused');
      setError(`${written.title}. ${written.message}`);
      setChannelDialog(null);
    } finally {
      setBusy(false);
    }
  }

  async function confirmRevoke(): Promise<void> {
    if (!revokeTarget) return;
    setBusy(true);
    setError(null);
    try {
      await revokeNotificationSuppression(baseUrl, token, eventId, revokeTarget.id);
      setRevokeTarget(null);
      await onChanged();
    } catch (failure) {
      const written = writeFailure(failure, 'The control was not revoked');
      setError(`${written.title}. ${written.message}`);
      setRevokeTarget(null);
    } finally {
      setBusy(false);
    }
  }

  async function addControl(input: NotificationSuppressionInput): Promise<void> {
    setBusy(true);
    setAddError(null);
    try {
      await createNotificationSuppression(baseUrl, token, eventId, input);
      setAddOpen(false);
      await onChanged();
    } catch (failure) {
      const written = writeFailure(failure, 'The control was not added');
      setAddError(`${written.title}. ${written.message}`);
    } finally {
      setBusy(false);
    }
  }

  const channelTarget = channelDialog?.card.channel;
  const liveTarget =
    channelTarget && channelTarget !== 'inbox'
      ? channelSuppression(suppressions, channelTarget)
      : null;

  return (
    <section className={styles.panel} aria-label="Send controls">
      <div className={styles.head}>
        <div className={styles.headFacts}>
          <Text className={styles.title}>Send controls</Text>
          <Text size={200} className={styles.caption}>
            {live.length === 0 ? 'nothing suppressed' : `${live.length} live · not yet sent`}
          </Text>
        </div>
        <Button
          size="small"
          onClick={() => {
            setAddError(null);
            setAddOpen(true);
          }}
        >
          Add control
        </Button>
      </div>

      <div className={styles.cards}>
        {cards.map((card) => (
          <div key={card.channel} className={styles.card}>
            <div className={styles.cardHead}>
              <Text className={styles.cardLabel}>{card.label}</Text>
              {card.switchable ? (
                <Switch
                  aria-label={`${card.label} sends`}
                  checked={card.suppression === null}
                  onChange={(_, data) => {
                    openChannel(card, data.checked);
                  }}
                />
              ) : (
                <Text size={100} className={styles.caption}>
                  not a channel
                </Text>
              )}
            </div>
            <Text className={styles.count}>{card.count ?? '—'}</Text>
            <Text className={styles.caption}>
              {card.channel === 'inbox' ? 'copies always written' : 'recipients'}
            </Text>
            {card.suppression ? (
              <Text className={styles.suppressed}>suppressed · 0 will send</Text>
            ) : null}
          </div>
        ))}
      </div>

      <Text className={styles.explain}>
        A <b>channel</b> control skips that channel&apos;s deliveries and the inbox row is still
        written from the slot&apos;s SMS body; a <b>kind</b> or <b>slot</b> control stops the
        instance and its inbox row. Counts are <b>live</b> - read at fan-out and again at delivery -
        so they can fall without a revision.
      </Text>

      {live.length > 0 ? (
        <div className={styles.controls}>
          {live.map((suppression) => (
            <div key={suppression.id} className={styles.control}>
              <div className={styles.controlHead}>
                <span className={styles.controlTitle}>
                  {suppressionAxisWord(suppression)} · {suppressionValue(suppression)}
                  <Badge appearance="outline" size="small">
                    off
                  </Badge>
                </span>
                <Button
                  size="small"
                  onClick={() => {
                    setError(null);
                    setRevokeTarget(suppression);
                  }}
                >
                  Revoke
                </Button>
              </div>
              {suppression.note ? <Text className={styles.note}>“{suppression.note}”</Text> : null}
              <Text className={styles.meta}>
                {suppression.createdBy} · {formatInstant(suppression.createdAt)}
              </Text>
            </div>
          ))}
        </div>
      ) : null}

      {error ? (
        <MessageBar intent="error">
          <MessageBarBody>
            <MessageBarTitle>The send control did not change</MessageBarTitle>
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

      <SendControlDialog
        open={channelDialog !== null}
        title={
          channelDialog
            ? `${channelDialog.suppress ? 'Suppress' : 'Unsuppress'} ${channelWord(
                channelDialog.card.channel,
              )}?`
            : 'Send control'
        }
        effect={
          channelDialog
            ? channelDialog.suppress
              ? `Stops ${channelWord(channelDialog.card.channel)} on every date not yet sent; nothing already sent changes.`
              : `Sending resumes on every date not yet sent.${
                  liveTarget
                    ? ` This ends the live ${channelWord(channelDialog.card.channel)} control, set by ${liveTarget.createdBy} on ${formatInstant(liveTarget.createdAt)}.`
                    : ''
                }`
            : ''
        }
        confirmLabel={channelDialog?.suppress ? 'Suppress' : 'Unsuppress'}
        withNote={channelDialog?.suppress ?? false}
        note={note}
        pending={busy}
        onNoteChange={setNote}
        onCancel={() => {
          setChannelDialog(null);
          setNote('');
        }}
        onConfirm={() => {
          void confirmChannel();
        }}
      />

      <SendControlDialog
        open={revokeTarget !== null}
        title="Revoke this send control?"
        effect={
          revokeTarget
            ? `This ends the ${suppressionAxisWord(revokeTarget)} · ${suppressionValue(
                revokeTarget,
              )} control. Sending resumes on every date not yet sent; nothing already sent changes.`
            : 'Sending resumes on every date not yet sent; nothing already sent changes.'
        }
        confirmLabel="Revoke"
        withNote={false}
        note=""
        pending={busy}
        onNoteChange={() => {
          // A revoke carries no note on the wire.
        }}
        onCancel={() => {
          setRevokeTarget(null);
        }}
        onConfirm={() => {
          void confirmRevoke();
        }}
      />

      <AddControlDialog
        open={addOpen}
        slots={slots}
        pending={busy}
        error={addError}
        onCancel={() => {
          setAddOpen(false);
          setAddError(null);
        }}
        onSubmit={(input) => {
          void addControl(input);
        }}
      />
    </section>
  );
}

/** The channel as a sentence names it: email, WhatsApp, SMS. */
function channelWord(channel: string): string {
  switch (channel) {
    case 'email':
      return 'email';
    case 'whatsapp':
      return 'WhatsApp';
    case 'sms':
      return 'SMS';
    default:
      return channel;
  }
}
