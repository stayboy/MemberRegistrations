# Round — third-party-package-rule

|                        |                                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | OPEN — reviewed and committed locally; push/pr/merge on the owner's word                                                                                           |
| Tier                   | 1 — Plan (a protected process rule; the section 10a review is its independent gate)                                                                                |
| Mode                   | `attended` (the owner dictated the criteria directly, 2026-12-10)                                                                                                  |
| Base                   | `dca39bd`                                                                                                                                                          |
| Review rounds          | 2                                                                                                                                                                  |
| Gate runs in parent    | 0                                                                                                                                                                  |
| Spec                   | `AGENTS.md` section 16 (process work)                                                                                                                              |
| Workers                | `single`                                                                                                                                                           |
| Implementer            | parent opencode/muse-ember-1.1-free (round doc, record, integration); worker ollama-cloud/deepseek-v4.1-flash:1017 (protected text, via the protected-writer seat) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                            |

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate probed                                 | Basis                                                                                                                                                                                                                                           |
| ---------------- | -------------- | ------ | ------------------ | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| protected-writer | `2026-12-10`   | in     | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017`          | the class's one rung, unclocked — a `protected-writer` dispatch, not a `worker-flash` dispatch, so section 17's window ranking (cline-pass first inside) does not govern it; every write to protected text goes through this seat (section 10a) |
| reviewer-pro     | `2026-12-10`   | in     | `reviewer-pro`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | 12:00-18:00 local Thursday: section 10a's window pin                                                                                                                                                                                            |

## Grill

Grill seat: none - parent-written frontier (see Deviations)

The owner answered the design questions directly in the instruction that opened this round, rather than
through a `grill-flash` seat (AGENTS.md section 2: the owner may answer directly at any point). The
owner's words settled questions 1-3; question 4 is the parent's recommendation, recorded as such below
and in `## Deviations` — the owner's instruction does not address placement or grandfathering, and this
doc does not claim otherwise:

1. **Must a new third-party package pass explicit owner approval?** Recommendation adopted: yes —
   approval naming the package and its major-version line; approving the feature is not approving the
   package. Cost: one owner decision per introduction, including replacements and major lines.
