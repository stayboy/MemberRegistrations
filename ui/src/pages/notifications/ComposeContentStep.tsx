import {
  Badge,
  Button,
  Dropdown,
  Field,
  Input,
  Option,
  Tab,
  TabList,
  Text,
  Textarea,
  makeStyles,
  shorthands,
  tokens,
} from '@fluentui/react-components';
import { AddRegular, DeleteRegular } from '@fluentui/react-icons';
import type { ReactNode } from 'react';
import type {
  NoticeSample,
  NotificationChangeAuthoredContent,
  NotificationChangeAuthoredWhatsapp,
} from '../../api/notification-change';
import type { NotificationChannel } from '../../api/notification-templates';
import type { NotificationSuppression } from '../../api/notification-plans';
import { ChannelRender } from '../../components/ChannelRender';
import { usePreviewStyles } from '../../components/template-preview-styles';
import {
  BODY_MAX_LENGTH,
  CHANNEL_STATE_WORDS,
  COMPOSE_PAGE_LABELS,
  COMPOSE_PAGE_ORDER,
  CONTENT_SUBHEAD,
  EMAIL_INHERITS_NOTE,
  NO_WHATSAPP_BINDING,
  NOTICE_WHATSAPP_PARAMETER_NAMES,
  SUBJECT_MAX_LENGTH,
  TAKEOVER_LABEL,
  TAKEOVER_LINE,
  WHATSAPP_SAMPLE_CAPTION,
  WRITES_NOTHING,
  inboxCounterText,
  smsCounterText,
  suppressionExplanation,
  suppressionLine,
  suppressedRenderNote,
  type ComposeChannelState,
} from '../../format/notification-compose';
import { whatsappParameterMap, whatsappParameterNames } from '../../format/notification-whatsapp';

const useStyles = makeStyles({
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalS,
  },
  headNote: {
    marginInlineStart: 'auto',
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  pagerRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  pagerTitle: {
    marginInlineStart: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  takeover: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  suppressed: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalS,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
  },
  bindingRows: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    fontSize: tokens.fontSizeBase300,
    color: tokens.colorNeutralForeground2,
  },
  bindingValue: {
    fontFamily: tokens.fontFamilyMonospace,
  },
  parameterList: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    listStyleType: 'none',
    margin: 0,
    padding: 0,
  },
  parameterRow: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  parameterSlot: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    minWidth: '18px',
  },
  error: {
    color: tokens.colorPaletteRedForeground1,
    fontSize: tokens.fontSizeBase200,
  },
  paneFoot: {
    display: 'flex',
    justifyContent: 'flex-start',
    paddingBlockStart: tokens.spacingVerticalS,
  },
  // The render block beneath the page's fields reuses the preview's own block
  // frame (preview.block) with the per-date head a notice states instead of
  // the preview's "Sample".
  renderNote: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

/** Each channel's state, the draft's authored overrides, and the sample to draw. */
export interface ComposeContentStepProps {
  readonly page: NotificationChannel;
  /** What the draft write rendered for this date, with the synthetic sample. */
  readonly sample: NoticeSample;
  /** The date, time and venue the render is for, already formatted and joined. */
  readonly dateLine: string;
  readonly states: Readonly<Record<NotificationChannel, ComposeChannelState>>;
  /** The live channel control behind an `off` page; the inbox never carries one. */
  readonly suppressions: Readonly<Record<NotificationChannel, NotificationSuppression | null>>;
  readonly content: NotificationChangeAuthoredContent;
  readonly whatsappAllowlist: readonly string[];
  /**
   * False for a draft written from scratch: `reason` is the one prose parameter
   * a notice adds, and with no sentence it resolves empty - refused by the
   * server - so the scratch picker never offers it.
   */
  readonly includeReasonParameter: boolean;
  /** The church's cap; absent while the defaults read is in flight, so no warning. */
  readonly smsMaxSegments?: number;
  readonly fieldErrors: {
    readonly body?: string;
    readonly subject?: string;
    readonly whatsapp?: string;
  };
  readonly busy: boolean;
  onPageChange(channel: NotificationChannel): void;
  /** The pane's own forward verb: compose, then walk (or enter Review on the last). */
  onNextChannel(): void;
  /** Take the shown channel over: copy its render into the draft's own words. */
  onTakeover(channel: NotificationChannel): void;
  onBodyChange(text: string): void;
  onSubjectChange(text: string): void;
  onEmailBodyChange(text: string): void;
  onWhatsappChange(binding: NotificationChangeAuthoredWhatsapp): void;
}

