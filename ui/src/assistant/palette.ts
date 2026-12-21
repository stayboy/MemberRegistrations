import type { AssistantCapability } from './capabilities';
import { paletteCapabilitiesForRoute, selectSidebarWorkflows } from './selector';
import type { AssistantPageContext } from './types';

/**
 * The deterministic composer palette (decision 26): trim and lowercase, an exact
 * label, then a label prefix, then token/substring matching over labels, aliases
 * and pre-prompts. No fuzzy edit distance and no model call.
 *
 * A contact-like value is caught before any member read and is held only for the
 * owning `FindByContactDialog`; the transcript never echoes it.
 */
export type PaletteResult =
  | { readonly kind: 'capability'; readonly capability: AssistantCapability }
  | { readonly kind: 'choices'; readonly capabilities: readonly AssistantCapability[] }
  | { readonly kind: 'contact'; readonly value: string }
  | { readonly kind: 'member-search'; readonly query: string }
  | {
      readonly kind: 'refusal';
      readonly message: string;
      readonly suggestions: readonly AssistantCapability[];
    };

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_PATTERN = /\+?\d[\d\s().-]{5,}\d/;

/** A phone-ish or email-ish value in the officer's text, or `null`. */
export function contactValueIn(text: string): string | null {
  const email = EMAIL_PATTERN.exec(text);
  if (email) return email[0];

  const phone = PHONE_PATTERN.exec(text);
  if (!phone) return null;
  const digits = phone[0].replace(/\D/g, '');
  return digits.length >= 7 ? phone[0].trim() : null;
}

export function isContactLike(text: string): boolean {
  return contactValueIn(text) !== null;
}

function haystack(capability: AssistantCapability): string {
  return [capability.label, ...capability.aliases, capability.preprompt].join(' ').toLowerCase();
}

function tokenise(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);
}

/** Matches a composer value against the page's capabilities. */
export function matchPalette({
  text,
  routePattern,
  context,
}: {
  readonly text: string;
  readonly routePattern: string | null;
  readonly context: AssistantPageContext | null;
}): PaletteResult {
  const trimmed = text.trim();
  const normalised = trimmed.toLowerCase();
  const capabilities = paletteCapabilitiesForRoute(routePattern, context);

  if (trimmed.length === 0) {
    return {
      kind: 'refusal',
      message: 'Type a workflow name or a question about this page.',
      suggestions: selectSidebarWorkflows({ routePattern: routePattern ?? '', context }).shown,
    };
  }

  const contact = contactValueIn(trimmed);
  if (contact) return { kind: 'contact', value: contact };

  const exact = capabilities.filter((capability) => capability.label.toLowerCase() === normalised);
  if (exact.length === 1) return { kind: 'capability', capability: exact[0]! };

  const prefix = capabilities.filter((capability) =>
    capability.label.toLowerCase().startsWith(normalised),
  );
  if (prefix.length === 1) return { kind: 'capability', capability: prefix[0]! };
  if (prefix.length > 1) return { kind: 'choices', capabilities: capToFour(prefix) };

  const tokens = tokenise(trimmed);
  const matched =
    tokens.length === 0
      ? []
      : capabilities.filter((capability) => {
          const value = haystack(capability);
          return tokens.every((token) => value.includes(token));
        });
  if (matched.length === 1) return { kind: 'capability', capability: matched[0]! };
  if (matched.length > 1) return { kind: 'choices', capabilities: capToFour(matched) };

  // A members-capable page reads the register by name or member number.
  if (
    capabilities.some((capability) => capability.id === 'find-member') &&
    /^[A-Za-z0-9][A-Za-z0-9 _-]{1,63}$/.test(trimmed)
  ) {
    return { kind: 'member-search', query: trimmed };
  }

  return {
    kind: 'refusal',
    message:
      'I could not match that to a workflow on this page. Try one of the suggestions or reword it.',
    suggestions: selectSidebarWorkflows({ routePattern: routePattern ?? '', context }).shown.slice(
      0,
      3,
    ),
  };
}

function capToFour(matches: readonly AssistantCapability[]): readonly AssistantCapability[] {
  return matches.slice(0, 4);
}
