import type { AssistantSurfaceId } from './surfaces';

/** The member proof state the assistant may read; `null` before the page loads. */
export type AssistantVerification = 'unverified' | 'pending' | 'verified' | null;

/**
 * The typed minimal page context (decision 24): ids, enums and booleans only.
 * `displayLabel` is resolved client-side from the shared member label and stays
 * memory-only; no name, contact value or raw query enters it.
 */
export interface AssistantPageContext {
  readonly routePattern: string;
  readonly memberNo?: string;
  readonly displayLabel?: string;
  readonly verification: AssistantVerification;
  readonly archived: boolean;
  readonly hasUnprovenContact: boolean;
  readonly confirmed: boolean;
}

/**
 * The openers a page publishes for the dialogs and drawers it owns. The
 * assistant passes a return-focus callback; the page stores it and invokes it
 * when that dialog closes, so a page-owned close returns focus to the composer
 * without stealing focus while the dialog is open.
 */
export type AssistantSurfaceOpeners = Partial<
  Record<AssistantSurfaceId, (returnFocus?: () => void) => void>
>;

export interface PublishedPageContext {
  readonly context: AssistantPageContext;
  readonly openers: AssistantSurfaceOpeners;
}