/**
 * The Content step (FR-83; drawings 56, 58): the **named channel pager** and the
 * four pages it walks.
 *
 * It is presentational: the composer owns the draft and the write, and this
 * component draws one page at a time - the channel's state marker, its fields
 * (or the takeover line while the reason still supplies it, or the suppressed
 * panel), and beneath them the **actual render for this date** from the draft
 * write's sample. The render is `ChannelRender`, the preview's own channel
 * renderer, so a notice and a preview never draw one message two ways.
 *
 * A page walks forward with its own **Next channel** control; the last one reads
 * *Next: Review and send*. The dialog foot keeps the step verbs - this is
 * pagination inside Content, never a second stepper (owner, 2026-12-05).
 */
export function ComposeContentStep({
  page,
  sample,
  dateLine,
  states,
  suppressions,
  content,
  whatsappAllowlist,
  includeReasonParameter,
  smsMaxSegments,
  fieldErrors,
  busy,
  onPageChange,
  onNextChannel,
  onTakeover,
  onBodyChange,
  onSubjectChange,
  onEmailBodyChange,
  onWhatsappChange,
}: ComposeContentStepProps) {
  const styles = useStyles();
  const preview = usePreviewStyles();
  const state = states[page];
  const suppression = suppressions[page];
  const last = page === COMPOSE_PAGE_ORDER[COMPOSE_PAGE_ORDER.length - 1];
  const nextChannel = COMPOSE_PAGE_ORDER[COMPOSE_PAGE_ORDER.indexOf(page) + 1] ?? null;
  const body = content.body ?? '';
  const subject = content.email?.subject ?? '';
  const emailBody = content.email?.body ?? '';
  const binding = content.whatsapp;
  const parameterNames = binding ? whatsappParameterNames(binding.parameterMap) : [];
  // `reason` is the notice's one prose parameter; from scratch there is no
  // sentence, so offering it would only compose a value the server refuses.
  const parameterOptions = includeReasonParameter
    ? NOTICE_WHATSAPP_PARAMETER_NAMES
    : NOTICE_WHATSAPP_PARAMETER_NAMES.filter((name) => name !== 'reason');

  const own = state === 'own';
  const suppressed = state === 'off';

  function updateBinding(template: string | undefined, names: string[] | undefined): void {
    onWhatsappChange({
      template: template ?? binding?.template ?? '',
      parameterMap: whatsappParameterMap(names ?? parameterNames),
    });
  }

  function addParameter(): void {
    const unused = parameterOptions.find((name) => !parameterNames.includes(name));
    if (!unused) return;
    updateBinding(undefined, [...parameterNames, unused]);
  }

  function removeParameter(index: number): void {
    updateBinding(
      undefined,
      parameterNames.filter((_, position) => position !== index),
    );
  }

  function changeParameter(index: number, name: string): void {
    const next = [...parameterNames];
    next[index] = name;
    updateBinding(undefined, next);
  }

  function renderCaption(): ReactNode {
    if (page === 'sms') {
      return (
        <Text className={preview.caption}>
          {smsCounterText(sample.sms.segments, smsMaxSegments)}
        </Text>
      );
    }
    if (page === 'ussd') {
      return (
        <Text className={preview.caption}>{inboxCounterText(sample.inbox.screens.length)}</Text>
      );
    }
    if (page === 'whatsapp') {
      return <Text className={preview.caption}>{WHATSAPP_SAMPLE_CAPTION}</Text>;
    }
    return null;
  }

  function renderChannel(): ReactNode {
    if (page === 'email') {
      return (
        <ChannelRender channel="email" body={sample.email.text} subject={sample.email.subject} />
      );
    }
    if (page === 'sms') {
      return <ChannelRender channel="sms" body={sample.sms.body} caption={renderCaption()} />;
    }
    if (page === 'ussd') {
      return (
        <ChannelRender
          channel="ussd"
          body={sample.inbox.body}
          screens={sample.inbox.screens}
          caption={renderCaption()}
        />
      );
    }
    if (!sample.whatsapp) {
      return <Text className={styles.renderNote}>{NO_WHATSAPP_BINDING}</Text>;
    }
    return (
      <ChannelRender
        channel="whatsapp"
        body={sample.whatsapp.parameters.join(' · ')}
        templateName={sample.whatsapp.template}
        parameters={sample.whatsapp.parameters}
        drawHeader={false}
        caption={renderCaption()}
      />
    );
  }

  return (
    <>
      <div className={styles.head}>
        <Text weight="semibold">What each channel sends</Text>
        <Text className={styles.headNote}>{CONTENT_SUBHEAD}</Text>
      </div>

      <div className={styles.pagerRow}>
        <TabList
          selectedValue={page}
          onTabSelect={(_, data) => onPageChange(data.value as NotificationChannel)}
          aria-label="Channel pages"
        >
          {COMPOSE_PAGE_ORDER.map((channel) => (
            <Tab key={channel} value={channel}>
              {COMPOSE_PAGE_LABELS[channel]}
            </Tab>
          ))}
        </TabList>
        <span className={styles.pagerTitle}>
          <Text weight="semibold">{COMPOSE_PAGE_LABELS[page]}</Text>
          <Badge
            appearance="tint"
            size="small"
            color={state === 'off' ? 'subtle' : state === 'own' ? 'informative' : 'success'}
          >
            {CHANNEL_STATE_WORDS[state]}
          </Badge>
        </span>
      </div>

      {state === 'ready' ? (
        <Text className={styles.takeover}>
          <Button size="small" appearance="transparent" onClick={() => onTakeover(page)}>
            {TAKEOVER_LABEL}
          </Button>{' '}
          {TAKEOVER_LINE}
        </Text>
      ) : null}

      {suppressed && suppression ? (
        <div className={styles.suppressed}>
          <Text weight="semibold">{suppressionLine(COMPOSE_PAGE_LABELS[page])}</Text>
          {suppression.note ? (
            <Text size={200} className={styles.renderNote}>
              &ldquo;{suppression.note}&rdquo;
            </Text>
          ) : null}
          <Text size={200} className={styles.renderNote}>
            {suppressionExplanation(page)}
          </Text>
        </div>
      ) : null}

      {!suppressed && page === 'sms' ? (
        own ? (
          <Field
            label="SMS body"
            hint="One body: the inbox sends it verbatim unless you take the inbox over."
          >
            <Textarea
              aria-label="SMS body"
              value={body}
              rows={5}
              maxLength={BODY_MAX_LENGTH}
              resize="vertical"
              onChange={(_, data) => onBodyChange(data.value)}
            />
          </Field>
        ) : null
      ) : null}
      {!suppressed && fieldErrors.body ? (
        <Text className={styles.error}>{fieldErrors.body}</Text>
      ) : null}

      {!suppressed && page === 'ussd' ? (
        own ? (
          <Field
            label="Inbox body"
            hint="The inbox shares the SMS body; editing it here changes SMS too."
          >
            <Textarea
              aria-label="Inbox body"
              value={body}
              rows={4}
              maxLength={BODY_MAX_LENGTH}
              resize="vertical"
              onChange={(_, data) => onBodyChange(data.value)}
            />
          </Field>
        ) : (
          <Text size={200} className={styles.renderNote}>
            The inbox reads the SMS body; its handset screens are drawn beneath.
          </Text>
        )
      ) : null}

      {!suppressed && page === 'email' ? (
        own ? (
          <>
            <Field
              label="Email subject"
              hint="Required; the reason's own subject until you take it over."
            >
              <Input
                aria-label="Email subject"
                value={subject}
                maxLength={SUBJECT_MAX_LENGTH}
                onChange={(_, data) => onSubjectChange(data.value)}
              />
            </Field>
            {fieldErrors.subject ? (
              <Text className={styles.error}>{fieldErrors.subject}</Text>
            ) : null}
            <Field label="Email body" hint="The shared body, or your own email text.">
              <Textarea
                aria-label="Email body"
                value={emailBody === '' ? body : emailBody}
                rows={4}
                maxLength={BODY_MAX_LENGTH}
                resize="vertical"
                onChange={(_, data) => onEmailBodyChange(data.value)}
              />
            </Field>
          </>
        ) : (
          <Text size={200} className={styles.renderNote}>
            {EMAIL_INHERITS_NOTE}
          </Text>
        )
      ) : null}

      {!suppressed && page === 'whatsapp' ? (
        own ? (
          <>
            <Field
              label="Approved template name"
              hint="Chosen from the church's approved WhatsApp templates; a name outside the allowlist is refused."
            >
              <Dropdown
                aria-label="WhatsApp template"
                placeholder="Choose an approved template"
                value={binding?.template ?? ''}
                selectedOptions={binding?.template ? [binding.template] : []}
                disabled={busy}
                onOptionSelect={(_, data) => {
                  if (!data.optionValue) return;
                  updateBinding(data.optionValue, undefined);
                }}
              >
                {whatsappAllowlist.map((name) => (
                  <Option key={name} value={name} text={name}>
                    {name}
                  </Option>
                ))}
              </Dropdown>
            </Field>

            <div>
              <Text weight="semibold">Ordered parameters</Text>
              <Text size={200} className={styles.renderNote}>
                {' '}
                {`${parameterNames.length} parameter${parameterNames.length === 1 ? '' : 's'} - each template slot takes one name, in order.`}
              </Text>
              <ul className={styles.parameterList} aria-label="WhatsApp parameters">
                {parameterNames.map((name, index) => (
                  <li key={`${index}-${name}`} className={styles.parameterRow}>
                    <span className={styles.parameterSlot}>{index + 1}</span>
                    <Dropdown
                      aria-label={`Parameter ${index + 1}`}
                      value={name}
                      disabled={busy}
                      selectedOptions={[name]}
                      onOptionSelect={(_, data) => {
                        if (!data.optionValue) return;
                        changeParameter(index, data.optionValue);
                      }}
                    >
                      {parameterOptions
                        .filter(
                          (candidate) => candidate === name || !parameterNames.includes(candidate),
                        )
                        .map((candidate) => (
                          <Option key={candidate} value={candidate} text={candidate}>
                            {candidate}
                          </Option>
                        ))}
                    </Dropdown>
                    <Button
                      size="small"
                      appearance="subtle"
                      icon={<DeleteRegular />}
                      aria-label={`Remove parameter ${index + 1}`}
                      disabled={busy}
                      onClick={() => removeParameter(index)}
                    />
                  </li>
                ))}
              </ul>
              <Button
                size="small"
                icon={<AddRegular />}
                disabled={busy || parameterNames.length >= parameterOptions.length}
                onClick={addParameter}
              >
                Add a parameter
              </Button>
              {fieldErrors.whatsapp ? (
                <Text className={styles.error}>{fieldErrors.whatsapp}</Text>
              ) : null}
            </div>
          </>
        ) : sample.whatsapp ? (
          <div className={styles.bindingRows}>
            <span>
              <b>Template</b>{' '}
              <span className={styles.bindingValue}>{sample.whatsapp.template}</span>
            </span>
            {sample.whatsapp.parameters.map((value, index) => (
              <span key={`${index}-${value.slice(0, 12)}`}>
                <b>Parameter {index + 1}</b> {value}
              </span>
            ))}
          </div>
        ) : (
          <Text size={200} className={styles.renderNote}>
            {NO_WHATSAPP_BINDING}
          </Text>
        )
      ) : null}

      <div className={preview.block}>
        <div className={preview.sampleHead}>
          <span className={preview.sampleLabel}>This date</span>
          <span>{dateLine}</span>
          <span className={preview.sampleWho}>{WRITES_NOTHING}</span>
        </div>
        {renderChannel()}
        {suppressed ? <Text className={preview.caption}>{suppressedRenderNote(page)}</Text> : null}
      </div>

      <div className={styles.paneFoot}>
        <Button appearance="transparent" onClick={onNextChannel} disabled={busy}>
          {last
            ? 'Next: Review and send'
            : `Next channel: ${COMPOSE_PAGE_LABELS[nextChannel ?? page]}`}
        </Button>
      </div>
    </>
  );
}
