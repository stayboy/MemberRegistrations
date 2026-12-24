import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  Tab,
  TabList,
  Text,
} from '@fluentui/react-components';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Suspense, lazy, useState } from 'react';
import type {
  NotificationChannel,
  NotificationTemplateContent,
  NotificationTemplateDetail,
  NotificationTriggerKind,
} from '../../api/notification-templates';
import { previewNotificationTemplate } from '../../api/notification-templates';
import type { NotificationDefaults } from '../../api/notification-defaults';
import { whatsappTemplateAllowlist } from '../../api/notification-defaults';
import { useSession } from '../../auth/SessionProvider';
import {
  bodiesToPayloads,
  findInboxWithoutSms,
  readSlotBodies,
  type SlotBodies,
} from '../../format/notification-payloads';
import { WHATSAPP_PARAMETER_NAMES } from '../../format/notification-whatsapp';
import { TRIGGER_KIND_DESCRIPTIONS, TRIGGER_KIND_LABELS } from '../../format/notifications';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { InboxContentPane, SmsContentPane, WhatsappContentPane } from './SlotContentPanes';
import { TriggerKindPreview } from './TriggerKindPreview';
import { WizardStepRail } from './WizardStepRail';
import { useTemplateStyles } from './templates-styles';

const EmailContentPane = lazy(() =>
  import('../../components/EmailContentPane').then((module) => ({
    default: module.EmailContentPane,
  })),
);

const CHANNEL_LABELS: Readonly<Record<NotificationChannel, string>> = {
  email: 'Email',
  sms: 'SMS',
  whatsapp: 'WhatsApp',
  ussd: 'Inbox',
};

const CHANNEL_ORDER: readonly NotificationChannel[] = ['email', 'sms', 'whatsapp', 'ussd'];
const WHATSAPP_TRIGGER_PARAMETER_NAMES: readonly string[] = [
  ...WHATSAPP_PARAMETER_NAMES,
  'subActivityName',
  'mediaTitle',
  'mediaUrl',
];
const REFUSED_WHATSAPP_PARAMETERS: readonly string[] = ['mediaUrl'];

type TriggerWizardStep = 'message' | 'content' | 'preview';

/** The saved content with one trigger kind's payload replaced (or removed when empty). */
export function contentWithTriggerPayload(
  content: NotificationTemplateContent,
  kind: NotificationTriggerKind,
  payload: Record<string, unknown>,
): NotificationTemplateContent {
  const kinds: Record<string, Record<string, unknown>> = { ...content.kinds };
  if (Object.keys(payload).length === 0) delete kinds[kind];
  else kinds[kind] = payload;
  return { ...content, kinds };
}

export function triggerChannelNames(channel: NotificationChannel): string {
  return CHANNEL_LABELS[channel];
}

/**
 * The trigger-content wizard (event-occurrence-media Q14; mock 82): the shared
 * Message → Content → Preview vertical stepper with the four channel tabs in
 * Content, WhatsApp's `{{mediaUrl}}` refusal, and the single-kind sample on the
 * Preview step. The one write is still the whole-revision PUT with If-Match.
 */
