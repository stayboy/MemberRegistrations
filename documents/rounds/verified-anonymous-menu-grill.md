# Round - verified-anonymous-menu-grill (where `Event access` belongs in the anonymous USSD menu)

|                        |                                                                                                                                                                                  |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | APPROVED 2026-12-25 - owner approved amended package after §2 ACCEPT; Event access stays main-menu top-level; top label Events; masked code hint; mock recuts + Round A2 pending |
| Tier                   | 2 - grill round on an approved USSD menu placement and its spec, mock, budget and Round B consequences                                                                           |
| Mode                   | `attended`                                                                                                                                                                       |
| Base                   | `bdeefe47`                                                                                                                                                                       |
| Review rounds          | 0                                                                                                                                                                                |
| Gate runs in parent    | 0                                                                                                                                                                                |
| Spec                   | `documents/specs/member-registrations-verified-anonymous-access.md` (APPROVED 2026-12-25, Q2/Q10/Q20/Q22/Q23) + `documents/specs/member-registrations-ussd.md`                   |
| Workers                | `single`                                                                                                                                                                         |
| Implementer            | parent ollama-cloud/deepseek-v4.1-flash:1214 (round doc via the grill-flash seat, no worker)                                                                                     |
| Verbs this round needs | `commit` (owner verb 2026-12-25)                                                                                                                                                 |

