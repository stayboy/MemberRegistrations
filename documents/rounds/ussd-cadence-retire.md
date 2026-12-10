# Round — ussd-cadence-retire

|                        |                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                                            |
| Tier                   | 2                                                                                                 |
| Mode                   | `attended`                                                                                        |
| Base                   | `5a1bf0b`                                                                                         |
| Review rounds          | 4                                                                                                 |
| Gate runs in parent    | 3                                                                                                 |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-6, N-10, N-11) and `...-ussd.md` |
| Workers                | `single`                                                                                          |
| Implementer            | `worker ollama-cloud/deepseek-v4.1-flash:1017 (state removal, glossary, tests, mock re-cut)`      |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                 |

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate probed                                             | Basis                                                       |
| ---------------- | -------------- | ------ | ------------------ | ------------------------------------------------------------ | ----------------------------------------------------------- |
| grill-flash      | `2026-12-10`   | out    | `grill-flash`      | `ollama-cloud/deepseek-v4.1-flash:1017` — answered the round | outside-window first rung; the round proves the load        |
| worker-flash     | `2026-12-10`   | out    | `worker-flash`     | `ollama-cloud/deepseek-v4.1-flash:1017` — dispatched         | outside-window first rung; this dispatch is the day's probe |
| reviewer-pro     | `2026-12-10`   | out    | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813` — dispatched             | outside-window first rung (section 10a)                     |
| protected-writer | `2026-12-10`   | out    | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` — dispatched         | the catalogue is protected (section 10a)                    |

## Grill

