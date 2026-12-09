# Round - ussd-notifications-spec

|                        |                                                                                                                                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                                                                                                                                                |
| Tier                   | 2 - Reviewed (behavioural spec amendment; no code)                                                                                                                                                    |
| Mode                   | `attended`                                                                                                                                                                                            |
| Base                   | `9c88af4`                                                                                                                                                                                             |
| Review rounds          | 0                                                                                                                                                                                                     |
| Gate runs in parent    | 4                                                                                                                                                                                                     |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-10, N-11, FR-25, AC-20, AC-48); `documents/specs/member-registrations-ussd.md` (display glossary, menu tree, navigation, Vocabulary) |
| Workers                | `single`                                                                                                                                                                                              |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (spec amendment)`                                                                                                                                       |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                                                               |

## Seats

| Seat             | Picked (local) | Window | Class          | Candidate                               | Basis                                                       |
| ---------------- | -------------- | ------ | -------------- | --------------------------------------- | ----------------------------------------------------------- |
| grill            | `2026-12-09`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` | outside 12:00-18:00; two rounds, `grill-me` read and quoted |
| plan review      | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813`     | outside the window, where section 10a names `0813`          |
| spec review      | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813`     | the exact amended text, before the owner's re-approval      |
| protected-writer | `n/a`          | -      | `n/a`          | `n/a`                                   | no protected file is written this round                     |

## Grill

`Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1017 (out, 09:35 Wednesday 2026-12-09) - skill: grilling; grill-me read and quoted`

The owner's verb was: "'grill-me' to dig deeper in these findings, before going on A,B and C". The seat
loaded `grill-me` (whose body is `Call the Skill tool with "grilling".`) and `grilling`, mapped the design
tree, and asked two rounds. The owner answered every question, with Q2 verified and revised between the
rounds.

### Round 1 - the findings

1. **Are the stale drawings drift or defects?** Recommendation: drift, not defect; no claim may cite a
   handset state until it is re-cut, and the 44 README/catalogue conflict is settled in that pass.
   **Cost:** the set cannot be shown as today's build until then, and 10/33/38 keep teaching a retired
   model. **Answer: yes.**
2. **Is the missing contract what blocks the notification writes?** Recommendation: split the blocker;
   the portal is contract-blocked, the handset is repo-blocked, and both wait on the shared repo writes.
   **Cost:** two dependency tracks instead of one. **Answer: yes, after the owner's verification** - the
   handset does not call the UI's `/v1` endpoints; it calls repositories in-process (`src/ussd/services.ts`),
   so a UI route change does not break it, while a repo/schema change can break both.
3. **Cut the notification states now at `target`, or wait?** Recommendation: cut the full target now at
   `target`, sign when buildable. **Cost:** target-heavy coverage and a re-cut if the contract moves.
   **Answer: yes.**
4. **Does the 7-bit round come before the cut?** Recommendation: yes, row 23 first. **Cost:** the cut
   waits one round; the fix moves the marker, the compact-subject example and six `·` strings.
   **Answer: yes.**
5. **Do rows 24 and 54 join?** Recommendation: 24 joins the next USSD build round, 54 stays out.
   **Cost:** 24 brings code and a test, so that round is not docs-only. **Answer: yes.**
6. **One amendment pass before any signature?** Recommendation: yes, flows in N-11, keys in the USSD
   glossary. **Cost:** the owner's approval and a spec review before a signature. **Answer: yes.**
7. **Serial or parallel?** Recommendation: serial, amendment approved then draw. **Cost:** the cut starts
   one review cycle later. **Answer: yes.**
8. **Tiers and gates?** Recommendation: the tier follows what joins the round; the protected catalogue
   review is the constant. **Cost:** two catalogue moves pay two protected reviews. **Answer: yes.**

### Round 2 - the content, the shape, the generator, the sequence

1. **The item screen: summary plus body, or one screen with actions?** Recommendation: a summary screen
   with `1 Open / 2 Mute this event / 3 Mute <period> / 4 Mark read / 9 Back`, the body on its own screen;
   `1 Open` sets `read_at`; `4 Mark read` sets it without opening; `Open event` retires; N-11's ordering
   becomes FR-23's pending-first, and the head carries the pending count. **Cost:** one extra screen per
   item kind. **Answer: yes.**
2. **The glossary key set?** Recommendation: fix same-screen collisions only (`mute_event` short
   "Mute event", `mute_period` short "Mute period"), add `notifications.open`, `notifications.block_confirm`,
   `duration_30|90|365` and `channel_email|whatsapp|sms`, leave `muted_*`. **Cost:** four more budget
   checks; the longer mute labels cost ~6 characters at 120. **Answer: yes.**
3. **The block flow?** Recommendation: channel (email, WhatsApp, SMS, never USSD) -> shared duration ->
   confirm naming channel and end date with "Inbox messages still arrive". **Cost:** two new screens and a
   neutral duration heading. **Answer: yes.**
4. **The stale summary lines and the Exit key?** Recommendation: correct the four lines and make the nav
   bullet say main renders a numbered Exit, `9` still exits silently, and no `9` line is drawn.
   **Cost:** one visible rule the drawings obey; the spec's Status stays "wider review pending".
   **Answer: yes.**
