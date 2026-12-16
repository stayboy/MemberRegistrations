import {
  Button,
  Dropdown,
  Field,
  Input,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Option,
  Spinner,
  Text,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { isUnauthorized, problemCode } from '../api/errors';
import { updateEventParent, type UpdateEventParentInput } from '../api/events';
import {
  getNotificationPlan,
  type NotificationCoverageReason,
  type NotificationOpenedPlan,
  type NotificationPlanMatchingTemplate,
} from '../api/notification-plans';
import { useSession } from '../auth/SessionProvider';
import { COVERAGE_REASON_SENTENCES, readyMatchingTemplates } from '../format/notification-plans';
import { writeFailure, type WriteFailure } from '../format/write-errors';
import { DialogShell } from './DialogShell';

/**
 * The publish door (FR-42b, FR-98, AC-56, AC-62).
 *
 * One controller serves both doors - the event detail's **Publish** primary and
 * the New event form's **Save and publish** (and its re-offered **Publish**) -
 * because they must send the same request and answer the same refusals. It is
 * extracted here on its second call site (`AGENTS.md` §15).
 *
 * The happy path is **one click**: publishing runs an immediate `PATCH` carrying
 * only `status: active`. The two dialogs exist for the two refusals that need an
 * answer from the officer, and nothing else opens one:
 *
 * - `422 template_ambiguous` opens the pick (a Fluent `Dropdown` over the plan
 *   read's offerable matches, **no default selection**); the retry carries
 *   `templateId`.
 * - `422 acknowledgement_required` opens the typed check, showing the API's own
 *   sentence (the reach and the threshold); the retry carries
 *   `acknowledgement: { note }` only when the field is non-blank.
 *
 * The server resolves the template **before** it checks the acknowledgement, so
 * one event can refuse with both in sequence: a pick whose retry then answers
 * `acknowledgement_required`. Each answer is therefore **accumulated** in the
 * controller and every retry sends both carriers it holds - the pick the officer
 * chose and the note they typed - rather than the answer that opened the last
 * dialog. A refusal never silently drops the other carrier, or the two dialogs
 * would loop; a reset (`publish`), a settled publish or a cancelled dialog clears
 * the carrier that dialog owns.
 *
 * The other FR-98 refusals banner on the acting surface under their own title,
 * with the repair pointer their code carries. A `200` whose `openedPlan` is
 * null published the event **held**: the plan read is refetched and the warning
 * names the coverage reason, claiming no plan. A non-null `openedPlan` banners
 * the four facts and links to the plan page.
 */

export type PublishOutcome =
  | { readonly kind: 'refused'; readonly failure: WriteFailure }
  | { readonly kind: 'held' }
  | { readonly kind: 'opened'; readonly plan: NotificationOpenedPlan };

/** What the door reports back to its surface once the request settles. */
export interface PublishCallbacks {
  /** The event's name, for the pick dialog's first sentence. */
  readonly eventName?: string;
  /** The publish opened the plan; the caller hands the summary over. */
  readonly onOpened?: (plan: NotificationOpenedPlan) => void;
  /** The event became active with no plan; the caller may move the surface. */
  readonly onHeld?: () => void;
}

export interface PublishDoor {
  /** The verb press: the immediate attempt, carrying `{ status: 'active' }`. */
  readonly publish: (eventId: string, callbacks?: PublishCallbacks) => void;
  readonly busy: boolean;
  readonly outcome: PublishOutcome | null;
  readonly dismiss: () => void;
  /** The event the door last acted on; the plan link and the held read use it. */
  readonly eventId: string;
  readonly held: {
    readonly pending: boolean;
    readonly failed: boolean;
    readonly reason: NotificationCoverageReason | null;
    readonly retry: () => void;
  };
  readonly pick: {
    readonly open: boolean;
    readonly eventName: string | null;
    readonly pending: boolean;
    readonly failed: boolean;
    readonly options: readonly NotificationPlanMatchingTemplate[];
    readonly pickedId: string | null;
    readonly choose: (id: string) => void;
    readonly confirm: () => void;
    readonly cancel: () => void;
    readonly retry: () => void;
  };
  readonly acknowledgement: {
    readonly open: boolean;
    readonly message: string;
    readonly value: string;
    readonly label: string;
    readonly hint: string;
    readonly change: (value: string) => void;
    readonly confirm: () => void;
    readonly cancel: () => void;
  };
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return 'Check the API connection and try again.';
}

/**
 * The reach the refusal's own sentence names: `This act reaches 128 SMS
 * messages, above the 100 the church confirms`. The dialog frames that number as
 * an arbitrary confirmation token, so it is read off the API's sentence rather
 * than worked out or fetched (`AC-56`).
 */
function reachOf(message: string): string | null {
  const match = /(\d[\d,]*)\s+SMS messages/.exec(message);
  return match ? match[1]! : null;
}

export function usePublishDoor(
  options: {
    /** The page's event, when the surface names one before a publish (the detail). */
    readonly eventId?: string;
    /** A summary handed over in router state, so the banner shows on arrival. */
    readonly initialOutcome?: PublishOutcome | null;
  } = {},
): PublishDoor {
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const callbacks = useRef<PublishCallbacks>({});
  // The gate the state cannot give: two presses in the same tick would both read
  // the pre-render `busy`, so the immediate attempt is guarded by a ref too.
  const inFlight = useRef(false);
  // The answers a refusal asked for, kept across retries: the pick and the typed
  // note are two carriers of one request, and the server refuses them in sequence
  // (template first), so a retry must send whatever has been accumulated so far.
  const carriers = useRef<{ templateId: string | null; note: string }>({
    templateId: null,
    note: '',
  });
  const [target, setTarget] = useState<{
    readonly id: string;
    readonly name: string | null;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<PublishOutcome | null>(options.initialOutcome ?? null);
  const [pickOpen, setPickOpen] = useState(false);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [acknowledgement, setAcknowledgement] = useState<{
    readonly message: string;
    readonly value: string;
  } | null>(null);

  const eventId = target?.id ?? options.eventId ?? '';
  // The pick's options and the held banner's reason both come from the plan
  // read - never from a second source. The key is the card's own, so the two
  // pages share one cached read.
  const planQuery = useQuery({
    queryKey: ['notification-plan', baseUrl, eventId],
    queryFn: ({ signal }) => getNotificationPlan(baseUrl, token, eventId, signal),
    enabled: Boolean(token) && eventId.length > 0 && (pickOpen || outcome?.kind === 'held'),
  });

  async function attempt(
    id: string,
    input: UpdateEventParentInput,
    current: PublishCallbacks,
  ): Promise<void> {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const result = await updateEventParent(baseUrl, token, id, input);
      // The card and the list both moved: the event is active, and a publish may
      // have opened a plan. Invalidate before the caller navigates.
      void queryClient.invalidateQueries({ queryKey: ['events', baseUrl] });
      void queryClient.invalidateQueries({ queryKey: ['notification-plan', baseUrl, id] });
      if (result.openedPlan) {
        setOutcome({ kind: 'opened', plan: result.openedPlan });
        current.onOpened?.(result.openedPlan);
      } else {
        setOutcome({ kind: 'held' });
        current.onHeld?.();
      }
      // The publish settled: nothing is left to carry into a later request.
      carriers.current = { templateId: null, note: '' };
    } catch (error) {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      const code = problemCode(error);
      if (code === 'template_ambiguous') {
        // The server named no template, so no pick can be carried forward.
        setPickedId(null);
        carriers.current = { ...carriers.current, templateId: null };
        setPickOpen(true);
        return;
      }
      if (code === 'acknowledgement_required') {
        setAcknowledgement({ message: errorMessage(error), value: '' });
        return;
      }
      setOutcome({ kind: 'refused', failure: writeFailure(error, 'The event was not published') });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function publish(id: string, next: PublishCallbacks = {}): void {
    if (inFlight.current) return;
    callbacks.current = next;
    carriers.current = { templateId: null, note: '' };
    setTarget({ id, name: next.eventName?.trim() ? next.eventName : null });
    setOutcome(null);
    setPickOpen(false);
    setPickedId(null);
    setAcknowledgement(null);
    void attempt(id, { status: 'active' }, next);
  }

  /** The merged retry: both accumulated carriers travel together (FR-98). */
  function retry(): void {
    const id = target?.id ?? options.eventId ?? '';
    if (!id) return;
    const { templateId, note } = carriers.current;
    const input: UpdateEventParentInput = {
      status: 'active',
      ...(templateId ? { templateId } : {}),
      ...(note ? { acknowledgement: { note } } : {}),
    };
    void attempt(id, input, callbacks.current);
  }

  function confirmPick(): void {
    if (!pickedId || inFlight.current) return;
    carriers.current = { ...carriers.current, templateId: pickedId };
    setPickOpen(false);
    retry();
  }

  function confirmAcknowledgement(): void {
    const note = acknowledgement?.value.trim() ?? '';
    if (!note || inFlight.current) return;
    carriers.current = { ...carriers.current, note };
    setAcknowledgement(null);
    retry();
  }

  const offerable = readyMatchingTemplates(planQuery.data?.matchingTemplates ?? []);
  const reach = acknowledgement ? reachOf(acknowledgement.message) : null;

  /** Abandoning either dialog abandons the flow: no carrier outlives a cancel. */
  function cancelFlow(): void {
    carriers.current = { templateId: null, note: '' };
  }

  return {
    publish,
    busy,
    outcome,
    dismiss: () => setOutcome(null),
    eventId,
    held: {
      // A held publish's reason is only known once the read that follows the
      // publish lands; naming the pre-publish reason would claim the wrong hold.
      pending: outcome?.kind === 'held' && (planQuery.isPending || planQuery.isFetching),
      failed: outcome?.kind === 'held' && planQuery.isError,
      reason: outcome?.kind === 'held' ? (planQuery.data?.coverageReason ?? null) : null,
      retry: () => {
        void planQuery.refetch();
      },
    },
    pick: {
      open: pickOpen,
      eventName: target?.name ?? null,
      pending: planQuery.isPending,
      failed: planQuery.isError,
      options: offerable,
      pickedId,
      choose: setPickedId,
      confirm: confirmPick,
      cancel: () => {
        setPickOpen(false);
        setPickedId(null);
        cancelFlow();
      },
      retry: () => {
        void planQuery.refetch();
      },
    },
    acknowledgement: {
      open: acknowledgement !== null,
      message: acknowledgement?.message ?? '',
      value: acknowledgement?.value ?? '',
      label: reach ? `Type ${reach} to confirm` : 'Type the count to confirm',
      hint: `It’s an arbitrary check that you’ve read the reach — not a figure to work out.`,
      change: (value: string) =>
        setAcknowledgement((current) => (current ? { ...current, value } : current)),
      confirm: confirmAcknowledgement,
      cancel: () => {
        setAcknowledgement(null);
        cancelFlow();
      },
    },
  };
}

/**
 * What the officer fixes for a held publish. The drawn case is the coarse
 * cadence (`30-publish-held`); the other two held reasons name their own repair.
 */
const HELD_REPAIRS: Partial<Readonly<Record<NotificationCoverageReason, string>>> = {
  cadence_too_coarse: "Fix the template's schedule or the church's send window",
  duplicate_slot_time: "Fix the template's schedule",
  event_has_no_future_occurrence: 'Add a future date to the event',
};

function heldSentence(reason: NotificationCoverageReason | null): string {
  if (!reason) {
    return 'The event is published; nothing is in force and nothing was sent. Fix the cause, then Revise from the plan.';
  }
  const repair = HELD_REPAIRS[reason];
  if (!repair) {
    // A reason outside the three held codes cannot name a hold; the generic
    // sentence is the honest answer (FR-99's held reasons are a closed set).
    return 'The event is published; nothing is in force and nothing was sent. Fix the cause, then Revise from the plan.';
  }
  return `Held — ${COVERAGE_REASON_SENTENCES[reason]}. The event is published; nothing is in force and nothing was sent. ${repair}, then Revise from the plan.`;
}

/**
 * The outcome banner a door renders on its acting surface: the refusal under its
 * own code title with the repair pointer, the held warning naming the coverage
 * reason and claiming no plan (with a `Retry` when the post-publish read failed),
 * or the opened banner naming the four facts and linking to the plan page.
 */
export function PublishOutcomeBanner({
  door,
  dismissLabel = 'Dismiss',
}: {
  readonly door: PublishDoor;
  readonly dismissLabel?: string;
}) {
  const outcome = door.outcome;
  if (!outcome) return null;

  const dismiss = (
    <Button size="small" appearance="transparent" onClick={door.dismiss}>
      {dismissLabel}
    </Button>
  );
  const planLink = (
    <RouterLink to={`/events/${encodeURIComponent(door.eventId)}/notifications`}>
      Open plan
    </RouterLink>
  );

  if (outcome.kind === 'refused') {
    const { failure } = outcome;
    const repair = failure.repair;
    return (
      <MessageBar intent="error" layout="multiline" data-testid="publish-outcome">
        <MessageBarBody>
          <MessageBarTitle>{failure.title}</MessageBarTitle>
          {failure.message}
          {repair ? ` ${repair.sentence}` : null}
        </MessageBarBody>
        <MessageBarActions containerAction={dismiss}>
          {repair?.label && repair.to ? (
            <RouterLink to={repair.to}>{repair.label}</RouterLink>
          ) : null}
        </MessageBarActions>
      </MessageBar>
    );
  }

  if (outcome.kind === 'held') {
    return (
      <MessageBar intent="warning" layout="multiline" data-testid="publish-outcome">
        <MessageBarBody>
          <MessageBarTitle>The event is active, but no plan opened</MessageBarTitle>
          {door.held.pending
            ? 'The event is published; nothing is in force and nothing was sent.'
            : door.held.failed
              ? 'The event is published; nothing is in force and nothing was sent. The plan could not be read, so this page cannot name why nothing opened.'
              : heldSentence(door.held.reason)}
        </MessageBarBody>
        <MessageBarActions containerAction={dismiss}>
          {door.held.failed ? (
            <Button size="small" appearance="transparent" onClick={door.held.retry}>
              Retry
            </Button>
          ) : null}
          {planLink}
        </MessageBarActions>
      </MessageBar>
    );
  }

  const { plan } = outcome;
  const instances = `${plan.instanceCount} instance${plan.instanceCount === 1 ? '' : 's'}`;
  const sms = `${plan.smsReach} SMS message${plan.smsReach === 1 ? '' : 's'}`;
  return (
    <MessageBar intent="success" layout="multiline" data-testid="publish-outcome">
      <MessageBarBody>
        <MessageBarTitle>Plan opened</MessageBarTitle>
        {`${plan.templateName} · r${plan.templateRevision} · plan revision r${plan.revision} · ${instances} · ${sms}. The announce went at this instant; the reminder and start follow their offsets.`}
      </MessageBarBody>
      <MessageBarActions containerAction={dismiss}>{planLink}</MessageBarActions>
    </MessageBar>
  );
}

/**
 * The door's two refusal dialogs. Both are Fluent's own dialog primitives through
 * the shared `DialogShell`, so focus, Escape and ARIA come from the library; the
 * door owns every state they read.
 */
export function PublishDoorDialogs({ door }: { readonly door: PublishDoor }) {
  const styles = useDoorStyles();
  const { pick, acknowledgement } = door;
  const pickedTemplate = pick.options.find((template) => template.id === pick.pickedId) ?? null;
  // Only the active dialog is mounted: the pick hands straight to the typed
  // check on the combined refusal, and two Fluent modals swapping in one commit
  // can leave the incoming surface aria-hidden under its predecessor's focus
  // trap. Mounting one at a time keeps the swap deterministic for assistive tech.
  return (
    <>
      {pick.open ? (
        <DialogShell
          open
          title="Several templates match this event"
          confirmLabel="Publish"
          confirmDisabled={!pick.pickedId}
          closeBlocked={door.busy}
          onConfirm={pick.confirm}
          onCancel={pick.cancel}
          contentClassName={styles.body}
        >
          <Text>
            {pick.eventName
              ? `${pick.eventName} — nothing is in force yet. The template you name is the one the plan freezes.`
              : 'Nothing is in force yet. The template you name is the one the plan freezes.'}
          </Text>

          {pick.pending ? (
            <Spinner size="tiny" label="Reading the plan…" />
          ) : pick.failed ? (
            <MessageBar intent="error">
              <MessageBarBody>
                <MessageBarTitle>The plan could not be read</MessageBarTitle>
                The offerable templates cannot be listed, so no pick can be made.
              </MessageBarBody>
              <MessageBarActions
                containerAction={
                  <Button size="small" appearance="transparent" onClick={pick.retry}>
                    Retry
                  </Button>
                }
              />
            </MessageBar>
          ) : pick.options.length === 0 ? (
            <MessageBar intent="warning">
              <MessageBarBody>
                <MessageBarTitle>No template is ready to pick</MessageBarTitle>
                The plan read names no offerable template. Re-read it before publishing.
              </MessageBarBody>
              <MessageBarActions
                containerAction={
                  <Button size="small" appearance="transparent" onClick={pick.retry}>
                    Retry
                  </Button>
                }
              />
            </MessageBar>
          ) : (
            <Field label="Template">
              <Dropdown
                aria-label="Template"
                placeholder="Choose a template"
                value={pickedTemplate ? templateLabel(pickedTemplate) : ''}
                selectedOptions={pick.pickedId ? [pick.pickedId] : []}
                onOptionSelect={(_, data) => {
                  if (data.optionValue) pick.choose(data.optionValue);
                }}
              >
                {pick.options.map((template) => (
                  <Option key={template.id} value={template.id} text={templateLabel(template)}>
                    <div className={styles.option}>
                      <Text className={styles.optionLabel}>{templateLabel(template)}</Text>
                      {template.description.trim() ? (
                        <Text size={200} className={styles.optionDescription}>
                          {template.description}
                        </Text>
                      ) : null}
                    </div>
                  </Option>
                ))}
              </Dropdown>
            </Field>
          )}

          <Text size={200} className={styles.hint}>
            Naming one resolves the match refusals — no_matching_template, template_not_ready and
            template_archived — because the plan freezes the revision the pick names (FR-98).
          </Text>
        </DialogShell>
      ) : null}

      {acknowledgement.open ? (
        <DialogShell
          open
          title="Type the count to confirm"
          confirmLabel="Publish"
          confirmDisabled={acknowledgement.value.trim().length === 0}
          closeBlocked={door.busy}
          onConfirm={acknowledgement.confirm}
          onCancel={acknowledgement.cancel}
          contentClassName={styles.body}
        >
          <Text>{acknowledgement.message}</Text>
          <Field label={acknowledgement.label}>
            <Input
              aria-label={acknowledgement.label}
              value={acknowledgement.value}
              onChange={(_, data) => acknowledgement.change(data.value)}
            />
          </Field>
          <Text size={200} className={styles.hint}>
            {acknowledgement.hint}
          </Text>
        </DialogShell>
      ) : null}
    </>
  );
}

/** `<name> · rN · ready` - the pick's option line (drawing `28`). */
function templateLabel(template: NotificationPlanMatchingTemplate): string {
  return `${template.name} · r${template.readyRevision!} · ready`;
}

const useDoorStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  option: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  optionLabel: {
    color: tokens.colorNeutralForeground1,
  },
  optionDescription: {
    color: tokens.colorNeutralForeground3,
  },
  hint: {
    color: tokens.colorNeutralForeground3,
  },
});
