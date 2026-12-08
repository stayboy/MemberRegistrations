# Round - notifications-programme-repair

|                        |                                                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                      |
| Tier                   | 1 - Plan (docs only, no behaviour)                                                                        |
| Mode                   | `attended` (the way-forward grill answered the frontier; no new grill)                                    |
| Base                   | `e168bf4`                                                                                                 |
| Review rounds          | 0                                                                                                         |
| Gate runs in parent    | 0                                                                                                         |
| Spec                   | none amended; this round repairs the programme's own documents against the approved spec                  |
| Workers                | `single`                                                                                                  |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (build plan, backlog, milestone sentence)                    |
| Verbs this round needs | `branch`, `commit`, `push`, `pr`, `merge`                                                                 |
| Grill seat             | `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out, 08:40 Tuesday 2026-12-08) — skill: `grilling` |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate                                                    | Basis                                                                      |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------- |
| worker       | `2026-12-08`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — probe at open      | outside 12:00-18:00; the first dispatch is the probe                       |
| code review  | `2026-12-08`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — if one is run          | outside-window first choice; a docs-only round usually needs none          |
| git-executor | `2026-12-08`   | any    | `git-executor` | rung 1 out of credits; rung 2 `ollama-cloud/mimo-v2.6-flash` | the previous rounds' observed failure; rung replacement due at close (Q13) |

## Grill

The seat (`grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017`, outside the window) ran the **way forward** round and
returned sixteen questions; the owner answered **"all yes"** (2026-12-08). This round implements Q1, Q3, Q4, Q5, Q6,
Q7, Q10, Q11, Q15 and Q16 in documents; Q2, Q8, Q9, Q12, Q13 and Q14 belong to later rounds or the close.

**Q1 — the gate protocol.** Accepted: a **dated standing list** in `notifications-build-plan.md` under "How to authorise
a round", naming each round and its gates up to the milestone, **excluding R2's destructive migration**; the parent
always quotes the sentence it is about to spend, so a one-word "yes" is the instruction; an entry is **void** when a
round's approved plan adds a gate the entry did not name.

**Q3 — the build plan's R1 and R2 rows describe the retired model.** Accepted: rewrite both against N-15 before either is
authorised — no slot patterns, no seeded "Church standard" pattern, no backfill, the preset kept, the aside name
settled.

**Q4 — one migration name each.** Accepted: `0040_notification_templates` and
`0041_notification_plan_materialised`; "…_first" is a relic of the retired ordering.

**Q5 — the preset survives R2.** Accepted: R2 must not drop `notification_defaults.slots`; the standard schedule is a
preset, not a plan row.

**Q6 — retire "the UI wire contract" as a gate.** Accepted: a UI round's only park is its §14 mock signature; the
snapshot test and the `ui` job are the control on the contract.

**Q7 — R1 stays one round, two PRs** (contract-only, then handlers).

**Q10 — mocks are signed per UI round, not in a batch:** Deliveries signs 13+27; the plan-page round signs 44+49 after
R2; 28's re-cut rides that pass.

**Q11 — the Deliveries round gains the event card and the occurrence-cancel dialog**, closing AC-52.

**Q15 — the `Status` column debt is retired, not paid:** fix forward when a doc is next touched; no bulk edit.

**Q16 — `tag` is deferred past the milestone**, and the milestone sentence says so: "the authoring loop, with five of
six _Applies to_ targets".

Also accepted for later rounds: Q8 (`notifications-api-truth` after R1, before R2), Q9 (the order), Q12 (R1's mocks are
already signed, recorded in its Gates cell), Q13 (the git-executor rung replacement at the close), Q14 (`publish` after
`about` and after R2).

## Plan

### Why this round

The programme's own documents now disagree with its approved spec: the build plan still describes slot patterns, a
backfill and a UI-wire-contract gate that the spec retired, names the wrong migrations, and leaves the four UI rounds
unwritten. The gate protocol also lives only in transcripts, which is what has stalled two rounds.

### Scope

- `documents/rounds/notifications-build-plan.md`:
  - **"How to authorise a round"** — the dated standing list (Q1), each entry a round, its gates, and its dependency;
    R2's destructive migration excluded and named separately; the void-on-scope-change rule; the exact sentence the
    parent quotes.
  - **R1 row** rewritten against N-15 (Q3, Q4, Q12): `0040_notification_templates`; the library of records and
    revisions, scope, readiness, schedule, kind → content channel, the flier re-key; **no** slot patterns, **no** seeded
    pattern, **no** `standard_slot_pattern_id`; the Gates cell records that states 45-48 are already signed; the
    contract-only PR first.
  - **R2 row** rewritten (Q3, Q4, Q5): `0041_notification_plan_materialised`; **no** backfill and no data move; the
    preset `notification_defaults.slots` is kept; the aside name for the landed plan-scoped table is settled and the
    drop follows it; the destructive gate stands alone.
  - **R4 row replaced** by the four UI rounds written out (Q6, Q10, Q11): shell + Templates; Deliveries (with the
    event card and the occurrence-cancel dialog, closing AC-52); Mutes/Reasons; plan page + composer. Each names its
    mock states and its §14 signature; "the UI wire contract" is struck as a gate.
  - **"The programme after R3b"** table: eight rounds with gates, dependencies and owners.
- `documents/backlog.md`: drop the four-target debt row (Q10) and correct the false "50-54 stay `target`" clause;
  drop the `Status` row (Q15); retitle the five-drift row to four plus the deferred digest stamp (Q8's scope).
- This round doc: the milestone sentence (Q16).

### Gates

- None: no migration, no wire change, no auth, no public route. Docs only.

### Risk and rollback

- The risk is a stale sentence surviving; the control is the grep in Verification (no `standard_slot_pattern_id`, no
  "backfill", no "pattern editor", no "UI wire contract" in the build plan).
- Rollback is a revert of documents.

### Acceptance

1. A reader can name every remaining round, its gates and its dependency from the build plan alone. — **met** (the
   standing list and "The programme after R3b").
2. No build-plan text describes the retired model: no slot patterns, no seeded pattern, no backfill, no dropped preset,
   no "UI wire contract". — **met** (the grep returns nothing).
3. The migration names are `0040_notification_templates` / `0041_notification_plan_materialised` throughout. —
   **met**.
4. The four UI rounds are written out with their mock states and their §14 signature, and AC-52 has an owner. —
   **met** (Deliveries carries the event card and the occurrence-cancel dialog).
5. The standing gate list carries the exact sentence the parent quotes, and the void rule. — **met**.
6. The milestone sentence records the `tag` exclusion. — **met**.
7. `npm run verify:fast` green; `check-round` green; the grep is clean. — **met**.

## Verification

| Gate      | Command                                                                                                                  | Result |
| --------- | ------------------------------------------------------------------------------------------------------------------------ | ------ |
| Round doc | `node scripts/check-round.mjs`                                                                                           |        |
| Fast gate | `npm run verify:fast`                                                                                                    |        |
| Grep      | `rg "standard_slot_pattern_id\|backfill\|pattern editor\|UI wire contract" documents/rounds/notifications-build-plan.md` |        |

gate-run 2026-12-08T11:45:30.101Z profile=fast steps=4/4 lines=4 bytes=702

## Git writes

| #   | Actor                 | Verb   | Variant | Content                                                                                                |
| --- | --------------------- | ------ | ------- | ------------------------------------------------------------------------------------------------------ |
| 1   | `parent`              | branch | open    | cut `chore/notifications-programme-repair` from `main` (`e168bf4`) — the owner's "go on to next round" |
| 2   | `parent`              | commit | open    | this round doc                                                                                         |
| 3   | `git-executor rung 2` | commit | close   | the build plan, the backlog and this doc                                                               |
| 4   | `git-executor rung 2` | push   | close   | the branch                                                                                             |
| 5   | `git-executor rung 2` | pr     | close   | PR against `main`                                                                                      |
| 6   | `git-executor rung 2` | merge  | close   | after `verify`, `ui`, `ui-e2e`; squash and pull                                                        |

`git-seat-budget: 6` = 1 branch + 2 commits + 1 push + 1 pr + 1 merge, within the 12 default.

## Mock sign-off

n/a — no user-visible surface changes; the mock work is named for later rounds.

## Mock parity

n/a — no mock is drawn or re-cut.

## Deviations

- **No new grill.** The way-forward grill's sixteen answers are this round's frontier; the owner accepted them
  ("all yes", 2026-12-08).
- **Q8's round, Q13's seat replacement and Q14's `publish` are not here** — they belong to `notifications-api-truth`,
  the close of this round, and the owner's own dispatch respectively.
- **Two of the grill's premises were wrong, and no row was invented.** Q10 and Q15 each named a backlog row that does
  not exist: there is no row stating that the four mock targets must be signed before their UI rounds, and no
  `Status`-column row anywhere. The corrections they intended are carried by the rows that do exist — backlog 173's
  false "50-54 stay `target`" clause now states the truth (13/27/44/49 are `target`, each UI round signs its own at
  open, 50-54 are signed), and the contract-drift row now reads four plus the deferred digest stamp. The round doc
  records the correction rather than a row that was never there.
