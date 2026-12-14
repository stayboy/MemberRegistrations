# Round — notifications-preview-fidelity (renderer leg, then preview UI leg)

|                        |                                                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — grill answered ("all yes", 2026-12-14); renderer leg first                                                    |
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

## Review

Pending per-leg reviews.

Seat: consistent — the grill ran on the ranked `grill-flash` rung; the worker override (cline1017 over the free rung) and the reviewer reinstatement (ollama flash, probed PROBE_OK) are owner-directed and recorded in Seats. Per-leg verdicts replace this line at each close.

## Verification

- Baseline on `075641d` before any preview code: `verify:fast` 3/4 — three load-sensitive failures (`notification-plan-materialisation` coarse-cadence, one `announce-once-migration` case, `event-audiences-migration`), isolated together with the seat tests **32/32 pass**. CI `verify` is the witness.

gate-run 2026-12-14T23:15:58.938Z profile=fast steps=3/4 lines=29 bytes=3587

## Acceptance

Pending.
