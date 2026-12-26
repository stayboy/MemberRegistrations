import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, types, type PoolClient } from 'pg';
import * as schema from './schema.js';
import type { Db, DbClient, ReadDb, Row } from './sql.js';

// Calendar dates stay strings: a JS Date would reintroduce the timezone bug
// that date-only storage exists to avoid.
types.setTypeParser(1082, (value) => value);

/** Production adapter: one pooled connection string, real transactions. */
export function createPgDb(connectionString: string): Db {
  const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 10_000 });

  const client = (source: Pool | PoolClient): DbClient => ({
    async query<T extends Row = Row>(text: string, params?: readonly unknown[]): Promise<T[]> {
      const result = await source.query(text, params ? [...params] : undefined);
      return result.rows as T[];
    },
    async exec(text: string): Promise<void> {
      await source.query(text);
    },
    // Bound to the connection, so an ORM write inside transaction() joins it.
    orm: drizzle(source, { schema }),
  });

  return {
    ...client(pool),
    async transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
      const connection = await pool.connect();
      try {
        await connection.query('begin');
        const result = await fn(client(connection));
        await connection.query('commit');
        return result;
      } catch (error) {
        await connection.query('rollback');
        throw error;
      } finally {
        connection.release();
      }
    },
    close: () => pool.end(),
  };
}

/**
 * Optional read-replica adapter: a small separate pool with bounded connect
 * (~500 ms) and query (~1 s) timeouts. It exposes read `query` only; the
 * replica's read-only role is the backstop, never app dual writes.
 */
export function createPgReadDb(connectionString: string): ReadDb & { close(): Promise<void> } {
  const pool = new Pool({
    connectionString,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 500,
    query_timeout: 1_000,
    statement_timeout: 1_000,
  });

  return {
    async query<T extends Row = Row>(text: string, params?: readonly unknown[]): Promise<T[]> {
      const result = await pool.query(text, params ? [...params] : undefined);
      return result.rows as T[];
    },
    close: () => pool.end(),
  };
}
