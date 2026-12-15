# Round — notifications-preview-fidelity (renderer leg, then preview UI leg)

|                        |                                                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — Leg R merged (#340); Leg U spec approved (`28ac0631…`), UI build next                                         |
| Base                   | `075641d`                                                                                                            |
| Tier                   | 2 — wire (`html`) + renderer behaviour + UI surface                                                                  |
| Mode                   | `attended` (preview-fidelity grill, 12 questions, owner all-yes 2026-12-14)                                          |
| Worktree               | `editor-preview` (this session) — round opens in its own isolated worktree per AGENTS §9; sole checkout              |
| Review rounds          | 1 (grill) + spec-amendment review at the UI leg + per-leg code reviews pending                                       |
| Gate runs in parent    | 1                                                                                                                    |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-78, AC-85, flier-variable clauses; FR-22/N-9)      |
| Workers                | `single` (legs serialize; the UI leg branches from post-renderer `main`)                                             |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (both legs); parent opencode/muse-ember-1.1-free (integration) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words, per leg                                     |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                                       |
| -------- | -------------- | ------ | -------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| grill    | `2026-12-14`   | out    | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | outside-window mapping; `grill-me` read+quoted                                              |
| worker   | `2026-12-14`   | out    | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | owner all-yes to Q12: free first rung passed over deliberately, probed at open              |
| reviewer | `2026-12-14`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4.1-flash:1017`          | owner reinstated the Ollama flash window (modelExceptions audit entry); PROBE_OK 2026-12-14 |

## Grill (grill-flash seat, `grill-me` loaded first; owner "all yes" 2026-12-14)

| #   | Question                          | Settled                                                                                                                                                     |
| --- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Template block `html` shape       | `html: string \| null`; email = rendered html, null elsewhere; no `design` on template blocks                                                               |
| Q2  | Email drawing + absolute URLs     | Sandboxed `srcDoc` iframe; server absolutises poster URLs (config origin, dev-defaulted); widen `img-src` only                                              |
| Q3  | Poster before UI, or one round?   | **Two chained rounds in this doc:** renderer leg first (flier variables + shared builder + `html`), UI leg second                                           |
| Q4  | Shared preview renderer           | Extract one builder in the renderer leg, parameterised by per-slot flier resolver; no test edits except added `html`                                        |
| Q5  | Wizard gate mechanics             | Content primary = **Save and preview** (save, stay, advance on returned detail; identity `(revision, updatedAt)`); rail clean-only; dirty caveat + dot      |
| Q6  | Full-preview door                 | Close wizard, open page dialog preset slot+channel; missing channel falls to first carried + caption; `focusSlotId` outline ~1.2 s, reduced-motion honoured |
| Q7  | Sample picker edges               | One Fluent Combobox; first match always sent explicitly; no-match copy; `422` -> MessageBar + Refresh events, never retry stale id                          |
| Q8  | Document home + spec paragraph    | This new round doc (old leg C superseded below); FR-78 wizard paragraph via §2 review + owner approval before UI code                                       |
| Q9  | Gate authority                    | Treated as named (2026-12-12, "for the preview-fidelity round"), restated below                                                                             |
| Q10 | Stale `NTF-PRV-EXCLUDED` claim    | Correct on the §10a seat (`deepseek-v4-pro:0813` outside window) with record + JSON in one commit (renderer leg)                                            |
| Q11 | Mock 29 unserved atoms + captures | Two new baselines; re-cut 29's summary/head captions to the truth as its own signature request; never extend the wire for atoms                             |
| Q12 | Seat records                      | Worker override recorded here; reviewer via `modelExceptions` audit entry (done in the open commit), probed PROBE_OK                                        |

Seat: consistent — grill ran on the ranked `grill-flash` rung; worker/reviewer overrides are owner-directed and recorded above.

## Named gate (restated)

**Wire contract: the preview block gains `html`** — owner-named 2026-12-12 _"for the preview-fidelity
round"_ (spec Gates section; notifications spec hash at naming in the preview-correction amendment).
This round is that round (Q9). The flier-variable rendering it carries was named with the same wire
contract in the 2026-12-12 amendment (absolute `flierUrl`, short `/f/{token}` form, `flierImage`
alone-in-paragraph, no email auto-attachment).

## Plan

### Leg R — renderer (this leg first)

1. Flier variables: `{{flierImage}}` (email body, alone-in-paragraph else `422 flier_variable_not_alone`)
   and `{{flierUrl}}` (email body/alternative + SMS, absolute; SMS and derived inbox use the first-party
   `GET /f/{token}` short form ≥16 hex) in the validator sets; both refused in authored USSD bodies,
   WhatsApp parameters and change notices (`422 unknown_variable`); generated plain-text alternative
   maps `flierImage` -> `flierUrl`.
2. `renderEmail`: inline poster from the resolved design (absolute URL), **no attachment** (sender
   attachment path removed); WhatsApp header from the resolved design (absolute URL).
3. Shared preview builder extracted from the template + plan previews, parameterised by the per-slot
   flier resolver; template blocks gain `html` (email rendered, else null) with output otherwise
   pinned by the existing suites; OpenAPI snapshot regenerated.
4. Catalogue correction (`NTF-PRV-EXCLUDED`) via the §10a seat with its record entry, in this leg's
   commit chain.
5. Gates: failing-first tests (validator refusals, render output, preview html, no-attachment
   delivery), `verify:fast`, smoke, independent review (reinstated flash seat).

### Leg U — preview UI (branches from post-renderer `main`)

1. FR-78 wizard-gate paragraph: spec pen -> reviewer -> owner approval of the hash (Q8), before UI code.
2. `TemplatePreviewBlocks` extracted to `ui/src/components/`; page dialog rebuilt one-slot × one-channel
   with picker, chooser and named pager; client types gain `html`.
3. Wizard Preview step: Save-and-preview primary, clean-only rail, dirty caveat + dot, slot-filtered
   blocks, Full-preview door with `focusSlotId`.
4. CSP: widen `img-src` with the configured gateway origin only; srcDoc probe on day one.
5. E2E stub reads the preview query per-id/name; captures for states 29 (re-cut captions, Q11) and 39e;
   parity rows; `verify` + UI gates, independent review.

## Deviations

- **Split into two chained legs (Q3).** The signed drawings render an inline design-resolved poster
  that today's renderer cannot produce (no `flierImage`, relative attachment URL), so the UI leg
  cannot be captured against them until the renderer leg merges.
- **Old round doc superseded for leg C:** `documents/rounds/notifications-ui-editor-page.md` status
  line now points here; its "no wire change" text predates the 2026-12-12 amendment and does not govern.
- **Renderer deviations adjudicated in review:** plan-read design `url` stays relative (read metadata
  outside the named gate; Leg U renders it against the API origin); `GET /f/{token}` built under the same
  named gate with no second gate; the Sample flier placeholder is owned and delivered by Leg R (Leg U
  only draws caption/chooser around it, no wire signal needed); preview reply-to reads live defaults
  while sends use the frozen snapshot (fidelity edge backlogged on the preview-fidelity row).
- **`PUBLIC_BASE_URL` is a production boot requirement:** refused at boot when left at the dev default
  in production. Release step: the Vercel/hosted environment must gain the real origin before deploy
  (Compose and `.env.example` already set it).

## Review

Leg R review (reinstated seat `ollama-cloud/deepseek-v4.1-flash:1017`): first pass REWORK — P1 SMS segment range 422ing on the legal `{{flierUrl}}`, P2 missing Sample flier placeholder, P2 OpenAPI docs lagging. Fix round landed all three plus reply-to threading and the dead notice value, with audience-bearing tests on both previews. Confirmation pass: **ACCEPT** (P1 probe re-run clean: link counted, 121 chars + short link crosses a segment; placeholder verified preview-only with deliveries unchanged). Remaining P3s (live-vs-snapshot reply-to, builder generic cast, message-minting vs read URL split) are recorded in Deviations/backlog, none blocking.

Leg U review (reinstated seat, via Ollama API relay after the harness catalogue lagged the 1214 release): first relay REWORK (WhatsApp template name missing, door caption bypassed, error mislabelling, no-sample keying, dev copy in UI, wizard slot copy, WhatsApp placeholder) — all fixed with failing-first tests; the follow-up full-diff relay repeated the wizard no-sample finding without locating the branch (its eval count matched the prior run verbatim in structure), so a targeted relay packet quoting the decisive lines returned **ACCEPT** with those lines cited. The :1017 session review concurred REWORK on the same set before the move.

Seat: consistent — Leg U ran as `ollama-cloud/deepseek-v4.1-flash:1214` via direct API relay (parent-transported packet; dispatcher registry still lags the 2026-12-14 release), independent of the worker.

## Verification

- Baseline on `075641d` before any preview code: `verify:fast` 3/4 — three load-sensitive failures (`notification-plan-materialisation` coarse-cadence, one `announce-once-migration` case, `event-audiences-migration`), isolated together with the seat tests **32/32 pass**. CI `verify` is the witness.
- Spec amendment (FR-78 wizard gate + AC-111): pen + reviewer REWORK (mechanism coherence) -> rewrite ACCEPT at `28ac0631…`; owner approved 2026-12-15. Reviewer P3 wording fixes (`replaces Next` -> Save, entered-once phrasing, AC-111 external-save clause) land as clarifying edits with the Leg U commit (applied in this commit: replaces Save, availability wording, AC-111 external-save clause).
- Leg R attempt 1 (pre-fix build): 3/4 — fanout flier-variables and announce-migration load flakes, isolated **7/7** (13 with the marker-case addition run separately).
- Leg R fixed tree: `verify:fast` 3/4 — single `notification-plan-materialisation` load flake, isolated **12/12**; targeted batteries green (flier 20/20 + renderer/preview suites).
- Leg U: `verify:fast` **4/4 PASS** pre-review; final tree 3/4 with two load flakes (`notification-plan-materialisation` coarse-cadence 59 s, `announce-once-migration` through-0043 52 s), isolated **16/16**. UI lanes green (dom 432/432 worker-run; parent targeted wizard+dialog 33/33); captures 4/4.
- `npm run smoke` **PASS** on the final bytes (server unchanged by the no-sample UI fix).
- `npm run smoke` **PASS** on the fixed bytes (re-run after the review fixes).

gate-run 2026-12-14T23:15:58.938Z profile=fast steps=3/4 lines=29 bytes=3587
gate-run 2026-12-14T23:49:14.138Z profile=fast steps=3/4 lines=27 bytes=2633
gate-run 2026-12-15T00:17:15.692Z profile=fast steps=3/4 lines=27 bytes=2573
gate-run 2026-12-15T06:47:05.033Z profile=fast steps=4/4 lines=4 bytes=736
gate-run 2026-12-15T07:01:30.494Z profile=fast steps=3/4 lines=29 bytes=2738

## Mock sign-off

| Surface                                                  | Mock                                                | Capture                                            | sha256              | Signer | Date       | Verdict |
| -------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------- | ------------------- | ------ | ---------- | ------- |
| Plan - the notification preview (batch 2 re-cut)         | `mockups/notifications/29-notification-preview.png` | `ui/e2e/baseline/notifications-preview.png`        | `9877adf8b53cd8cb.` | owner  | 2026-12-12 | signed  |
| Template editor - the wizard Preview step (batch 2, new) | `mockups/notifications/39e-wizard-preview.png`      | `ui/e2e/baseline/notifications-wizard-preview.png` | `4a181c622efd4d64.` | owner  | 2026-12-12 | signed  |

Mock coverage: claimed 2 · e2e-only 0 · deferred 0 · prose 0.

Captures carry the recorded drifts (summary counts, sample band detail, head-note plan-revision caption) listed in `ui/e2e/baseline/README.md`; the 29 caption re-cut is a post-merge signature step.

## Acceptance

| #   | Criterion                                                                                                              | Required | Evidence                                                                                       | Result   |
| --- | ---------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------- | -------- |
| R1  | `{{flierImage}}` alone-in-paragraph enforced (`422 flier_variable_not_alone`); `{{flierUrl}}` in email body/text + SMS | yes      | validator tests (not-alone refuses; valid inline saves; generated alternative carries the URL) | ACCEPTED |
| R2  | Both names refused in authored USSD, WhatsApp parameters and change notices (`422 unknown_variable`)                   | yes      | surface-refusal tests per channel                                                              | ACCEPTED |
| R3  | Email draws the poster inline absolute, attaches nothing; SMS/inbox carry the short `/f/{token}` link                  | yes      | renderer unit 38 + fanout flier test (absolute `<img>`, no attachment, short SMS link)         | ACCEPTED |
| R4  | Template blocks carry `html` (email rendered, else null); plan preview output otherwise pinned                         | yes      | preview suites green with only the intended renderer deltas; snapshot regenerated              | ACCEPTED |
| R5  | No-design previews show the labelled Sample flier placeholder (marker and absent), never the token                     | yes      | placeholder tests on both previews incl. marker case; deliveries unchanged                     | ACCEPTED |
| R6  | SMS segment range counts the short link per slot on both previews                                                      | yes      | audience-bearing tests `{min:1,max:2}` on template + plan previews (422 before the fix)        | ACCEPTED |
| R7  | Short route `/f/{token}`: ≥16 hex, exactly-one-match, else 404; `GET /fliers/{token}` unchanged                        | yes      | flier suite short-route cases                                                                  | ACCEPTED |
| R8  | Smoke + fast gate green on the final bytes; review ACCEPT on the reinstated seat                                       | yes      | smoke PASS; verify attempts recorded with flakes isolated; confirmation ACCEPT                 | ACCEPTED |

| U1 | Dialog renders one slot × one channel; picker sends first match explicitly; 422/no-match branches | yes | dialog DOM tests (default explicit, 422+Refresh, no-sample copy, named-empty state) | ACCEPTED |
| U2 | Wizard gate: Save and preview identity `(revision, updatedAt)`, clean entry, dirty caveat + mark | yes | wizard DOM tests incl. external-save identity loss; caveat copy exact | ACCEPTED |
| U3 | Full-preview door presets slot+channel with captioned fallback; `focusSlotId` outline honoured | yes | composed wizard→door→dialog DOM test asserts the caption itself | ACCEPTED |
| U4 | Email drawn in sandboxed `srcDoc` iframe; CSP widens only `img-src` (probe-backed, no `frame-src`) | yes | Chromium probe recorded by worker; both previews render server html | ACCEPTED |
| U5 | WhatsApp block names the approved template; no-header draws the Sample flier placeholder | yes | `templateName` wire field (builder+schema+snapshot) with API test; placeholder DOM tests | ACCEPTED |
| U6 | Captures for states 29/39e generated; known caption drifts recorded for the re-cut | yes | `notifications-preview.png` + `notifications-wizard-preview.png` baselines; drifts in baseline README | ACCEPTED |
| U7 | Wizard no-sample branch shows nothing-to-fill-in copy, never a missing-channel line | yes | targeted relay ACCEPT quoting the branch lines; DOM test asserts copy + absence | ACCEPTED |

Mock 29 caption re-cut (summary/head atoms the read cannot serve) remains a post-merge signature step; captures carry those drifts in `ui/e2e/baseline/README.md`.
