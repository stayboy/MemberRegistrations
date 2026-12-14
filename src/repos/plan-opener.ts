import type {
  NotificationAcknowledgement,
  NotificationOpenedPlan,
} from '../schemas/notifications.js';
import type { DbClient } from '../db/sql.js';

export interface PlanOpeningInput {
  /** The officer's pick; omitted means "the single offerable match". */
  templateId?: string;
  /** The typed acknowledgement the SMS spend guard (and a deferred `starts`) needs. */
  acknowledgement?: NotificationAcknowledgement;
  /**
   * FR-98's deliberate asymmetry: the **series** unarchive door holds when the
   * event has no future occurrence (succeeds, no plan row, coverage `held`),
   * because refusing would roll the unarchive back into a permanent deadlock;
   * the event publish door leaves this off and refuses `422`.
   */
  holdWhenNoFutureOccurrence?: boolean;
}

/**
 * The publish opening's seam (FR-98).
 *
 * Activating an event publishes it and may open its plan: the opening must run
 * inside the activation's own transaction, on that transaction's client, through
 * the one materialiser a Revise uses. Both doors - the event's `PATCH` save and
 * the series **unarchive** path - take this same seam, and
 * `NotificationPlanRepository` is the only implementation.
 */
export interface PlanOpener {
  openOnPublish(
    client: DbClient,
    eventId: string,
    actor: string,
    input: PlanOpeningInput,
    now?: Date,
  ): Promise<NotificationOpenedPlan | null>;
}
