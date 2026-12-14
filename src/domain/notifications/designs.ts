/**
 * Plan design keys and resolution (N-9, FR-22; migration 0043).
 *
 * A plan revision carries a design set: at most one `default` design plus
 * per-slot entries keyed by slot identity `(kind, position_in_kind)`. The wire
 * key is `default` or `<kind>-<positionInKind>` with the 1-based position in
 * its kind (e.g. `reminder-2`); labels are derived from the slot, never free
 * text. A slot resolves own design -> explicit-none marker -> plan default ->
 * text-only; a marker row (token NULL) stops the chain at that slot.
 */

export const DESIGN_DEFAULT_KEY = 'default';

export type DesignKey =
  | { type: 'default'; key: string }
  | { type: 'slot'; key: string; kind: string; positionInKind: number };

const SLOT_KEY_PATTERN = /^(announce|reminder|starts|last)-([1-9][0-9]*)$/;

/** The derived key for one slot identity. */
export function designKeyFor(kind: string, positionInKind: number): string {
  return `${kind}-${positionInKind}`;
}

/** Parse a wire design key; `null` when it is neither `default` nor `<kind>-<position>`. */
export function parseDesignKey(key: string): DesignKey | null {
  if (key === DESIGN_DEFAULT_KEY) return { type: 'default', key };
  const match = SLOT_KEY_PATTERN.exec(key);
  if (!match) return null;
  return { type: 'slot', key, kind: match[1]!, positionInKind: Number(match[2]) };
}

export function isDesignKey(key: string): boolean {
  return parseDesignKey(key) !== null;
}

/** One design-set entry as the resolution reads it: a design (token) or a marker (no token). */
export interface DesignEntryLike {
  designKey: string;
  token: string | null;
}

export type DesignResolutionState = 'own' | 'explicit_none' | 'plan_default' | 'text_only';

export interface DesignResolution<E extends DesignEntryLike = DesignEntryLike> {
  state: DesignResolutionState;
  /** The resolved row: the own/default design, or the marker that stopped the chain. */
  entry: E | null;
}

/**
 * Resolve one slot key against a revision's design set, keyed by `designKey`.
 * A `default` marker resolves a slot that reaches it as explicit none (the
 * marker row), so the chain's last step is still a row when one exists.
 */
export function resolveDesign<E extends DesignEntryLike>(
  entries: ReadonlyMap<string, E>,
  slotKey: string,
): DesignResolution<E> {
  const own = entries.get(slotKey);
  if (own) {
    return own.token !== null
      ? { state: 'own', entry: own }
      : { state: 'explicit_none', entry: own };
  }
  const fallback = entries.get(DESIGN_DEFAULT_KEY);
  if (fallback) {
    return fallback.token !== null
      ? { state: 'plan_default', entry: fallback }
      : { state: 'explicit_none', entry: fallback };
  }
  return { state: 'text_only', entry: null };
}

/** The keys a schedule carries: `default` plus one key per slot identity. */
export function scheduledDesignKeys(
  slots: readonly { kind: string; positionInKind: number | null }[],
): Set<string> {
  const keys = new Set<string>([DESIGN_DEFAULT_KEY]);
  for (const slot of slots) {
    if (slot.positionInKind !== null) keys.add(designKeyFor(slot.kind, slot.positionInKind));
  }
  return keys;
}
