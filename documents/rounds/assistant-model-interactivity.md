# Round - assistant-model-interactivity (R3 model-interactivity spec amendments)

|                        |                                                                                                                                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - amendments written; 1214 spec review ACCEPT 2026-12-19 (REWORK findings and confirmation-pass wording fixes applied); owner approval of the amended text pending                                                     |
| Tier                   | 1 - docs-only spec amendment (model-interactivity grill round)                                                                                                                                                              |
| Mode                   | `attended` (owner answered the model-interactivity grill round 2026-12-19: Q1-Q16 "all remaining as recommended", Q4/Q6 workflow-scope notes, Q11 model+effort; refinement Q1-Q3 "all yes")                                 |
| Base                   | `92289f1`                                                                                                                                                                                                                   |
| Review rounds          | 2 (round 1 REWORK, findings applied; round 2 confirmation REWORK on two wording P2s, fixed; final confirmation ACCEPT 2026-12-19)                                                                                           |
| Gate runs in parent    | 5 (fast, docs, fast re-runs after the review fixes)                                                                                                                                                                         |
| Spec                   | `documents/specs/member-registrations-assistant.md` (AC-5, AC-9, AC-11, AC-13, AC-14, AC-18, AC-23 amended; AC-24 added; decisions 14, 16, 19 amended; decisions 21-24 added; R3/R4/R5 rows; Testing Decisions; change log) |
| Workers                | `single` (parent-authored docs)                                                                                                                                                                                             |
| Implementer            | parent ollama-cloud/deepseek-v4.1-flash:1214 (spec amendments)                                                                                                                                                              |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                                                                                      |

## Seats

| Seat        | Picked (local) | Window   | Class          | Candidate probed                    | Basis                                                                                                                                                                                         |
| ----------- | -------------- | -------- | -------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | 2026-12-19     | off-peak | `grill-flash`  | `opencode/deepseek-v4.1-flash-free` | Class lead in both periods; free rung probed `PROBE_OK` 2026-12-19; served the model-interactivity round (16 questions) and its refinement (3 questions).                                     |
| reviewer    | 2026-12-19     | off-peak | `reviewer-pro` | `opencode/deepseek-v4.1-flash-free` | Non-code spec review ranks 1214 first (AGENTS.md 3/10a as amended 2026-12-17); free 1214 probed OK; reviewed the amended text: REWORK on five P1s/six P2s, all applied; confirmation pending. |

## Grill

Grill seat: grill-flash opencode/deepseek-v4.1-flash-free (off-peak) - skill: grilling

