/**
 * The server-side capability id mirror (decision 25/26). R3 has no assistant
 * route, model or behaviour; this constant exists so a meta test can compare the
 * ids the UI registry declares with the ids the server will accept, and reject a
 * bundle that drifts. Keep it sorted in the UI's declaration order.
 */
export const ASSISTANT_CAPABILITY_IDS = [
  'what-is-this-page',
  'explain-page-actions',
  'find-related-page',
  'what-is-not-built-yet',
  'find-member',
  'add-member',
  'find-by-contact',
  'verify-membership',
  'revoke-verification',
  'assign-shepherd',
  'add-subscription',
  'manage-contacts',
  'edit-member',
  'member-notifications',
  'archive-member',
  'help-complete-form',
  'explain-guardian',
  'save-and-open-member',
  'find-archived-member',
  'restore-member',
  'explain-archive-purge',
  'change-date-format',
  'change-appearance',
  'sign-out',
  'log-a-call',
  'member-portal',
  'ussd-handset',
  'ussd-simulator',
  'admin-audiences',
  'admin-ministries',
  'admin-defaults',
  'visitor-promotion',
] as const;

export type ServerAssistantCapabilityId = (typeof ASSISTANT_CAPABILITY_IDS)[number];
