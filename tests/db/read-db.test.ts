import { describe, expect, it } from 'vitest';
import { createFallbackReadDb, openReadDb } from '../../src/db/read.js';
import type { Db, ReadDb, Row } from '../../src/db/sql.js';

interface RecordingLogger {
  infoLines: string[];
  warnLines: string[];
  logger: {
    info: (detail: object, message?: string) => void;
    warn: (detail: object, message?: string) => void;
  };
}

function recordingLogger(): RecordingLogger {
  const infoLines: string[] = [];
  const warnLines: string[] = [];
  return {
    infoLines,
    warnLines,
    logger: {
      info: (_detail, message) => {
        if (message) infoLines.push(message);
      },
      warn: (_detail, message) => {
        if (message) warnLines.push(message);
      },
    } as RecordingLogger['logger'],
  };
}

function writeHandle(rows: Row[], calls: string[]): Db {
  const db: Db = {
    async query<T extends Row = Row>(text: string): Promise<T[]> {
      calls.push(`write:${text}`);
      return rows as T[];
    },
    async exec(): Promise<void> {
      throw new Error('read seam must never call exec');
    },
    orm: {} as Db['orm'],
    async transaction<T>(): Promise<T> {
      throw new Error('read seam must never call transaction');
    },
    async close(): Promise<void> {},
  };
  return db;
}

function replicaHandle(rows: Row[], calls: string[], close?: () => void): ReadDb {
  return {
    async query<T extends Row = Row>(text: string): Promise<T[]> {
      calls.push(`replica:${text}`);
      return rows as T[];
    },
    ...(close ? { close } : {}),
  };
}

describe('DATABASE_READ_URL unset (single mode)', () => {
  it('aliases the write handle, creates no replica pool and never calls a replica', async () => {
    const calls: string[] = [];
    const write = writeHandle([{ source: 'write' }], calls);
    let created = false;
    const opened = openReadDb({
      writeDb: write,
      createReplica: () => {
        created = true;
        return replicaHandle([{ source: 'replica' }], calls);
      },
    });

    expect(opened.mode).toBe('single');
    expect(opened.readDb).toBe(write);
    expect(created).toBe(false);
    const rows = await opened.readDb.query('select 1');
    expect(rows).toEqual([{ source: 'write' }]);
    expect(calls).toEqual(['write:select 1']);
    await opened.close();
    await expect(write.query('select 2')).resolves.toEqual([{ source: 'write' }]);
  });
});

describe('DATABASE_READ_URL set (replica mode)', () => {
  it('routes reads to the replica only when healthy and closes only the replica pool', async () => {
    const calls: string[] = [];
    const write = writeHandle([{ source: 'write' }], calls);
    let closed = false;
    const opened = openReadDb({
      writeDb: write,
      readUrl: 'postgresql://reader@replica.example.test:5432/members',
      createReplica: (url) => {
        calls.push(`connect:${url}`);
        return {
          ...replicaHandle([{ source: 'replica' }], calls),
          close: async () => {
            closed = true;
          },
        };
      },
    });

    expect(opened.mode).toBe('replica');
    expect(opened.readDb).not.toBe(write);
    const rows = await opened.readDb.query('select 1');
    expect(rows).toEqual([{ source: 'replica' }]);
    expect(calls).toEqual([
      'connect:postgresql://reader@replica.example.test:5432/members',
      'replica:select 1',
    ]);
    await opened.close();
    expect(closed).toBe(true);
    // Closing the read seam never closes the write handle.
    await expect(write.query('select 2')).resolves.toEqual([{ source: 'write' }]);
  });

  it('falls back to write on a throwing replica, parks replica reads for the cool-down and recovers', async () => {
    const calls: string[] = [];
    let now = 1_000;
    const log = recordingLogger();
    let fail = true;
    const write = writeHandle([{ source: 'write' }], calls);
    const replica: ReadDb = {
      async query<T extends Row = Row>(text: string): Promise<T[]> {
        calls.push(`replica:${text}`);
        if (fail) throw new Error('replica unreachable');
        return [{ source: 'replica' }] as unknown as T[];
      },
    };
    const readDb = createFallbackReadDb({
      writeDb: write,
      replica,
      logger: log.logger as never,
      cooldownMs: 15_000,
      queryTimeoutMs: 100,
      now: () => now,
    });

    await expect(readDb.query('select a')).resolves.toEqual([{ source: 'write' }]);
    expect(log.warnLines).toHaveLength(1);
    expect(log.warnLines[0]).toMatch(/falling back to the write database/);
    expect(calls).toEqual(['replica:select a', 'write:select a']);

    // Inside the cool-down the replica is not tried again.
    now += 5_000;
    await expect(readDb.query('select b')).resolves.toEqual([{ source: 'write' }]);
    expect(calls).toEqual(['replica:select a', 'write:select a', 'write:select b']);

    // After the cool-down a healthy replica is used again and recovery is logged.
    fail = false;
    now += 11_000;
    await expect(readDb.query('select c')).resolves.toEqual([{ source: 'replica' }]);
    expect(log.infoLines).toHaveLength(1);
    expect(log.infoLines[0]).toMatch(/recovered/);
    expect(calls.at(-1)).toBe('replica:select c');
  });

  it('falls back to write when a replica query exceeds the bounded timeout', async () => {
    const calls: string[] = [];
    const log = recordingLogger();
    const write = writeHandle([{ source: 'write' }], calls);
    const hangingReplica: ReadDb = {
      query<T extends Row = Row>(): Promise<T[]> {
        calls.push('replica:hanging');
        return new Promise<T[]>(() => {});
      },
    };
    const readDb = createFallbackReadDb({
      writeDb: write,
      replica: hangingReplica,
      logger: log.logger as never,
      queryTimeoutMs: 15,
      cooldownMs: 1_000,
    });

    await expect(readDb.query('select slow')).resolves.toEqual([{ source: 'write' }]);
    expect(log.warnLines).toHaveLength(1);
    expect(calls).toEqual(['replica:hanging', 'write:select slow']);
  });
});
