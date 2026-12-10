# Round — package-introduction-tooth

|                        |                                                                                                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | OPEN — reviewed and committed locally; push/pr/merge on the owner's word                                                                                                                                                             |
| Tier                   | 1 — Plan                                                                                                                                                                                                                             |
| Mode                   | `attended` (sequencing directed by the owner, 2026-12-10)                                                                                                                                                                            |
| Base                   | `3b3766b`                                                                                                                                                                                                                            |
| Review rounds          | 1                                                                                                                                                                                                                                    |
| Gate runs in parent    | 1                                                                                                                                                                                                                                    |
| Spec                   | `AGENTS.md` section 16 (third-party package gate)                                                                                                                                                                                    |
| Workers                | `single`                                                                                                                                                                                                                             |
| Implementer            | parent opencode/muse-ember-1.1-free (round doc, record, integration); worker ollama-cloud/deepseek-v4.1-flash:1017 (check-round tooth); worker ollama-cloud/deepseek-v4.1-flash:1017 (protected text, via the protected-writer seat) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                                                                                              |

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate probed                        | Basis                                                                                  |
| ---------------- | -------------- | ------ | ------------------ | --------------------------------------- | -------------------------------------------------------------------------------------- |
| worker           | `2026-12-10`   | out    | `worker-flash`     | `ollama-cloud/deepseek-v4.1-flash:1017` | outside-window first candidate; the `check-round` tooth machinery                      |
| protected-writer | `2026-12-10`   | out    | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` | the class's one rung, unclocked (a `protected-writer` dispatch, not `worker-flash`)    |
| reviewer-pro     | `2026-12-10`   | out    | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813`     | outside 12:00-18:00: section 10a's outside-window pin (`deepseek-v4-pro` build `0813`) |

## Grill

Grill seat: none - parent-written frontier (see Deviations)

The design is grill round 2 Q6 of round `third-party-package-rule` (`grill-flash` window seat,
2026-12-10) adopted by the owner the same day: the tooth is a presence check — set difference of
direct dependency names between the base manifests (`origin/main`) and the change set, requiring an
Introduction record per new name — built **before** the next introduction merges, because deferral
permanently grandfathers whatever lands in the gap. The owner chose "tooth first" over merging U1b-1
leg 4.3 (TipTap) directly. Numbered frontier, recommendations adopted from the grill:

1. **Where the tooth lives.** Recommendation: `scripts/check-round.mjs`, the gate that already convicts
   round docs, in both its modes (diff vs `origin/main`; `--staged` for the pre-commit hook).
   Cost: check-round runs before `npm ci`, so the check must be manifest-diff presence only — it
   cannot judge scores or licence quality.
2. **What satisfies it.** Recommendation: a changed round doc carrying an `## Introduction` section
   (template added to `documents/rounds/README.md`) naming **each** new package — presence, not
   judgement. Cost: a determined author can write a hollow row; the tripwire makes lying visible,
   not impossible (the section 10a logic).
3. **When it fires.** Recommendation: only on **new direct dependency names** (dependencies +
   devDependencies, root and `ui/`), never on version bumps inside approved lines. Cost: promotions
   of transitive to direct count (they are new names in the manifest) — intended.

## Plan

1. Add the `## Introduction` block to the round-doc template in `documents/rounds/README.md`
   (protected text: `protected-writer` pen, section 10a review, record re-pinned in the same commit).
2. Implement the tooth in `scripts/check-round.mjs` + tests: a change set adding a direct dependency
   name vs `origin/main` (or the staged index in `--staged` mode) requires a changed round doc with
   an Introduction heading mentioning every new name; manifest+lockfile must move together when the
   route is a manifest.
3. Land U1b-1 leg 4.3's TipTap introduction on `main` only after this tooth is on `main` (the 4.3
   branch merges this in; its round doc already carries a `## Package introduction — TipTap` section).

Acceptance criteria:

1. A synthetic manifest diff adding a dependency name without a round-doc Introduction mention fails
   `check-round`; with the mention it passes; version-only bumps do not fire.
