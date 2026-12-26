# Round docs

One Markdown file per Tier 1–2 and FreeMode change: `documents/rounds/<slug>.md`. The folder is committed but
**ephemeral** — after the round closes it can be bulk-deleted; the spec, lessons and git history are
the durable record.

## Template

```md
# Round — <slug>

|                        |                                                                            |
| ---------------------- | -------------------------------------------------------------------------- |
| Status                 | OPEN / CLOSED / PARKED                                                     |
| Tier                   | 0 / 1 / 2 / FreeMode                                                       |
| Mode                   | `attended` / `unattended (auto-accept recommendations)`                    |
| Base                   | `<short sha>`                                                              |
| Review rounds          | 0 / 1 / 2                                                                  |
| Gate runs in parent    | 0                                                                          |
| Spec                   | `documents/specs/<file>.md` (or `AGENTS.md` for process work)              |
| Workers                | `single` / `parallel (tracks: A, B)` / `parallel (slices: A, B)`           |
| Implementer            | `parent <provider>/<model> (<scope>); worker <provider>/<model> (<scope>)` |
| Verbs this round needs | `branch, commit, push, pr, merge` (or `n/a — no git writes`)               |

## Seats

| Seat | Picked (local) | Window | Class          | Candidate probed            | Basis |
| ---- | -------------- | ------ | -------------- | --------------------------- | ----- |
| ...  | `YYYY-MM-DD`   | in/out | `worker-flash` | `provider/model` — answered | ...   |

One row per dispatch, with the class, the candidate the day's probe chose, and the basis. The probe
outcome holds for the local day, and a substitution records why (see
`documents/agents/orchestrator-policy.md`, "Seat health is probed once per round").

A FreeMode round additionally carries two confirmation lines under `## Seats`, recorded at round
open before any worker dispatch or review (R9):

    Freemode worker confirmed by owner: yes YYYY-MM-DD (default model)
    Freemode reviewer accepted by owner: yes YYYY-MM-DD (<provider>/<model>)

The worker line's parenthetical is `(default model)` when the owner confirmed the OpenCode default,
or `(<provider>/<model>)` when they named a presented model; the resolved worker model still goes in
the `Implementer` row. The reviewer line names the accepted current-session model (or the presented
model the owner chose instead). Both confirmations follow the probed-and-free presentation:
only models probed correct that day and free (zero catalogue cost, or the provider Free tier) are presented, grouped opencode,
then ollama-cloud, then cline-pass, in that order.

## Grill

The numbered frontier, each question naming its **recommendation** and its **cost** (AGENTS.md section 2).
The section opens with a **`Grill seat:` line**, in one of three forms -
`Grill seat: <class> <provider>/<model> (<window>) - skill: <name>` for a seat that loaded the named skill;
`Grill seat: <class> <provider>/<model> (<window>) - skill: unrecorded; grill predates the convention` for a reopened
record whose grill ran before this convention; or `Grill seat: none - parent-written frontier (see Deviations)` for
the legal case AGENTS.md section 2 names, where the parent wrote the frontier and recorded it in `## Deviations`.

The dispatch brief asks the seat for the first form (AGENTS.md section 2), so the parent quotes words the seat wrote
rather than typing a claim about it. It is still a **declaration**: the first form's control is the session
transcript, which the owner holds - not the reviewer gate, which reads the hunks and the spec sections; the second's is
the record itself; the third's is its `## Deviations` entry. A typed string proves nothing on its own, exactly as the
`Implementer` row is a declaration whose control is the reviewer's reading. The
`## Seats` row for that dispatch stays the parent's bookkeeping, while this line carries the seat's words, so a drift
between them is a finding for the reviewer rather than something to reconcile. The line is required when **this
round** writes the section; the earlier docs are not backfilled, and **the gate does not read this line** -
`check-round` still proves only that a grill opened, as below.

An unattended round must carry this section (R7); a Tier 0 record lives only in the commit body and has
none. **The gate proves a grill opened** - at least one numbered question naming both parts - and nothing
more: whether the frontier was whole, and whether the answers are worth anything, is the reviewer's
control, exactly as it is for the Implementer row.

## Plan

Goal, scope, expected files, acceptance criteria (numbered).

## Verification

| Gate | Command          | Result    |
| ---- | ---------------- | --------- |
| ...  | `npm run verify` | pass/fail |

