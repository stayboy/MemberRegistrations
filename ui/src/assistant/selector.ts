import { ASSISTANT_CAPABILITIES, type AssistantCapability } from './capabilities';
import type { AssistantPageContext } from './types';
import { routeDescriptor, routePatternForPath } from './routes';

/**
 * The curated Wave-1 suggestion table (spec: Curated Wave-1 suggestions). The
 * curated order is the default; `orderOverride` is the R3 seam over the R4
 * `assistant_settings.sidebar_order` and applies only to currently eligible
 * entries, never adding, hiding or enabling a capability.
 *
 * `member-notifications` is palette-only by declaration and never enters a
 * curated set.
 */
export const CURATED_SUGGESTIONS: Readonly<Record<string, readonly string[]>> = {
  '/members': ['find-member', 'add-member', 'find-by-contact'],
  '/members/:memberNo': [
    'verify-membership',
    'revoke-verification',
    'assign-shepherd',
    'add-subscription',
    'manage-contacts',
    'edit-member',
    'archive-member',
  ],
  '/members/new': ['help-complete-form', 'explain-guardian', 'save-and-open-member'],
  '/members/:memberNo/edit': ['help-complete-form', 'explain-guardian', 'save-and-open-member'],
  '/members/archived': ['find-archived-member', 'restore-member', 'explain-archive-purge'],
  '/settings': ['change-date-format', 'change-appearance', 'sign-out'],
};

export const GENERIC_TRIO = ['what-is-this-page', 'explain-page-actions', 'find-related-page'];
export const PLACEHOLDER_TRIO = ['what-is-this-page', 'what-is-not-built-yet', 'find-related-page'];

/** The state-conditioned slot 1 of the member record (AC-25 precedence). */
export function memberSlotOne(context: AssistantPageContext | null): string | null {
  if (!context || context.archived) return null;
  if (context.verification === 'verified') return 'revoke-verification';
  if (context.verification === 'unverified' && context.hasUnprovenContact)
    return 'verify-membership';
  return null;
}

function isPlaceholderKind(routePattern: string): boolean {
  const descriptor = routeDescriptor(routePattern);
  return (
    descriptor?.pageKind === 'placeholder' ||
    descriptor?.pageKind === 'dev' ||
    descriptor?.pageKind === 'unbuilt'
  );
}

function routeMatches(capability: AssistantCapability, routePattern: string): boolean {
  if (capability.routeScope === 'any-built') return true;
  if (capability.routeScope === 'placeholder') return isPlaceholderKind(routePattern);
  return capability.routes.includes(routePattern);
}

/**
 * Curated ids in order for a route, with the member record's slot 1 resolved by
 * precedence: Revoke when verified, else Verify when unverified with an
 * unproven owned contact, else omitted (its rank-2..6 neighbours stay).
 */
export function curatedIdsForRoute(
  routePattern: string,
  context: AssistantPageContext | null,
): readonly string[] {
  if (routePattern === '/members/:memberNo') {
    const slotOne = memberSlotOne(context);
    const rest = CURATED_SUGGESTIONS['/members/:memberNo']!.filter(
      (id) => id !== 'verify-membership' && id !== 'revoke-verification',
    );
    return slotOne ? [slotOne, ...rest] : rest;
  }

  const curated = CURATED_SUGGESTIONS[routePattern];
  if (curated) return curated;
  return isPlaceholderKind(routePattern) ? PLACEHOLDER_TRIO : GENERIC_TRIO;
}

function isEligible(
  capability: AssistantCapability,
  routePattern: string,
  context: AssistantPageContext | null,
): boolean {
  if (capability.unavailable) return false;
  if (capability.paletteOnly) return false;
  if (!routeMatches(capability, routePattern)) return false;
  if (capability.applies && !capability.applies(context)) return false;
  return true;
}

/**
 * Applies the optional per-route admin order to the eligible entries. Unknown,
 * malformed or out-of-set ids are ignored; an unranked capability keeps its
 * curated position after the overridden ones.
 */
export function applyOrderOverride(
  eligible: readonly AssistantCapability[],
  override: readonly string[] | null | undefined,
): readonly AssistantCapability[] {
  if (!override || override.length === 0) return eligible;
  const byId = new Map(eligible.map((capability) => [capability.id, capability]));
  const ordered: AssistantCapability[] = [];
  for (const id of override) {
    const capability = byId.get(id as AssistantCapability['id']);
    if (capability && !ordered.includes(capability)) ordered.push(capability);
  }
  return [...ordered, ...eligible.filter((capability) => !ordered.includes(capability))];
}

export interface SidebarSelection {
  readonly routePattern: string;
  /** Every eligible workflow for the page, in rank order (the View more grid). */
  readonly all: readonly AssistantCapability[];
  /** The first five eligible entries; never synthetic filler. */
  readonly shown: readonly AssistantCapability[];
  readonly hasMore: boolean;
}

export function selectSidebarWorkflows({
  routePattern,
  context,
  orderOverride,
}: {
  readonly routePattern: string;
  readonly context: AssistantPageContext | null;
  readonly orderOverride?: readonly string[] | null;
}): SidebarSelection {
  const curated = curatedIdsForRoute(routePattern, context);
  let eligible = curated
    .map((id) => ASSISTANT_CAPABILITIES.find((capability) => capability.id === id) ?? null)
    .filter((capability): capability is AssistantCapability => capability !== null)
    .filter((capability) => isEligible(capability, routePattern, context));

  // A route whose curated row has nothing eligible falls back to the generic
  // trio, so a block is never empty on a built page.
  if (eligible.length === 0) {
    eligible = GENERIC_TRIO.map((id) =>
      ASSISTANT_CAPABILITIES.find((capability) => capability.id === id)!,
    );
  }

  // The generic and placeholder trios keep their fixed order (AC-25).
  const ordered = CURATED_SUGGESTIONS[routePattern]
    ? applyOrderOverride(eligible, orderOverride)
    : eligible;
  const shown = ordered.slice(0, 5);
  return {
    routePattern,
    all: ordered,
    shown,
    hasMore: ordered.length > shown.length,
  };
}

/** The capability set the palette may match on a page (palette-only entries included). */
export function paletteCapabilitiesForRoute(
  routePattern: string | null,
  context: AssistantPageContext | null,
): readonly AssistantCapability[] {
  if (!routePattern) return [];
  return ASSISTANT_CAPABILITIES.filter((capability) => {
    if (!routeMatches(capability, routePattern)) return false;
    if (capability.applies && !capability.applies(context)) return false;
    return true;
  });
}

/** The live route pattern for a pathname (a thin alias the shell reads). */
export { routePatternForPath };