2. **Must the licence be weighed before adoption, and must features fit the purpose?** Recommendation
   adopted: yes on both — a grill round weighs the exact licence and commercial terms (copyleft,
   commercial-use limits, attribution, patent terms, paid editions and feature walls) plus
   maintenance/vendor/bundle downside, and matches each requested feature to the purpose it serves:
   a feature that does not fit that purpose scores nothing under question 3's scoring, however
   completely the package implements it (owner's addition, 2026-12-10, after the first instruction).
   Cost: licence reading and a fit check per feature are on the critical path of any round that wants
   a new dependency.
3. **What must the comparison prove?** Recommendation adopted: the requested features are listed first
   (each with the purpose it serves), every candidate (the proposed package, credible alternatives,
   and the no-new-dependency option) is scored per feature with the weights stated before the scores,
   and the proposed package must score more than every alternative across the requested features —
   a feature not fitting its purpose scores nothing for any candidate. Cost: a scoring table in the
   round doc even when the answer looks obvious.
4. **Where does the rule live, and do existing packages break?** Recommendation (the parent's; the
   owner's instruction does not address it): `AGENTS.md` section 16, beside the one-component-library
   rule, stated as in addition to that bar rather than instead of it; packages already in the tree are
   grandfathered, with later-discovered licence facts recorded rather than carried silently. Third-party
   code arriving without a manifest entry (a vendored copy, a CDN script or stylesheet) counts as the
   same introduction. Cost: a section 10a protected amendment (reviewer seat, re-recorded hash, one
   commit).

Background: the adoption of TipTap for the U1b-1 email pane exposed the absence — its licence was
never weighed in that round's grill (verified 2026-12-10: the installed `@tiptap/*` 3.35.2 and
`prosemirror-*` packages are all MIT, so the outcome is benign, but the record was silent). The rule
exists so the next introduction is weighed before, not after.

## Plan

1. Insert the third-party-package rule into `AGENTS.md` section 16, immediately after the
   "One component library" bullet, through the `protected-writer` seat with the exact text fixed by
   the parent.
2. Review the exact amended bytes through the section 10a `reviewer-pro` seat; record the verdict,
   reason and attestation in `documents/agents/protected-doc-reviews.json` with the new hash.
3. Land the amended `AGENTS.md`, its record entry and this doc in one commit; the `tests/meta`
   guards (protected-doc-review, seat-model, seat-rule-agreement) pass on the result.

Acceptance criteria:

1. The rule requires, for every new direct dependency (and for third-party code arriving without a
   manifest entry): the features requested listed first, each with the purpose it serves; a
   per-feature score for the proposed package, each credible alternative and the
   no-new-dependency option, weights stated before the scores, with the proposed package scoring
   more than every alternative across the requested features and a feature not fitting its purpose
   scoring nothing; a grill round (or the owner's direct answer, section 2) weighing the licence and
   commercial terms and matching each feature to its purpose; and the owner's explicit approval
   naming the package and its major-version line. Transitive dependencies ride along; the lockfile
   lands with the manifest; the gates do not waive the one-component-library bar.
2. Existing packages are grandfathered, with later-discovered licence facts to be recorded.
3. The section 10a reviewer accepts the exact bytes; the record carries the new hash in the same commit.

## Verification

| Gate                           | Command                                                                             | Result                                                               |
| ------------------------------ | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Protected text (section 10a)   | `reviewer-pro` on the exact diff                                                    | pass 1 REWORK (fit-for-purpose absent); amended; confirmation ACCEPT |
| Protected record + seat guards | `npm run verify:fast` (includes `tests/meta`)                                       | pass 4/4                                                             |
| Round doc shape                | `node scripts/check-round.mjs --files documents/rounds/third-party-package-rule.md` | pass (run parent-side before commit)                                 |

gate-run 2026-12-10T15:07:40.560Z profile=fast steps=4/4 lines=4 bytes=950

## Review

Section 10a, `reviewer-pro` window seat (`cline-pass/cline-pass/deepseek-v4.1-flash-1017`, first
choice inside 12:00-18:00 Thursday 2026-12-10), two passes on exact bytes: pass 1 **REWORK** — the
fit-for-purpose criterion was absent (P1), vendored/CDN code escaped the trigger (P2), and the round
doc overstated the owner's answers and mislabelled the writer dispatch (P2). The bullet was amended
in one pass (purpose recorded in (1), fit match closing (3), vendored/CDN scope, direct-answer path,
weights before scores, workspace wording, one-library cross-reference) and the doc corrected;
confirmation pass **ACCEPT** at `sha256 8b83fda4…`. The record entry carries the reviewer's reason,
attestation and the window `fallbackReason` verbatim.

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                           |
| ----- | -------- | ------ | ------- | -------------------------------------------------------------------------------- |
| 1     | `parent` | branch | `-`     | cut `chore/third-party-package-rule` from `main` (`dca39bd`) in its own worktree |
| 2     | `parent` | commit | `-`     | this doc, the amended `AGENTS.md` and its section 10a record, in one commit      |

`git-seat-budget` spend this round: 2 briefs by the parent (the git seat cannot act in a worktree;
standing rule, F4 backlogged).

## Mock sign-off

n/a — no user-visible surface.

## Mock parity

n/a — no mock.

## Acceptance

| #   | Criterion                                                                                                                        | Met | Evidence                                                        | Verdict  |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | --- | --------------------------------------------------------------- | -------- |
| 1   | The gates (features with their purpose, per-feature score, licence-and-fit grill, named approval, lockfile) are in the rule text | yes | `AGENTS.md` section 16                                          | ACCEPTED |
| 2   | Grandfathering and the licence-fact record are stated                                                                            | yes | `AGENTS.md` section 16                                          | ACCEPTED |
| 3   | Section 10a review accepts the exact bytes; record re-pinned in one commit                                                       | yes | confirmation ACCEPT at `8b83fda4…`; record entry in this commit | ACCEPTED |

## Deviations

- **The owner answered directly; no grill seat ran.** AGENTS.md section 2 makes the grill the default,
  not a gate, and the owner may answer directly at any point. The instruction of 2026-12-10 ("pass
  explicit user approval, go through grill for weighing commercial license and must score more per
  feature requested") settled questions 1-3 before the parent wrote it; the round records the questions
  and the adopted answers above rather than labelling a seat-run grill that never happened. A
  substitution of this kind is recorded, per the 2026-11-24 ruling.
- **"Score more per feature requested" is read as:** scored feature-by-feature in a table (one row
  per requested feature, every candidate including the no-new-dependency option, weights stated
  before the scores), and the proposed package must score more than every alternative across those
  features — a tie or a lower score blocks the introduction. Recorded here so the reading is visible
  to the reviewer. The stricter per-feature-dominance reading (more on _each_ feature) was considered
  in review and not adopted: it would block a package that serves the purpose best overall whenever an
  alternative edges one minor feature.
- **Placement and grandfathering are the parent's recommendation, not the owner's words.** An earlier
  draft of this doc recorded Grill question 4 among "the owner's answers"; the section 10a reviewer
  (P2, 2026-12-10) found that overstated — the owner's instruction settles questions 1-3 and is silent
  on where the rule lives and whether existing packages break. Corrected above: question 4 is recorded
  as the parent's recommendation under the owner's direction to create the rule, which is the
  implementation detail the direction necessarily left to the parent.
