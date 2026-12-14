# Round — plan-opening (event publish opens the plan)

|                        |                                                                                                                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — spec amendment in review                                                                                                                                                                               |
| Tier                   | 2 — Plan (spec amendment first; implementation is a gated follow-on round)                                                                                                                                    |
| Mode                   | `attended` (owner-directed via two grill rounds, 2026-12-13/14)                                                                                                                                               |
| Base                   | `1b0a9cd`                                                                                                                                                                                                     |
| Review rounds          | 2                                                                                                                                                                                                             |
| Gate runs in parent    | 0                                                                                                                                                                                                             |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-15, FR-49, FR-76, FR-80, AC-52, AC-92)                                                                                                       |
| Workers                | `single`                                                                                                                                                                                                      |
| Implementer            | parent opencode/muse-ember-1.1-free (round doc, integration); worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (spec pen); worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (implementation, later) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                                                                       |

## Seats

| Seat          | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                              |
| ------------- | -------------- | ------ | -------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| grill (r1-r2) | `2026-12-13`   | out    | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | outside-window first non-free candidate; `grill-me` read+quoted, `grilling` loaded |
| worker (spec) | `2026-12-14`   | out    | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | free rung only on explicit owner change (not given); ollama quota-exhausted        |
| reviewer-pro  | `2026-12-14`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813`              | outside-window pin (fallback substitution recorded in Review if unavailable)       |

## Grill

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (out) - skill: grilling;
`grill-me` read and quoted (rounds 1-2, 2026-12-13/14)

Round 1 settled: dynamic-before/frozen-after selection, derived hold, no catch-up, officer pick on
ambiguity, per-event plans, coverage vocabulary, offerable = head ready. The owner then refined the
opening trigger — **event publish opens the plan** — and round 2 settled its mechanics. Owner answers
recorded: publish **fails** on no/ambiguous/not-ready match (overriding the seat's hold recommendation,
knowing the deadlock costs below); one-transaction best-effort mechanics with SMS confirmation enforced
at publish; current-state-only coverage (no held history); officer Revise resumes (no auto-open on
later template arrival, no catch-up).

### Opening precedence at publish (settled in grill round 2 as amended by the owner's answers)

1. Status write first in one transaction; opening runs inside it (`422` match failures abort the
   publish — event stays draft).
2. Exactly one offerable match (head ready + head scope selects), or several with a `templateId`
   pick carried on the publish save naming an offerable match → plan revision 1 in force +
   materialise; announce-at-revision sends on the next tick. SMS confirmation enforced server-side
   at publish above the threshold (wire).
3. No offerable match → publish **refused**: `422 no_matching_template` (none selects),
   `422 template_not_ready` (a head scope selects but no head is ready), `422 template_ambiguous`
   (several offerable, no pick carried). A pick naming a non-offerable template answers the
   corresponding existing refusal.
4. Structural opening refusals (duplicate slot time, cadence too coarse for a starts slot) →
   publish **succeeds held**: event active, no plan row, derived coverage reason names the refusal.
5. No future occurrence at publish → refused `422 event_has_no_future_occurrence` (same code as a
   late Revise) when a match exists; match failures above take precedence when no match exists.
6. Already-active event, plan in force, or cancelled plan: publish opening is a no-op (a cancelled
   plan is never reopened by publish; officer Revise is the re-arm). Series unarchive takes the same
   opening path. Activation remains one-way (active → draft is refused), so opening fires once.
7. Later template arrival for an already-active held event: coverage clears on next read; sending
   resumes only on officer Revise; passed occurrences never catch up.

Blocking pre-check for the implementation round: verify `materialisePublished` cannot re-materialise
a revision-anchored announce daily (send_at enters the instance uniqueness key); the amended spec
states the revision-anchored slot materialises exactly once per plan revision.

## Plan

1. Amend the spec per the precedence above (N-15 opening, FR-76/FR-80 coverage + offerable,
   FR-49/AC-52 card vocabulary, route table activation refusals + `templateId` pick + opened-plan
   summary, gates bullet for the wire additions, dated changelog entry). Spec review, then owner
   approval of the exact hash.
2. Implementation round on the approved text (separate branch after this spec merges): publish
   transaction opening (`reviseWithin` extraction shared with Revise), coverage derivation on plan
   read + event card, refusals, SMS confirmation enforcement, materialisePublished announce-once
   verification/fix, sibling spec route tables in the same commit, tests.
3. Landing coverage field deferred to the plans landing's own round (no wire field now).

Acceptance criteria:

1. Amended spec states the publish-opening precedence completely (match failures fail; structural
   refusals hold; cancelled/in-force no-op; no-future-occurrence refused) with gates named.
2. Independent spec review accepts the exact bytes; owner approves the hash.
3. No implementation code in this round.

## Verification

| Gate                    | Command                                                                 | Result                                                                   |
| ----------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Spec amendment          | `git diff` on the spec (worker), parent read                            | pending                                                                  |
| Independent spec review | `reviewer-pro` on the exact diff                                        | pending                                                                  |
| Owner approval          | explicit approval of the amended hash                                   | pending                                                                  |
| Fast gate               | `npm run verify:fast`                                                   | two attempts 3/4 (Windows pool-crash flakes; named files isolated green) |
| Round doc shape         | `node scripts/check-round.mjs --files documents/rounds/plan-opening.md` | pass (parent, at close)                                                  |

gate-run 2026-12-14T03:47:00.000Z profile=fast steps=3/4 lines=26 bytes=1698

## Review

Spec review (reviewer-pro `ollama-cloud/deepseek-v4-pro:0813`, §10a outside-window pin, first choice): three passes on exact bytes (hashes eefe459a → 3f9756d0), closing the event-level no-future predicate (P2), the widened waiting coverage incl. offerable-not-opened (P2), and the unified server-enforced acknowledgement at activation + Revise (P2). **ACCEPT** with no findings at `3f9756d0…`; the owner approved that hash explicitly on 2026-12-14. The catalogue then needed one requote (NTF-CARD, amended AC-52) — §10a substitution-confirmed, recorded at `349f4343`. Later merges moved the catalogue to `459d7233…`, §10a-confirmed ACCEPT the same day.

Seat: consistent — reviewer-pro answered on the §10a outside-window pin both times (Mon 2026-12-14, outside the Mon–Fri 12:00–18:00 window); no fallback substitution.

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                                                 |
| ----- | -------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | `parent` | branch | `-`     | spec amendment commits on the existing `feat/editor-rail` branch (leg A + preview docs already merged via #327/#328; this round's commits stack on it) |
| 2     | `parent` | commit | `-`     | this doc + the approved spec amendment, in one commit                                                                                                  |

`git-seat-budget` spend: 2 briefs by the parent so far (the git seat cannot act in a worktree; F4 backlogged).

## Mock sign-off

n/a — no user-visible surface changed by the spec text (plan page/event card are unbuilt U4 surfaces).

## Mock parity

n/a — no mock.

## Acceptance

| #   | Criterion                                                                                       | Met     | Evidence | Verdict |
| --- | ----------------------------------------------------------------------------------------------- | ------- | -------- | ------- |
| 1   | Publish-opening precedence stated completely in FR-80/N-15 (fail vs hold arms, pick, no-future) | pending | -        | -       |
| 2   | Independent spec review accepts the exact bytes; owner approves the hash                        | pending | -        | -       |
| 3   | No implementation code in this round                                                            | pending | -        | -       |

## Deviations

- **Owner overrode the seat's Q1′ recommendation.** The grill recommended publish-succeeds-held
  (fail deadlocks publish for template-less registers, coarse-trigger deployments, and past-dated
  events); the owner chose publish-fails for match failures (2026-12-13). Recorded as the owner's
  ruling; structural refusals still downgrade to held so those deadlocks do not widen into
  match-failure deadlocks beyond what was chosen.
- **Free rung not used.** Dispatches run on `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (free
  mode only on explicit owner change; ollama candidates quota-exhausted at round open).
