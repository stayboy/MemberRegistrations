# Round - freemode-tier

|                        |                                                                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                                                                                                                                      |
| Tier                   | 2                                                                                                                                                                                           |
| Mode                   | `attended`                                                                                                                                                                                  |
| Base                   | `c21f443` (origin/main; this doc applied onto current main 2026-12-14)                                                                                                                      |
| Review rounds          | 2                                                                                                                                                                                           |
| Gate runs in parent    | 1                                                                                                                                                                                           |
| Spec                   | `AGENTS.md` section 3 and `documents/agents/orchestrator-policy.md` (process work)                                                                                                          |
| Workers                | `single`                                                                                                                                                                                    |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (protected text and integration); worker opencode/hy4-flash-free (check-round and its tests)`                                                 |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                                           |
| git-seat-budget        | 5 briefs (`1 branch + 1 commit + 1 push + 1 pr + 1 merge`) on `chore/freemode-tier-main`; the owner's "open pr. merge when ready" (2026-12-14) authorises briefs 3-5, merge only when green |

**Basis:** the owner's instruction, 2026-12-04 — "add a tier called FreeMode. in freemode worker resolves
to 'hy4 flash (opencode)' as worker, reviewer is current session model. reviewer kicks in for every work
done by worker after every round to ensure spec is followed. do not be aggressive in review in this step in
freemode" — with three follow-up choices answered directly in the same session, and one scope correction the
same day: "keep models as-is. do not use freemode tier to write or review spec, protected text or grills".

## Decisions

The frontier was parent-written and the owner answered it directly, which AGENTS.md section 2 allows
("the grill is the default, not a gate"). Recorded here because three of the answers change the policy
text.

| #   | Question                                           | Owner's answer                                                                                                                                                                                    | Cost accepted                                                                                                  |
| --- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1   | Which work may run in FreeMode?                    | **Everything**, including a migration, a wire change and auth, with the current session as reviewer.                                                                                              | Section 17 still parks an unnamed hard gate, so FreeMode carries the build, not the authorisation.             |
| 2   | How is "not aggressive" defined?                   | **Spec conformance only**: a spec contradiction, a failing gate or an untested behavioural change blocks; style, robustness and polish note.                                                      | Nits accumulate and are swept from the backlog rather than the round.                                          |
| 3   | How does FreeMode appear in the Tier row?          | **A named tier**: `\| Tier \| FreeMode \|`, accepted by `check-round` beside 0, 1 and 2.                                                                                                          | The validator and its tests change, and FreeMode must meet every changed-path floor rather than sit below one. |
| 4   | Does FreeMode cover specs, protected text, grills? | **No** (owner, 2026-12-04): FreeMode never writes or reviews a spec, protected text or a grill round; those keep `reviewer-pro` and `grill-flash`, and the existing model rankings are unchanged. | FreeMode cannot carry governance work, so a round that needs one is not a FreeMode round.                      |

The tier is **not retroactive**: this round that creates it is Tier 2, and a round records FreeMode only
when the owner places it there.

## Seats

| Seat            | Picked (local) | Window | Class             | Candidate probed                           | Basis                                                             |
| --------------- | -------------- | ------ | ----------------- | ------------------------------------------ | ----------------------------------------------------------------- |
| Worker          | `2026-12-04`   | out    | `freemode-worker` | `opencode/hy4-flash-free` - see the Review | The tier's one candidate; the probe is this round's own dispatch. |
| Reviewer (§10a) | `2026-12-04`   | out    | `reviewer-pro`    | `ollama-cloud/deepseek-v4-pro:0813`        | Outside 12:00-18:00 on Friday, the first choice.                  |

## Plan

1. `AGENTS.md` section 3 gains the FreeMode bullet, its exclusion (no spec, protected text or grill),
   and a sentence in the "worker at every tier" paragraph.
2. `documents/agents/orchestrator-policy.md` gains the tier, two seat rows, and the exceptions to the
   reviewer class and the worker-at-every-tier rule.
3. `documents/agents/seats.json` gains the `freemode-worker` class, one candidate, with the note that
   the reviewer is not a class; no existing class or candidate changes.
4. `scripts/check-round.mjs` reads `FreeMode` as the named tier and carries it as Tier 2 for the worker,
   seat, mock-parity and path-floor rules; `tests/meta/check-round.test.ts` gains the cases.
5. `documents/rounds/README.md` records the Tier row shape, the FreeMode review line and its `Seat:`
   meaning.
6. Section 10a reviews the three protected documents; the record is re-pinned.

The tree also carries build A's `0035` migration and its Drizzle mirror (`src/db/migrations.ts`,
`src/db/schema.ts`, `tests/db/notification-send-migration.test.ts`), which belong to the notifications
round. They are committed on `feat/notifications-drawings` before this round's branch is cut, so this
round's commit carries only the FreeMode paths.

## Verification

gate-run 2026-12-04T07:27:41.933Z profile=fast steps=4/4 lines=4 bytes=703

## Git writes

| #   | Actor                 | Verb   | Model                                 | What                                                                       |
| --- | --------------------- | ------ | ------------------------------------- | -------------------------------------------------------------------------- |
| 1   | parent                | branch | n/a                                   | `chore/freemode-tier-main`, from `origin/main` `c21f443` (2026-12-14)      |
| 2   | parent                | commit | n/a                                   | cherry-pick of `747f47b` with conflicts resolved against current main      |
| 3   | git-executor rung 1/2 | push   | per `seats.json` git-executor ranking | `chore/freemode-tier-main`; rung 1 first, rung 2 fallback                  |
| 4   | git-executor rung 1/2 | pr     | per `seats.json` git-executor ranking | PR into `main` (supersedes conflicting PR #333 on `chore/freemode-tier`)   |
| 5   | git-executor rung 1/2 | merge  | per `seats.json` git-executor ranking | squash merge only when `verify`, `ui` and `ui-e2e` are green and mergeable |

## Mock sign-off

n/a - no user-visible surface.

## Mock parity

n/a - no mock.

## Review

Seat: consistent.

- **Pass 1** — ACCEPT with five P2s: the README opener still said Tier 1-2; the `Seat:` line assumed
  both authors were different from the reviewer; the policy's illustrative list dropped `auth`;
  "FreeMode keeps the worker" did not name the class; two dashes disagreed. All five applied.
- **Scope correction** — the owner removed FreeMode from spec, protected text and grill work. The seat
  table, the reviewer paragraph and the three protected documents were rewritten to match.
- **Pass 2** — REWORK on one P1: the policy assigned the grill seat to `reviewer-pro`. Fixed to
  "a grill round keeps `grill-flash`".
- **Pass 3** — ACCEPT on the final bytes.

The seat is consistent because the reviewer is not the worker: the parent integrates the worker's diff
and does not author it. Section 10a reviewed the three protected documents; the record pins
`AGENTS.md` `5dbeb0df…`, the policy `47f4eb32…` and the README `077d4e14…`.

## Acceptance

Accepted 2026-12-04. The tier exists in the three protected documents, in `seats.json` and in the
validator, the §10a record pins the reviewed bytes, and `check-round` accepts `| Tier | FreeMode |` with
a worker and a seat verdict while meeting every path floor. No existing model, candidate or ranking
changed, and FreeMode is excluded from spec, protected text and grill work.

### Amendment — 2026-12-14 (owner-directed, tip amended in place)

The owner opened this branch and amended the tier; this round's own Tier stays 2 (the tier is still
not retroactive), and FreeMode still never writes or reviews a spec, protected text or a grill round.
What changed:

- `freemode-worker` is unpinned: `seats.json` carries `default`, not `opencode/hy4-flash-free`, so a
  dispatch uses the OpenCode default model and the round doc records the resolved model.
- Two owner confirmations open every FreeMode round, recorded under `## Seats` and enforced by
  `check-round` R9: the worker default (or a named presented model) is explicitly confirmed before
  the first dispatch, and the named current-session reviewer model is explicitly accepted at open.
  No confirmation, no dispatch.
