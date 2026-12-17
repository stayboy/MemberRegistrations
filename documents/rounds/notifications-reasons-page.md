# Round — notifications-reasons-page (build the Reasons catalogue page and editor)

|                        |                                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | ACCEPTED — Tier 2 ACCEPT on the fallback 1214 code-review seat; slices 1–3, README and §10a records committed; awaiting the owner's push/PR/merge word (attended)                                |
| Base                   | `3a38db6`                                                                                                                                                                                        |
| Tier                   | 2 — settled by the grill (Q1): page + stepped editor + the read's usage-count fields, independent review                                                                                         |
| Mode                   | `attended` (owner pointed the round; grill frontier presented before any spec/code)                                                                                                              |
| Worktree               | `notifications-reasons-page` (this session) — sole checkout of `feat/notifications-reasons-page` at open                                                                                         |
| Review rounds          | 1 build review — Tier 2 ACCEPT (fallback 1214; free code-review lead usage-limited); grill + 1214 §10a passes precede                                                                            |
| Gate runs in parent    | 1 (baseline)                                                                                                                                                                                     |
| Spec                   | Notifications spec FR-83 + AC-105 as amended 2026-12-17 at `bed464d2…` (usage-count read fields + AC-105 channel toggles; 0813 ACCEPT, owner approved, commit `afd023a`); no UI-spec clause (Q9) |
| Workers                | `single`                                                                                                                                                                                         |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (build, pending the grill); parent opencode/muse-ember-1.1-free (integration)                                                                       |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                                                           |

## Seats

| Seat         | Picked (local) | Period   | Class          | Candidate probed                                                                     | Basis                                                                                                                                                                      |
| ------------ | -------------- | -------- | -------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill        | 2026-12-17     | off-peak | `grill-flash`  | `opencode/deepseek-v4.1-flash-free`                                                  | §2: the grill-flash seat ran the round (loaded `grilling`); owner all yes 2026-12-17. Seat contradicted the parent pre-read (50–54 signed; 51 caps banner stale vs AC-105) |
| worker       | 2026-12-17     | off-peak | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017`                                              | Off-peak lead; three slices built, parent-integrated                                                                                                                       |
| reviewer     | 2026-12-17     | off-peak | `reviewer-pro` | free code-review lead failed (usage limit) → `ollama-cloud/deepseek-v4.1-flash:1214` | Tier 2 code review ACCEPT (fallback basis recorded); spec/§10a reviews on 1214 per owner temporary direction                                                               |
| mock-builder | 2026-12-17     | off-peak | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017`                                     | Q10 sitting: 51 re-cut v9 + 75–79 authored (owner signed 2026-12-17)                                                                                                       |

## Why

