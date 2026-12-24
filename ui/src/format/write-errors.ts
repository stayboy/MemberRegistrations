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
  stale_selection: 'The selection changed',
  // The notification template's own refusals (FR-64, FR-70, FR-87, FR-88, FR-89).
  template_name_in_use: 'That name is already in use',
  template_revision_stale: 'The draft moved since you opened it',
  if_match_required: 'This template needs a fresh read before saving',
  template_empty: 'A message body is empty',
  unknown_target: 'That Applies-to target cannot be used yet',
  slot_override_invalid: 'A slot override does not match its slot',
  inbox_without_sms: 'The inbox body needs an SMS body beside it',
  unknown_variable: 'A body uses a variable the message cannot fill',
  media_url_not_allowed: 'The link parameter is refused on WhatsApp',
  unsupported_variable: 'The link parameter is refused on WhatsApp',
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
  // The reason editor's own two refusals (FR-83, AC-105): the shared body or the
  // email subject without `{{reason}}`, and an About outside the six.
  reason_placeholder_required: 'The reason placeholder is required',
  about_invalid: 'That About value is not recognised',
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
  // The publish door's six refusals (FR-98, AC-56). The two that ask for a
  // dialog never reach a banner - `template_ambiguous` opens the pick and
  // `acknowledgement_required` the typed check - but both carry a title so a
  // surface that shows the code anyway says the same sentence everywhere.
  no_matching_template: 'No matching template',
  template_not_ready: 'No template is ready',
  template_archived: 'The matching template is archived',
  template_ambiguous: 'Several templates match this event',
  acknowledgement_required: 'Type the count to confirm',
  event_has_no_future_occurrence: 'No future occurrence to notify',
};

/**
 * A repair that lives on another surface: the sentence names where, the link
 * takes the officer there. Only the codes whose cause cannot be fixed on the
 * acting surface carry one - a missing, unready or archived template is repaired
 * on Templates, never on the event (drawing `32-publish-refused`).
 */
export interface WriteRepair {
  /** The sentence the banner appends after the API's own detail. */
  readonly sentence: string;
  /** The action's label, e.g. `Open templates`, when the repair is elsewhere. */
  readonly label?: string;
  /** The in-app destination the label opens. */
  readonly to?: string;
}

const CODE_REPAIRS: Readonly<Record<string, WriteRepair>> = {
  no_matching_template: {
    label: 'Open templates',
    to: '/notifications/templates',
    sentence:
      'The event stays a draft — author a ready template whose Applies to selects it; the repair lives on Templates, not here.',
  },
  template_not_ready: {
    label: 'Open templates',
    to: '/notifications/templates',
    sentence:
      'The event stays a draft — the matching template has no published revision; publish one on Templates, then publish the event.',
  },
  template_archived: {
    label: 'Open templates',
    to: '/notifications/templates',
    sentence:
      'The event stays a draft — replace the archived template on Templates, then publish the event.',
  },
  // The event's own dates are the repair, and this build has no separate
  // occurrence screen: the sentence names the cause and invents no destination.
  event_has_no_future_occurrence: {
    sentence:
      'The event stays a draft — add a future date to its schedule or recurrence, then publish again.',
  },
};

export interface WriteFailure {
  /** The banner's title: the code's own sentence, or the surface's fallback. */
  readonly title: string;
  /** The API's detail, or a connection sentence when the body carried none. */
  readonly message: string;
  /** The problem+json code, when the API named one; absent for a transport failure. */
  readonly code?: string;
  /** The repair on another surface, when the code has one. */
  readonly repair?: WriteRepair;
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
  if (!code) return { title, message };
  const repair = CODE_REPAIRS[code];
  return repair ? { title, message, code, repair } : { title, message, code };
}