The owner asked how model interactivity works, whether the model understands the spec and all page
functionality, and how it cuts noise and unrelated features; the seat mapped the current spec
(request path, what the model knows, palette, enforcement, gaps) and asked sixteen numbered questions.
The owner answered on 2026-12-19: **Q1-Q3, Q5, Q7-Q10, Q12-Q16 "all remaining as recommended"**;
**Q4 agreed** ("where workflow is selected from sidebar, spec should be further restricted"); **Q6
agreed** ("note workflow scoped as well"); **Q11 agreed** ("this should follow how the flash models
work; admin can choose models and effort to define these levels"). The seat then answered the two
follow-up questions and asked three refinement questions, answered **all yes**.

| Q      | Frontier (summary)                                                 | Recommendation (as answered)                                                                                                                                                                                     |
| ------ | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1     | Request envelope and conversation history                          | Stateless server; client sends bounded recent history (last 3 exchanges / 6 turns, server-capped); no flow answers/drafts/raw contacts/OTP/tokens; no server transcript                                          |
| Q2     | Palette-first dispatch and response envelope                       | Palette/pre-prompt matches execute locally with no model call; unmatched free text calls the model; typed `200` envelope; palette mode returns notice only, client renders palette                               |
| Q3     | Model output contract and closed R5 directives                     | Strict JSON: plain text + `choice`, `open_surface`, `navigate` keyed by registry ids; labels/surfaces resolved client-side; no model-authored UI/URLs/labels                                                     |
| Q4     | What the model knows                                               | Distilled server-built page-scoped capability catalogue + curated vocabulary; never the raw spec or whole 85-workflow catalogue. **Owner: workflow-selected scope further restricted**                           |
| Q5     | Keeping prompt and spec in sync, versioning, testability           | One metadata source; meta tests (ids/routes/surfaces); `PROMPT_VERSION`; offline prompt-builder/contract tests; no live-model eval harness in R5                                                                 |
| Q6     | Server-authoritative page scoping and noise filtering              | Server computes/enforces the page-scoped allowed set; prompt holds only it; off-scope ids rejected. **Owner: workflow scoped as well**                                                                           |
| Q7     | Cross-page requests and navigation                                 | Compact built-route navigation directory; at most one `navigate` to a built route or refusal; no off-page workflow execution; placeholders say "not available yet"                                               |
| Q8     | Exact page context sent, what is never sent                        | Typed minimal `PageContext` (routePattern, section, pageKind, entity kind + safe state enums); provider gets a further-minimised projection; no names/raw contacts/tokens/DOM/flow values                        |
| Q9     | Sensitive values typed into chat                                   | Client contact-value guard before any model call (FindByContact locally, placeholder/block) plus server rejection; member number only as DPA-permitted minimal id                                                |
| Q10    | Reads and tools: single-shot or server read-tool loop              | Single-shot R5, client-executed reads, no model API/database access; fixed read-tool loop deferred                                                                                                               |
| Q11    | Do Quick / Thoughtful / Deep change the prompt or only the model?  | Identical prompt/schema/context/history across levels; level selects model + effort + budget. **Owner: admin chooses models and effort; follow how the flash models work**                                       |
| Q12    | Provider resolution, fallback and invalid model output             | One configured provider endpoint with multiple allowed models; one pass through level candidates on failure or schema-invalid output; then `200` palette degradation with notice                                 |
| Q13    | Clarification, refusal and unknown intent                          | `choice` blocks over allowed ids for ambiguity; owning surface asks missing fields; short refusal + palette hint otherwise; placeholder "not available yet"                                                      |
| Q14    | Prompt-injection and trust-boundary mechanics                      | Fixed server-owned system prompt; untrusted turns/data envelope; strict schema validation; registry-resolved labels; never log prompt text                                                                       |
| Q15    | Action audit for client-executed actions                           | Chat route audits validated model proposals (`proposed`); no client outcome-reporting endpoint in R5; committed writes audited by the owning route                                                               |
| Q16    | Which pages publish page context in R5                             | Route-only fallback and no state-dependent capabilities until a page publisher exists; add publishers with capability waves                                                                                      |
| Ref. 1 | Sidebar workflow list construction                                 | Curated decision-14 Wave-1 table + registry pure selector (route + context + wave; at most three; generic/placeholder fallbacks), built in R3; Q5 is the guard, not the construction rule                        |
| Ref. 2 | Workflow-scoped prompt when a suggestion/flow selects a capability | Workflow-scoped prompt from registry `selectedCapabilityId` only, with the existing "What Is This Page?" page-explanation escape; mid-flow other-capability refusal; workflow-filtered history; invalid id `422` |
| Ref. 3 | Admin model + effort per level                                     | One effort per level (`low` / `medium` / `high`, provider-neutral), ordered model candidates, adapter-mapped; same prompt/schema across levels; spec amended now, Admin mocks 09/10 re-cut at R4                 |

## Plan

Write the answered decisions into `documents/specs/member-registrations-assistant.md`:

1. AC-5 (workflow scope is not a general page answer), AC-9 (stateless request envelope, bounded
   history, `selectedCapabilityId`/`flowContext` ids only, no names), AC-11 (per-level effort setting
   and `422`), AC-13 (effort never officer-visible), AC-14 (candidates tried with the same effort;
   schema-invalid output falls through), AC-18 (proposal audit `proposed`; palette/pre-prompt not
   counted yet), AC-23 (workflow-scoped question during a flow, refusal, page-explanation escape),
   and **AC-24** (the model-interactivity contract).
2. Decisions 14 (sidebar registry selector, R3), 16 (`assistant_settings` records effort), 19
   (`selectedCapabilityId`), and new decisions 21-24 (request/palette-first/history; prompt/scope/
   workflow scope/sidebar selector; output/clarification/provider/levels+effort; privacy/sensitive
   input/reads/audit/publishers).
3. R3 row (registry sidebar selector); R4 row (per-level effort control; Admin mock states 09/10
   re-cut and re-signed before the first Admin code commit); R5 row and claims (AC-24 and the
   model-interactivity contract); Testing Decisions additions; change log and status.
4. Design record §12 records the same answers.

Acceptance criteria (round):

1. Every answered decision appears in the spec (AC-24, the amended ACs, decisions 14/16/19/21-24,
   R3/R4/R5 rows, Testing Decisions, change log); the existing catalogue quotes still resolve.
2. Independent spec review (1214 first rung) returns ACCEPT (findings applied); owner approves the
   amended text.
3. Docs profile gate green; no code, mock, API, migration or dependency change in this round.

## Verification

| Gate         | Command                        | Result                                      |
| ------------ | ------------------------------ | ------------------------------------------- |
| fast profile | `node scripts/verify.mjs fast` | pass 4/4 (format, lint, typecheck, test)    |
| docs profile | `node scripts/verify.mjs docs` | pass 4/4 (skill, check-round, format, meta) |

Note: two full-suite `fast` test runs failed the same two API tests (`members-crud` page/query-count
aggregation and `subscriptions` legacy null-field row) under parallel-load PGlite timing; both pass
in isolation (39/39) and a full `fast` re-run passed 4/4 (signature 12:58:27Z recorded in Git
history). Recorded here per the two-re-run rule; docs profile and mock-claims are unaffected.

gate-run 2026-12-19T13:06:31.863Z profile=docs steps=4/4 lines=4 bytes=733

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                                     |
| ----- | -------- | ------ | ------- | ------------------------------------------------------------------------------------------ |
| 1     | `parent` | branch | -       | Round worktree/branch from `main`; the owner's answers open the recording round.           |
| 2     | `parent` | commit | -       | Round doc first, local only; the git-executor seat is not required for a local doc commit. |
| 3     | `parent` | commit | -       | Apply the spec-review REWORK findings (five P1s/six P2s/nits), local only.                 |

## Mock sign-off

n/a - no mock change this round (the Admin mock states 09/10 re-cut and re-sign is scheduled in R4 per
the owner's Q3 refinement answer).

## Mock parity

n/a - no mock.

## Review

**Spec review round 1 — REWORK (2026-12-19)** by the independent reviewer (`opencode/deepseek-v4.1-flash-free`,
the 1214 free rung, off-peak; non-code review ranks 1214 first). All 28 catalogue quotes were checked
as still resolving in the amended text. Findings and fixes:

- **P1-1** "effort is never officer-visible" contradicted AC-11/AC-12 (the Admin page shows effort) —
  qualified: effort is never shown in the chat window, assistant responses or error copy; visible
  only on the Admin Assistant settings page (AC-11).
- **P1-2** workflow-scoped prompt left the page-explanation escape undefined and overstated the
  composer clause — AC-23 now says the composer is for questions/commands _within the workflow
  scope_, the request carries the AC-9/AC-24 envelope plus `selectedCapabilityId`/`flowContext`,
  and the generic "What Is This Page?" entry sends a page-scoped request without
  `selectedCapabilityId`.
- **P1-3** AC-9 still named minimised tool results while R5 is single-shot — AC-9 now names the
  page/workflow-scoped prompt, typed minimal page context and bounded history, with no server
  read-tool results.
- **P1-4** Q5's `PROMPT_VERSION` and no-live-eval-harness rule were absent — added to decision 22
  and Testing Decisions.
- **P1-5** AC-18's Given overstated the chat-route audit — reworded to a chat-route validated model
  proposal (or another server-audited assistant capability action) with outcome `proposed`, the
  owning-route audit, and palette/pre-prompt not counted yet.
- **P2s**: AC-10 "unmatched free text" (palette-first); decision 23 one `navigate` at most and the
  per-level budget bucket; R3/R4/R5 claim mapping split (R3 AC-23 flow only, composer question R5;
  R4 AC-18 schema/migration, chat-route row R5; R5 adds AC-18 chat-route audit and AC-23 composer
  question); AC-5 grounded also in the built-route navigation directory; decision 22 envelope includes
  `flowContext`; Testing Decisions add per-level effort/422/Admin effort control, workflow-filtered
  history and the page-scoped escape; AC-24 adds the client contact-value guard.
- **Nits**: change-log entry names decisions 16/19, the R3/R4/R5 rows and Testing Decisions;
  decision 14 "table (above)".

Confirmation round 2 returned REWORK on two wording-only P2s (stale "tool results" passages in Solution,
Data-processor boundary, story 37 and Testing seam 1; the effort-visibility test line) plus two nits
(DOM seam effort control; duplicate Acceptance heading). All fixed: the single-shot prompt envelope is
consistent across the spec, effort visibility wording aligned, DOM seam effort control added, duplicate
heading removed. **Final confirmation: Spec: ACCEPT 2026-12-19** on the fixed text (full `c37a89f0…`,
from Problem Statement `da410c8a…`).

## Acceptance

Spec review: **Spec: ACCEPT 2026-12-19** (fixes confirmed). Gate profiles green; mock-claims 77/77.
**Owner approval of the amended text is pending** — the decisions are settled by the 2026-12-19
grill answers; the amended spec text needs the owner's explicit approval before R3. Landing awaits
the owner's word.

## Deviations

- **Admin mock re-cut deferred to R4 (owner, 2026-12-19).** The per-level effort control changes what
  the Admin Assistant page draws; the signed R2 states 09/10 stay as signed in R2 and are re-cut and
  re-signed in R4 before the Admin page's first code commit.
- **Spec amendments pending owner approval.** The grill answers settle the decisions; the amended
  text still needs the owner's explicit approval and a fresh independent spec review before R3.
