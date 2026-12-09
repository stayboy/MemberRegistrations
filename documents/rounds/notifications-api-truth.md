# Round - notifications-api-truth

|                        |                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                       |
| Tier                   | 2 - Reviewed (wire contract + behaviour fixes)                                                             |
| Mode                   | `attended` (scope settled by the way-forward grill's Q8/Q9; the owner answered "all yes")                  |
| Base                   | `6cd5c23`                                                                                                  |
| Review rounds          | 0                                                                                                          |
| Gate runs in parent    | 0                                                                                                          |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-49, FR-53, the route table, the summary) |
| Workers                | `single`                                                                                                   |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017                                                               |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                    |
| Grill seat             | none new — the way-forward grill (2026-12-08) settled this round's scope at Q8/Q9                          |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate                                               | Basis                                                 |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------- | ----------------------------------------------------- |
| worker       | `2026-12-09`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — probe at open | outside 12:00-18:00                                   |
| spec review  | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — probe at dispatch | outside the window, where section 10a names 0813      |
| code review  | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — probe at dispatch | Tier 2's independent review                           |
| git-executor | `2026-12-09`   | any    | `git-executor` | `ollama-cloud/mimo-v2.6-flash` — promoted 2026-12-09    | the free rung's replacement, recorded in `seats.json` |

## Scope

The round the way-forward grill settled at **Q8**: three contract items and three behaviour fixes, one Tier 2 round.

**The wire** (one contract gate):

1. **`retryableFailed`** — **the summary** gains the count the spec already names (the route table, FR-49 and AC-49 put it there as a sub-count of `failed`, not a fifth partition); the grid gains no count. The officer's retry selection then has a server number rather than a client derivation.
2. **The `skipReason` enum** — widened to carry `event_suppressed` and `occurrence_cancelled`: the check constraint has permitted both since `0035` (the `event_suppressed` writes are `0036`'s), while the Zod enum and so the frozen wire reject them; a strict client currently refuses those rows.
3. **The masked-recipient example** — reconciled with `maskDestination`'s single leading character (the helper is right; the example drifts).

**The behaviour** (no gate):

4. `decodeCursor` validates the values, not only the keys, so a hand-made cursor is `422 cursor_not_valid` rather than a 500.
5. The summary's range buckets by `at time zone 'UTC'`, not the session timezone (AGENTS §4).
6. The **route** docstring for the single retry tells the truth about `transport_unavailable` (the repository's already does).

**Deferred**: the digest's failure instant needs a column, so it stays with a future `notification-daily-job` round (backlog 180.3).

## Plan

- **No spec amendment.** Items 1-2 are code aligning to text the spec already carries; only item 3's example lives in `src/openapi.ts`. The work is the wire change itself, and the gate is the owner's go on it.
- The code for items 1-3 with the regenerated `openapi.json` and the snapshot named paths; the code for 4-6 with their tests.
- The divergence ledger's rows cleared as each closes.

### Gates

- **The wire contract** — the standing list's `notifications-api-truth` entry names "the contract-truth wire change (three items)"; the owner's go names the round.
- No migration, no auth. `smoke` is **required**: this is a wire-contract change (§7), not a conditional one.

### Risk and rollback

- Additive on the wire except the enum widening and the mask example, which no client yet consumes.
- The UTC bucket changes a boundary at most once per day; the test pins it with a session timezone forced to a non-UTC zone.
- Rollback is a revert of the schema, handlers and snapshot together.

### Acceptance

1. The summary returns `retryableFailed`, computed as the spec's sub-count of `failed`; the widened enum is in the schema and the snapshot, with no spec edit needed.
2. `GET` returns `retryableFailed`; a stored `event_suppressed` or `occurrence_cancelled` row is accepted by the schema.
3. The mask example matches the helper.
4. A hand-made cursor is `422 cursor_not_valid`. — **met** (the old fixture carried an invalid uuid and was fixed).
5. The summary buckets in UTC under a non-UTC session. — **met** (forced `Pacific/Kiritimati`).
6. The **route** docstring for the single retry matches the rule. — **met**.
7. `verify` and `smoke` pass; the snapshot moves only by the intended additions. — **met** (`smoke` PASS).

## Review

**Plan review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): REWORK, `Seat: consistent`.** One **P1** - the
plan left `retryableFailed`'s home open ("the deliveries read or the summary") when the spec pins it to the summary as a
sub-count of `failed` - and one **P2**: items 1-2 were labelled a spec amendment needing re-approval, while the markdown
spec already states both and the work is code aligning to it; the example lives in `src/openapi.ts`, not the spec. Three
**P3s** (the docstring to fix is the route's; `smoke` is required, not conditional; the enum's check has permitted both
values since `0035`, the writes are `0036`'s). **All fixed above.**

Seat: consistent

**Code review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT, `Seat: consistent`.** No P1/P2; one
**P3** (the summary example's `retryableFailed: 4` coincides with `queued: 4`, cosmetic). Every item verified against the
spec, the partition still sums, the snapshot moved only by the intended additions, and the UTC test is real (PGlite
honours the forced zone). The review added one tracking gap: **`status=retryable`** - the spec's derived grid filter -
is unserved and was recorded nowhere; the backlog now carries it.

Seat: consistent

## Verification

| Gate      | Command          | Result |
| --------- | ---------------- | ------ |
| Spec pass | manual           |        |
| Full gate | `npm run verify` |        |
| Smoke     | `npm run smoke`  |        |

gate-run 2026-12-09T07:43:17.618Z profile=fast steps=4/4 lines=4 bytes=703

## Git writes

| #   | Actor                 | Verb   | Variant | Content                                                                                  |
| --- | --------------------- | ------ | ------- | ---------------------------------------------------------------------------------------- |
| 1   | `parent`              | branch | open    | cut `feat/notifications-api-truth` from `main` (`6cd5c23`) — the owner's "go on to next" |
| 2   | `parent`              | commit | open    | this round doc                                                                           |
| 3   | `git-executor rung 2` | commit | close   | the spec, the code, the contract and the tests                                           |
| 4   | `git-executor rung 2` | push   | close   | on the owner's word                                                                      |
| 5   | `git-executor rung 2` | pr     | close   | on the owner's word                                                                      |
| 6   | `git-executor rung 2` | merge  | close   | after `verify`, `ui`, `ui-e2e`                                                           |

`git-seat-budget: 6` = 1 branch + 2 commits + 1 push + 1 pr + 1 merge, within the 12 default.

## Mock sign-off

n/a — no screen is drawn or re-cut.

## Mock parity

n/a — the parity ledgers are untouched.

## Deviations

- **No new grill.** The way-forward grill's Q8/Q9 settled the scope: three contract items and three fixes, the digest stamp deferred.
