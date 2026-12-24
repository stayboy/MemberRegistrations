import { Button, Dropdown, Field, Option, Text, Textarea } from '@fluentui/react-components';
import { AddRegular, DeleteRegular } from '@fluentui/react-icons';
import type { NotificationSlotKind } from '../../api/notification-templates';
import { smsCapViolation, smsSegments, ussdScreens } from '../../format/notification-counters';
import {
  WHATSAPP_PARAMETER_NAMES,
  whatsappParameterMap,
  whatsappParameterNames,
  whatsappParameterHint,
} from '../../format/notification-whatsapp';
import type { TextBody, WhatsappBody } from '../../format/notification-payloads';
import { useTemplateStyles } from './templates-styles';

/**
 * The **SMS** pane of the slot wizard's Content step (FR-57, FR-68, N-7).
 *
 * SMS is plain text: one field and a **live counter**. The counter shows the
 * measured count against the church's `sms_max_segments` and warns over it
 * (observe-first: template save does not refuse). While the defaults read is in
 * flight the pane shows neither the cap nor a warning - never a 0 fallback
 * (AC-64, 2026-12-19).
 */
export interface SmsContentPaneProps {
  readonly body: TextBody | null;
  readonly readOnly: boolean;
  /** The church's cap; absent while the defaults read is in flight. */
  readonly smsMaxSegments?: number;
  readonly onChange: (body: TextBody | null) => void;
}

export function SmsContentPane({ body, readOnly, smsMaxSegments, onChange }: SmsContentPaneProps) {
  const styles = useTemplateStyles();
  const text = body?.bodyText ?? '';
  const count = smsSegments(text);
  const cap = smsMaxSegments === undefined ? null : smsCapViolation(count.segments, smsMaxSegments);
  const capText =
    smsMaxSegments === undefined || cap === null
      ? ''
      : ` · the cap is ${smsMaxSegments}${cap.overCap ? ' · over the cap' : ''}`;

  return (
    <div className={styles.paneFields}>
      <Field label="Body" hint="Plain text. A variable is typed as {{name}}.">
        <Textarea
          value={text}
          readOnly={readOnly}
          rows={5}
          onChange={(_, data) => onChange({ bodyText: data.value })}
        />
      </Field>
      <Text size={200} className={styles.muted}>
        {`${count.length} characters · ${count.segments} segment${count.segments === 1 ? '' : 's'}${capText}`}
        {count.encoding === 'ucs2' ? ' · UCS-2' : ''}
        {' · SMS is plain text with a live counter.'}
      </Text>
    </div>
  );
}

/**
 * The **WhatsApp** pane of the slot wizard's Content step (FR-62, N-7).
 *
 * WhatsApp is a structured form over an approved template: the name comes
 * from the church's allowlist and the body carries **ordered parameters** -
 * the variable names the template's `{{1}}`, `{{2}}` … take, in order. Removing
 * one closes the gap, so the map the server reads is always `1..n` (FR-62).
 *
 * The pane is read-only while the slot inherits the kind's message: the first
 * slot of the kind sends these parameters, and the later slot sends the same
 * ones until it is given its own.
 *
 * The flier is the template's header image and belongs to the server; the
 * pane does not offer it (U1b-2).
 */
export interface WhatsappContentPaneProps {
  readonly body: WhatsappBody | null;
  readonly kind: NotificationSlotKind;
  /** The approved template names the church's defaults allow. */
  readonly allowlist: readonly string[];
  readonly readOnly: boolean;
  readonly onChange: (body: WhatsappBody | null) => void;
  /** Trigger content may name the closed trigger atoms beside the sixteen; default is the sixteen. */
  readonly parameterNames?: readonly string[];
  /** A trigger parameter that is allowed to exist in the draft but refused at save. */
  readonly refusedParameters?: readonly string[];
  readonly hint?: string;
}

