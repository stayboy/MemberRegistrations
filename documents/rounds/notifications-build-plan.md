> **Superseded on approval (2026-12-02).** The template-first reshape folds into
> `documents/specs/member-registrations-event-notifications.md` (N-15, FR-64-FR-85) and drops the
> expand-and-contract backfill (Q11). R3b renumbers to `0035`/`0036`; R1/R2 are re-planned against
> the merged spec with `0037`/`0038` in the round that plans them. The tables below describe the retired shape.

# The notifications build plan

One page that binds the spec's gates to rounds, so authorising a round is a short instruction rather than a composed
sentence. It records the shape the owner has approved; where it differs from an older record, it says so and reconciles
it (§1).

Every row marked a migration or a contract is a **hard gate** under `AGENTS.md` §17; R4's mock signatures are a §14
gate, not a §17 one. This page does not authorise any of them, and it does not amend §17.

## Round R3b - the smallest gate in the queue

|                  |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lands**        | `0037_notification_replay` (the replay column, its partial indexes and the delivery audit) and `0038_notification_lift_authorisation` (`authorised_via`, `reference`) - renumbered 2026-12-07; see notifications-r3b, which took these numbers - the handlers for the endpoints **already contracted** in PRs #258/#259, and the on-demand digest handler (`POST /v1/notification-digest`, named here on 2026-12-01). The library and plan migrations this page planned as `0037`/`0038` are now `0040`/`0041` |
| **Gate needed**  | **the migration only.** Those endpoints are in `openapi.json`; a handler against a contracted endpoint is not a wire-contract change                                                                                                                                                                                                                                                                                                                                                                           |
| **Exit test**    | a replay writes a new row pointing at the original; a lift records `authorised_via` and `reference`; the digest refuses `409 digest_unconfigured` when no recipient is set and audits the actor; `npm run smoke` against PGlite                                                                                                                                                                                                                                                                                |
| **Rollback**     | no row is destroyed, but `replay_of` - the only pointer from a replay to its original - is lost; `notification_delivery_events` holds the retry/replay history, so the table stays (§5)                                                                                                                                                                                                                                                                                                                        |
| **Not included** | `0040`, `0041`, the templates model, any UI                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**What makes it smallest:** it is the only slice with **one** gate, and it closes a lie already on `main` - the eleven
endpoints in `documents/rounds/notifications-contract-divergence.md` are advertised with no handler behind them.

## Round R1 - the library

|                  |                                                                                                                                                                                                                                                                        |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lands**        | `0040_notification_templates`: the library, `kind_bodies`, the `notification_plan_slots` counters, the scope targets, the slot patterns, the seeded "Church standard" pattern and the `standard_slot_pattern_id` pointer; plus the **templates/slot-pattern contract** |
| **Gate needed**  | **two**: the migration, and the contract                                                                                                                                                                                                                               |
| **Exit test**    | the contract snapshot matches; the drift check passes; two records of one channel list beside each other; a duplicate name answers `409`                                                                                                                               |
| **Rollback**     | a companion migration while `notification_templates_legacy` and `notification_defaults.slots` still exist - `0040` adds and renames aside, **it drops nothing**                                                                                                        |
| **Not included** | `0041`, the backfill, any UI                                                                                                                                                                                                                                           |

**Order inside the round:** the contract-only PR first (`parallel-ui-api.md`: schemas, examples and the snapshot, no
handler change), merged before the handlers, because a contract generated from Zod schemas cannot be written after
them without becoming a description of them.

## Round R2 - the plan rewiring

|                  |                                                                                                                                                                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lands**        | `0041_notification_plan_templates`: the assignments and frozen revisions, the backfill (`<event name> · <channel> · r<revision>`), and the **drops** of the legacy body table and `notification_defaults.slots`; the plan contract |
| **Gate needed**  | **two**: the migration, and the contract                                                                                                                                                                                           |
| **Exit test**    | every legacy row is a library record at revision 1 and frozen on the revision that carried it; the picker holds the backfilled cohort; nothing publishes against the legacy table in between                                       |
| **Rollback**     | **none from code.** This is the only migration that destroys data; its rehearsal is part of the round                                                                                                                              |
| **Not included** | the UI                                                                                                                                                                                                                             |

