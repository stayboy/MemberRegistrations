import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Dropdown,
  Field,
  Input,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Option,
  Text,
  Textarea,
  makeStyles,
  shorthands,
  tokens,
} from '@fluentui/react-components';
import {
  AddRegular,
  ArrowDownRegular,
  ArrowUpRegular,
  CheckmarkRegular,
  DeleteRegular,
  DismissRegular,
} from '@fluentui/react-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { isUnauthorized } from '../../api/errors';
import {
  createChangeReason,
  updateChangeReason,
  type NotificationChangeReason,
  type NotificationChangeReasonInput,
} from '../../api/notification-change';
import {
  getNotificationDefaults,
  whatsappTemplateAllowlist,
} from '../../api/notification-defaults';
import { useSession } from '../../auth/SessionProvider';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import {
  REASON_ABOUT_ORDER,
  REASON_EDITOR_COPY,
  REASON_PLACEHOLDER_TAGS,
  REASON_STEP_HINTS,
  REASON_STEP_LABELS,
  insertPlaceholderTag,
  interpolateReasonSample,
  reasonDraft,
  reasonDraftProblems,
  reasonEditorSteps,
  reasonEditorTitle,
  reasonEmailBodyText,
  reasonFieldStep,
  reasonInput,
  reasonParameterOptions,
  reasonProblemStep,
  reasonRefusalField,
  reasonRefusalMessage,
  reasonReviewLines,
  reasonToggleEmail,
  reasonToggleWhatsapp,
  type ReasonDraft,
  type ReasonDraftErrors,
  type ReasonEditorStep,
} from '../../format/notification-reason-editor';
import { reasonAboutLabel } from '../../format/notification-reasons';
import { ReasonEditorSample } from './ReasonEditorSample';

const useStyles = makeStyles({
  // The drawing's dialog: a rail beside the pane it opens, 720 px wide in the
  // mock and a little wider here for Fluent's field chrome.
  surface: {
    width: '800px',
    maxWidth: '96vw',
    maxHeight: '92vh',
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '420px',
    overflow: 'hidden',
  },
  layout: {
    display: 'grid',
    gridTemplateColumns: '204px minmax(0, 1fr)',
    gap: 0,
    flexGrow: 1,
    minHeight: 0,
  },
  rail: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    paddingInlineEnd: tokens.spacingHorizontalM,
    borderInlineEndWidth: tokens.strokeWidthThin,
    borderInlineEndStyle: 'solid',
    borderInlineEndColor: tokens.colorNeutralStroke2,
  },
  railStep: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: tokens.spacingHorizontalS,
    justifyContent: 'flex-start',
    textAlign: 'left',
    width: '100%',
    padding: tokens.spacingVerticalS,
  },
  railStepCurrent: {
    backgroundColor: tokens.colorNeutralBackground2,
  },
  // A step and the connector that leads to it, so the rail reads top to bottom.
  railStack: {
    display: 'flex',
    flexDirection: 'column',
  },
  bubble: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '22px',
    height: '22px',
    borderRadius: '11px',
    ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke1),
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
  bubbleCurrent: {
    ...shorthands.border(tokens.strokeWidthThick, 'solid', tokens.colorBrandStroke1),
    color: tokens.colorBrandForeground1,
    fontWeight: tokens.fontWeightSemibold,
  },
  bubbleDone: {
    ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorBrandStroke1),
    backgroundColor: tokens.colorBrandBackground,
    color: tokens.colorNeutralForegroundOnBrand,
  },
  railLabel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
    fontWeight: tokens.fontWeightSemibold,
  },
  railHint: {
    fontWeight: tokens.fontWeightRegular,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  connector: {
    width: '1px',
    height: '12px',
    marginInlineStart: '20px',
    backgroundColor: tokens.colorNeutralStroke2,
  },
  pane: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    paddingInlineStart: tokens.spacingHorizontalL,
    minWidth: 0,
    // The pane scrolls inside the dialog's own ceiling: a short screen keeps the
    // foot's verbs in view, and a tall one draws the whole step and its sample.
    maxHeight: 'calc(92vh - 170px)',
    overflowY: 'auto',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  note: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  error: {
    color: tokens.colorPaletteRedForeground1,
    fontSize: tokens.fontSizeBase200,
  },
  // The Reason step's channel row: the inheritance line, then the two toggles
  // that decide which steps exist (AC-105, amended 2026-12-17).
  channelRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
  },
  toggles: {
    display: 'inline-flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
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
    minWidth: 0,
  },
  parameterIndex: {
    minWidth: '18px',
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  parameterValue: {
    flexGrow: 1,
    minWidth: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  // The review's field lines, one per row: the label, then its value.
  reviewGrid: {
    display: 'grid',
    gridTemplateColumns: '132px minmax(0, 1fr)',
    rowGap: tokens.spacingVerticalXS,
    columnGap: tokens.spacingHorizontalS,
    fontSize: tokens.fontSizeBase300,
  },
  reviewLabel: {
    fontWeight: tokens.fontWeightSemibold,
  },
  reviewValue: {
    minWidth: 0,
    overflowWrap: 'anywhere',
  },
  // The review's two note blocks: what saving does, and what a retired row is.
  notice: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalS,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  banner: {
    flexShrink: 0,
  },
  // The two-group foot the composer draws (owner, 2026-12-16): Close at the
  // left edge, then the step verbs at the right.
  foot: {
    justifySelf: 'stretch',
    alignItems: 'center',
  },
  footSpacer: {
    flexGrow: 1,
  },
});

