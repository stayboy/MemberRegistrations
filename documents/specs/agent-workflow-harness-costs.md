# Spec - Cutting agent costs by design: action-count levers for page workflows

**Status:** **DRAFT 2026-12-21, refreshed 2026-12-26** — captured with the `to-spec` skill from the
owner's `interview` instruction and the article text pasted in full; answers to the re-posed grill
(all yes, Q5 with the refreshed inventory) applied. **Spec review:** `reviewer-pro`
(`ollama-cloud/mistral-large-4`, both-window lead) returned **Spec: ACCEPT 2026-12-26** on the
confirmation pass after one REWORK (P1 migration number `0053_assistant`; P3 R10 timing; P3 Seats
table); reviewed full-file sha256 `67eabf4153b70ea7a7146a5929917edf72f6842993389cf046770efb6cc62003`.
**Owner approved the amended text on 2026-12-26 ("approve").** Nothing here is implemented by
this amendment.

**Sources and provenance rule.** VentureBeat, "How to cut AI agent costs without switching models
or renegotiating contracts" (Nilay Dhamsania, Dec 20, 2026;
<https://venturebeat.com/orchestration/how-to-cut-ai-agent-costs-without-switching-models-or-renegotiating-contracts>).
The URL did not fetch in this environment; NewsFusion
(<https://www.newsfusion.com/news/86100344/how-to-cut-ai-agent-costs-without-switching-models-or-renegotiating-contracts>)
confirms the same article (title, source, date; teaser only), and the owner pasted the full text on
2026-12-21 — that paste is the text this spec rests on. Every article figure is a published-rate
illustration, not a measurement of this repo. A claim attributed to the article carries its quote.
The Writer "Harness Effect" study (arXiv 2607.06906) is **not** reported by this article; it stays
background in Further Notes only.

## Vocabulary

Governing vocabulary is the article's; study terms are demoted to Further Notes. **Officer-facing
copy gets none of these terms.** "Billable action" is never applied to a seat dispatch (not
vendor-metered; seats say dispatch).

- **Billable action** — one metered unit of agent work (the article's examples: Salesforce Flex
  Credits at $500 per 100,000 credits, one agent action = 20 credits / 10¢; Microsoft Copilot
  Credits: 2 for a generative answer, 5 for an agent action, 10 for a Microsoft Graph-grounded
  answer).
- **Action count** — billable actions consumed by one typical request; the design variable.
- **Chatty (design)** — spending several actions to assemble one answer (article example:
  authenticate → record → list orders → fetch order → shipment status = 5 actions / 50¢ vs an
  integrated design's 2 actions / 20¢; at 20,000 requests/month, $4,000 vs $10,000).
- **Metered pricing** — charging per action/run instead of per seat ("seat pricing rewarded
  adoption, metered pricing rewards efficiency").
- **Business-question tool** — a tool/capability shaped around the question being answered, not the
  underlying API endpoints ("get order status" = one action vs three fragment tools = three).
- **Pre-joined data** — data a workflow routinely needs together, exposed together at the
  integration layer, cheaper than assembling it in the agent's reasoning loop.
- **Deterministic step** — identity checks, input validation and routing rules handled by ordinary
  code before the agent starts, at a fraction of the cost and with more predictable results.
- **Reasoning reserve** — routine requests to standard models; reasoning models escalated only for
  requests that need them.

## Problem Statement

As the owner building page-workflow agents (the repo seat harness, and the product assistant's
model path in R5), a budget approved per seat/officer or per brief is a guess: the bill follows how
many actions each request takes, how chatty the design is, and whether retries and reasoning are
billed on top. Procurement can discount the credit rate; it cannot negotiate how many credits each
request consumes.

Our product is **lean by construction** at R5: single-shot, no tool loop, server-built prompt,
typed minimal page context, closed output. It sits in the article's 2-credit generative-answer
bucket, not the 5-credit agent-action chain. The residual cost is narrow: **candidate attempts
per request** (each is a billable action), **turns per workflow**, and **which level is the
default** — plus the seat harness, which is not metered per action at all and measures dispatches
instead. The real gap is design-review and ownership: every page workflow should declare how it
answers the article's four levers, and a rollout should carry a measured action count with a named
owner.

Current tree (refreshed 2026-12-26): R3 deterministic pilot is on `main` behind `VITE_ASSISTANT`
(32 capability entries — 25 active and 7 named-unavailable intents — and 38 route descriptors);
R4 has not landed (latest applied migration `0051_verified_anonymous_access`; `0052_occurrence_access_code_hint` is reserved by the verified-anonymous spec, so the assistant migration is `0053_assistant`, re-checked at R4 open); R5 has not landed.

## Solution

Set the budget in design review by action count, with the integration team in the room. Every page
business workflow — one capability entry projected onto one page/route — carries a declared
**four-lever design block**, and rollout carries the article's three questions.

1. **Four-lever declaration and review gate (Q1, Q2).** Add a `design` block to each capability
   entry with five fields: `businessQuestion` (one officer question, in officer words),
   `prejoined` (closed list of pre-join sources), `deterministic` (closed list of named code
   seams), `modelUse: 'none' | 'free-text' | 'extract'`, and `minimumLevel?: 'quick' |
'thoughtful' | 'deep'` (required when `modelUse` is not `none`). Declare all 32 existing
   entries now with `modelUse: 'none'` (truthful for R3). Admission is blocked by meta tests for
   missing/shape-invalid declarations, unresolving pre-join sources, non-existent deterministic
   seams, and a model-using capability with no minimum level; and by judgement at the onboarding
   grill and spec review for a business question phrased as an API resource or verb, or a routine
   step declared model-use that could be code.
2. **Lever 1 — business-question grain (Q4–Q6).** One capability answers one officer question in
   one action: label/aliases/pre-prompt in the officer's phrase, an intent not an endpoint, at
   most one officer turn and one model call; fragments merge at the capability or through
   pre-join. All 25 active entries pass; three stay borderline with no merge now (`add-subscription`
   explain/navigate until the Welfare tab surface exists; `what-is-this-page` vs
   `explain-page-actions`; `save-and-open-member` vs `help-complete-form`); placeholder/unavailable
   intents are outside the test. **Chatty here** = any of six observable cases: a model call where
   a deterministic answer exists; asking for data the page context already carries; a clarification
   round-trip a closed `choice` in the same response would avoid; one intent split across two
   capabilities; vague aliases causing palette misses; candidate attempts above one. Sub-questions
   may appear only as deterministic flow steps or a closed `choice` inside the single response —
   never a second model call. API nouns are refused in officer copy.
3. **Lever 2 — pre-join the data (Q7–Q9).** The R5 prompt builder assembles in fixed order: fixed
   system instruction; route descriptor (section, label, purpose, pageKind); route capability
   catalog (workflow-scoped to the selected capability plus a short page description); compact
   navigation directory; vocabulary terms; **the typed page-context projection — only fields the
   capability declared** (on `/members/:memberNo`: `memberNo`, `verification`, `archived`,
   `hasUnprovenContact`, `confirmed`; **`displayLabel` explicitly excluded** — AC-9 forbids member
   names); selected capability + `flowContext` metadata; bounded history (last three,
   workflow-filtered); extract mode only: tokenised paste and closed field map in the untrusted
   envelope. Pre-join issues no DB/API read: lazy after the model are gateway reads, member search,
   contact values, owning-surface data, the in-memory handoff and form state; the assistant caches
   nothing. Never pre-join: full registry, off-route capabilities, raw spec, member names/contacts/
   records, drafts/form state, alias list. `prejoined` is a closed enum (`route-descriptor`,
   `page-context:<field>`, `capability-catalog`, `navigation-directory`, `vocabulary`,
   `selected-capability`, `history`, `extract-envelope`) with meta tests resolving each source;
   the onboarding bundle's route descriptor, page-context publisher and prompt metadata are the
   contract.
4. **Lever 3 — keep deterministic steps out of the agent (Q10–Q12).** **MUST be deterministic**:
   palette matching and sidebar/pre-prompt click; page explanation (`what-is-this-page`,
   `explain-page-actions`); `find-related-page` and navigation; guided flow steps, validation,
   summary, handoff; Quick Paste parser; owning-surface opens; typed confirmations;
   unavailable/placeholder replies; contact guard/tokenisation; candidate-attempt cap. **MAY call
   the model**: unmatched free text; ambiguity `choice` in the same response; "why/rule" questions
   beyond descriptor copy; consented extraction (`mode: 'extract'`); workflow-scoped free-text
   question. Each of the 38 route descriptors gains an authored reviewed `explanation` (one or two
   sentences from its purpose and built surfaces); `explain-page-actions` derives from the route's
   capability list; both generic explain capabilities stay zero-action at R5; only signed states
   that draw explanation text are re-cut (check baselines first). DOM tests assert no
   `/v1/assistant/chat` request for palette match, pre-prompt, sidebar click, deterministic
   explanation, guided flows, unavailable replies and contact guard; a meta test asserts each
   built route's explanation equals its descriptor copy; the R5 prompt-builder test asserts
   palette-first and that `modelUse: 'none'` never appears in a request payload.
5. **Lever 4 — reserve reasoning models (Q13, Q14).** Effective level = the higher of the requested
   level (the admin default unless the officer selected another) and the capability's declared
   minimum; effort stays the per-level admin setting;
   `modelUse: 'none'` declares no level. Criteria: Quick = short registry-grounded explain/navigate
   on one capability; Thoughtful = disambiguation among allowed capabilities or a rule "why" answer
   with bounded history; Deep = consented extraction from a messy paste or multi-field proposal
   mapping; seed guidance: default Quick. No automatic cross-level escalation — the candidate pass
   stays inside the chosen level, capped at two attempts (Fences, item 7); escalation only via
   officer level choice or a closed choice in the same action. Compare levels per completed
   workflow, not per action price (a Quick request degrades to palette = spend with no
   completion). The R4 Admin page lists each model-capable capability's declared minimum level
   read-only, inside the re-cut of mocks 09/10 R4 already schedules; `modelUse: 'none'` omitted.
6. **Measurement, rollout and ownership (Q3, Q15, Q18).** Product unit: **actions per answered turn
   = 1 + failed candidate attempts**, counted per capability from the R4 `actions` counter and the
   proposal audit; per-officer/per-level budget stays an abuse fence, not a forecast. Seat harness
   unit: **dispatches per finished task per class**, with retries counted separately; tokens stay
   `unreported`; no fabricated figures. Ledger: `## Cost ledger` in the round doc, one row per
   dispatch, six fields (seat class, model, outcome incl. `failed-limit`, wall-clock if known,
   tokens or `unreported`, skills loaded), shape-checked by `check-round` R10; first three ledger
   rounds are baseline; **no AC states a percentage**. Rollout gates for a model-using capability:
   (i) actions per answered turn counted per capability, parent reconciles counter against invoice
   for the first billing cycle; (ii) R5 plan carries one arithmetic line — expected actions per
   answered turn, answered turns per completed workflow, monthly volume, cost at 3× volume and 2×
   actions — written before daily caps are chosen; (iii) the shipping round names the action-count
   owner and drift path (ledger review at round close); automated drift alert goes to the backlog.
   Deterministic capabilities are admitted without these three. Palette coverage — the cheapest
   lever (0 actions) — is accepted as unmeasured: no new telemetry; aliases and pre-prompts judged
   by officer feedback.
7. **Fences (Q19).** Existing family unchanged: probe once per seat per day, two test re-runs then
   park, one candidate pass then palette, per-officer/per-level Postgres budgets, paste cap and
   extraction budget. **Add one fence: at most two candidate attempts per request, configurable
   down to one** (a priced fence — each attempt is a billable action — and the one exception to the
   baseline rule). Add the sentence: **cancelling a request stops the wait, not the action.** The
   12-brief git cap is a **consent fence, not a cost model**; ledger rows are the measure.
8. **Cache-shape and study-only items (Q20).** Dropped from the Solution: under per-action billing,
   caching reduces tokens inside an action, not action count; it matters only if the pinned R5
   provider bills tokens and advertises caching (prefix-equality test only then). Study terms are
   demoted to Further Notes.

## User Stories

1. As the owner, I want every page workflow to declare its business question, pre-joined data, deterministic steps, model use and minimum level, so that the four levers are adoption criteria rather than background.
2. As the owner, I want admission blocked mechanically for an incomplete declaration and by review for an API-shaped business question, so that chatty fragments never enter the registry.
3. As the owner, I want the R5 prompt to pre-join only declared sources, exclude member labels, and never read the database on the model's behalf, so that assembly happens in code with privacy intact.
4. As the officer, I want page explanations, palette answers, guided flows and confirmations to run without a model call, so that routine work costs zero billable actions.
5. As the owner, I want a capability's declared minimum level to raise the admin default rather than be undercut by it, so that reasoning is reserved for requests that need it without changing any model ranking.
6. As the owner, I want at most two candidate attempts per request and honest abort copy, so that a provider hiccup cannot triple a request's bill.
7. As the owner, I want actions per answered turn measured per capability and reconciled against the invoice, so that rollout is approved on measurement, not a guess.
8. As the owner, I want the R5 plan to carry a 3× volume / 2× actions arithmetic line before daily caps are chosen, so that the budget is set in design review.
9. As the owner, I want each model-using workflow to name its action-count owner and drift path, so that efficiency survives go-live.
10. As a parent session, I want a round-doc cost ledger with dispatches per finished task per class and `failed-limit` recorded, so that seat-harness changes are judged on outcomes.
11. As a reviewer, I want the four-lever declaration and the zero-model-call tests in the onboarding bundle, so that a new page workflow cannot skip the levers.
12. As the owner, I want the interview vocabulary recorded with provenance and the study terms demoted, so that one vocabulary governs and nothing is attributed to the article without a quote.

## Implementation Decisions

- **Ownership (Q17).** This file is the rationale, vocabulary and provenance record. Every rule
  goes to its owner: four-lever declaration, effective level, deterministic explanation, action
  counter and attempts cap into `member-registrations-assistant.md` (decision 28 + AC-26, AC-9 and
  AC-14 amendments); declaration checklist and meta tests into the onboarding skill; ledger into
  `documents/rounds/README.md` with one pointer in `AGENTS.md` §10; fence numbers stay in
  `orchestrator-policy.md`.
- **Declaration (Q1, Q2).** The `design` block sits on `AssistantCapability`; the R5 server mirror
  carries `prejoined` and `minimumLevel`; all 32 existing entries declare `modelUse: 'none'` now.
- **Pre-join and page context (Q7–Q9).** The prompt order and the `displayLabel` exclusion are
  contract-tested; `prejoined` is a closed enum resolved by meta tests.
- **Deterministic page explanation (Q11, Q12).** Authored copy on all 38 route descriptors;
  zero-model-call assertions.
- **Levels (Q13, Q14).** Effective level = max(admin default, capability minimum); no automatic
  cross-level escalation; R4 Admin read-only minimum list; compare per completed workflow.
- **Measurement and ledger (Q3, Q15, Q18).** Actions per answered turn = 1 + attempts; seat
  dispatches per finished task per class; round-doc ledger six fields; three-round baseline; no
  percentage ACs; rollout gates (measurer, arithmetic line, owner/drift path); palette coverage
  unmeasured by design.
- **Fences (Q19).** Attempts cap ≤ 2 configurable down to 1; abort stops wait not action; existing
  family unchanged; 12-brief consent fence.
- **Staging (Q22).** Now (docs): this spec, assistant spec amendment (decision 28 + AC-26, AC-9/14
  amendments, R4 row migration `0053_assistant`), onboarding skill, rounds README ledger, AGENTS
  §10 pointer. R4: `design` block on all 32 entries (`modelUse: 'none'`) and meta tests; `actions`
  counter in `0053_assistant`; `check-round` R10 ledger guard + meta test; read-only minimum-level
  list on Admin (mocks 09/10 re-cut R4 already schedules). R5: deterministic page explanation,
  effective-level resolution, attempts cap ≤ 2, four-lever declaration consumed by the prompt
  builder, R5 plan arithmetic line before daily caps, prefix equality only if caching is claimed.
  Deferred: drift alerts, invoice-reconciliation automation, per-run token attribution, palette
  analytics, any percentage AC.
- **No model switching as the fix.** Rates, contracts and rankings are unchanged by this spec.

## Testing Decisions

- **Offline-testable criteria:** deterministic share (`modelUse: 'none'` per route — meta test);
  pre-join resolution (meta test); zero-model-call paths (DOM tests); explanation copy equals
  descriptor (meta test); actions counter record (R4 contract test) and minimum-level resolution
  (R5 server unit test); no-write and owning-surface submit (DOM tests); accessibility
  (DOM/Playwright/axe).
- **Human judgement:** business-question grain (onboarding grill); palette coverage (no counter);
  cost sensitivity at 3×/2× (R5 plan arithmetic line); post-live owner named (round doc). Task
  completion is approximated by validated-proposal audit rows per capability.
- **Process seam:** round-doc ledger shape via `check-round` R10 plus a meta test. No live-model
  evaluation harness; **no AC states a percentage saving**. A passing round proves the count was
  recorded and the cap held; the owner judges cost across rounds.
- **Prior art:** `scripts/check-round.mjs` meta guards; R5 prompt-builder tests in the assistant
  spec Testing Decisions; `assistant_usage` counters and the action audit (R4).

## Out of Scope

- Switching models, renegotiating contracts/rates, or changing seat rankings.
- Provider-side prompt-caching billing changes, batch APIs, or new dependencies.
- Reopening R4's schema beyond the `actions` counter riding inside `0053_assistant`; per-run token
  attribution is deferred.
- Product behaviour changes beyond the four-lever declaration, deterministic explanation, levels,
  attempts cap, measurement and budgets.
- Quoting the Writer study's harness percentages as targets; they are separate background.

## Further Notes

- **Article fidelity:** figures (Salesforce $500/100,000 Flex Credits, 20 credits = 10¢ per agent
  action; Microsoft 2/5/10 Copilot Credits; $4,000 vs $10,000/month at 20,000 requests;
  enforcement at 125% of prepaid capacity; Microsoft 365 Copilot licence nuance) are the article's
  published-rate illustrations, not measurements of this repo. The teaser framing — the first AI
  agent budget approved is a guess because the bill depends on how many things the agent does —
  is the article's own; the per-workflow-run unit is our inference.
- **Study-only background (not the article, not governing):** Writer "Harness Effect" paper
  (arXiv 2607.06906) — harness (orchestration around a model), tokenmaxxing, harness leverage,
  cache-shape discipline, failure-spend governance, observation masking, capped summary, cost per
  successful task, CPM. Caching reduces tokens inside an action, not the number of actions; it
  matters only if the pinned R5 provider bills tokens and advertises caching.
- **Local evidence:** recent rounds' pain was rung exhaustion and re-dispatch (free-rung limits,
  weekly provider limits, parent-executed git chains), which supports measurement and failure
  fencing first — the article's own order.
