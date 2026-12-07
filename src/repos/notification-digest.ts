import { ConflictError, DeliveryUnavailableError } from '../errors/domain-errors.js';
import type { Db, DbClient } from '../db/sql.js';
import { maskDestination } from '../domain/notifications/recipients.js';
import type { NotificationDigestResult } from '../schemas/notifications.js';
import type { EmailSender } from '../messaging/senders.js';

/**
 * The failure digest (N-13, FR-33; AC-51). One function serves both callers:
 * the daily schedule and the on-demand handler compose and send the same
 * digest, so the officer's send is never a different message from the
 * scheduled one. The composition is an officer message: it ignores member
 * settings, blocks and mutes, and lists each failed delivery since the
 * previous digest - event, slot, channel, masked destination, attempts,
 * sanitised error code and time (FR-35 keeps the destination masked).
 *
 * The claim is the transaction: the advisory lock serialises the stamp read,
 * the failure listing and a provisional `last_digest_at` write, and commits
 * before the send runs. The provider send is outside any transaction, so the
 * claim cannot be rolled back around the provider call: a send that fails
 * leaves the stamp moved, and the next call lists nothing new rather than
 * re-sending silently. A second caller while one send is in flight finds the
 * stamp moved, lists nothing and sends nothing twice.
 */

export interface DigestFailureLine {
  eventName: string;
  kind: string;
  channel: string;
  destinationMasked: string | null;
  attempts: number;
  lastErrorCode: string | null;
  createdAt: string;
}

/** The failed deliveries since the previous digest, the listing both callers share. */
export async function failuresForDigest(
  db: DbClient,
  since: Date | string | null,
): Promise<DigestFailureLine[]> {
  const rows = await db.query<{
    event_name: string;
    kind: string;
    channel: string;
    destination_masked: string | null;
    attempts: number;
    last_error_code: string | null;
    created_at: Date | string;
  }>(
    `select e.name as event_name, i.kind, d.channel, d.destination_masked, d.attempts,
            d.last_error_code, d.created_at
       from notification_deliveries d
       join notification_slot_instances i on i.id = d.instance_id
       join notification_plans p on p.id = i.plan_id
       join events e on e.id = p.event_id
      where d.status = 'failed'
        and ($1::timestamptz is null or d.created_at > $1::timestamptz)
      order by d.created_at, d.id`,
    [since],
  );
  return rows.map((row) => ({
    eventName: row.event_name,
    kind: row.kind,
    channel: row.channel,
    destinationMasked: row.destination_masked,
    attempts: Number(row.attempts),
    lastErrorCode: row.last_error_code,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : new Date(row.created_at).toISOString(),
  }));
}

function digestBody(lines: DigestFailureLine[]): string {
  if (lines.length === 0) {
    return 'Notification failure digest\n\nNo failed deliveries since the previous digest.';
  }
  const heading = `Notification failure digest - ${lines.length} failed deliver${
    lines.length === 1 ? 'y' : 'ies'
  } since the previous digest.`;
  // The error code is sanitised (FR-35): the provider's body never appears.
  const listed = lines
    .map(
      (line) =>
        `${line.createdAt}  ${line.eventName} (${line.kind})  ${line.channel}  ${
          line.destinationMasked ?? '-'
        }  attempts ${line.attempts}  ${line.lastErrorCode ?? '-'}`,
    )
    .join('\n');
  return `${heading}\n\n${listed}\n`;
}

/**
 * The digest's one send, shared by the daily schedule and the on-demand
 * handler. `email` is the deployment's officer email port; a deployment with
 * no recipient configured is refused `409 digest_unconfigured` before anything
 * is looked up, and a configured address with no mail port answers 503 rather
 * than claiming a send.
 */
export async function sendFailureDigest(
  db: Db,
  email: EmailSender | null,
  actor: string | undefined,
  now: Date = new Date(),
): Promise<NotificationDigestResult> {
  const [defaults] = await db.query<{ failure_digest_to: string | null }>(
    `select failure_digest_to from notification_defaults where id = 'church'`,
  );
  const recipient = defaults?.failure_digest_to ?? null;
  if (recipient === null || recipient.trim() === '') {
    throw new ConflictError(
      'No failure-digest recipient is configured (failure_digest_to is unset)',
      'digest_unconfigured',
    );
  }

  // (a)+(b) The claim under the advisory lock: read the stamp, list the failed
  // rows since it, and stamp `last_digest_at` provisionally - committed before
  // the send, so no later failure can undo the claim and re-send the window
  // (AC-51's no double send).
  const claimed = await db.transaction(async (tx) => {
    await tx.query(`select pg_advisory_xact_lock(hashtextextended('notification_digest', 0))`);
    const [stamped] = await tx.query<{ last_digest_at: Date | string | null }>(
      `select last_digest_at from notification_defaults where id = 'church'`,
    );
    const since = stamped?.last_digest_at ?? null;
    const failures = await failuresForDigest(tx, since);

    // A quiet day is silent rather than an empty email (N-13): the same digest
    // the daily job would send here is nothing, and nothing is claimed.
    if (failures.length === 0) {
      return { failures, since, claims: false };
    }

    if (email === null) {
      // The port is a delivery condition, not a policy refusal: a configured
      // recipient with no mail port answers 503 (FR-35), like a verification
      // send with no provider. Claiming here would strand the window.
      throw new DeliveryUnavailableError('No email sender is configured for the digest');
    }

    await tx.query(`update notification_defaults set last_digest_at = $1 where id = 'church'`, [
      now,
    ]);
    return { failures, since, claims: true };
  });

  // A quiet window is a silent success: the claim never moved.
  if (!claimed.claims) {
    return {
      recipient: maskDestination('email', recipient),
      failureCount: 0,
      sentAt: now.toISOString(),
    };
  }

  // (c) The send, outside any transaction: the stamp holds the window.
  await email!.send(recipient, 'Notification failure digest', digestBody(claimed.failures));

  // (d) The audit row, after the send (FR-33): `since` and the count name the
  // window this send reported.
  await db.query(
    `insert into notification_preference_events
       (member_id, field, from_value, to_value, source, actor, at)
     values (null, 'digest_send', $1, $2, 'admin', $3, $4)`,
    [
      claimed.since === null ? null : new Date(claimed.since).toISOString(),
      String(claimed.failures.length),
      actor ?? 'unknown',
      now,
    ],
  );

  return {
    // The recipient is masked like any destination (FR-35).
    recipient: maskDestination('email', recipient),
    failureCount: claimed.failures.length,
    sentAt: now.toISOString(),
  };
}

/** The route's seam; the daily job calls `sendFailureDigest` directly, which is the point. */
export class NotificationDigestRepository {
  constructor(
    private readonly db: Db,
    private readonly email: EmailSender | null,
  ) {}

  sendOnDemand(actor: string, now: Date = new Date()): Promise<NotificationDigestResult> {
    return sendFailureDigest(this.db, this.email, actor, now);
  }
}
