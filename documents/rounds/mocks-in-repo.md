# Round - mocks-in-repo (mockups tracked in origin + links index)

|                        |                                                                                                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — store copied + index generated; §10a review ACCEPT; committed in this round (2026-12-23); awaiting merge/push words                                                      |
| Tier                   | 1 — governance/config + assets (no product behaviour)                                                                                                                           |
| Mode                   | `attended` (owner direction 2026-12-23)                                                                                                                                         |
| Base                   | `0bdbd09` (merged `main` after PR #391)                                                                                                                                         |
| Review rounds          | 1 (§10a protected-text review in this round)                                                                                                                                    |
| Gate runs in parent    | 1                                                                                                                                                                               |
| Spec                   | `AGENTS.md` §14, `documents/agents/orchestrator-policy.md`, `documents/rounds/README.md`, `.opencode/skills/mock-build/SKILL.md`, `ui/e2e/baseline/README.md` — governance text |
| Workers                | `single` (protected-writer seat for the protected rows; parent for config/index/copy)                                                                                           |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (protected text); parent claude/claude-opus-4-6 (config, index, integration)                                              |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                               |

Worktree `wt-mocks-repo`, branch `chore/mockups-in-repo`, cut from `0bdbd09`.

## Context

Owner direction 2026-12-23: mocks are no longer git-ignored — "Check in mocks to origin. No more
git ignored" and "With mocks folder in origin, list links to mocks cut in rounds. Note this in repo".

Changes:

1. `.gitignore` drops `/mockups/`; the mock store from the canonical local copy (1626 files, ~158 MB)
   is committed under `mockups/`; `.prettierignore` gains `mockups/` (tooling ignores the asset tree;
   ESLint already ignores it).
2. Protected governance text updated through the protected-writer seat and §10a review: AGENTS §14,
   orchestrator-policy (mock sign-off sha pin + scope), rounds/README mock sign-off note,
   `.opencode/skills/mock-build/SKILL.md`, `ui/e2e/baseline/README.md` — mocks are tracked review
   artifacts, with the repo path cited and the index `documents/mock-links.md`.
3. `documents/mock-links.md` — repo note listing GitHub links to mocks cut in rounds (per-round mock
   sign-off rows across `documents/rounds/*.md`, plus a catalogue-state link index), generated from
   the signed catalogues and the committed store; missing files are listed as re-cut pending.

**Gap recorded honestly:** the Dec 21–22 cuts created in now-removed round worktrees lived only as
local git-ignored files; 32 catalogue-referenced states (ussd round-2/3/reminders/facelift states,
v2-events round-2/3 states, v2-shell facelift states, plus four earlier missing shell/event states)
are not in the surviving store and need re-cut against their signed hashes or re-signed. The index
lists them explicitly; re-cutting is a follow-up round.

## Plan

Config edits (.gitignore, .prettierignore) + copy canonical store → protected-writer applies the five
governance edits → §10a review on the current window lead → parent re-pins the five record entries in
the same commit + writes `documents/mock-links.md` → commit → owner words for push/pr/merge.

## Verification

Base (branch cut from merged `main` `0bdbd09`, 2026-12-23):

gate-run 2026-12-23T15:34:34.166Z profile=docs steps=4/4 lines=4 bytes=734

Slice: mock store copied into `mockups/` (1626 files, ~158 MB); `.gitignore` drops `/mockups/`; `.prettierignore` adds `mockups/`; 15 mock-asset README/CSS/script files reworded from git-ignored to tracked; `documents/mock-links.md` generated (484 round sign-off links, 231 catalogue states, 32 missing listed for re-cut).

Protected §10a review on `ollama-cloud/mimo-v2.6-pro` (peak lead): REWORK (P1 asset text still said git-ignored; P1 sha-pin mechanism claimed; P2 long lines) then **ACCEPT** on fixes; five record entries appended and re-pinned in the same commit; protected-doc + mock-claims + seat-rule guards **91/91**; Prettier check clean.

## Acceptance

**ACCEPTED** by the parent (2026-12-23) after §10a ACCEPT. Commit is the integration step; push/PR/merge next (owner: "Check in mocks to origin. No more git ignored"). 32 catalogue states lost with removed worktrees are listed in `documents/mock-links.md` for re-cut.

## Review

Seat: consistent — §10a protected-text review by `ollama-cloud/mimo-v2.6-pro` (peak lead): REWORK (2 P1 + 1 P2) then **ACCEPT** on the fixed bytes; one non-blocking residual historical wording also fixed.

## Deviations

- Opened directly on the owner's 2026-12-23 directions (mocks checked in; links listed and noted in
  repo). The surviving canonical mock store predates Dec 20; 32 states lost with removed worktrees
  are listed for re-cut rather than silently omitted.