/** The field a palette writes into; each palette is scoped to its own field. */
type PaletteField = 'body' | 'subject' | 'emailBody';

export interface ReasonEditorDialogProps {
  readonly mode: 'new' | 'edit';
  /** The row an edit opened on; null for a create. */
  readonly reason: NotificationChangeReason | null;
  /** Closes the dialog; the page refetches the catalogue behind it. */
  onClose(): void;
}

/**
 * The reason editor (FR-83, AC-105; drawings 51–54, 75, 76): **one** dialog for
 * a create and an edit, a vertical rail whose steps exist only for the channels
 * the reason drafts, and a **fixed labelled sample** beneath the fields.
 *
 * - **Reason** is always first and **Review** always last; **Email** appears
 *   while *Also draft email* is ticked and **WhatsApp** while *Bind a WhatsApp
 *   template* is - unticking removes the step, saves nothing for that channel,
 *   and re-ticking starts it empty (AC-105, grill Q3).
 * - The palettes are **single-click insert buttons** scoped to their own field
 *   (owner, 2026-12-17): a click inserts `{{tag}}` at the caret in the body, the
 *   subject or the email body, and focus stays in that field.
 * - The previews are the fixed sample, rendered client-side; they call no server
 *   render, write nothing and carry no member's data (AC-105, grill Q4).
 * - The save enforces **no** segment cap: the counts are measured, never bounded
 *   (AC-105, corrected 2026-12-09).
 * - A **retired** reason edits on the same terms and stays retired: the PUT
 *   carries no `retiredAt`, and the dialog offers no un-retire verb (grill Q7).
 *
 * **The frame.** This dialog composes Fluent's own `Dialog` primitives rather
 * than `DialogShell`, for the reason the composer records (P-3): `DialogShell`'s
 * actions row is one right-flushed run and cannot place its close verb at the
 * left edge with a flexible spacer before the step verbs, which is the foot the
 * drawings draw. Fluent still owns focus, Escape and the ARIA wiring.
 */
