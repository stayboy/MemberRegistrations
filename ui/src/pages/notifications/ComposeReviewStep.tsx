import {
  Badge,
  Radio,
  RadioGroup,
  Text,
  makeStyles,
  shorthands,
  tokens,
} from '@fluentui/react-components';
import type { ReactNode } from 'react';
import type { NoticeSample } from '../../api/notification-change';
import type { NotificationChannel } from '../../api/notification-templates';
import type { NotificationSuppression } from '../../api/notification-plans';
import { ChannelRender } from '../../components/ChannelRender';
import { usePreviewStyles } from '../../components/template-preview-styles';
import {
  CHANNEL_STATE_WORDS,
  COMPOSE_PAGE_LABELS,
  COMPOSE_PAGE_ORDER,
  REVIEW_CAPTION,
  TIMING_NOW_LABEL,
  UNTOUCHED_LINE,
  WHATSAPP_SAMPLE_CAPTION,
  inboxCounterText,
  reviewCountsLine,
  smsCounterText,
  suppressedCountGrammar,
  timingWithPlanLabel,
  type ComposeChannelState,
  type ComposeTiming,
  type ReviewCounts,
  type WithPlanAvailability,
} from '../../format/notification-compose';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';

const useStyles = makeStyles({
  caption: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  renderList: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  renderBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  renderHead: {
    display: 'flex',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalS,
  },
  counts: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalS,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
  },
  countsLine: {
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  note: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  warning: {
    padding: tokens.spacingVerticalS,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorBrandBackground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  when: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
});

/** Every channel's state, the counts, and the timing the send carries. */
export interface ComposeReviewStepProps {
  /** The draft write's last render, with the synthetic sample recipient. */
  readonly sample: NoticeSample;
  /**
   * Every channel's state marker, so a taken-over channel reads `own` here as it
   * did on its Content page: review repeats the same marker, never a `ready`
   * the officer's own words did not earn (FR-83).
   */
  readonly states: Readonly<Record<NotificationChannel, ComposeChannelState>>;
  /** The plan's page-held reach read; null while it is still being read. */
  readonly counts: ReviewCounts | null;
  /** The live channel control behind an `off` channel; the inbox never has one. */
  readonly suppressions: Readonly<Record<NotificationChannel, NotificationSuppression | null>>;
  /** The reach warning above the counts, for a kind or plan reason. */
  readonly warning: string | null;
  /** The church's cap; absent while the defaults read is in flight, so no warning. */
  readonly smsMaxSegments?: number;
  readonly timing: ComposeTiming;
  readonly nextSendAt: string | null;
  readonly withPlan: WithPlanAvailability;
  onTimingChange(timing: ComposeTiming): void;
}

/**
 * **Review and send** (FR-83; drawings 57, 60): every channel's final render
 * read-only - the same `ChannelRender` the Content step draws, so the officer
 * approves what will actually be sent - then the reach warning, the counts (a
 * suppressed channel reading `0 - off` with its reason), the untouched line and
 * the timing.
 *
 * Presentational: the composer owns the draft, the read and the write; this step
 * only draws and reports the timing.
 */
export function ComposeReviewStep({
  sample,
  states,
  counts,
  suppressions,
  warning,
  smsMaxSegments,
  timing,
  nextSendAt,
  withPlan,
  onTimingChange,
}: ComposeReviewStepProps) {
  const styles = useStyles();
  const preview = usePreviewStyles();
  const format = useDateTimeFormat();
  const offChannels = COMPOSE_PAGE_ORDER.filter(
    (channel) => suppressions[channel] !== null,
  ) as readonly NotificationChannel[];

  function counterCaption(channel: NotificationChannel): string | null {
    if (channel === 'sms') return smsCounterText(sample.sms.segments, smsMaxSegments);
    if (channel === 'ussd') return inboxCounterText(sample.inbox.screens.length);
    if (channel === 'whatsapp') return sample.whatsapp ? WHATSAPP_SAMPLE_CAPTION : null;
    return null;
  }

  function renderFor(channel: NotificationChannel): ReactNode {
    const suppression = suppressions[channel];
    if (suppression) {
      // A suppressed channel sends nothing, so it states that rather than
      // drawing a body the officer might take for what goes out. Its reason is
      // named in the counts block below.
      return (
        <Text size={200} className={styles.note}>
          {`No message goes out on ${COMPOSE_PAGE_LABELS[channel]}: the channel is suppressed.`}
        </Text>
      );
    }
    if (channel === 'email') {
      return (
        <ChannelRender channel="email" body={sample.email.text} subject={sample.email.subject} />
      );
    }
    if (channel === 'sms') {
      return (
        <ChannelRender
          channel="sms"
          body={sample.sms.body}
          caption={<Text className={preview.caption}>{counterCaption('sms')}</Text>}
        />
      );
    }
    if (channel === 'ussd') {
      return (
        <ChannelRender
          channel="ussd"
          body={sample.inbox.body}
          screens={sample.inbox.screens}
          caption={<Text className={preview.caption}>{counterCaption('ussd')}</Text>}
        />
      );
    }
    if (!sample.whatsapp) {
      return (
        <Text size={200} className={styles.note}>
          No WhatsApp template is bound, so this notice will not send on WhatsApp.
        </Text>
      );
    }
    return (
      <ChannelRender
        channel="whatsapp"
        body={sample.whatsapp.parameters.join(' · ')}
        templateName={sample.whatsapp.template}
        parameters={sample.whatsapp.parameters}
        drawHeader={false}
        caption={<Text className={preview.caption}>{counterCaption('whatsapp')}</Text>}
      />
    );
  }

  return (
    <>
      <Text size={200} className={styles.caption}>
        {REVIEW_CAPTION}
      </Text>

      <div className={styles.renderList}>
        {COMPOSE_PAGE_ORDER.map((channel) => (
          <div key={channel} className={styles.renderBlock}>
            <div className={styles.renderHead}>
              <Text weight="semibold">{COMPOSE_PAGE_LABELS[channel]}</Text>
              <Badge
                appearance="tint"
                size="small"
                color={
                  states[channel] === 'off'
                    ? 'subtle'
                    : states[channel] === 'own'
                      ? 'informative'
                      : 'success'
                }
              >
                {CHANNEL_STATE_WORDS[states[channel]]}
              </Badge>
            </div>
            {renderFor(channel)}
          </div>
        ))}
      </div>

      {warning ? <div className={styles.warning}>{warning}</div> : null}

      <div className={styles.counts}>
        {counts ? (
          <Text className={styles.countsLine}>{reviewCountsLine(counts, offChannels)}</Text>
        ) : (
          <Text size={200} className={styles.note}>
            The counts are not available yet.
          </Text>
        )}
        {offChannels.map((channel) => {
          const suppression = suppressions[channel];
          if (!suppression) return null;
          return (
            <Text key={channel} size={200} className={styles.note}>
              {`${COMPOSE_PAGE_LABELS[channel]} is off for this event - ${
                suppression.note ? `“${suppression.note}”` : 'no reason recorded'
              }`}
            </Text>
          );
        })}
        {suppressedCountGrammar(offChannels) ? (
          <Text size={200} className={styles.note}>
            {suppressedCountGrammar(offChannels)}
          </Text>
        ) : null}
        <Text size={200}>{UNTOUCHED_LINE}</Text>
      </div>

      <div className={styles.when}>
        <Text weight="semibold">When</Text>
        <RadioGroup
          aria-label="When"
          value={timing}
          onChange={(_, data) => onTimingChange(data.value as ComposeTiming)}
        >
          <Radio value="now" label={TIMING_NOW_LABEL} />
          <Radio
            value="with_plan"
            disabled={!withPlan.available}
            label={
              nextSendAt
                ? timingWithPlanLabel(format.formatInstant(nextSendAt))
                : 'Send with the plan'
            }
          />
        </RadioGroup>
        {!withPlan.available && withPlan.reason ? (
          <Text size={200} className={styles.note}>
            {withPlan.reason}
          </Text>
        ) : null}
      </div>
    </>
  );
}