Worktree `wt-verify-menu-grill`, branch `chore/verified-anonymous-menu-grill`, base `bdeefe47` (clean main after PR #396 approved spec and PR #397 Round A engine merged). This seat writes only this file; no spec, `mockups/`, `src/`, `tests/`, `ui/`, catalogue or protected file is touched and no git verb is run. Round B is not yet dispatched.

## Context

**Owner trigger (2026-12-25, verbatim).** After mock review the owner said **"take to grill"** on this question raised about the USSD anonymous main menu mock `01-anonymous-main`:

> "01: activities refers to events, right? can that not contain 'event access' menu"

What the tree stands on in this worktree and in the mock worktree `wt-verify-mocks`:

- **Approved placement (Q2, Q20, Q22, Q23).** The approved standalone spec settles USSD-only entry, one **top-level** anonymous `Event access` entry `5` before `6 Exit` (`member-registrations-verified-anonymous-access.md:111-115, 232-248, 274-277`), a four-state host sub-flow `access.code` / `access.event` / `access.activities` / `access.media`, no public browser page, and direct entry to the verified hub when a session is already verified. Q2's rationale for a top-level entry is explicit: an occurrence opened only by code (Q10) would never appear in the anonymous Activities list, so the code entry must remain reachable regardless of that list.
- **Q10 restricted-occurrence override.** The anonymous Activities list stays seeded `Everyone`-only without audience rule evaluation; a valid code opens the one flagged occurrence (including a restricted-audience one) for context, scheduled sub-activities and flagged media; ineligible occurrences (non-shared/member-scoped, `member_date`, cancelled, draft/archived event) stay excluded; A-4/member visibility unchanged (`member-registrations-verified-anonymous-access.md:377-387`; cross-spec amendment to event-audience A-4).
- **Q22 always shown.** `Event access` is always shown with no global existence lookup, so its presence must not disclose whether any code exists (`member-registrations-verified-anonymous-access.md:273-277, 241-242`).
- **What the anonymous Activities menu is today.** In the built machine, the anonymous main menu is `1 Register`, `2 Offerings`, `3 Activities`, `4 Attendance`, `5 Exit` (`src/ussd/machine.ts:2982-2993`: four domains plus numbered Exit = `entries.length + 1`, so `5 Exit`). `3 Activities` opens today's event list for the anonymous caller, filtered to `Everyone`-only occurrences (`tests/api/ussd-activities.test.ts:271-281, 546-552`); the list pages at `pageSize.events` (3 at 182, 2 at Nalo 120), with `0 More` (this week) and `8 A date` on the root screen (`src/ussd/machine.ts:2586-2651`), and a zero-today variant shows `0 events today`, `1 View`, `2 This week`, `8 A date` (`tests/api/ussd-activities.test.ts:284-313`). The anonymous occurrence detail has no Media action, no sub-activity schedule and no code entry (`tests/api/ussd-occurrence-media.test.ts:465-491`; `member-registrations-ussd.md:598-600`).
- **Vocabulary collision the owner is pointing at.** In the approved specs `Activities` means two different things: the top-level `3 Activities` / `menu.activities` screen is the **event/occurrence list** (`member-registrations-ussd.md:187-193, 239, 520-531`), while owner Q1 defined the brief's "activities" as **occurrence sub-activities**, rendered inside the verified flow as `1 Activities` (`menu.activities`) and `access.activities` headed `Activities` (`member-registrations-verified-anonymous-access.md:48-51, 216-223, 267-273`).
- **USSD design rule and blocking.** The USSD spec says every top-level domain opens its primary content, never a choice screen, and extra actions sit on that screen (`member-registrations-ussd.md:184-187`); there is one top-level entry per domain. The `access.*` states are a host sub-flow, not a blockable member domain (`member-registrations-verified-anonymous-access.md:239-242`). However, `mainMenuEntries` filters domains with `domainIsVisible` (`src/ussd/machine.ts:1823-1825, 2982-2993`), so a church-wide block on `activities` hides the Activities screen from both menus; an entry hosted inside Activities would be unreachable while Activities is blocked unless exempted.
- **Budgets.** Every screen must fit 182 characters (hmac reference) and 120 (Nalo) in basic GSM 03.38 and pass the guard (`member-registrations-ussd.md:223-234, 784-810`). `fittedScreen` drops `data` lines only, never `actions` (`src/ussd/machine.ts:1105-1122`), so adding an action to the Activities root must fit head + actions + nav at both budgets or the guard fails. Worst-case arithmetic for `7 Event access` on the anonymous root (3 rows at 182, 2 at 120, `0 More`, `8 A date`) is roughly 137/182 and 102/120, so it appears to fit, but the guard/tests must prove it on populated, zero-today, week and date variants.
- **Mocks in `wt-verify-mocks`.** `mockups/ussd/01-anonymous-main.png` is re-cut to `1 Register`, `2 Offerings`, `3 Activities`, `4 Attendance`, `5 Event access`, `6 Exit` (sha `a2aa0b95…`, 95/182) and is **unsigned pending this question**; the old owner-signed v1 (sha `48ecb8cc…`, 2026-12-13, still in this worktree's `documents/mock-claims/ussd.json`) drew a stale `9 Exit` against the built `5 Exit`. New states `63-access-code`, `64-access-event`, `65/65b-access-activities`, `66/66b-access-media`, `67-access-empty` are cut and signed (all other USSD states signed per the brief; catalogue update is the pending protected-writer/§10a step of the mock round `verified-anonymous-mocks`). Their drawn text uses generic `9 Back` / `00 Main`, and the mock README describes `63` as "reached by the anonymous `5 Event access`" and `64`'s `9 Back` as "to the anonymous menu". The mock folder is `C:\Users\skwar\AppData\Local\Temp\opencode\wt-verify-mocks\mockups\ussd\`.
- **Process state.** The standalone spec and its four cross-spec amendments (occurrence-media, USSD, event-audience, API) were approved 2026-12-25 after §2 ACCEPT and diff-glance CONFIRMED; Round A (migration, engine, bearer API, rate limiter, visibility) merged as `bdeefe47`; the mock round is open in `wt-verify-mocks`; **Round B (portal UI + USSD) is not yet dispatched**. Owner-named Round B gate is `auth/security/visibility`.

**Design tree (frontier map).** Root: where does an anonymous attendee enter the event access code, and what follows? Branches: (1) placement — top-level menu vs Activities root action vs inside an event detail; (2) navigation/back/session once placed; (3) USSD spec, glossary, state registry, budgets and mock consequences; (4) spec/process consequences and Round B scope; (5) naming alternatives (`Activities` vs `Events`, sub-activity label) and the seat's recommendation. The owner's question is recorded verbatim above; nothing in this round settles it.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                        | Basis                                                                                                                                                                             |
| ----------- | -------------- | -------- | ------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | `2026-12-25`   | off-peak | `grill-flash` | `ollama-cloud/deepseek-v4.1-flash:1214` | parent dispatch; `grill-me` resolved and wrapped `grilling`, loaded before writing; off-peak rung; writes only this round document; no worker, no git verb, no other file touched |

## Grill

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1214 (off-peak) - skill: grill-me

1. ❓ **Q1 - Where should `Event access` live: top-level anonymous main menu, inside Activities, or inside an event detail?** The owner asks whether `Activities` (the anonymous event list) can contain the `Event access` entry. Options:
   - **(A) Keep top-level** `5 Event access` before `6 Exit` as approved in Q2/Q20/Q22: `1 Register`, `2 Offerings`, `3 Activities`, `4 Attendance`, `5 Event access`, `6 Exit`. Zero spec churn; survives a church-wide Activities block; one keypress from main; 01 is already cut this way.
   - **(B) Put it inside Activities as a fixed, always-shown action on the anonymous Activities root screen**, e.g. `7 Event access` beside `8 A date` (key 7 is free on populated, zero-today, this-week and Nalo layouts; 1..3 hold event rows, `0` is More, `8` is A date, `9` is Back). The anonymous main menu reverts to `1 Register`, `2 Offerings`, `3 Activities`, `4 Attendance`, `5 Exit`. This still satisfies Q10 because the action is fixed on the root screen, not tied to any event row, and is shown even when there are `0 events today` or only `Everyone` events; restricted occurrences still never appear in the list but the code entry stays reachable. It also matches the USSD rule that extra actions sit on the domain screen. Caveat: because `mainMenuEntries` applies `domainIsVisible` to both menus (`src/ussd/machine.ts:1823-1825, 2982-2993`), a church-wide block on `activities` would hide this entry unless anonymous Activities is exempted.
   - **(C) Put it inside an anonymous event detail** (a per-occurrence action): **not viable under Q10** — restricted-audience occurrences are absent from the anonymous Activities list (`member-registrations-verified-anonymous-access.md:377-387`), so callers could never reach their detail to enter the code; making restricted events visible to solve that leaks their existence and reverses A-4.
   - **(D) Something else** the owner names.

   ➡️ Recommendation: **(B)** — move `Event access` to a fixed, always-shown `7 Event access` action on the anonymous Activities root screen, with the main menu back to `1 Register / 2 Offerings / 3 Activities / 4 Attendance / 5 Exit`. The owner's reading is right that Activities is the event list, the action preserves Q10 and Q22 because it is independent of list rows, and timing is cheap now (01 is unsigned and Round B is not dispatched). If the owner wants the entry immune to a church-wide Activities block or prefers zero spec churn, choose **(A)** instead.

   💸 **Cost:** (A) low — no spec amendment or re-cut, sign `01-anonymous-main` as cut (`5 Event access` / `6 Exit`), but it leaves `Event access` outside the event domain the owner expects. (B) moderate — one USSD menu/spec amendment, a re-cut `01` back to `5 Exit` (matching the built machine, not the stale old `9 Exit` drawing), Activities-root budget/guard tests at 182/120, nav-target changes and simulator/README updates; no engine/API change; a church-wide Activities block needs an exemption if reachability must survive it. (C) high and unsafe — would require listing restricted occurrences (A-4 breach) or accepting an unreachable code entry.

---

2. ❓ **Q2 - If moved into Activities, how does navigation, Back and the verified session behave?** Under option (B): the caller reaches the code prompt by `3 Activities` → `7 Event access` → `access.code` (or `access.event` directly when the session is already verified for a live code, after the Q8/Q14 live re-check). Recommended targets: `9 Back` on `access.code` returns to the **anonymous Activities root**; `9 Back` on `access.event` returns to the **anonymous Activities root**; `9 Back` on `access.activities` / `access.media` stays `access.event`; `00 Main` returns to the anonymous main menu everywhere. `Event access` stays always shown on the Activities root regardless of events or codes (no existence lookup, Q22), and the verified state stays session-only in `ussd_sessions.context` (new call re-prompts, same-session re-entry opens `access.event` directly). Alternatively, if the owner wants `9 Back` on `access.event` to go to the main menu while `access.code` goes to Activities, that mixed target is possible but needs explicit copy/tests.

   ➡️ Recommendation: yes — natural one-level back: `access.code` and `access.event` both return to the anonymous Activities root on `9 Back`; `access.activities`/`access.media` back to `access.event`; `00 Main` to main everywhere; keep the entry always shown and the verified state session-only with direct hub re-entry.

   💸 **Cost:** low-to-moderate — dispatch/back-state wiring, `screenOrigin`/parent state for `access.code`, USSD tests for both budgets, and simulator/README text changes. The signed `63`-`67` drawings all print generic `9 Back` / `00 Main`, so their pixels do not change; only the README/spec statement of the Back target changes. If the entry stays top-level (A), this question is moot and the approved behaviour stands (`9 Back` to main, `access.event` `9 Back` to main).

---

3. ❓ **Q3 - What USSD spec, glossary, state/registry, budget and mock consequences follow from moving it into Activities?** Under option (B):
   - **USSD spec:** anonymous main menu returns to `1 Register / 2 Offerings / 3 Activities / 4 Attendance / 5 Exit` (Exit `5`, not the stale drawn `9`); menu tree, navigation-keys section and the verified-anonymous-access block record `Event access` as a fixed action on the anonymous Activities root; the `access.*` four-state host sub-flow, `prompt.event_code`, `access.empty`, `access.link_fallback` and reuse of `menu.activities` / `activities.media*` / error keys are unchanged; `access.code`'s parent becomes the Activities root; the sentence "anonymous Activities list/detail still shows ... no code entry" must become "no per-event Media action, sub-activity schedule or code entry on the event list/detail; a fixed `7 Event access` action on the Activities root is the only code entry".
   - **Glossary/keys:** reuse `menu.event_access` as the action label; no new glossary key; if the action must differ at the 120 budget, use the existing short form `Event access`.
   - **State registry/guard:** no new states, no new `pageSize` key (verified lists keep reusing `media`; Activities keeps `events`); the screen guard must cover the anonymous Activities root with the added action at 182/120 for populated (3/2 rows, `0 More`, `8 A date`), zero-today (`1 View`, `2 This week`, `8 A date`), week and date views; arithmetic suggests ~137/182 and ~102/120, but `fittedScreen` never drops actions so the guard must prove it.
   - **Mocks:** re-cut `01-anonymous-main` to `1 Register / 2 Offerings / 3 Activities / 4 Attendance / 5 Exit` (and fix the old stale `9 Exit`); update `mockups/ussd/simulator.html`, `capture.mjs`, `README.md` and `history.json` so `7 Event access` opens `access.code`/`access.event` and `3` stays Activities; `63`-`67` do not need a visual re-cut (same drawn `9 Back` / `00 Main`) but their README description ("reached by the anonymous `5 Event access`", "`9 Back` to the anonymous menu") and simulator key routing must change; the mock folder is `C:\Users\skwar\AppData\Local\Temp\opencode\wt-verify-mocks\mockups\ussd\`.

   ➡️ Recommendation: yes — adopt the USSD spec/menu-tree/glossary adjustments, reuse `menu.event_access`, add no new state or pageSize key, guard the Activities root with the action at both budgets, re-cut only `01` (plus README/simulator/history), and keep the signed `63`-`67` drawings with updated navigation text.

   💸 **Cost:** low-to-moderate — one mock re-cut (`01`, already unsigned), README/simulator/history edits, USSD spec/menu-tree/glossary/testing edits and guard tests on the Activities root; no new USSD states, glossary keys, pageSize keys, engine or API work. If the owner keeps top-level (A): no edits beyond signing `01` as cut.

---

4. ❓ **Q4 - What spec review, approval and Round B consequences follow, and should the approved package be amended for this?** Moving the entry reopens the approved Q2 ("one top-level anonymous `Event access` entry"), Q20 (USSD copy/states/glossary) and Q22 (`Event access` always shown, top-level) wording, plus the cross-spec amendment #2 to `member-registrations-ussd.md` (menu tree, navigation keys, verified block, Testing Decisions) and related Q10/Q12 sentences in the standalone spec. Event-audience A-4, occurrence-media, API, the backlog, and the merged Round A engine (`bdeefe47`) are unchanged (the code/eligibility grant is the same; only the USSD doorway moves). Per AGENTS §2 the amended package needs a fresh §2 review (`reviewer-pro`) and explicit owner re-approval before Round B dispatches; the owner-named Round B gate `auth/security/visibility` stays as named. Because the mock round in `wt-verify-mocks` is still open and `01` is unsigned, the mock round re-cuts `01` before owner signature, then protected-writer updates the catalogue and §10a reviews it; `63`-`67` remain signed. Round B then builds the Activities-root action, back targets, guard/tests and USSD spec text; the portal half of Round B is unchanged.

   ➡️ Recommendation: yes — amend the approved spec package (Q2/Q20/Q22 + USSD amendment), run §2 review and obtain explicit owner re-approval before Round B; keep Round A untouched; re-cut `01` in the open mock round before signature and keep `63`-`67` signed.

   💸 **Cost:** moderate process cost — one spec-amendment/review/re-approval cycle, one mock re-cut and catalogue/§10a update, and a small Round B USSD scope delta; Round B has not dispatched so there is no code rework, and Round A/API/portal are untouched. If the owner keeps top-level (A), there is no amendment, review or re-cut: sign `01` and proceed to Round B.

---

5. ❓ **Q5 - Does `Activities` need renaming to `Events`, or only clarification, and which seat recommendation stands?** The owner's "activities refers to events, right?" is correct for the menu: top-level `3 Activities` (`menu.activities`, screens `activities.*`, mocks `08`/`09`/`10`) is the event/occurrence list. But in the verified flow owner Q1 settled "activities" as occurrence sub-activities, so `access.event` shows `1 Activities` and `access.activities` is headed `Activities` (`member-registrations-verified-anonymous-access.md:48-51, 216-223, 267-273`). Options:
   - **Keep both labels as approved** (menu `Activities` = events; verified `1 Activities` = sub-activities) and record the distinction in the glossary/spec; no rename.
   - **Rename only the verified sub-activity label/head** (e.g. `Sub-activities`) — new glossary key, changes Q1/Q23 wording, USSD spec, mocks `64`/`65`/`65b` and tests; resolves the in-flow ambiguity but reopens approved naming.
   - **Rename top-level/member `Activities` to `Events` everywhere** — matches "activities = events" but conflicts with Q1's approved vocabulary, changes the member menu (`02`/`03`), feature-block screen registry/portal admin (`activities.*` keys), glossary, many signed mocks and tests; high churn and outside this question's scope.

   ➡️ Recommendation: keep both labels as approved and do not rename in this round; record the distinction that the menu `Activities` is the event list while the verified flow's `1 Activities` is the occurrence sub-activity list (Q1/Q23), and backlog any rename. Combined with Q1, the seat recommends **(B)** — `Event access` as a fixed, always-shown `7 Event access` action on the anonymous Activities root — unless the owner values immunity to an Activities block or zero spec churn more, in which case keep **(A)** top-level.

   💸 **Cost:** keeping labels costs only a clarifying sentence in the spec/glossary. Renaming only the verified label touches Q1/Q23, glossary, USSD spec, mocks `64`/`65`/`65b`, simulator and tests (moderate, and reopens an approved owner answer). Renaming `Activities` to `Events` everywhere touches the member and anonymous menus, block registry/portal, glossary, many signed drawings and tests (high, multi-round risk) and is not needed to place `Event access`.

### Not in this round's frontier

These hang off the owner's answers and are deferred, not guessed: the exact key label/digit if option (B) adopts a different label than `7 Event access`; whether anonymous Activities is exempted from church-wide feature blocks if the entry is nested; the exact copy/glossary wording for any renamed verified sub-activity label (Q5); and the exact re-cut capture hash of `01` after the mock round regenerates it. No code, spec, mock, catalogue, migration, commit or git write is authorised by this round.

## Owner answers (2026-12-25)

Owner answers to the menu-placement frontier (recorded verbatim where quoted):

- **Q1 = A:** keep `Event access` on the **main menu** (owner: "Q2: that makes 'event access' a main menu action on ussd. keep it on main menu"). The anonymous main menu stays `1 Register / 2 Offerings / 3 Events / 4 Attendance / 5 Event access / 6 Exit`; Back targets remain the main menu as approved.
- **Q2:** main-menu placement; the recommended nav/back model under A stands (`9 Back` on `access.code`/`access.event` to main; verified lists back to hub; `00 Main` everywhere). The owner also asked whether the user knows which event the code is for; the verified hub and lists show event name + date/time (venue at 182) and media title/type/link; the prompt before code entry cannot show an event name without leaking existence (Q22).
- **Q3/Q4 = yes:** USSD spec/glossary/guard/mocks adjustments (minus the Activities-root move) and fresh §2 review + owner re-approval before Round B; Round A unchanged.
- **Q5 = rename top-level label `Activities` to `Events`** in both anonymous and member menus; internal `activities.*` keys/state/screen/block keys stay unchanged; portal feature-block label becomes `Events`; verified `1 Activities` sub-activity label stays `Activities` via new glossary key `access.activities`.

Related mock-review answer (portal state `56`, 2026-12-25): the owner chose partial code visibility `48***1` with `*` mask ("take (a) as recommended") plus explaining redemptions as successful code entries (repeat sessions count again, not unique people); implemented by spec amendment as nullable `code_hint` / `codeHint` `NN***N` (migration `0052`), full plaintext still show-once only, pre-existing rows `******`. Mock recuts for 54/56 and USSD `01`/member menu labels follow the amended spec approval.

## Plan

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1214 (off-peak) - skill: grill-me

Goal: put the owner's `Event access` placement question and the whole frontier of its consequences to the owner in one numbered round, with a recommendation and cost per question, so the owner can settle placement and the follow-on spec, navigation, mock, budget and process changes.

Scope: documents only — this round writes `documents/rounds/verified-anonymous-menu-grill.md` and nothing else. No edit to the approved specs, `mockups/`, `src/`, `tests/`, `ui/`, catalogues, protected files or git state by the seat. Any owner answer reopens the approved package for amendment, §2 review, explicit re-approval, mock re-cut/signature and Round B dispatch only after the owner decides.

Expected files: `documents/rounds/verified-anonymous-menu-grill.md`.

Acceptance criteria:

1. The frontier is one numbered round covering placement (top-level vs Activities root action vs event detail), navigation/back/session behaviour, USSD spec/glossary/states/budgets/mocks consequences, spec/process/Round B consequences, and naming alternatives.
2. Every question carries a recommendation and a cost rooted in a spec clause, code fact or mock fact; nothing is settled on the owner's behalf; the owner's question is recorded verbatim.
3. The seat writes only this document; approved specs, source, tests, mocks, catalogues and protected files are untouched; no git write is run.
4. The verification section carries a real `gate-run` signature line from `node scripts/verify.mjs docs` in this worktree.
5. `node scripts/check-round.mjs --files documents/rounds/verified-anonymous-menu-grill.md` passes.

## Verification

Run in this worktree (`chore/verified-anonymous-menu-grill`, base `bdeefe47`):

| Gate        | Command                                  | Result |
| ----------- | ---------------------------------------- | ------ |
| skill       | `node scripts/verify.mjs docs`           | PASS   |
| check-round | `node scripts/verify.mjs docs`           | PASS   |
| format      | `node scripts/verify.mjs docs`           | PASS   |
| meta        | `node scripts/verify.mjs docs`           | PASS   |
| check-round | `node scripts/check-round.mjs --files …` | PASS   |

gate-run 2026-12-25T21:34:59.309Z profile=docs steps=4/4 lines=4 bytes=741

## Acceptance

| Criterion | Met | Evidence                                                   | Verdict                 |
| --------- | --- | ---------------------------------------------------------- | ----------------------- |
| AC1       | yes | `## Grill`, Q1-Q5; `## Context`; `## Owner answers`        | ANSWERED 2026-12-25     |
| AC2       | yes | every Q has Recommendation + Cost; verbatim trigger quoted | ANSWERED 2026-12-25     |
| AC3       | yes | only this round doc written; no edits to other files       | ACCEPTED (scope)        |
| AC4       | yes | real `gate-run` line above                                 | ACCEPTED (verification) |
| AC5       | yes | `check-round --files` passes                               | ACCEPTED (gate)         |

The frontier is open. After the owner answers, the next steps are amending the approved spec package and cross-spec amendments (if moved), §2 review and explicit owner re-approval, mock re-cut/signature for `01` and catalogue/§10a update, then Round B dispatch under the owner-named `auth/security/visibility` gate.

## Review

Seat: consistent - this is a spec/grill-only round: its Implementer row records the parent dispatch to the grill-flash seat, and no worker slice, spec change, code change, mock cut, catalogue entry or protected file is claimed; the Tier 2 review of any build follows the owner's answers, the amended package's §2 re-approval and the signed mocks.

## Mock sign-off

This round writes no drawing itself. The drawings the frontier rests on live in the mock worktree folder `C:\Users\skwar\AppData\Local\Temp\opencode\wt-verify-mocks\mockups\ussd\` and are named here as evidence; `01-anonymous-main.png` is **pending owner signature** for this question, and the protected catalogue update for the new states is the pending protected-writer/§10a step of the mock round. Hashes are the files on disk in `wt-verify-mocks` (this worktree at base `bdeefe47` still carries only the old `01` and no `63`-`67`).

| Surface                                   | Mock                                          | Capture                       | sha256                                                             | Signer  | Date         | Verdict                 |
| ----------------------------------------- | --------------------------------------------- | ----------------------------- | ------------------------------------------------------------------ | ------- | ------------ | ----------------------- |
| Anonymous USSD main menu (new cut)        | `mockups/ussd/01-anonymous-main.png`          | n/a - no UI baseline for USSD | `a2aa0b95962f330072a3ca7f6a20cfff3ea0cb3970e2ca460c844c9497b83bd8` | pending | -            | unsigned - pending      |
| Anonymous USSD main menu (old, in base)   | `mockups/ussd/01-anonymous-main.png`          | n/a - no UI baseline for USSD | `48ecb8ccfc1f9462bbb4710e25080c4ff9fdd78ba8345197548c801bac664820` | owner   | `2026-12-13` | signed (stale `9 Exit`) |
| USSD code prompt `access.code`            | `mockups/ussd/63-access-code.png`             | n/a - no UI baseline for USSD | `4af8e320819549123507e4255fbde4a8a75e6a004eb28fa0d6f1154f3999f872` | owner   | `2026-12-25` | signed                  |
| USSD verified hub `access.event`          | `mockups/ussd/64-access-event.png`            | n/a - no UI baseline for USSD | `b6c076dac4a3e59a21fe614095c9c4b0814410ea2dfe958c89da861e717701b8` | owner   | `2026-12-25` | signed                  |
| USSD sub-activity list (182)              | `mockups/ussd/65-access-activities.png`       | n/a - no UI baseline for USSD | `ae5c98fcd0b1a8c614759e37e037bb81b5d28c394449761e510fff0cc8c34adc` | owner   | `2026-12-25` | signed                  |
| USSD sub-activity list (Nalo 120)         | `mockups/ussd/65b-access-activities-nalo.png` | n/a - no UI baseline for USSD | `4e0f4750c88f3da4594a49d8a28f6f401c5f833c7cd57babf12f9c90d0243f6a` | owner   | `2026-12-25` | signed                  |
| USSD verified media list (182)            | `mockups/ussd/66-access-media.png`            | n/a - no UI baseline for USSD | `4ed81460392e3d1afc00da466b378883321f644ef9e7103a45b8b6deb1463fe4` | owner   | `2026-12-25` | signed                  |
| USSD verified media list (Nalo 120)       | `mockups/ussd/66b-access-media-nalo.png`      | n/a - no UI baseline for USSD | `64dbea2bb45d513fde27226d6d32ff7c2e5ae2437ffda7f894ea1a1bb2265488` | owner   | `2026-12-25` | signed                  |
| USSD verified empty hub                   | `mockups/ussd/67-access-empty.png`            | n/a - no UI baseline for USSD | `af85f27de9e21e354404c1ed83ff0f1583907374fd7cfbd12b1d14af0aacb726` | owner   | `2026-12-25` | signed                  |
| USSD member media list (reference parity) | `mockups/ussd/10c-activities-media.png`       | n/a - no UI baseline for USSD | `0d221a66760c9badd1f86fc4f8644a0fed764d534b6ae1e0755fc53527cb63dc` | owner   | `2026-12-25` | signed                  |

Mock coverage: claimed 3 · e2e-only 1 · deferred 0 · prose 2 (ussd set per `verified-anonymous-access-grill`; no catalogue claim is made by this grill round; the mock round's protected-writer update and §10a review for the new/re-cut USSD states are pending).

## Mock parity

n/a - no mock compared; this round changes no surface and writes no drawing.

## Deviations

- Tier 2 parent-authored: this is a grill-round document only; the `grill-flash` seat wrote the frontier and the parent integrates it after the owner answers, with no worker slice authorised by this grill and no spec, source, test, mock, catalogue or protected file touched.
- Base row names `bdeefe47` per the brief; no git verb was run by this seat. The mock worktree `wt-verify-mocks` (uncommitted cuts `01` and `63`-`67`, README/simulator/history) was read only.
- The docs gate was run in this worktree before and after this document was written; the posted signature line is from the green run (`skill`, `check-round`, `format`, `meta` all PASS). `check-round --files` on this document was run separately and passed.