export function ReasonEditorDialog({ mode, reason, onClose }: ReasonEditorDialogProps) {
  const styles = useStyles();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';

  const [draft, setDraft] = useState<ReasonDraft>(() => reasonDraft(reason));
  const [step, setStep] = useState<ReasonEditorStep>('reason');
  const [errors, setErrors] = useState<ReasonDraftErrors>({});
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const subjectRef = useRef<HTMLInputElement | null>(null);
  const emailBodyRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingCaret = useRef<{ field: PaletteField; caret: number } | null>(null);

  const defaultsQuery = useQuery({
    queryKey: ['notification-defaults', baseUrl],
    queryFn: ({ signal }) => getNotificationDefaults(baseUrl, token, signal),
    enabled: Boolean(token),
  });
  const allowlist = whatsappTemplateAllowlist(defaultsQuery.data);

  // The palette's click lands the caret inside the tag it inserted. A layout
  // effect runs after the value is committed, so the restored position is the
  // officer's own and never the field's start.
  useLayoutEffect(() => {
    const pending = pendingCaret.current;
    if (!pending) return;
    pendingCaret.current = null;
    const element =
      pending.field === 'body'
        ? bodyRef.current
        : pending.field === 'subject'
          ? subjectRef.current
          : emailBodyRef.current;
    if (!element) return;
    element.focus();
    element.setSelectionRange(pending.caret, pending.caret);
  });

  const save = useMutation({
    mutationFn: (input: NotificationChangeReasonInput) =>
      mode === 'edit' && reason
        ? updateChangeReason(baseUrl, token, reason.id, input)
        : createChangeReason(baseUrl, token, input),
    onSuccess: () => {
      setFailure(null);
      onClose();
    },
    onError: (error) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The reason could not be saved'));
      // A refusal that names its field marks it and lands the officer on the
      // step that draws it, so the banner is never the only answer (Q8).
      const field = reasonRefusalField(error);
      if (field) {
        setErrors((current) => ({ ...current, [field]: reasonRefusalMessage(field) }));
        setStep(reasonFieldStep(field));
      }
    },
  });

  const steps = reasonEditorSteps(draft);
  const at = Math.max(0, steps.indexOf(step));
  const current = steps[at] ?? 'reason';
  const onReview = current === 'review';
  const title = reasonEditorTitle(mode, reason);

  function patch(changes: Partial<ReasonDraft>): void {
    setDraft((value) => ({ ...value, ...changes }));
    setErrors((value) => {
      const touched = Object.keys(changes) as (keyof ReasonDraftErrors)[];
      if (!touched.some((key) => value[key] !== undefined)) return value;
      const next = { ...value };
      for (const key of touched) delete next[key];
      return next;
    });
  }

  function insertTag(field: PaletteField, tag: string): void {
    const element =
      field === 'body'
        ? bodyRef.current
        : field === 'subject'
          ? subjectRef.current
          : emailBodyRef.current;
    const text =
      field === 'body' ? draft.body : field === 'subject' ? draft.subject : draft.emailBody;
    const start = element?.selectionStart ?? text.length;
    const end = element?.selectionEnd ?? text.length;
    const insert = insertPlaceholderTag(text, tag, start, end);
    pendingCaret.current = { field, caret: insert.caret };
    patch(
      field === 'body'
        ? { body: insert.value }
        : field === 'subject'
          ? { subject: insert.value }
          : { emailBody: insert.value },
    );
  }

  function toggleEmail(drafted: boolean): void {
    setDraft((value) => reasonToggleEmail(value, drafted));
    setErrors({});
    if (!drafted && current === 'email') setStep('reason');
  }

  function toggleWhatsapp(bound: boolean): void {
    setDraft((value) => reasonToggleWhatsapp(value, bound));
    setErrors({});
    if (!bound && current === 'whatsapp') setStep('reason');
  }

  function submit(): void {
    const problems = reasonDraftProblems(draft);
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      setFailure(null);
      const target = reasonProblemStep(problems);
      if (target) setStep(target);
      return;
    }
    save.mutate(reasonInput(draft));
  }

  function moveParameter(index: number, offset: number): void {
    const to = index + offset;
    if (to < 0 || to >= draft.parameters.length) return;
    const next = [...draft.parameters];
    const moved = next[index]!;
    next[index] = next[to]!;
    next[to] = moved;
    patch({ parameters: next });
  }

  function addParameter(): void {
    const unused = reasonParameterOptions().find((name) => !draft.parameters.includes(name));
    if (!unused) return;
    patch({ parameters: [...draft.parameters, unused] });
  }

  function palette(field: PaletteField, where: string) {
    return (
      <div className={styles.field} role="group" aria-label={`Insert a placeholder in ${where}`}>
        <Text className={styles.note}>{`${REASON_EDITOR_COPY.paletteLabel}:`}</Text>
        <div className={styles.toggles}>
          {REASON_PLACEHOLDER_TAGS.map((tag) => (
            <Button
              key={tag}
              size="small"
              shape="circular"
              appearance="secondary"
              onClick={() => insertTag(field, tag)}
            >
              {`{{${tag}}}`}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  function reasonStep() {
    return (
      <>
        <Field label="Label" className={styles.field}>
          <Input
            aria-label="Label"
            value={draft.label}
            onChange={(_, data) => patch({ label: data.value })}
          />
        </Field>
        {errors.label ? <Text className={styles.error}>{errors.label}</Text> : null}

        <Field label="About" className={styles.field}>
          <Dropdown
            aria-label="About"
            placeholder="Choose what it is about"
            value={draft.about === '' ? '' : reasonAboutLabel(draft.about)}
            selectedOptions={draft.about === '' ? [] : [draft.about]}
            onOptionSelect={(_, data) => {
              if (!data.optionValue) return;
              patch({ about: data.optionValue as ReasonDraft['about'] });
            }}
          >
            {REASON_ABOUT_ORDER.map((about) => (
              <Option key={about} value={about} text={reasonAboutLabel(about)}>
                {reasonAboutLabel(about)}
              </Option>
            ))}
          </Dropdown>
        </Field>
        <Text className={styles.note}>{REASON_EDITOR_COPY.aboutNote}</Text>
        {errors.about ? <Text className={styles.error}>{errors.about}</Text> : null}

        <Field label="Body" className={styles.field}>
          <Textarea
            ref={bodyRef}
            aria-label="Body"
            value={draft.body}
            rows={3}
            resize="vertical"
            onChange={(_, data) => patch({ body: data.value })}
          />
        </Field>
        {palette('body', 'the body')}
        <Text className={styles.note}>{REASON_EDITOR_COPY.bodyNote}</Text>
        {errors.body ? <Text className={styles.error}>{errors.body}</Text> : null}

        <div className={styles.channelRow}>
          <Text size={200}>
            <strong>{REASON_EDITOR_COPY.inheritNote}</strong>
          </Text>
          <span className={styles.toggles}>
            <Checkbox
              label={REASON_EDITOR_COPY.emailToggle}
              checked={draft.emailDrafted}
              onChange={(_, data) => toggleEmail(data.checked === true)}
            />
            <Checkbox
              label={REASON_EDITOR_COPY.whatsappToggle}
              checked={draft.whatsappBound}
              onChange={(_, data) => toggleWhatsapp(data.checked === true)}
            />
          </span>
        </div>

        <ReasonEditorSample
          body={draft.body}
          subject={draft.subject}
          emailBody={reasonEmailBodyText(draft)}
          whatsapp={null}
          channels={['sms', 'inbox']}
          columns={2}
          smsMaxSegments={defaultsQuery.data?.smsMaxSegments}
        />
      </>
    );
  }

  function emailStep() {
    return (
      <>
        <Field label="Subject" className={styles.field}>
          <Input
            ref={subjectRef}
            aria-label="Subject"
            value={draft.subject}
            onChange={(_, data) => patch({ subject: data.value })}
          />
        </Field>
        {palette('subject', 'the subject')}
        {errors.subject ? <Text className={styles.error}>{errors.subject}</Text> : null}

        <div className={styles.field}>
          <Checkbox
            label={REASON_EDITOR_COPY.emailDeviation}
            checked={draft.ownsEmailBody}
            onChange={(_, data) => patch({ ownsEmailBody: data.checked === true })}
          />
          <Text className={styles.note}>{REASON_EDITOR_COPY.emailDeviationNote}</Text>
        </div>

        {draft.ownsEmailBody ? (
          <>
            <Field label="Email body" className={styles.field}>
              <Textarea
                ref={emailBodyRef}
                aria-label="Email body"
                value={draft.emailBody}
                rows={3}
                resize="vertical"
                onChange={(_, data) => patch({ emailBody: data.value })}
              />
            </Field>
            <div className={styles.toggles}>
              <Button
                size="small"
                appearance="transparent"
                onClick={() => patch({ emailBody: draft.body })}
              >
                {REASON_EDITOR_COPY.emailReset}
              </Button>
              <Text className={styles.note}>{REASON_EDITOR_COPY.emailBodyNote}</Text>
            </div>
            {palette('emailBody', 'the email body')}
            {errors.emailBody ? <Text className={styles.error}>{errors.emailBody}</Text> : null}
          </>
        ) : null}

        <ReasonEditorSample
          body={draft.body}
          subject={draft.subject}
          emailBody={reasonEmailBodyText(draft)}
          whatsapp={null}
          channels={['email']}
          smsMaxSegments={defaultsQuery.data?.smsMaxSegments}
        />
      </>
    );
  }

  function whatsappStep() {
    const options = reasonParameterOptions();
    return (
      <>
        <Field label="Template" className={styles.field}>
          <Dropdown
            aria-label="Template"
            placeholder="Choose an approved template"
            value={draft.template}
            selectedOptions={draft.template === '' ? [] : [draft.template]}
            disabled={defaultsQuery.isPending}
            onOptionSelect={(_, data) => {
              if (!data.optionValue) return;
              patch({ template: data.optionValue });
            }}
          >
            {allowlist.map((name) => (
              <Option key={name} value={name} text={name}>
                {name}
              </Option>
            ))}
          </Dropdown>
        </Field>
        {defaultsQuery.isError ? (
          <MessageBar intent="warning">
            <MessageBarBody>
              <MessageBarTitle>The approved templates could not be read</MessageBarTitle>
              An officer cannot bind a template until the read succeeds.
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button
                  size="small"
                  appearance="transparent"
                  onClick={() => void defaultsQuery.refetch()}
                >
                  Retry
                </Button>
              }
            />
          </MessageBar>
        ) : null}
        {errors.template ? <Text className={styles.error}>{errors.template}</Text> : null}

        <div className={styles.field}>
          <Text weight="semibold">Ordered parameters</Text>
          <Text size={200} className={styles.note}>
            {`${draft.parameters.length} parameter${draft.parameters.length === 1 ? '' : 's'} - each template slot takes one name, in order.`}
          </Text>
          <ul className={styles.parameterList} aria-label="WhatsApp parameters">
            {draft.parameters.map((name, index) => (
              <li key={`${name}-${index}`} className={styles.parameterRow}>
                <span className={styles.parameterIndex}>{index + 1}</span>
                <Dropdown
                  aria-label={`Parameter ${index + 1}`}
                  value={name}
                  selectedOptions={[name]}
                  onOptionSelect={(_, data) => {
                    if (!data.optionValue) return;
                    const next = [...draft.parameters];
                    next[index] = data.optionValue;
                    patch({ parameters: next });
                  }}
                >
                  {options
                    .filter(
                      (candidate) => candidate === name || !draft.parameters.includes(candidate),
                    )
                    .map((candidate) => (
                      <Option key={candidate} value={candidate} text={candidate}>
                        {candidate}
                      </Option>
                    ))}
                </Dropdown>
                <Text className={styles.parameterValue}>
                  {interpolateReasonSample(`{{${name}}}`)}
                </Text>
                <Button
                  size="small"
                  appearance="subtle"
                  icon={<ArrowUpRegular />}
                  aria-label={`Move parameter ${index + 1} up`}
                  disabled={index === 0}
                  onClick={() => moveParameter(index, -1)}
                />
                <Button
                  size="small"
                  appearance="subtle"
                  icon={<ArrowDownRegular />}
                  aria-label={`Move parameter ${index + 1} down`}
                  disabled={index === draft.parameters.length - 1}
                  onClick={() => moveParameter(index, 1)}
                />
                <Button
                  size="small"
                  appearance="subtle"
                  icon={<DeleteRegular />}
                  aria-label={`Remove parameter ${index + 1}`}
                  onClick={() =>
                    patch({
                      parameters: draft.parameters.filter((_, position) => position !== index),
                    })
                  }
                />
              </li>
            ))}
          </ul>
          <Button
            size="small"
            icon={<AddRegular />}
            disabled={draft.parameters.length >= options.length}
            onClick={addParameter}
          >
            Add a parameter
          </Button>
          {errors.parameters ? <Text className={styles.error}>{errors.parameters}</Text> : null}
          <Text className={styles.note}>{REASON_EDITOR_COPY.whatsappNote}</Text>
        </div>

        <ReasonEditorSample
          body={draft.body}
          subject={draft.subject}
          emailBody={reasonEmailBodyText(draft)}
          whatsapp={
            draft.whatsappBound ? { template: draft.template, parameters: draft.parameters } : null
          }
          channels={['whatsapp']}
          smsMaxSegments={defaultsQuery.data?.smsMaxSegments}
        />
      </>
    );
  }

  function reviewStep() {
    return (
      <>
        <div className={styles.reviewGrid}>
          {reasonReviewLines(draft).map((line) => (
            <Fragment key={line.label}>
              <Text className={styles.reviewLabel}>{line.label}</Text>
              <Text className={styles.reviewValue}>{line.value || '—'}</Text>
            </Fragment>
          ))}
        </div>

        <div className={styles.notice}>
          <Text weight="semibold">Saving does not send.</Text>
          <Text size={200}>{REASON_EDITOR_COPY.savingNote}</Text>
        </div>

        {mode === 'edit' ? (
          <Text className={styles.note}>{REASON_EDITOR_COPY.retiredNote}</Text>
        ) : null}

        <ReasonEditorSample
          body={draft.body}
          subject={draft.subject}
          emailBody={reasonEmailBodyText(draft)}
          whatsapp={
            draft.whatsappBound ? { template: draft.template, parameters: draft.parameters } : null
          }
          channels={[
            'sms',
            'inbox',
            ...(draft.emailDrafted ? (['email'] as const) : []),
            ...(draft.whatsappBound ? (['whatsapp'] as const) : []),
          ]}
          columns={2}
          smsMaxSegments={defaultsQuery.data?.smsMaxSegments}
        />
      </>
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !save.isPending) onClose();
      }}
    >
      <DialogSurface className={styles.surface} aria-label={title}>
        <DialogBody>
          <DialogTitle>{title}</DialogTitle>
          <DialogContent className={styles.body}>
            <div className={styles.layout}>
              <nav className={styles.rail} aria-label="Reason steps">
                {steps.map((entry, index) => {
                  const isCurrent = entry === current;
                  const done = index < at;
                  return (
                    <div key={entry} className={styles.railStack}>
                      {index > 0 ? <div className={styles.connector} aria-hidden="true" /> : null}
                      <Button
                        appearance="transparent"
                        className={
                          isCurrent
                            ? `${styles.railStep} ${styles.railStepCurrent}`
                            : styles.railStep
                        }
                        aria-current={isCurrent ? 'step' : undefined}
                        onClick={() => setStep(entry)}
                      >
                        <span
                          className={
                            isCurrent
                              ? `${styles.bubble} ${styles.bubbleCurrent}`
                              : done
                                ? `${styles.bubble} ${styles.bubbleDone}`
                                : styles.bubble
                          }
                          aria-hidden="true"
                        >
                          {done ? <CheckmarkRegular /> : index + 1}
                        </span>
                        <span className={styles.railLabel}>
                          {REASON_STEP_LABELS[entry]}
                          <span className={styles.railHint}>
                            {entry === 'email' && draft.ownsEmailBody
                              ? 'subject, own or inherited body'
                              : REASON_STEP_HINTS[entry]}
                          </span>
                        </span>
                      </Button>
                    </div>
                  );
                })}
              </nav>

              <div className={styles.pane}>
                {failure ? (
                  <MessageBar intent="error" className={styles.banner}>
                    <MessageBarBody>
                      <MessageBarTitle>{failure.title}</MessageBarTitle>
                      {failure.message}
                    </MessageBarBody>
                    <MessageBarActions
                      containerAction={
                        <Button
                          size="small"
                          appearance="transparent"
                          icon={<DismissRegular />}
                          aria-label="Dismiss"
                          onClick={() => setFailure(null)}
                        />
                      }
                    />
                  </MessageBar>
                ) : null}

                {current === 'reason'
                  ? reasonStep()
                  : current === 'email'
                    ? emailStep()
                    : current === 'whatsapp'
                      ? whatsappStep()
                      : reviewStep()}
              </div>
            </div>
          </DialogContent>
          <DialogActions className={styles.foot}>
            <Button appearance="secondary" onClick={onClose} disabled={save.isPending}>
              Close
            </Button>
            <span className={styles.footSpacer} />
            <Button
              appearance="secondary"
              disabled={at === 0 || save.isPending}
              onClick={() => setStep(steps[at - 1] ?? 'reason')}
            >
              Previous
            </Button>
            {onReview ? (
              <Button appearance="primary" onClick={submit} disabled={save.isPending}>
                {save.isPending
                  ? REASON_EDITOR_COPY.savePendingLabel
                  : REASON_EDITOR_COPY.saveLabel}
              </Button>
            ) : (
              <Button
                appearance="primary"
                disabled={save.isPending}
                onClick={() => setStep(steps[at + 1] ?? current)}
              >
                Next
              </Button>
            )}
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
