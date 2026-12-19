import { Text, makeStyles, shorthands, tokens } from '@fluentui/react-components';
import type { ReactNode } from 'react';
import { ChannelRender } from '../../components/ChannelRender';
import { usePreviewStyles } from '../../components/template-preview-styles';
import { WRITES_NOTHING } from '../../format/notification-compose';
import { smsSegments, ussdScreenBodies } from '../../format/notification-counters';
import {
  REASON_EMAIL_FOOT,
  REASON_EMAIL_SIGNATURE,
  REASON_SAMPLE_HEAD,
  REASON_SAMPLE_LABEL,
  interpolateReasonSample,
  reasonInboxCaption,
  reasonSmsCaption,
} from '../../format/notification-reason-editor';

const useStyles = makeStyles({
  grid: {
    display: 'grid',
    gap: tokens.spacingHorizontalS,
  },
  gridOne: {
    gridTemplateColumns: 'minmax(0, 1fr)',
  },
  gridTwo: {
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
    alignItems: 'start',
  },
  item: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    minWidth: 0,
  },
  channel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
    fontWeight: tokens.fontWeightSemibold,
  },
  // The SMS render wears the drawing's own bubble; the message text itself is
  // `ChannelRender`'s, so the sample cannot drift from the sent body's render.
  // The caption stacks beneath the message, never inside its last line.
  bubble: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    maxWidth: '94%',
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    borderRadius: `10px 10px 10px 2px`,
    backgroundColor: tokens.colorBrandBackground2,
    ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
  },
  // The email card: the subject as the message's heading, the body, then the
  // signature and the shell's foot (drawing 52).
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalM,
    ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    minWidth: 0,
  },
  subject: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: tokens.lineHeightBase400,
  },
  body: {
    margin: 0,
    whiteSpace: 'pre-wrap',
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  signature: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  foot: {
    margin: 0,
    paddingBlockStart: tokens.spacingVerticalXS,
    borderTopWidth: tokens.strokeWidthThin,
    borderTopStyle: 'solid',
    borderTopColor: tokens.colorNeutralStroke2,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
  },
  empty: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  caption: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

/** The channels the sample can draw, in the order a step stacks them. */
export type ReasonSampleChannel = 'sms' | 'inbox' | 'email' | 'whatsapp';

export interface ReasonSampleWhatsapp {
  readonly template: string;
  readonly parameters: readonly string[];
}

export interface ReasonEditorSampleProps {
  /** The shared body, as the officer wrote it. */
  readonly body: string;
  /** The email subject, as the officer wrote it (only drawn with `email`). */
  readonly subject: string;
  /** The body the email renders: the officer's own, or the shared body. */
  readonly emailBody: string;
  readonly whatsapp: ReasonSampleWhatsapp | null;
  /** The channels this step stacks, top to bottom. */
  readonly channels: readonly ReasonSampleChannel[];
  readonly columns?: 1 | 2;
  /** The church's cap; absent while the defaults read is in flight (no warning). */
  readonly smsMaxSegments?: number;
}

/**
 * The reason editor's **fixed labelled sample** (AC-105; drawings 51–54, 75, 76).
 *
 * The editor holds no event, so every preview is rendered client-side through
 * the grill's fixed values: one sample sentence, "Sunday Service · Sun 29 Nov
 * 2026 · 09:00–11:00 · Auditorium", and "Sample recipient". It writes nothing and
 * carries no member's data - the sentence and the names are fixtures.
 *
 * The message bodies are `ChannelRender`'s, so a sample and a sent body are never
 * drawn two ways (AGENTS §15). The captions are the sample's **measured** counts;
 * the SMS count warns against `sms_max_segments` while the screen count claims no
 * cap (AC-105, FR-57 observe-first).
 */
export function ReasonEditorSample({
  body,
  subject,
  emailBody,
  whatsapp,
  channels,
  columns = 1,
  smsMaxSegments,
}: ReasonEditorSampleProps) {
  const styles = useStyles();
  const preview = usePreviewStyles();

  const bodyText = interpolateReasonSample(body);
  const emailText = interpolateReasonSample(emailBody);
  const subjectText = interpolateReasonSample(subject);
  const hasBody = body.trim().length > 0;
  const hasEmailText = emailBody.trim().length > 0;

  function renderSms(): ReactNode {
    if (!hasBody) {
      return <Text className={styles.empty}>Nothing to preview yet.</Text>;
    }
    return (
      <div className={styles.bubble}>
        <ChannelRender
          channel="sms"
          body={bodyText}
          caption={
            <Text className={styles.caption}>
              {reasonSmsCaption(smsSegments(bodyText).segments, smsMaxSegments)}
            </Text>
          }
        />
      </div>
    );
  }

  function renderInbox(): ReactNode {
    if (!hasBody) {
      return <Text className={styles.empty}>Nothing to preview yet.</Text>;
    }
    // The inbox sends the one body; its handset screens are the body paginated
    // at the adapter's budget, measured here because this sample has no server.
    const screens = ussdScreenBodies(bodyText);
    return (
      <ChannelRender
        channel="ussd"
        body={bodyText}
        screens={screens}
        caption={<Text className={styles.caption}>{reasonInboxCaption(screens.length)}</Text>}
      />
    );
  }

  function renderEmail(): ReactNode {
    return (
      <div className={styles.card}>
        {/* A heading inside the card, one level under the dialog's title. */}
        <h3 className={styles.subject}>{subjectText || 'The subject goes here.'}</h3>
        <p className={styles.body}>
          {hasEmailText ? emailText : 'The body goes here, under the subject.'}
        </p>
        <p className={styles.signature}>{REASON_EMAIL_SIGNATURE}</p>
        <p className={styles.foot}>{REASON_EMAIL_FOOT}</p>
      </div>
    );
  }

  function renderWhatsapp(): ReactNode {
    const parameters = (whatsapp?.parameters ?? []).map((name) =>
      interpolateReasonSample(`{{${name}}}`),
    );
    if (!whatsapp || parameters.length === 0) {
      return <Text className={styles.empty}>Nothing to preview yet.</Text>;
    }
    return (
      <ChannelRender
        channel="whatsapp"
        body={parameters.join(' · ')}
        templateName={whatsapp.template}
        parameters={parameters}
        drawHeader={false}
        caption={<Text className={styles.caption}>Sample recipient</Text>}
      />
    );
  }

  function renderFor(channel: ReasonSampleChannel): ReactNode {
    switch (channel) {
      case 'sms':
        return renderSms();
      case 'inbox':
        return renderInbox();
      case 'email':
        return renderEmail();
      default:
        return renderWhatsapp();
    }
  }

  const titles: Readonly<Record<ReasonSampleChannel, string>> = {
    sms: 'SMS',
    inbox: 'Inbox',
    email: 'Email',
    whatsapp: 'WhatsApp',
  };

  return (
    <div className={preview.block}>
      <div className={preview.sampleHead}>
        <span className={preview.sampleLabel}>{REASON_SAMPLE_LABEL}</span>
        <span>{REASON_SAMPLE_HEAD}</span>
        <span className={preview.sampleWho}>{WRITES_NOTHING}</span>
      </div>
      <div className={`${styles.grid} ${columns === 2 ? styles.gridTwo : styles.gridOne}`}>
        {channels.map((channel) => (
          <div key={channel} className={styles.item}>
            <Text className={styles.channel}>{titles[channel]}</Text>
            {renderFor(channel)}
          </div>
        ))}
      </div>
    </div>
  );
}