5. **The cut's shape?** Recommendation: 182 for all twelve new states, Nalo-120 only for the item body
   and the settings list, numbers from 48, re-cuts keep their numbers and bump `history.json`; include the
   empty inbox; history records only the states the cut touches. **Cost:** fifteen PNGs, two `target`-only
   by design, thirteen waiting for the build. **Answer: yes.**
6. **Generate the frames from the shipped renderer?** Recommendation: a shared fixture module and a dump
   script feed every state the build renders; the notification states are hand-written until their code
   lands, then regenerated; the Vocabulary line is amended. **Cost:** a fixture refactor of two tests, a
   second source until the code lands. **Answer: yes.**
7. **The sequence?** Recommendation: 1 amendment + rows -> 2 row 23 -> 3 cut -> 4 repo writes ->
   5 contract -> 6 USSD code (with 24) -> 7 portal. **Cost:** seven rounds and a long chain; the cut signs
   nothing for months. **Answer: yes.**
8. **Start unit 1 from clean `main`?** Recommendation: yes; leave the parked branch alone. **Cost:** unit 5
   rebases onto whatever `main` holds then. **Answer: yes.** The premise was corrected: the parked branch
   merged as #296 (`9c88af4`), the tree was clean on an unrelated `chore/` branch, and this round branches
   from `origin/main`.
9. **Tiers, writers and the batch signature?** Recommendation: amendment Tier 2 (parent writes, reviewer
   reviews, owner re-approves, rows in the same commit); row 23 Tier 1; cut Tier 1 - Plan with one
   signature pass; repo writes Tier 2; contract Tier 2 + wire gate; USSD code Tier 2; portal its own round.
   **Cost:** one protected review but a fifteen-state signature sitting; Tier 2 prose draws a code-review
   pass with little to say. **Answer: yes.**
10. **Unit 6 records a parity deviation?** Recommendation: yes, the signature lands in unit 6's closing
    `## Mock sign-off`, citing the owner's Q3 answer. **Cost:** the reviewer must accept the deviation, or
    the set is signed at unit 3's close and paid for twice. **Answer: yes.**

## Plan

**Goal.** Settle the USSD notification surfaces in the two specs before any drawing is cut, and record
the deferred work the findings produced.

**Scope.**

- `documents/specs/member-registrations-event-notifications.md`:
  - N-11: the inbox order (pending first, then read, `created_at desc, id desc`); the item summary and the
    body screen; `1 Open` paginates and sets `read_at`; `4 Mark read` sets it without opening; system
    messages (`kind = system`) carry no event actions (inferred from N-10 and flagged for the spec review
    to confirm); the block flow (channel -> duration -> confirm); `notifications.open` replaces
    `open_event`; the pending count in the head, under `notifications.pending`.
  - N-10: the system item's actions and the block confirmation as a system inbox message.
  - FR-25 and AC-20 follow the summary/body split. AC-48 is unchanged; N-11's "newest first" is reconciled
    to AC-48/FR-23's pending-first ordering.
  - A dated amendment banner and a change-log entry.
- `documents/specs/member-registrations-ussd.md`:
  - Display glossary: `mute_event` short "Mute event", `mute_period` short "Mute period"; add
    `notifications.open`, `notifications.block_confirm`, `notifications.duration_30|90|365`,
    `notifications.channel_email|whatsapp|sms`, and `notifications.pending` (Q1's "3 new", not in Q2's
    list; recorded here). The `notifications.` prefix is the table's convention; Q2 named the suffixes.
  - Menu and navigation: `clocking -> clock in | headcount | delegate`; main renders a numbered Exit and
    `9` still exits silently, with no `9` line.
  - The five stale lines, corrected: the Solution's "adults or children" (`:26`), story 28's
    "expected ... counts" (`:88`), the menu tree's "clocking -> ... | expected | delegate" (`:156`),
    "the chosen event and its series" (`:352`) -> "the chosen event", and the notifications clause's
    "newest first / an item opening or marking itself read" (`:161-162`) -> pending-first and the
    summary/`1 Open`/`4 Mark read` model.
  - Vocabulary: the frame text comes from the renderer; `simulator.html` supplies the frame; the
    hand-written states are marked; a dated change-log entry.
- `documents/backlog.md`: add the handset-drift row, the 44 `target`/`signed` row, and the repo-vs-contract
  split; update the USSD notification row's trigger and scope; note the stale
  `notifications-plan-materialised.md` status.
- `documents/rounds/ussd-notifications-spec.md`: this record.

**Non-goals.** No `src/`, `ui/src/`, mock, catalogue, migration or backlog implementation; no row 23,
24 or 54 code; no signature; no push, PR or merge.

**Acceptance criteria.**

1. The notifications spec records the item summary/body split, pending-first ordering, the system item,
   the block flow, the amended FR-25/AC-20 and a change-log entry.
2. The USSD spec records the glossary keys, the menu/nav/Exit rule, the five stale lines and the
   Vocabulary generator line, with a change-log entry.
