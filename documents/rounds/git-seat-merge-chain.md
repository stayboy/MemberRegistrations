# Round - git-seat-merge-chain

|                        |                                                                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - building                                                                                                                                      |
| Tier                   | 1 - Plan (process config and its guards; no product behaviour)                                                                                       |
| Mode                   | `attended` - the owner: "ensure grill fixes seat's ability to carry it out"                                                                          |
| Base                   | `9aec6f4`                                                                                                                                            |
| Review rounds          | 0                                                                                                                                                    |
| Gate runs in parent    | 1 (the fast gate below)                                                                                                                              |
| Spec                   | n/a - no product spec; `AGENTS.md` section 9, `.github/merge-policy.md`, `documents/agents/orchestrator-policy.md` (Seats, the budget), `seats.json` |
| Workers                | `single`                                                                                                                                             |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017                                                                                                         |
| Verbs this round needs | `branch` (done by the parent), `commit`; `push`, `pr`, `merge` on the owner's separate words                                                         |
| Grill seat             | `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (08:3x Thursday 2026-12-10, outside the window) - `grill-me` read and quoted                   |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate                               | Basis                                                    |
| -------- | -------------- | ------ | -------------- | --------------------------------------- | -------------------------------------------------------- |
| worker   | `2026-12-10`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` | outside the window this is the class's first candidate   |
| grill    | `2026-12-10`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` | outside the window; the day's probe, answered            |
| git seat | `2026-12-10`   | any    | `git-executor` | `ollama-cloud/mimo-v2.6-flash`          | `seats.json`'s first rung after the 2026-12-09 promotion |

## Grill

The seat read the two seat files, the merge policy, the policy's Seats and budget sections, `seats.json`, the guards,
and the live round. Ten questions, each answered with a recommendation and a cost; the owner took the whole frontier
with "ensure grill fixes seat's ability to carry it out". The decisions:

- **F5 - one `checks:` form.** `git-executor.md:79` demands a PR number for a merge; `:113-115` permits "as the chain's
  wait condition" when the chain opens the PR itself. One form: `checks: chain` or `checks: <n>`, with the three names
  as a set, and **"already green" retired** - a check can flip between the brief and the merge, so the seat must observe
  the rollup itself and return it.
- **F2 - the rung files are inverted against `seats.json`.** `git-executor.md:4` pins `opencode/deepseek-v4.1-flash-free`
  (the rung that failed twice on "Free usage limit" and was demoted last on 2026-12-09);
  `git-executor-fallback.md:4` pins `ollama-cloud/mimo-v2.6-flash`, which `seats.json` now ranks **first**. Swap the
  frontmatter values, keep the file names: `seats.json` owns model ids, the `-fallback` suffix is the rung label.
- **F3 - the trailer names a retired model.** `:99` appends `Model-Seat: git-executor (opencode/beam-free)`, retired
  2026-12-04. The trailer names the **rung** (`git-executor rung 1` / `rung 2`), never a model a file cannot observe;
  the round doc's Actor table stays the place the model lives.
- **F1 - the wait cannot run.** Both allow-lists stop at `gh pr create|view|list|merge`; `merge-policy.md:85` prescribes
  `gh pr checks <n> --watch`. Add the pattern to **both** rungs, and give the wait a three-way return: `PENDING` on a
  timeout (a timeout is in the unavailability list, so today it would `FALLBACK` on a green PR), `BLOCKED <pr>
