import type { NotificationSlotKind } from '../api/notification-templates';
import { NOTIFICATION_BODY_VARIABLE_NAMES } from './notification-variables';

/**
 * The WhatsApp pane's ordered parameters (FR-62).
 *
 * The server stores them as a `name -> 1-based slot` map, and the pane edits
 * them as an **ordered list**: the officer adds a name, removes one, and the
 * rest close up. The map is the wire shape; the list is the editing shape, and
 * this module is the only place that converts between them.
 *
 * A name outside the server's sixteen body variables is refused `422
 * unknown_variable` at save, so the picker offers only those.
 */
export interface WhatsappParameter {
  /** The variable name the parameter carries. */
  readonly name: string;
  /** Its 1-based position in the template's body. */
  readonly slot: number;
}

/** The names the server accepts, in the order the pane offers them. */
export const WHATSAPP_PARAMETER_NAMES: readonly string[] = [...NOTIFICATION_BODY_VARIABLE_NAMES];

/**
 * The ordered parameters a `parameterMap` holds, in slot order. A map whose
 * slots do not form 1..n is the server's own refusal (`invalid_parameter_map`),
 * so the pane reads what it can and leaves the gaps to the save.
 */
export function whatsappParameters(
  parameterMap: Readonly<Record<string, number>>,
): WhatsappParameter[] {
  return Object.entries(parameterMap)
    .map(([name, slot]) => ({ name, slot }))
    .sort((left, right) => left.slot - right.slot);
}

/**
 * The `parameterMap` an ordered list of names makes: each name takes the
 * 1-based position it holds in the list, so removing one closes the gap and
 * the server's "slots must be 1..n with no gap" rule holds.
 */
export function whatsappParameterMap(names: readonly string[]): Record<string, number> {
  const map: Record<string, number> = {};
  names.forEach((name, index) => {
    map[name] = index + 1;
  });
  return map;
}

/**
 * The ordered names a `parameterMap` holds. The list is what the pane edits;
 * the map is what it saves.
 */
export function whatsappParameterNames(parameterMap: Readonly<Record<string, number>>): string[] {
  return whatsappParameters(parameterMap).map((parameter) => parameter.name);
}

/**
 * The names a kind may carry, for the pane's hint. The reminder counters
 * resolve only on a reminder body (N-7), so the hint names them for a
 * reminder slot and leaves them out otherwise.
 */
export function whatsappParameterHint(kind: NotificationSlotKind): string {
  return kind === 'reminder'
    ? 'Every parameter must resolve; the reminder counters resolve only on a reminder body.'
    : 'Every parameter must resolve; a parameter that resolves empty refuses the revision.';
}
