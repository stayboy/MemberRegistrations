import {
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  Text,
} from '@fluentui/react-components';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
  previewOccurrenceTrigger,
  type TriggerKind,
  type TriggerPreview,
} from '../api/occurrence-media';
import type { WriteFailure } from '../format/write-errors';
import { useSession } from '../auth/SessionProvider';
import { useEventStyles } from './events-styles';

/**
 * Shared trigger-confirmation pieces for **Mark opened** and **Post live**
 * (event-occurrence-media Q14, Q22). Both dialogs read the server-computed
 * preview at the occurrence date, show counts only, and require the typed
 * acknowledgement when projected SMS reach exceeds the church threshold.
 */
export function useOccurrenceTriggerPreview(
  eventId: string,
  occurrenceId: string,
  kind: TriggerKind,
  enabled = true,
) {
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';
  return useQuery({
    queryKey: ['occurrence-trigger-preview', baseUrl, eventId, occurrenceId, kind],
    queryFn: ({ signal }) =>
      previewOccurrenceTrigger(baseUrl, token, eventId, occurrenceId, { kind }, signal),
    enabled: enabled && Boolean(token) && Boolean(eventId) && Boolean(occurrenceId),
  });
}

/** One server-computed reach line plus the per-channel counts, counts only. */
export function TriggerReachSummary({
  preview,
  context,
  noNoticeCopy,
  zeroNotice,
}: {
  readonly preview: TriggerPreview;
  /** The occurrence/date/venue line naming what is being confirmed. */
  readonly context: string;
  /** Copy shown when the preview says no trigger notice will send. */
  readonly noNoticeCopy?: ReactNode;
  /** Optional line replacing the zero-channel sentence. */
  readonly zeroNotice?: ReactNode;
}) {
  const styles = useEventStyles();
  const channels = preview.projected.channels;
  const inbox =
    preview.willNotify && preview.smsBodyPresent && !preview.smsSuppressed ? channels.sms : 0;
  const reach = preview.willNotify ? Math.max(channels.email, channels.whatsapp, channels.sms) : 0;

  return (
    <div className={styles.triggerBlock}>
      <Text size={200} className={styles.dialogHint}>
        {context}
      </Text>
      {preview.willNotify ? (
        <div className={styles.triggerReach}>
          <Text>
            <b>{`${reach} of ${preview.projected.recipients}`}</b>
            {" members of this event's audience at this date will be notified."}
          </Text>
          <Text className={styles.triggerChannels}>
            {`Email ${channels.email} · WhatsApp ${channels.whatsapp} · SMS ${channels.sms} · Inbox ${inbox} — counts only; no member list is shown.`}
          </Text>
        </div>
      ) : (
        <>
          <MessageBar intent="warning">
            <MessageBarBody>
              <MessageBarTitle>No trigger notice will send.</MessageBarTitle>
              {noNoticeCopy ?? preview.message}
            </MessageBarBody>
          </MessageBar>
          <Text className={styles.triggerChannels}>
            {zeroNotice ??
              'Email 0 · WhatsApp 0 · SMS 0 · Inbox 0 — the item is still visible to members at its link.'}
          </Text>
        </>
      )}
    </div>
  );
}

/** The typed acknowledgement: its label is the SMS reach the preview counted. */
export function TriggerAcknowledgementField({
  preview,
  value,
  onChange,
  invalid = false,
}: {
  readonly preview: TriggerPreview;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly invalid?: boolean;
}) {
  const styles = useEventStyles();
  if (!preview.acknowledgementRequired) return null;
  const label = `Type ${preview.smsReach} to confirm`;
  return (
    <div className={styles.triggerBlock}>
      <Field
        label={label}
        required
        validationState={invalid ? 'error' : 'none'}
        validationMessage={invalid ? `Type ${preview.smsReach} to confirm.` : undefined}
      >
        <Input
          aria-label={label}
          value={value}
          inputMode="numeric"
          onChange={(_, data) => onChange(data.value)}
        />
      </Field>
      <Text size={200} className={styles.dialogHint}>
        {`It's an arbitrary check that you've read the reach — the SMS count is above the ${preview.smsConfirmThreshold} this church confirms. Not a figure to work out.`}
      </Text>
    </div>
  );
}

/** Loading/error wrapper for a dialog's preview read. */
export function TriggerPreviewState({
  loading,
  error,
  children,
}: {
  readonly loading: boolean;
  readonly error: unknown;
  readonly children: ReactNode;
}) {
  const styles = useEventStyles();
  if (loading) return <Spinner size="tiny" label="Reading the projected reach…" />;
  if (error) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>
          <MessageBarTitle>The projected reach could not be read</MessageBarTitle>
          {error instanceof Error && error.message.trim()
            ? error.message
            : 'The trigger preview could not be read; nothing has been written.'}
        </MessageBarBody>
      </MessageBar>
    );
  }
  return <div className={styles.dialogBody}>{children}</div>;
}

export function TriggerFailureBanner({ failure }: { readonly failure: WriteFailure | null }) {
  if (!failure) return null;
  return (
    <MessageBar intent="error">
      <MessageBarBody>
        <MessageBarTitle>{failure.title}</MessageBarTitle>
        {failure.message}
      </MessageBarBody>
    </MessageBar>
  );
}
