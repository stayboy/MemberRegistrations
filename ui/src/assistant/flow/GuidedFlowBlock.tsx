import {
  Button,
  Dropdown,
  Field,
  Input,
  Option,
  Text,
  Textarea,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useState } from 'react';
import type { FlowDeclaration, FlowField, FlowStep } from '../flow/declarations';
import type { AssistantFlowState } from '../flow/engine';
import { hasReach } from '../flow/engine';

const useStyles = makeStyles({
  card: {
    display: 'flex',
    flexDirection: 'column',
    padding: tokens.spacingHorizontalM,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  head: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    marginBottom: tokens.spacingVerticalS,
  },
  progress: {
    fontSize: tokens.fontSizeBase100,
    fontWeight: tokens.fontWeightSemibold,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: tokens.colorNeutralForeground3,
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    marginTop: tokens.spacingVerticalS,
    flexWrap: 'wrap',
  },
  hint: {
    color: tokens.colorNeutralForeground3,
    marginTop: tokens.spacingVerticalS,
  },
  summary: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}`,
    margin: 0,
  },
  summaryLabel: {
    margin: 0,
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground3,
  },
  summaryValue: {
    margin: '1px 0 0',
    fontSize: tokens.fontSizeBase200,
  },
  open: {
    marginTop: tokens.spacingVerticalM,
    alignSelf: 'flex-start',
  },
});

/** One registry-declared field as the Fluent control its declaration names. */
function FlowFieldControl({
  field,
  value,
  error,
  onChange,
}: {
  field: FlowField;
  value: string;
  error?: string;
  onChange(value: string): void;
}) {
  if (field.control === 'gender' || field.control === 'select') {
    const selected = field.options?.find((option) => option.value === value);
    return (
      <Field
        label={field.label}
        required={field.required}
        hint={field.help}
        validationState={error ? 'error' : 'none'}
        validationMessage={error}
      >
        <Dropdown
          aria-label={field.label}
          value={selected?.label ?? (field.control === 'gender' ? 'Select gender' : '')}
          selectedOptions={value ? [value] : []}
          onOptionSelect={(_, data) => onChange(data.optionValue ?? '')}
        >
          {(field.options ?? []).map((option) => (
            <Option key={option.value} value={option.value}>
              {option.label}
            </Option>
          ))}
        </Dropdown>
      </Field>
    );
  }

  if (field.control === 'textarea') {
    return (
      <Field
        label={field.label}
        required={field.required}
        hint={field.help}
        validationState={error ? 'error' : 'none'}
        validationMessage={error}
      >
        <Textarea
          aria-label={field.label}
          value={value}
          rows={2}
          resize="vertical"
          onChange={(_, data) => onChange(data.value)}
        />
      </Field>
    );
  }

  const type = field.control === 'date' ? 'date' : field.control === 'contact' ? 'text' : 'text';
  return (
    <Field
      label={field.label}
      required={field.required}
      hint={field.help}
      validationState={error ? 'error' : 'none'}
      validationMessage={error}
    >
      <Input
        aria-label={field.label}
        type={type}
        value={value}
        placeholder={field.placeholder}
        onChange={(_, data) => onChange(data.value)}
      />
    </Field>
  );
}

/**
 * The generic guided-flow block (AC-23). It renders the declaration's steps as
 * cards of 3-4 related fields, labels above Fluent controls, inline validation
 * from the shared validators, Continue/Back/(Skip Contacts), and the completed
 * four-row summary with the typed `Open <Surface>` action.
 */
export function GuidedFlowBlock({
  flow,
  declaration,
  formatDate,
  onChange,
  onContinue,
  onBack,
  onEditAnswers,
  onRetry,
  onCancel,
  onOpen,
  openStatus = 'idle',
  openError,
}: {
  flow: AssistantFlowState;
  declaration: FlowDeclaration;
  formatDate(value: string): string;
  onChange(key: string, value: string): void;
  onContinue(): void;
  onBack(): void;
  onEditAnswers(): void;
  onRetry(): void;
  onCancel(): void;
  onOpen(): void;
  openStatus?: 'idle' | 'pending' | 'opened' | 'failed';
  openError?: string;
}) {
  const styles = useStyles();
  const [guardianVisible, setGuardianVisible] = useState(false);

  if (flow.status === 'cancelled') {
    // The provider clears the flow on cancel and writes the line once; this branch
    // only guards a stale state and never duplicates the message.
    return null;
  }

  if (flow.status === 'error') {
    return (
      <div className={styles.card} data-testid="assistant-flow-error">
        <Text weight="semibold" size={400}>
          The flow could not start
        </Text>
        <Text size={200}>Nothing was saved. Try again, or close the flow.</Text>
        <div className={styles.actions}>
          <Button appearance="primary" onClick={onRetry}>
            Retry
          </Button>
          <Button appearance="secondary" onClick={onCancel}>
            Close
          </Button>
        </div>
      </div>
    );
  }

  if (flow.status === 'complete') {
    return (
      <div className={styles.card} data-testid="assistant-flow-summary">
        <div className={styles.head}>
          <span className={styles.progress}>All steps done</span>
          <Text weight="semibold" size={400}>
            {declaration.summaryTitle}
          </Text>
        </div>
        <dl className={styles.summary}>
          {declaration.summary(flow.draft, formatDate).map((row) => (
            <div key={row.label}>
              <dt className={styles.summaryLabel}>{row.label}</dt>
              <dd className={styles.summaryValue}>{row.value}</dd>
            </div>
          ))}
        </dl>
        <Button
          className={styles.open}
          appearance="primary"
          onClick={onOpen}
          disabled={openStatus === 'pending'}
        >
          {declaration.openLabel}
        </Button>
        <Text size={200} className={styles.hint}>
          {declaration.summaryHint}
        </Text>
        {openError ? (
          <Text size={200} className={styles.hint}>
            {openError}
          </Text>
        ) : null}
        <div className={styles.actions}>
          <Button appearance="secondary" onClick={onBack}>
            Back
          </Button>
          <Button appearance="secondary" onClick={onEditAnswers}>
            Edit Answers
          </Button>
        </div>
      </div>
    );
  }

  const step: FlowStep = declaration.steps[Math.min(flow.stepIndex, declaration.steps.length - 1)]!;
  const reachBlocked = Boolean(step.contactOrGuardian) && !hasReach(flow.draft);

  return (
    <div className={styles.card} data-testid="assistant-flow-card">
      <div className={styles.head}>
        <span className={styles.progress}>
          Step {flow.stepIndex + 1} of {declaration.steps.length}
        </span>
        <Text weight="semibold" size={400}>
          {step.title}
        </Text>
      </div>

      {step.fields
        .filter(
          (field) =>
            !(step.contactOrGuardian && field.key === 'guardianMemberNo' && !guardianVisible),
        )
        .map((field) => (
          <FlowFieldControl
            key={field.key}
            field={field}
            value={flow.draft[field.key] ?? ''}
            error={flow.errors[field.key]}
            onChange={(value) => onChange(field.key, value)}
          />
        ))}

      {step.contactOrGuardian ? (
        <Text size={200} className={styles.hint}>
          Record a phone, email or WhatsApp number, or choose Skip Contacts to use a guardian
          instead.
        </Text>
      ) : null}

      <div className={styles.actions}>
        <Button
          appearance="primary"
          onClick={onContinue}
          disabled={reachBlocked && Object.keys(flow.errors).length === 0}
        >
          Continue
        </Button>
        <Button appearance="secondary" onClick={onBack} disabled={flow.stepIndex === 0}>
          Back
        </Button>
        {step.contactOrGuardian && !guardianVisible ? (
          <Button appearance="secondary" onClick={() => setGuardianVisible(true)}>
            Skip Contacts
          </Button>
        ) : null}
      </div>
    </div>
  );
}
