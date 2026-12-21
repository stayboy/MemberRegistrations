import type { AssistantCapabilityId } from './capability-ids';
import type { AssistantSurfaceId } from './surfaces';
import type { AssistantPageContext } from './types';

/**
 * The capability registry (decision 26's R3 inventory). Each entry is the one
 * declaration the sidebar, the palette, the panel copy and the onboarding meta
 * tests consume: id, reviewed label and one-line description, pre-prompt,
 * prompt metadata (purpose, rules, aliases), tier, applicability, owning
 * shared surface, wave and availability.
 *
 * R3 is deterministic: there is no model call, so every tier opens or explains
 * locally and every write stays in the owning surface.
 */
export type CapabilityTier = 'read' | 'low' | 'high';
export type CapabilityKind = 'explain' | 'navigate' | 'open-surface' | 'read' | 'flow';
export type CapabilityRouteScope = 'route' | 'any-built' | 'placeholder';

export interface AssistantCapability {
  readonly id: AssistantCapabilityId;
  readonly label: string;
  /** One line of context for the View more card, Title Case label above it. */
  readonly description: string;
  /** The registry-owned canonical pre-prompt (the officer's opening message). */
  readonly preprompt: string;
  /** Reviewed prompt metadata; the R5 prompt builder consumes it, R3 carries it. */
  readonly purpose: string;
  readonly rules: readonly string[];
  readonly aliases: readonly string[];
  readonly tier: CapabilityTier;
  readonly kind: CapabilityKind;
  readonly wave: 1;
  readonly routeScope: CapabilityRouteScope;
  readonly routes: readonly string[];
  /** Palette-only capabilities never appear in the sidebar or View more. */
  readonly paletteOnly?: boolean;
  /** Named intents that say "not available yet" and are never suggestions. */
  readonly unavailable?: boolean;
  readonly surfaceId?: AssistantSurfaceId;
  /** State-dependent applicability; the route/context selectors apply it. */
  readonly applies?: (context: AssistantPageContext | null) => boolean;
}

const MEMBER_ROUTE = '/members/:memberNo';

