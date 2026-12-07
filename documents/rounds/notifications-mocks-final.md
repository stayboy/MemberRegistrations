# Round — notifications-mocks-final

|                        |                                                                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                |
| Tier                   | 2                                                                                                                                                   |
| Mode                   | `attended`                                                                                                                                          |
| Base                   | `054d5a0`                                                                                                                                           |
| Review rounds          | 2                                                                                                                                                   |
| Gate runs in parent    | 0                                                                                                                                                   |
| Spec                   | `documents/specs/member-registrations-event-notifications.md`                                                                                       |
| Workers                | `single`                                                                                                                                            |
| Implementer            | `parent cline-pass/glm-5.3-flash (round doc, integration, git); worker ollama-cloud/deepseek-v4.1-flash:1017 (drawings, spec amendment, catalogue)` |
| Verbs this round needs | `commit, push, pr, merge`                                                                                                                           |

Branch: `feat/notifications-mocks-final`, cut by the parent from `main` at `054d5a0` (the
`notifications-mocks-about` squash merge, PR #284) — the git-executor ranking was exhausted earlier
today (rung 1 free usage limit, rung 2 shell-permission-denied, rung 3 openrouter auth) and the owner
picked parent-runs for the merge chain (2026-12-07); the branch cut continues under that decision.
Worker/protector seats per `documents/agents/seats.json`; the mock-builder ranking stands as-is
(owner, 2026-12-07 — "keep as-is" on the model question); the class is probed at its first dispatch.

`git-seat-budget: 1 branch (spent, parent) + 3 commits + 1 push + 1 pr + 1 merge — the arithmetic is documents/rounds/README.md's; the close chain (commit → push → PR → wait → squash → pull) runs on the owner's close verbs`

Verbs this round needs: `commit`, `push`, `pr`, `merge` (at close).

## Grill 3 — the owner's review batch (2026-12-07)

The owner reviewed the signed mocks ("review mockups for the final round") and issued nine items,
plus "follow repo instruction for cutting new mocks, making use of the archive folder". The
`grill-flash` seat (outside window, Mon 06:20 UTC) mapped the frontier against the drawings, the
spec and the catalogue and put fourteen questions; the owner answered: **Q9 modified, all others as
recommended.**

| Q   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `merge` the completed round first; the final round branches from the merged commit. **Executed:** PR #284 squash-merged as `054d5a0`.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 2   | **(c)** a numbered channel pager inside the Content step — one channel per page, state markers, the pane's `Next channel`; the three-step rail and the dialog foot stay authoritative. FR-83's panel sentence and the Q5 parenthetical are rewritten (the 2026-12-05 "no sub-steppers" reversal is recorded); `NTF-COMPOSER-CHANNELS`/`-PANEL` reworded.                                                                                                                                                                                                                                       |
| 3   | Previews **both**: on the reason editor's live steps (Reason shows SMS + Inbox, Email its card, WhatsApp its bubble, Review all four) and in the composer the actual render for the date — stacked beneath the fields, with a fixed labelled sample for the reason editor ("Sunday Service · Sun 29 Nov 2026 · 09:00–11:00 · Auditorium", a sample sentence, "Sample recipient"), writes nothing, no real member data. One AC-105 sentence pins it.                                                                                                                                            |
| 4   | **(a)** a sixth Notifications sub-nav item **Plans** (after Deliveries); the plan page stays an Events route; state `61`, one image, the empty state reviewed in code; no "back to Plans" link on the plan page. Spec: `N-12`/`FR-49`/`AC-71` five → six, a new FR/AC for the landing, and a new read `GET /v1/notification-plans` in the endpoint table.                                                                                                                                                                                                                                      |
| 5   | The landing's rows: one row per active event, left-joined to its plan ("Not revised" is real). Chips **All / In force / Not revised / Cancelled** holding "Search event"; columns **Event** (name + cycle/next occurrence), **Plan** (state chip + in-force/cancelled date), **Template** (frozen name · revision; "—" when not revised), **Next send** (date + kind; "—"), **Audience**; trailing kebab **Open plan / Open event**; no **New plan** verb (Revise makes it); panel meta "N of N in view · N sending"; counts add up.                                                           |
| 6   | A **Variables** tab inside the `Schedule & content` panel (the same tab strip as `28`'s Instances/Deliveries/Change notices); the rail loses Variables; Revisions and In force stay on the rail as disclosures, **collapsed by default**, headers carrying the counts ("Revisions · 4 · r8 draft", "In force · 4 plans · 3 at r7"); Matching events stays open.                                                                                                                                                                                                                                |
| 7   | **(a)** tab only — the tab is a reference, not a control; bodies keep typed `{{atoms}}` and validation refuses unknown names. No "Insert variable" control.                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 8   | **(i)** the slot wizard is three steps — Message (inherit/own) → Content (the channel tabs stay inside) → Preview (the slot's sample render); one wizard vocabulary with the composer and reason dialogs; the clicked channel is still where the dialog lands.                                                                                                                                                                                                                                                                                                                                 |
| 9   | `38` follows the landing pattern — chips **All 8 / Draft 2 / Ready 5 / Archived 1** + search in the panel head row; page head keeps only **New template**; kebab with **one menu drawn open on row 1** carrying **Edit + Archive** (an archived row: Edit only — no restore endpoint). **Owner modification:** the reference for landing-page grids is **`mockups/v2-shell/01-shell-expanded-light`** — menu items carry icons and the open menu shows underneath, as that drawing does; the icon-in-menu pattern is priced into `38` and, where their menus are touched, `50`/`24`/`43`/`61`. |
| 10  | `43`: **All 16 / Mutes 12 / Blocks 4** + "Search member no." into the panel head row as `50` does; the trailing inline **Unmute/Unblock** stays (one verb per row; no status column, no kebab).                                                                                                                                                                                                                                                                                                                                                                                                |
| 11  | `49`: a three-row textarea for the optional note, hint "Optional · up to 280 characters" (the API cap), no live counter; FR-90 gains 280 as a clarifying line (changelog only).                                                                                                                                                                                                                                                                                                                                                                                                                |
| 12  | `50`: the State column's chips take the set's tones — **Live green** (the `ok`/`current` tone), **Retired grey**; the rest of the page stays neutral. One signed void, re-sign.                                                                                                                                                                                                                                                                                                                                                                                                                |
| 13  | One spec pass covering items 2, 3, 4 (plus the 280 line) → one higher-model review → one owner approval → **one cut wave**.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 14  | The stale `01-events-list` pin (live v12 vs signed v15, the signed image absent) is **logged** — backlog row + round-doc note; the final round uses `50` and the v2-shell reference as the patterns.                                                                                                                                                                                                                                                                                                                                                                                           |

Facts the seat established that bind the wave:

- The wave re-cuts every Notifications mock (21 states) for the sixth sub-nav item, so **all fourteen
  owner signatures void** — `28`, `31`, `32`, `50`–`54`, `55`–`60` — plus the per-state voids below;
  the signature pass re-offers all fourteen. `38`, `39`, `40`, `43`, `49` are `target` and need
  sign-off.
- The editor is the backdrop of `29`, `40`, `42`, `46`–`48`: Q6 re-cuts eight target states; Q4(a)'s sixth sub-nav item re-cuts **all 21 Notifications mocks** (including `27`, `33`, `34`, `35`, `36`, which nothing else touches).
- There is no plans read: only `/v1/events/{eventId}/notification-plan` exists, and a plan row is created on the first revision write, so "Not revised" rows must come from events (Q5's left join).
- The suppression note is capped at 280 in code; FR-90 says only "optional short note" (Q11).
- `build-notifications.mjs` generates `27`–`49`; `50`–`60` are hand-authored HTML; every re-cut goes through `recordMock` (archive + `history.json`); the new state is v1.

Note (plan review, 2026-12-07): the seat's Q9 pricing named `24` among the menus picking up the icon pattern; `24` is `24-event-create-period-four-days`, an events-set mock this notifications wave does not touch. The icon-in-menu pattern applies to this round's landing grids — `38`, `43`, `61` — and `50`'s touched row menu. The correction is recorded here, not by rewriting the seat's round.

## Plan

The round is done when:

1. One spec amendment covers: FR-83's channel-pager rewrite (recording the Q5 reversal), the plans
   landing (six-item sub-nav in `N-12`/`FR-49`/`AC-71`, a new FR/AC for the landing, the
   `GET /v1/notification-plans` endpoint row), the AC-105 preview sentence (fixed labelled sample,
   writes nothing), and FR-90's 280-character clarifying line — changelog 2026-12-07 — written by the
   worker seat `deepseek-v4.1-flash:1017` (the owner's pen for the spec; the spec is not in the §10a
   protected set, so no hash-tripwire re-pin attaches to it).
2. The amendment passes the §2 higher-model review (`0813`) **and the owner explicitly approves it**
   before any
   capture of an affected state is the signed target.
3. `mockups/v2-shell/01-shell-expanded-light` governs the landing-grid pattern (search placement,
   row menu with icons, the open menu showing underneath) for `38`, `43`, `61` and the priced menu
   touch on `50`'s row menu.
4. `38` re-cut: chips + search in the panel head; kebab with the menu open on row 1 (Edit + Archive;
   archived row Edit only); state chips keep their tones.
5. `39` + `45`: Variables as a panel tab — the tab is a reference, **not a control** (Q7a: no
   "Insert variable" control anywhere); rail Revisions/In force collapsed by default with counts in
   the headers; the editor's backdrop states (`29`, `40`, `42`, `46`–`48`) re-cut consistently.
6. `40`, `46`–`48`: the three-step slot wizard (Message → Content → Preview) in the dialog-wizard
   pattern (left rail, vertical steps); `NTF-SLOT-CHOICE` stays true.
7. `43` re-cut: chips + search in the panel head; inline Unmute/Unblock stays.
8. `49` re-cut: three-row textarea with the 280 hint.
9. `50` re-cut: Live green / Retired grey status chips; signature voided, re-signed.
10. `51`–`54` re-cut: per-step preview samples beneath the fields, the fixed labelled reason sample;
    four signatures voided, re-signed.
11. `56`/`58` re-cut: the numbered channel pager with per-channel actual-render preview; two
    signatures voided, re-signed.
12. `61` new: the plans landing per Q4/Q5; its claims and story entered in the catalogue through
    `protected-writer`.
13. The sixth sub-nav item lands in every Notifications mock (21 states), each through the archive.
14. Every re-cut archives the superseded PNG to `mockups/_archive/notifications/` and appends
    `{version, at, sha256, change}` to `history.json`; one live image per state.
15. `shell-check` passes for the set; the `mock-claims` guard passes; each catalogue pass goes
    through `protected-writer` + the `0813` §10a round.
16. `verify:fast` is 4/4 at close, and one signature pass re-offers every voided signature — all
    fourteen signed notification states — to the owner.
17. The stale `01-events-list` pin (Q14) is logged: a `documents/backlog.md` row and this round-doc
    note exist.

## Verification

gate-run 2026-12-07T07:21:04.491Z profile=fast steps=4/4 lines=4 bytes=702

At open: a clean-tree gate on the round-doc commit only — 4/4.

## Git writes

`git-seat-budget: 1 branch + 1 merge` (declared above).

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                   |
| ----- | -------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1     | `parent` | branch | open    | cut `feat/notifications-mocks-final` from `054d5a0`; git-executor ranking exhausted 2026-12-07, owner picked parent-runs |

## Acceptance

Filled against the Plan's criteria as they are met.

## Review

Plan review, round 1 (2026-12-07, `0813`): **REWORK**, `Seat: consistent`. One P1 — Q14's backlog row
was absent from the criteria (silent descope); fixed by writing the `documents/backlog.md` row now and
adding criterion 17. Three P2s — the spec leg was mislabelled `protected-writer`/§10a when the spec is
not in the protected set (it is the §2 higher-model flow; criteria 1–2 corrected to the worker pen +
§2 review); the signature-void accounting under-counted (the sixth sub-nav re-cuts all 21 states, so
**fourteen** signatures void, not seven — facts and criterion 16 corrected); the git-seat-budget line
collapsed the close chain into "1 merge" against the README's arithmetic (now `1 branch + 3 commits +
1 push + 1 pr + 1 merge`). Two P3s — criterion 5 now carries Q7a's "no Insert-variable control"
negation; the seat's stray `24` reference is corrected in the note beside the Grill record.

Plan review, round 2 — confirmation (2026-12-07, `0813`): **ACCEPT**, `Seat: consistent` — all six
findings verified closed against the diff text with line-level evidence.

Seat: consistent

## Deviations

None yet.
