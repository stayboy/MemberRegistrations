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
| **Resolved by**            | R1's contract-only PR                                                                                                                                      |
| **Risk while open**        | the page already calls this route; any handler written against the frozen shape would implement the retired model                                          |

## B. Per-plan template schemas still exist

`notificationTemplateInputSchema`, `notificationTemplatesInputSchema` and `notificationTemplateSchema` describe bodies
attached to a plan revision. The spec moves bodies to the library (`notification_template_revisions.kind_bodies`).
Resolved by R1's contract.

## C. Advertised endpoints with no handler

`openapi.json` advertises these and no route file serves them. Each is a **phantom**: a documented endpoint that
answers 404. The entry is `VERB /path`, not the path alone, because a path can be served for one verb and not another.

| Endpoint                                                     | Resolved by                                                                       |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `POST /v1/notification-deliveries/{id}/replay`               | R3b                                                                               |
| `POST /v1/notification-deliveries/retry`                     | R3b - bulk retry, and its `422 batch_too_large` mapping, which Zod cannot express |
| `GET /v1/notification-summary`                               | R3b                                                                               |
| `GET /v1/notification-preferences`                           | R3b                                                                               |
| `POST /v1/notification-digest`                               | R3b - named there on 2026-12-01; the landing round moved it out, R3b took it      |
| `GET /v1/members/{memberNo}/notifications`                   | R3b                                                                               |
| `GET /v1/members/{memberNo}/notification-deliveries`         | R3b                                                                               |
| `GET /v1/members/{memberNo}/notification-settings`           | R3b                                                                               |
| `POST /v1/members/{memberNo}/notification-mutes/{id}/revoke` | R3b                                                                               |
| `POST /v1/members/{memberNo}/channel-blocks/{id}/revoke`     | R3b                                                                               |
| `GET /v1/notification-deliveries`                            | R3b - the cross-event grid                                                        |

`/v1/events/{eventId}/notification-plan/instances` is present in the same family and served by the plan routes - it is
listed here only so the next sweep does not re-derive it.

**Corrected on 2026-11-30, by derivation rather than by hand.** The first version of this list was written by reading the
route files, and it was wrong twice: `/fliers/{token}` **is** served - `publicFliersRouter` is mounted at `/fliers`, and a
handler that answers 404 for a malformed token is still a handler - and `GET /v1/notification-deliveries` **is** a
phantom, because `notificationDeliveriesRouter` registers only `POST /:id/retry`. The table above is the derived set:
`tests/api/notification-divergence.test.ts` builds `createApp`, walks its real router stack, and compares the result with
this section, so the page and the guard cannot drift apart.

## D. What is deliberately not in this page

- **The template and slot-pattern endpoints** (`/v1/notification-templates`, `/v1/notification-slot-patterns`) are
  **not** phantoms: they do not exist in the frozen contract at all. They arrive with R1's contract, so there is
  nothing to reconcile.
- **`slots` on `/v1/notification-defaults`** leaves the contract in R1, not before. The pointer that replaces it
  (`standardSlotPatternId`) does not exist yet either.

## The guard

`tests/api/notification-divergence.test.ts` **reads section C** and compares it with the app's router stack, entry by
entry: it fails when a documented `VERB /path` has no handler and section C omits it, and when section C lists one the
app now serves. The list shrinking as endpoints land is the progress measure between gates.
