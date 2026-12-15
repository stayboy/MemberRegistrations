> **Superseded on approval (2026-12-02).** The template-first reshape folds into
> `documents/specs/member-registrations-event-notifications.md` (N-15, FR-64-FR-85) and drops the
> expand-and-contract data move (Q11). R3b renumbers to `0035`/`0036`; R1/R2 are re-planned against
> the merged spec with `0037`/`0038` in the round that plans them. The R1, R2 and UI rows below were
> rewritten against the merged spec on 2026-12-08; the rest of the page keeps its dated history.

# The notifications build plan

One page that binds the spec's gates to rounds, so authorising a round is a short instruction rather than a composed
sentence. It records the shape the owner has approved; where it differs from an older record, it says so and reconciles
it (§1).

Every row marked a migration or a contract is a **hard gate** under `AGENTS.md` §17; a UI round's mock signature is a
§14 gate, not a §17 one. This page does not authorise any of them, and it does not amend §17.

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

|                  |                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lands**        | `0040_notification_templates`: the library of records and revisions, the revision's scope targets, readiness and publication, the schedule, the kind → content-channel payloads, and the `event_fliers` re-key to `(template_id, template_revision)`; plus the **template wire contract**                                                                             |
| **Gate needed**  | **two**: the migration, and the template wire contract. States 45-48 were signed on 2026-12-07, so no §14 gate blocks the library                                                                                                                                                                                                                                     |
| **Exit test**    | the contract snapshot matches; the drift check passes; a template's revisions list one ready beside one draft; publishing flips the head draft to `ready` and the revision it replaces to `superseded`; a touched empty body answers `422 template_empty`; a duplicate name answers `409`; the flier re-keys to `(template_id, template_revision)`; both drivers pass |
| **Rollback**     | a companion migration while the plan-scoped table (renamed `notification_templates_plan_scoped` in `0040`) and `notification_defaults.slots` still exist - `0040` adds and renames aside, **it drops nothing**                                                                                                                                                        |
| **Not included** | `0041`, the plan rewiring, any data move, any UI                                                                                                                                                                                                                                                                                                                      |

**Order inside the round:** the contract-only PR first (`parallel-ui-api.md`: schemas, examples and the snapshot, no
handler change), merged before the handlers, because a contract generated from Zod schemas cannot be written after
them without becoming a description of them.

## Round R2 - the plan rewiring

|                  |                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lands**        | `0041_notification_plan_materialised`: the plan's template pointer, `inbox_skipped`, the widened `skip_reason`, the widened slot offset check, and the **drops** - the `notification_templates_plan_scoped` aside and every local plan row, in dependency order. `notification_defaults.slots` stays as the preset                                                                                                                  |
| **Gate needed**  | **two, named separately**: the destructive migration `0041_notification_plan_materialised` - it is never in the standing list - and the plan wire contract                                                                                                                                                                                                                                                                          |
| **Exit test**    | a revision records one `(template_id, template_revision)` pointer and materialises its slots against the event's occurrences; a re-freeze takes the newest ready revision and answers `409 no_newer_revision` when the plan already holds it; a slot with no SMS body writes no inbox message and records `inbox_skipped`; `skip_reason` admits `no_template`; `notification_defaults.slots` still holds the preset after the drops |
| **Rollback**     | **none from code.** This is the only migration that destroys data; its rehearsal is part of the round                                                                                                                                                                                                                                                                                                                               |
| **Not included** | the UI                                                                                                                                                                                                                                                                                                                                                                                                                              |

## The UI rounds

The screens are the UI rounds below: **U1a** ships the shell and Templates, **U1b** the editor's schedule, slots,
Variables, flier and preview, **U4** is split in two (U4a the plan page made whole, U4b the composer), and the
publish-opening UI is its own round. Each signs its own mocks at open (Q10), and none parks on a wire contract
beyond the named gates: the snapshot test and the `ui`/`ui-e2e` jobs are the contract's control (Q6), except U1b's
one additive preview property and U4a's two additive reads (named 2026-12-15), each named as a gate below.

