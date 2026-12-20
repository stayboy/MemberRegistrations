import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PgBoss } from 'pg-boss';
import { migrate } from '../../src/db/migrate.js';
import { createPglite, type PgliteHandle } from '../../src/db/pglite.js';
import { PGBOSS_SCHEMA_VERSION } from '../../src/db/pgboss-schema.js';
import type { Db } from '../../src/db/sql.js';
import { createPgBossQueue } from '../../src/queue/pgboss.js';
import type { Queue } from '../../src/queue/port.js';

/**
 * The worker must survive the two failures that killed it on 2026-12-19/20:
 * a pg-boss connection error emitted mid-run, and a transient connect timeout
 * during `start()`. The schema-version check stays fatal and runs before any
 * retry.
 *
 * These tests drive the real PGlite-backed pg-boss. The only seam is
 * `onInstance`, which hands the suite the instance the adapter built so it can
 * emit a lifecycle event or script a failed `start()`; everything else (the
 * schema check, the real start, the worker, the job table) is production code.
 */
const TEST_RETRY = { delaySeconds: 0, backoff: false };
const TEST_POLLING_SECONDS = 0.5;

type Payload = { value: number };

async function waitFor<T>(
  read: () => Promise<T | undefined | null>,
  what: string,
  timeoutMs = 12_000,
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await read();
    if (value !== undefined && value !== null) return value;
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

async function jobState(db: Db, id: string): Promise<string | undefined> {
  const [row] = await db.query<{ state: string }>('select state from pgboss.job where id = $1', [
    id,
  ]);
  return row?.state;
}

function baseOptions(
  handle: PgliteHandle,
  log: (line: string) => void,
): Parameters<typeof createPgBossQueue>[0] {
  return {
    db: handle.db,
    connection: { driver: 'pglite', engine: handle.engine },
    retry: TEST_RETRY,
    pollingIntervalSeconds: TEST_POLLING_SECONDS,
    log,
  };
}

describe('pg-boss resilience', () => {
  let handle: PgliteHandle;

  beforeAll(async () => {
    handle = await createPglite();
    await migrate(handle.db);
  });

  afterAll(async () => {
    await handle?.db.close();
  });

  it('logs an emitted error and keeps working instead of crashing', async () => {
    const logs: string[] = [];
    const instances: PgBoss[] = [];
    const completed: string[] = [];
    const queue: Queue = createPgBossQueue({
      ...baseOptions(handle, (line) => logs.push(line)),
      onInstance: (boss) => instances.push(boss),
    });
    queue.work<Payload>('resilience-error', async (job) => {
      completed.push(job.id);
    });

    try {
      await queue.start();
      expect(instances).toHaveLength(1);
      const boss = instances[0]!;

      // An EventEmitter with no `error` listener throws on the emitting stack;
      // that is exactly how the 2026-12-19 connect timeout killed the worker.
      expect(() =>
        boss.emit(
          'error',
          new Error('timeout exceeded when trying to connect (Queue: notification.send)'),
        ),
      ).not.toThrow();

      expect(logs.join('\n')).toContain('timeout exceeded when trying to connect');

      // The queue is still alive: a job enqueued after the error is claimed
      // and completed by the running worker.
      const id = await queue.enqueue(
        'resilience-error',
        { value: 1 },
        { singletonKey: 'after-error' },
      );
      expect(id).toEqual(expect.any(String));
      await waitFor(async () => {
        const state = await jobState(handle.db, id!);
        return state === 'completed' ? state : undefined;
      }, 'the job enqueued after the emitted error to complete');
      expect(completed).toContain(id);
    } finally {
      await queue.stop();
    }
  });

  it('retries a transient connect failure and starts within bounds', async () => {
    const logs: string[] = [];
    let starts = 0;
    const completed: string[] = [];
    const queue: Queue = createPgBossQueue({
      ...baseOptions(handle, (line) => logs.push(line)),
      startRetry: { attempts: 3, baseDelayMs: 5 },
      onInstance: (boss) => {
        const realStart = boss.start.bind(boss);
        boss.start = async () => {
          starts += 1;
          if (starts <= 2) {
            throw new Error('timeout exceeded when trying to connect (Queue: notification.send)');
          }
          return realStart();
        };
      },
    });
    queue.work<Payload>('resilience-retry', async (job) => {
      completed.push(job.id);
    });

    try {
      await queue.start();
      expect(starts).toBe(3);
      expect(logs.filter((line) => line.includes('retrying in'))).toHaveLength(2);

      const id = await queue.enqueue('resilience-retry', { value: 2 }, { singletonKey: 'retried' });
      await waitFor(async () => {
        const state = await jobState(handle.db, id!);
        return state === 'completed' ? state : undefined;
      }, 'the job to complete after a retried start');
      expect(completed).toContain(id);
    } finally {
      await queue.stop();
    }
  });

  it('fails after the bounded attempts instead of retrying forever', async () => {
    const logs: string[] = [];
    let starts = 0;
    const queue: Queue = createPgBossQueue({
      ...baseOptions(handle, (line) => logs.push(line)),
      startRetry: { attempts: 3, baseDelayMs: 5 },
      onInstance: (boss) => {
        boss.start = async () => {
          starts += 1;
          throw new Error('timeout exceeded when trying to connect (Queue: notification.send)');
        };
      },
    });

    const failure = await queue.start().then(
      () => null,
      (error: Error) => error,
    );

    expect(failure?.message).toContain('timeout exceeded when trying to connect');
    expect(starts).toBe(3);
    expect(logs.filter((line) => line.includes('retrying in'))).toHaveLength(2);
    // The supervisor needs one clear line saying the database is dead.
    expect(logs.some((line) => /start failed after 3 attempt/.test(line))).toBe(true);
  });

  it('fails a schema mismatch immediately, before any retry', async () => {
    const logs: string[] = [];
    let instances = 0;
    await handle.db.query('update pgboss.version set version = $1', [PGBOSS_SCHEMA_VERSION - 1]);
    const queue = createPgBossQueue({
      ...baseOptions(handle, (line) => logs.push(line)),
      startRetry: { attempts: 5, baseDelayMs: 5 },
      onInstance: () => {
        instances += 1;
      },
    });

    try {
      const failure = await queue.start().then(
        () => null,
        (error: Error) => error,
      );
      expect(failure?.message).toContain(`expected pgboss schema version ${PGBOSS_SCHEMA_VERSION}`);
      // No connection was attempted and nothing waited on a backoff.
      expect(instances).toBe(0);
      expect(logs.filter((line) => line.includes('retrying in'))).toHaveLength(0);
    } finally {
      // Restore the version so the shared engine is left usable for `afterAll`.
      await handle.db.query('update pgboss.version set version = $1', [PGBOSS_SCHEMA_VERSION]);
    }
  });
});
