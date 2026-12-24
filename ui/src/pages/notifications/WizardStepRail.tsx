import { Button } from '@fluentui/react-components';
import { CheckmarkRegular } from '@fluentui/react-icons';
import type { ReactNode } from 'react';
import { useTemplateStyles } from './templates-styles';

export interface WizardRailStep {
  readonly id: string;
  readonly number: number;
  readonly label: string;
  readonly hint: string;
  readonly current: boolean;
  readonly done?: boolean;
  readonly disabled?: boolean;
  readonly badge?: ReactNode;
  onSelect(): void;
}

/**
 * The shared vertical stepper rail for the notifications template wizards
 * (SlotWizardDialog's Message → Content → Preview and the trigger content
 * dialog's Message → Content → Preview). One component keeps the rail markup,
 * classes and accessibility wiring identical across both surfaces.
 */
export function WizardStepRail({
  steps,
  label = 'Slot steps',
}: {
  readonly steps: readonly WizardRailStep[];
  readonly label?: string;
}) {
  const styles = useTemplateStyles();
  return (
    <nav className={styles.wizardRail} aria-label={label}>
      {steps.map((step) => (
        <Button
          key={step.id}
          appearance="transparent"
          className={styles.railStep}
          aria-current={step.current ? 'step' : undefined}
          disabled={step.disabled}
          onClick={step.onSelect}
        >
          <span className={styles.railNumber} aria-hidden="true">
            {step.done ? <CheckmarkRegular /> : step.number}
          </span>
          <span className={styles.railLabel}>
            {step.label}
            <span className={styles.railHint}>{step.hint}</span>
          </span>
          {step.badge}
        </Button>
      ))}
    </nav>
  );
}
