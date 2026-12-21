import { PgBoss, fromPglite, type PGliteLike, type QueuePolicy } from 'pg-boss';
import { PGBOSS_PACKAGE_VERSION, PGBOSS_SCHEMA_VERSION } from '../db/pgboss-schema.js';
import type { Db } from '../db/sql.js';
import type { EnqueueOptions, JobHandler, Queue, QueueJob } from './port.js';

/** pg-boss owns this schema; it is the documented exception to the ORM mirror (AGENTS 12). */
export const PGBOSS_SCHEMA = 'pgboss';

/**
 * Where pg-boss itself connects. The engine is passed for PGlite so the queue
 * runs in the *same* embedded database as the repositories, not a second one.
 */
export type QueueConnection =
  { driver: 'pglite'; engine: PGliteLike } | { driver: 'pg'; connectionString: string };

export interface QueueRetryPolicy {
  /**
   * Retries after the first attempt, pg-boss's own vocabulary. The default of
   * 4 is FR-21's "at most 5 attempts": the initial run plus four retries.
   */
  limit?: number;
  /** Base delay in seconds. */
  delaySeconds?: number;
  /** Exponential backoff between retries. */
  backoff?: boolean;
}

/**
 * Bounds for the connection-phase retry in `start()`. A connect timeout is
 * transient (the database is restarting, DNS is not yet up); a schema mismatch
 * is not, and it is checked before this ladder ever runs.
 */
export interface QueueStartRetryPolicy {
  /** Total attempts, including the first one. */
  attempts?: number;
  /** Wait after the first failed attempt in milliseconds; doubles per attempt. */
  baseDelayMs?: number;
  /** Ceiling for one wait, so the ladder stays bounded. */
  maxDelayMs?: number;
}

export interface PgBossQueueOptions {
  /**
   * The register's own handle. Used for the schema-version boot check, and so
   * a test can read the queue's rows without a second connection.
   */
  db: Db;
  connection: QueueConnection;
  retry?: QueueRetryPolicy;
  /** Bounds for retrying `start()`'s connection phase. */
  startRetry?: QueueStartRetryPolicy;
  /**
   * pg-boss queue policy. `exclusive` (the default) holds at most one live job
   * per singleton key, which is the spec's "one job per unit" (N-8). A keyless
   * job is that queue's single unnamed unit, so a kind whose work is not
   * keyed should use `standard`, which allows any number of live jobs.
   */
  policy?: QueuePolicy;
  /**
   * Per-kind override of `policy`. A keyless kind and a keyed kind cannot share
   * one policy in the same worker — `exclusive` would collapse every keyless
   * job onto a single unnamed unit — so the choice is made here rather than for
   * the whole adapter. The port stays free of the vocabulary.
   */
  policyByKind?: Record<string, QueuePolicy>;
  /** Jobs of one kind a single worker process runs at once (spec: 5 per channel). */
  concurrency?: number;
  pollingIntervalSeconds?: number;
  /** Receives lifecycle lines; the worker wires it to its logger. */
  log?: (line: string) => void;
  /**
   * Test seam: receives each pg-boss instance as it is constructed, before
   * `start()`. The adapter attaches its own listeners first, so a suite can
   * emit a lifecycle event or script a failed start without reimplementing
   * pg-boss.
   */
  onInstance?: (boss: PgBoss) => void;
}

const DEFAULT_RETRY: Required<QueueRetryPolicy> = {
  // pg-boss counts retries after the first attempt, so 4 is five attempts.
  limit: 4,
  delaySeconds: 30,
  backoff: true,
};