- Each acceptance follows a probed-and-free presentation: only models probed correct that day and
  free (zero catalogue cost, or the provider Free tier) are presented, providers in the order opencode, ollama-cloud,
  cline-pass. Probed 2026-12-14 for this amendment's record: `opencode/hy4-flash-free` and
  `ollama-cloud/beam` each answered a one-line probe and are free at zero catalogue cost, and
  `opencode/muse-ember-1.1-free` is the current session's model (free at zero cost, running). The
  ClinePass picker (owner screenshot, 2026-12-14) lists two Free models — Nemotron 3.5 Super VL and
  Nemotron 3.5 Lightning Free, limited usage on a separate quota — but no candidate id for either
  answered through OpenCode dispatch here (six ids unavailable), so they are not probed-correct and
  are not presented until a probe answers; the subscribed cline-pass DeepSeek model probed correct
  but is not free ($0.15/$0.60 catalogue), so it is not presented either.

The three protected documents were re-reviewed under section 10a for the amended bytes and the
record re-pinned in this same commit. The frontier for this amendment was settled by the owner
answering directly in session (the OpenCode-default meaning, per-round confirmation timing for both
seats, docs-plus-validator enforcement, and amend-in-place), which AGENTS.md section 2 allows; it is
recorded here rather than as a seat-run grill.

Applied onto current main 2026-12-14: the owner chose the cherry-pick route after PR #333 (on the stale `chore/freemode-tier`) conflicted in 12 files. Only the FreeMode tip (`747f47b`) was cherry-picked onto `origin/main` `c21f443` as `chore/freemode-tier-main`; conflicts in the policy seat table, `seats.json` and the review record were resolved in favour of current main text plus the FreeMode rows/classes above. The protected-writer seat is not a dispatchable agent in this harness, so the conflict resolution was parent-integrated and the section 10a reviewer-pro review of the applied bytes is the control, recorded in the re-pinned record. PR #333 is superseded by this branch's PR.

## Deviations

- None for the 2026-12-04 round. The 2026-12-14 amendment above is owner-directed in-session work on
  protected text, recorded under Acceptance; its section 10a review is the control, as it was for
  the original bytes.
