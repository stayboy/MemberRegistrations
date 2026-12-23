import { ConflictError, ValidationError } from '../errors/domain-errors.js';
import type { Db, DbClient, Row } from '../db/sql.js';
import type { Queue } from '../queue/port.js';
import type {
  MarkOccurrenceOpenInput,
  MarkOccurrenceOpenResult,
  OccurrenceOpenState,
  TriggerNotice,
  VoidOccurrenceOpenInput,
} from '../schemas/occurrence-media.js';
import {
  assertAuthorableOccurrence,
  assertManualOpenAllowed,
  loadOccurrenceContext,
} from './occurrence-shared.js';
import {
  enqueueTriggerInstance,
  fireTrigger,
  previewTrigger,
  suppressPendingTrigger,
} from './occurrence-triggers.js';

/**
 * Occurrence opened facts, scheduled open and void (Q4–Q5).
 *
 * Every row is append-only: `scheduled`, `scheduled_cleared`, `occurrence_opened`
 * and `opening_voided`. The current state is derived from the latest rows; the
 * live/End-of-session clock is untouched by this marker.
 */

interface OpenFactRow extends Row {
  id: string;
  kind: 'scheduled' | 'scheduled_cleared' | 'occurrence_opened' | 'opening_voided';
  opened_at: Date | string | null;
  opened_by: string | null;
  scheduled: boolean;
  scheduled_for: Date | string | null;
  actor: string;
  at: Date | string;
  reason: string | null;
}