2. The README template carries the Introduction block; the section 10a reviewer accepts the exact
   bytes and the record is re-pinned in the same commit.
3. `tests/meta` (incl. any check-round guard tests) and `verify:fast` pass on the final tree.

## Verification

| Gate                           | Command                                                                                   | Result                                                                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Protected text (section 10a)   | `reviewer-pro` README diff                                                                | ACCEPT at `84460718…` (glob-example P2 and workspace-column P3 carried non-blocking)                                                                               |
| Tooth behaviour                | synthetic fixtures A-F + staged-record fixture (worker), `tests/meta/check-round.test.ts` | pass — 91/91 check-round tests; new name without record fails naming it, with record passes, version-only silent, manifest without lockfile fails, `--files` skips |
| Protected record + seat guards | `npm run verify:fast` (includes `tests/meta`)                                             | pass 4/4 (parent re-run at close)                                                                                                                                  |
| Round doc shape                | `node scripts/check-round.mjs --files documents/rounds/package-introduction-tooth.md`     | pass (parent, at close)                                                                                                                                            |

gate-run 2026-12-10T19:25:44.785Z profile=fast steps=4/4 lines=4 bytes=746

## Review

Section 10a, `reviewer-pro` (`ollama-cloud/deepseek-v4-pro:0813`, outside-window pin): **ACCEPT** at `sha256 84460718…` for the README `## Introduction` template block. Two non-blocking carries: the suite-glob example may be misread as substituting for exact names (the operative sentence is unambiguous; optional tightening in a later edit), and the table has no workspace column (pointer discipline to §16 covers it). The record entry carries the reviewer's reason and attestation verbatim in this commit.

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                              |
| ----- | -------- | ------ | ------- | ----------------------------------------------------------------------------------- |
| 1     | `parent` | branch | `-`     | cut `chore/package-introduction-tooth` from `main` (`3b3766b`) in its own worktree  |
| 2     | `parent` | commit | `-`     | this doc, the README template amendment, its section 10a record, and the tooth code |

`git-seat-budget` spend: 2 briefs by the parent (the git seat cannot act in a worktree; F4 backlogged).

## Mock sign-off

n/a — no user-visible surface.

## Mock parity

n/a — no mock.

## Acceptance

| #   | Criterion                                                                                         | Met | Evidence                                                                                                           | Verdict  |
| --- | ------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------ | -------- |
| 1   | Tooth fires on new direct names without an Introduction mention; passes with it; silent on bumps  | yes | `tests/meta/check-round.test.ts` R8 suites (91/91) + synthetic real-CLI fixtures A-F and the staged-record fixture | ACCEPTED |
| 2   | README template carries the Introduction block; section 10a accepts; record re-pinned same commit | yes | ACCEPT at `84460718…`; record entry in this commit                                                                 | ACCEPTED |
| 3   | `verify:fast` passes on the final tree                                                            | yes | parent re-run at close (gate-run line above)                                                                       | ACCEPTED |

## Deviations

- **No new grill ran for this round.** The design (presence-check tooth, built before the next
  introduction) is grill round 2 Q6 of `third-party-package-rule`, adopted by the owner on
  2026-12-10, and the sequencing choice (tooth before merging U1b-1 leg 4.3) was the owner's direct
  answer. Recorded here rather than labelling a seat-run grill that never happened.
- **Sequenced remainder stays backlogged:** the Lane B confinement checker and the shipped-MPL
  notices generator follow this tooth (see `documents/backlog.md`, package-rule machinery row);
  neither blocks TipTap, which is MIT and Lane A.
- **Staged-mode satisfaction seam.** As first built, `--staged` (the pre-commit hook) searched only
  staged round docs, so a later manifest-only commit on a branch that had already recorded its
  introduction re-failed with no clean workaround. Fixed before commit: staged-mode candidates now
  union staged docs with round docs changed vs the resolved base in the working tree plus untracked
  round docs (record candidates only, not re-validated). Default/CI mode semantics unchanged.
