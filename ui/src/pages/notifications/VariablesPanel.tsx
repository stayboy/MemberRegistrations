import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
} from '@fluentui/react-components';
import { useState } from 'react';
import type {
  NotificationSlotKind,
  NotificationTriggerKind,
} from '../../api/notification-templates';
import {
  notificationVariableGroups,
  notificationVariableCount,
} from '../../format/notification-variables';
import { useTemplateStyles } from './templates-styles';

/**
 * The **Variables reference** of the template editor (N-7, FR-61; trigger
 * content Q14). It is a reference, not a control: the officer types `{{name}}`
 * into the body. The closed trigger group appears when the revision carries
 * trigger content, and the list pages at 20 rows per page.
 */
export interface VariablesPanelProps {
  /** The slot kinds this revision carries; the reminder counters need a reminder. */
  readonly kinds: readonly NotificationSlotKind[];
  /** The trigger kinds the revision carries; empty hides the trigger group. */
  readonly triggerKinds?: readonly NotificationTriggerKind[];
}

const COUNT_WORDS: Readonly<Record<number, string>> = {
  19: 'Nineteen',
  18: 'Eighteen',
  17: 'Seventeen',
  16: 'Sixteen',
  15: 'Fifteen',
  14: 'Fourteen',
};

const PAGE_SIZE = 20;

function countWord(count: number): string {
  return COUNT_WORDS[count] ?? String(count);
}

export function VariablesPanel({ kinds, triggerKinds = [] }: VariablesPanelProps) {
  const styles = useTemplateStyles();
  const groups = notificationVariableGroups(kinds, triggerKinds);
  const count = notificationVariableCount(kinds, triggerKinds);
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const start = page * PAGE_SIZE;
  const end = Math.min(count, start + PAGE_SIZE);

  const rows = groups.flatMap((group) => group.variables.map((variable) => ({ group, variable })));
  const visible = rows.slice(start, end);
  const visibleGroups = groups
    .map((group) => ({
      group,
      variables: visible
        .filter((entry) => entry.group.id === group.id)
        .map((entry) => entry.variable),
    }))
    .filter((entry) => entry.variables.length > 0);

  return (
    <div className={styles.variableBlock}>
      <Text size={200} className={styles.muted}>
        {`${countWord(count)} body names, filtered by the kinds this revision carries - a variable is typed into the body as {{name}}, and nothing here inserts it.`}
      </Text>

      {visibleGroups.map(({ group, variables }) => (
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
              {variables.map((variable) => (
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

      <div className={styles.variableGroup}>
        <div className={styles.sectionHead}>
          <Text size={200} className={styles.muted}>
            {`Showing ${count === 0 ? '0' : `${start + 1}–${end}`} of ${count} · ${PAGE_SIZE} per page`}
          </Text>
          <div>
            <Button
              size="small"
              disabled={page <= 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
            >
              Previous
            </Button>{' '}
            <Button
              size="small"
              disabled={page >= pageCount - 1}
              onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      <div className={styles.note}>
        <Text size={200}>
          A reference, not a control: the body keeps the {'{{name}}'} text typed into it and nothing
          inserts one for you, so a name that is not on this list is refused 422 unknown_variable at
          save (FR-88). reminderNumber and reminderCount resolve on a reminder body only;{' '}
          {'{{flierUrl}}'} is available to email&apos;s plain-text alternative only and is not one
          of the sixteen the server accepts; the flier itself is the image, attached to the body
          rather than typed into it. The member names resolve per recipient at fan-out; every other
          name is frozen into the document at send (FR-78, N-12). Trigger content names resolve on
          the three trigger kinds: {'{{subActivityName}}'} and {'{{mediaTitle}}'} on every channel,{' '}
          {'{{mediaUrl}}'} on email, SMS, inbox and USSD and refused on WhatsApp.
        </Text>
      </div>
    </div>
  );
}