function iso(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function timeOf(row: Pick<OpenFactRow, 'at'>): number {
  return row.at instanceof Date ? row.at.getTime() : new Date(row.at).getTime();
}

/** The latest row in a set by `at`, tie-broken by row id. */
function latest(rows: OpenFactRow[]): OpenFactRow | null {
  if (rows.length === 0) return null;
  return [...rows].sort((left, right) => {
    const byTime = timeOf(right) - timeOf(left);
    if (byTime !== 0) return byTime;
    return right.id.localeCompare(left.id);
  })[0]!;
}

async function loadFacts(client: DbClient, occurrenceId: string): Promise<OpenFactRow[]> {
  return client.query<OpenFactRow>(
    `select id, kind, opened_at, opened_by, scheduled, scheduled_for, actor, at, reason
       from occurrence_open_facts
      where occurrence_id = $1
      order by at, id`,
    [occurrenceId],
  );
}

export function stateFromFacts(
  occurrenceId: string,
  facts: readonly OpenFactRow[],
): OccurrenceOpenState {
  const rows = [...facts];
  const openRows = rows.filter(
    (row) => row.kind === 'occurrence_opened' || row.kind === 'opening_voided',
  );
  const latestOpen = latest(openRows);
  const opened = latestOpen?.kind === 'occurrence_opened' ? latestOpen : null;
  const voided = latestOpen?.kind === 'opening_voided' ? latestOpen : null;

  const scheduleRows = rows.filter(
    (row) => row.kind === 'scheduled' || row.kind === 'scheduled_cleared',
  );
  const latestSchedule = latest(scheduleRows);
  let scheduledFor: string | null = null;
  if (latestSchedule?.kind === 'scheduled' && latestSchedule.scheduled_for) {
    // A later open/void consumes the pending schedule.
    if (
      !latestOpen ||
      timeOf(latestOpen) < timeOf(latestSchedule) ||
      (timeOf(latestOpen) === timeOf(latestSchedule) && latestOpen.id < latestSchedule.id)
    ) {
      scheduledFor = iso(latestSchedule.scheduled_for);
    }
  }

  return {
    occurrenceId,
    opened: opened
      ? {
          id: opened.id,
          openedAt: iso(opened.opened_at)!,
          openedBy: opened.opened_by!,
          scheduled: opened.scheduled,
          scheduledFor: iso(opened.scheduled_for),
        }
      : null,
    scheduledFor,
    voided: voided
      ? {
          id: voided.id,
          at: iso(voided.at)!,
          actor: voided.actor,
          reason: voided.reason ?? '',
        }
      : null,
  };
}

const alreadyOpenedNotice: TriggerNotice = {
  kind: 'occurrence_opened',
  status: 'already_notified',
  reason: 'already_notified',
  instanceId: null,
  shortfall: null,
  message: 'This occurrence is already marked opened; no notice was sent.',
};

export class OccurrenceOpenRepository {
  constructor(
    private readonly db: Db,
    private readonly queue?: Queue,
  ) {}

  async read(eventId: string, occurrenceId: string): Promise<OccurrenceOpenState> {
    await loadOccurrenceContext(this.db, eventId, occurrenceId);
    return stateFromFacts(occurrenceId, await loadFacts(this.db, occurrenceId));
  }

  /**
   * Officer Mark opened: today-only on an active non-cancelled occurrence in the
   * event timezone; repeated calls return the existing fact and send nothing;
   * re-opening after a void records the fact but does not notify again in v1.
   */
  async markOpened(
    eventId: string,
    occurrenceId: string,
    input: MarkOccurrenceOpenInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<MarkOccurrenceOpenResult> {
    const result = await this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertManualOpenAllowed(context, now);
      const facts = await loadFacts(tx, occurrenceId);
      const state = stateFromFacts(occurrenceId, facts);
      if (state.opened) {
        return {
          state,
          created: false,
          notice: alreadyOpenedNotice,
          instanceId: null,
          deliveryAt: null,
        };
      }

      const preview = await previewTrigger(tx, occurrenceId, 'occurrence_opened', now);
      if (preview.acknowledgementRequired && !input.acknowledgement) {
        throw new ValidationError(
          `This action reaches ${preview.smsReach} SMS messages, above the ${preview.smsConfirmThreshold} the church confirms; carry an acknowledgement`,
          'acknowledgement_required',
        );
      }

      const hadPriorOpen = facts.some((row) => row.kind === 'occurrence_opened');
      const [fact] = await tx.query<{ id: string }>(
        `insert into occurrence_open_facts
           (occurrence_id, kind, opened_at, opened_by, scheduled, scheduled_for, actor, at)
         values ($1, 'occurrence_opened', $2, $3, false, null, $3, $2)
         returning id`,
        [occurrenceId, now, actor],
      );
      if (hadPriorOpen) {
        const nextState = stateFromFacts(occurrenceId, await loadFacts(tx, occurrenceId));
        return {
          state: nextState,
          created: true,
          notice: {
            kind: 'occurrence_opened' as const,
            status: 'already_notified' as const,
            reason: 'already_notified' as const,
            instanceId: null,
            shortfall: null,
            message: 'No trigger notice will send: re-opening after a void does not notify again.',
          },
          instanceId: null,
          deliveryAt: null,
        };
      }
      const fired = await fireTrigger(tx, {
        occurrenceId,
        kind: 'occurrence_opened',
        sourceId: fact!.id,
        occurredAt: now,
        payload: {},
      });
      const nextState = stateFromFacts(occurrenceId, await loadFacts(tx, occurrenceId));
      return {
        state: nextState,
        created: true,
        notice: fired.notice,
        instanceId: fired.instanceId,
        deliveryAt: fired.deliveryAt,
      };
    });

    if (result.created && result.instanceId) {
      await enqueueTriggerInstance(this.queue, result.instanceId, result.deliveryAt);
    }
    return {
      ...result.state,
      created: result.created,
      notice: result.notice,
    };
  }

  /** Set the explicit officer scheduled open instant; future-only (Q4 delta). */
  async setScheduledOpen(
    eventId: string,
    occurrenceId: string,
    scheduledFor: string,
    actor: string,
    now: Date = new Date(),
  ): Promise<OccurrenceOpenState> {
    const parsed = new Date(scheduledFor);
    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError('scheduledFor: must be an ISO-8601 instant', 'validation_error');
    }
    if (parsed.getTime() <= now.getTime()) {
      throw new ValidationError(
        'scheduledFor: a scheduled open instant must be in the future',
        'scheduled_open_in_past',
      );
    }
    return this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertAuthorableOccurrence(context);
      const facts = await loadFacts(tx, occurrenceId);
      const state = stateFromFacts(occurrenceId, facts);
      if (state.opened) {
        throw new ConflictError(
          'The occurrence is already opened; a scheduled open is not available',
          'occurrence_already_opened',
        );
      }
      if (state.scheduledFor === parsed.toISOString()) return state;
      await tx.query(
        `insert into occurrence_open_facts
           (occurrence_id, kind, scheduled, scheduled_for, actor, at)
         values ($1, 'scheduled', false, $2, $3, $4)`,
        [occurrenceId, parsed, actor, now],
      );
      return stateFromFacts(occurrenceId, await loadFacts(tx, occurrenceId));
    });
  }

  /** Clear the officer-set scheduled open; append-only, idempotent. */
  async clearScheduledOpen(
    eventId: string,
    occurrenceId: string,
    actor: string,
    now: Date = new Date(),
  ): Promise<OccurrenceOpenState> {
    return this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertAuthorableOccurrence(context);
      const facts = await loadFacts(tx, occurrenceId);
      const state = stateFromFacts(occurrenceId, facts);
      if (!state.scheduledFor) return state;
      await tx.query(
        `insert into occurrence_open_facts
           (occurrence_id, kind, scheduled, scheduled_for, actor, at)
         values ($1, 'scheduled_cleared', false, null, $2, $3)`,
        [occurrenceId, actor, now],
      );
      return stateFromFacts(occurrenceId, await loadFacts(tx, occurrenceId));
    });
  }

  /**
   * Void the current opening fact (actor/at/reason) and suppress its pending
   * trigger if it has not fanned out. A sent notice stays sent; no second
   * automatic notice follows.
   */
  async voidOpen(
    eventId: string,
    occurrenceId: string,
    input: VoidOccurrenceOpenInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<{
    occurrenceId: string;
    opened: OccurrenceOpenState['opened'];
    scheduledFor: string | null;
    voided: OccurrenceOpenState['voided'];
    created: boolean;
    suppressedInstance: boolean;
  }> {
    return this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertAuthorableOccurrence(context);
      const facts = await loadFacts(tx, occurrenceId);
      const state = stateFromFacts(occurrenceId, facts);
      if (!state.opened && !state.voided) {
        throw new ConflictError('The occurrence has not been opened', 'not_opened');
      }
      if (!state.opened && state.voided) {
        return { ...state, created: false, suppressedInstance: false };
      }
      const openFactId = state.opened!.id;
      await tx.query(
        `insert into occurrence_open_facts
           (occurrence_id, kind, scheduled, actor, at, reason)
         values ($1, 'opening_voided', false, $2, $3, $4)`,
        [occurrenceId, actor, now, input.reason.trim()],
      );
      const suppressedInstance = await suppressPendingTrigger(tx, {
        occurrenceId,
        kind: 'occurrence_opened',
        sourceFactId: openFactId,
        reason: input.reason.trim(),
        actor,
        now,
      });
      return {
        ...stateFromFacts(occurrenceId, await loadFacts(tx, occurrenceId)),
        created: true,
        suppressedInstance,
      };
    });
  }
}
