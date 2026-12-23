import { randomUUID } from 'node:crypto';
import { ConflictError, ValidationError } from '../errors/domain-errors.js';
import { sqlState } from '../errors/sqlstate.js';
import type { Db, DbClient, Row } from '../db/sql.js';
import type {
  UssdMenuAuditEntry,
  UssdMenuBlockResult,
  UssdMenuLanding,
  UssdMenuUnblockResult,
} from '../schemas/ussd-menu.js';
import {
  USSD_DOMAINS,
  domainForScreen,
  domainLabel,
  domainState,
  isUssdScreenKey,
  screenLabel,
  type UssdScreenKey,
} from '../ussd/screens.js';

/**
 * Admin USSD feature blocks (round 3). Current state is one row per blocked
 * child screen; every block or unblock appends one audit row per screen, sharing
 * a batch id, actor, reason (null on unblock) and timestamp. The batch block is
 * atomic: unknown or already-blocked keys refuse the whole request with
 * `409 stale_selection` and zero writes.
 */

interface AuditRow extends Row {
  id: string;
  batch_id: string;
  screen_key: string;
  domain: string;
  blocked: boolean;
  actor: string;
  reason: string | null;
  at: Date | string;
}

function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toAudit(row: AuditRow): UssdMenuAuditEntry {
  return {
    id: row.id,
    batchId: row.batch_id,
    domain: row.domain,
    domainLabel: domainLabel(row.domain),
    screenKey: row.screen_key,
    screenLabel: screenLabel(row.screen_key),
    blocked: row.blocked,
    actor: row.actor,
    reason: row.reason,
    at: iso(row.at),
  };
}

/** Every currently blocked child screen key. */
export async function listBlockedScreenKeys(client: DbClient): Promise<Set<UssdScreenKey>> {
  const rows = await client.query<{ screen_key: string }>(
    'select screen_key from ussd_screen_blocks where blocked = true',
  );
  const blocked = new Set<UssdScreenKey>();
  for (const row of rows) {
    if (isUssdScreenKey(row.screen_key)) blocked.add(row.screen_key);
  }
  return blocked;
}

export async function readUssdMenu(db: DbClient): Promise<UssdMenuLanding> {
  const blocked = await listBlockedScreenKeys(db);
  const auditRows = await db.query<AuditRow>(
    `select id, batch_id, screen_key, domain, blocked, actor, reason, at
       from ussd_feature_block_events
      order by at desc, id desc
      limit 50`,
  );
  const [count] = await db.query<{ total: number | string }>(
    'select count(*)::int as total from ussd_feature_block_events',
  );
  return {
    domains: USSD_DOMAINS.map((domain) => {
      const blockedCount = domain.screens.filter((screen) => blocked.has(screen.key)).length;
      return {
        key: domain.key,
        label: domain.label,
        state: domainState(domain.key, blocked),
        childCount: domain.screens.length,
        blockedCount,
        screens: domain.screens.map((screen) => ({
          key: screen.key,
          label: screen.label,
          blocked: blocked.has(screen.key),
        })),
      };
    }),
    audit: auditRows.map(toAudit),
    auditTotal: Number(count?.total ?? 0),
  };
}

/** The reason is required for blocking only: trimmed, 1-500 characters. */
export function validateBlockReason(raw: string | null | undefined): string {
  const reason = typeof raw === 'string' ? raw.trim() : '';
  if (reason.length === 0) {
    throw new ValidationError('A reason is required before you can block.', 'reason_required');
  }
  if (reason.length > 500) {
    throw new ValidationError('The reason must be at most 500 characters.', 'reason_too_long');
  }
  return reason;
}

export async function blockUssdScreens(
  db: Db,
  input: { screenKeys: readonly string[]; reason?: string | null },
  actor: string,
): Promise<UssdMenuBlockResult> {
  const reason = validateBlockReason(input.reason);
  const keys = [...new Set(input.screenKeys)];
  if (keys.length === 0) {
    throw new ValidationError('Select at least one screen to block.', 'validation_error');
  }
  const batchId = randomUUID();
  const at = new Date();
  try {
    return await db.transaction(async (tx) => {
      const unknown = keys.filter((key) => !isUssdScreenKey(key));
      if (unknown.length > 0) {
        throw new ConflictError(
          `One or more selected screens are no longer available: ${unknown.join(', ')}`,
          'stale_selection',
        );
      }
      const screenKeys = keys as UssdScreenKey[];
      const rows = await tx.query<{ screen_key: string }>(
        'select screen_key from ussd_screen_blocks where screen_key = any($1::text[])',
        [screenKeys],
      );
      if (rows.length > 0) {
        throw new ConflictError(
          `One or more selected screens are already blocked: ${rows
            .map((row) => row.screen_key)
            .join(', ')}`,
          'stale_selection',
        );
      }
      for (const screenKey of screenKeys) {
        const domain = domainForScreen(screenKey).key;
        await tx.query(
          `insert into ussd_screen_blocks (screen_key, domain, blocked, updated_by, updated_at)
           values ($1, $2, true, $3, $4)`,
          [screenKey, domain, actor, at],
        );
        await tx.query(
          `insert into ussd_feature_block_events
             (screen_key, domain, blocked, actor, reason, batch_id, at)
           values ($1, $2, true, $3, $4, $5, $6)`,
          [screenKey, domain, actor, reason, batchId, at],
        );
      }
      return { blocked: screenKeys, batchId };
    });
  } catch (error) {
    // Two officers racing the same screen both pass the pre-check; the PK
    // refusal is the same atomic stale selection, never a 500.
    if (sqlState(error) === '23505') {
      throw new ConflictError(
        'One or more selected screens are already blocked.',
        'stale_selection',
      );
    }
    throw error;
  }
}

/** Unblocking is per screen, with no reason; the audit row records blocked=false and null. */
export async function unblockUssdScreen(
  db: Db,
  input: { screenKey: string },
  actor: string,
): Promise<UssdMenuUnblockResult> {
  if (!isUssdScreenKey(input.screenKey)) {
    throw new ValidationError(`${input.screenKey} is not a USSD screen.`, 'validation_error');
  }
  const screenKey = input.screenKey as UssdScreenKey;
  const domain = domainForScreen(screenKey).key;
  const batchId = randomUUID();
  const at = new Date();
  return db.transaction(async (tx) => {
    const rows = await tx.query<{ screen_key: string }>(
      'select screen_key from ussd_screen_blocks where screen_key = $1',
      [screenKey],
    );
    if (rows.length === 0) {
      throw new ConflictError('This screen is not blocked.', 'stale_selection');
    }
    await tx.query('delete from ussd_screen_blocks where screen_key = $1', [screenKey]);
    await tx.query(
      `insert into ussd_feature_block_events
         (screen_key, domain, blocked, actor, reason, batch_id, at)
       values ($1, $2, false, $3, null, $4, $5)`,
      [screenKey, domain, actor, batchId, at],
    );
    return { unblocked: [screenKey], batchId };
  });
}
