import {
  Checkbox,
  Dropdown,
  Field,
  Label,
  MessageBar,
  MessageBarBody,
  Option,
  Radio,
  RadioGroup,
  Text,
  Textarea,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { listEventPeriods, listEvents } from '../../api/events';
import {
  NOTIFICATION_DELIVERY_CHANNELS,
  NOTIFICATION_MUTE_KINDS,
  createNotificationBlock,
  createNotificationMute,
  type NotificationDeliveryChannel,
  type NotificationMuteKind,
  type NotificationPreferenceRow,
} from '../../api/notification-preferences';
import { useSession } from '../../auth/SessionProvider';
import { DialogShell } from '../../components/DialogShell';
import { MemberPicker } from '../../components/MemberPicker';
import {
  BLOCK_CHANNEL_LABELS,
  DURATION_LABELS,
  MUTE_KIND_LABELS,
  preferenceScopeLabel,
  type PreferenceDuration,
} from '../../format/notification-preferences';
import { writeFailure } from '../../format/write-errors';

/**
 * The officer's create (N-12, FR-27, FR-28, FR-50; AC-107): **one** dialog,
 * with the member picker inline (never a second dialog), the what branch, the
 * duration, the block-only reason and the authorisation pair.
 *
 * The narrowing lives in the **event branch only** (Grill round 3): the
 * `Which alerts` checkboxes appear once an event is chosen, all four checked
 * is the whole event and sends no `kinds`, and none checked is refused inline
 * rather than submitted (FR-27). There is no occurrence control anywhere.
 */

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: '480px',
  },
  panel: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalL,
    ...{
      borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
      borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
      borderLeft: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
      borderRight: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  radios: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalL,
  },
  // A labelled group of controls: the label names the group, so no `Field`
  // hands one control id to several controls.
  group: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  error: {
    color: tokens.colorPaletteRedForeground1,
    fontSize: tokens.fontSizeBase200,
  },
  columns: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalXL,
  },
  checks: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalL,
  },
  note: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

/** The three durations the dialog offers, in the order it lists them. */
const DURATIONS: readonly PreferenceDuration[] = [30, 90, 365];

/** The kinds the dialog offers, in the order it lists them. */
const KIND_ORDER: readonly NotificationMuteKind[] = NOTIFICATION_MUTE_KINDS;

/** The three channels the dialog offers, in the order it lists them. */
const CHANNEL_ORDER: readonly NotificationDeliveryChannel[] = NOTIFICATION_DELIVERY_CHANNELS;

type WhatBranch = 'event' | 'period' | 'block';

