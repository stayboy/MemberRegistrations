# Round - notifications-programme-inventory

|                        |                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                    |
| Tier                   | 1 - Plan (docs only)                                                                                                                    |
| Mode                   | `attended` (the grill's inventory round; the owner answered "all yes")                                                                  |
| Base                   | `22c9bfb`                                                                                                                               |
| Review rounds          | 0                                                                                                                                       |
| Gate runs in parent    | 0                                                                                                                                       |
| Spec                   | none amended; this round reconciles the programme's documents with the tree                                                             |
| Workers                | `single`                                                                                                                                |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (the ledgers, the backlog, the build plan, the seat map)                                   |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                 |
| Grill seat             | `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out, 02:15 Wednesday 2026-12-09) — skill: `grilling`; `grill-me` read and quoted |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate                                                | Basis                                                                        |
| ------------ | -------------- | ------ | -------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------- |
| worker       | `2026-12-09`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — probe at open  | outside 12:00-18:00; the first dispatch is the probe                         |
| git-executor | `2026-12-09`   | any    | `git-executor` | rung 2 `ollama-cloud/mimo-v2.6-flash` (rung 1 exhausted) | the previous rounds' observed failure; the replacement is this round's (Q10) |

## Grill

The seat (`grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017`, outside the window) did the compliance step and proved
it: it quoted the wrapper (`grill-me body: Call the Skill tool with "grilling".`) and reported `loaded: grill-me (read)
-> grilling (Skill tool)` before writing. It then counted the catalogues and grepped the tree; the owner answered
**"all yes"** (2026-12-09).

**The inventory it verified.** 127 mock states across 8 sets: **92 signed, 25 `auto-signed`, 3 `target`, 7
`reference`**. Inside `v2-events`, **33 notification states** (30 signed, 3 target) — not the ten, fifteen or 21 the
older documents claim. The three targets are `44-plan-not-revised`, `49-suppression-dialog` and
`27-cancel-occurrence`.

**The code.** Migrations `0037`-`0039`, every notification router, the deliveries/summary/preferences/digest reads,
the `about` wire, the offerings panel and the occurrence-cancel dialog are built. **No** notifications sub-nav, no
`/notifications` route, no `Notification*` page, no template route, no `0040`/`0041`, no AC-52 card. Zero of the six
build rounds are started.

**The stale records it found.** `events-implementation.md` calls `27-cancel-occurrence` "not implemented" though the
dialog is built and DOM-tested; `backlog.md` 173 lists four mock targets when `13` is signed; the parity audit says
"31 of 31" where the set holds 56; the auto-signed sheet says v2-events closed 31/31 where it carries three targets.

**Q1-Q14 accepted:** "code complete" is the authoring loop; the order is R1 -> `api-truth` -> R2 -> UI1 -> UI2 -> UI3
-> UI4; the three targets are signed per round at open; the seven `reference` states stay; the 25 auto-signed states
get one sitting before the milestone; `07`/`22`/AC-52 fold into UI2; AC-52 is UI2's; R1 stays two PRs; `api-truth`
takes the three contract items only; the git-executor rung is replaced this round; `publish` runs now and after R2;
this round reconciles the documents; the parity guard grows a row per notification screen as each round builds it;
and the milestone sentence gains one clause naming `34` and `56`-`60` as drawn-but-post-milestone.

## Plan

### Scope

- `documents/parity/events-implementation.md` — the `27-cancel-occurrence` row is `implemented` (the dialog ships and
  `EventDetailPage.dom.test.tsx` drives it); the two "stale" hints are re-read.
- `documents/parity/events-parity-audit.md` — the counts: 56 states in the set, 53 signed, 3 target; the notification
  states number 33, not ten.
- `documents/parity/auto-signed-review.md` — "v2-events closed 2026-12-01 at 31/31" becomes the current state: 56
  states, 3 targets; the 25 auto-signed list is unchanged (17/5/3 in three sets).
- `documents/backlog.md` — row 173's four-target claim becomes the true three (`27`, `44`, `49`); the mock-count rows
  that name the old numbers are corrected.
- `documents/rounds/notifications-build-plan.md` — the milestone sentence gains the post-milestone clause; the
  eight-round table names `programme-inventory`.
- `documents/agents/seats.json` — the `git-executor` rung 1 (`opencode/deepseek-v4.1-flash-free`) has now failed twice
  on two rounds and is moved behind a working candidate after a probe that returns the true `HEAD`.

### Gates

None: no migration, wire change, auth or route. Docs and the seat map only.

### Risk and rollback

- The risk is a count corrected in one file and not its twins; the control is a grep for the old numbers after the
  edits.
- Rolling back is a revert of documents.

### Acceptance

1. Every ledger and audit count equals the catalogue's: 127 states, 92 signed, 25 auto-signed, 3 target, 7 reference;
   `v2-events` 56 with 33 notification states. — **met** (the worker recounted from the catalogues).
2. `27-cancel-occurrence` reads `implemented`, with its gating test named. — **met** (`cancels an occurrence from its
row, refusing a blank reason first`).
3. Backlog 173 names the three true targets. — **met**.
4. The milestone sentence names the inbox and change-notice flows as drawn-but-post-milestone. — **met**.
5. The git-executor's first rung is replaced after a probe that returns the true `HEAD`. — **met** (mimo promoted,
   the free rung kept last, the probe basis in the note and `probedAt` refreshed).
6. `npm run verify:fast` green; `check-round` green; the old-count grep is clean. — **met**.

## Verification

| Gate       | Command                                                                                                               | Result |
| ---------- | --------------------------------------------------------------------------------------------------------------------- | ------ |
| Round doc  | `node scripts/check-round.mjs`                                                                                        |        |
| Fast gate  | `npm run verify:fast`                                                                                                 |        |
| Old counts | `rg "31 of 31\|ten notification\|fifteen notification" documents/parity documents/rounds/notifications-build-plan.md` |        |

gate-run 2026-12-09T02:27:45.217Z profile=fast steps=4/4 lines=4 bytes=703

## Git writes

| #   | Actor                 | Verb   | Variant | Content                                                                                       |
| --- | --------------------- | ------ | ------- | --------------------------------------------------------------------------------------------- |
| 1   | `parent`              | branch | open    | cut `chore/notifications-programme-inventory` from `main` (`22c9bfb`) — the owner's "all yes" |
| 2   | `parent`              | commit | open    | this round doc                                                                                |
| 3   | `git-executor rung 2` | commit | close   | the ledgers, the backlog, the build plan and the seat map                                     |
| 4   | `git-executor rung 2` | push   | close   | on the owner's word                                                                           |
| 5   | `git-executor rung 2` | pr     | close   | on the owner's word                                                                           |
| 6   | `git-executor rung 2` | merge  | close   | after `verify`, `ui`, `ui-e2e`                                                                |

`git-seat-budget: 6` = 1 branch + 2 commits + 1 push + 1 pr + 1 merge, within the 12 default.

## Mock sign-off

n/a — no drawing is drawn, re-cut or signed in this round.

## Mock parity

n/a — the parity ledgers are corrected, not re-audited; the audit's own re-run stays with the post-milestone sweep.

## Deviations

- **`publish` is parked, not run.** The owner accepted it, but Docker Desktop is not running on this machine (the
  daemon pipe is absent), and the publish seat's first rung is out of credits. It resumes when the daemon is up; the
  round records the park rather than a failure.
- **The grill's compliance step was proved this time** after the previous run could not certify it: the seat quoted
  the `grill-me` wrapper and reported the `grilling` call.
- **A seventh file was edited, necessarily.** Reordering the `git-executor` candidates breaks
  `tests/meta/seat-model.test.ts`'s "ranks a free candidate first" guard, so the guard was updated to the new ruling
  in the same change; `verify:fast` is green.
- **The seat agent files still self-label their rungs.** `.opencode/agents/git-executor.md` is the free-model file and
  `git-executor-fallback.md` the mimo one, while `seats.json` now ranks mimo first; the parent dispatches the file
  that matches the ranking, and the labels are a later tidy.
- **Historical round docs keep their stale counts** (`notifications-programme-repair.md:158`,
  `event-notifications-landing.md:102,104`); they are records of what was known then, and the ledgers are the live
  claim.
- **`publish` remains parked.** The images build, but `docker compose up` needs `minio/minio` and `minio/mc`, and this
  daemon refuses both pulls; the `migrate` container's last exit predates `0037`-`0039`. It resumes after a
  `docker login` or with the minio images present.
