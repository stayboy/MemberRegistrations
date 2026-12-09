# The notifications contract divergence

The frozen contract and the approved spec disagree. The disagreement cannot be closed without a wire-contract change,
which is a hard gate, so this page **names and bounds** it instead. Every entry names the round that resolves it.

Checked on 2026-11-30 at `main` = `e12cf72`.

## A. The plan write carries bodies the spec has retired

|                            |                                                                                                                                                            |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Where**                  | `src/schemas/notifications.ts`, `notificationPlanWriteSchema`: `{ slots?, templates: notificationTemplatesInputSchema }` - an **array of per-plan bodies** |
| **What the spec says now** | a plan write carries **assignments**: one `templateId` per channel, and the revision is frozen at publish (`N-3`, `FR-12`, `FR-63`)                        |
| **Why it matters**         | `PUT /v1/events/{eventId}/notification-plan` is contracted to a shape the spec no longer allows. It is not missing fields; it carries the wrong ones       |
| **Resolved by**            | R2's handlers (the plan write and its bodies are retired with the plan rewiring)                                                                           |
| **Risk while open**        | the page already calls this route; any handler written against the frozen shape would implement the retired model                                          |

## B. Per-plan template schemas still exist

`notificationTemplateInputSchema`, `notificationTemplatesInputSchema` and `notificationTemplateSchema` describe bodies
attached to a plan revision. The spec moves bodies to the library (`notification_template_revisions.kind_bodies`).
Resolved by R2's handlers, which retire the plan write these belong to.

## C. Advertised endpoints with no handler

This section held the phantoms - `VERB /path` rows the frozen contract advertised
while no route file served them. **Emptied on 2026-12-07 by round
`notifications-r3b`**: its migration gate landed (`0037_notification_replay`,
`0038_notification_lift_authorisation`) and all eleven rows it held gained
handlers - the replay and the audited bulk retry on the deliveries router, the
grid, the summary, the preferences list and the on-demand digest on the page
router, and the five member reads and lifts on the members mount. The list is
empty and stays empty until a new phantom is documented: the guard keeps running
in both directions, so a documented endpoint with no handler must be entered
here, and a row still listed here while the app serves it fails the same way.

**The template library's phantom window (PR1, 2026-12-09).** The twelve
route-method pairs below are advertised by the template contract PR and answer
`404` until **PR2 in the same round** (`notifications-template-library`) closes
them with their handlers. The window is one PR, not a release: the contract
lands first because the UI track builds against the frozen schema, and the
ledger records the gap so no later sweep mistakes it for drift.

| Method and path                                | Closes in         |
| ---------------------------------------------- | ----------------- |
| `GET /v1/notification-templates`               | PR2 of this round |
| `POST /v1/notification-templates`              | PR2 of this round |
| `GET /v1/notification-templates/{id}`          | PR2 of this round |
| `PUT /v1/notification-templates/{id}`          | PR2 of this round |
| `POST /v1/notification-templates/{id}/publish` | PR2 of this round |
| `POST /v1/notification-templates/{id}/archive` | PR2 of this round |
| `GET /v1/notification-templates/{id}/events`   | PR2 of this round |
| `GET /v1/notification-templates/{id}/in-force` | PR2 of this round |
| `GET /v1/notification-templates/{id}/preview`  | PR2 of this round |
| `PUT /v1/notification-templates/{id}/flier`    | PR2 of this round |
| `GET /v1/notification-templates/{id}/flier`    | PR2 of this round |
| `DELETE /v1/notification-templates/{id}/flier` | PR2 of this round |

`/v1/events/{eventId}/notification-plan/instances` is present in the same family and served by the plan routes - it is
listed here only so the next sweep does not re-derive it.

**Corrected on 2026-11-30, by derivation rather than by hand.** The first version of this list was written by reading the
route files, and it was wrong twice: `/fliers/{token}` **is** served - `publicFliersRouter` is mounted at `/fliers`, and a
handler that answers 404 for a malformed token is still a handler - and `GET /v1/notification-deliveries` **is** a
phantom, because `notificationDeliveriesRouter` registers only `POST /:id/retry`. The table above is the derived set:
`tests/api/notification-divergence.test.ts` builds `createApp`, walks its real router stack, and compares the result with
this section, so the page and the guard cannot drift apart.

## D. What is deliberately not in this page

- **The template endpoints** (`/v1/notification-templates` and its six sub-resources) arrived with PR1's contract and
  are listed in section C while PR2 serves them; they are advertised deliberately, not by drift. The retired
  **slot-pattern endpoints** (`/v1/notification-slot-patterns`) do not exist in the contract at all and never will.
- **`slots` on `/v1/notification-defaults`** leaves the contract in R2, with the plan rewrite. The retired
  `standardSlotPatternId` never arrives, because Q8 retired the slot-pattern record.

## The guard

`tests/api/notification-divergence.test.ts` **reads section C** and compares it with the app's router stack, entry by
entry: it fails when a documented `VERB /path` has no handler and section C omits it, and when section C lists one the
app now serves. The list shrinking as endpoints land is the progress measure between gates.
