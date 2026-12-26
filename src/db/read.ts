import type { Logger } from 'pino';
import { createPgReadDb } from './pg.js';
import type { Db, ReadDb, Row } from './sql.js';

/** The read database mode reported at boot (non-fatal /health detail lands with step 2). */
export type ReadMode = 'single' | 'replica';

/** Bounded read timeouts and the degraded cool-down (FR-MOB-117, Q6/Q7). */
export const READ_CONNECT_TIMEOUT_MS = 500;
export const READ_QUERY_TIMEOUT_MS = 1_000;
export const READ_DEGRADED_COOLDOWN_MS = 15_000;

export type ReadDbLogger = Pick<Logger, 'info' | 'warn'>;

export interface FallbackReadDbOptions {
  writeDb: ReadDb;
  replica: ReadDb;
  logger?: ReadDbLogger;
  /** Per-attempt bound on a replica query; default 1 s. */
  queryTimeoutMs?: number;
  /** How long a failure parks replica reads on the write database; default 15 s. */
  cooldownMs?: number;
  now?: () => number;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`read query timed out after ${ms}ms`));
    }, ms);
    timer.unref?.();
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

/**
 * Write-fallback read seam: a replica query that throws or exceeds the bounded
 * timeout degrades to the write database and parks replica reads for a short
 * cool-down, logging one line per failure/recovery. A healthy replica is used
 * directly; there is no SQL classifier, proxy or ORM middleware.
 */
export function createFallbackReadDb(options: FallbackReadDbOptions): ReadDb {
  const { writeDb, replica, logger } = options;
  const queryTimeoutMs = options.queryTimeoutMs ?? READ_QUERY_TIMEOUT_MS;
  const cooldownMs = options.cooldownMs ?? READ_DEGRADED_COOLDOWN_MS;
  const now = options.now ?? Date.now;
  let degradedUntil = 0;
  let degraded = false;

  return {
    async query<T extends Row = Row>(text: string, params?: readonly unknown[]): Promise<T[]> {
      const at = now();
      if (degraded && at < degradedUntil) {
        return writeDb.query<T>(text, params);
      }
      try {
        const rows = await withTimeout(replica.query<T>(text, params), queryTimeoutMs);
        if (degraded) {
          degraded = false;
          degradedUntil = 0;
          logger?.info(
            { readMode: 'replica' },
            'read database recovered; routing allowlisted reads to the replica',
          );
        }
        return rows;
      } catch (error) {
        degraded = true;
        degradedUntil = at + cooldownMs;
        logger?.warn(
          {
            readMode: 'replica',
            fallback: 'write',
            reason: error instanceof Error ? error.message : String(error),
          },
          'read database unavailable; falling back to the write database for reads',
        );
        return writeDb.query<T>(text, params);
      }
    },
  };
}

export interface OpenReadDbOptions {
  writeDb: Db;
  /** `DATABASE_READ_URL`; unset keeps single-database mode. */
  readUrl?: string;
  logger?: ReadDbLogger;
  queryTimeoutMs?: number;
  cooldownMs?: number;
  /** Test seam: builds the replica handle only when a URL is configured. */
  createReplica?: (connectionString: string) => ReadDb & { close?: () => Promise<void> };
}

export interface OpenedReadDb {
  readDb: ReadDb;
  mode: ReadMode;
  close(): Promise<void>;
}

/**
 * Resolve the app's read handle. With no `DATABASE_READ_URL` the write handle
 * is aliased directly and no replica pool is created (single mode). With a URL
 * a separate bounded `pg` pool backs allowlisted reads through the fallback
 * wrapper (replica mode).
 */
export function openReadDb(options: OpenReadDbOptions): OpenedReadDb {
  if (!options.readUrl) {
    return {
      readDb: options.writeDb,
      mode: 'single',
      close: async () => {},
    };
  }
  const replica = (options.createReplica ?? createPgReadDb)(options.readUrl);
  const readDb = createFallbackReadDb({
    writeDb: options.writeDb,
    replica,
    ...(options.logger ? { logger: options.logger } : {}),
    ...(options.queryTimeoutMs !== undefined ? { queryTimeoutMs: options.queryTimeoutMs } : {}),
    ...(options.cooldownMs !== undefined ? { cooldownMs: options.cooldownMs } : {}),
  });
  return {
    readDb,
    mode: 'replica',
    close: async () => {
      await replica.close?.();
    },
  };
}
