# Round - interview-verb-landing (the `interview` verb enters the merge-policy glossary)

|                        |                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | OPEN — §10a ACCEPT; row committed (2026-12-23); awaiting owner merge words                                                                             |
| Tier                   | 1 — governance text only (one protected verb row), no product behaviour                                                                                |
| Mode                   | `attended` (owner direction 2026-12-23)                                                                                                                |
| Base                   | `7933ebe` (merged `main` after PR #389)                                                                                                                |
| Review rounds          | 1 (protected §10a review in this round)                                                                                                                |
| Gate runs in parent    | 1                                                                                                                                                      |
| Spec                   | `.github/merge-policy.md` — the Verb glossary (protected)                                                                                              |
| Workers                | `single` (protected-writer seat for the protected row)                                                                                                 |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (protected text); parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (round doc, integration) |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                      |

Worktree `wt-interview-land`, branch `chore/interview-verb-landing`, cut from `7933ebe`.

## Context

The `interview` verb was drafted uncommitted in another session's stale worktree (`wt-interview`,
branch `chore/interview-verb` at base `9d9133c`: zero commits ahead, no remote, no PR; last activity
2026-12-21) alongside an unfinished draft spec `documents/specs/agent-workflow-harness-costs.md`
(left in place, not landed here — it is an interview output awaiting its own grill round). The
owner directs: "make out the verb 'interview' from branch, and resume parked feature with it."

The verb, as drafted and reviewed there, is one row in the `.github/merge-policy.md` Verb glossary:
`interview` captures an external source (article, interview or paper) into a spec draft with the
`to-spec` skill — read the source, write the draft spec under `documents/specs/` in repo spec
format including its Vocabulary — then runs a `grill-me` round on the draft before any
implementation; `interview` authorises no commit, push, PR, merge or code change by itself.

`.github/merge-policy.md` is protected (§10a): the row is written through the `protected-writer`
seat on current `main` bytes (the old branch predates several main changes), reviewed by the
current off-peak `reviewer-pro` lead (`ollama-cloud/mistral-large-4`), and its record entry
re-pinned in `documents/agents/protected-doc-reviews.json` in the same commit.

## Plan

protected-writer applies the verb row on current `.github/merge-policy.md` → §10a review on
`ollama-cloud/mistral-large-4` → parent appends the record entry + re-pins → commit → owner words
for push/pr/merge → then the parked occurrence-trigger/media feature resumes **with the verb**
(interview capture via `to-spec` → draft spec with Vocabulary → `grill-me` round before any code).

## Verification

Base (branch cut from merged `main` `7933ebe`, 2026-12-23):

gate-run 2026-12-23T08:15:04.928Z profile=docs steps=4/4 lines=4 bytes=736

Slice: protected-doc + seat-rule guards 14/14 passed; `.github/merge-policy.md` sha256 `8a6b07afa6789e73000a420ac08408530cddf0db33030ef3e49a870f57010929` re-pinned in the same commit. §10a review on `ollama-cloud/mistral-large-4` (off-peak lead): **ACCEPT**, P1/P2 none.

## Acceptance

**ACCEPTED** by the parent (2026-12-23) after §10a review ACCEPT. One additive verb row; committed with its record entry. Push/PR/merge await the owner's word.

## Review

Seat: consistent — §10a protected-text review by `ollama-cloud/mistral-large-4` (off-peak lead): **ACCEPT**, additive one-row change after `restore`, style matches neighbours, consistent with §§2/9/16/17; no P1/P2.

## Deviations

- Opened directly on the owner's "make out the verb 'interview' from branch, and resume parked
  feature with it" (2026-12-23). The verb's earlier review (2026-12-21, 1214 seat) sits in the
  stale worktree's uncommitted record edit; this round re-reviews on current bytes under the
  current §10a ranking.
