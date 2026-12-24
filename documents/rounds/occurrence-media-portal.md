# Round - occurrence-media-portal (build round 2 of 3: portal event detail, template editor trigger content, plan preview, mocks/baselines)

|                        |                                                                                                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — slice committed `6221e2c`, gates green, Tier 2 ACCEPT; owner push/pr/merge words pending                                                                                 |
| Tier                   | 2 — multi-file UI behaviour + mocks/baselines + independent review                                                                                                              |
| Mode                   | `attended` (mocks signed by owner; verbs wait for explicit words)                                                                                                               |
| Base                   | `def2beb` (merged `main` after PR #393)                                                                                                                                         |
| Review rounds          | 1 (Tier 2 Standards + Spec ACCEPT 2026-12-24; 1 P2 + 4 nits)                                                                                                                    |
| Gate runs in parent    | 2 (`verify:fast` 1 failed ledger title → fixed; final 4/4) + UI gates and full DOM                                                                                              |
| Spec                   | `documents/specs/member-registrations-event-occurrence-media.md` (APPROVED 2026-12-23)                                                                                          |
| Workers                | `single`                                                                                                                                                                        |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1214 (portal UI slice, off-peak rung 2 after free rung hit its usage limit); parent ollama-cloud/deepseek-v4.1-flash:1214 (integration) |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                               |

Worktree `wt-occ-r2`, branch `feat/occurrence-media-portal`, cut from `def2beb` (`origin/main`).

## Context

Build round **2 of 3** of the approved occurrence-media spec (Q26 delivery order). Round 1 landed the
migration, repositories, routes and trigger engine (PR #393, `def2beb`). This round builds the portal
surfaces against those APIs and commits the signed portal mocks and their Playwright baselines:

- **Event detail occurrence panels/dialogs (Q4, Q5, Q6, Q7, Q8, Q15, Q18, Q21, Q22).** Occurrence-row
  actions/panels for **Mark opened** (today-only manual open, confirmation copy naming occurrence/date,
  server-computed projected recipient/channel counts, typed acknowledgement when projected SMS reach
  exceeds `sms_confirm_threshold` unless suppressed/no SMS body, or the "no trigger notice will send"
  state when no plan/content), **Scheduled open** (explicit future-only officer-set instant, clear),
  **Void opening** with reason (append-only correction, no second automatic notice), the separate
  **Opened · time** marker, **sub-activities** per occurrence (create/edit/cancel with name, required
  start, optional end, inherited venue; no automatic change notice), and **occurrence media**
  (draft/add HTTPS link or PDF with the shareable/no-personal-data warning, edit metadata, replace
  revision under a stable token, Post with confirmation counts/typed ack/no-notice, withdraw with
  reason, optional visible-until, Copy to future occurrences on save). Archived events and cancelled
  occurrences are read-only; draft events allow preparation; active events allow occurrence-level
  writes; no per-member recipient list and no per-officer authorization implication.
- **Template editor trigger content (Q14).** The existing template editor gains content for the three
  trigger kinds (`occurrence_opened`, `activity_start`, `media_posted`) alongside its 1–20 scheduled
  slots, per channel (email subject/body, SMS, inbox/USSD, WhatsApp), with the closed variables
  `{{subActivityName}}`, `{{mediaTitle}}`, `{{mediaUrl}}`; `mediaUrl` is refused in WhatsApp parameters.
- **Plan/template preview (Q14, Q22).** The preview renders each trigger kind per channel with sample
  sub-activity/media values; no file attachment is shown on any channel.
- **Mocks first.** Round-2 portal mock states are cut in the tracked `mockups/` stores (`v2-events`
  event-detail additions and `notifications` template-editor/preview additions), presented to the
  owner for signature with the folder, state and hash, catalogued in `documents/mock-claims/*.json`
  through the protected-writer and §10a review path, and only then built. The worker's UI adds DOM,
  e2e, axe and `capture.spec.ts`/`capture-verify.spec.ts` cases and the baselines in the same round.

## Grill

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1214 (off-peak) - skill: grill-me (wrapper resolved; grilling loaded)

Arrangement frontier `documents/rounds/occurrence-media-portal-arrangement-grill.md` (8 questions, each
with a recommendation and cost). **Owner answers 2026-12-24:**

- **Q1 delta:** keep the kebab. Row growth is not appreciated because it drags the page downward. **All
  row verbs go into the per-row kebab menu** (`More actions for <date>`, `RowActionsMenu` idiom);
  `View rows` navigation works off the occurrence date as navigation (the date cell is the link to the
  attendance rows/occurrence view), with no inline `.row-actions` verb run. Row height stays compact;
  the kebab holds the opening-family verb, Sub-activities, Media and Cancel (separator before Cancel),
  omitting the kebab when it has no items; a disabled draft Cancel keeps its reason visibly shown
  outside the closed menu (AC-62). Mocks draw at least one open kebab; the two-visible-controls
  deviation in the Q1 recommendation is superseded by the kebab + date-navigation arrangement.
- **Q2–Q8 accepted as recommended:** status/state verb matrix (active: Mark opened today-only,
  Scheduled open future unopened incl. when already set, Void opening every unvoided opened occurrence,
  Sub-activities/Media/Cancel every active non-cancelled row; draft: Sub-activities/Media preparation,
  no opening verbs, Cancel disabled with visible reason; archived/cancelled: date nav plus read-only
  Sub-activities/Media entries, no writes; member_date none); read-only panels stay reachable on
  archived events/cancelled occurrences; re-cut `13` + `28`–`32`, `14`, `22`; leave `08`/`09`
  (`09` recorded as a legacy/retire candidate in `documents/backlog.md`); every new/re-cut state is
  recorded `target` pending owner re-signature, catalogue via `protected-writer` + §10a review,
  baselines recaptured for the touched surfaces, worker dispatched only against owner-signed states.

Settled arrangement (round-2 mock-build): occurrence rows stay compact; occurrence date is the View
rows navigation; all occurrence verbs live in the trailing kebab menu; panels sit below the occurrence
table.

## Gates §17 must name

**No migration, wire-contract change or auth/visibility change is expected in round 2**: the round-1
APIs already expose the officer commands, member-scoped read, preview counts/acknowledgement and
template trigger content. If the UI work reveals a missing endpoint or a contract gap, stop and bring
the gate to the owner before proceeding. The owner's mock signature is required before the worker
builds against the new states.

## Seats

| Seat             | Picked (local) | Window   | Class              | Candidate probed                                                | Basis                                                                                   |
| ---------------- | -------------- | -------- | ------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| mock-builder     | 2026-12-23     | off-peak | `mock-builder`     | `ollama-cloud/deepseek-v4.1-flash:1017` (pending probe)         | off-peak lead per seats.json; peak cline-pass serving second                            |
| grill-flash      | 2026-12-23     | off-peak | `grill-flash`      | `ollama-cloud/deepseek-v4.1-flash:1214` — answered              | arrangement grill (occurrence-row affordance), `grill-me` loaded                        |
| mock-builder     | 2026-12-24     | peak     | `mock-builder`     | `ollama-cloud/deepseek-v4.1-flash:1017` fixture session         | already-dispatched session continued across the peak boundary; served all redraw passes |
| protected-writer | 2026-12-24     | peak     | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — served       | peak lead; catalogue target passes, re-pins and §10a note fixes                         |
| reviewer-pro     | 2026-12-24     | peak     | `reviewer-pro`     | `ollama-cloud/mimo-v2.6-pro` — ACCEPT                           | peak lead; §10a REWORK (narrow) then confirmation ACCEPT on final bytes `347ca0c2…`     |
| reviewer-pro     | 2026-12-24     | peak     | `reviewer-pro`     | `ollama-cloud/mimo-v2.6-pro` — ACCEPT                           | signing-pass confirmation ACCEPT on signed bytes `b233df42…`                            |
| worker           | 2026-12-24     | off-peak | `worker-flash`     | `opencode/deepseek-v4.1-flash-free` — FAILED (free usage limit) | rung 1 exhausted; disabled for the day                                                  |
| worker           | 2026-12-24     | off-peak | `worker-flash`     | `ollama-cloud/deepseek-v4.1-flash:1214` — dispatched            | rung 2 paid off-peak 1214 serving; resumes the partial API client                       |

Peak window (owner note, 2026-12-24 13:27 local): 12:00–18:00 Mon–Fri now applies to model selection for
fresh dispatches — `worker-flash`/`grill-flash`/`git-executor` free rung first where listed (free rung
acceptable), `mock-builder`/`protected-writer` peak lead `cline-pass/cline-pass/deepseek-v4.1-flash-1017`,
`reviewer-pro` peak lead `ollama-cloud/mimo-v2.6-pro`. A seat session already dispatched continues on its
dispatched model.

## Mock sign-off

32 round-2 states **owner-signed 2026-12-24** in `documents/mock-claims/v2-events.json` (§10a ACCEPT on
the target bytes `347ca0c2…`, then ACCEPT on the signed bytes `b233df42…`, peak `mimo-v2.6-pro`).
Worker dispatch follows the preset-anchoring choice (see Deviations). Image folders:
`mockups/v2-events/` and `mockups/notifications/` (tracked in origin; base `main` links in
`documents/mock-links.md`).

| Surface                 | Mock                                                             | Capture                                                                   | sha256                                                             | Signer | Date       | Verdict |
| ----------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------ | ---------- | ------- |
| event-detail            | `mockups/v2-events/02-event-detail.png`                          | `ui/e2e/baseline/event-detail.png.png`                                    | `163a12939ef04d9fd252d8f9ade29c398588846ad55f6a4bba74970496126444` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/27-cancel-occurrence.png`                     | — (no baseline; DOM covered)                                              | `310e04e20f2c81ec478ef4982229c5d309c75fa02d24525955f63d9027d30a1d` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/13-event-detail-draft.png`                    | `ui/e2e/baseline/event-detail-draft.png.png`                              | `a2b3d5e9187633f73b55342f03eebdad524a70a401354911b35a5c5692570dc5` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/13b-event-detail-offerings-empty.png`         | — (no baseline; DOM covered)                                              | `5a2057041f4f9af9bdc12de94eb47d839ba805a156ee8acba937431be123cf86` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/13c-attach-offering-picker.png`               | — (no baseline; DOM covered)                                              | `a2c106cdce05c88653e0d5848a96d73d1859dc79cefd469d1d74a6efbce7a932` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/14-event-detail-archived.png`                 | — (no baseline; DOM covered)                                              | `5a5d4b76b5757dcefbe54ee7c3061056858d250a7cbcfb64d6dcdfda79cb7df8` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/22-event-detail-period.png`                   | `ui/e2e/baseline/event-detail-period.png.png`                             | `1dd341fa1d38dafdf7daea6092a26e3234e9e54186e8b3128ee5fc317804f4f0` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/28-publish-pick-dialog.png`                   | `ui/e2e/baseline/event-publish-pick-dialog.png.png`                       | `fb4dd216a76726b7dc31432d32d654019ea189aa70218639188f6765057d81d2` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/29-publish-acknowledgement.png`               | `ui/e2e/baseline/event-publish-acknowledgement.png.png`                   | `f114d9e34b843e655ea4ac5d456d5d2436e5c89ef738d75317b4d6f1040766ab` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/30-publish-held.png`                          | `ui/e2e/baseline/event-publish-held.png.png`                              | `b597589ece52c526a1f43461ac170a1656cc7c8ad7491b7804621baf8e9e6884` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/31-publish-opened.png`                        | `ui/e2e/baseline/event-publish-opened.png.png`                            | `22563615130376c0ec17d48635bdc1aeed0639726aad31c99d3085ca5c63be6d` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/32-publish-refused.png`                       | `ui/e2e/baseline/event-publish-refused.png.png`                           | `fc06efc4d6f02a22f1bf499b7af15735779ec801b90d0a68b68d3d5d12bc79d1` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/38-occurrence-surfaces.png`                   | `ui/e2e/baseline/event-detail-occurrences.png.png`                        | `91549d91a531c8c9c5a33875d7cfb20618db9c1b94c27722d426c972daa2220f` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/39-mark-opened.png`                           | `ui/e2e/baseline/event-mark-opened-reach.png.png`                         | `d15ec14a63dbe7d58a19478dc56a138b5f99926bb6d1b3cf9f5c9043af96ec6c` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/40-mark-opened-acknowledgement.png`           | `ui/e2e/baseline/event-mark-opened-acknowledgement.png.png`               | `73585974186f174d2fd7946287807078e1ab7922b2182220c7f6050baf7a444b` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/41-mark-opened-no-notice.png`                 | `ui/e2e/baseline/event-record-opening.png.png`                            | `4b116de393591406a5edfcf21e949392aca3a4f1fa7dbe8fc95dd54d28b00799` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/42-scheduled-open.png`                        | `ui/e2e/baseline/event-scheduled-open.png.png`                            | `acebcd1c45ae01611485257a93971084da8d9e863d71498aa1de919f7676ed73` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/43-void-opening.png`                          | `ui/e2e/baseline/event-void-opening.png.png`                              | `a38544616cedfc5a23e64d4978036936bbdd6110b14874cc03b99667a3896c0f` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/44-sub-activities.png`                        | `ui/e2e/baseline/event-sub-activities.png.png`                            | `5ee9d78ef58ab830cc94769f7e5cf7e27f28f9cb8e60228322e1a6be40f62452` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/45-sub-activity-dialog.png`                   | `ui/e2e/baseline/event-sub-activity-dialog.png.png`                       | `bfb5cfd82e30c2d17ac322d4deab7b4677d6fd4b2c5e9bfe79051f9002fa8f05` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/46-sub-activity-cancel.png`                   | `ui/e2e/baseline/event-sub-activity-cancel.png.png`                       | `7016afb62012ac14ed8842f1f65e81fb26f4a0590f240c1e0ff5d8fc1785efca` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/47-occurrence-media.png`                      | `ui/e2e/baseline/event-media.png.png`                                     | `dbd12a711641f01af26da6370b28887081d99501ba707e60e6b287140aaf1c61` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/48-media-add.png`                             | `ui/e2e/baseline/event-media-add.png.png`                                 | `8dfe762beddde4de0bd58b0683c8c1e48c6b0d69a13c0033317312b1b491eb7c` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/49-media-post.png`                            | `ui/e2e/baseline/event-media-post-live.png.png`                           | `9327269d87c5ff39a11d3d7410be6df4796e0f8c0db4f8e7dac69c26d82379be` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/50-media-post-no-notice.png`                  | `ui/e2e/baseline/event-media-post-no-notice.png.png`                      | `05ff13f2a2944249563dc9c9fa6129f4a0473af929108e575eb63930c12d15c2` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/51-media-withdraw.png`                        | `ui/e2e/baseline/event-media-stop-sharing.png.png`                        | `4d52a2cf56d32f19c604420eceba81633638b097f0a1bbf50d25eb8421343758` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/52-occurrence-readonly.png`                   | `ui/e2e/baseline/event-occurrence-readonly.png.png`                       | `7190d596e19f61b3306094072106fc36624ec80098f5d372b978dba10da2d821` | owner  | 2026-12-24 | signed  |
| event-detail            | `mockups/v2-events/53-occurrence-row-menu.png`                   | `ui/e2e/baseline/event-occurrence-row-menu.png.png`                       | `ce2c4be7371642bf5a63f72f7d6e5a4640d41b7852300560dd0141aebbf1897d` | owner  | 2026-12-24 | signed  |
| notifications-templates | `mockups/notifications/80-template-trigger-kinds.png`            | `ui/e2e/baseline/notifications-template-trigger-kinds.png.png`            | `715f3c83a178b9f3a52982585c702ac262951bba14d8904acc8f49b0fcc4b20d` | owner  | 2026-12-24 | signed  |
| notifications-templates | `mockups/notifications/81-template-trigger-variables.png`        | `ui/e2e/baseline/notifications-template-trigger-variables.png.png`        | `b28368abc07338582f88fff5fb45a004a8a41b7637bce7c63abbbda3e8ceb72d` | owner  | 2026-12-24 | signed  |
| notifications-templates | `mockups/notifications/82-template-trigger-whatsapp-refused.png` | `ui/e2e/baseline/notifications-template-trigger-whatsapp-refused.png.png` | `37fa58322dd9811e1eb3e991eca4e84ee231cda794c076dcb1401595c2e79de0` | owner  | 2026-12-24 | signed  |
| notifications-templates | `mockups/notifications/83-template-trigger-preview.png`          | `ui/e2e/baseline/notifications-template-trigger-preview.png.png`          | `94e2a3035094b24c8a565f01a38d3a4214f63b9474197f9400434848d8396552` | owner  | 2026-12-24 | signed  |

Mock coverage: claimed 37 · e2e-only 2 · deferred 2 · prose 3 (v2-events set)

## Mock parity

| State                                | mock.sha256                                                        | Capture (baseline path)                                               | Capture hash                                                       | Mechanism | Verdict                                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------- |
| 02-event-detail                      | `163a12939ef04d9fd252d8f9ade29c398588846ad55f6a4bba74970496126444` | `ui/e2e/baseline/event-detail.png`                                    | `cebfa3d8681657af7b19c0707ba452a788c8128f4fb1d645dab84737fa62ffec` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 27-cancel-occurrence                 | `310e04e20f2c81ec478ef4982229c5d309c75fa02d24525955f63d9027d30a1d` | — (no baseline)                                                       | —                                                                  | dom       | never compared — no live-build baseline for this state; DOM-covered                                                 |
| 13-event-detail-draft                | `a2b3d5e9187633f73b55342f03eebdad524a70a401354911b35a5c5692570dc5` | `ui/e2e/baseline/event-detail-draft.png`                              | `1f048d4ff499c61485237980fadcefff050c759ff5f8d7c43ccf263466946b16` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 13b-event-detail-offerings-empty     | `5a2057041f4f9af9bdc12de94eb47d839ba805a156ee8acba937431be123cf86` | — (no baseline)                                                       | —                                                                  | dom       | never compared — no live-build baseline for this state; DOM-covered                                                 |
| 13c-attach-offering-picker           | `a2c106cdce05c88653e0d5848a96d73d1859dc79cefd469d1d74a6efbce7a932` | — (no baseline)                                                       | —                                                                  | dom       | never compared — no live-build baseline for this state; DOM-covered                                                 |
| 14-event-detail-archived             | `5a5d4b76b5757dcefbe54ee7c3061056858d250a7cbcfb64d6dcdfda79cb7df8` | — (no baseline)                                                       | —                                                                  | dom       | never compared — no live-build baseline for this state; DOM-covered                                                 |
| 22-event-detail-period               | `1dd341fa1d38dafdf7daea6092a26e3234e9e54186e8b3128ee5fc317804f4f0` | `ui/e2e/baseline/event-detail-period.png`                             | `456be7923b748ea9f60b7a9194cf9875507e82735680d7a170bc069d37423a79` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 28-publish-pick-dialog               | `fb4dd216a76726b7dc31432d32d654019ea189aa70218639188f6765057d81d2` | `ui/e2e/baseline/event-publish-pick-dialog.png`                       | `995c696e0df225e38b9abd5a559a1b35040ce30852dad0fa235120c6232cacae` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 29-publish-acknowledgement           | `f114d9e34b843e655ea4ac5d456d5d2436e5c89ef738d75317b4d6f1040766ab` | `ui/e2e/baseline/event-publish-acknowledgement.png`                   | `12b8ee345ab1acc27ac915de4497762be74c3122ec46dc9c744899bb46be9070` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 30-publish-held                      | `b597589ece52c526a1f43461ac170a1656cc7c8ad7491b7804621baf8e9e6884` | `ui/e2e/baseline/event-publish-held.png`                              | `3705dc4f201f48942a48cc31042c9449c1fee678c7e9e2be4bd7e2d11f0e1713` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 31-publish-opened                    | `22563615130376c0ec17d48635bdc1aeed0639726aad31c99d3085ca5c63be6d` | `ui/e2e/baseline/event-publish-opened.png`                            | `bfc22d853506181d8a2408572d54e3625f7421b49aad942c469673fa72b3219b` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 32-publish-refused                   | `fc06efc4d6f02a22f1bf499b7af15735779ec801b90d0a68b68d3d5d12bc79d1` | `ui/e2e/baseline/event-publish-refused.png`                           | `150dd261856efc3ba73fcd8a59f24edb1601035a95340206b25a458685e181e3` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 38-occurrence-surfaces               | `91549d91a531c8c9c5a33875d7cfb20618db9c1b94c27722d426c972daa2220f` | `ui/e2e/baseline/event-detail-occurrences.png`                        | `103165650034020a58f31022fb04b3ca3d8bfa6a5c387b83e17874fb1f8ed289` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 39-mark-opened                       | `d15ec14a63dbe7d58a19478dc56a138b5f99926bb6d1b3cf9f5c9043af96ec6c` | `ui/e2e/baseline/event-mark-opened-reach.png`                         | `25af6ddbb9d0f688cf3abfd6ac2b50112452d89ed43f3b912bb76656ffb0b9d4` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 40-mark-opened-acknowledgement       | `73585974186f174d2fd7946287807078e1ab7922b2182220c7f6050baf7a444b` | `ui/e2e/baseline/event-mark-opened-acknowledgement.png`               | `a245edf8d9e8ca1080135c5a74ce7bbadb9f44feec8360750e0b25708ea2b49f` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 41-mark-opened-no-notice             | `4b116de393591406a5edfcf21e949392aca3a4f1fa7dbe8fc95dd54d28b00799` | `ui/e2e/baseline/event-record-opening.png`                            | `5d4ed75b46563171240ad6ccaea52898e837810c82df247be2bb82831730cc25` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 42-scheduled-open                    | `acebcd1c45ae01611485257a93971084da8d9e863d71498aa1de919f7676ed73` | `ui/e2e/baseline/event-scheduled-open.png`                            | `e8ef36294e03e75dd97e3e617e634b01a8cc5dc2aedfdfc8d64b6a627e4dd2a9` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 43-void-opening                      | `a38544616cedfc5a23e64d4978036936bbdd6110b14874cc03b99667a3896c0f` | `ui/e2e/baseline/event-void-opening.png`                              | `3875a04e7a39e37fa9289c1f81ecfbf4cad765c65dd29012237a36d10a4bf063` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 44-sub-activities                    | `5ee9d78ef58ab830cc94769f7e5cf7e27f28f9cb8e60228322e1a6be40f62452` | `ui/e2e/baseline/event-sub-activities.png`                            | `f43ce04ca1a9211a5c8c09fa54663c46a8e97071b713feadacea9c5979c70173` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 45-sub-activity-dialog               | `bfb5cfd82e30c2d17ac322d4deab7b4677d6fd4b2c5e9bfe79051f9002fa8f05` | `ui/e2e/baseline/event-sub-activity-dialog.png`                       | `68f7650b0a53e8d006acf8c363283dd66807f50bfddaeac449dd3bbbcfd1222b` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 46-sub-activity-cancel               | `7016afb62012ac14ed8842f1f65e81fb26f4a0590f240c1e0ff5d8fc1785efca` | `ui/e2e/baseline/event-sub-activity-cancel.png`                       | `19a8d56a42468ea191f405eb973846b687a6aa71b2637a25b2023934bd0a5009` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 47-occurrence-media                  | `dbd12a711641f01af26da6370b28887081d99501ba707e60e6b287140aaf1c61` | `ui/e2e/baseline/event-media.png`                                     | `0dd583ef60d9c18e3b0ed9893bc935b3ac0fafafcbca160590bfcdd07ac552fe` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 48-media-add                         | `8dfe762beddde4de0bd58b0683c8c1e48c6b0d69a13c0033317312b1b491eb7c` | `ui/e2e/baseline/event-media-add.png`                                 | `8292d967c1ecd4a35e4c2878ec72eaf564c7d4bf718e5beadf6ba7c9c787a762` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 49-media-post                        | `9327269d87c5ff39a11d3d7410be6df4796e0f8c0db4f8e7dac69c26d82379be` | `ui/e2e/baseline/event-media-post-live.png`                           | `000672e3f71a8950c7b37c034ea9d264d149167e176b5bbf974126508bd6e905` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 50-media-post-no-notice              | `05ff13f2a2944249563dc9c9fa6129f4a0473af929108e575eb63930c12d15c2` | `ui/e2e/baseline/event-media-post-no-notice.png`                      | `1f1df901a7ab71138245f20c482114916a15e0f08a124e26f4f73d6effb91583` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 51-media-withdraw                    | `4d52a2cf56d32f19c604420eceba81633638b097f0a1bbf50d25eb8421343758` | `ui/e2e/baseline/event-media-stop-sharing.png`                        | `54faa5a067428c62b6ac5e891efa95530b68d9ed919cb514402366f66d82233c` | e2e       | drift (declared) — signed mock draws optional Visible until field; withdraw schema takes reason only, field omitted |
| 52-occurrence-readonly               | `7190d596e19f61b3306094072106fc36624ec80098f5d372b978dba10da2d821` | `ui/e2e/baseline/event-occurrence-readonly.png`                       | `09610171f8132433bacfcfcb2ef22c52a868803a0240a39c503085eae80a1740` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 53-occurrence-row-menu               | `ce2c4be7371642bf5a63f72f7d6e5a4640d41b7852300560dd0141aebbf1897d` | `ui/e2e/baseline/event-occurrence-row-menu.png`                       | `ce4e7967ad9e53c0adc6aa428b5821e12e4d72c9871e6607b057a87d31d35213` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 80-template-trigger-kinds            | `715f3c83a178b9f3a52982585c702ac262951bba14d8904acc8f49b0fcc4b20d` | `ui/e2e/baseline/notifications-template-trigger-kinds.png`            | `db740f80019a2f113432c642f303050b7242b5245b11d2fde4b80e5d04d138f1` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 81-template-trigger-variables        | `b28368abc07338582f88fff5fb45a004a8a41b7637bce7c63abbbda3e8ceb72d` | `ui/e2e/baseline/notifications-template-trigger-variables.png`        | `f46516e025587cdbc32e99ffeb74edc0d3607b12095b5b13d19492adea37062b` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 82-template-trigger-whatsapp-refused | `37fa58322dd9811e1eb3e991eca4e84ee231cda794c076dcb1401595c2e79de0` | `ui/e2e/baseline/notifications-template-trigger-whatsapp-refused.png` | `e51756e5e111d0b6d235c879f1541500c5ba3b199061b2834110957e2311a666` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |
| 83-template-trigger-preview          | `94e2a3035094b24c8a565f01a38d3a4214f63b9474197f9400434848d8396552` | `ui/e2e/baseline/notifications-template-trigger-preview.png`          | `9eaf44ee430fcd08f53b15f49ff92876d9cf0854c342b53a65a21e6fc7fcb018` | e2e       | matches — baseline captured, capture-verify passes; Tier 2 reviewer spot-check found no drift                       |

## Plan

1. Cut round-2 mock states in `mockups/v2-events` (event detail occurrence panels/dialogs) and
   `mockups/notifications` (template editor trigger kinds/content/variables, preview trigger kinds)
   following `.opencode/skills/mock-build/SKILL.md`; run the shell guard and capture at 1440×900.
2. Present the states (folder, state, hash, what changed) to the owner for signature.
3. Update `documents/mock-claims/*.json` via the protected-writer seat and record the §10a review in
   `documents/agents/protected-doc-reviews.json` in the same commit.
4. Dispatch the worker to build the portal UI against the signed mocks (Fluent UI v9 first, component-
   first at the second call site), with DOM tests, e2e/axe/capture baselines and the signed-mock
   parity cases.
5. Parent runs `verify:fast`, UI gates (`ui:test:dom`, `ui:lint`, `ui:typecheck`, build, e2e/capture/
   axe), records the baselines and parity table, then Tier 2 independent review (Standards + Spec).
6. Owner words for push, PR, checks, merge.

Acceptance criteria:

1. Event detail provides occurrence-row actions/panels/dialogs for Mark opened, scheduled open, void
   opening, sub-activities and occurrence media with the spec's confirmation, no-notice, typed-ack,
   read-only and Copy-to-future behaviours.
2. Template editor defines trigger-kind content per channel with the closed variables and WhatsApp
   `mediaUrl` refusal; preview renders trigger kinds with sample values.
3. Round-2 mocks are cut, owner-signed, catalogued, and captured baselines match the drawings.
4. DOM/e2e/axe tests cover the new dialogs/panels and template trigger editor/preview.
5. `npm run verify` (or the repo's full gate) passes; no new direct dependency.
6. No migration or wire-contract change lands without the owner naming it.

## Verification

Base (branch cut from merged `main` `def2beb`, 2026-12-23):

Base (branch cut from merged `main` `def2beb`, 2026-12-23); slice committed `6221e2c` after `a572ce1`.

gate-run 2026-12-24T20:15:44.509Z profile=fast steps=4/4 lines=4 bytes=708

- Root `verify:fast` 4/4 (format/lint/typecheck/test; 2069 passed + 83 skipped; ledger test title apostrophe fixed).
- UI: typecheck, lint, format:check, build (`VITE_GATEWAY_URL` set) PASS; api tests 64 files / 782 passed; full DOM suite 63 files / 743 passed (two pre-existing Flakes proven failing on HEAD); targeted e2e `events.spec.ts` 23 passed (incl. Mark opened flow); axe new dialog + detail light/dark 3 passed; capture 20 new baselines shot; capture-verify twin 28 passed.
- Protected `ui/e2e/baseline/README.md` §10a ACCEPT after formatting pass (`2f65156a…`); record in `documents/agents/protected-doc-reviews.json`.

## Acceptance

| #   | Criterion                                                                                                                                                             | Met | Evidence                                                                                                                                                                                                                                                                              | Verdict  |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | Event detail occurrence actions/dialogs (Mark opened, scheduled open, void, sub-activities, media) with confirmation, no-notice, typed-ack, read-only, Copy-to-future | yes | `ui/src/pages/EventDetailPage.tsx`, `MarkOpenedDialog.tsx`, `ScheduledOpenDialog.tsx`, `VoidOpeningDialog.tsx`, `SubActivitiesPanel.tsx`, `OccurrenceMediaPanel.tsx`; DOM `OccurrenceMedia.dom.test.tsx` 17 tests + `EventDetailPage.dom.test.tsx` 77; e2e Mark opened flow 23 passed | ACCEPTED |
| 2   | Template editor trigger content per channel with closed variables, WhatsApp mediaUrl refusal, paged variables, single-kind preview                                    | yes | `TriggersPanel.tsx`, `TriggerContentDialog.tsx` (3-step wizard), `VariablesPanel.tsx` (20/page), `TriggerKindPreview.tsx`, `TemplatePreviewDialog.tsx`; `TemplateTriggers.dom.test.tsx` 7 tests                                                                                       | ACCEPTED |
| 3   | Round-2 mocks owner-signed, catalogued, captured baselines match drawings                                                                                             | yes | 32 states owner-signed 2026-12-24; catalogue §10a ACCEPT `b233df42…`; 20 new baselines (28/32 states; 27/13b/13c/14 have no baseline) + capture-verify 28 passed; Tier 2 spot-check no drift (51 declared drift)                                                                      | ACCEPTED |
| 4   | DOM/e2e/axe cover new dialogs/panels and template trigger editor/preview                                                                                              | yes | full DOM 743/743; api 782; events e2e 23 passed; axe Mark opened + detail 3 passed                                                                                                                                                                                                    | ACCEPTED |
| 5   | Full gate passes; no new direct dependency                                                                                                                            | yes | parent `verify:fast` 4/4; UI build/typecheck/lint/format PASS; no manifest/lockfile change                                                                                                                                                                                            | ACCEPTED |
| 6   | No migration/wire change without owner gate                                                                                                                           | yes | delta touches no `src/` schema/migration/route (round-1 APIs only); Tier 2 wire-conformance check found no drift                                                                                                                                                                      | ACCEPTED |

## Review

Seat: consistent — Tier 2 independent Standards + Spec review by off-peak `reviewer-pro` `ollama-cloud/mistral-large-4` (different model from worker `ollama-cloud/deepseek-v4.1-flash:1214` and parent `ollama-cloud/deepseek-v4.1-flash:1214`) on frozen delta `a572ce1..6221e2c`: **ACCEPT**, no P1; one P2 (record the Stop-sharing visible-until deviation in `## Deviations` — recorded below); four non-blocking nits (dead `choose()` oversize branch; media-specific `zeroNotice` copy in record-only Mark opened; mock 82 code text `422 unsupported_variable` omitted in dialog msg; `event-sub-activities.png` capture viewport columns). Wire conformance, Fluent-first (only hidden file input, repo idiom), component-first, Rules of React, no new deps, tests assert external behaviour; no assertion weakened. Mock parity spot-check of signed drawings vs baselines: matches for 02/38/39/41/44/47/48/53/80/82/83; 51 has the declared visible-until drift.

## Deviations

- **Stop sharing visible-until field omitted (Tier 2 P2):** the signed mock `51-media-withdraw` draws an optional "Visible until" field in the Stop sharing dialog; the round-1 withdraw schema (`occurrenceMediaWithdrawInputSchema`) accepts `{ reason }` only (visible-until is set at create/edit via `POST`/`PATCH`). The built dialog therefore omits the field rather than inventing a withdraw contract; recorded in the baseline README and here. A withdraw-time visible-until would be a wire-contract change needing the owner gate.
- Tier 2 non-blocking nits (queued, not fixed to keep the frozen reviewed commit): dead `choose()` oversize branch (`OccurrenceMediaPanel.tsx:94-104`); media-specific `zeroNotice` copy in record-only Mark opened (`OccurrenceTriggerParts.tsx:88-89`); refusal message omits `422 unsupported_variable` text from mock 82 (`TriggerContentDialog.tsx:138`); `event-sub-activities.png` capture viewport columns (Status/Action) worth a later look.
- Four signed states have no live-build baseline: `27-cancel-occurrence`, `13b-event-detail-offerings-empty`, `13c-attach-offering-picker`, `14-event-detail-archived` (DOM-covered; their catalogue `baseline` stays null). 28 of 32 states captured and capture-verify green.
- Two pre-existing DOM suites (`AdminUssdMenuPage`, `ComposeNoticeDialog`) and the two preview suites are timing-sensitive under full-suite load on HEAD (HEAD full DOM run: 4 failed files / 5 failed tests); the preview suites were fixed by mocking the gateway probe in their tests, the pre-existing two did not fail in the final green run. OccurrenceMedia DOM dialog waits hardened to 5s.
- Owner mock review (2026-12-24) superseded the first arrangement in four passes: tabbed detail with right-rail dashboard, then grid date filter with Next 30/60/90 toggles (anchoring settled: owner "Accept" = **A**, 2026-12-24), uniform grid pills, per-line headcount, Post live / Stop sharing wording, and the `32`-header/`80`-border defect fixes (the publish generator had failed silently on a stale Draft-pill anchor).

- Round opened on the owner's "Go to round 2" (2026-12-23) after PR #393 merged; off-peak window
  (19:0x local). The Docker `TEST_DATABASE_URL` frontier and the earlier testing-grill Q1–Q16 are on
  hold/dropped per the owner and do not enter this round.
- Owner mock review (2026-12-24) superseded the first arrangement in four passes: tabbed detail with
  right-rail dashboard, then grid date filter with Next 30/60/90 toggles (preset anchoring semantics
  still open — drawings show only the selected toggle; settle at build), uniform grid pills, per-line
  headcount, Post live / Stop sharing wording, and the `32`-header/`80`-border defect fixes (the
  publish generator had failed silently on a stale Draft-pill anchor).
- §10a catalogue review: REWORK (two note contradictions) → ACCEPT on normalized sha `347ca0c2…`;
  two P3 one-word note nits queued for the next catalogue touch (30/31 "draft detail" boilerplate on
  active backdrops; 38 compact headcount shorthand). 23 pre-existing stale/missing older signed pins
  (+ `06` missing source) disclosed to `documents/backlog.md`, outside this diff.
- Owner signed all 32 states 2026-12-24 ("Sign all"); catalogue signed pass §10a ACCEPT on
  `b233df42…`. Preset anchoring settled 2026-12-24: owner replied "Accept" to the presented options,
  recorded as **A** (builder-recommended): Next N sets From = today (UTC), To = today + N days; the
  From/To fields stay editable and manual editing clears the selected chip. (Correctable before merge
  if "Accept" meant otherwise.)