| Round                                              | Lands                                                                                                                                                                                                                                                                                                                       | Gate (its only park)                                                                                                                                                                                                                           | Mock states                          | Depends on                 |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------- |
| **U1a - the shell and Templates** (this round)     | the Notifications section and its six-item sub-nav (Templates · Deliveries · Plans · Mutes & blocks · Reasons · Defaults) with its six route placeholders, the templates landing (`38`) with its filter bar and P-1 rows, and the record editor's details, Applies to, save with the ETag, Archive and Publish (`39`, `45`) | §14: `38`, `39` and `45` signed 2026-12-07; any re-cut is signed at open                                                                                                                                                                       | 38, 39, 45                           | R1                         |
| **U1b - the editor's schedule, slots and preview** | the schedule rows with their resolved instant, the slot dialog with its four channel panes, the Variables tab, the flier and the preview                                                                                                                                                                                    | §14: `29` and `46`-`48` signed 2026-12-07; the three re-cuts (`39b` the schedule editor, `39c` the expanded rail, `39d` the Variables tab) signed at open. **A §17 wire gate**: the preview read's resolved-instant property, named separately | 29, 46-48, 39b-39d (re-cut)          | R1 and U1a                 |
| **U2 - Deliveries**                                | the grid, its summary, replay and bulk retry, preferences, the event detail's Notifications summary card (AC-52) and the occurrence-cancel dialog                                                                                                                                                                           | §14: 13 and 27 signed at open                                                                                                                                                                                                                  | 13, 27 (cancel-occurrence)           | R3b's endpoints            |
| **U3 - Mutes and Reasons**                         | the member settings, mutes and blocks with their lifts, and the reason catalogue page                                                                                                                                                                                                                                       | §14: 43 and 50-54 signed 2026-12-07                                                                                                                                                                                                            | 43, 50-54                            | the `about` wire           |
| **U4a - the plan page made whole**                 | Send controls, the Deliveries and Change notices tabs, and the Poster designs panel (the design authoring) on the plan page shell                                                                                                                                                                                           | §14: `28` re-cut, `49` and the new design/tab states signed at open. **A §17 wire gate (named 2026-12-15)**: the plan-scoped deliveries and change-notices reads                                                                               | 28 (re-cut), 49, new                 | notifications-plans merged |
| **U4b - the composer**                             | the change-notice composer dialog and its doors (the silent-date verb, the cancel handoff)                                                                                                                                                                                                                                  | §14: `31`/`32`/`56`-`60` refreshed and `27` re-cut at open                                                                                                                                                                                     | 31, 32, 56-60 (refresh), 27 (re-cut) | U4a                        |
| **Publish-opening UI**                             | the event form/detail publish doors for FR-98 (the pick dialog, the typed acknowledgement, the `openedPlan` summary, the coverage states)                                                                                                                                                                                   | §14: its states signed at open                                                                                                                                                                                                                 | new                                  | FR-98 (landed)             |

## Ordering rule

The mock round draws **after the spec is approved** (owner, 2026-12-02) - the reshape's screens are drawn against the
approved model, not before it. Then R3b (`0037`/`0038`, which closes the contracted endpoints with no handler) —
renumbered 2026-12-07 in round `notifications-r3b`; the library and the plan rewiring move to `0040`/`0041`,
then R1's contract and handlers, then `notifications-api-truth`, then R2, then the UI rounds. The
expand-and-contract order this page used to state is retired: Q11 drops the plan-scoped table with no data move, so
there is no window to preserve and no rename to sequence.

`publish` is not a round: the Compose rebuild runs on clean `main` after `notifications-reason-about` (`0037`-`0039`)
and again after R2 (`0040`-`0041`).

**Done** is the authoring loop — a template library, a plan materialised from a frozen revision, and its
screens — with **five of six** _Applies to_ targets; the `tag` entity is N-14's separate gated round. The member
inbox (`34`) and the change-notice flows (`56`-`60`) are **drawn but post-milestone by design**, so "done" means
the authoring loop, not every drawing live.