A round that changes any seat rule adds a verification row to the table above saying the seat files and
`.github/merge-policy.md` were re-read against the new paragraph, because the hash tripwire never
proves two files agree (see `documents/agents/orchestrator-policy.md`, "A drift is asymmetric").

The section ends with the gate-run signature line, pasted verbatim:

    gate-run <ISO-8601 UTC> profile=<name> steps=<passed>/<total> lines=<n> bytes=<n>

## Git writes

| Brief | Actor                 | Verb   | Variant             | Reason |
| ----- | --------------------- | ------ | ------------------- | ------ |
| 1     | `git-executor rung 2` | branch | `<class candidate>` | -      |

One row per brief. The row count **is** the round's git spend, and the default cap is 12 briefs; the
arithmetic is **per chain**: `1 branch + 1 merge` when a `merge` covers the whole chain, or one
brief per verb when the owner asks for those verbs separately. A split round (a contract PR then a
UI branch) sums its chains, and one `sync` after a merge is its own brief.
`documents/agents/orchestrator-policy.md` states the default and this section restates its
arithmetic, so the policy wins if they ever differ. An `Actor` of `parent` carries the reason the
seat could not run that verb, and a variant switch carries its `fallbackReason`.

## Cost ledger

| Seat class | Model | Outcome | Wall-clock | Tokens | Skills loaded |
| ---------- | ----- | ------- | ---------- | ------ | ------------- |
| ...        | ...   | ...     | ...        | ...    | ...           |

## Introduction

| Package@major | Licence (SPDX) | Approval |
| ------------- | -------------- | -------- |

One row per new package introduced by the change (a suite is one row naming the set boundary, e.g.
`@tiptap/*` + `prosemirror-*`). Required by `check-round` when a manifest diff adds a direct
dependency name, per AGENTS.md section 16; the heading must contain "Introduction" and each new
package name must appear in the section.

## Mock sign-off

| Surface | Mock | Capture | sha256 | Signer | Date | Verdict |
| ------- | ---- | ------- | ------ | ------ | ---- | ------- |

The **Mock** cell names the design as mockups/<set>/<file>.png - the set folder is part of the record. A
signature request additionally names the **absolute folder on the owner’s machine**, which is a working
location (mockups/ is tracked in the repository since 2026-12-23, so the repo path is the durable
location and `documents/mock-links.md` carries the GitHub link) and does not belong in this record; the
state, its hash and what changed do (AGENTS.md section 14).

## Mock parity

| Claim | Type | State | Answer (max prob) | Threshold | Confirmed by | Disposition |
| ----- | ---- | ----- | ----------------- | --------- | ------------ | ----------- |

## Parity

| State | mock.sha256 | Capture (baseline path) | Capture hash | Mechanism | Verdict |
| ----- | ----------- | ----------------------- | ------------ | --------- | ------- |

One row per state the round touched. **mock.sha256** is the catalogue's hash for the drawing - not
**signed.sha256**, which records a signature. **Capture** is the committed baseline under `ui/e2e/baseline/`; its
hash is recorded by the round, because the catalogue stores the baseline as a path and not a digest.

**Verdict** is **matches**, **drifts** (naming the atom or control that differs) or **never compared**. The last is a
**finding, not a resting state**: the row says what was not compared and why - a missing capture, a drawing with no
build, a surface retired - and the state stays open. **Mechanism** is probe, dom, e2e or read, or `-` when nothing
compared it.

The table's verdict is the _comparison_; the **Mock sign-off** row's verdict is the _signature_. A row may be
`signed` and `never compared` at once, and saying so is the point of the column.

## Acceptance

One row per criterion: met/not met, evidence (`file:line` or test name), and the verdict
(`ACCEPTED`, `REWORK`, `PARKED`).

## Deviations

Scope changes, skipped gates, residuals.
```

**Cost ledger.** Every round doc carries `## Cost ledger` with one row per seat dispatch (probes, workers, reviewers, protected writers, git and publish executors), six columns: seat class, model, outcome (including `failed-limit`), wall-clock if known, tokens or `unreported`, and skills loaded. The unit is **dispatches per finished task per class** — grill: the round delivered with a whole frontier; worker: the diff accepted (or findings answered at Tier 0); reviewer: the verdict issued (a REWORK counts as finished work); git-executor: the verb result verified; publish: the stack healthy; parent: the round accepted. Retries are counted separately; tokens are `unreported` where the harness does not expose them and are never fabricated. A seat dispatch is never called a billable action (that term is reserved for vendor-metered product actions; decision 28 of the assistant spec). The first three ledger rounds are the baseline; no AC states a percentage saving. `check-round` R10 and its meta test check the heading and six-column shape once the guard lands (R4 of the assistant action-count amendment); earlier round docs are not backfilled. No new durable file is created — the round docs and git history are the record.