## Round R4 - the screens

|                  |                                                                                                                                                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lands**        | the templates landing with both kinds, the editor with its four channel forms and kind selector, the scope editor, the pattern editor, the plan's assignment and per-slot text choice, the preview per slot, the re-freeze action |
| **Gate needed**  | the UI wire contract, and the mock signatures (§14)                                                                                                                                                                               |
| **Exit test**    | `ui` and `ui-e2e` green; the captured baselines match the signed mocks                                                                                                                                                            |
| **Rollback**     | ordinary - no migration                                                                                                                                                                                                           |
| **Not included** | anything requiring an endpoint that has not landed                                                                                                                                                                                |

**Mocks:** the notification set is drawn in `documents/rounds/notifications-mocks.md` **before** R1's contract, not
after it: `parallel-ui-api.md` puts the signed wire design first and the contract is authored from it. States 27-30 are
stale, not void; the round re-cuts them, draws the six library surfaces, retires 37 and leaves one `target` set for the
owner's signature.

## Ordering rule

The mock round draws **after the spec is approved** (owner, 2026-12-02) - the reshape's screens are drawn against the
approved model, not before it. Then R3b (`0037`/`0038`, which closes the contracted endpoints with no handler) — renumbered 2026-12-07 in round `notifications-r3b`; the library and the plan rewiring move to `0040`/`0041`,
then R1/R2 re-planned against `0040`/`0041`, then R4. The expand-and-contract order this page used to state is
retired: Q11 drops the backfill, so there is no window to preserve and no rename to sequence.

## Records this page reconciles

**R3b's gate.** Three records said R3b parks on a **wire contract**; that was true when they were written and is not
true now:

- `documents/backlog.md` - "R3b parks on its wire-contract gate". The row is corrected in this change.
- `documents/rounds/event-notifications-r3.md` §Deviations - "R3b parks on its wire contract". It carries a dated
  correction rather than a rewrite, because a round doc is a record of what was known then.
- The spec's `## Gates` marks replay, bulk-retry and the rest as **a wire contract**. That is a category of change that
  needs a gate; it is not a standing requirement to freeze them twice. They were contracted in PRs #258/#259 - all
  eleven entries are in `openapi.json` with their shapes in `src/schemas/notifications.ts` - and the guard test proves
  it by walking the app's router stack.

So R3b's remaining hard gate is the migration. Nothing in the wire contract moves.

**The digest's owner.** It is **R3b's**, named on 2026-12-01. `documents/rounds/event-notifications-landing.md` moved it
out of R3b into a round whose plan was "Out of scope. Any code.", so no handler landed; the endpoint is already
contracted, so a handler is not a wire-contract change and R3b's migration gate still covers the round. It is no longer
deferred work, and the backlog's "no round" row is gone.

## The mock round

`documents/rounds/notifications-mocks.md` draws the fifteen states from the approved spec - nine re-cuts, six new
library surfaces - retires `37`, adds the surfaces and AC claims, and corrects `history.json`. It runs **before** R1's
contract, because `parallel-ui-api.md` puts the signed wire design first and the contract is authored from it. Its gate
is the owner's signature (§14), not a §17 gate.

## How to authorise a round

§17 needs the owner to name the round **and** the gate; that rule is `AGENTS.md` §17's, and this page does not change
it. What this page does is make the naming short: each row's Gate cell is what to name.

- **R3b** has one gate - the migration. "R3b, migration gate" is the whole instruction.
- **R1** and **R2** each have two - the migration and the contract - and §17 wants both named.

The parent records the owner's verbatim words beside the row they name, so the round doc carries the authorisation
rather than a paraphrase of it. If the shorthand alone is ever ambiguous, the record quotes the row as well.
