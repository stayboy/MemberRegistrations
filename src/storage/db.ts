import type { DbClient } from '../db/sql.js';
import type { AssetLocator, AssetNamespace, AssetStore, AssetWrite } from './asset-store.js';
import type { FlierLocator, FlierStore, FlierWrite } from './flier-store.js';

/**
 * The register adapter: the bytes live in the row's `bytes` column, the
 * fallback when no object store is configured (N-9), so a clone with no bucket
 * still serves an asset. Reads answer the row's own bytes, so the served bytes
 * are the stored ones in both adapters.
 */
export function createDbAssetStore(): AssetStore {
  return {
    storage: 'db',

    async save(_namespace: AssetNamespace, _token: string, bytes: Uint8Array): Promise<AssetWrite> {
      // The caller puts these bytes in the row it inserts; the register is the
      // object, so there is nothing outside it to write.
      return { storageKey: null, inlineBytes: bytes };
    },

    async load(_namespace: AssetNamespace, locator: AssetLocator): Promise<Uint8Array | null> {
      return locator.inlineBytes;
    },

    async discard(): Promise<void> {
      // Deleting the row deletes the bytes; there is no second object.
    },
  };
}

/**
 * The flier adapter on the shared port: the same register `bytea` fallback,
 * with the flier table read as before so an old caller passing a bare locator
 * still gets the stored bytes.
 */
export function createDbFlierStore(db: DbClient): FlierStore {
  const assets = createDbAssetStore();
  return {
    storage: assets.storage,
    save(token: string, bytes: Uint8Array): Promise<FlierWrite> {
      return assets.save('fliers', token, bytes);
    },
    async load(locator: FlierLocator): Promise<Uint8Array | null> {
      const [row] = await db.query<{ bytes: Uint8Array | null }>(
        'select bytes from event_fliers where token = $1',
        [locator.token],
      );
      return row?.bytes ?? locator.inlineBytes;
    },
    discard(locator: FlierLocator): Promise<void> {
      return assets.discard('fliers', locator);
    },
  };
}