`Review rounds` and `Gate runs in parent` are counters, and they are self-reported. The `gate-run`
signature is the exception: the gate runner prints it and the round doc must paste it verbatim.

The `Implementer` row is a **declaration, not attestation**: `check-round.mjs` enforces its shape and,
at Tier 2 and in FreeMode, a `worker` segment (or a `Tier 2`/`FreeMode` `parent-authored: <reason>` line
in `## Deviations`, bare or bulleted with `-`/`*`, with at least 20 characters of reason). The cell is split
on `;` with each
segment trimmed; a segment is `parent|worker <provider>/<model>` with an optional `(<scope>)`. A typed
string cannot prove a dispatch — the reviewer's reading of the diff is the control. Only a round doc
changed by a round carries the row; there is no historical backfill.

Every review is dispatched against `documents/rounds/review-brief.md`: one complete delta, findings
batched into one fix pass, at most one confirmation round, `P1`/`P2`/`Nits` and an explicit verdict.

Rules:

- The parent is the only writer and integrator. Workers/reviewers return blocks; the parent persists
  them. Parallel workers run only under `references/parallel-workers.md`; a parallel round records
  `Workers: parallel (…)` and verifies only its own track's diff, and the cross-track integration is a
  post-merge pass on `main`.
- Tier 2 records the reviewer's Standards and Spec verdicts under `## Review`.
- FreeMode records the current session's spec-conformance verdict and a `Seat: consistent` line under
  `## Review`; its blocking findings are spec contradictions, failing gates and untested behaviour, and
  everything else is a note (AGENTS.md section 3). Its `Seat:` line asserts only that the reviewer is not
  the **worker** — the parent integrates and does not author the implementation — because FreeMode's
  reviewer is the parent. At round open it also carries the two owner confirmations under `## Seats`
  (R9, above): the worker line confirms the OpenCode default model (or names the presented model
  chosen), and the reviewer line explicitly accepts the named current-session model. Both follow a
  probed-and-free presentation — probed correct that day, free (zero catalogue cost, or the provider Free tier), providers in the order
  opencode, ollama-cloud, cline-pass — and no dispatch or review happens without them. A spec, a
  protected document or a grill round is never a FreeMode round.
- Tier 0 records only in the commit body.
- Never put a round doc in `documents/specs/`.
- An **unattended** round carries `## Grill` (R7): at least one numbered question, each naming a
  recommendation and a cost. The gate proves a grill opened; whether the frontier was whole is the
  reviewer's control, because no regex can tell a whole frontier from a satisfied one.
- Every round doc carries `## Mock sign-off` (or `n/a — no user-visible surface`) and `## Mock parity`
  (or `n/a — no mock`).
- A round with no mock records "no mock"; it never skips silently.
- **A round that changes a user-visible surface commits the picture.** The `## Mock sign-off` row names
  the surface's re-run baseline under `ui/e2e/baseline/` as well as the signed mock, so the reviewer reads
  the build against the drawing instead of the diff statistics. A sign-off that names no capture, on a
  round whose diff carries none, is a `P1` finding (owner, 2026-11-15). The rule travels in two directions
  and they are not substitutes: a **mock re-cut** moves the drawing to the build, a **baseline re-capture**
  (`npm run ui:capture`) records the build so it can be set against the drawing, and a round that says
  "matches" without the capture is a claim with no artefact. A new screen has no baseline until its entry
  is added to the capture spec, and that entry is part of the same round. The asserting twin
  (`npx playwright test --config playwright.verify.config.ts` from `ui/`) pixel-compares the covered
  screens against the committed baseline at zero tolerance after the shoot; a new screen adds its case to
  `ui/e2e/capture-verify.spec.ts` too, and `ui/e2e/baseline/README.md` owns the procedure. Five defects
  in the MVP release were invisible to code review, to `npm run verify` and to the test suite, and
  visible only in a photograph.