Grill seat: `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out) - skill: `grill-me` (the wrapper calls `grilling`; the seat quoted the wrapper body before writing the round).

The owner's critique: "screen has no relationship to event and likely to force members blocking or unmuting more than
necessary, and create more support issues than necessary." They answered **yes** to every question on 2026-12-10.

1. **The handset keeps no global alert setting.** Remove `1 Cadence` from `8 Alert settings`; the screen reads
   `1 Muted items`, `2 Blocked channels` at 182 and `1 Muted`, `2 Blocked` at 120, and the numbering closes up.
   _Recommendation: yes._ Cost: both settings frames re-cut, the picker gone, the only kind control the contextual
   mute. **Settled: yes.**

2. **The stored field survives; no screen shows it.** (a) Keep `cadence` in `member_notification_settings` and the
   unit-5 contract, surface it nowhere; (b) officer-only, the same blunt control behind a login; (c) remove it from the
   `PUT` body and `MemberNotificationSettings` and drop the cadence-only table — a migration and a wire change. (a) is
   chosen; no member-facing name now, and a future control names the act, not a "level".
   _Recommendation: (a)._ Cost: a write route with no UI caller and a value always `all`; only the spec prose (AC-55
   and N-10) says the drawer shows mutes and blocks, and nothing in the route or the contract moves.
   **Settled: yes, (a).**

3. **Stories 28 and 29 retire; no new member story now.** Retire both in place, keep their numbers, reword 30's
   "whatever my cadence" to "whatever I muted"; do not build a per-event kind filter here (a kinds column, a wire
   change and a migration are a hard gate of their own); backlog it.
   _Recommendation: yes._ Cost: the persona has no direct answer; a member mutes the event and loses its start,
   relying on the inbox. **Settled: yes.**

4. **The merged work retires at the USSD layer only.** Remove the `notifications.cadence` state, renderer, handler,
   parent, `UssdContext.cadence`, `notificationSetCadence` from the deps and `services.ts`, the four glossary keys and
   their spec rows, and the two fixtures; rewrite the settings API test. Keep `setCadence`, the `PUT` route, the
   cadence engine (N-6, AC-4/5) and `cadence_filtered`.
   _Recommendation: yes._ Cost: one state, one method, one context field and four keys deleted; the write path stays
   tested but unreached by any screen. **Settled: yes.**

5. **Mocks and catalogue.** Retire `60` per the mock-build skill (remove the state and `UN-N11-CADENCE` in one edit,
   reason in `history.json`, prune the PNG); re-cut `55`/`55b` without row 1; update `UN-20-SETTINGS` and
   `UN-20-SETTINGS-NALO` to the amended AC-20. Protected pass; AC-31 unchanged.
   _Recommendation: yes._ Cost: one state retired, two frames re-cut, three claim edits, one history note, one
   protected pass. **Settled: yes.**

6. **A small standalone round before unit 7, Tier 2.** Gates: `verify`, the code review, the §2 spec review, the
   protected-doc review, the PR checks; `smoke` not required (no migration, auth or wire change).
   _Recommendation: yes._ Cost: one extra round and PR before unit 7. **Settled: yes.**

7. **The spec edits, the review and the owner's re-approval.** N-11's settings sentence, N-10's Settings bullet, the
   Vocabulary's "Cadence" and "Alert settings", N-6, FR-26, AC-20, AC-55, stories 28/29 retired and 30 reworded, plus
   change-log lines in both specs; then a separate higher-model review and an explicit re-approval before code.
   _Recommendation: yes._ Cost: two spec files, one review, one approval; no migration, no schema change.
   **Settled: yes.**

8. **Backlog and unit 7's scope.** One backlog row, "Which alerts for this event" (needs a kinds column, a wire change
   and a migration; the replacement for the global control). No "cadence has no portal entry" row — under Q2(a) that
   is intended. Unit 7's plan records that Mutes & blocks and the drawer show mutes and blocks only.
   _Recommendation: yes._ Cost: one backlog row and one plan line. **Settled: yes.**

## Plan

**Goal.** Remove the global cadence picker from the handset, keep the engine's vocabulary and the stored field with no
member surface, retire `60`, and re-cut the settings frames — because a register-wide kind filter has no event
context and pushes members into mutes and blocks.

**Scope.**

- `src/ussd/machine.ts`: drop the `notifications.cadence` state, renderer, handler, parent and `UssdContext.cadence`;
  the settings screen reads two entries.
- `src/ussd/services.ts`: drop `notificationSetCadence` from the deps (create-app wires the whole repository and does not change).
- `src/ussd/glossary.ts`: drop `notifications.cadence` and `cadence_all|essential|minimal`.
- Tests: the API settings test and the unit fixtures; the budget/glossary property tests pick the change up.
- The mocks: retire `60`, re-cut `55`/`55b`; the protected catalogue (state and claim removed, two claims updated).
- The specs (already amended in this round's open commit) and the backlog row.

**Expected files.** `src/ussd/machine.ts`, `src/ussd/services.ts`, `src/ussd/glossary.ts`,
`tests/api/ussd-notifications.test.ts`, `tests/helpers/ussd-context.ts`, `tests/unit/ussd-glossary.test.ts`,
`documents/mock-claims/ussd.json`, `documents/agents/protected-doc-reviews.json`, `documents/backlog.md`,
`documents/specs/member-registrations-ussd.md`,
`documents/specs/member-registrations-event-notifications.md`, and the git-ignored `mockups/ussd/`.

**Acceptance criteria.**

1. The handset's `8 Alert settings` lists `1 Muted items` and `2 Blocked channels` (short forms at 120), with no
   cadence row or picker; the state, renderer, handler and parent are gone.
2. `setCadence` remains on the repository and the `PUT` route, with no USSD caller; `member_notification_settings` and
   the contract are unchanged; the cadence engine and `cadence_filtered` are unchanged.
3. The glossary has no `notifications.cadence` or `cadence_*` key; every remaining state renders within its budget.
4. Tests: the settings walk asserts the two entries, no picker; the fixtures no longer set a cadence; the API file's
   cadence DB/audit assertions are removed; the property tests pass at 182 and 120.
5. `60-cadence.png` is retired (state and claim removed, reason in `history.json`, the PNG pruned); `55`/`55b` are
   re-cut without row 1; `UN-20-SETTINGS`/`UN-20-SETTINGS-NALO` quote the amended AC-20; AC-31 unchanged; the record
   hash re-recorded.
6. The backlog row "Which alerts for this event" exists; unit 7's plan records the shrunken scope (done when unit 7
   opens).
7. No migration, no schema change, no `ui/src` change.
8. `npm run verify` with the pooled lane passes and the PR checks are green.

## Verification

| Gate        | Command                                     | Result |
| ----------- | ------------------------------------------- | ------ |
| verify:fast | `npm run verify:fast`                       | pass   |
| verify      | `npm run verify` (with `TEST_DATABASE_URL`) | pass   |

gate-run 2026-12-10T11:56:58.075Z profile=full steps=7/7 lines=7 bytes=967

Smoke on the same build: `smoke: PASS`. The `MemberNotificationSettings` payload still carries `cadence` (the contract is unchanged) and nothing on the handset renders it; the settings screen shows the short glossary forms (`Muted`/`Blocked`) at both budgets.

## Git writes

`git-seat-budget: 12` (this round `1 branch + 2 commits + 1 push + 1 pr + 1 merge = 6 of 12`).

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                                                                                             |
| ----- | -------- | ------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | n/a     | `feat/ussd-cadence-retire` from `main` (`5a1bf0b`), cut before the round doc — the owner's "yes" to Q6                                                                                             |
| 2     | `parent` | commit | n/a     | this round doc and the spec amendments; `fallbackReason`: rung 1's free agent is the replaced `opencode/deepseek-v4.1-flash-free` and rung 2 refused `shell-permission-denied` twice earlier today |
| 3     | `parent` | commit | n/a     | the implementation, mock re-cut and tests plus this round doc's close                                                                                                                              |
| 4     | `parent` | push   | n/a     | the branch with upstream                                                                                                                                                                           |
| 5     | `parent` | pr     | n/a     | one PR against `main`                                                                                                                                                                              |
| 6     | `parent` | merge  | n/a     | squash merge after the required checks and pull `main`                                                                                                                                             |

## Mock sign-off

| Surface            | Mock                                                                | Capture | sha256                 | Signer | Date | Verdict  |
| ------------------ | ------------------------------------------------------------------- | ------- | ---------------------- | ------ | ---- | -------- |
| ussd-notifications | `55-settings.png`, `55b-settings-nalo.png` (re-cut, no cadence row) | -       | recorded after the cut | -      | -    | `target` |
| ussd-notifications | `60-cadence.png` (retired)                                          | -       | -                      | -      | -    | retired  |

## Mock parity

| Claim                                      | Type | State   | Answer (max prob) | Threshold | Confirmed by | Disposition                                   |
| ------------------------------------------ | ---- | ------- | ----------------- | --------- | ------------ | --------------------------------------------- |
| The handset states have no parity baseline | -    | 55, 55b | -                 | -         | -            | never compared (the owner compares the build) |

## Acceptance

| Criterion                                                                                          | Met | Evidence                                                                                                | Verdict  |
| -------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------- | -------- |
| 1. Settings lists two entries; no cadence row, picker, state or handler                            | yes | `machine.ts` renderer/advance; `ussd-notifications.test.ts` two-entry walk                              | ACCEPTED |
| 2. `setCadence`, the `PUT` route, the table/contract/engine unchanged; no USSD caller              | yes | `notification-preferences.ts` `setCadence`; the `PUT` in `openapi.ts`; `services.ts` has no such method | ACCEPTED |
| 3. No cadence glossary key; every state renders within budget                                      | yes | `glossary.ts`; the budget/glossary property tests                                                       | ACCEPTED |
| 4. Tests: two-entry walk, no picker, cadence assertions gone                                       | yes | `ussd-notifications.test.ts`; `ussd-context.ts` fixtures                                                | ACCEPTED |
| 5. `60` retired; `55`/`55b` re-cut; claims re-quoted against AC-20; AC-31 untouched; hash recorded | yes | the catalogue and the protected record (`224b2ae6…`)                                                    | ACCEPTED |
| 6. The backlog row exists; unit 7 records the shrunken scope when it opens                         | yes | `backlog.md` "Which alerts for this event"                                                              | ACCEPTED |
| 7. No migration, schema or `ui/src` change                                                         | yes | the diff touches `src/ussd`, tests, the catalogue and the docs                                          | ACCEPTED |
| 8. `npm run verify` (pooled) passes and the PR checks are green                                    | yes | `gate-run 2026-12-10T11:56:58.075Z`; smoke on the same build                                            | ACCEPTED |
| ---------                                                                                          | --- | --------                                                                                                | -------  |

**Protected-text review (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT.** The catalogue edit was read against the amended AC-20, N-11 and the schema: both re-quotes occur verbatim, the three removal sites are the only ones needed, the prose-coverage and reverse AC-inventory checks hold, and no coverage becomes `signed`. The protected-writer seat wrote it and replaced the record entry (`sha256 224b2ae6…`, one entry per file).

**Code review (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`): Standards ACCEPT, Spec ACCEPT.** No P1, no P2; all seven testable criteria evidenced. Two nits recorded above: the round doc's Q1 loose restatement of the settings labels (the handset shows the short forms at both budgets) and the carried-but-unrendered `cadence` field.

## Review

**Plan review, round 1 (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`, outside the 12:00-18:00 window): REWORK.**

Seat: consistent

One P1: FR-51 still said the drawer shows the member's cadence, contradicting the amended AC-55, N-10 and the
Vocabulary; fixed, and FR-51 is named in the change log. P2s fixed: `create-app.ts` is out of the expected files (it
wires the whole repository), and the catalogue retirement names all three sites (state, claim, prose-row id). Nits:
the USSD changelog's unit-6 entry cross-references the retirement, and the route-description change is scoped to the
spec prose.

**Spec review, round 1 (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`): REWORK.** One P1: the block flow still said
"From `3 Blocked channels`" after the settings renumber (now `2`). One P2: the 2026-11-25 disposition row still had the
member opting out with `essential` (now marked historical and superseded). Two nits applied: the notifications change
log carries the same cross-note as the USSD one, and Q2's cost line now says nothing in the route or the contract
moves.

**Spec confirmation (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT.** No remaining P1 or P2; the Q2 wording
nit is applied.

## Deviations

- **The field stays with no surface** (Q2a): `cadence` remains in the table, the contract and the engine with no member
  screen; a future per-event kind control is backlogged rather than improvised here.