3. The backlog carries the three new rows and the updated notification row.
4. `reviewer-pro` returns ACCEPT on the exact amended text, and the owner re-approves the amended spec.
5. `npm run verify:fast` passes.
6. The diff touches no `src/`, `ui/src/`, `mockups/` or `documents/mock-claims/`.

## Verification

| Gate         | Command                                                                      | Result |
| ------------ | ---------------------------------------------------------------------------- | ------ |
| check-round  | `npm run check-round -- --files documents/rounds/ussd-notifications-spec.md` | pass   |
| format:check | `npm run format:check`                                                       | pass   |
| lint         | `npm run lint`                                                               | pass   |
| typecheck    | `npm run typecheck`                                                          | pass   |
| test         | `npm run test`                                                               | pass   |

gate-run 2026-12-09T11:17:01.222Z profile=fast steps=4/4 lines=4 bytes=903

## Git writes

| #   | Actor    | Verb   | Variant | Content                                                                                                                      |
| --- | -------- | ------ | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | `parent` | branch | open    | cut `docs/ussd-notifications-spec` from `origin/main` (`9c88af4`) - the owner's `go`                                         |
| 2   | `parent` | commit | open    | this round doc - the owner's `go`                                                                                            |
| 3   | `parent` | commit | close   | the two specs, the backlog, and this round doc's closing state - the owner's separate commit word after the spec re-approval |

`git-seat-budget: 3` = 1 branch + 2 commits, within the 12 default.

## Mock sign-off

n/a - no user-visible surface is changed in this round (specs and backlog only).

## Mock parity

n/a - no mock is cut or re-cut in this round.

## Acceptance

| Criterion                                 | Met | Evidence                                                                                      | Verdict  |
| ----------------------------------------- | --- | --------------------------------------------------------------------------------------------- | -------- |
| 1. Notifications spec amended             | yes | `member-registrations-event-notifications.md` (N-10, N-11, FR-25, AC-20, banner, change log)  | ACCEPTED |
| 2. USSD spec amended                      | yes | `member-registrations-ussd.md` (glossary, menu/nav, five stale lines, Vocabulary, change log) | ACCEPTED |
| 3. Backlog updated                        | yes | `documents/backlog.md`: the updated USSD/admin row and four new rows                          | ACCEPTED |
| 4. Reviewer ACCEPT + owner re-approval    | yes | plan and spec reviews ACCEPT; the owner re-approved the amended spec on 2026-12-09            | ACCEPTED |
| 5. `verify:fast` passes                   | yes | `gate-run 2026-12-09T11:17:01.222Z profile=fast steps=4/4`                                    | ACCEPTED |
| 6. No code, mock or catalogue in the diff | yes | `git diff --name-only`: the two specs, the backlog and this round doc only                    | ACCEPTED |

## Review

**Plan review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT.**

Seat: consistent

No P1s; two P2s - the close commit separates the spec re-approval from the commit word, and its content
carries this round doc's closing state - and nits (name AC-48, the `notifications.` prefix,
`notifications.pending`, the five stale lines enumerated, the system-item inference flagged). All fixed
above.

**Spec review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): REWORK.** One P1 - the USSD menu
tree still said "newest first" and the open-as-read model, a fifth stale line the plan's "four" missed - and
one P2 - the backlog's state count did not reconcile with Q5's PNG arithmetic - with nits (the new banner
omitted "no approval authorises a commit", the block confirmation did not cite `notifications.block_confirm`,
and the Exit number was written as the post-Notifications target). All fixed above.

**Spec confirmation (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT.** All four fixes are on the
corrected text; one residual backlog body/trigger wording lag is fixed above. The two inferred lines stay
parked in `## Deviations` for the owner's confirmation, not treated as settled.

## Deviations

- Tier 2 parent-authored: a behavioural spec amendment has no implementation worker; the parent writes the prose, `reviewer-pro` reviews the exact text, and the owner re-approves the amended spec.
- The unit-6 mock-parity deviation is recorded in that round, not this one.
- The Q8 premise was stale at round open: `feat/notifications-plan-materialised` merged as #296
  (`9c88af4`), the tree was clean on an unrelated `chore/` branch, and this round branches from
  `origin/main`. The `openapi.json` cost line in Q8 is void.
- The owner's Q1 pending count is not in Q2's key list; the draft adds `notifications.pending` and
  records the choice here. The spec review flagged its name and text; the owner confirmed it on 2026-12-09.
- The system message's "no event actions" rule is inferred from N-10 rather than owner-answered; the
  spec review confirmed it is sound, and the owner confirmed it on 2026-12-09.
- Q5's "fifteen PNGs" is an arithmetic slip: the named set is twelve new states (48-59, including the
  empty inbox), two Nalo-120 variants (51 and 55) and three re-cuts (02, 03, 44) - seventeen PNGs. The
  backlog and the unit-3 brief use the corrected count.
- `documents/rounds/notifications-plan-materialised.md` still reads OPEN though #296 landed its code;
  this round notes it and leaves it to its owner.
