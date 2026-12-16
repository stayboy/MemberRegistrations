import { problemCode } from '../api/errors';

/**
 * The write-failure banner's text (FR-42g, AC-64). The surface is chosen by the
 * problem+json `code`, never by the message text: several `409`s share a status,
 * so a title keyed on the message would collapse them. The body stays the API's
 * own `detail`, which is the operator-facing sentence.
 *
 * `reason_required` is listed because the API owns the rule even though the
 * dialogs also validate it locally (a cancellation's reason and a publish's
 * "Why this revision?"); its title stays neutral because both surfaces read it.
 * The other codes are the ones the event detail's verbs can return - including
 * the Active offerings list's two refusals, `event_not_active` (the event does
 * not accept new attachments) and `offering_already_attached`.
 */
const CODE_TITLES: Readonly<Record<string, string>> = {
  event_draft: 'The event is still a draft',
  event_not_active: 'The event does not accept offerings',
  offering_already_attached: 'This offering is already attached',
  recurrence: 'This event has no recurrence to change',
  recurrence_locked: 'The schedule cannot change',
  status: 'The API refused this status change',
  reason_required: 'A reason is required',
  // The notification template's own refusals (FR-64, FR-70, FR-87, FR-88, FR-89).
  template_name_in_use: 'That name is already in use',
  template_revision_stale: 'The draft moved since you opened it',
  if_match_required: 'This template needs a fresh read before saving',
  template_empty: 'A message body is empty',
  unknown_target: 'That Applies-to target cannot be used yet',
  slot_override_invalid: 'A slot override does not match its slot',
  inbox_without_sms: 'The inbox body needs an SMS body beside it',
  unknown_variable: 'A body uses a variable the message cannot fill',
  body_not_allowed: 'This message cannot carry a change notice',
  // Publish refuses an incomplete revision with its own two codes (FR-71).
  no_content: 'This template has no message to send',
  template_schedule_empty: 'Add at least one slot before publishing',
  // The Mutes & blocks lift's own refusals (FR-50; AC-54).
  preference_not_live: 'That preference has already ended',
  invalid_mute_narrowing: 'Only an event mute can name which alerts',
  invalid_kinds: 'Choose at least one alert to mute',
  // The change-notice composer's refusals (FR-83).
  reason_empty: 'The reason sentence is empty',
  reason_not_plain: 'The sentence cannot carry {{',
  reason_too_long: 'The notice is too long for a channel',
  reason_not_found: 'That reason template is no longer offered',
  body_empty: 'The notice body is empty',
  compose_stale: 'A fact moved since this notice was composed',
  plan_not_in_force: 'The notice needs a plan in force',
  occurrence_not_found: 'This event has no date like that',
  occurrence_ended: 'That date has already ended',
  // The change notice's send-only refusals (FR-19, FR-83).
  notice_conflict: 'The notice could not be written',
  plan_send_after_occurrence: 'The plan sends after this date starts',
  plan_send_none: 'The plan has no next send',
  whatsapp_template_retired: 'The WhatsApp template is no longer approved',
};

export interface WriteFailure {
  /** The banner's title: the code's own sentence, or the surface's fallback. */
  readonly title: string;
  /** The API's detail, or a connection sentence when the body carried none. */
  readonly message: string;
  /** The problem+json code, when the API named one; absent for a transport failure. */
  readonly code?: string;
}

/** `fallbackTitle` names what the operator was doing when no code is recognised. */
export function writeFailure(error: unknown, fallbackTitle: string): WriteFailure {
  const message =
    error instanceof Error && error.message.trim()
      ? error.message
      : 'Check the API connection and try again.';
  const code = problemCode(error);
  const title = (code ? CODE_TITLES[code] : undefined) ?? fallbackTitle;

  // Absent rather than `undefined` when there is no code, so an exact-equality
  // assertion on a transport failure still matches the two-field shape.
  return code ? { title, message, code } : { title, message };
}
