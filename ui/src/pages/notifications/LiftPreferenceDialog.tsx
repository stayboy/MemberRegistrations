import {
  Field,
  MessageBar,
  MessageBarBody,
  Radio,
  RadioGroup,
  Textarea,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useState } from 'react';
import type {
  NotificationAuthorisationPair,
  NotificationAuthorisationVia,
  NotificationPreferenceRow,
} from '../../api/notification-preferences';
import { DialogShell } from '../../components/DialogShell';
import { preferenceScopeLabel } from '../../format/notification-preferences';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: '360px',
  },
  context: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalXS,
    margin: 0,
  },
  emphasized: {
    fontWeight: tokens.fontWeightSemibold,
  },
  plain: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
  radios: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalL,
  },
});

export interface LiftPreferenceDialogProps {
  readonly open: boolean;
  /** The live row being lifted; null while the dialog holds no target. */
  readonly row: NotificationPreferenceRow | null;
  /** The member's identity label, for the line beneath the title (N-12). */
  readonly memberLabel: string;
  readonly memberNo: string;
  /** The request's own state: pending disables both buttons. */
  readonly pending: boolean;
  /** An inline failure the dialog keeps open with (N-12, criterion 4). */
  readonly error: string | null;
  readonly onConfirm: (pair: NotificationAuthorisationPair) => void;
  readonly onClose: () => void;
}

/**
 * The officer's lift (N-12, FR-50; AC-54). The dialog is built on the shared
 * `DialogShell` and keeps its own draft: the authorisation method and the
 * reference the member gave.
 *
 * The method is **never preselected** (Grill round 2 Q8): a lift is asked for
 * in person or by phone, and the officer has to say which. The confirm stays
 * disabled until both the method and a non-empty reference are there.
 */
export function LiftPreferenceDialog({
  open,
  row,
  memberLabel,
  memberNo,
  pending,
  error,
  onConfirm,
  onClose,
}: LiftPreferenceDialogProps) {
  const styles = useStyles();
  const { formatInstantDate } = useDateTimeFormat();
  const [method, setMethod] = useState<NotificationAuthorisationVia | null>(null);
  const [reference, setReference] = useState('');
  const [previousOpen, setPreviousOpen] = useState(open);

  // A fresh target must not inherit the previous draft. Adjusting state during
  // render is React's documented alternative to a cascading effect for a prop
  // change.
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setMethod(null);
      setReference('');
    }
  }

  const trimmed = reference.trim();
  const ready = method !== null && trimmed.length > 0;
  const isBlock = row?.kind === 'channel_block';
  const scope = row ? preferenceScopeLabel(row) : '';
  const title = isBlock ? `Unblock ${scope}?` : `Unmute ${scope}?`;

  return (
    <DialogShell
      open={open}
      title={title}
      contentClassName={styles.body}
      pending={pending}
      confirmLabel={isBlock ? 'Unblock' : 'Unmute'}
      confirmDisabled={!ready}
      onCancel={onClose}
      onConfirm={() => {
        if (!method || trimmed.length === 0) return;
        onConfirm({ authorisedVia: method, reference: trimmed });
      }}
    >
      <p className={styles.context}>
        <span className={styles.emphasized}>{memberLabel}</span>
        <span aria-hidden="true">·</span>
        <span className={styles.emphasized}>{memberNo}</span>
        <span aria-hidden="true">·</span>
        <span className={styles.plain}>
          {`${isBlock ? 'blocked' : 'muted'} ${scope} until ${formatInstantDate(row?.expiresAt ?? null)}, set by the ${row?.source === 'admin' ? 'officer' : 'member'}.`}
        </span>
      </p>

      <Field label="Authorised via">
        <RadioGroup
          layout="horizontal"
          className={styles.radios}
          value={method ?? ''}
          onChange={(_, data) => setMethod(data.value as NotificationAuthorisationVia)}
        >
          <Radio value="in_person" label="In person" />
          <Radio value="phone" label="By phone" />
        </RadioGroup>
      </Field>

      <Field label="Reference">
        <Textarea
          value={reference}
          maxLength={300}
          resize="vertical"
          onChange={(_, data) => setReference(data.value)}
        />
      </Field>

      {error ? (
        <MessageBar intent="error" layout="multiline">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      ) : (
        <MessageBar intent="info" layout="multiline">
          <MessageBarBody>
            Their alerts resume after the end date. Lifting does not resend anything they missed.
          </MessageBarBody>
        </MessageBar>
      )}
    </DialogShell>
  );
}
