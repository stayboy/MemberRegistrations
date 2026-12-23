# Round - event-occurrence-media (interview: occurrence triggers + instance media)

|                        |                                                                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED — owner approves the amended spec (2026-12-23); §2 ACCEPT; merge + build round 1 next                                      |
| Tier                   | 1 — spec interview round (docs only; no behaviour until spec approved + its own build rounds/gates)                                 |
| Mode                   | `attended` (owner direction 2026-12-23: "make out the verb 'interview' from branch, and resume parked feature with it")             |
| Base                   | `7933ebe` (merged `main` after PR #389)                                                                                             |
| Review rounds          | 1 (interview capture `to-spec`; the grill round follows)                                                                            |
| Gate runs in parent    | 1                                                                                                                                   |
| Spec                   | draft to be written under `documents/specs/` by `to-spec` (with `## Vocabulary`) then grilled                                       |
| Workers                | `single` (interview/to-spec capture; then grill-flash seat)                                                                         |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1214 (to-spec draft); parent ollama-cloud/deepseek-v4.1-flash:1214 (round doc, integration) |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                   |

Worktree `wt-occ-interview`, branch `feat/event-occurrence-media`, cut from `7933ebe`.

## Context

The `interview` verb (extracted from `chore/interview-verb` into `.github/merge-policy.md`, the
landing round `interview-verb-landing` at `9e82ad8` awaiting its merge word) captures an external
source into a spec draft with the `to-spec` skill — read the source, write the draft spec under
`documents/specs/` in repo spec format including its **Vocabulary** — then runs a `grill-me` round
on the draft before any implementation.

The source is the owner's parked feature brief (2026-12-23), verbatim:

> Let's work on event occurence events and attachments that could trigger notifications. eg. when
> events are explicitly marked opened at a set time, a sub activity in the event takes place. eg. in
> a church bible study starts in a session, sermon starts, a media or document is posted, etc. allow
> member to have access to event instance media that could be attached. eg. streaming link,
> brochure, etc. interview conversation. note interview keyword used here

The brief was parked in `documents/backlog.md` on 2026-12-23 per "take 2" (wait for the interview
verb); the verb is now extracted, so the feature resumes with it.

## Plan

1. `to-spec` seat (interview verb) writes the draft spec under `documents/specs/` with Vocabulary,
   citing the brief as source; no implementation.
2. Commit the draft spec + round record.
3. `grill-me` seat runs a grill round on the draft (its own round doc, numbered frontier with
   recommendations and costs) — presented to the owner; answers amend the spec, then §2 review and
   owner approval before any build.

## Verification

Base (branch cut from merged `main` `7933ebe`, 2026-12-23):

gate-run 2026-12-23T08:21:16.593Z profile=docs steps=4/4 lines=4 bytes=738

Interview capture (2026-12-23): the `to-spec` seat wrote `documents/specs/member-registrations-event-occurrence-media.md` (DRAFT pending grill; Vocabulary, Problem, Solution, 35 stories, seam-framed decisions, tests, out-of-scope, 18 flagged items).

Grill round (2026-12-23, `documents/rounds/event-occurrence-media-grill.md`): grill-flash seat on `ollama-cloud/deepseek-v4.1-flash:1214` (off-peak; `grill-me` resolved) returned 26 questions with recommendations and costs; owner answered Q1–Q26 all yes with the Q4 delta (officer-set scheduled trigger allowed explicitly; trigger templates use variables — Q14). Answers recorded by the seat.

Spec amended to the settled decisions; §2 review on `ollama-cloud/mistral-large-4` (off-peak lead): **ACCEPT** with one P2 (guardian gap branch settled into build round 1) and three P3s (scheduled-open tick wording, SP-FR-4 cross-spec amendment lines, future-only scheduled instant) — all fixed and confirmed ACCEPT. Status: awaiting owner approval.

## Acceptance

**ACCEPTED** by the owner 2026-12-23 ('Approve (Recommended)') after §2 review ACCEPT on `mistral-large-4`. The spec is approved; build proceeds in three chained rounds with the §17 gates named per round (Q26).

## Review

Seat: consistent — §2 review by `ollama-cloud/mistral-large-4` (off-peak lead): ACCEPT, four fixes confirmed ACCEPT; no P1.

## Deviations

- Opened directly on the owner's "make out the verb 'interview' from branch, and resume parked
  feature with it" (2026-12-23). The interview verb row lives on `chore/interview-verb-landing`
  (`9e82ad8`, §10a ACCEPT, awaiting merge word); this round applies it as the owner's procedure.
