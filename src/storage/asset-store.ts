/**
 * The shared asset-store port (member-registrations-event-occurrence-media.md
 * Q17, extracted from the flier store).
 *
 * An asset is one object addressed by a namespace and a token: `fliers/<token>`
 * for the plan-owned public poster and `media/<token>` for occurrence media.
 * The row in the register names the store, so the same code runs against a
 * `bytea` column locally and any S3-compatible target in a hosted deployment.
 * Nothing here knows a vendor's vocabulary, and no bucket is ever exposed: the
 * app streams every download itself.
 */
export type AssetNamespace = 'fliers' | 'media';

export interface AssetWrite {
  /** The object key, for a store that keeps bytes outside the register. */
  storageKey: string | null;
  /** The bytes, for the store that keeps them in the register. */
  inlineBytes: Uint8Array | null;
}

/** Where a stored asset is, as the row recorded it. */
export interface AssetLocator {
  token: string;
  storageKey: string | null;
  /** The row's `bytes`, when the `db` store is configured. */
  inlineBytes: Uint8Array | null;
}

export interface AssetStore {
  readonly storage: 'db' | 's3';
  save(
    namespace: AssetNamespace,
    token: string,
    bytes: Uint8Array,
    contentType?: string,
  ): Promise<AssetWrite>;
  /** The object's bytes, or null when the store no longer has it. */
  load(namespace: AssetNamespace, locator: AssetLocator): Promise<Uint8Array | null>;
  /** Removes the object; removing one that is already gone is not an error. */
  discard(namespace: AssetNamespace, locator: AssetLocator): Promise<void>;
}

/** The storage key every adapter uses inside its namespace. */
export function assetStorageKey(namespace: AssetNamespace, token: string): string {
  return `${namespace}/${token}`;
}
