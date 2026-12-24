# Round - occurrence-media-portal (build round 2 of 3: portal event detail, template editor trigger content, plan preview, mocks/baselines)

|                        |                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — 32 round-2 mock states cut, catalogued `target`, §10a ACCEPT; owner signature pending before worker dispatch                   |
| Tier                   | 2 — multi-file UI behaviour + mocks/baselines + independent review                                                                    |
| Mode                   | `attended` (mocks signed by owner; verbs wait for explicit words)                                                                     |
| Base                   | `def2beb` (merged `main` after PR #393)                                                                                               |
| Review rounds          | 0                                                                                                                                     |
| Gate runs in parent    | 0                                                                                                                                     |
| Spec                   | `documents/specs/member-registrations-event-occurrence-media.md` (APPROVED 2026-12-23)                                                |
| Workers                | `single`                                                                                                                              |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1214 (pending dispatch, off-peak); parent ollama-cloud/deepseek-v4.1-flash:1214 (integration) |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                     |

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

| Seat             | Picked (local) | Window   | Class              | Candidate probed                                          | Basis                                                                                   |
| ---------------- | -------------- | -------- | ------------------ | --------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| mock-builder     | 2026-12-23     | off-peak | `mock-builder`     | `ollama-cloud/deepseek-v4.1-flash:1017` (pending probe)   | off-peak lead per seats.json; peak cline-pass serving second                            |
| grill-flash      | 2026-12-23     | off-peak | `grill-flash`      | `ollama-cloud/deepseek-v4.1-flash:1214` — answered        | arrangement grill (occurrence-row affordance), `grill-me` loaded                        |
| mock-builder     | 2026-12-24     | peak     | `mock-builder`     | `ollama-cloud/deepseek-v4.1-flash:1017` fixture session   | already-dispatched session continued across the peak boundary; served all redraw passes |
| protected-writer | 2026-12-24     | peak     | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — served | peak lead; catalogue target passes, re-pins and §10a note fixes                         |
| reviewer-pro     | 2026-12-24     | peak     | `reviewer-pro`     | `ollama-cloud/mimo-v2.6-pro` — ACCEPT                     | peak lead; §10a REWORK (narrow) then confirmation ACCEPT on final bytes `347ca0c2…`     |

Peak window (owner note, 2026-12-24 13:27 local): 12:00–18:00 Mon–Fri now applies to model selection for
fresh dispatches — `worker-flash`/`grill-flash`/`git-executor` free rung first where listed (free rung
acceptable), `mock-builder`/`protected-writer` peak lead `cline-pass/cline-pass/deepseek-v4.1-flash-1017`,
`reviewer-pro` peak lead `ollama-cloud/mimo-v2.6-pro`. A seat session already dispatched continues on its
dispatched model.

## Mock sign-off

32 round-2 states catalogued `target` in `documents/mock-claims/v2-events.json` (§10a ACCEPT on
`347ca0c22b1e2b1eb19387b4d3a3836888020f38bca0b0357a125fd4f4338ad3`, peak `mimo-v2.6-pro`, after one narrow
REWORK pass closed). **Owner signature pending** — no worker dispatch until signed. Image folders:
`mockups/v2-events/` and `mockups/notifications/` (tracked in origin; base `main` links in
`documents/mock-links.md`).

| Surface                 | Mock                                                             | Capture                                            | sha256                                                             | Signer  | Date | Verdict                          |
| ----------------------- | ---------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------ | ------- | ---- | -------------------------------- |
| event-detail            | `mockups/v2-events/02-event-detail.png`                          | pending (prev `event-detail.png`)                  | `163a12939ef04d9fd252d8f9ade29c398588846ad55f6a4bba74970496126444` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/27-cancel-occurrence.png`                     | pending                                            | `310e04e20f2c81ec478ef4982229c5d309c75fa02d24525955f63d9027d30a1d` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/13-event-detail-draft.png`                    | pending (prev `event-detail-draft.png`)            | `a2b3d5e9187633f73b55342f03eebdad524a70a401354911b35a5c5692570dc5` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/13b-event-detail-offerings-empty.png`         | pending                                            | `5a2057041f4f9af9bdc12de94eb47d839ba805a156ee8acba937431be123cf86` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/13c-attach-offering-picker.png`               | pending                                            | `a2c106cdce05c88653e0d5848a96d73d1859dc79cefd469d1d74a6efbce7a932` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/14-event-detail-archived.png`                 | pending                                            | `5a5d4b76b5757dcefbe54ee7c3061056858d250a7cbcfb64d6dcdfda79cb7df8` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/22-event-detail-period.png`                   | pending (prev `event-detail-period.png`)           | `1dd341fa1d38dafdf7daea6092a26e3234e9e54186e8b3128ee5fc317804f4f0` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/28-publish-pick-dialog.png`                   | pending (prev `event-publish-pick-dialog.png`)     | `fb4dd216a76726b7dc31432d32d654019ea189aa70218639188f6765057d81d2` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/29-publish-acknowledgement.png`               | pending (prev `event-publish-acknowledgement.png`) | `f114d9e34b843e655ea4ac5d456d5d2436e5c89ef738d75317b4d6f1040766ab` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/30-publish-held.png`                          | pending (prev `event-publish-held.png`)            | `b597589ece52c526a1f43461ac170a1656cc7c8ad7491b7804621baf8e9e6884` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/31-publish-opened.png`                        | pending (prev `event-publish-opened.png`)          | `22563615130376c0ec17d48635bdc1aeed0639726aad31c99d3085ca5c63be6d` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/32-publish-refused.png`                       | pending (prev `event-publish-refused.png`)         | `fc06efc4d6f02a22f1bf499b7af15735779ec801b90d0a68b68d3d5d12bc79d1` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/38-occurrence-surfaces.png`                   | pending                                            | `91549d91a531c8c9c5a33875d7cfb20618db9c1b94c27722d426c972daa2220f` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/39-mark-opened.png`                           | pending                                            | `d15ec14a63dbe7d58a19478dc56a138b5f99926bb6d1b3cf9f5c9043af96ec6c` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/40-mark-opened-acknowledgement.png`           | pending                                            | `73585974186f174d2fd7946287807078e1ab7922b2182220c7f6050baf7a444b` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/41-mark-opened-no-notice.png`                 | pending                                            | `4b116de393591406a5edfcf21e949392aca3a4f1fa7dbe8fc95dd54d28b00799` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/42-scheduled-open.png`                        | pending                                            | `acebcd1c45ae01611485257a93971084da8d9e863d71498aa1de919f7676ed73` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/43-void-opening.png`                          | pending                                            | `a38544616cedfc5a23e64d4978036936bbdd6110b14874cc03b99667a3896c0f` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/44-sub-activities.png`                        | pending                                            | `5ee9d78ef58ab830cc94769f7e5cf7e27f28f9cb8e60228322e1a6be40f62452` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/45-sub-activity-dialog.png`                   | pending                                            | `bfb5cfd82e30c2d17ac322d4deab7b4677d6fd4b2c5e9bfe79051f9002fa8f05` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/46-sub-activity-cancel.png`                   | pending                                            | `7016afb62012ac14ed8842f1f65e81fb26f4a0590f240c1e0ff5d8fc1785efca` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/47-occurrence-media.png`                      | pending                                            | `dbd12a711641f01af26da6370b28887081d99501ba707e60e6b287140aaf1c61` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/48-media-add.png`                             | pending                                            | `8dfe762beddde4de0bd58b0683c8c1e48c6b0d69a13c0033317312b1b491eb7c` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/49-media-post.png`                            | pending                                            | `9327269d87c5ff39a11d3d7410be6df4796e0f8c0db4f8e7dac69c26d82379be` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/50-media-post-no-notice.png`                  | pending                                            | `05ff13f2a2944249563dc9c9fa6129f4a0473af929108e575eb63930c12d15c2` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/51-media-withdraw.png`                        | pending                                            | `4d52a2cf56d32f19c604420eceba81633638b097f0a1bbf50d25eb8421343758` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/52-occurrence-readonly.png`                   | pending                                            | `7190d596e19f61b3306094072106fc36624ec80098f5d372b978dba10da2d821` | pending | -    | target — pending owner signature |
| event-detail            | `mockups/v2-events/53-occurrence-row-menu.png`                   | pending                                            | `ce2c4be7371642bf5a63f72f7d6e5a4640d41b7852300560dd0141aebbf1897d` | pending | -    | target — pending owner signature |
| notifications-templates | `mockups/notifications/80-template-trigger-kinds.png`            | pending                                            | `715f3c83a178b9f3a52982585c702ac262951bba14d8904acc8f49b0fcc4b20d` | pending | -    | target — pending owner signature |
| notifications-templates | `mockups/notifications/81-template-trigger-variables.png`        | pending                                            | `b28368abc07338582f88fff5fb45a004a8a41b7637bce7c63abbbda3e8ceb72d` | pending | -    | target — pending owner signature |
| notifications-templates | `mockups/notifications/82-template-trigger-whatsapp-refused.png` | pending                                            | `37fa58322dd9811e1eb3e991eca4e84ee231cda794c076dcb1401595c2e79de0` | pending | -    | target — pending owner signature |
| notifications-templates | `mockups/notifications/83-template-trigger-preview.png`          | pending                                            | `94e2a3035094b24c8a565f01a38d3a4214f63b9474197f9400434848d8396552` | pending | -    | target — pending owner signature |

Mock coverage: claimed 37 · e2e-only 2 · deferred 2 · prose 3 (v2-events set)

## Mock parity

Not yet compared: no build exists for the new surfaces. Baselines recapture in the worker build phase
against these signed drawings (see Plan step 4); `previousBaseline` pointers in the catalogue preserve
the prior baseline names for `02`, `13`, `22`, `28`–`32` until then.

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

gate-run 2026-12-24T14:27:50.816Z profile=docs steps=4/4 lines=4 bytes=730

## Acceptance

Pending.

## Review

Seat: consistent (placeholder — independent Tier 2 Standards + Spec review pending at round close; worker `ollama-cloud/deepseek-v4.1-flash:1214`, off-peak reviewer `ollama-cloud/mistral-large-4`).

## Deviations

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
