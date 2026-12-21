/**
 * The R3 capability ids. The server mirrors this list in `src/assistant/tools.ts`
 * (constant only, no route or behaviour); a meta test compares the two sets.
 *
 * Every id is declared once here, so the capability registry, the curated
 * selector, the palette and the tests all speak one vocabulary.
 */
export const ASSISTANT_CAPABILITY_IDS = [
  // Generic explanations, on every built route without a curated trio.
  'what-is-this-page',
  'explain-page-actions',
  'find-related-page',
  // The placeholder/dev trio.
  'what-is-not-built-yet',
  // Members.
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
  // Member form pages.
  'help-complete-form',
  'explain-guardian',
  'save-and-open-member',
  // Archived members.
  'find-archived-member',
  'restore-member',
  'explain-archive-purge',
  // Settings.
  'change-date-format',
  'change-appearance',
  'sign-out',
  // Shepherding.
  'log-a-call',
  // Named unavailable intents (never suggestions).
  'member-portal',
  'ussd-handset',
  'ussd-simulator',
  'admin-audiences',
  'admin-ministries',
  'admin-defaults',
  'visitor-promotion',
] as const;

export type AssistantCapabilityId = (typeof ASSISTANT_CAPABILITY_IDS)[number];
