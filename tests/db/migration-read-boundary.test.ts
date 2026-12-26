import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Migration-order guard (API spec Testing Decisions; ReadDb step 1): the migration runner takes
 * only the write `Db` seam and never reads DATABASE_READ_URL — the replica is never migrated
 * directly (round 4 Q9).
 */
describe('migration runner stays write-only', () => {
  const migrateSource = readFileSync(new URL('../../src/db/migrate.ts', import.meta.url), 'utf8');
  const migrateCliSource = readFileSync(
    new URL('../../src/db/migrate-cli.ts', import.meta.url),
    'utf8',
  );
  const workerSource = readFileSync(new URL('../../src/worker.ts', import.meta.url), 'utf8');

  it('takes the Db write seam, not ReadDb', () => {
    expect(migrateSource).toMatch(/import type \{ Db \} from '\.\/sql\.js'/);
    expect(migrateSource).toMatch(/export async function migrate\(db: Db\)/);
    expect(migrateSource).not.toMatch(/\bReadDb\b/);
  });

  it('never reads DATABASE_READ_URL in the migration CLI or worker', () => {
    expect(migrateCliSource).not.toMatch(/DATABASE_READ_URL/);
    expect(workerSource).not.toMatch(/DATABASE_READ_URL/);
    expect(migrateCliSource).toMatch(/DATABASE_URL/);
  });
});