export function WhatsappContentPane({
  body,
  kind,
  allowlist,
  readOnly,
  onChange,
  parameterNames = WHATSAPP_PARAMETER_NAMES,
  refusedParameters = [],
  hint,
}: WhatsappContentPaneProps) {
  const styles = useTemplateStyles();
  const templateName = body?.templateName ?? '';
  const names = whatsappParameterNames(body?.parameterMap ?? {});

  function update(next: { templateName?: string; names?: string[] }): void {
    onChange({
      templateName: next.templateName ?? templateName,
      parameterMap: whatsappParameterMap(next.names ?? names),
    });
  }

  function addParameter(): void {
    const unused = parameterNames.find((name) => !names.includes(name));
    if (!unused) return;
    update({ names: [...names, unused] });
  }

  function removeParameter(index: number): void {
    update({ names: names.filter((_, position) => position !== index) });
  }

  function changeParameter(index: number, name: string): void {
    const next = [...names];
    next[index] = name;
    update({ names: next });
  }

  return (
    <div className={styles.paneFields}>
      <Field
        label="Approved template name"
        hint="Chosen from the church's approved WhatsApp templates; a name outside the allowlist is refused."
      >
        <Dropdown
          aria-label="Approved template name"
          placeholder="Choose an approved template"
          value={templateName}
          disabled={readOnly}
          selectedOptions={templateName ? [templateName] : []}
          onOptionSelect={(_, data) => {
            if (!data.optionValue) return;
            update({ templateName: data.optionValue });
          }}
        >
          {allowlist.map((name) => (
            <Option key={name} value={name} text={name}>
              {name}
            </Option>
          ))}
        </Dropdown>
      </Field>

      <div className={styles.editorBlock}>
        <Text className={styles.paneLabel}>Ordered parameters</Text>
        <Text size={200} className={styles.muted}>
          {`${names.length} parameter${names.length === 1 ? '' : 's'} · ${hint ?? whatsappParameterHint(kind)}`}
        </Text>
        {names.length === 0 ? (
          <Text size={200} className={styles.muted}>
            No parameter yet. A template with no parameter cannot be sent.
          </Text>
        ) : (
          <ul className={styles.parameterList}>
            {names.map((name, index) => (
              <li key={`${index}-${name}`} className={styles.parameterRow}>
                <span className={styles.parameterSlot}>{index + 1}</span>
                <Dropdown
                  aria-label={`Parameter ${index + 1}`}
                  value={name}
                  disabled={readOnly}
                  selectedOptions={[name]}
                  onOptionSelect={(_, data) => {
                    if (!data.optionValue) return;
                    changeParameter(index, data.optionValue);
                  }}
                >
                  {parameterNames
                    .filter((candidate) => candidate === name || !names.includes(candidate))
                    .map((candidate) => (
                      <Option key={candidate} value={candidate} text={candidate}>
                        {candidate}
                      </Option>
                    ))}
                </Dropdown>
                {refusedParameters.includes(name) ? (
                  <Text size={200} className={styles.muted}>
                    refused — WhatsApp has no URL parameter
                  </Text>
                ) : null}
                <Button
                  size="small"
                  appearance="subtle"
                  icon={<DeleteRegular />}
                  aria-label={`Remove parameter ${index + 1}`}
                  disabled={readOnly}
                  onClick={() => removeParameter(index)}
                />
              </li>
            ))}
          </ul>
        )}
        <Button
          size="small"
          icon={<AddRegular />}
          disabled={readOnly || names.length >= parameterNames.length}
          onClick={addParameter}
        >
          Add a parameter
        </Button>
        <Text size={200} className={styles.muted}>
          A parameter that resolves empty refuses the revision, and there is no free text and no
          HTML: the channel&apos;s formatting lives in the approved template.
        </Text>
      </div>
    </div>
  );
}

/**
 * The **Inbox** pane of the slot wizard's Content step (FR-70, FR-84).
 *
 * The inbox is the member's readable copy: it inherits the slot's SMS body
 * unless the officer customises it, and it is written as a paginated USSD
 * screen (FR-57). The pane therefore shows the **source** it inherits from,
 * read-only, with a **Customise** affordance that copies it into an own body
 * the officer can edit.
 */
export interface InboxContentPaneProps {
  /** The slot's own inbox body, or null when it inherits the SMS one. */
  readonly body: TextBody | null;
  /** The SMS body the inbox inherits when it carries none of its own. */
  readonly source: TextBody | null;
  readonly readOnly: boolean;
  readonly onChange: (body: TextBody | null) => void;
}

export function InboxContentPane({ body, source, readOnly, onChange }: InboxContentPaneProps) {
  const styles = useTemplateStyles();
  const inherited = body === null;
  const text = inherited ? (source?.bodyText ?? '') : body.bodyText;
  const screens = ussdScreens(text);

  return (
    <div className={styles.paneFields}>
      <Field
        label={inherited ? "Source · the slot's SMS body" : 'Inbox body'}
        hint={
          inherited
            ? 'The inbox reads the SMS body until you customise it.'
            : 'The inbox carries this text instead of the SMS body.'
        }
      >
        <Textarea
          value={text}
          readOnly={readOnly || inherited}
          rows={4}
          onChange={(_, data) => onChange({ bodyText: data.value })}
        />
      </Field>
      <Text size={200} className={styles.muted}>
        {`${screens} screen${screens === 1 ? '' : 's'} · the inbox renders this body as a paginated USSD screen and writes the member's readable copy.`}
      </Text>
      {inherited ? (
        <div className={styles.paneActions}>
          <Button
            size="small"
            disabled={readOnly || !source}
            onClick={() => onChange({ bodyText: source?.bodyText ?? '' })}
          >
            Customise
          </Button>
        </div>
      ) : null}
    </div>
  );
}
