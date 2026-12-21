/**
 * The owning shared surfaces a capability may open. The assistant never
 * reimplements one (Q10): it opens the page, DialogShell dialog or DrawerShell
 * drawer the product already owns, prefilled through the in-memory handoff.
 *
 * `route` is the built route for a page target; a dialog/drawer surface is
 * opened by its owning page from a `PageContext` opener, and the assistant only
 * requests it.
 */
export const ASSISTANT_SURFACE_IDS = [
  'member-form',
  'member-record',
  'members-list',
  'archived-members',
  'member-form-help',
  'contacts',
  'assign-shepherd',
  'revoke-verification',
  'archive-member',
  'restore-member',
  'member-notifications',
  'find-by-contact',
  'log-call',
  'settings',
] as const;

export type AssistantSurfaceId = (typeof ASSISTANT_SURFACE_IDS)[number];

export type AssistantSurfaceKind = 'page' | 'dialog' | 'drawer';

export interface AssistantSurface {
  readonly id: AssistantSurfaceId;
  readonly kind: AssistantSurfaceKind;
  /** A built route for a page target; omitted for an owning-page dialog/drawer. */
  readonly route?: string;
  /** The primary button's label, e.g. `Open Member Form`. */
  readonly openLabel: string;
}

export const ASSISTANT_SURFACES: readonly AssistantSurface[] = [
  { id: 'member-form', kind: 'page', route: '/members/new', openLabel: 'Open Member Form' },
  { id: 'member-record', kind: 'page', route: '/members/:memberNo', openLabel: 'Open Member' },
  { id: 'members-list', kind: 'page', route: '/members', openLabel: 'Open Members' },
  { id: 'archived-members', kind: 'page', route: '/members/archived', openLabel: 'Open Archived' },
  {
    id: 'member-form-help',
    kind: 'page',
    route: '/members/:memberNo/edit',
    openLabel: 'Open Member Form',
  },
  { id: 'contacts', kind: 'dialog', openLabel: 'Open Contacts' },
  { id: 'assign-shepherd', kind: 'dialog', openLabel: 'Open Assign Shepherd' },
  { id: 'revoke-verification', kind: 'dialog', openLabel: 'Open Revoke Verification' },
  { id: 'archive-member', kind: 'dialog', openLabel: 'Open Archive' },
  { id: 'restore-member', kind: 'dialog', openLabel: 'Open Restore' },
  { id: 'member-notifications', kind: 'drawer', openLabel: 'Open Notifications' },
  { id: 'find-by-contact', kind: 'dialog', openLabel: 'Open Find by Contact' },
  { id: 'log-call', kind: 'dialog', openLabel: 'Open Log Call' },
  { id: 'settings', kind: 'page', route: '/settings', openLabel: 'Open Settings' },
];

export function surfaceById(id: AssistantSurfaceId): AssistantSurface {
  const surface = ASSISTANT_SURFACES.find((candidate) => candidate.id === id);
  if (!surface) throw new Error(`Unknown assistant surface: ${id}`);
  return surface;
}