export function TriggerContentDialog({
  templateId,
  detail,
  kind,
  initialChannel,
  defaults,
  onSave,
  onClose,
}: {
  readonly templateId: string;
  readonly detail: NotificationTemplateDetail;
  readonly kind: NotificationTriggerKind;
  readonly initialChannel: NotificationChannel;
  readonly defaults: NotificationDefaults | undefined;
  readonly onSave: (
    kind: NotificationTriggerKind,
    payload: Record<string, unknown>,
  ) => Promise<NotificationTemplateDetail>;
  readonly onClose: () => void;
}) {
  const styles = useTemplateStyles();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const [step, setStep] = useState<TriggerWizardStep>('content');
  const [channel, setChannel] = useState<NotificationChannel>(initialChannel);
  const [bodies, setBodies] = useState<SlotBodies>(() =>
    readSlotBodies(detail.headRevision.content.kinds[kind] ?? {}),
  );
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  const [saving, setSaving] = useState(false);

  const previewQuery = useQuery({
    queryKey: ['notification-template-preview', baseUrl, templateId, 'trigger-dialog'],
    queryFn: ({ signal }) => previewNotificationTemplate(baseUrl, token, templateId, { signal }),
    enabled: step === 'preview' && Boolean(token) && Boolean(templateId),
  });

  const payload = bodiesToPayloads(bodies);
  const whatsappRefused =
    bodies.whatsapp !== null &&
    Object.keys(bodies.whatsapp.parameterMap).some((name) =>
      REFUSED_WHATSAPP_PARAMETERS.includes(name),
    );
  const combined = contentWithTriggerPayload(detail.headRevision.content, kind, payload);
  const inboxOrphan = findInboxWithoutSms(combined);
  const validationMessage = whatsappRefused
    ? '{{mediaUrl}} is not allowed on WhatsApp. WhatsApp carries the title and the sub-activity name only — v1 has no URL-button template, so the link parameter is refused. Remove it, or put the link in the email, SMS or inbox body.'
    : inboxOrphan !== null
      ? 'The inbox body is the readable copy the member receives of the SMS body, so the two are written together.'
      : null;

  const description = TRIGGER_KIND_DESCRIPTIONS[kind];
  const previewBlocks = previewQuery.data?.triggers?.filter((block) => block.kind === kind) ?? [];

  async function save(): Promise<void> {
    if (saving || validationMessage !== null) return;
    setSaving(true);
    setFailure(null);
    try {
      await onSave(kind, payload);
      void queryClient.invalidateQueries({
        queryKey: ['notification-template-preview', baseUrl, templateId, 'trigger-dialog'],
      });
      setStep('preview');
    } catch (error) {
      setFailure(writeFailure(error, 'The trigger content could not be saved'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !saving) onClose();
      }}
    >
      <DialogSurface
        className={styles.wizardSurface}
        aria-label={`${TRIGGER_KIND_LABELS[kind]} · ${CHANNEL_LABELS[channel]}`}
      >
        <DialogBody>
          <DialogTitle>{`${TRIGGER_KIND_LABELS[kind]} · ${CHANNEL_LABELS[channel]}`}</DialogTitle>
          <DialogContent className={styles.wizardContent}>
            <div className={styles.wizardLayout}>
              <WizardStepRail
                label="Trigger content steps"
                steps={[
                  {
                    id: 'message',
                    number: 1,
                    label: 'Message',
                    hint: `${kind} · no slot`,
                    current: step === 'message',
                    done: step === 'content' || step === 'preview',
                    onSelect: () => setStep('message'),
                  },
                  {
                    id: 'content',
                    number: 2,
                    label: 'Content',
                    hint: `four channels · ${CHANNEL_LABELS[channel]}`,
                    current: step === 'content',
                    done: step === 'preview',
                    onSelect: () => setStep('content'),
                  },
                  {
                    id: 'preview',
                    number: 3,
                    label: 'Preview',
                    hint: 'the sample render',
                    current: step === 'preview',
                    onSelect: () => setStep('preview'),
                  },
                ]}
              />

              <div className={styles.wizardPane}>
                {step === 'message' ? (
                  <div className={styles.paneFields}>
                    <Field label="Fires when">
                      <Input readOnly value={`${description.firesWhen} — ${description.detail}`} />
                    </Field>
                    <Field label="Kind">
                      <Input readOnly value={`${TRIGGER_KIND_LABELS[kind]} (${kind})`} />
                    </Field>
                    <Field label="Schedule">
                      <Input
                        readOnly
                        value="No slot — trigger content carries no offset and no anchor"
                      />
                    </Field>
                    <Text size={200} className={styles.muted}>
                      A trigger kind is not a slot: it carries no row in the schedule, and its
                      condition is the whole of when it fires. Edit the four channel bodies on the
                      Content step.
                    </Text>
                  </div>
                ) : step === 'content' ? (
                  <div className={styles.paneFields}>
                    <Text size={200} className={styles.muted}>
                      {`Fires when ${description.firesWhen} — ${description.detail}.`}
                    </Text>
                    <TabList
                      selectedValue={channel}
                      onTabSelect={(_, data) => setChannel(data.value as NotificationChannel)}
                      aria-label="Trigger content channels"
                    >
                      {CHANNEL_ORDER.map((candidate) => (
                        <Tab key={candidate} value={candidate}>
                          {CHANNEL_LABELS[candidate]}
                        </Tab>
                      ))}
                    </TabList>

                    {validationMessage ? (
                      <MessageBar intent="error">
                        <MessageBarBody>
                          <MessageBarTitle>
                            {whatsappRefused
                              ? '{{mediaUrl}} is not allowed on WhatsApp'
                              : 'The inbox needs an SMS body beside it'}
                          </MessageBarTitle>
                          {validationMessage}
                        </MessageBarBody>
                      </MessageBar>
                    ) : null}

                    {failure ? (
                      <MessageBar intent="error">
                        <MessageBarBody>
                          <MessageBarTitle>{failure.title}</MessageBarTitle>
                          {failure.message}
                        </MessageBarBody>
                      </MessageBar>
                    ) : null}

                    {channel === 'email' ? (
                      <Suspense fallback={<Spinner size="tiny" label="Loading the email editor" />}>
                        <EmailContentPane
                          body={bodies.email}
                          readOnly={false}
                          onChange={(body) => setBodies((current) => ({ ...current, email: body }))}
                        />
                      </Suspense>
                    ) : null}
                    {channel === 'sms' ? (
                      <SmsContentPane
                        body={bodies.sms}
                        readOnly={false}
                        smsMaxSegments={defaults?.smsMaxSegments}
                        onChange={(body) => setBodies((current) => ({ ...current, sms: body }))}
                      />
                    ) : null}
                    {channel === 'whatsapp' ? (
                      <WhatsappContentPane
                        body={bodies.whatsapp}
                        kind="announce"
                        allowlist={whatsappTemplateAllowlist(defaults)}
                        readOnly={false}
                        parameterNames={WHATSAPP_TRIGGER_PARAMETER_NAMES}
                        refusedParameters={REFUSED_WHATSAPP_PARAMETERS}
                        hint="Every parameter must resolve; trigger content may name subActivityName and mediaTitle — mediaUrl is refused on WhatsApp."
                        onChange={(body) =>
                          setBodies((current) => ({ ...current, whatsapp: body }))
                        }
                      />
                    ) : null}
                    {channel === 'ussd' ? (
                      <InboxContentPane
                        body={bodies.ussd}
                        source={bodies.sms}
                        readOnly={false}
                        onChange={(body) => setBodies((current) => ({ ...current, ussd: body }))}
                      />
                    ) : null}
                  </div>
                ) : (
                  <div className={styles.paneFields}>
                    <Text size={200} className={styles.muted}>
                      One trigger kind at a time, on the four channels the revision carries, on one
                      labelled sample. It writes nothing, calls no provider and carries no
                      member&apos;s data.
                    </Text>
                    {previewQuery.isPending ? (
                      <Spinner size="tiny" label="Rendering the sample…" />
                    ) : previewQuery.isError ? (
                      <MessageBar intent="error">
                        <MessageBarBody>
                          <MessageBarTitle>
                            The trigger sample could not be rendered
                          </MessageBarTitle>
                          {previewQuery.error instanceof Error && previewQuery.error.message.trim()
                            ? previewQuery.error.message
                            : 'Check the API connection and try again.'}
                        </MessageBarBody>
                      </MessageBar>
                    ) : (
                      <TriggerKindPreview kind={kind} blocks={previewBlocks} />
                    )}
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
          <DialogActions className={styles.wizardFooter}>
            <Button appearance="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            {step !== 'message' ? (
              <Button
                appearance="secondary"
                onClick={() => {
                  setFailure(null);
                  setStep(step === 'preview' ? 'content' : 'message');
                }}
                disabled={saving}
              >
                Previous
              </Button>
            ) : null}
            {step === 'message' ? (
              <Button appearance="primary" onClick={() => setStep('content')} disabled={saving}>
                Next
              </Button>
            ) : null}
            {step === 'content' ? (
              <Button
                appearance="primary"
                onClick={() => void save()}
                disabled={saving || validationMessage !== null}
              >
                {saving ? 'Saving…' : 'Save'}
              </Button>
            ) : null}
            {step === 'preview' ? (
              <Button appearance="primary" onClick={onClose}>
                Close
              </Button>
            ) : null}
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