const DEFAULT_START_RETRY: Required<QueueStartRetryPolicy> = {
  // Five attempts, exponential from ~1s: 1s, 2s, 4s, 8s — about 15s in total.
  // Long enough to ride out a restarting database, short enough that a dead one
  // still surfaces to the supervisor promptly.
  attempts: 5,
  baseDelayMs: 1000,
  maxDelayMs: 15_000,
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The dead-letter queue for a kind. Readable as any other pg-boss queue. */
export function deadLetterFor(kind: string): string {
  return `${kind}.dead-letter`;
}

/**
 * The boot check (round doc decision 3). pg-boss's own assertion when
 * `migrate: false` finds the wrong version does not say what to do about a
 * vendored DDL file, so this runs first and names the expected version, the
 * generator and the file to commit.
 */
function schemaMismatch(found: string): string {
  return (
    `pg-boss schema check failed: expected pgboss schema version ${PGBOSS_SCHEMA_VERSION} ` +
    `(pg-boss ${PGBOSS_PACKAGE_VERSION}), found ${found}. Regenerate the vendored DDL with ` +
    '`node scripts/pgboss-schema.mjs`, commit `src/db/pgboss-schema.ts`, then run `npm run db:migrate`.'
  );
}

/**
 * The pg-boss adapter.
 *
 * `migrate: false` always: the tracked runner applied `0031_pgboss_schema`, so
 * a start that finds a different version is a deployment defect, not something
 * the library may repair. The retry ladder, the dead-letter queue and the
 * concurrency live here rather than in the port, because they are pg-boss's
 * vocabulary and the domain must not learn it.
 */
export function createPgBossQueue(options: PgBossQueueOptions): Queue {
  const retry = { ...DEFAULT_RETRY, ...options.retry };
  const startRetry = { ...DEFAULT_START_RETRY, ...options.startRetry };
  const attempts = Math.max(1, startRetry.attempts);
  const concurrency = options.concurrency ?? 5;
  const pollingIntervalSeconds = options.pollingIntervalSeconds ?? 2;
  const log = options.log ?? (() => {});

  const handlers = new Map<string, JobHandler>();
  let boss: PgBoss | undefined;
  let started = false;

  function instance(): PgBoss {
    const created =
      options.connection.driver === 'pglite'
        ? new PgBoss({
            db: fromPglite(options.connection.engine),
            backend: 'pglite',
            schema: PGBOSS_SCHEMA,
            migrate: false,
          })
        : new PgBoss({
            connectionString: options.connection.connectionString,
            backend: 'postgres',
            schema: PGBOSS_SCHEMA,
            migrate: false,
          });

    // pg-boss surfaces connection failures as an `error` event. An EventEmitter
    // with no listener throws on the emitting stack, which is how a connect
    // timeout killed the worker on 2026-12-19. Log it and stay alive: the tick
    // works against the database directly, and a failed enqueue is already
    // caught and logged by its caller.
    created.on('error', (error) => {
      log(`queue: pg-boss error: ${error.message}`);
    });
    options.onInstance?.(created);
    return created;
  }

  async function assertSchemaVersion(): Promise<void> {
    let rows: Array<{ version: number | string }>;
    try {
      rows = await options.db.query<{ version: number | string }>(
        `select version from ${PGBOSS_SCHEMA}.version order by version desc limit 1`,
      );
    } catch (error) {
      throw new Error(
        schemaMismatch(`no ${PGBOSS_SCHEMA}.version table (${(error as Error).message})`),
        { cause: error },
      );
    }
    const found = rows[0] ? Number(rows[0].version) : Number.NaN;
    if (found !== PGBOSS_SCHEMA_VERSION) {
      throw new Error(schemaMismatch(Number.isNaN(found) ? 'no row' : String(found)));
    }
  }

  async function register(instance: PgBoss, kind: string, handler: JobHandler): Promise<void> {
    const deadLetter = deadLetterFor(kind);
    // The policy is per kind: a keyless kind must not inherit `exclusive`, which
    // would collapse every keyless job onto the queue's single unnamed unit.
    const policy: QueuePolicy = options.policyByKind?.[kind] ?? options.policy ?? 'exclusive';
    // The dead letter must exist before the queue that references it; a failed
    // job there is terminal and is only read, never worked.
    await instance.createQueue(deadLetter, { retryLimit: 0 });
    await instance.createQueue(kind, {
      policy,
      retryLimit: retry.limit,
      retryDelay: retry.delaySeconds,
      retryBackoff: retry.backoff,
      deadLetter,
    });
    await instance.work(
      kind,
      { batchSize: 1, localConcurrency: concurrency, pollingIntervalSeconds },
      async (jobs) => {
        for (const job of jobs) {
          const queued: QueueJob = { id: job.id, kind, payload: job.data };
          await handler(queued);
        }
      },
    );
  }

  return {
    work<T = unknown>(kind: string, handler: JobHandler<T>): void {
      if (started) throw new Error('queue.work() must be called before queue.start()');
      handlers.set(kind, handler as JobHandler);
    },

    async enqueue(kind: string, payload: unknown, enqueueOptions: EnqueueOptions = {}) {
      if (!boss) throw new Error(`queue.enqueue(${kind}) was called before queue.start()`);
      const sendOptions: {
        singletonKey?: string;
        startAfter?: Date;
        retryLimit?: number;
      } = {};
      if (enqueueOptions.singletonKey !== undefined) {
        sendOptions.singletonKey = enqueueOptions.singletonKey;
      }
      if (enqueueOptions.startAfter !== undefined) {
        sendOptions.startAfter = enqueueOptions.startAfter;
      }
      if (enqueueOptions.attempts !== undefined) {
        sendOptions.retryLimit = Math.max(0, enqueueOptions.attempts - 1);
      }
      const data = payload === undefined ? null : (payload as object | null);
      return boss.send(kind, data, sendOptions);
    },

    async start(): Promise<void> {
      if (started) return;

      // The schema check is a deployment defect when it fails, so it stays
      // outside the retry ladder and fails immediately.
      await assertSchemaVersion();

      let fresh: PgBoss | undefined;
      let lastError: unknown;
      for (let attempt = 1; attempt <= attempts; attempt += 1) {
        const candidate = instance();
        try {
          await candidate.start();
          fresh = candidate;
          break;
        } catch (error) {
          lastError = error;
          await candidate.stop({ graceful: false }).catch(() => {});
          if (attempt === attempts) break;
          const delayMs = Math.min(
            startRetry.baseDelayMs * 2 ** (attempt - 1),
            startRetry.maxDelayMs,
          );
          log(
            `queue: start attempt ${attempt}/${attempts} failed (${messageOf(error)}); ` +
              `retrying in ${delayMs}ms`,
          );
          await sleep(delayMs);
        }
      }
      if (!fresh) {
        // Exhausted: throw so the worker exits non-zero, but leave one line a
        // supervisor can read as "the database is genuinely unreachable".
        log(`queue: start failed after ${attempts} attempt(s): ${messageOf(lastError)}`);
        throw lastError;
      }

      try {
        for (const [kind, handler] of handlers) {
          await register(fresh, kind, handler);
        }
      } catch (error) {
        await fresh.stop({ graceful: false }).catch(() => {});
        throw error;
      }
      boss = fresh;
      started = true;
      log(`queue: started ${handlers.size} handler(s) on pg-boss ${PGBOSS_PACKAGE_VERSION}`);
    },

    async stop(): Promise<void> {
      const current = boss;
      boss = undefined;
      started = false;
      if (!current) return;
      await current.stop({ graceful: true, timeout: 5000 });
      log('queue: stopped');
    },
  };
}