export const ASSISTANT_CAPABILITIES: readonly AssistantCapability[] = [
  // ---- generic trio: every built route without a curated row ----
  {
    id: 'what-is-this-page',
    label: 'What Is This Page?',
    description: 'Explain what this page is for and the actions it offers.',
    preprompt: 'What is this page for?',
    purpose: 'Explain the current page in the product’s own words.',
    rules: ['Explain only the current page and its registry capabilities.'],
    aliases: ['what is this page', 'explain this page', 'what does this page do'],
    tier: 'read',
    kind: 'explain',
    wave: 1,
    routeScope: 'any-built',
    routes: [],
  },
  {
    id: 'explain-page-actions',
    label: 'Explain This Page’s Actions',
    description: 'Walk through the actions this page offers and where each one leads.',
    preprompt: 'What actions can I take on this page?',
    purpose: 'List the page’s actions and their owning surfaces.',
    rules: ['Mention only actions that exist in the registry.'],
    aliases: ['what can i do here', 'explain actions', 'this page actions'],
    tier: 'read',
    kind: 'explain',
    wave: 1,
    routeScope: 'any-built',
    routes: [],
  },
  {
    id: 'find-related-page',
    label: 'Find the Related Page',
    description: 'Find another page in the register for this task.',
    preprompt: 'Where do I find the related page for this task?',
    purpose: 'Navigate to a built page that owns a task.',
    rules: ['Only built pages; a placeholder says it is not built yet.'],
    aliases: ['where do i find', 'find the page', 'related page', 'where is'],
    tier: 'read',
    kind: 'navigate',
    wave: 1,
    routeScope: 'any-built',
    routes: [],
  },
  // ---- placeholder / dev trio ----
  {
    id: 'what-is-not-built-yet',
    label: 'What Is Not Built Yet?',
    description: 'Say which related screens are not built yet.',
    preprompt: 'What is not built yet here?',
    purpose: 'Say plainly that the page or its related actions are not built yet.',
    rules: ['Never invent an action for an unbuilt page.'],
    aliases: ['not built', 'not available', 'unavailable'],
    tier: 'read',
    kind: 'explain',
    wave: 1,
    routeScope: 'placeholder',
    routes: [],
  },
  // ---- Members list ----
  {
    id: 'find-member',
    label: 'Find a Member',
    description: 'Search the register by name or member number.',
    preprompt: 'Find a member.',
    purpose: 'Read the register by name or member number and open one record.',
    rules: ['Search by name or member number only; contacts go to Find by Contact.'],
    aliases: ['find a member', 'search members', 'look up a member', 'member search'],
    tier: 'read',
    kind: 'read',
    wave: 1,
    routeScope: 'route',
    routes: ['/members', MEMBER_ROUTE],
  },
  {
    id: 'add-member',
    label: 'Add a New Member',
    description: 'Start a new member record with the required details.',
    preprompt: 'Add a new member.',
    purpose: 'Collect the required identity, personal and reach details for one new member.',
    rules: [
      'Only the required intake fields are asked here; the owning form is the only submit.',
      'The flow’s answers, draft and summary never leave the browser.',
      'One member per flow; a multi-member paste is refused and pointed at the member import.',
    ],
    aliases: ['add a new member', 'add member', 'new member', 'register a member'],
    tier: 'low',
    kind: 'flow',
    wave: 1,
    routeScope: 'route',
    routes: ['/members', '/members/new'],
    surfaceId: 'member-form',
  },
  {
    id: 'find-by-contact',
    label: 'Find by Contact',
    description: 'Search for a member by a phone number or email address.',
    preprompt: 'Find a member by their phone number or email address.',
    purpose: 'Open the contact lookup for a phone, WhatsApp or email value.',
    rules: [
      'The value is held in memory only and never sent to the assistant or a model.',
      'The search runs inside the owning dialog; the value is never echoed in the transcript.',
    ],
    aliases: ['find by contact', 'search by phone', 'search by email', 'lookup by contact'],
    tier: 'read',
    kind: 'read',
    wave: 1,
    routeScope: 'route',
    routes: ['/members', MEMBER_ROUTE],
    surfaceId: 'find-by-contact',
  },
  // ---- Member record (curated ranks 1-6) ----
  {
    id: 'verify-membership',
    label: 'Verify Membership',
    description: 'Explain how verification sends a code to an owned contact.',
    preprompt: 'How do I verify this member’s contact?',
    purpose: 'Explain verification and where the send starts; never open or repeat a code.',
    rules: [
      'Explain-only in R3: no send, no code, no write.',
      'The send starts from the member’s own Actions menu in a later wave.',
    ],
    aliases: ['verify membership', 'verify this member', 'verification', 'verify contact'],
    tier: 'read',
    kind: 'explain',
    wave: 1,
    routeScope: 'route',
    routes: [MEMBER_ROUTE],
    applies: (context) =>
      Boolean(context) &&
      !context!.archived &&
      context!.verification === 'unverified' &&
      context!.hasUnprovenContact,
  },
  {
    id: 'revoke-verification',
    label: 'Revoke Verification',
    description: 'Open the confirmation that withdraws every proof and confirmation.',
    preprompt: 'Revoke this member’s verification.',
    purpose: 'Open the existing confirmation that withdraws every proof and the confirmation.',
    rules: ['High tier: the owning ConfirmDialog completes it; the assistant never writes.'],
    aliases: ['revoke verification', 'withdraw verification', 'remove the proof'],
    tier: 'high',
    kind: 'open-surface',
    wave: 1,
    routeScope: 'route',
    routes: [MEMBER_ROUTE],
    surfaceId: 'revoke-verification',
    applies: (context) =>
      Boolean(context) && !context!.archived && context!.verification === 'verified',
  },
  {
    id: 'assign-shepherd',
    label: 'Assign Shepherd',
    description: 'Open the assign-shepherd dialog for this member.',
    preprompt: 'Assign a shepherd to this member.',
    purpose: 'Open the existing assign-shepherd dialog after resolving the current assignment.',
    rules: ['Low tier: preview then confirm; the dialog owns the write.'],
    aliases: ['assign shepherd', 'assign a shepherd', 'shepherd this member'],
    tier: 'low',
    kind: 'open-surface',
    wave: 1,
    routeScope: 'route',
    routes: [MEMBER_ROUTE],
    surfaceId: 'assign-shepherd',
    applies: (context) => !context || !context.archived,
  },
  {
    id: 'add-subscription',
    label: 'Add Subscription',
    description: 'See where to add a subscription on the Welfare & Services tab.',
    preprompt: 'How do I add a subscription to this member?',
    purpose: 'Navigate to the tab that owns subscriptions and explain its add control.',
    rules: ['Explain/navigate only; the assistant never mounts the tab’s form.'],
    aliases: ['add subscription', 'welfare and services', 'member subscription'],
    tier: 'read',
    kind: 'navigate',
    wave: 1,
    routeScope: 'route',
    routes: [MEMBER_ROUTE],
    applies: (context) => !context || !context.archived,
  },
  {
    id: 'manage-contacts',
    label: 'Manage Contacts',
    description: 'Open this member’s contacts to add or edit them.',
    preprompt: 'Manage this member’s contacts.',
    purpose: 'Open the editable contacts dialog for the member.',
    rules: ['Low tier: the dialog owns every add, edit and remove.'],
    aliases: ['manage contacts', 'edit contacts', 'add a phone number', 'member contacts'],
    tier: 'low',
    kind: 'open-surface',
    wave: 1,
    routeScope: 'route',
    routes: [MEMBER_ROUTE],
    surfaceId: 'contacts',
    applies: (context) => !context || !context.archived,
  },
  {
    id: 'edit-member',
    label: 'Edit Member',
    description: 'Open the member form to edit this record.',
    preprompt: 'Edit this member.',
    purpose: 'Navigate to the member’s edit form.',
    rules: ['Navigate only; the form validates and submits.'],
    aliases: ['edit member', 'edit this member', 'change member details'],
    tier: 'read',
    kind: 'navigate',
    wave: 1,
    routeScope: 'route',
    routes: [MEMBER_ROUTE],
    surfaceId: 'member-form-help',
    applies: (context) => !context || !context.archived,
  },
  {
    id: 'member-notifications',
    label: 'Member Notifications',
    description: 'Open this member’s notification inbox.',
    preprompt: 'Show this member’s notifications.',
    purpose: 'Open the member notification drawer on the Inbox tab.',
    rules: ['Read only; palette-only and never a sidebar suggestion.'],
    aliases: ['member notifications', 'show notifications', 'notification inbox'],
    tier: 'read',
    kind: 'open-surface',
    wave: 1,
    routeScope: 'route',
    routes: [MEMBER_ROUTE],
    surfaceId: 'member-notifications',
    paletteOnly: true,
    applies: (context) => !context || !context.archived,
  },
  {
    id: 'archive-member',
    label: 'Archive Member',
    description: 'Open the confirmation that archives this member.',
    preprompt: 'Archive this member.',
    purpose: 'Open the existing archive confirmation.',
    rules: ['High tier: the owning ConfirmDialog completes it with a reason.'],
    aliases: ['archive member', 'archive this member'],
    tier: 'high',
    kind: 'open-surface',
    wave: 1,
    routeScope: 'route',
    routes: [MEMBER_ROUTE],
    surfaceId: 'archive-member',
    applies: (context) => !context || context.archived === false,
  },
  // ---- Member form pages ----
  {
    id: 'help-complete-form',
    label: 'Help Complete This Form',
    description: 'Explain the current step and its required fields.',
    preprompt: 'Help me complete this form.',
    purpose: 'Explain the active step and its required fields.',
    rules: ['Never submit or prefill the form; explain the step only.'],
    aliases: ['help complete this form', 'help with this form', 'what do i enter'],
    tier: 'read',
    kind: 'explain',
    wave: 1,
    routeScope: 'route',
    routes: ['/members/new', '/members/:memberNo/edit'],
  },
  {
    id: 'explain-guardian',
    label: 'Explain Guardian Requirement',
    description: 'Explain why a member needs a guardian when they have no contact.',
    preprompt: 'Why does this member need a guardian?',
    purpose: 'Explain the guardian requirement for a member with no own contact.',
    rules: ['Explain only; the guardian is chosen in the form’s own field.'],
    aliases: ['guardian requirement', 'why a guardian', 'no contact'],
    tier: 'read',
    kind: 'explain',
    wave: 1,
    routeScope: 'route',
    routes: ['/members/new', '/members/:memberNo/edit'],
  },
  {
    id: 'save-and-open-member',
    label: 'Save and Open Member',
    description: 'Explain what Save does; it never submits the form for you.',
    preprompt: 'What happens when I save this form?',
    purpose: 'Explain saving and where the new record opens.',
    rules: ['Never submits; the form’s own Save is the only commit.'],
    aliases: ['save and open member', 'what does save do', 'save this form'],
    tier: 'read',
    kind: 'explain',
    wave: 1,
    routeScope: 'route',
    routes: ['/members/new', '/members/:memberNo/edit'],
  },
  // ---- Archived members ----
  {
    id: 'find-archived-member',
    label: 'Find an Archived Member',
    description: 'Search the archived records by name or member number.',
    preprompt: 'Find an archived member.',
    purpose: 'Read archived records by name or member number.',
    rules: ['Archived records only.'],
    aliases: ['find archived', 'archived member', 'search archived'],
    tier: 'read',
    kind: 'read',
    wave: 1,
    routeScope: 'route',
    routes: ['/members/archived'],
  },
  {
    id: 'restore-member',
    label: 'Restore a Member',
    description: 'Open the confirmation that restores this member.',
    preprompt: 'Restore this member.',
    purpose: 'Open the new restore confirmation for an archived member.',
    rules: ['High tier: the owning ConfirmDialog completes it; the assistant never writes.'],
    aliases: ['restore member', 'restore a member', 'unarchive'],
    tier: 'high',
    kind: 'open-surface',
    wave: 1,
    routeScope: 'route',
    routes: ['/members/archived', MEMBER_ROUTE],
    surfaceId: 'restore-member',
    applies: (context) => !context || context.archived,
  },
  {
    id: 'explain-archive-purge',
    label: 'Explain Archive and Purge',
    description: 'Explain the difference between archiving and erasing a record.',
    preprompt: 'What is the difference between archiving and purging a member?',
    purpose: 'Explain archive versus purge and their reversal rules.',
    rules: ['Purge is irreversible and typed; never offered as an assistant action.'],
    aliases: ['archive and purge', 'difference between archive and purge', 'purge'],
    tier: 'read',
    kind: 'explain',
    wave: 1,
    routeScope: 'route',
    routes: ['/members/archived'],
  },
  // ---- Settings ----
  {
    id: 'change-date-format',
    label: 'Change Date Format',
    description: 'Open the date and time preference.',
    preprompt: 'Change the date and time format.',
    purpose: 'Navigate to the date and time preference on Settings.',
    rules: ['Navigate only; the preference control owns the choice.'],
    aliases: ['change date format', 'date and time format', 'date format'],
    tier: 'read',
    kind: 'navigate',
    wave: 1,
    routeScope: 'route',
    routes: ['/settings'],
  },
  {
    id: 'change-appearance',
    label: 'Change Appearance',
    description: 'Open the appearance and theme preference.',
    preprompt: 'Change the appearance.',
    purpose: 'Navigate to the appearance and theme preference on Settings.',
    rules: ['Navigate only; the preference control owns the choice.'],
    aliases: ['change appearance', 'theme', 'dark mode'],
    tier: 'read',
    kind: 'navigate',
    wave: 1,
    routeScope: 'route',
    routes: ['/settings'],
  },
  {
    id: 'sign-out',
    label: 'Sign Out',
    description: 'Explain how to sign out through the account menu; nothing signs out from here.',
    preprompt: 'How do I sign out?',
    purpose: 'Explain signing out through the account menu.',
    rules: ['Never signs out on the officer’s behalf.'],
    aliases: ['sign out', 'log out'],
    tier: 'read',
    kind: 'explain',
    wave: 1,
    routeScope: 'route',
    routes: ['/settings'],
  },
  // ---- Shepherding (palette-only in R3) ----
  {
    id: 'log-a-call',
    label: 'Log a Call',
    description: 'Open the log-call dialog prefilled for this member.',
    preprompt: 'Log a call for this member.',
    purpose: 'Collect the call and notes for one append-only call, then open the owning dialog.',
    rules: [
      'Two cards: Call and Notes; notes are masked in the summary.',
      'No assignment means Assign Shepherd instead.',
    ],
    aliases: ['log a call', 'record a call', 'call this member'],
    tier: 'low',
    kind: 'flow',
    wave: 1,
    routeScope: 'route',
    routes: [MEMBER_ROUTE],
    surfaceId: 'log-call',
    paletteOnly: true,
  },
  // ---- Named unavailable intents (never suggestions) ----
  ...(
    [
      ['member-portal', 'Member Portal', 'The member portal beyond the acceptance page.'],
      ['ussd-handset', 'USSD Handset', 'The USSD handset and its voice channel.'],
      ['ussd-simulator', 'USSD Simulator', 'The development USSD console.'],
      ['admin-audiences', 'Audiences', 'The audiences administration page.'],
      ['admin-ministries', 'Ministries', 'The ministries administration page.'],
      ['admin-defaults', 'Notification Defaults', 'The notification defaults editor.'],
      ['visitor-promotion', 'Promote a Visitor', 'Promoting a visitor to a member.'],
    ] as const
  ).map(([id, label, subject]): AssistantCapability => ({
    id,
    label,
    description: `${subject} is not available yet.`,
    preprompt: `Open ${label}.`,
    purpose: 'Say that the requested screen or action is not available yet.',
    rules: ['Never invent an action or a route for it.'],
    aliases: [label.toLowerCase()],
    tier: 'read',
    kind: 'explain',
    wave: 1,
    routeScope: 'any-built',
    routes: [],
    unavailable: true,
  })),
];

export function capabilityById(id: string): AssistantCapability | null {
  return ASSISTANT_CAPABILITIES.find((candidate) => candidate.id === id) ?? null;
}

export function capabilityLabel(id: string): string {
  return capabilityById(id)?.label ?? id;
}