The composer (U4b, #356) reads the reason catalogue live, but the route that manages it — `/notifications/reasons` — is still the shell's placeholder. Officers cannot create, edit or retire the reasons the composer offers them without direct API calls, even though the backend is complete (`GET/POST/PUT /v1/notifications/change-reasons`, `POST /:id/retire`; FR-83/AC-105) and drawing 50 was signed on 2026-12-07. This round builds the page and its editor.

Known tensions the grill must settle (from the parent's pre-read, not settled):

- AC-105/drawing 50 name "the notices that used it" per reason; the reason read carries **no usage count** (`id, label, about, content, retiredAt, createdBy/At, updatedBy/At`). A count needs a wire change or a recorded omission.
- The editor AC-105 describes is stepped (review last; live previews stacked under fields; fixed labelled sample, no event, no member data) — a substantial surface next to the list page itself.
- Client API today has only `listChangeReasons`; create/update/retire client functions do not exist yet.

## Plan

1. **Grill round** (grill-flash seat): whole frontier in one numbered round, recommendation + cost per question (§2). No code before the frontier is empty and the owner approves any spec amendment.
2. **Spec/mock as settled**: notifications/UI spec amendment if the grill orders one (0813 review + owner hash approval), mock sitting if drawings beyond 50 are needed (owner sign-off naming folder/state/hash).
3. **Build**: Reasons page (filter bar, chips, list, row menus, states) + reason editor (create/edit, retire) against the settled contract; client API functions; per-code refusal copy where AC-105 names codes.
4. **Tests/captures**: DOM + e2e per AC-105 (filter/chips derivation, create/edit/retire flows, placeholder refusal, stepped previews with the fixed sample, retired-not-offered in composer); captures for every signed state drawn/used.
5. **Gates/review**: parent `verify:fast` (+ `verify` at close), Tier 1 parent acceptance or Tier 2 independent review per the settled tier; commit/PR on the owner's words.

## Grill

Grill-flash seat (`opencode/deepseek-v4.1-flash-free`, off-peak lead; the seat loaded the `grilling` skill). Owner answered **all yes** (2026-12-17) — every recommendation below accepted in full. The seat also corrected the parent's pre-read: drawings **50–54 are all signed** (2026-12-07), not 50 alone; and drawing 51's "checks both caps" lock-banner contradicts AC-105 as corrected 2026-12-09 (save enforces no SMS segment cap) and must not be built as drawn.

| #   | Question               | Settled                                                                                                                                                                                                                                                                      |
| --- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Tier / shape           | **Tier 2, one round, one worker** (page + 4-step dialog + client writes + read-schema field); split rejected (dead New/Edit for a round)                                                                                                                                     |
| Q2  | "Used in" counts       | **Extend the one read**: `usedInCount` per reason + `fromScratchCount` on the list, grouped count on `reason_id` + one scalar; wire change (schema/repo/OpenAPI snapshot/client/fixtures). Omit-and-drift rejected                                                           |
| Q3  | Editor channel control | One shared `ReasonEditorDialog` (create/edit); Reason step carries **Also draft email** + **Bind a WhatsApp template** toggles gating step presence; untick saves no content; WhatsApp from `whatsappTemplateAllowlist(defaults)`, ordered params, ≥1 required; no un-retire |
| Q4  | Sample previews        | Fixed labelled sample (AC-105 line; sentence "Roofing work is still under way, so the auditorium is not ready."; Ada values), client-side via `ChannelRender`, measured counts, **no cap wording, no lock-banner**; 16 atoms + `{{reason}}` palette                          |
| Q5  | List page              | One read, client search (label+body) + All/Live/Retired chips derived; reuse `PageFrame`/`NotificationFilterBar`/`RowActionsMenu`; head meta from Q2 fields; **New reason** primary; **no Refresh verb**; empty/no-match/failure states per drawing 50 + AC-106 pattern      |
| Q6  | Retire                 | **Immediate** from the row menu (Templates-Archive precedent), refetch on success, failure banner; no confirmation dialog                                                                                                                                                    |
| Q7  | Edit retired           | Confirmed: Edit on retired rows via PUT, stays retired; no Un-retire control, no server change                                                                                                                                                                               |
| Q8  | Validation/copy        | Local validation mirroring server bounds inline; `CODE_TITLES` += `reason_placeholder_required`, `about_invalid`; API refusals banner in-dialog keeping values, field from detail; no server allowlist check this round                                                      |
| Q9  | Spec amendments        | **Notifications spec only**: changelog bullet + API-table read fields (Q2) + AC-105 channel-toggle sentence (Q3). No UI-spec clause. 0813 review + owner hash approval before build                                                                                          |
| Q10 | Mock scope             | **Small sitting before build**: re-cut 51 with the toggles + new states (New reason 2-step, email-only 3-step, list empty/search-miss/read-failure); owner sign-off; catalogue §10a review. Build-undrawn rejected                                                           |
| Q11 | Tests/captures         | DOM (page/dialog/format), repo counts both drivers + OpenAPI snapshot, e2e (create→composer, retire→not offered) with fixture handlers, baselines + capture-verify for every signed state, `verify` + `smoke` at close                                                       |

Dropped as already settled by the seat (spec/drawings): stepper grammar with Review last and steps only for drafted channels; list chip/column/menu pattern; no segment cap at save; composer already filters retired and refuses retired-restore drafts (`reason_not_found`); retired row menu is Edit only; Reasons already in the UI-spec route map.

## Mock sign-off

Folder: `C:\Users\skwar\source\repos\memberregistrations\mockups\notifications\`. Signed 2026-12-17 (owner "signed") after the Q10 sitting (commit `afd023a` spec first). 52/53/54 unchanged (Dec 7 cuts contradict nothing settled).

| State                                                      | Version | Signed | sha256 (full)                                                      | Changed                                                                                                                 |
| ---------------------------------------------------------- | ------- | ------ | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `mockups/notifications/51-change-reason-editor.png`        | v9      | signed | `026725de99384ec1a7d132b6e8215d683322e31a345527227c984b5c5bf8c5cb` | channel toggles added (ticked); caps lock-banner deleted; measured-only captions; palette = single-click insert buttons |
| `mockups/notifications/75-change-reason-new.png`           | v1      | signed | `371aeacb79f373fe4aa643492977738243cefd6fc7277d66cc726dd1d546d1b1` | new: create form, 2-step rail, toggles unticked, empty fields, palette buttons                                          |
| `mockups/notifications/76-change-reason-email-only.png`    | v1      | signed | `1aee0b192d77ab969dd0010e66e1bca674c1e924dd1a76e38be7e5f1254e2296` | new: email-only rail (Reason/Email/Review), subject with `{{reason}}`, deviation ticked                                 |
| `mockups/notifications/77-change-reasons-empty.png`        | v1      | signed | `4d954110cdaddf2b37115e6ea39975d267aa2b36c372431d7bb6dcd7fdcf323a` | new: empty catalogue, “No reasons yet” naming New reason                                                                |
| `mockups/notifications/78-change-reasons-search-miss.png`  | v1      | signed | `a8d5268b6f37fcf989bfb4e9284bc9c43f216580f88ebe6bcb51a96fd205e9be` | new: search miss, chips keep whole-catalogue counts, “No reason matches”                                                |
| `mockups/notifications/79-change-reasons-read-failure.png` | v1      | signed | `a680f868bf947ba61f8280b159acd68cfa15feb2a04d8c1901dc46a64c60552d` | new: MessageBar + Retry, no chips/search/meta claimed                                                                   |

Mock coverage: claimed 37 · e2e-only 2 · deferred 2 · prose 2.

Catalogue pass (§10a, 1214 temporary seat) ACCEPT on `e73bad35…`: 51 re-pinned v9, 75–79 authored, `NTF-REASON-EDITOR` rewritten (caps clause removed), 7 claims added, inventory unchanged; one P3 noted (“at the cursor” rests on the recorded owner decision, not the static drawing). Record re-pinned in the catalogue commit.

## Deviations

- **Spec/protected review seat this round (owner, 2026-12-17, temporary, budget):** spec reviews and §10a protected-text reviews for this round run on `ollama-cloud/deepseek-v4.1-flash:1214`, not the 0813 pin. The amendment above was already ACCEPTED by 0813 before the direction; subsequent reviews in this round use 1214 with the basis stated in each record's `fallbackReason`. **Prompt owed only for rounds starting 2026-12-18 or later** (owner, 2026-12-17): at the first such round's open, ask the owner to keep 1214 for spec/protected reviews or revert to the default 0813 pin, before that round's first spec/protected review. This round (opened 2026-12-17) uses 1214 without prompting; do not silently continue either way into a later round.
- **Grill corrected the parent pre-read:** drawings 50–54 are all signed (2026-12-07); only the partial-channel editor, create form and list empty/failure states were undrawn. Drawing 51's "checks both caps" banner contradicts AC-105 (corrected 2026-12-09) and is re-cut without it.
- **Placeholder insertion (owner, 2026-12-17):** palette chips are **single-click insert buttons** in this editor (one click inserts at the cursor in its own field — body, subject or email body; palettes are field-scoped so a click cannot tag the wrong field; double-click rejected: undiscoverable, and the insertion is visible/undoable with no submit effect) — chosen over the shipped template-editor precedent where variables are typed and nothing inserts one (`EmailContentPane.tsx:126-128`). Rollout of click-to-insert to all places that apply (deviating from `EmailContentPane`) is backlogged; where variable lists are long, the adaptive form — typing `@` at the cursor to pop a dropdown menu of variable tags for insertion at cursor — is backlogged and goes to a **follow-up grill after this round** for refinement.

## Review

**Tier 2 — ACCEPT** (fallback seat `ollama-cloud/deepseek-v4.1-flash:1214`; the free code-review lead `opencode/deepseek-v4.1-flash-free` hit its usage limit on dispatch and was disabled for the day per the reviewer-pro rule). Both axes clean: wire counts (required schema/client/OpenAPI fields, grouped LEFT JOIN + scalar in one transaction, stable order, no parameter, both-driver tests, update/retire carry real counts), list page (one read, client search/chips/meta, channel cells, immediate retire + failure banner, empty/miss/failure states, no Refresh), editor (toggle-gated steps & payload, local validation mirroring server, single-click field-scoped palette, fixed-sample measured previews no cap wording, Review last, retired edit stays retired, refusal routing), standards (Fluent-first, `ReasonEditorSample`/format extractions, wire-body tests, README drifts honest). Five P3 notes (not blocking; deferred to backlog row `Reasons-page deferred P3s (Tier 2 review)`): transaction snapshot comment vs READ COMMITTED on pg; `ReasonEditorSample` email card hand-rendered while comment says ChannelRender + README not naming the email divergence; fixture drawing-50 rows without `{{reason}}` subject + `useChangeReasonsDrawing50` doc contradicting PUT fallback; `reasonHeadMeta` drops the from-scratch clause at zero reasons; stale slice-2 header comment in ReasonsPage.dom.test.

Seat: consistent — independent reviewer (`ollama-cloud/deepseek-v4.1-flash:1214`) distinct from the worker (`ollama-cloud/deepseek-v4.1-flash:1017`); spec/§10a reviews on 1214 per the owner's temporary direction (basis recorded in each record entry).

## Verification

- Baseline on `3a38db6` in this worktree: parent `verify:fast` **4/4 PASS**. Deps installed via the guard stamp in this worktree before the baseline.

- **Slice 1** (wire counts): schema `usedInCount`/`fromScratchCount`, grouped-count SQL in one transaction (stable order untouched), OpenAPI + snapshot, client types + create/update/retire functions, fixture store with POST/PUT/retire. New repo suite `notification-change-reason-counts` (both drivers; pooled skipped without `TEST_DATABASE_URL`), API counts test, client API suite. Parent `verify:fast` 3/4 with the single `announce-once-migration` failure **isolated passing 4/4** (Windows load-flake signature, recorded here).

- **Slice 2** (Reasons list page): one read, client search/chips, head/panel meta from the slice-1 counts, channel cells, immediate retire, empty/search-miss/read-failure states; router placeholder replaced; drawing-50 fixture story isolated from the composer fixture. DOM 11 new + full DOM lane 639, e2e notifications 7 + broader 27, captures 50/77/78/79 shot and verified at zero tolerance. Parent `verify:fast` **4/4 PASS** (gate-run 2026-12-17T06:58:20.780Z). New/Edit draw but open nothing until slice 3's editor lands behind the page's `renderEditor` seam (recorded slice-2 scope).

- **Slice 3** (stepped editor): `ReasonEditorDialog` behind slice 2's seam (create/edit, toggles gate steps, deviations, ordered WhatsApp params from the defaults allowlist), fixed-sample client previews via `ChannelRender` with measured counts and no cap wording, single-click field-scoped palette insertion, local validation + refusal field routing, retired-edit stays retired. Email deviation body is a plain textarea (reason schema carries a string, ≤8000 — no TipTap document shape). DOM editor 12 + format 20, e2e create→composer and edit→render, captures 51–54/75/76 at zero tolerance. Parent `verify:fast` **4/4 PASS** (gate-run 2026-12-17T07:25:12.909Z). Pre-existing capture-verify drift on `notifications-plans`/`-not-revised`/`-cancel` fails identically on clean `e467e82` (verified by stash/run/pop) — not this slice.

gate-run 2026-12-17T05:24:07.046Z profile=fast steps=4/4 lines=4 bytes=960

## Acceptance

**ACCEPTED** — Tier 2 ACCEPT without blocking findings. Slices 1–3 committed (`5de5fa3`, `e467e82`, `8d20ab8`), README + §10a records (`ec430a4`); parent `verify:fast` 4/4 at slice 3. Five P3 notes in backlog row `Reasons-page deferred P3s (Tier 2 review)`. Spec/§10a reviews on 1214 under the owner's temporary 2026-12-17 direction; the keep-or-revert prompt is owed only for rounds starting 2026-12-18 onward. This round is attended: push, PR and merge wait on the owner's separate word.