/** A UTC calendar date `offsetDays` from today (the API's own date shape). */
function calendarDate(offsetDays: number): string {
  const base = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  return new Date(base + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

/** The kinds a checked set sends: all four is the whole event and sends none. */
function narrowingToSend(kinds: readonly NotificationMuteKind[]): NotificationMuteKind[] {
  return kinds.length === NOTIFICATION_MUTE_KINDS.length ? [] : [...kinds];
}

/** The kinds' checkboxes keep their canonical order, whatever the click order. */
function orderedKinds(kinds: readonly NotificationMuteKind[]): NotificationMuteKind[] {
  return KIND_ORDER.filter((kind) => kinds.includes(kind));
}

export interface AddPreferenceDialogProps {
  readonly open: boolean;
  /** The member the create is fixed to; null when the picker chooses one. */
  readonly fixedMemberNo: string | null;
  /** The fixed member's own label, shown where the picker would be. */
  readonly fixedMemberLabel: string | null;
  /** The page's loaded live rows: the replacement is named from these. */
  readonly liveRows: readonly NotificationPreferenceRow[];
  /** Called after a successful create, with the member it was made for. */
  readonly onCreated: (memberNo: string) => void;
  readonly onClose: () => void;
}

export function AddPreferenceDialog({
  open,
  fixedMemberNo,
  fixedMemberLabel,
  liveRows,
  onCreated,
  onClose,
}: AddPreferenceDialogProps) {
  const styles = useStyles();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';

  const [what, setWhat] = useState<WhatBranch>('event');
  const [memberNo, setMemberNo] = useState<string | null>(null);
  const [eventId, setEventId] = useState<string>('');
  const [periodId, setPeriodId] = useState<string>('');
  const [channel, setChannel] = useState<NotificationDeliveryChannel>('sms');
  const [duration, setDuration] = useState<PreferenceDuration | null>(null);
  const [kinds, setKinds] = useState<readonly NotificationMuteKind[]>([]);
  const [reason, setReason] = useState('');
  const [method, setMethod] = useState<'in_person' | 'phone' | null>(null);
  const [reference, setReference] = useState('');

  // The event branch reads the events within ±180 days of today; the period
  // branch reads the catalogue. Neither read happens while the dialog is shut.
  const eventsQuery = useQuery({
    queryKey: ['notification-mute-events', baseUrl],
    queryFn: ({ signal }) =>
      listEvents(baseUrl, token, {
        from: calendarDate(-180),
        to: calendarDate(180),
        limit: 100,
        signal,
      }),
    enabled: open && what === 'event' && Boolean(token),
  });

  const periodsQuery = useQuery({
    queryKey: ['notification-periods', baseUrl],
    queryFn: ({ signal }) => listEventPeriods(baseUrl, token, signal),
    enabled: open && what === 'period' && Boolean(token),
  });

  const events = useMemo(
    () => (eventsQuery.data ?? []).filter((event) => event.status !== 'archived'),
    [eventsQuery.data],
  );
  const periods = periodsQuery.data ?? [];

  // The member the create is for: the fixed one, or the picker's.
  const effectiveMemberNo = fixedMemberNo ?? memberNo;

  // The live row the create would replace, named from the page's loaded rows
  // (AC-107). A narrowed mute and a whole-event mute replace each other, so
  // the replacement is the same event's row whatever the narrowing is.
  const replacement = useMemo(() => {
    if (!effectiveMemberNo) return null;
    return (
      liveRows.find(
        (row) =>
          row.memberNo === effectiveMemberNo &&
          ((what === 'block' && row.kind === 'channel_block' && row.channel === channel) ||
            (what === 'event' && row.kind === 'event_mute' && row.scopeId === eventId) ||
            (what === 'period' && row.kind === 'period_mute' && row.scopeId === periodId)),
      ) ?? null
    );
  }, [effectiveMemberNo, liveRows, what, channel, eventId, periodId]);

  const create = useMutation({
    mutationFn: async () => {
      if (!effectiveMemberNo || duration === null || method === null) {
        throw new Error('The create is not ready.');
      }
      const pair = { authorisedVia: method, reference: reference.trim() };
      if (what === 'block') {
        return createNotificationBlock(baseUrl, token, effectiveMemberNo, {
          channel,
          durationDays: duration,
          ...(reason.trim() ? { reason: reason.trim() } : {}),
          ...pair,
        });
      }
      const narrowing = narrowingToSend(kinds);
      return createNotificationMute(baseUrl, token, effectiveMemberNo, {
        scopeType: what,
        scopeId: what === 'event' ? eventId : periodId,
        durationDays: duration,
        ...(narrowing.length > 0 ? { kinds: narrowing } : {}),
        ...pair,
      });
    },
    onSuccess: () => {
      if (effectiveMemberNo) onCreated(effectiveMemberNo);
    },
  });

  // Changing what clears the narrowing and the value it belonged to.
  function changeWhat(next: WhatBranch): void {
    setWhat(next);
    setKinds([]);
    setEventId('');
    setPeriodId('');
  }

  const kindsInvalid = what === 'event' && kinds.length === 0;
  const valueChosen =
    (what === 'event' && eventId.length > 0) ||
    (what === 'period' && periodId.length > 0) ||
    what === 'block';
  const ready =
    Boolean(effectiveMemberNo) &&
    valueChosen &&
    duration !== null &&
    method !== null &&
    reference.trim().length > 0 &&
    !kindsInvalid;

  const blockChannelLabel = BLOCK_CHANNEL_LABELS[channel];
  const standingBanner =
    what === 'block'
      ? `This stops ${blockChannelLabel} everywhere, including reminders for events they registered for. Inbox messages still arrive.`
      : 'Inbox messages still arrive; only deliveries stop.';

  const failure = create.isError
    ? writeFailure(create.error, 'The preference could not be saved')
    : null;

  return (
    <DialogShell
      open={open}
      title="New mute or block"
      contentClassName={styles.body}
      pending={create.isPending}
      confirmLabel={what === 'block' ? 'Set block' : 'Set mute'}
      confirmDisabled={!ready}
      onCancel={onClose}
      onConfirm={() => {
        if (!ready) return;
        create.mutate();
      }}
    >
      {replacement ? (
        <MessageBar intent="warning" layout="multiline">
          <MessageBarBody>
            {`Saving replaces the member's live ${replacement.kind === 'channel_block' ? 'block' : 'mute'} of ${preferenceScopeLabel(replacement)}. The old row is revoked, never deleted.`}
          </MessageBarBody>
        </MessageBar>
      ) : failure ? (
        <MessageBar intent="error" layout="multiline">
          <MessageBarBody>{`${failure.title}. ${failure.message}`}</MessageBarBody>
        </MessageBar>
      ) : (
        <MessageBar intent={what === 'block' ? 'warning' : 'info'} layout="multiline">
          <MessageBarBody>{standingBanner}</MessageBarBody>
        </MessageBar>
      )}

      {fixedMemberNo ? (
        <Field label="Member">
          <Text>{fixedMemberLabel ?? fixedMemberNo}</Text>
        </Field>
      ) : (
        <MemberPicker
          label="Member"
          value={memberNo}
          onChange={setMemberNo}
          hint="Search by name or member number."
        />
      )}

      <div className={styles.panel}>
        <div className={styles.group}>
          <Label id="add-preference-what">What</Label>
          <RadioGroup
            aria-labelledby="add-preference-what"
            layout="horizontal"
            className={styles.radios}
            value={what}
            onChange={(_, data) => changeWhat(data.value as WhatBranch)}
          >
            <Radio value="event" label="Mute an event" />
            <Radio value="period" label="Mute a period" />
            <Radio value="block" label="Block a channel" />
          </RadioGroup>
        </div>

        {what === 'event' ? (
          <>
            <Field label="Event">
              <Dropdown
                placeholder="Choose an event"
                value={events.find((event) => event.id === eventId)?.name ?? ''}
                selectedOptions={eventId ? [eventId] : []}
                onOptionSelect={(_, data) => setEventId(data.optionValue ?? '')}
              >
                {events.map((event) => (
                  <Option key={event.id} value={event.id} text={event.name}>
                    {event.name}
                  </Option>
                ))}
              </Dropdown>
            </Field>
            <div className={styles.group}>
              <Label id="add-preference-kinds">Which alerts</Label>
              {/*
                A group, not a `Field`: a Field hands its control id to every
                control beneath it, and four checkboxes sharing one id would
                break every checkbox's own label.
              */}
              <div className={styles.checks} role="group" aria-labelledby="add-preference-kinds">
                {KIND_ORDER.map((kind) => (
                  <Checkbox
                    key={kind}
                    label={MUTE_KIND_LABELS[kind]}
                    checked={kinds.includes(kind)}
                    onChange={(_, data) =>
                      setKinds((current) =>
                        orderedKinds(
                          data.checked
                            ? [...current, kind]
                            : current.filter((candidate) => candidate !== kind),
                        ),
                      )
                    }
                  />
                ))}
              </div>
              {kindsInvalid ? (
                <Text size={200} className={styles.error}>
                  Choose at least one alert to mute.
                </Text>
              ) : null}
            </div>
          </>
        ) : null}

        {what === 'period' ? (
          <Field label="Period">
            <Dropdown
              placeholder="Choose a period"
              value={periods.find((period) => period.id === periodId)?.name ?? ''}
              selectedOptions={periodId ? [periodId] : []}
              onOptionSelect={(_, data) => setPeriodId(data.optionValue ?? '')}
            >
              {periods.map((period) => (
                <Option key={period.id} value={period.id} text={period.name}>
                  {period.name}
                </Option>
              ))}
            </Dropdown>
          </Field>
        ) : null}

        {what === 'block' ? (
          <>
            <div className={styles.columns}>
              <div className={styles.group}>
                <Label id="add-preference-channel">Channel</Label>
                <RadioGroup
                  aria-labelledby="add-preference-channel"
                  layout="horizontal"
                  className={styles.radios}
                  value={channel}
                  onChange={(_, data) => setChannel(data.value as NotificationDeliveryChannel)}
                >
                  {CHANNEL_ORDER.map((candidate) => (
                    <Radio
                      key={candidate}
                      value={candidate}
                      label={BLOCK_CHANNEL_LABELS[candidate]}
                    />
                  ))}
                </RadioGroup>
              </div>
              <div className={styles.group}>
                <Label id="add-preference-block-duration">Duration</Label>
                <RadioGroup
                  aria-labelledby="add-preference-block-duration"
                  layout="horizontal"
                  className={styles.radios}
                  value={duration === null ? '' : String(duration)}
                  onChange={(_, data) => setDuration(Number(data.value) as PreferenceDuration)}
                >
                  {DURATIONS.map((candidate) => (
                    <Radio
                      key={candidate}
                      value={String(candidate)}
                      label={DURATION_LABELS[candidate]}
                    />
                  ))}
                </RadioGroup>
              </div>
            </div>
            <Field label="Reason — optional" hint="The member's own words are named in the notice.">
              <Textarea
                value={reason}
                maxLength={200}
                resize="vertical"
                onChange={(_, data) => setReason(data.value)}
              />
              <div className={styles.note}>
                <span />
                <span>{`${reason.length}/200`}</span>
              </div>
            </Field>
          </>
        ) : null}
      </div>

      {what === 'event' || what === 'period' ? (
        <div className={styles.group}>
          <Label id="add-preference-duration">Duration</Label>
          <RadioGroup
            aria-labelledby="add-preference-duration"
            layout="horizontal"
            className={styles.radios}
            value={duration === null ? '' : String(duration)}
            onChange={(_, data) => setDuration(Number(data.value) as PreferenceDuration)}
          >
            {DURATIONS.map((candidate) => (
              <Radio key={candidate} value={String(candidate)} label={DURATION_LABELS[candidate]} />
            ))}
          </RadioGroup>
        </div>
      ) : null}

      <div className={styles.group}>
        <Label id="add-preference-method">Authorised via</Label>
        <RadioGroup
          aria-labelledby="add-preference-method"
          layout="horizontal"
          className={styles.radios}
          value={method ?? ''}
          onChange={(_, data) => setMethod(data.value as 'in_person' | 'phone')}
        >
          <Radio value="in_person" label="In person" />
          <Radio value="phone" label="By phone" />
        </RadioGroup>
      </div>

      <Field label="Reference">
        <Textarea
          value={reference}
          maxLength={300}
          resize="vertical"
          onChange={(_, data) => setReference(data.value)}
        />
      </Field>
    </DialogShell>
  );
}