checks=<failing>` on red, `BLOCKED` on zero checks (no path filters, so absence means the workflow never started).
- **Q10 - four more that fail on first use.** A half-run chain has no truthful return (`RESULT merge` would claim a
  merge that did not happen) - it returns `BLOCKED merge <pr> checks=<failing> branch-deleted: no`; `gh pr merge *`
  matches `--admin` and `git push -u origin *` matches `main`, so those stay prose-forbidden and the parent verifies;
  `git add *` matches `git add -A .`; `--delete-branch` no-ops when `main` lives in another worktree, so the seat reports
  `branch-deleted: yes|no`.
- **Q6 - the guard measures a stale copy.** `tests/meta/git-executor.test.ts:22-25` **asserts** the inversion by
  literal, which is why two green CI runs never caught it. Replace it with an assertion against `seats.json`'s
  `anyWindow[0] ?? outsideWindow[0]` per class, plus a trailer assertion naming the rung.
- **Q7 - rung drift** is controlled by byte-equality on the permission block, not generation.
- **Q8 - the budget arithmetic is wrong, not the cap.** `orchestrator-policy.md:91` gives it as `1 branch + 1 merge`;
  `documents/rounds/README.md:84` says `1 branch + N commits + 1 push + 1 pr + 1 merge`. The policy owns the default, so
  the README line is the drifted one - a protected edit - and a chain dispatched as one brief is **1**.
- **F4 - the worktree** needs the session moved and a `worktree:` field the seat asserts; that sentence is the policy's,
  so it is backlogged rather than smuggled into this round.

**The instruction this round answers**: the fixes must leave the seat **able to carry the chain out**, which means the
proof is a dispatch, not a reading. Acceptance 5 is that proof.

## Plan

### Goal

Make `merge` on uncommitted work executable by the seat, end to end, and make a later drift of the same kind fail a
test instead of shipping.

### Scope

1. `git-executor.md` and `git-executor-fallback.md`: the `checks:` form (F5), the frontmatter models (F2), the trailer
   (F3), the `gh pr checks *` permission in **both** rungs (F1), the three-way wait return, `branches-deleted` in the
   result, and the half-run `BLOCKED` return (Q10).
2. `tests/meta/git-executor.test.ts`: replace the literal model assertion with one bound to `seats.json`
   (`anyWindow[0] ?? outsideWindow[0]`), assert the trailer names the rung, assert both rungs carry `gh pr checks *`,
   and keep the existing forbidden-word assertions.
3. `tests/meta/seat-rule-agreement.test.ts` (new, or extend the existing guard): byte-equality of the permission block
   across the two rungs.
4. `documents/rounds/README.md:84`: restate the arithmetic as **per chain** (`1 branch + 1 merge`, or one brief per verb
   when the owner asks for them separately) - **protected**, through `protected-writer` and a section 10a review in the
   same commit.
5. Backlog: the F4 policy sentence (session move and `worktree:`), and the F5 restatement in `merge-policy.md:62-65`
   that duplicates the seat files' brief shape.

### Expected files

`.opencode/agents/git-executor.md`, `.opencode/agents/git-executor-fallback.md`,
`tests/meta/git-executor.test.ts`, `tests/meta/seat-rule-agreement.test.ts`, `documents/rounds/README.md`,
`documents/rounds/git-seat-merge-chain.md`, `documents/backlog.md`.

## Acceptance

| #   | Criterion                                                                                                 | Met    | Evidence                                                                                                                                                                                                                                            | Verdict  |
| --- | --------------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | One `checks:` form exists and the chain case is expressible                                               | yes    | both rungs: `checks: chain` or `checks: <n>`; "already green" deleted                                                                                                                                                                               | ACCEPTED |
| 2   | Rung 1's model is `seats.json`'s first `git-executor` rung and rung 2's the rung behind it                | yes    | `mimo-v2.6-flash` / `openrouter/deepseek/deepseek-v4.1-flash-1017`, asserted against `seats.json`                                                                                                                                                   | ACCEPTED |
| 3   | The trailer names the rung, not a model                                                                   | yes    | `Model-Seat: git-executor rung 1` / `rung 2`; `beam-free` gone                                                                                                                                                                                      | ACCEPTED |
| 4   | Both rungs permit `gh pr checks *`, and the wait returns three ways                                       | yes    | the permission at line 49 in each, byte-identical blocks; `PENDING`/`BLOCKED` in both returns                                                                                                                                                       | ACCEPTED |
| 5   | **The seat executes a verb itself**, in this worktree, with the fixed files active                        | **no** | the chain brief was refused at the shell: both commands `shell-permission-denied`, retried once, `FALLBACK: refusal response`; nothing staged, committed or merged. The body loads from this worktree (the shape probe), the **permissions do not** | -        |
| 6   | The guard fails if a seat file's model leaves `seats.json`'s first rung, or a rung loses `gh pr checks *` | yes    | `git-executor.test.ts` bound to `seats.json`; `seat-rule-agreement.test.ts` byte-equality; both proved red by mutation                                                                                                                              | ACCEPTED |
| 7   | `verify:fast` passes; the README edit carries its section 10a record                                      | partly | `tests/meta` 230/230 and the serial suite green; the parallel harness is flaky (below); §10a ACCEPT recorded                                                                                                                                        | -        |

## Verification

| Gate              | Command                                              | Result                                                                                                                                                    |
| ----------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fast gate         | `npm run verify:fast`                                | pass                                                                                                                                                      |
| Seat guards       | `npx vitest run tests/meta`                          |                                                                                                                                                           |
| Seat guards       | `npx vitest run tests/meta`                          | 230/230, plus the same suite serial: 135 files, 1615 passed                                                                                               |
| Guard sensitivity | mutation of rung 2                                   | removing `gh pr checks *` fails both new tests; the old literal test was green on the inverted files                                                      |
| Section 10a       | `0813` review of the README bytes                    | ACCEPT, `sha256 0768936...`, two P3s                                                                                                                      |
| Parallel harness  | `npm run verify:fast` x3                             | red on environment faults (worker crashes, `ENOBUFS`, a 15 s `pgboss-schema` timeout); every named file passes alone; the serial whole-suite run is green |
| Section 10a       | reviewer pass on the README edit                     |                                                                                                                                                           |
| Seat proof        | a dispatch of `git-executor` rung 1 in this worktree |                                                                                                                                                           |

gate-run 2026-12-10T08:45:16.664Z profile=fast steps=4/4 lines=4 bytes=953

## Git writes

| Brief | Actor                 | Verb   | Variant                        | Reason                                                                                                 |
| ----- | --------------------- | ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 1     | `parent`              | branch | `-`                            | cut `fix/git-seat-merge-chain` from `main` in its own worktree - the seat cannot act in a worktree yet |
| 2     | `parent`              | commit | `-`                            | this round doc                                                                                         |
| 3     | `git-executor rung 1` | commit | `ollama-cloud/mimo-v2.6-flash` | the fixes, the guards and the README edit - **this commit is also acceptance 5's proof**               |
| 4     | `git-executor rung 1` | push   | `ollama-cloud/mimo-v2.6-flash` | on the owner's word                                                                                    |
| 5     | `git-executor rung 1` | pr     | `ollama-cloud/mimo-v2.6-flash` | on the owner's word                                                                                    |
| 6     | `git-executor rung 1` | merge  | `ollama-cloud/mimo-v2.6-flash` | on the owner's word, `checks: <n>` after the three are green                                           |

`git-seat-budget: 3` - one branch, one proof commit dispatched to the seat itself (acceptance 5), and one chain for the push, PR and merge. The corrected arithmetic is per chain (`documents/rounds/README.md`, amended this round): the chain is one brief, not four.
the point of the round.

## Mock sign-off

n/a - no user-visible surface.

## Mock parity

n/a - no mock.

## Deviations

- **Acceptance 5 failed, and that is the round's most useful result.** Briefed with the owner's `merge`, the seat
  refused at the shell: `git add` and `git commit` both `shell-permission-denied`, retried once each with the identical
  command, then `FALLBACK: refusal response`. `git status`/`rev-parse` showed HEAD and the tree untouched, so nothing was
  staged, committed, pushed or merged. The shape probe had already proved the **body** loads from this worktree; this
  proves the **permission block does not** - the harness resolves allow-lists somewhere other than the session's
  `.opencode/agents/`. So the seat remains unusable inside a round worktree however its file is written, and the parent
  runs the verbs with the reason recorded. Fixing that is a harness/config question, not a seat-file one, and it is
  backlogged with this evidence.
- **What the fixes still buy.** The model inversion (rung 1 on the exhausted free pass), the missing `gh pr checks *`,
  the unstated `checks:` chain form, the retired `beam-free` trailer and the guard that ratified all of it are corrected
  in the files, and the guards now fail if they regress. The README arithmetic is corrected and section 10a-reviewed.
  What they cannot do is make the seat run where the harness will not load its permissions.
- **The shape probe proves the file, not the permission.** Dispatched with a deliberately incomplete `merge` brief, the
  seat refused in this worktree's own words ("a merge brief's `checks:` is neither `chain` nor a PR number") and quoted
  `Model-Seat: git-executor rung 1`, so the harness reads the round's `.opencode/agents/` - which is what F4 doubted.
  It could not confirm the `gh pr checks *` permission: a subagent receives the body of its file, not the frontmatter,
  so a "no" there is the absence of evidence, not evidence of absence. The proof is the first real wait, and it fails
  safe - a denial returns `FALLBACK` and no merge is attempted.
- **The probe was free.** It ran no command: the brief granted no verb and the seat answered from its instructions, so it
  cost no `git-seat-budget` and left the tree untouched.
- **The round is Tier 1, not Tier 0.** The files are process config, but they govern every future git write, and the
  guard change is code.
- **F4 is backlogged.** The policy sentence that makes a worktree round's seat runnable needs a protected edit, and
  folding it in would make this round's own proof depend on the fix it is proving.
- **The grill's premise about the round doc was wrong.** It read the shared checkout, not the round's worktree, and
  concluded the doc did not exist. That is F4 happening to the surveyor, and it is recorded rather than corrected
  silently.
