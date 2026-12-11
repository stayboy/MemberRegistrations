import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
} from '@fluentui/react-components';
import type { NotificationSlotKind } from '../../api/notification-templates';
import {
  notificationVariableGroups,
  notificationVariableCount,
} from '../../format/notification-variables';
import { useTemplateStyles } from './templates-styles';

/**
 * The **Variables reference** of the template editor (N-7, FR-61).
 *
 * It is a **reference, not a control**: the names are listed, the way each one
 * resolves is said, and nothing here inserts a variable into a body. The
 * officer types `{{name}}` into the body itself, so the stored document keeps
 * the literal text the server substitutes (N-7).
 *
 * The list is **filtered by the kinds the revision carries**: the reminder
 * counters resolve on a reminder body only, so a revision without a reminder
 * slot does not list them. `{{flierUrl}}` is named in the caption alone - it
 * belongs to email's plain-text alternative and is not one of the sixteen.
 */
export interface VariablesPanelProps {
  /** The kinds this revision carries; the reminder counters need a reminder. */
  readonly kinds: readonly NotificationSlotKind[];
}

/** The count in words, for the caption; the server's set is sixteen. */
const COUNT_WORDS: Readonly<Record<number, string>> = {
  16: 'Sixteen',
  15: 'Fifteen',
  14: 'Fourteen',
};

function countWord(count: number): string {
  return COUNT_WORDS[count] ?? String(count);
}

export function VariablesPanel({ kinds }: VariablesPanelProps) {
  const styles = useTemplateStyles();
  const groups = notificationVariableGroups(kinds);
  const count = notificationVariableCount(kinds);

  return (
    <div className={styles.variableBlock}>
      <Text size={200} className={styles.muted}>
        {`${countWord(count)} body names, filtered by the kinds this revision carries - a variable is typed into the body as {{name}}, and nothing here inserts it.`}
      </Text>

      {groups.map((group) => (
        <div key={group.id} className={styles.variableGroup}>
          <Text className={styles.variableGroupTitle}>{group.label}</Text>
          <Table size="small" aria-label={group.label}>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Resolves to</TableHeaderCell>
                <TableHeaderCell>Scope</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {group.variables.map((variable) => (
                <TableRow key={variable.name}>
                  <TableCell>
                    <span className={styles.variableName}>{`{{${variable.name}}}`}</span>
                  </TableCell>
                  <TableCell>{variable.description}</TableCell>
                  <TableCell>{variable.scope}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ))}

      <div className={styles.note}>
        <Text size={200}>
          A reference, not a control: the body keeps the {'{{name}}'} text typed into it and nothing
          inserts one for you, so a name that is not on this list is refused 422 unknown_variable at
          save (FR-88). reminderNumber and reminderCount resolve on a reminder body only;{' '}
          {'{{flierUrl}}'} is available to email&apos;s plain-text alternative only and is not one
          of the sixteen the server accepts; the flier itself is the image, attached to the body
          rather than typed into it. The member names resolve per recipient at fan-out; every other
          name is frozen into the document at send (FR-78, N-12).
        </Text>
      </div>
    </div>
  );
}