## How to authorise a round

§17 needs the owner to name the round **and** the gate; that rule is `AGENTS.md` §17's, and this page does not change
it. What this page does is make the naming short.

- The owner's go **names the round and its gate(s)**. The parent always quotes the sentence it is about to spend, so a
  one-word "yes" is the instruction rather than a paraphrase of one.
- The **standing list** below authorises the named gates for these rounds up to the milestone. An entry is **void**
  when that round's approved plan adds a gate the entry did not name, and the owner re-names it before the round builds.
- Anything **destructive, security, auth, tenant-isolation or a public-route deletion** is never in the list. It keeps
  its own sentence.
- The sentence shape is `` `<round slug>`: <gate one> and <gate two> `` — for example
  `notifications-reason-about: the migration and the wire contract`.

The parent records the sentence beside the row it spends, in the round doc.

**Standing list (2026-12-08).** A row authorises these gates only:

| Round                                                                                                                 | Gates it carries                                                                                                 | Depends on                         |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `notifications-reason-about` (landed `e168bf4`)                                                                       | migration `0039_notification_change_reasons_about`; the reason wire contract                                     | —                                  |
| `notifications-template-library` (R1)                                                                                 | migration `0040_notification_templates`; the template wire contract                                              | the spec's N-15                    |
| `notifications-api-truth`                                                                                             | the contract-truth wire change (three items)                                                                     | R1                                 |
| the UI rounds (shell + Templates, Deliveries, Mutes/Reasons, the plan page rounds U4a/U4b and the Publish-opening UI) | none beyond the §14 mock signature; U4a's two additive reads are named separately (2026-12-15), not carried here | their mocks and, for Templates, R1 |
| `notifications-plan-materialised` (R2)                                                                                | **excluded**: its migration `0041_notification_plan_materialised` is destructive and is named separately         | R1, api-truth, the rehearsal       |
| the `tag` entity                                                                                                      | **excluded**: its own migration gate, deferred past the milestone                                                | —                                  |

## The programme after R3b

Eight rounds remain after `notifications-reason-about` (landed `e168bf4`, `0037`-`0039`):

| Round                                            | Gates it carries                                                                                                                                            | Depends on                                   |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `notifications-programme-inventory` (this round) | none - documents only                                                                                                                                       | `notifications-reason-about`                 |
| `notifications-template-library` (R1)            | migration `0040_notification_templates`; the template wire contract                                                                                         | N-15; states 45-48 signed                    |
| `notifications-api-truth`                        | the contract-truth wire change (the `retryableFailed` count, the widened `skipReason` set, the masked-recipient example)                                    | R1                                           |
| `notifications-plan-materialised` (R2)           | the destructive migration `0041_notification_plan_materialised`, named separately; the plan wire contract                                                   | R1, `notifications-api-truth`, the rehearsal |
| UI 1 - shell + Templates                         | none beyond the §14 signature (45-48 signed)                                                                                                                | R1                                           |
| UI 2 - Deliveries                                | none beyond the §14 signature (13 and 27 at open)                                                                                                           | R3b's endpoints                              |
| UI 3 - Mutes & Reasons                           | none beyond the §14 signature (43, 50-54 signed)                                                                                                            | the `about` wire                             |
| UI 4a - the plan page made whole                 | the §17 wire gate (the plan-scoped deliveries and change-notices reads), named 2026-12-15; the §14 signature (`28` re-cut, `49` and the new states at open) | notifications-plans                          |
| UI 4b - the composer                             | none beyond the §14 signature (`31`/`32`/`56`-`60` refresh, `27` re-cut at open)                                                                            | UI 4a                                        |
| Publish-opening UI                               | none beyond the §14 signature (its states at open)                                                                                                          | FR-98 (landed)                               |

## Records this page reconciles

**R3b's gate.** Three records said R3b parks on a **wire contract**; that was true when they were written and is not
true now:

- `documents/backlog.md` - "R3b parks on its wire-contract gate". The row now carries the migration gate.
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
