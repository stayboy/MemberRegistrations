# Spec - Page-aware officer assistant (chat, voice, generative UI)

**Status:** **APPROVED 2026-12-17** by the owner ("spec approved"), after the owner answered the
`grill-flash` round "all as recommended" (Q1–Q18) and gave three direct instructions the same day:
the sidebar suggested-workflows block (top 3 most-used workflows likely on the page, pre-prompting
and initiating the workflow in the floating chat window); the admin-defined AI LLM with a 3-step
(3-level) priority setting against top models that the user toggles to improve the model's
intelligence, model priority/identity unknown to the user; and the admin-role clarification ("it
requires admin role alright. make it open for now, until auth feature gets in"). Model selection
itself follows the repository's existing seat instructions and adds no rule here. Synthesised with
the `to-spec` skill from the 2026-12-17 conversation; there is no GitHub issue tracker in this repo
(AGENTS §13), so the spec lands in `documents/specs/`. The local, git-ignored design record and the
verbatim grill round live in `mockups/chat-directive-panel.md`; this file is the durable record.

**Spec review:** `ollama-cloud/deepseek-v4-pro:0813` — **ACCEPT 2026-12-17** on the revised text
(independent session; initial FINDINGS with five P2 clarifications → confirmation FINDINGS with two
residual P2s → ACCEPT; a peak-window addition was briefly added and then removed at the owner's
direction — model selection is already owned by the repository instructions and adds no rule here —
and the retained findings plus the revised text were confirmed clean). Reviewed revision: content
from `## Problem Statement` to end, sha256
`3a031fc861c23b1ca0d3bc42e6ee9d9db2befc6076da75030032ee090c8b6d42` (LF, trailing whitespace trimmed,
BOM dropped). A behavioural spec without this review never reaches an implementer (AGENTS §2;
orchestrator skill step 1b).

**Related:** `member-registrations-ui.md` (shell pointer + sidebar-block shell amendment),
`member-registrations-api.md` (no-store, append-only, If-Match; amendment if a route is added),
`member-registrations-member-record.md` (verification, purge), `member-registrations-event-notifications.md`
(publish opens the plan, typed SMS acknowledgement, event lock), `member-registrations-ussd.md`,
`agent-workflow-harness-costs.md` (action-count design rationale, vocabulary and provenance),
`ui-patterns.md`, `documents/agents/component-first.md`, `documents/agents/parallel-ui-api.md`.

**2026-12-17 R1 amendment:** the owner answered the implementation `grill-flash` round **"all yes"**
and added **"put this under feature flag"**. This amendment adds `## Change log` and
`## Delivery rounds` (R1–R6, the AC→round table, the implementation-round decisions and the
feature-flag rule); AC-1…AC-22 and the 2026-12-17 behaviour decisions are unchanged. The owner
directed 2026-12-17 that this R1 spec review runs on the 1214 build of the peak-selected provider
(`cline-pass`); the review returned **ACCEPT 2026-12-17** after four P2 findings were applied and a
confirmation pass (reviewed assistant content from `## Problem Statement` to end sha256
`925aba03a1ead5e9487e6d2c988d069ce45cfaeee6e83fa624ebbae547cf6be0`; the UI amendment was reviewed
in the same session). **Owner approved the amended text on 2026-12-17.**

**2026-12-17 R2 amendments:** the owner's R2 instructions and the answered grill rounds added the
mock-home change (`mockups/chat-assistant/`), the sidebar pin, the composer reference (squared 4px
Fluent input, mic/Read Aloud unavailable until R6, disclaimer, level menu), the level labels
`Quick` / `Thoughtful` / `Deep` (naming grill results dropped), AC-11 default-level validation,
AC-13 menu control and unconfigured item, AC-17 closing clears / route change keeps, decision 14
route-aware trios and usage-frequency ranking, the guided prefill flow (AC-23, decision 19; step
cards of 3-4 registry-defined fields at once, client-only answers, in-memory handoff to the owning
page/dialog/drawer; CopilotKit and A2UI not adopted), and the Microsoft Agentic-UI refinement
(decision 20; typed closed block model and lifecycle, typed client-owned frontend actions,
proposal-vs-committed boundary, non-streaming R5 with pending/abort, safe registry-only
`flowContext`, no reasoning/tool-call blocks; R2 thirteen states, R3 guided-flow engine and
exemplars). Direct owner refinements of the same day also set the composer (squared 4 px Fluent input, mic/Read
Aloud unavailable until R6, disclaimer, compact level menu), `Cancel Flow` in the panel header,
flow states on a 480x680 floating panel (other states 420x560), and the rejection of a side drawer
(the floating panel stays so hide/show reveals the owning form underneath). **Owner approved the
amended text on 2026-12-17 ("approved").** The fresh independent spec review before R3 was run by the `reviewer-pro` seat
(`ollama-cloud/deepseek-v4-pro:0813`) and returned **Spec: ACCEPT 2026-12-17** after its five P2s
were applied and confirmed (text at ACCEPT: full sha256
`f25239b960ce22ca66f5a538c627316749c98ec2127be0580ce0ce75bb0b331f`, from `## Problem Statement` to end
`1353b08ee3e67942edc5b638a1b49fbadf616c2b58e983f8107dd0cd738018a1`); two later non-behavioural
wording fixes (the R4 "toggle" shorthand and this review note) were confirmed by the same seat).

**2026-12-19 R3 model-interactivity amendments:** the owner answered the model-interactivity
grill round (Q1-Q16 all as recommended, Q4/Q6/Q11 with the workflow-scope and effort notes) and its
refinement round (Q1-Q3 all yes). This adds AC-24, decision 21-24, the workflow-scoped prompt and
`selectedCapabilityId`, the registry sidebar selector in decision 14, the per-level `low | medium | high`
effort setting in AC-11/AC-14/decision 16 (the Admin mock 09/10 are re-cut at R4), the AC-5/AC-9/
AC-11/AC-13/AC-14/AC-18/AC-23 amendments, the R3/R4/R5 row updates and the Testing Decisions
additions. **Owner approved the model-interactivity amended text on 2026-12-19; the fresh
independent spec review returned Spec: ACCEPT 2026-12-19** after its findings were applied and
confirmed.

**2026-12-19 workflow-onboarding amendments:** the owner answered the workflow-onboarding grill
round **all yes**, with Q2 agreed (the onboarding bundle is codified and meta-test enforced; where
the owning membership surfaces are already built it is declaration, metadata and tests, not a new
surface) and Q5 modified (the sidebar shows **up to five** eligible suggestions, with `View more...`
opening a `DialogShell` dialog for the remainder). This adds decision 25, updates AC-2/AC-3, decision 14, the
R3 row and Testing Decisions, and the UI shell pointer. Owner approved the onboarding amended text on 2026-12-19; the fresh independent spec review
returned **Spec: ACCEPT 2026-12-19**.

**2026-12-19 View more dialog amendment (owner):** the owner directed "display workflows in dialog as grid, instead of dropdown with a little more context for user judgment in selection", chose option 2 with a search box, and added "where there are workflows, i expect a pager". The `View more...` `DialogShell` now shows all eligible workflows on the page in a paginated two-column context-card grid with a search box and one-line descriptions; the onboarding summary above is superseded on that dialog.

**2026-12-26 action-count design amendment:** the owner directed an `interview` on the VentureBeat
article "How to cut AI agent costs without switching models or renegotiating contracts" (Nilay
Dhamsania, Dec 20, 2026; full text pasted by the owner 2026-12-21) and answered the re-posed
four-lever `grill-flash` round Q1-Q22 all as recommended, with Q5 agreed, plus "more happened since
spec. merge to main and refresh". This adds decision 28 and AC-26, amends AC-9, AC-10, AC-11,
AC-14 and AC-24, decisions 16, 22-25, the R4/R5 delivery rows, Testing Decisions and Out of Scope,
and corrects the R4 migration number to `0053_assistant` (on 2026-12-26 the latest applied
migration is `0051_verified_anonymous_access` and `0052_occurrence_access_code_hint` is reserved by
the verified-anonymous spec; re-check the next free number at R4 open). The article's four design
levers become an explicit per-capability
`design` declaration and review gate; deterministic paths stay zero-action including page
explanation from route-descriptor copy; effective level is the higher of the requested level and
a capability's declared minimum; R4's `assistant_usage` gains an `actions` counter; candidate
attempts are capped at two (configurable down to one); and the round-doc `## Cost ledger` lands in
`documents/rounds/README.md`. Model switching, contract negotiation, cache-shape in the Solution,
percentage ACs and automatic cross-level escalation are rejected; the Writer study stays
background only in `agent-workflow-harness-costs.md`. **Spec review:** `reviewer-pro`
(`ollama-cloud/mistral-large-4`, both-window lead) returned **Spec: ACCEPT 2026-12-26** on the
confirmation pass after one REWORK (P1 migration number corrected to `0053_assistant`; P3 R10
timing; P3 Seats table); reviewed revision (from the `## Problem Statement` heading to end) sha256
`ccd23466d35faa6d7b10ac7290966c1910681719e56bf0458e28be18576671e3` (full-file sha256 at ACCEPT
`60b85d16962e8a2dca47f8f18587e0f3cf779e2d31718724adf0d924bc66fcd9`; this status note is outside
the reviewed slice). **Owner approved the amended text on 2026-12-26 ("approve").** This round
writes docs only; its commit, push, PR and merge, and any R4/R5 implementation, each need the
owner's separate explicit word.

## Change log

- 2026-12-26 (action-count design amendment; owner answered the re-posed four-lever `grill-flash`
  round Q1-Q22 all as recommended with Q5 agreed, and directed "more happened since spec. merge to
  main and refresh"): records the VentureBeat article's four design levers as an explicit
  per-capability design declaration and admission gate, with the rationale, vocabulary and
  provenance in `documents/specs/agent-workflow-harness-costs.md` (article terms adopted there;
  Writer "Harness Effect" study terms demoted to Further Notes only; officer-facing copy gets none
  of these terms; "billable action" is never applied to a seat dispatch). Adds decision 28 and
  AC-26; amends AC-9 (fixed pre-join prompt order, declared page-context fields only, `displayLabel`
  explicitly excluded, no DB/API read during prompt assembly), AC-10 (abort copy: cancelling stops
  the wait, not the action), AC-11 (R4 Admin read-only declared-minimum-level list), AC-14
  (effective level = higher of requested level and capability minimum; at most two candidate
  attempts, configurable down to one; no automatic cross-level escalation), AC-24 (same pre-join
  order and `modelUse: 'none'` never in a request payload); decisions 16 (`0053_assistant`,
  `assistant_usage.actions`), 22-25 (`design` block and route-descriptor `explanation` in the
  onboarding bundle; fixed pre-join order; attempts cap and effective level in provider
  resolution); R4/R5 delivery rows; Testing Decisions; Out of Scope. Adds the 32-entry design
  declaration (25 active, 7 named-unavailable intents, all `modelUse: 'none'` now), authored
  `explanation` copy on all 38 route descriptors, deterministic zero-model-call assertions, R4
  read-only minimum-level list inside the already-scheduled mocks 09/10 re-cut, `actions` counter
  and `check-round` R10 ledger guard in R4, R5 arithmetic line (3× volume / 2× actions) before
  daily caps, and the round-doc `## Cost ledger` (dispatches per finished task per class, six
  fields, tokens `unreported`, first three rounds baseline). Rejected: switching models or
  renegotiating rates; provider prompt-caching changes or batch APIs (cache-shape dropped from the
  Solution; Further Notes conditional only); automatic cross-level escalation; percentage cost
  ACs; palette analytics/telemetry; reopening `orchestrator-policy.md` or the accepted
  `.github/merge-policy.md` `interview` row. Pending independent `reviewer-pro` spec review and
  owner approval before any implementation.

- 2026-12-19 (R3 mock review; owner instruction "display workflows in dialog as grid, instead of dropdown with a little more context for user judgment in selection", choosing option 2 with a search box, and adding "where there are workflows, i expect a pager"): the `View more...` `DialogShell` now shows all eligible workflows for the page as a responsive two-column context-card grid (workflow label plus one-line description for judgment) with a search box filtering by Title Case label and one-line description (case-insensitive trimmed substring; resets to page 1) and a four-card pager (Prev/Next plus page indicator; pager absent in the no-match empty state; Prev/Next disabled on a single page), instead of listing only the remaining entries; the sidebar itself still shows up to five entries plus `View more...`, and selecting a card behaves like a sidebar suggestion. Updates AC-2, AC-3, decisions 14/26, the Implementation Decisions sidebar bullet, Testing Decisions and mock state 15; UI 4.2 rule 9 and AC-67 mirrored. Owner approved the instruction on 2026-12-19; the independent 1214 spec review returned **Spec: ACCEPT 2026-12-19** after its findings were applied and confirmed (a post-review wording fix changed AC-2's "disabled" to "inactive" to satisfy the mock-claims absence/state guard; meaning unchanged). Owner approved the amended text on 2026-12-19 ("signed and approved").
- 2026-12-19 (R3 planning grill, 18 questions; owner answers: Q3 agreed with an admin-ranking
  addition, all others yes; follow-up Q7/AC-23 grill, 15 questions, owner answered all yes with
  "what must be done clientside must be adhered to. where agent needed, must not be restricted",
  after fixing `dob`, `gender` and `placeOfResidence` as required fields). Adds:
  - **R3 pilot build and proof decisions** (decision 26): the R3 capability inventory and tiers;
    Verify Membership explain-only in R3 with a new `ConfirmDialog` around Restore; six curated slots (seven declared ids, state-conditioned slot 1) on `/members/:memberNo` (ranks 4-6 Manage Contacts, Edit Member, Archive Member); the
    `View more...` `DialogShell` dialog listing the remainder only; the `45vh` capped, internally
    scrolling expanded block; the composer-as-palette matching/contact guard; the three-card
    required-only Add a New Member flow (Identity / Personal / Reach) with the contact-or-guardian
    branch, deterministic Quick Paste pre-step and client-owned `proposal` block; the Log a Call
    `LogCallDialog` `initial` prefill prop; the AppShell in-memory handoff and `?step=review` landing;
    the `PageContext` shape; the onboarding bundle, route descriptors and server id mirror meta
    tests; `VITE_ASSISTANT` only in R3 (with a second flag-on capture build); panel without the
    level menu in R3; re-cut states 05, 06 and 11-13 plus new states 14-19, baselines and the AC proof
    table.
  - **Admin sidebar ranking** (owner, 2026-12-19): amends decision 14, decision 16, decision 25 and
    adds AC-25 - the curated order is the default; an authenticated officer reorders the eligible
    capabilities per curated route on `#/admin/assistant` (R4), stored church-wide in
    `assistant_settings.sidebar_order` (JSONB route pattern -> ordered capability ids), validated
    (unknown route/id, duplicate), `no-store` and audited; eligibility, wave and context still
    filter; the override never adds, hides or enables a capability; generic/placeholder trios keep
    their fixed three entries; R3 builds the selector's optional per-route override seam over the
    curated default. The old "never admin-edited / stay static" wording is retired.
  - **Required create-member fields** (owner, 2026-12-19): `dob`, `gender` and `placeOfResidence`
    become required on the `POST /v1/members` create contract, the owning add/edit form and the
    assistant flow (identity/validation changes in the API, UI and member-record specs); the update
    contract stays partial while the edit form requires them on save; existing members missing them
    are completed on next edit (no backfill migration); the member import, `POST /v1/visitors` (first-time visitor registration) and USSD registration approval are documented exceptions until a data-quality round. The create form's `gender`
    default `undisclosed` is removed (explicit choice; `undisclosed` remains a selectable value);
    `MemberFormValues.gender` becomes `Gender | ''`.
  - **Model extraction and the agent boundary** (owner, 2026-12-19): amends AC-7, AC-8, AC-9,
    AC-10, AC-13, AC-19, AC-23, AC-24 and decisions 19-24, plus the data-processor boundary and the
    onboarding bundle (decision 25) - the flow's step answers, draft and summary remain
    client-side and are never sent to the model; where a capability declares an extraction source,
    an officer-initiated `Extract with the Model` action after per-paste consent naming the data
    processor may send the pasted source text with contacts and member numbers tokenised
    (`[[phone-1]]`, `[[email-1]]`, `[[member-1]]`) through the existing R5 `/v1/assistant/chat`
    extraction mode; the model returns one closed `ScrapedMemberDraft` (`extract_member`) rendered
    in the same client-owned `proposal` block (`proposed` -> `accepted`/`dismissed`, per-field
    edit/drop, `Use These Details`, `Discard`), never a write and never invented identifiers;
    deterministic Quick Paste stays the default and the no-model fallback; DPA/no-training/
    no-retention is signed before R5. Client-side duties (deterministic palette, zero writes,
    owning-surface submit, contact guard/tokenisation, memory-only draft, no PII logs/storage) are
    adhered to without exception; where the model/agent is needed for intelligent features it is
    not restricted beyond the security, privacy and closed-schema boundaries.
  - Updates the R3 (deterministic, now also the required-field contract/form change; still no
    server route, model call or migration), R4 (sidebar ranking storage/Admin UI), R5 (extraction
    mode, tokenisation, consent, DPA, `extract_member`), Testing Decisions, the Curated Wave-1
    suggestions table and the AC proof table; adds decision 27 (required create-member fields).
    Owner approved the amended text on 2026-12-19 ("approve and land"); the fresh independent spec review returned **Spec: ACCEPT 2026-12-19** after its findings were applied and confirmed.
- 2026-12-17 (R1 implementation-round amendment; owner answered the implementation grill round
  "all yes" and instructed "put this under feature flag"): adds `## Delivery rounds` (R1–R6 and the
  AC→round table), the 18 implementation-round decisions, and the assistant feature-flag rule
  (`VITE_ASSISTANT` and `ASSISTANT_ENABLED`, both off by default, gating every assistant surface,
  route, model call and voice path). No change to AC-1…AC-22.
- 2026-12-17 (R2 mock home, owner instruction "keep all mocks cut in 'chat-assistant' folder"): all
  R2 mocks live in `mockups/chat-assistant/`, including the shell re-cut states, together with
  `documents/mock-claims/assistant.json`. The R2 row and decision 6's `mockups/v2-shell/` +
  `mockups/assistant/` split is superseded. Artifact location only; no AC change.
- 2026-12-17 (R2 owner refinements): the sidebar Assistant block is pinned at the bottom of the
  sidebar, immediately above the Date and time footer; the composer is a squared 4 px Fluent input
  with unavailable mic/Read Aloud until R6, the disclaimer line and the compact `Quick` /
  `Thoughtful` / `Deep` menu; `Cancel Flow` sits in the panel header top right; flow states render
  on a 480x680 floating panel, other states 420x560; a side drawer was considered and rejected (the
  floating panel stays so hiding/showing reveals the owning form underneath); the R2 set is thirteen
  states.
- 2026-12-17 (R2 mock amendment, owner instruction "level 1-3, too bulky ... adopt a menu dropdown"):
  AC-13's intelligence control is a compact Fluent menu button showing the current level, whose menu
  lists the three Title Case levels, replacing the three-button control. Persistence, the `{ level }`
  payload and the `422` refusal are unchanged; no other AC changes. Owner approved the amended text on
  2026-12-17; the fresh spec review is recorded in the R2 amendments status paragraph.
- 2026-12-17 (R2 surface grill round; owner answered "all other yes", agreed Q10 and confirmed Q9 as
  Admin-page-only model editing): AC-11 saves a non-default level empty as not configured while
  refusing a default level with no valid candidate or an invalid entry; AC-13 marks an unconfigured
  level as not configured and not choosable in the menu; AC-17 records that closing the panel (unmount) clears the transcript
  and a route change with the panel open keeps it; decision 14 records the two route-aware trios and
  that the curated suggestions are prefilled from the specs and features and reviewed against usage
  frequency as use accrues. Owner approved the amended text on 2026-12-17; the fresh spec review is
  recorded in the R2 amendments status paragraph.
- 2026-12-17 (R2 mock rename, owner instruction: drop the naming grill results and use "Quick /
  Thoughtful / Deep" without Standard/Enhanced/Maximum): the three level labels become `Quick`,
  `Thoughtful`, `Deep` everywhere (composer trigger, menu, Admin group headings and default-level
  select); the visible `Level 1-3` numerals and Standard/Enhanced/Maximum tier words are dropped.
  The stored enum, `mr.assistant.level.v1` and the `{ level: 1 | 2 | 3 }` payload are unchanged,
  and the unconfigured trigger reads `<level> · Not configured`. The naming grill round is
  discarded. Owner approved the amended text on 2026-12-17; the fresh spec review is recorded in the R2 amendments status paragraph.
- 2026-12-17 (R2 further grill round, owner answered Q2 adapted and all other Q1-Q10 as
  recommended): adds the **guided prefill flow** - a new AC-23, AC-7/AC-8/AC-9/AC-17/AC-22
  amendments, decision 19 (registry `intake` declaration, generic `GuidedFlowBlock`, step cards of
  3-4 fields at once, shared validators, in-memory handoff to the owning page/dialog/drawer, R3
  engine with the Add a New Member → `MemberFormPage` page exemplar and Log a Call → `LogCallDialog`
  dialog exemplar), the R2 set grows to thirteen states (guided-flow step, validation, summary), and
  the A2UI/CopilotKit rejection recorded in decision 18. Refined from the Microsoft "Build Agentic
  UI" patterns (typed blocks rendered by the app, frontend actions owned by the client,
  human-in-the-loop as the application boundary, client-only state, protocol-informed not coupled).
  Owner approved the amended text on 2026-12-17; the fresh spec review is recorded in the R2 amendments status paragraph.
- 2026-12-17 (Microsoft Agentic-UI refinement, owner "all yes" on the refinement grill round; peak
  `grill-flash` seat 1214 build on `cline-pass` after the free 1214 rung hit its usage limit): adds
  decision 20 (typed closed client block model with per-kind lifecycle; typed client-owned frontend
  actions; proposal-vs-committed boundary; client-only answers with registry-derived `flowContext`
  only; non-streaming R5 responses with pending block and abort; no reasoning/tool-call blocks;
  composition boundaries; no .NET/AG-UI/Blazor dependency), amends AC-8/AC-9/AC-10/AC-19/AC-22/AC-23,
  and re-cuts flow states 11-13 to show `Cancel Flow` (inventory stays thirteen states). Owner
  approved the amended text on 2026-12-17; the fresh spec review is recorded in the R2 amendments
  status paragraph.
- 2026-12-19 (R3 model-interactivity grill round; owner "all yes" with Q4/Q6 workflow-scope notes and Q11 model+effort, refinement Q1-Q3 all yes): adds AC-24 and decisions 21-24 (stateless request envelope with bounded client history; palette-first dispatch; server-built page-scoped and workflow-scoped prompts from registry metadata with a built-route navigation directory and no raw spec/catalogue; closed output choice/open_surface/navigate with registry-resolved labels and clarification; provider endpoint with one pass through candidates then palette; per-level effort low/medium/high mapped by the adapter; typed minimal page context and sensitive-input guard; single-shot reads; proposal audit; route-only fallback), amends AC-5/AC-9/AC-11/AC-13/AC-14/AC-18/AC-23 and decisions 14/16/19, updates the R3/R4/R5 rows and Testing Decisions, and adds the decision-14 sidebar selector (R3) and the effort control with Admin mock 09/10 re-cut at R4. Owner approved the model-interactivity amended text on 2026-12-19; the fresh independent spec review
  returned Spec: ACCEPT 2026-12-19 after its findings were applied and confirmed.
- 2026-12-19 (workflow-onboarding grill round; owner all yes, with Q2 agreed and Q5 modified to show
  up to five suggestions): adds decision 25 (static-built capabilities/pages, one meta-test-enforced
  onboarding bundle, reviewed prompt metadata, reviewed route descriptors, affected-states-only mock
  parity, CI validation job plus owner spec/mock/PR approval, rejection of runtime generation or
  enablement, deferred narrow per-capability override, optional offline scaffolding, and batching by
  page/topic); updates AC-2/AC-3 and decision 14 so the sidebar shows up to five eligible suggestions
  and `View more...` opens a `DialogShell` dialog with the remainder (the generic and placeholder trios stay
  three entries); updates the R3 row and Testing Decisions. Owner approved the onboarding amended text on 2026-12-19; the fresh independent spec review
  returned **Spec: ACCEPT 2026-12-19**.

---

## Problem Statement

An officer in the MemberRegistrations V2 UI has to know where everything lives: which tab holds
`Welfare & Services`, why a member cannot be verified, that a published event locks its edit form,
that attendance needs an occurrence date chosen before the import, that the purge dialog needs the
member number typed, that a large SMS plan needs a typed acknowledgement, or which of 40+ routes
issues a USSD code or approves a pending registration request. The system encodes many domain rules
(reachability, guardian chains, the register-chosen verification channel, append-only history,
plan/revision freezing, event locking, headcount lanes), so a well-meaning officer can reach a
refusal or miss a step without knowing why. There is no assistant to turn a plain-language intent
into the right screen, the right dialog and the right explanation.

There is also a discoverability problem: even an officer who knows an assistant exists does not know
what it can do on the page they are on. The sidebar should tell them — the workflows most
likely on that page — so the feature is visible and one click starts the right task.

The model serving the assistant is also a setting, not a constant: the church's admin must choose
which top models back the assistant and their priority across three intelligence levels, and an
officer must be able to trade cost for capability with a simple level control without seeing or
caring which vendor/model answers.

The earlier preview (`mockups/chat-directive-panel.md`) proposed a floating chat panel for
"member-facing pages" with a keyword regex router, fictional hookups and a USSD voice modal. The
pages it named are officer pages, the hookups do not exist, and the design conflicts with the
shell/action grammar, the gateway/session boundary, mock parity and the Fluent UI/component-first
rules. It also predates the verification, notifications, USSD, offerings and shepherding surfaces.

## Solution

Add a **page-aware, action-first officer assistant** available on every signed-in page of the V2
operator UI. The officer discovers it in the **sidebar**, where a small "Assistant" block lists
**up to five workflows most likely on this page** (with `View more...` when more are eligible);
one click opens the **floating chat window**, sends the
registry-owned pre-prompt as the officer's opening message and initiates the workflow for the
current page context. The same window opens from a single shell-level launcher with an empty
composer. The assistant:

- **Explains** the page and the rule in the product's vocabulary (a governed glossary and the
  current spec); it is action-first and grounded in the capability registry and current page, not a
  general chatbot.
- **Navigates** or opens the owning dialog/surface **prefilled** from the current context (member,
  event, occurrence, session, template, plan, delivery, pledge…), so the officer completes the
  workflow where the product already owns it.
- **Runs guided prefill flows:** for a capability whose registry entry declares a guided intake the
  assistant renders step cards of 3-4 related fields at once (Fluent controls, labels above the
  inputs, Continue/Back/Skip where declared, inline validation shared with the owning surface),
  collects the answers into a client-side memory-only draft, and on completion shows a summary with
  `Open <Surface>`, which opens the owning page, dialog or drawer prefilled through the in-memory
  handoff; each capability declares only its required intake fields (optional fields stay in the
  owning surface). The owning surface alone reviews, validates and submits, and the flow's step
  answers, draft and summary are never sent to the model. Where a capability declares an extraction
  source, an officer-initiated paste may be parsed deterministically in the browser (Quick Paste) or,
  after an explicit consent line naming the data processor, sent through the R5 extraction path
  (contacts and member numbers tokenised before leaving the browser) to return a closed
  `ScrapedMemberDraft` rendered in a client-owned `proposal` block for the officer to edit, accept or
  discard; the model never writes and never invents identifiers. Client-side duties are adhered to;
  where the model is needed for intelligent features it is not restricted beyond the security,
  privacy and closed-schema boundaries.
- **Renders versioned, typed `UiDirective` blocks** mapped by a closed renderer registry to Fluent
  UI v9 components and existing shared surfaces (summary cards, choices, a button that opens the
  owning dialog) — never model-generated HTML/JS/CSS or remote content; unknown directives fall back
  to text plus the deterministic palette.
- **Proposes and confirms:** the model never calls the API itself; the client executes only through
  the capability registry, using the fixed four-tier confirmation table (read, low preview-then-
  confirm, high typed phrase/existing gate, and voice never satisfying a typed confirmation). Writes
  default to handing off to the owning shared component prefilled; typed-confirmation acts (purge,
  large-SMS acknowledgement, reasons) are never satisfied by voice or a sentence.
- **Is hybrid:** a deterministic typed command palette over the capability registry works without
  any model (navigation and known safe verbs); free text goes to a server endpoint behind the
  gateway (`/gateway/v1/assistant/*` → `/v1/assistant/*`), which calls the model through a
  provider-agnostic adapter and returns a schema-validated intent or UI directive. Provider outage,
  rate limit or daily budget exhaustion degrades to the palette with a visible notice.
- **Supports opt-in voice** as an input/output adapter over the same composer: typed input is primary
  and always available; voice is off by default, behind an explicit consent line naming the
  processor; feature-detected (Web Speech API) with a typing fallback; transcript shown and editable
  before send, auto-stop and cancel, inline errors, optional read-aloud with stop and a visible text
  equivalent; no voice package until §16 approval; no voice on USSD or the public acceptance page.
- **Lets the admin define the model priority in three levels, with a user-facing 3-step intelligence
  control (owner, 2026-12-17; sidebar ranking owner, 2026-12-19):** the Admin-section page
  (`#/admin/assistant`, proposed) stores an ordered candidate list of models per level, a default
  level, and a church-wide per-route ordering of the curated sidebar workflows; the officer sees only
  `Quick` / `Thoughtful` / `Deep` in the floating chat window (Fluent
  control; Title Case) to raise the intelligence of the model. The client sends only the level enum;
  the server resolves the level to the admin's ordered candidates, tries them in order through the
  provider-agnostic adapter and degrades to the palette if none answers. Model/provider names,
  priority and keys are unknown to the user and never appear in the assistant UI, responses or error
  copy (the only exception is the data-processor name in a consent line: the per-paste extraction consent or the voice enablement consent); an
  unconfigured level keeps the palette working and says the model is not configured.

The server route sits under `/v1` behind the gateway session credential; the model receives only the
page- or workflow-scoped prompt built from registry metadata, the typed minimal page context and
bounded client history (single-shot: no server read-tool loop; no OTP, no bearer, no raw contact
values). In the officer-initiated extraction mode it receives only the tokenised pasted source text
and the closed field map; flow answers/drafts are never sent. The provider is a named data processor
(no-training/no-retention, DPA before R5). The
conversational transcript lives in memory for the session only and is cleared on sign-out/expiry;
a server-side **append-only action audit** records assistant actions (actor derived by the gateway,
capability id, target, outcome) with a member-purge hook; it is a new table and a migration (a hard
gate). All of this lands behind a feature flag, off by default, with the spec/`0813`/mock/§16 gates
before production.

---

## Settled decisions (owner, 2026-12-17)

The owner answered the `grill-flash` round **"all as recommended"** — every recommendation Q1–Q18
is accepted; no alternative option was selected, so the alternatives listed in the round remain
rejected (the verbatim round is in `mockups/chat-directive-panel.md` §6). The owner gave these
direct instructions the same day:

> "also on the side bar to inform user of assistive feature, list out menu of top 3 most used
> workflow likely on page. this pre-prompts and initiates workflow in floating chat window"

> "ai LLM for use must be defined by admin, priority settings of 3 steps (levels) for user to toggle
> to improve intelligence of model. thus admin sets this priority against top models, unknown to
> user"

> "it requires admin role alright. make it open for now, until auth feature gets in"

| Q   | Settled decision (owner, 2026-12-17)                                                                                                                                                                                                                                                                                                                                                                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | This file (`documents/specs/member-registrations-assistant.md`) is the owning spec; the mock document stays the local design record; pointers/amendments in the verification, notifications, member-record and API specs; the UI spec gains a shell pointer plus the short shell amendment for the sidebar block.                                                                                                             |
| Q2  | One assistant mounted at `AppShell` level (single FAB/launcher, collapse/expand, Escape and focus return to the trigger), page context derived from the route, capability-gated availability; per-page FAB group and USSD voice modal deleted. Plus the sidebar top-3 suggested-workflows block.                                                                                                                              |
| Q3  | Action-first assistant grounded in the capability registry and the current page; not a general chatbot; no questions outside the register.                                                                                                                                                                                                                                                                                    |
| Q4  | Hybrid: deterministic command palette + server endpoint behind the gateway (`/gateway/v1/assistant/*` → `/v1/assistant/*`) returning a schema-validated intent or UI directive; the client executes only through the registry.                                                                                                                                                                                                |
| Q5  | Browser never calls the provider; minimal structured context (ids, field labels, masked values; no OTP, no bearer); provider = named data processor with no-training/no-retention and DPA before production; no PII prompt logs; the privacy/security gate parks for owner approval.                                                                                                                                          |
| Q6  | Typed primary; voice input/output opt-in per session, off by default, explicit consent line naming the processor; no speech package until §16 approval; server-side STT later if the privacy boundary requires it.                                                                                                                                                                                                            |
| Q7  | Propose-and-confirm: the model never calls the API and never chains a mutating action without a client-owned confirmation; reads may auto-run.                                                                                                                                                                                                                                                                                |
| Q8  | Versioned `UiDirective` schema → closed renderer registry of existing Fluent surfaces (`DialogShell`, `DrawerShell`, `MemberPicker`, `ContactsDialog`, `AssignShepherdDialog`, `ReasonDialog`, `ConfirmDialog`, `PublishDoor`, `MemberNotificationDrawer`, … plus page-local owning surfaces such as `ComposeNoticeDialog`); no arbitrary HTML/JS/URLs; unknown → text + palette.                                             |
| Q9  | Fixed four-tier confirmation table in the capability registry (read / low preview-then-confirm / high typed phrase or existing gate / voice never satisfies a typed confirmation); existing gates reused verbatim.                                                                                                                                                                                                            |
| Q10 | Opens existing shared components/routes prefilled; never reimplements a dialog or page action; a workflow with no shared surface is not assisted until one exists.                                                                                                                                                                                                                                                            |
| Q11 | Wave 1 read/navigate + safe prefill (including the sidebar top-3 for Wave-1 capabilities — superseded 2026-12-19: up to five shown entries + `View more...`, decisions 14/25); Wave 2 officer-initiated verification, attendance recording, offering count (preview then confirm); Wave 3 notification compose/publish and USSD registration approval behind the high-risk gates; member purge last, typed confirmation only. |
| Q12 | Exclusions: member portal beyond `/v`, USSD handset/Simulator, unbuilt `/admin/audiences`, placeholder `/admin/ministries` and `/admin/defaults`, visitor promotion until `POST /v1/members/{memberNo}/promote` is in `openapi.json`; each says "not available yet".                                                                                                                                                          |
| Q13 | Append-only action audit server-side (actor derived by the gateway, intent, capability id, target, timestamp, outcome) + session-only transcript; `target` is a reference that may identify a member (e.g. a member number) and such rows are purge-scrubbed, while no free-text prompt, raw contact value, OTP or token is stored; new table/retention/purge hook (migration = hard gate).                                   |
| Q14 | Untrusted data never instructions; the model emits only schema-validated directives; no tool/URL/HTML execution from model output; server and client validate; untrusted text quoted/delimited.                                                                                                                                                                                                                               |
| Q15 | Typed command palette always works without the model; provider failure/rate limit/budget exhaustion degrades to it with a visible notice; no partial write or silent retry of a mutating action; unsupported STT → typing.                                                                                                                                                                                                    |
| Q16 | Full WCAG 2.2 AA keyboard/screen-reader parity; `aria-live="polite"`; no autoplay; visible transcript/caption; reduced motion; focus return; no action reachable only by voice.                                                                                                                                                                                                                                               |
| Q17 | Provider-agnostic adapter (like `Mailer`/`MessageSender`), key server-only in env, pinned model at implementation, allowlisted provider, **per-officer, per-level** rate limit + daily token/context budget degrading to the palette; no bundle key; any SDK = §16 decision.                                                                                                                                                  |
| Q18 | Feature-flagged off by default; built/tested first in local Compose/dev; no production exposure until spec approved and `0813`-reviewed, signed mock per state (PNG + catalogue), §16 dependency decision recorded, Tier 2 gates.                                                                                                                                                                                             |
| A1  | **Admin-defined model priority and 3-level intelligence control:** the admin sets the ordered model priority for Levels 1–3 (top models); the user toggles a 3-step intelligence control; model priority/identity is unknown to the user.                                                                                                                                                                                     |
| A2  | **Admin-role gate clarified:** the settings require an admin role in target, but are **open to any authenticated officer for now, until the per-officer authorization/auth feature lands** (audited; no admin-only claim; the gate is a tracked backlog follow-up switched on with that feature).                                                                                                                             |

---

## User Stories

1. As a church administrator, I want to ask "where do I verify this member?" and be shown the
   `Verify membership` dialog with what it will send (masked destination, link, expiry), so that I
   do not have to remember the Action menu.
2. As a church administrator, I want the assistant to explain why a member with no own contact needs
   a guardian (or a `Confirm member` attestation), so that I can make the record reachable in one
   visit.
3. As a church administrator, I want to add a new member by describing their details in the form
   the assistant opens prefilled, so that I do not have to learn the four-step form or its required
   fields first.
4. As a church administrator, I want the assistant to tell me when a member was created but the
   optional subscription failed, so that I know the member exists and I can open the record instead
   of creating a duplicate.
5. As a church administrator, I want to ask "find the member with this phone number" and have the
   contact dialog opened without the number appearing in a list, toast, URL or log.
6. As a church administrator, I want to manage a member's contacts and understand that changing a
   contact clears its verification proof, so that a proof is never stale.
7. As a church administrator, I want to purge a member only through the dialog that makes me type
   the member number, with the assistant explaining the irreversible erasure and stopping there, so
   that a careless click or a spoken "yes" cannot erase a person's data.
8. As a church administrator, I want to ask "what does this page do?" on any page and get the
   page's purpose, its actions and its rules in the product's words, so that I can learn the system
   without a manual.
9. As a church administrator, I want the assistant to tell me the page is not built yet when I ask
   for something on a placeholder (ministries, defaults, audiences), so that I am not sent into a
   dead end.
10. As an events officer, I want to ask "create a Sunday service starting next month that repeats
    weekly" and be taken to the event form prefilled, with the server's date preview explained, so
    that I do not build the wrong recurrence.
11. As an events officer, I want the assistant to run the publish door (pick a template or type the
    SMS acknowledgement only when the server asks), so that publishing cannot silently send a
    large SMS blast.
12. As an events officer, I want the assistant to explain that an active event is locked from edits
    and what would be needed to return to draft (when that control exists), so that I understand a
    `409 event_locked` refusal.
13. As an events officer, I want to record attendance or a headcount for a specific occurrence, with
    the assistant asking which lane and refusing a non-occurrence date before the request, so that
    counts stay accurate.
14. As an events officer, I want to hand my attendance file to the import panel for a chosen
    occurrence, with the limits and preview explained, so that I do not split or corrupt a file.
15. As an events officer, I want to cancel one occurrence by giving a reason in the owning dialog,
    so that the history stays truthful and the occurrence becomes read-only.
16. As a notifications officer, I want to ask "who hasn't paid their pledge?" or "what failed to send
    today?" and get a short summary that links to the owning page, with destinations masked, so that
    I can act without reading every screen.
17. As a notifications officer, I want to compose a change notice through the composer, with the
    assistant opening it for the date I mean and never sending it on my behalf, so that only the
    owning dialog commits.
18. As a notifications officer, I want to lift a member's mute only through the dialog that records
    the member's reference and how I was authorised, with the assistant explaining the fields, so
    that the audit is complete.
19. As a notifications officer, I want the assistant to explain why a large SMS plan needs a typed
    acknowledgement and to open the typed-check dialog rather than repeating my spoken "yes", so
    that the send rule cannot be bypassed.
20. As a shepherding officer, I want to open a member's roster row and log a call prefilled with the
    outcome and `still in church` fields, so that the append-only call record is right first time.
21. As a shepherding officer, I want the assistant to explain that a correction to a call is a new
    call (there is no edit/delete), so that I do not look for a missing button.
22. As a shepherding officer, I want to reassign a member and be told about the `currentAssignment`
    conflict and the reason requirement, so that a stale page cannot move a member silently.
23. As a USSD operator, I want the assistant to open the issue-code, approve-registration or
    record-count dialog for the right event/session, without repeating a one-time code in the
    transcript, so that sensitive values stay on the issuing surface.
24. As a USSD operator, I want to be asked whether the caller's number is the new member's own or
    borrowed (and to pick a guardian when borrowed) before approving a registration request, so that
    the approval is correct in one transaction.
25. As a welfare officer, I want to record a claim or decide one through the owning dialog, with the
    assistant stating the state machine and showing the parsed amount in minor units before the
    dialog submits, so that a spoken amount is never mis-posted.
26. As an officer, I want to ask "what activities are valid on USSD today?" or "show me the church
    report for this quarter" and get an answer from the existing read, so that I do not learn the
    filters first.
27. As an officer using voice, I want to hold the microphone, see my words transcribed into the
    composer, edit them, and only then send, so that a mis-heard name or amount never triggers an
    action.
28. As an officer using voice, I want the assistant to say it cannot use voice for a code entry,
    purge confirmation or typed acknowledgement, and let me type in the owning dialog, so that
    security rules stay intact.
29. As an officer in a shared office, I want audio off by default and a Stop Audio control when I
    choose Read Aloud, so that member information is not read aloud unexpectedly.
30. As an officer on Firefox or a device without speech recognition, I want the microphone control
    hidden or disabled with an explanation and typing fully usable, so that the assistant still
    works.
31. As an officer using a screen reader, I want new assistant replies announced politely, focus not
    stolen on each reply, Escape to close the assistant and return focus to the launcher, and nested
    dialogs to return focus to the composer, so that the assistant is operable by keyboard and AT.
32. As an officer on a phone-width screen, I want the assistant to use the existing narrow shell
    and fit without horizontal scrolling, so that it remains usable at 360 px.
33. As an officer with reduced-motion enabled, I want the listening waveform/panel motion skipped,
    so that the assistant respects my setting.
34. As a security-conscious user, I want the assistant transcript to live only in memory, be cleared
    on sign-out and session expiry, and never appear in storage, URLs, logs or analytics, so that
    member data does not outlive my session.
35. As a security owner, I want the assistant's model route to use the same gateway session
    credential (never the API bearer in the browser), to send only minimised context to the chosen
    processor with a recorded decision, and to hold rate limits in Postgres, so that the data and
    cost boundaries match the rest of the app.
36. As a reviewer, I want every assistant write to go through the existing domain routes with the
    derived actor, ETags, idempotency keys and problem+json mapping, so that append-only history and
    audit stay truthful.
37. As a reviewer, I want the model to receive only the registry prompt, the typed minimal page
    context and bounded client history as data (single-shot, no server read-tool loop), with a fixed
    capability allowlist and validated typed generative-UI blocks rendered only by a component map
    to Fluent components, so that prompt injection cannot widen the allowed set, execute a new
    action or render arbitrary content.
38. As a reviewer, I want generative UI to open the existing owning dialogs rather than duplicate
    their forms, so that component-first and mock parity hold and the product has one form per act.
39. As a reviewer, I want the assistant to surface the API's refusal codes in the officer's words at
    the place they acted, so that no refusal is hidden or worked around.
40. As a reviewer, I want the assistant not to invent verbs, pages or controls for placeholder,
    unbuilt or retired routes, so that the product does not promise what does not exist.
41. As a reviewer, I want the assistant to use the shared member identity label, date/time
    formatters, integer-minor-unit money and the governed glossary, so that its answers match the
    rest of the UI.
42. As the owner, I want the assistant's entry point, modality and panel shape decided before a
    component is written, with the states mocked and signed (mock parity), so that it fits the shell
    contract and `ui-patterns.md` rather than creating a second chrome.
43. As the owner, I want a first wave (read/explain/navigate/open-dialog on Members and Members
    detail, plus voice in the composer) that needs no LLM dependency, so that adoption starts with
    deterministic value and the model/voice provider decision is separate.
44. As the owner, I want the model provider, voice approach and dependency introductions decided
    through the §16 gate with licence evidence and the data-processor question recorded, so that
    adoption follows the repository's rules.
45. As the owner, I want the seam tests (server tool/service seam, UI DOM seam with a fake speech
    adapter, e2e/live for one workflow, contract tests if routes are added) agreed before build, so
    that the assistant is testable at the highest seams.
46. As a tester, I want tests to assert external behaviour — rendered text, opened dialog, request
    body, persisted row/audit — and not model internals, so that the suite is deterministic without
    a live model.
47. As a tester, I want the model adapter to be a port with a deterministic fake, so that tool
    allowlisting, confirmation gating, prompt-injection refusal, rate limiting and refusal mapping
    are tested offline.
48. As a maintainer, I want the assistant's tool list derived from the actual API contract and built
    UI rather than from spec prose, so that a missing route (e.g. visitor promotion in the backlog)
    cannot become a broken action.
49. As an officer, I want the sidebar on every signed-in page to show an Assistant block with up to
    five workflows most likely on this page (and `View more...` when more are eligible), so that I
    discover the feature and start the right task without knowing the menu path.
50. As an officer, I want to click one of those sidebar workflows and have the floating chat window
    open with that workflow already pre-prompted and initiated for the page I am on, so that one
    click begins the task.
51. As an officer, I want the sidebar suggestions to reflect the record I am looking at and its
    state (for example Verify Membership for an unverified member, Revoke Verification once
    verified), so that a suggestion is never a dead end or the wrong action.
52. As an officer with the sidebar collapsed (56 px) or a narrow viewport rail, I want one
    accessible Assistant/Suggested Workflows icon that opens a Fluent menu with the same shown
    workflows (up to five, plus `View more...` when more are eligible) and Open Assistant, so that
    the feature is reachable at every width.
53. As an officer on a placeholder, unbuilt or dev-only page, I want the sidebar suggestions to offer
    only explain/navigate entries and "not available yet", so that I am not promised an action that
    does not exist.
54. As a security-conscious user, I want the sidebar suggestion list to come from the route and the
    capability registry (no member PII in labels or persisted state), and never from stored free
    text, so that discoverability adds no data exposure.
55. As the product owner, I want the "top five most used" ranking to start from the curated workflow
    catalogue and later use the PII-free append-only action audit counts, so that usage ranking
    works without new analytics or member data.
56. As an officer, I want clicking a sidebar suggestion to pre-prompt and initiate the workflow in
    the floating chat window but never execute a write or bypass a confirmation tier, so one click
    stays convenient and safe.
57. As a church administrator, I want to open an Admin Assistant settings page, set an ordered
    priority list of top models for each of three intelligence levels and choose the default level,
    so that the church decides which models serve the assistant and in what order.
58. As an officer, I want a three-step intelligence control in the floating chat window (Quick /
    Thoughtful / Deep) to raise the model's capability when I need it,
    so that I can trade cost/speed for better answers without knowing which model answers.
59. As an officer, I want the model and provider to be completely unknown to me in the assistant
    chat UI, its responses and error copy — no model name, provider logo or "powered by" label —
    so that the assistant stays a single church tool and I am not confused by vendor choices; the
    Admin Assistant settings page (`#/admin/assistant`) is the single surface where model ids are
    visible (to any authenticated officer for now — AC-11/AC-12).
60. As a security-conscious officer, I want my level choice to be a local preference only (no member
    PII), the server to accept only a validated level enum (never a model id from the browser), and
    every admin settings read/write to be `no-store` and audited, so that model configuration cannot
    be spoofed or leak data.
61. As an officer, I want a level the admin has not configured to say so and fall back to the
    deterministic palette, so that the assistant still helps and never silently calls a hard-coded
    default model.
62. As a church administrator, I want an invalid or empty model-priority setting rejected with a
    validation error and the change recorded with my derived actor and time, so that the mapping
    cannot be left broken or changed untraceably.
63. As an operations owner, I want the server to try the admin's candidate order within the selected
    level (falling to the next candidate on failure) and degrade to the palette when none answers,
    with **per-officer, per-level** rate limits and daily budgets in Postgres, so that a provider
    outage or cap does not break the page or bypass cost control.
64. As a reviewer, I want the admin Assistant settings page to be open to any authenticated officer
    for now (audited; the UI does not claim an admin-only role that V2 does not yet have), with the
    admin-role gate as a tracked follow-up that switches on when the per-officer authorization/auth
    feature lands (owner, 2026-12-17), so that the model configuration works today and is not
    mistaken for an enforced admin role.

## Implementation Decisions

- **Scope and spec ownership (Q1, Q12).** The assistant lives on every **signed-in officer page**
  inside `AppShell`; absent on `/connect` (no session) and the public acceptance page (`/v`); USSD
  is not a browser surface and gets no voice/IVR. Excluded/unavailable: member portal beyond `/v`,
  USSD handset/Simulator, unbuilt `/admin/audiences`, placeholder `/admin/ministries` and
  `/admin/defaults`, and visitor promotion until `POST /v1/members/{memberNo}/promote` is in
  `openapi.json` — each says "not available yet". This spec is the owning spec; other specs gain
  pointers/amendments only where they own behaviour (verification, notifications, member record, API
  no-store/append-only/If-Match); the UI spec gains a shell pointer and a short shell amendment for
  the sidebar block (shell chrome), not the assistant FRs. The local mock document stays the design
  record.
- **Entry, launcher and floating chat window (Q2).** One assistant mounted at the `AppShell` level.
  One shell-level Fluent launcher (single FAB per Q2, icon `ChatRegular`, `aria-label="Open
Assistant"`, `aria-expanded`, focus return) opens a **floating chat window** anchored to it; the
  window is **non-modal** by default so the page stays interactive; a nested dialog composes
  `DialogShell`, a drawer-shaped panel composes `DrawerShell`; no direct `DialogSurface`/
  `OverlayDrawer`. The feature component owns session/router context/queries with presentational
  children (component-first); the cross-page name/props/ARIA are settled before build.
- **Sidebar suggested-workflows block (owner, 2026-12-17; Q2/Q13).** A shell region in the sidebar,
  pinned at the bottom of the sidebar immediately above the Date and time footer (owner, 2026-12-17),
  on every signed-in page in the expanded sidebar and the 56 px rail: an "Assistant" block
  with a "Suggested Workflows" heading and **up to five workflows most likely on the current page**
  from the capability registry (the generic and placeholder trios stay three entries). Expanded
  (260 px): up to five Fluent `Button`s, plus a `View more...` action when more than five entries are
  eligible, opening a `DialogShell` dialog showing all eligible workflows for the page as a responsive two-column context-card grid (label plus one-line description) with a search box filtering by label and context and a pager of four cards per page (Prev/Next plus a page indicator; search filters before paging and resets to page 1); collapsed 56 px rail and
  narrow viewport: one Fluent `Button` with `aria-label` + Tooltip opening a Fluent `Menu` with the
  same shown entries (up to five, plus `View more...` when more are eligible) and `Open Assistant`.
  Clicking an entry (or a dialog entry) opens the floating chat window (if
  closed), sends/shows the capability's registry-owned canonical pre-prompt as the officer's opening
  message and initiates the workflow for the current page/record context; if a conversation is
  already open, the pre-prompt is appended to it. The click performs **no write**: the assistant
  proposes and opens the owning dialog prefilled per the capability's tier (Q7/Q9). Suggestions are
  filtered to capabilities that exist, apply to the current context and are available in the
  current wave; placeholders/dev pages offer only explain/navigate entries and an "unavailable"
  state. Wave-1 ranking starts from the curated per-page list from the workflow catalogue; the curated
  order is the default and an authenticated officer may reorder the declared curated capabilities per curated route on `#/admin/assistant` (owner, 2026-12-19; R4, AC-25) with the church-wide order stored in
  `assistant_settings.sidebar_order` and validated against each route's capability set; the override
  never adds, hides or enables a capability, eligibility/wave/context still filter, generic and
  placeholder trios keep their fixed three entries, and unranked/new capabilities fall back to the
  curated position. R3 builds the selector's optional per-route override seam over the curated
  default and tests it; the R4 Admin UI persists and edits it. Later, aggregate action-audit counts
  (Q13) may inform the default order only, never silently override the saved order; no member PII,
  no prompt text and no analytics provider. Sidebar state stays `mr.nav.v1` only (preferences); no
  member data in labels or storage. The block is hidden on `/connect` and `/v`. Shell mock states are
  re-cut (mock parity); the expanded five-entry block is capped at `45vh` with internal scrolling and
  entries wrap to at most two lines while the submenu nav above keeps its own scroll and minimum
  height (R3, R3 planning Q5).
- **Capability registry and confirmation tiers (Q7/Q9/Q10).** A registry in the spec owns each
  capability: id, label, pre-prompt, page/context applicability, tier (read — no confirm; low —
  preview then confirm; high — typed phrase or the existing gate), owning shared surface/dialog,
  wave, availability. Reads may run through the gateway; writes default to **opening the owning
  shared component/route prefilled** (never a re-implemented dialog or page action; a workflow with
  no shared surface is not assisted until one exists). The model never calls the API and never
  chains a mutating action without a client-owned confirmation (propose-and-confirm). Typed-
  confirmation acts (member purge member number, SMS acknowledgement above threshold) and
  reason-required acts always hand off to their existing dialogs; voice never satisfies them. Where
  the assistant calls a write route it sends the same body, fresh ETag/`If-Match`/
  `replaceAssignmentId`/`baseVersion`, same idempotency key and problem+json mapping — never a new
  key on retry.
- **Page context.** The assistant reads the current route (`useLocation`, params, query) plus the
  page-published context (selected member/event/occurrence/template/plan/…) through a context
  provider; it never infers state from the DOM or duplicates query state. URL query state stays the
  page's own (e.g. member filters); no member PII enters the assistant's URL/state. In R3
  `MemberDetailPage` is the only Wave-1 publisher: `{ memberNo, displayLabel, verification: 'unverified' | 'pending' | 'verified' | null, archived, hasUnprovenContact, confirmed }` (`pending` stays in
  the type for R5 but is never published in R3 because the DTO has no pending state; `verification:
null` before load; `displayLabel` comes from the shared member label and stays memory-only; the
  context clears on unmount or path change and the publish hook is idempotent for StrictMode). `confirmed` is `confirmedAt != null`; `verification` is `'verified'` when any contact proof exists or `confirmed` is true, `'unverified'` when loaded and neither, `'pending'` is reserved for R5, and `null` before load; `hasUnprovenContact` is true when any owned contact is not yet proven (regardless of other proofs or confirmation), `false` when loaded and none, and `false` while `verification` is `null`.
- **Intent and model topology (Q4).** Hybrid: (a) deterministic typed command palette over the
  capability registry — navigation and known safe verbs, always available without a model; (b) free
  text to a server route behind the gateway (`/gateway/v1/assistant/*` → `/v1/assistant/*`) that
  calls the model through a provider-agnostic adapter and returns a schema-validated intent or UI
  directive; the client executes only through the registry. The browser never calls the provider
  directly; the key is server-only; a deterministic fake model implements the provider port in
  tests. Provider failure/rate limit/budget exhaustion degrades to the palette with a visible notice
  (Q15); no partial write, no silent retry of mutating actions; unsupported STT falls back to typing.
- **Data-processor boundary (Q5; model extraction, owner 2026-12-19).** The model sees only the
  page- or workflow-scoped registry prompt, the typed minimal page context and bounded client history
  (ids, field labels, state enums, masked values); never a server read-tool loop; never OTP
  codes, tokens, session credentials, the bearer or full member records. In the officer-initiated
  extraction mode (AC-23/AC-24, R5) it additionally receives only the tokenised pasted source text
  and the closed field map inside a delimited untrusted data envelope: contacts and member numbers
  are tokenised client-side (`[[phone-1]]`, `[[email-1]]`, `[[member-1]]`) before leaving the
  browser and restored locally; names, dates, residence and address in the pasted text may be sent;
  raw contact/member-number patterns are rejected server-side; the accumulated flow step answers,
  draft, summary, page record and form state are never sent. The provider is a named data processor
  with no-training/no-retention and a signed DPA before R5; an explicit per-paste consent line names
  the data processor (the only places a processor name may appear are this per-paste extraction consent and the voice enablement consent), and `Extract with the Model` is
  enabled only when the flags, level and provider are available; the deterministic Quick Paste and
  manual entry always remain. No prompt containing member PII or extracted values is logged;
  responses `Cache-Control: no-store`; no PII in logs/telemetry/storage; sign-out/expiry clears the
  transcript with the query cache. Client-side duties are adhered to without exception; where the
  model is needed for intelligent extraction/assistance it is not restricted beyond these security,
  privacy and closed-schema rules. The privacy/security decision (including the DPA) parks for owner
  approval before R5.
- **Voice (Q6).** Typed input is primary and always available; voice input and spoken output are
  opt-in per session and off by default, behind an explicit consent line naming the processor.
  Adapter port over browser Web Speech API (feature-detected: HTTPS, permission, user gesture;
  unsupported/denied inline errors, focus back to composer); no speech package until a §16 approval;
  if the privacy boundary requires it, STT moves server-side in a later round. Recognition: explicit
  start, visible listening state/timer, 30 s/silence auto-stop, cancel discards, transcript fills the
  editable composer and never auto-submits. Synthesis: explicit click only, stoppable, `lang` set,
  visible text equivalent, off by default, reduced-motion respected, start/stop announced in the
  live region. Voice never performs OTP entry, typed purge confirmation, typed acknowledgements or
  any write; unavailable in USSD.
- **Generative UI contract (Q8/Q14).** A versioned `UiDirective` schema (plain text plus typed
  directives) whose component ids resolve to a closed renderer registry of existing Fluent surfaces
  (`DialogShell` dialogs, `DrawerShell` drawers, `MemberPicker`, `ContactsDialog`,
  `AssignShepherdDialog`, `ReasonDialog`, `ConfirmDialog`, `PublishDoor`,
  `MemberNotificationDrawer`, `HeadcountDialog`, `ComposeNoticeDialog`, … — the registry admits
  page-local owning surfaces as well as cross-page ones); no arbitrary HTML, JS or
  URLs; unknown directives fall back to text + the deterministic palette. Member fields, template
  text and retrieved content are untrusted data, never instructions; the model emits only the
  schema-validated directive; server and client validate; untrusted text is quoted/delimited; no
  tool, URL or HTML execution from model output. Generated surfaces follow P-1…P-4, Title Case and
  `DialogShell`.
- **Accessibility and copy (Q16).** WCAG 2.2 AA, keyboard, visible focus, `aria-live="polite"` for
  streamed/new assistant text, Escape closes the topmost layer and returns focus to the launcher or
  suggestion trigger, nested dialogs return focus to the composer, 360 px no horizontal scroll,
  narrow shell respected, no focus theft per reply, reduced motion respected, visible transcript/
  caption for any spoken output, no action reachable only by voice. Labels/headings/buttons Title
  Case; governed product vocabulary/glossary in prompts and copy; shared member identity label,
  date/time formatters and integer-minor-unit money everywhere.
- **Persistence, audit and purge (Q13).** The conversational transcript is session-only in memory —
  cleared on sign-out, unmount or `401`/`403`; never in `localStorage`/`sessionStorage`/IndexedDB/
  cookies/URL/logs. The server persists an **append-only action audit** (actor derived by the
  gateway, intent, capability id, target, timestamp, outcome) with a member-purge hook erasing any
  row carrying that member's PII (the single PII-erasure exception, AGENTS §5). **What `target`
  holds:** a target reference may be identifying when it names a member (for example a member
  number); such rows are the ones the member-purge hook erases/scrubs, while a target that is not
  member-identifying may remain. "PII-free" in this spec means no prompt text, free-text transcript,
  raw contact value, OTP or token is stored — not that no member reference appears; the purge hook
  owns member-referencing rows. The audit table and its purge hook are a migration and therefore a
  hard gate needing its own round pre-authorisation (AGENTS §17) unless the owner names that round.
  No transcript persistence or free-text prompt logging by default. The level preference
  `mr.assistant.level.v1` is a UI preference in `localStorage` like `mr.nav.v1` (FR-47) and is
  distinct from the memory-only session transcript (AC-17).
- **Provider, key and cost (Q17).** Provider-agnostic adapter (like `Mailer`/`MessageSender`) with the
  key server-only in env, a pinned model chosen at implementation, an allowlisted provider,
  **per-officer, per-level** rate limiting and a daily token/context budget that degrades to the
  palette at the cap (counters in Postgres, no per-instance memory — AGENTS §6); no key in the
  bundle; any SDK is a §16
  dependency decision (features, critical tags, scoring, licence evidence, owner approval naming
  package/major/workspace, lockfile with manifest, exit note).
- **Admin-defined model priority and 3-level intelligence control (owner, 2026-12-17; Q4/Q5/Q17).**
  A new Admin-section settings surface (proposed `#/admin/assistant`) stores, in Postgres, an ordered
  model-candidate list per intelligence level (Quick / Thoughtful / Deep), a default level, and -
  owner, 2026-12-19 - the church-wide per-route sidebar workflow order (`assistant_settings.sidebar_order`,
  route pattern -> ordered capability ids over the curated eligible set; validated, audited,
  `no-store`; the R4 Admin UI lets an authenticated officer reorder/reset each curated page and the
  R3 selector consumes the same optional override seam; AC-25); writes are
  Zod-validated, audited with the derived actor, `no-store`; provider keys remain server-only env.
  The user-facing floating chat window shows a compact Fluent intelligence menu (`Quick`,
  `Thoughtful`, `Deep` - Title Case, no model/provider names) persisted
  as the validated local preference `mr.assistant.level.v1` (no PII); the client sends only the level
  enum with an assistant request. The server resolves the level to the admin-ordered candidates via
  the provider-agnostic adapter, tries candidates in order within the level, and degrades to the
  deterministic palette with a visible notice if none answers; an unknown level is `422
validation_error`. An unconfigured level has no model call (no hard-coded default) and says so;
  the palette still answers. Model names, mapping and keys are never returned to the client or shown
  in user-facing UI/errors; the action audit records level and capability id (resolved model internal
  ops only). **Admin-role gate (owner clarification, 2026-12-17):** the settings require a privileged
  admin role in target, but the Admin page is **open to any authenticated officer for now, until the
  per-officer authorization/auth feature lands** (audited, no admin-only claim in the UI); the
  settings route keeps an authorization-check seam so the gate switches on when that feature lands,
  and the gate is a tracked backlog follow-up (the auth feature itself is out of scope / parking
  hard gate). Rate limits and daily token/context budgets are **per officer, per level** (Q17), live
  in Postgres (no per-instance memory) and degrade to the palette at the cap. The level preference
  `mr.assistant.level.v1` is a UI preference in `localStorage` like `mr.nav.v1` (FR-47), distinct
  from the memory-only session transcript (AC-17). The Admin settings page is the single surface
  that shows model ids (visible to any authenticated officer while the admin-role gate is open —
  AC-11/AC-12). Model selection itself follows the repository's existing seat instructions; this
  spec adds no rule there. New UI/mock states (level control, admin page) follow mock parity.
- **Contracts.** New routes amend the API spec and regenerate/snapshot OpenAPI from Zod schemas; if
  UI and API run in parallel the contract freezes first and the UI builds against generated mocks
  (`parallel-ui-api.md`); values are bound parameters; handlers map errors to problem+json. The
  tool/capability list is derived from the actual contract/schema and built UI, not spec prose alone.
- **Failure behaviour.** Assistant/endpoint/model failure leaves the page usable and gives inline,
  announced copy with retry for reads only; writes stay with the officer; `429` quota and session
  expiry follow the shell rules; no retry storms; no blocking the shell.
- **Mock parity and gates (Q18).** Feature-flagged and **off by default**, built and tested first in
  local Compose/dev; no production exposure until the spec is approved and `0813`-reviewed, a signed
  mock covers each state (PNG plus `documents/mock-claims` catalogue, owner sign-off with hash), the
  §16 dependency decision is recorded, and the PR runs the Tier 2 gates. Shell mock states are
  re-cut for the launcher/sidebar block; baseline capture in the round; `npm run verify` + `smoke`
  for auth/wire/cross-cutting; commit/push/PR/merge only by owner verb. No feature-flag switch
  exists today — this decision introduces a small build-time/runtime enable switch (the flag gates
  production exposure).
- **Waves (Q11).** Wave 1: read/navigate and safe prefill (open a member, open a dialog prefilled,
  log a call, filter/navigate) plus the registry sidebar selector for Wave-1 capabilities (up to five shown entries, `View more...` opening a `DialogShell` dialog showing all eligible workflows as a context-card grid with search and pager). Wave 2: officer-
  initiated verification, attendance recording and offering count (preview then confirm). Wave 3:
  notification plan compose/publish and USSD registration approval behind the high-risk gates.
  Member purge last (typed confirmation only).

## Acceptance Criteria

Each criterion is testable at an external seam (DOM/API/Playwright) without a live model.

### AC-1: **Given** a signed-in officer on any routed page inside `AppShell`, **When** the shell renders, **Then** one assistant launcher and the sidebar Assistant block render; on `/connect` (no session) and on the public acceptance page `/v` neither renders; on placeholder/dev pages the sidebar block offers only explain/navigate entries. (Scope, Q2)

### AC-2: **Given** a signed-in page, **When** the sidebar is expanded (260 px), **Then** it renders a labelled "Assistant" region with a "Suggested Workflows" heading and at most five Fluent `Button` entries from the capability registry for the current route/context (fewer when fewer are eligible; no synthetic filler); when more than five entries are eligible, the block shows the first five plus a `View more...` action that opens a `DialogShell` dialog showing all eligible workflows on the page as a responsive two-column context-card grid (each card: Title Case label and one-line description), with a search box (accessible name `Search workflows`) filtering the cards by Title Case label and one-line description using case-insensitive trimmed substring matching and resetting to page 1, and a pager of four cards per page (Prev/Next plus a page indicator; both inactive on a single page; the pager is absent in the no-match empty state); a search with no matches keeps the dialog open with an inline empty-state message while the search box, Close and Escape stay operable; selecting one behaves exactly like a sidebar suggestion; entries that do not apply to the current state (e.g. `Verify Membership` on an already verified member) are absent; no member PII appears in a label. (Sidebar block; up to five + View more)

### AC-3: **Given** the sidebar is collapsed to 56 px or the viewport is below 861 px, **When** the block renders, **Then** it is one Fluent icon `Button` with an accessible name and Tooltip that opens a Fluent `Menu` listing the same shown entries (up to five) plus `Open Assistant`; when more than five entries are eligible, the Menu lists the first five, then `View more...`, then `Open Assistant`, and `View more...` opens the same paginated all-workflows context-card grid and search `DialogShell` dialog as the expanded block. On a route with three eligible entries, that is listing the same three entries plus `Open Assistant`. Keyboard reach and focus return work; the block is absent on `/connect` and `/v`. (Sidebar block; up to five + View more)

### AC-4: **Given** a sidebar suggestion click, **When** it is activated, **Then** the floating chat window opens if closed, the registry-owned pre-prompt is the officer's opening message with the current page context, the workflow is initiated, and **no write request is issued by the click**; if a conversation is already open the pre-prompt is appended; the click never satisfies a typed confirmation. (Sidebar block; Q7/Q9)

### AC-5: **Given** any assistant response, **Then** it is grounded only in the capability registry, the current page and the compact built-route navigation directory for cross-page "where" questions; an unknown intent gets a clear refusal; no action exists outside the registry; the assistant is not a general Q&A bot; a selected workflow narrows the scope to that capability, so workflow scope is not a general page answer. (Q3; workflow scope)

### AC-6: **Given** a read capability it may run without confirmation; **Given** a low-tier capability it previews then asks; **Given** a high/typed tier the owning dialog or existing gate opens and the assistant chat or voice cannot complete it; **Given** member purge or the SMS acknowledgement above threshold the existing typed dialog is opened and the model/voice never completes it; **Then** the model never calls the API and never chains a mutating action without a client-owned confirmation. (Q7/Q9)

### AC-7: **Given** an action with an owning shared surface, **When** the assistant assists it, **Then** it opens that shared component prefilled (directly, or through a confirmed guided prefill flow or proposal of AC-23) and does not reimplement or submit its form; **Given** a workflow with no shared surface, the write is not assisted until one exists. (Q10; guided flow)

### AC-8: **Given** any model/directive payload, **Then** only a schema-validated `UiDirective` from the closed component registry renders (Fluent primitives/shared components); the guided prefill flow block of AC-23 is rendered from registry-owned step and field definitions by the same closed renderer; the assistant renders from a typed closed client block model (`AssistantBlock` per block with identity, kind, role and a per-kind lifecycle status; each block under a render-failure error boundary) including the client-owned `proposal` block (`proposed` -> `accepted`/`dismissed`, per-field edit/drop, `Use These Details`, `Discard`) fed by the deterministic Quick Paste or, in R5, by the closed `extract_member` / `ScrapedMemberDraft` output; the model may select a capability id and, only inside the closed `proposal` field map, propose field values - never actions, handlers, labels, URLs or raw HTML/JS/CSS; unknown/invalid directives, fields or block kinds fall back to text + the deterministic palette; server and client validate; untrusted text (including pasted source text) is data, never instructions. (Q8/Q14; model extraction)

### AC-9: **Given** an assistant request, **Then** the browser sends only the session bearer and never the API bearer or `X-Actor-Id`; the request is stateless: `mode` (`'chat' | 'extract'`, default `'chat'`), `message`, `level`, the typed minimal page context, an optional registry `selectedCapabilityId` and `flowContext` metadata (capability id, step id/title, current field label, completed/total steps), and bounded client-supplied history capped by the server; guided-flow step answers, drafts and summaries never enter the payload, and ids are sent instead of prompts; `mode: 'extract'` is accepted only with a `selectedCapabilityId` whose registry entry declares an extraction source and paste-step `flowContext` metadata, with no history and no draft/step values, otherwise the server answers `422 validation_error`; the extraction request carries the tokenised pasted source text as `message`, and the client tokenises contacts and member numbers (`[[phone-1]]`, `[[email-1]]`, `[[member-1]]`) before sending and restores them locally; the server rejects raw contact/member-number patterns in every assistant request (only tokenised extraction payloads are accepted); the server sends the model only the page-scoped or workflow-scoped prompt built from registry metadata (and, in `mode: 'extract'`, the closed field map and tokenised pasted text inside a delimited untrusted data envelope) assembled in decision 28's fixed pre-join order (system instruction; route descriptor; capability catalog scoped to the route or selected capability; compact navigation directory; vocabulary; only the typed page-context fields the capability declared, never `displayLabel`, member names, raw contacts or full member records; selected capability and `flowContext` metadata; bounded history; and in extraction mode only the tokenised paste and closed field map in the untrusted envelope) with no database or API read during prompt assembly, the current page context (typed minimal projection: ids, enums and booleans; no member names including `displayLabel`, raw contacts, OTP, tokens, bearer or full member records; identifiers only where strictly required by the DPA) and the bounded client history; R5 is single-shot, so no server read-tool results are sent; responses are `Cache-Control: no-store`; no PII appears in logs/telemetry/storage; the provider is the recorded named data processor with the DPA signed before R5. (Q5; guided flow; model extraction)

### AC-10: **Given** unmatched free text (no deterministic palette or sidebar pre-prompt match), **Then** the client calls the `/gateway/v1/assistant/*` route (rewritten to `/v1/assistant/*`) and executes only through the capability registry; **Given** model/provider failure, rate limit or daily budget cap, the deterministic palette still handles navigation and known safe verbs with a visible notice, there is no partial write and no silent retry of a mutating action, and a write retry reuses the idempotency key; a model request is one complete schema-validated response (non-streaming) with a pending block while waiting, and an in-flight request can be cancelled (aborts without retry, partial directive or write, keeping the palette available), with abort copy stating that cancelling stops the wait, not the action; **Given** an extraction request or its provider/level/budget is unavailable or fails, the `Extract with the Model` action is unavailable or shows an inline notice, no partial draft or write is created, and the deterministic Quick Paste parser and manual entry remain fully available. (Q4/Q15; model extraction)

### AC-11: **Given** the Admin Assistant settings page (proposed `#/admin/assistant`), **When** an authenticated officer views or saves it, **Then** an ordered model-candidate list per level (Quick, Thoughtful, Deep) and a default level can be read and saved, with one provider-neutral effort setting per level (`low` | `medium` | `high`); an unknown level, an unknown or dialect-unsupported effort, a default level with no valid candidate, or an invalid candidate entry is refused `422 validation_error`, while a non-default level may be saved empty and shows as not configured; the page also lists each model-capable capability's declared minimum level read-only and omits `modelUse: 'none'` capabilities (AC-26); each save is audited with the derived actor and time; reads/writes are `no-store`; model ids live only on that page and server-side. (Admin model priority; read-only declared minimum owner, 2026-12-26)

### AC-12: **Given** V2's no-per-officer-authorization model, **Then** the Admin Assistant settings page is reachable by any authenticated officer and the UI makes no admin-only claim; the settings route keeps an authorization-check seam; the admin-role gate is recorded as a backlog follow-up to switch on when the per-officer authorization/auth feature lands (owner, 2026-12-17). (Admin-role clarification)

### AC-13: **Given** the floating chat window, **When** the intelligence control renders, **Then** it is a compact Fluent menu button showing the current level on one line (for example `Quick`), and its menu lists exactly three Title Case level labels (`Quick`, `Thoughtful`, `Deep`) with the current one marked, a level the admin has not configured shown as `Not configured` and not choosable, and if the saved level is unconfigured the trigger reads `<level> · Not configured` (for example `Thoughtful · Not configured`); no model/provider name or "powered by" text appears anywhere in the assistant UI, responses or error copy, nor any effort setting in the floating chat window, assistant responses or error copy (effort is visible only on the Admin Assistant settings page, AC-11); the data-processor name may appear only in a consent line - the per-paste extraction consent (AC-23/AC-24) or the voice enablement consent (AC-16) - the sole exception to the provider-name rule; the selected level persists as validated `mr.assistant.level.v1` (no PII) and is sent as `{ level: 1 | 2 | 3 }` only for the next model call; an unknown/missing level is refused `422 validation_error`. (Level control)

### AC-14: **Given** a selected level, **When** the server calls the model, **Then** it resolves the effective level as the higher of the requested level (the admin default unless the officer selected another) and the selected capability's declared `minimumLevel` (a capability with `modelUse: 'none'` makes no model call; AC-26), resolves that level to the admin's ordered candidate list and the level's effort setting, tries candidates in order within the level with that same effort, falling to the next candidate on transport/HTTP failure or schema-invalid output with at most two candidate attempts per request (configurable down to one) and no automatic cross-level escalation, and degrades to the palette with a visible notice when none answers; the resolved model and effort are never returned to the client. (Admin-defined resolution; effective level and attempts cap owner, 2026-12-26)

### AC-15: **Given** the admin has not configured the selected level, **Then** the server makes no model call for it, the assistant says the level is not configured and the deterministic palette still answers; no hard-coded default model is used. (No implicit default)

### AC-16: **Given** a session where voice has not been enabled, **Then** typed input is fully usable and microphone/speech-output controls are off/not active; enabling voice requires an explicit consent action naming the processor; unsupported/denied browsers show an inline explanation and typing works; recognition fills the editable composer and never auto-submits; synthesis starts only on click, is stoppable and has a visible text equivalent; voice never performs OTP entry, typed purge confirmation, typed acknowledgement or any write, and is unavailable on USSD and `/v`. (Q6)

### AC-17: **Given** any assistant session, **Then** the transcript exists only in memory, is never written to localStorage/sessionStorage/IndexedDB/cookies/URL/logs, and is cleared on sign-out, unmount (including closing the floating panel) or `401`/`403`, while a route change with the panel open keeps the conversation; a guided-flow draft and its field answers are memory-only like the transcript, cleared on closing the panel, sign-out, `401`/`403` or handoff to the owning surface; the assistant state is cleared with the query cache. The `mr.assistant.level.v1` level preference is the only assistant value in localStorage and holds a level number only (no member PII); it is a UI preference and not part of the transcript. (Q13, UI NFR-4)

### AC-18: **Given** a chat-route validated model proposal (or another server-audited assistant capability action), **Then** the server appends an action-audit row (derived actor, intent/capability id, target, timestamp, outcome - the chat route records outcome `proposed` per validated proposal; committed writes are audited by the owning domain route; palette and pre-prompt actions are not counted until a later audit path) where `target` is a reference that may identify a member (such rows are purge-scrubbed) and writes no free-text prompt, free-form transcript, raw contact value, OTP or token; **Given** a member purge, any audit/transcript row carrying that member's PII (including a member-naming target) is erased/scrubbed; the audit table and purge hook are a migration hard gate. (Q13)

### AC-19: **Given** the assistant and sidebar block, **Then** keyboard-only operation reaches every control; `aria-live="polite"` announces new assistant content only (status and step changes announce politely once; pending and cancelled blocks do not re-announce the transcript); Escape closes the topmost layer and returns focus to the launcher or suggestion trigger; nested dialogs return focus to the composer; 360 px viewport has no horizontal scroll; `prefers-reduced-motion` skips waveform/panel motion; icon-only controls have accessible names; officer-facing labels/headings/buttons are Title Case and use the governed vocabulary/glossary; shared member identity label, date/time formatters and integer-minor-unit money are used everywhere. (Q16; UI NFR-1)

### AC-20: **Given** `/admin/ministries`, `/admin/defaults`, the unbuilt `/admin/audiences`, `/ussd/simulator` (dev-only) or visitor promotion until the promote route is in `openapi.json`, **Then** the assistant says "not available yet" and offers no invented action; placeholder pages show explain-only suggestions. (Q12)

### AC-21: **Given** the feature flag is off (default), **Then** no assistant launcher, sidebar block or entry point renders and no assistant endpoint is called; the assistant is not exposed in production until the spec approval, `0813` review, signed mock and §16 dependency decision (where applicable) are recorded. (Q18)

### AC-22: **Given** the assistant, sidebar block, intelligence control or Admin page is changed, **Then** comparison mocks per **affected signed** state (including the guided-flow states of AC-23; a metadata-only addition that leaves every signed state's pixels and copy unchanged needs no re-cut; only the affected states are added or re-cut, batched) with the claims catalogue and owner sign-off exist before the first code commit and baseline captures land in the round; any new route has Zod schemas, an OpenAPI snapshot and conformance; no new dependency lands without §16 approval. (Mock parity; contracts; §16)

### AC-23: **Given** a flow-capable capability (its registry entry declares `intake.kind: 'guided'`), **When** the officer picks its workflow, **Then** the assistant runs a deterministic client-side guided prefill flow inside the chat: step cards render 3-4 related registry-defined fields at once as Fluent controls with the label above each input (`Continue`, `Back`, optional `Skip` where the declaration allows, a progress cue and inline validation from pure validators shared with the owning surface), collecting answers into a memory-only draft; each declaration declares only its required intake fields (optional fields stay in the owning surface); the block follows the lifecycle `active` (step editing) to `complete` (summary) with `cancelled` and `error` outcomes and carries a quiet `Cancel Flow` action in the panel header (top right) that clears the draft and leaves the plain-text line `Flow cancelled. Nothing was saved.`; on completion the block shows a summary of what was entered (declared fields masked, e.g. contacts) and a primary button (`Open <Surface>`) that opens the capability's registered owning page, `DialogShell` dialog or `DrawerShell` drawer prefilled via the in-memory handoff (never URL or storage) as a typed client-owned frontend action (status idle/pending/opened/failed, inline error with retry on opener failure); the summary is an uncommitted proposal (nothing is saved until the owning surface submits) and edits in the owning surface are not synced back; the owning surface alone reviews, validates authoritatively and submits; the assistant never calls a write route; the flow's step answers, draft and summary never leave the browser for `/v1/assistant/chat` or the provider; where the capability declares an extraction source, an officer-initiated paste is handled deterministically in the browser by default (Quick Paste / pre-step card; one member per flow, multi-member lists refused and pointed at the member import) and may, only after an explicit `Extract with the Model` action and a per-paste consent line naming the data processor, send a `mode: 'extract'` request carrying the pasted source text with contacts and member numbers tokenised to the R5 extraction path; the model returns one closed `ScrapedMemberDraft` (`extract_member`) never a write, never invented identifiers, and never sees the flow's accumulated step answers, draft or summary; the result renders in the same client-owned `proposal` block (`proposed` -> `accepted`/`dismissed`, per-field edit/drop, `Use These Details`, `Discard`) and the officer confirms it before the flow starts; the provider/level/budget failure leaves the deterministic parser and manual entry working; the client-side duties in this AC are adhered to without exception, and where the model is needed for intelligent extraction/assistance it is not restricted beyond the security, privacy and closed-schema rules of this spec; while the flow is active its card fields are the answer surface and the chat composer remains for questions/commands within the workflow scope without being parsed into the draft; progress (`Step X of Y`) is deterministic from client state and no agent-generated plan, reasoning or tool-call block is rendered; when the composer is used for a question while a flow is active, the request carries the AC-9/AC-24 envelope plus the registry `selectedCapabilityId` and `flowContext` metadata and the model prompt is scoped to that workflow, so a question about another capability gets a short refusal with a navigation/palette hint rather than a page-wide answer; the existing generic page-explanation entry is the escape and sends a page-scoped request without `selectedCapabilityId`; a capability with no owning shared surface, or whose inputs are typed confirmations, OTPs/codes or reason/authorisation fields, stays `intake.kind: 'none'` and is not guided. (Guided prefill flow; owner, 2026-12-17; model extraction/Quick Paste/proposal owner, 2026-12-19)

### AC-24: **Given** free text on a signed-in page, **Then** the client first tries the deterministic palette and registry-owned sidebar pre-prompt (a match executes locally with no model call); unmatched free text is sent to `/gateway/v1/assistant/chat` as a stateless request carrying `message`, `level`, the typed minimal `pageContext`, optional selected capability id and `flowContext` metadata, and bounded client-supplied history (capped by the server; no guided-flow answers, drafts or raw contacts); the server builds the prompt from registry metadata only - a page-scoped allowed capability set for the route, or a workflow-scoped prompt (only the selected capability plus a short page description) when a workflow is selected or active - enforcing the allowed set, using a fixed system instruction and an untrusted data envelope, assembled in decision 28's fixed pre-join order from only the sources the capability's `design.prejoined` declares, including only its declared typed page-context fields and never `displayLabel`, member names, raw contacts or full member records, with a compact built-route navigation directory for cross-page "where" questions and never the raw spec or whole catalogue, and issuing no database or API read during prompt assembly; a capability with `modelUse: 'none'` issues no model request and never appears in a request payload; it calls one configured provider endpoint single-shot (candidates in order within the effective level and its effort, at most two candidate attempts per request configurable down to one, no repair-prompt loop; then `200 { mode: 'palette', notice }` for chat, or the deterministic Quick Paste/manual fallback for extraction), accepts only the closed output (plain text plus `choice` over allowed ids, `open_surface` or `navigate`, labels resolved from registry ids; no model-authored HTML/URLs/labels; and, in the officer-initiated `mode: 'extract'` request of AC-23, the closed `extract_member` with a `ScrapedMemberDraft` over the capability's declared field map only, no directives, absent fields left blank, no invented identifiers, multi-person pastes refused with a one-member-only refusal), rejects off-scope ids and HTML/URLs, answers ambiguity with a `choice` and unknown/out-of-register with a refusal, and logs no prompt text, extracted values or PII; a client-side guard detects raw contact values in free text before any model call (routing "find by contact" locally to `FindByContactDialog` with the value never sent, or replacing/blocking with an inline hint) and the server rejects or redacts raw contact patterns; the `mode: 'extract'` path is the sole, explicit per-paste consent-gated exception: identifiers are tokenised client-side before the request and restored locally, and raw contact/member-number patterns are rejected server-side in every assistant request (only tokenised extraction payloads are accepted); a chat-route validated proposal (including a validated extraction) appends an audit row with outcome `proposed`, capability id and level, with no prompt text or values and a member-free target for extraction; a page without a context publisher gets route-only context and no state-dependent capabilities. (Model interactivity; owner, 2026-12-19; model extraction/consent/tokenisation owner, 2026-12-19)

### AC-25: **Given** the Admin Assistant settings page (`#/admin/assistant`) in R4, **When** an authenticated officer views or saves the sidebar workflow ranking, **Then** each curated page shows the curated default order and the officer can reorder its declared curated capabilities and reset to the curated order; the church-wide per-route order is validated against the route's declared curated id set (unknown route, an id outside that route's declared curated set, or a duplicate id is refused `422 validation_error`; a declared state-conditional id such as Revoke Verification while the member is currently unverified is accepted and filtered at runtime; palette-only capabilities such as notifications are not in the curated set and are refused), stored in `assistant_settings.sidebar_order`, read/written `no-store` and audited with the derived actor and time; the saved order drives the expanded sidebar (first five plus `View more...`), the `View more...` dialog and the 56 px rail menu in that order, and palette matching/listing follows it; eligibility, wave and page-context filters still decide what appears and the override never adds, hides or enables a capability; the generic and placeholder trios keep their fixed three-entry order and are not editable; the R3 selector accepts the same per-route override input, applies it only to eligible entries over the curated default, defensively ignores out-of-set/malformed ids, and resolves the state-dependent slot 1 with explicit precedence: Revoke Verification when `verification === 'verified'`, else Verify Membership when `verification === 'unverified'` and `hasUnprovenContact`, else omits slot 1 (no duplicate; omitted while `verification` is `null` with `hasUnprovenContact` false and joins once loaded). (Admin sidebar ranking; owner, 2026-12-19)

### AC-26: **Given** any capability in the registry, **Then** it declares a `design` block with `businessQuestion` (one officer question, in officer words), `prejoined` (a closed list of pre-join sources), `deterministic` (a closed list of named code seams), `modelUse: 'none' | 'free-text' | 'extract'`, and `minimumLevel?: 'quick' | 'thoughtful' | 'deep'` (required unless `modelUse` is `'none'`); all 32 existing entries (25 active and 7 named-unavailable intents) declare `modelUse: 'none'`, every named `prejoined` source resolves to a route-descriptor field, page-context publisher field or registry prompt source, every named deterministic seam resolves to a real code export or test, a missing or shape-invalid declaration, an unresolving source or seam, or a model-using capability with no `minimumLevel` fails admission by a meta test, and a business question phrased as an API resource or verb, or a routine step declared model-use that could be code, fails the onboarding grill and spec review; **Given** a deterministic path (palette match, sidebar or pre-prompt click, `what-is-this-page`, `explain-page-actions`, `find-related-page` and navigation, guided-flow steps/validation/summary/handoff, Quick Paste parsing, owning-surface open, typed confirmation, unavailable/placeholder reply, contact guard/tokenisation, candidate-attempt cap), **Then** no `/v1/assistant/chat` request or model call is issued and the page explanation renders from the route descriptor's authored reviewed `explanation` copy (one or two sentences from its purpose and built surfaces; `explain-page-actions` derives from the route's capability list); **Given** a model-using capability, **Then** the prompt is assembled in the fixed pre-join order (system instruction; route descriptor; capability catalog scoped to the route or selected capability; compact navigation directory; vocabulary; only the declared typed page-context fields; selected capability and `flowContext` metadata; bounded history; and in extraction mode only the tokenised paste and closed field map in an untrusted envelope) with no database or API read, never `displayLabel`, member names, raw contacts or full member records, and a `modelUse: 'none'` capability never appears in a request payload; the server resolves the effective level as the higher of the requested level (the admin default unless the officer selected another) and the capability's declared `minimumLevel`, the R4 Admin page lists each model-capable capability's declared minimum level read-only and omits `modelUse: 'none'`, no automatic cross-level escalation occurs, and the server makes at most two candidate attempts per request (configurable down to one) with abort copy stating that cancelling stops the wait, not the action; **Given** the R4 `assistant_usage` row, **Then** it records an `actions` counter and actions per answered turn are counted per capability as 1 + failed candidate attempts while the per-officer/per-level budget remains an abuse fence; **Given** a model-using capability's rollout, **Then** the R5 plan carries one arithmetic line (expected actions per answered turn, answered turns per completed workflow, monthly volume, and cost at 3× volume and 2× actions) before daily caps are chosen, the shipping round names the action-count owner and drift path (ledger review at round close), palette-only answers add no telemetry (palette coverage accepted unmeasured), and no AC states a percentage saving. (Four-lever design and cost measurement; owner, 2026-12-26; rationale in `agent-workflow-harness-costs.md`)

## Testing Decisions

**What makes a good test.** Assert external behaviour — what the officer sees, which dialog opens
with which prefilled values, which request body/ETag/idempotency key is sent, which rows/audit are
written, and which error sentence appears — never model internals or prompt text. The model and
speech layers are ports with deterministic fakes; tests run without a live provider, microphone or
speaker. A test command that runs zero tests is a failure; the repo's two-re-run flake rule applies.

**Agreed seams (highest first — approved with the spec, 2026-12-17).**

1. **Server assistant/tool seam (Q4 hybrid).** A service/route at the API seam (`run`/supertest +
   PGlite, like `tests/api/*`), with a fake model port returning scripted responses, asserting: the
   closed output schema and parameter validation (Zod); unknown or off-scope capability ids are
   rejected; a destructive/typed act is never executed by the model (the owning surface opens);
   writes go through the existing domain service/repository so the derived actor and append-only
   rows are recorded; prompt-injection text in page context or registry metadata does not widen the
   allowed set or call an unintended capability; rate limits are Postgres-backed and return
   `429`; refusals map to the existing problem codes; responses are `no-store`; no PII/OTP/contact
   value in responses or logs. The palette only still covers the deterministic path. If routes are
   added, the OpenAPI snapshot + conformance test follow the existing contract pattern. Also the
   admin model-priority/settings service: level enum validation, per-level effort (`low`/`medium`/`high`) persisted and validated, an unknown or dialect-unsupported effort `422`, effort passed to the adapter, level → candidate resolution in
   order, fallback within the level, unconfigured → no model call + palette, no model/provider id
   in responses, audited settings write, `no-store`; a new table/migration follows the PGlite
   migration pattern and is a hard gate (AGENTS §17).
2. **UI DOM seam.** The existing DOM lane (`renderWithProviders`, `@testing-library/react`,
   `*.dom.test.tsx` pattern) for the assistant feature and its presentational children: launcher
   opens/closes and returns focus; Escape closes the topmost layer; `aria-live` announces new
   assistant text only; typed generative-UI blocks render through the Fluent component map and an
   unknown block falls back to text; a write-intent block opens the owning dialog (e.g.
   `ContactsDialog`/`ConfirmDialog`/`ReasonDialog`) prefilled rather than calling the write route;
   the speech adapter fake drives idle/listening/auto-stop/cancel/error/unsupported/playing/stopped
   states, the transcript is editable before send, voice cannot submit a typed confirmation; the
   composer is keyboard-operable and the panel fits 360 px (jsdom layout caveat: use existing dom
   patterns, layout checks in Playwright). Reuse the guarded API stub set and `renderWithProviders`.
   The **sidebar block** is covered here too: the expanded 260 px sidebar renders up to five registry
   suggestions for the route/context (e.g. Verify vs Revoke by proof state), with `View more...` opening a `DialogShell` dialog showing all eligible workflows on the page as a context-card grid with a search box and four-card pager when more than five are eligible; the dialog tests assert all eligible workflows listed across pages (including the first five and later ranks, never remainder-only), search filtering by label and one-line description plus the no-match empty state, pager Prev/Next and search reset, card selection closing the dialog/opening or appending the suggestion/starting the capability/focusing the composer with zero writes, and Escape/backdrop/Close focus return to the trigger plus route-change close; the
   collapsed 56 px rail renders one icon button with the Fluent `Menu` of the same shown entries
   (up to five, plus `View more...` when more are eligible) plus `Open Assistant`, keyboard/focus
   return works (including from the dialog), `/connect` hides both block and launcher, a placeholder
   page shows only explain entries, and clicking a suggestion opens the floating chat window with the
   pre-prompt started and **performs no write**.
   It also covers the 3-level intelligence control (three labelled levels in a Fluent control, no
   model/provider text, persisted/validated `mr.assistant.level.v1`, sends only the level) and the
   admin settings page when built (three priority lists with the per-level effort control, validation
   error, save pending/disabled).
   The **guided prefill flow** is covered here too: registry field/validator alignment meta tests,
   advancing with valid answers and blocking with the owning surface's messages, `Back`/`Skip` and
   the summary's masked fields, `Open <Surface>` opening the real owning page/dialog prefilled from
   the in-memory handoff with **zero write requests**, the draft cleared on close, and no flow value
   in any assistant request payload. The refinement adds tests for the block lifecycle
   (`active/complete/cancelled/error`), `Cancel Flow` clearing the draft and leaving the cancelled
   line, the typed frontend action status (`idle/pending/opened/failed`) and opener-failure retry,
   the proposal boundary (no sync-back after owning-surface edits), the R5 `flowContext` payload
   containing registry metadata only (no draft values), abort on an in-flight request with a late
   response ignored and no retry, and a server adapter test that provider reasoning output is
   stripped and never forwarded or logged. Model interactivity (AC-24): prompt-builder tests that the
   page-scoped catalogue contains no off-page or unavailable capability, no secrets or raw contacts,
   and every allowed capability has metadata; the workflow-scoped prompt contains only the selected
   capability and rejects an invalid/stale selected id with 422; history cap and unknown-field
   stripping; palette-first dispatch (a palette match or pre-prompt issues no model call); closed
   output schema (unknown ids, off-page ids, HTML/URLs, malformed JSON, injection fixtures, reasoning
   stripped); provider candidate pass including a schema-invalid response then palette degradation;
   effort mapped through the adapter and never shown in the floating chat window, responses or error
   copy; sensitive-input guard; audit rows for
   validated proposals with outcome `proposed`; route-only fallback for a page without a publisher;
   mid-flow other-capability refusal and the page-explanation escape (page-scoped request without
   `selectedCapabilityId`); workflow-filtered history; `PROMPT_VERSION`/schema version recorded and the
   prompt metadata complete for every capability.
   **Onboarding (decision 25; four-lever declaration owner, 2026-12-26):** meta tests reject an
   incomplete capability bundle (registry entry, `design` block, server id, reviewed prompt
   metadata, sidebar selector membership, intake/validator references), a missing route descriptor
   or a missing descriptor `explanation`, an unresolving `design.prejoined` source or
   `design.deterministic` seam, a model-using capability without `minimumLevel`, a `modelUse: 'none'`
   capability declaring one, or client/server applicability drift; where the owning surface is
   already built (the membership exemplars), the bundle is declaration, metadata and tests with no
   new surface - a workflow/page with no built owning surface stays explain/navigate only.
   **R3 pilot, required fields and model extraction (owner, 2026-12-19):** API tests assert
   `POST /v1/members` rejects missing/invalid `dob`, `gender` or `placeOfResidence` with `422
validation_error` naming the field, accepts a complete payload, keeps `updateMemberSchema`
   partial while the edit form requires them on save, and records the import, `POST /v1/visitors` and USSD exceptions; the
   OpenAPI snapshot and conformance test follow; UI/unit tests cover `validateMemberForm`,
   `createEmptyMemberForm` blank gender, `fromMemberDetail` and the payload guard, and the member-add
   baseline is re-shot. Assistant DOM tests cover the three-card required-only flow, Reach
   contact-or-guardian branch (no free Skip), Quick Paste valid/partial/unmatched/multi-member
   parses, proposal accept/discard/edit/drop and zero writes, the in-memory handoff and strict-mode
   mount, zero model/network calls in R3, the selector order override/fallback, and the five/View more/rail states; the View more dialog tests cover the all-eligible paginated context-card grid, search/no-match empty state, card selection with zero writes and composer focus, and focus return/route-change close. Module tests cover the required create contract and member-record validation.
   R4 tests cover settings/sidebar-order validation (`422` unknown route, id outside the declared curated set, duplicate; state-conditional declared ids accepted and filtered at runtime), storage,
   reset, audit, Admin UI and selector order application. R5 contract tests cover the extraction
   request variant (tokenised identifiers, no history/draft values, raw contact/member-number
   rejection), the closed `extract_member`/`ScrapedMemberDraft` schema (unknown/off-scope keys,
   blank fields, invented identifiers rejected, multi-person refusal), prompt-injection fixtures,
   no write, consent gate, provider failure/palette fallback, per-officer/level budget and paste cap,
   the `proposed` audit row and no prompt/value logs; one live extraction e2e.
   **Action-count design (AC-26; owner, 2026-12-26):** meta tests assert every capability has a
   complete valid `design` block, all 32 existing entries declare `modelUse: 'none'` (25 active, 7
   named-unavailable), every `prejoined` source resolves on its route/descriptor/publisher/registry
   scope and every `deterministic` seam resolves to a real code export or test, each built route's
   deterministic explanation equals its descriptor `explanation` copy, and no AC states a percentage.
   DOM tests assert no `/v1/assistant/chat` request for palette match, pre-prompt, sidebar click,
   deterministic page explanation, guided flows, unavailable replies, typed confirmations, Quick
   Paste and contact guard. R5 prompt-builder tests assert the fixed pre-join order, only the
   declared page-context fields, `displayLabel`/names/contacts/records excluded, no DB/API read
   during assembly, palette-first dispatch, and that a `modelUse: 'none'` capability never appears
   in a request payload; server unit tests assert effective level = max(requested level,
   capability minimum), no cross-level escalation, and at most two candidate attempts (configurable
   down to one). R4 contract tests assert `assistant_usage.actions` increments per answered turn and
   the Admin read-only minimum-level list; the R5 plan check asserts the 3× volume / 2× actions
   arithmetic line is present before daily caps; a meta test checks `check-round` R10's round-doc
   ledger shape (six columns) once the guard lands in R4, and the first three ledger rounds are
   baseline.
3. **Playwright e2e / live conformance seam** (existing `ui/e2e/` pattern, the `verify` `ui` and
   `ui-e2e` checks): one representative workflow per wave against the seeded/live API, e.g. "open
   member → ask to verify → owning dialog shows masked destination and never a code" and "open event
   detail → ask to cancel an occurrence → dialog requires a reason and the occurrence becomes
   read-only"; plus a baseline capture (`ui/e2e/capture.spec.ts`/`baseline/`) for the new screen
   states. Mock-only passes are not delivery; live-vs-mock conformance applies to any new endpoint.
4. **Speech adapter seam.** A pure state-machine unit test for the recognition/TTS adapters
   (feature-detect, permission denied, interim result, 30 s/silence auto-stop, cancel discards,
   stop-on-close/sign-out, no autoplay); real microphone/speaker and axe remain the manual/browser
   gate.
5. **Action-audit and purge seam (Q13, when the migration is adopted).** An API/PGlite test that an
   assistant capability action appends an action-audit row (derived actor, capability id, target,
   outcome, timestamp — not free-text prompts) and a member-purge test that scrubs/erases any row
   carrying that member's PII. The migration follows the existing PGlite migration pattern and is a
   hard gate that needs its own round pre-authorised by name (AGENTS §17).

**Prior art.** API tests under `tests/api/` (PGlite `run`/supertest); UI DOM tests
(`ui/src/**/*.dom.test.tsx`, `renderWithProviders` in `ui/src/test/render.tsx`); formatter and
preference tests (`ui/src/format/*.test.ts`, `ui/src/theme/*.test.ts`); Playwright specs under
`ui/e2e/` and the capture/verify config; contract/OpenAPI snapshot scripts
(`scripts/openapi-snapshot.mjs`, existing conformance tests).

**Modules to test.** Assistant feature + presentational children, the sidebar Suggested Workflows
block (expanded + 56 px rail), the 3-level intelligence control, the admin model-priority settings
page and the speech/recognition adapter (DOM/unit); the assistant server route/service/tool
runner/model port and the Q13 action-audit service/purge hook (API, when adopted); one or two
representative e2e flows + baseline captures; generated `UiDirective` block rendering and
confirmation routing; existing owning dialogs unchanged (their own tests still cover them).

## Delivery rounds (owner-approved implementation frontier, 2026-12-17)

The owner answered the implementation `grill-flash` round **"all yes"** on 2026-12-17 and added
**"put this under feature flag"**. This section records the round split and the decisions not
otherwise in the spec; the 2026-12-17 behaviour decisions and AC-1…AC-22 are unchanged (R2 adds AC-23).

### Feature flag (owner, 2026-12-17: "put this under feature flag")

The **whole assistant** is behind off-by-default feature flags: build-time `VITE_ASSISTANT` in the
UI (exact `'true'` check) and runtime `ASSISTANT_ENABLED` in the server env schema. Both default
off. When the UI flag is off, no launcher, sidebar Assistant block, floating chat window,
intelligence control or Admin Assistant settings page renders and no assistant request is issued.
When the server flag is off, the assistant routes are not mounted (unknown route) and nothing
reaches a model. The flags gate every round's surface, routes, model calls and voice paths; tests
cover both directions (off hides/refuses; on exposes per round); no production exposure until the
§16/data-processor decision (where applicable) and the gates are recorded.

### Rounds

| Round | Scope                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | ACs claimed / deferred                                                                                                                                                                                                                                                                                                                                                                                                                   | Gates                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1    | Docs-only spec amendments: UI shell pointer + §4.2 rule 9 + AC-67; this spec's changelog, Delivery rounds, implementation decisions and feature-flag rule. No code, no API spec.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | none (docs)                                                                                                                                                                                                                                                                                                                                                                                                                              | Tier 1 docs profile; owner-directed 1214 (`cline-pass`) spec review + owner approval of the amended text before R2                                                                                                                                                                                                                                                                                                                                                                             |
| R2    | Mock set in the owner-selected `mockups/chat-assistant/` (launcher/sidebar shell re-cut states and the feature set together) + `documents/mock-claims/assistant.json`; thirteen states (shell expanded/collapsed/menu/360 rail; panel open/palette-answer/degraded; placeholder explain-only; Admin rest + error/unconfigured; guided-flow step / validation / completed summary; panel closed is drawn on the shell resting states); voice states deferred to R6, typed directive blocks to R5                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | none (mocks)                                                                                                                                                                                                                                                                                                                                                                                                                             | owner signs `signed`; shell re-cut re-signed; catalogue §10a pass                                                                                                                                                                                                                                                                                                                                                                                                                              |
| R3    | UI pilot (flag) plus the required create-member contract change: `AppShell` launcher, sidebar block with the registry sidebar selector and the optional per-route admin ranking override seam over the curated default (AC-25; up to five shown entries + `View more...` all-eligible context-card grid + search/pager `DialogShell` dialog; `45vh` capped scroll; six curated slots on `/members/:memberNo` (declared curated set of seven ids with a state-conditional first slot), capability registry + surfaces (directed inventory: Verify explain-only in R3, Restore `ConfirmDialog` added, low/high opens with zero write, palette composer with contact guard), capability onboarding bundle with route descriptors and meta tests (decision 25), page context provider with `MemberDetailPage` the only Wave-1 publisher (`{ memberNo, displayLabel, verification, archived, hasUnprovenContact, confirmed }`), deterministic palette only; the generic guided prefill flow (engine, `GuidedFlowBlock`, in-memory `AssistantHandoffProvider` handoff, two exemplar declarations: required-only three-card Add a New Member -> `MemberFormPage` page with Quick Paste pre-step and `proposal` block, and Log a Call -> `LogCallDialog` dialog with optional `initial` prop, plus the `MemberFormPage` prefill seam), the typed closed client block model with flow lifecycle and `Cancel Flow` and `proposal` kind, typed client-owned frontend actions; R3 comparison mocks 05/06/11-13 re-cut and 14-19 added/signed before code + baselines; the `POST /v1/members` create contract requires `dob`, `gender`, `placeOfResidence` (API/UI/member-record spec amendments, OpenAPI snapshot, `validateMemberForm`, gender explicit no default, add/edit form; update partial; member import, `POST /v1/visitors` and USSD documented exceptions; migration-free)                                                                                                                                                                                                      | claims AC-1..AC-6, AC-19..AC-22, the deterministic part of AC-23 (flow + Quick Paste/proposal), and the required-field product ACs in the API/UI/member-record specs; defers AC-7 full (model-intent launch to R5), AC-8/9/10 (to R5), AC-11..AC-15 and AC-25 (to R4/R5), AC-16 (to R6), AC-17 (in-memory transcript/draft assertions only), AC-18 (to R4/R5), AC-24 and extraction (to R5); no assistant route, model call or migration | Tier 2; create-contract wire-contract hard gate approved by name (owner 2026-12-19); baseline captures + coverage line; DOM/API/unit tests assert zero writes on suggestion/pre-prompt, owning-dialog open, Restore confirm, flow steps/Quick Paste/proposal and the `Open <Surface>` handoff; flow field/validator alignment meta tests; route/onboarding/id mirror meta tests; selector order-override tests; `smoke` for the create-contract/auth/wire change; OpenAPI snapshot/conformance |
| R4    | Migration `0053_assistant` (`assistant_settings` incl. `sidebar_order` JSONB, `assistant_usage` incl. the decision-28 `actions` counter, `assistant_action_audit` + purge scrub hook; number refreshed 2026-12-26, re-check at R4 open), `GET/PUT /v1/assistant/settings` (API spec + Zod + `openapi.json` snapshot as first commit; settings include per-page sidebar ranking validation, unknown route/id/duplicate refusal 422, `no-store`, audit), Admin page `#/admin/assistant` with the per-level effort control, model-priority lists, default level, the read-only list of each model-capable capability's declared minimum level (`modelUse: 'none'` omitted; AC-26) and the per-route sidebar ranking UI (reorder/reset; mock states 09/10 re-cut and re-signed before first Admin code commit; a reordered-sidebar state if pixels change), level control persistence, the `design` block on all 32 entries (`modelUse: 'none'`) with `check-round` R10 ledger-shape guard and meta tests (decision 28), `requireAssistantAdmin()` seam (any authenticated officer for now; backlog row owns gate); still no model call; `ASSISTANT_ENABLED` server flag lands with the settings routes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | claims AC-11..AC-13 (settings/level control, read-only declared minimum list), AC-25 (admin sidebar ranking), AC-17, AC-18 (settings/audit schema and migration; the chat-route `proposed` row lands with R5), and the R4 part of AC-26 (`design` declaration/meta tests, `actions` counter, read-only minimum list, ledger guard)                                                                                                       | migration hard gate pre-authorised by name; `smoke` + PGlite migration + drift check; Tier 2                                                                                                                                                                                                                                                                                                                                                                                                   |
| R5    | `/v1/assistant/chat` (API spec + Zod + snapshot first commit), `fetch` provider adapter port, admin-ordered level -> candidate resolution with effective level = max(requested level, capability minimum) and at most two candidate attempts (configurable down to one; no cross-level escalation), per-officer per-level Postgres budgets, 200 + typed `notice` degradation, typed `UiDirective` blocks, one complete non-streaming validated response with a pending block and client abort, registry-derived `flowContext` metadata and `selectedCapabilityId` only (no values); the model-interactivity contract (AC-24: palette-first dispatch, bounded client history, server-built page-scoped and workflow-scoped prompts from registry metadata in decision 28's fixed pre-join order with only declared page-context fields, `displayLabel` excluded, no DB/API read, `modelUse: 'none'` never requested, page-scoped enforcement, closed output, provider endpoint with at most two candidate attempts then palette, per-level effort, typed minimal page context, sensitive-input guard, single-shot reads, proposal audit, route-only fallback); deterministic page explanation from each route descriptor's authored `explanation` copy with `explain-page-actions` derived from the route capability list and zero model calls; the four-lever `design` block consumed by the prompt builder; the R5 plan arithmetic line (expected actions per answered turn, answered turns per completed workflow, monthly volume, cost at 3× volume and 2× actions) written before daily caps; the officer-initiated extraction mode (same route): explicit `Extract with the Model` + per-paste consent naming the data processor, client tokenisation of contacts/member numbers, server raw-pattern rejection, closed `extract_member`/`ScrapedMemberDraft` output, one-member refusal, client validation/token restoration, deterministic Quick Paste fallback, DPA/no-training/no-retention signed before R5, proposed audit row with no value/prompt, paste cap/budget | claims AC-7 full, AC-8, AC-9, AC-10, AC-14, AC-15, AC-18 (chat-route proposal audit, incl. extraction), AC-23 (workflow-scoped composer question/refusal and model extraction/proposal), AC-24, and the R5 part of AC-26 (deterministic explanation, effective level, attempts cap, pre-join prompt order, arithmetic line)                                                                                                              | data-processor/DPA decision signed before R5; conformance/e2e; Tier 2                                                                                                                                                                                                                                                                                                                                                                                                                          |
| R6    | Voice: browser Web Speech API adapter, consent line naming the processor, recognition/TTS states, opt-in/off by default                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | claims AC-16                                                                                                                                                                                                                                                                                                                                                                                                                             | Tier 2; speech adapter seam; real mic/speaker manual smoke                                                                                                                                                                                                                                                                                                                                                                                                                                     |

Each round is a PR off `main` with its own round doc, its own worktree/slot from `main`,
`round:preflight`-copied brief fields, `Verbs this round needs: branch, commit, push, pr, merge`
(default cap 12), and `publish` only on the owner's word. R2–R5 run at Tier 2 with the peak
`worker-flash` worker, an independent code reviewer (`reviewer-pro`; first 1214 rung, or the next
per the AGENTS §3/§10a ranking), and the owner-directed 1214 (`cline-pass`) seat for this R1 spec
text; one worker, no parallel tracks.

### Curated Wave-1 suggestions (seed top-3; sidebar shows up to five)

The capability registry seeds these routes with the curated suggestions below (the design record's
§3.9 is the source; this table makes the list durable in the spec). The seed is the first three ranked
suggestions per route; the selector shows up to five eligible entries in curated order and adds further
ranked entries only by wave amendment. The R3 amendment (owner, 2026-12-19) adds ranks 4-6 for
`/members/:memberNo` only: rank 4 Manage Contacts, rank 5 Edit Member, rank 6 Archive Member (the sidebar shows the first five; Archive Member is reachable through `View more...` when eligible); the first slot is state-conditional with an explicit precedence: Revoke Verification when `verification === 'verified'` (any contact proof or officer confirmation exists, taking precedence even when an unproven owned contact also exists); otherwise Verify Membership (explain-only in R3) when `verification === 'unverified'` and `hasUnprovenContact` is true (an owned contact is not yet proven and no confirmation exists); otherwise the slot is omitted (no duplicate fallback) and the remaining ranks 2-6 are the five shown entries with no `View more...`; while the page context is loading (`verification === null`, `hasUnprovenContact === false`) the state-dependent slot is omitted and joins once loaded. The registry
filters by availability and current context and offers only capabilities that exist in the current
wave; when more than five are eligible, the sidebar shows its first five plus `View more...`, and the dialog shows every eligible workflow (including the first five) in rank order with search and a four-card pager. The curated order is the default; an authenticated admin reorders the declared curated capabilities per curated route in R4 (AC-25, `assistant_settings.sidebar_order`) and the selector applies that override
over the curated default (R3 seam). Action-audit ranking may inform the default order later. The
generic and placeholder trios stay three entries and are unaffected by the increase.

| Route                                                                                                     | 1st suggestion                                            | 2nd suggestion                        | 3rd suggestion            | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/members`                                                                                                | Find a Member (WF-M01)                                    | Add a New Member (WF-M03)             | Find by Contact (WF-M02)  | Read/prefill in Wave 1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/members/:memberNo`                                                                                      | Verify Membership (WF-M06) / Revoke Verification (WF-M08) | Assign Shepherd (WF-M09)              | Add Subscription (WF-M12) | State-conditional slot 1 with precedence: Revoke opens confirm when any proof or confirmation exists (`verification === 'verified'`); else Verify explain-only when `verification === 'unverified'` and an owned unproven contact exists; else omitted (no duplicate); ranks 2-5 Assign Shepherd (opens dialog), Add Subscription (explain/navigate), Manage Contacts (opens ContactsDialog), Edit Member (navigate); rank 6 Archive Member (opens confirm) is the sixth eligible sidebar entry when slot 1 is present (reachable through `View more...`); notifications is palette-only - see decision 26. |
| `/members/new`, `/members/:memberNo/edit`                                                                 | Help Complete This Form                                   | Explain Guardian Requirement (WF-M04) | Save and Open Member      | The pre-prompt explains the current step; no auto-submit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `/members/archived`                                                                                       | Find an Archived Member                                   | Restore a Member (WF-M16)             | Explain Archive and Purge | Restore opens the owning confirm.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `/settings`                                                                                               | Change Date Format                                        | Change Appearance                     | Sign Out                  | Preference controls only; sign-out routes through the account flow.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Placeholder routes (`/admin/ministries`, `/admin/defaults`, `/admin/audiences`) and dev `/ussd/simulator` | What Is This Page?                                        | What Is Not Built Yet?                | Find the Related Page     | Explain/navigate only; "not available yet".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

### Implementation-round decisions (owner, 2026-12-17, "all yes" + "put this under feature flag")

1. **Rounds (Q1)** — six rounds, R1–R6, in the order above, one worker each, serial.
2. **R1 (Q2)** — docs-only Tier 1 round, docs CI profile; R2 waits for owner approval of the amended text after the owner-directed 1214 (`cline-pass`) review.
3. **R3 pilot scope (Q3; owner, 2026-12-19)** - claims AC-1..AC-6, AC-19..AC-22, the deterministic part of AC-23 (flow + Quick Paste/proposal) and the required-field product ACs in the API/UI/member-record specs; the AC-round table above records the deferrals (AC-7 full, AC-8/9/10, AC-11..AC-15 and AC-25, AC-16, AC-18, AC-24 and extraction to their rounds; AC-17 assertions are supporting); AC-4/AC-6 are proved by DOM tests that assert zero write requests and open a real owning dialog read-only-prefilled, with Verify explain-only and Restore guarded by a `ConfirmDialog`; the `POST /v1/members` create-contract change is a wire-contract hard gate approved by name for R3, still with no assistant route, model call or migration.
4. **Execution mode (Q4)** - R2-R5 at Tier 2, peak `worker-flash` seat, independent code reviewer, spec text on the separate review seat (owner-directed 2026-12-17: the R1 review runs on the 1214 build of the peak-selected provider, `cline-pass`), one worker, no parallel tracks (shared shell files/`openapi`/migrations).
5. **Round mechanics (Q5)** — own worktree/slot from `main`; `round:preflight` fields; round doc committed first; five verbs (`branch, commit, push, pr, merge`); reviewer against `documents/rounds/review-brief.md`; no pre-authorised `publish`.
6. **Mock homes (Q6)** — owner (2026-12-17): all R2 mocks are cut in `mockups/chat-assistant/` (the shell re-cut states and the feature set together) with `documents/mock-claims/assistant.json`; the earlier `mockups/v2-shell/` + `mockups/assistant/` split is superseded (change log).
7. **R2 inventory (Q7)** — the thirteen states above in R2; voice states in R6, typed directive blocks in R5.
8. **Sign-off (Q8)** — owner signs R2 as `signed` (no auto-signed); R3/R4 add baseline captures (`capture.spec.ts`/`capture-verify.spec.ts`) in the same round as the screen; `Mock coverage:` line each round.
9. **Contracts (Q9)** — UI spec amendment in R1; API spec + Zod + `openapi.json` snapshot inside R4 (settings) and R5 (chat) as each round's first commit; no unfrozen contract in `main` between rounds; hand-written fixtures from contract examples with a conformance test (standing backlog exception).
10. **Degradation (Q10)** — `/v1/assistant/chat` answers `200` with `{ mode: 'model' | 'palette', notice: 'model_unconfigured' | 'level_not_configured' | 'quota_exhausted' | 'provider_unavailable' }`; no new problem codes; `validation_error` remains the only `422`, `too_many_requests` the only `429`; notices render inline. A per-officer, per-level **rate-limit** hit is the `429 too_many_requests` refusal (the client shows it as an inline notice and the deterministic palette stays available), while **quota/daily-budget exhaustion** is the `200 { mode: 'palette', notice: 'quota_exhausted' }` degrade; AC-10's "rate limit … visible notice" is satisfied by the surfaced `429`.
11. **Spec owns the rounds (Q11)** — this spec owns the rounds table/changelog; round docs cite it; any wave change later is a behavioural amendment (0813 + owner).
12. **Capability registry (Q12)** — one registry in `ui/src/assistant/capabilities.ts` + `surfaces.ts`, server `tools.ts` keyed by the same ids, and a meta test that the id sets agree, surface ids import, and capability routes exist in `ui/src/app/router.tsx`.
13. **Page context (Q13)** - `PageContextProvider` in `AppShell` + `usePublishPageContext`; in R3 `MemberDetailPage` is Wave 1's only publisher (`{ memberNo, displayLabel, verification: 'unverified' | 'pending' | 'verified' | null, archived, hasUnprovenContact, confirmed }`); `verification: null` until the page loads its data (the selector excludes proof-state entries until then); `pending` stays in the type for R5 only; `displayLabel` uses the shared member label and stays memory-only; no DOM inference, no duplicate query state; the context clears on unmount or path change and the hook is idempotent for StrictMode; `confirmed` is `confirmedAt != null`; `verification` is `'verified'` when any contact proof exists or `confirmed` is true, `'unverified'` when loaded and neither, `'pending'` is reserved for R5, and `null` before load; `hasUnprovenContact` is true when any owned contact is not yet proven (regardless of other proofs or confirmation), `false` when loaded and none, and `false` while `verification` is `null`.
14. **Sidebar suggestions (Q14; owner, 2026-12-19)** - the curated Wave-1 suggestions table (above) is authoritative for `/members`, `/members/:memberNo`, `/members/new`, `/members/:memberNo/edit`, `/members/archived`, `/settings` and the placeholder/dev routes; it seeds the first three ranked entries per route, with ranks 4-6 added for `/members/:memberNo` in the 2026-12-19 amendment (Manage Contacts, Edit Member, Archive Member). Every other route shows the generic explain trio (`What Is This Page?`, `Explain This Page's Actions`, `Find the Related Page`) until its wave; placeholder and unbuilt/dev routes keep the placeholder trio (`What Is This Page?`, `What Is Not Built Yet?`, `Find the Related Page`), so the two trios are route-state chosen and stay three entries. `Open Assistant` is the launcher action and appears once in the 56 px `Menu`, never repeated inside the trio (satisfying AC-2/AC-3). The sidebar list is the registry's pure selector (route pattern + page context + current wave) over the curated ranking, filtered to available/applicable capabilities; the selector accepts an optional per-route admin order override (R3 seam; `assistant_settings.sidebar_order` in R4, AC-25) applied only to currently eligible entries over the curated default, never adding, hiding or enabling a capability; the per-route declared curated id set includes state-conditional ids (Verify and Revoke are separate declared ids for slot 1) and excludes palette-only capabilities such as notifications, and malformed/out-of-set stored ids are defensively ignored; the expanded block shows the first five plus `View more...` when more are eligible, and the `DialogShell` dialog opened by `View more...` shows all eligible workflows on the page as a responsive two-column context-card grid (label plus one-line description for judgment) with a search box filtering by Title Case label and one-line description (case-insensitive trimmed substring; resets to page 1) and a four-card pager (Prev/Next plus a page indicator; absent in the no-match empty state); the 56 px Menu mirrors the shown entries and `View more...`; the selector and dialog are built in R3. Action-audit counts may inform the default order later; they never silently override the saved admin order.
15. **Feature flag (Q15 + owner instruction)** - two independent flags, both off by default (above); no config endpoint in Wave 1; disabled server answers `route_not_found`; each round records both settings and tests each direction; the whole assistant sits under these flags ("put this under feature flag"). R3 defines and tests `VITE_ASSISTANT` only (pure `assistantEnabled()` reading exact `'true'`, default off, stubbed in DOM tests); `ASSISTANT_ENABLED` lands with the first server routes in R4. R3 captures run from the default flag-off build (existing baselines stay unchanged) and a second flag-on build on a second port/project for assistant-only cases.
16. **Migration (Q16; owner, 2026-12-19; number and `actions` counter refreshed 2026-12-26)** - one `0053_assistant` (on 2026-12-26 the latest applied migration is `0051_verified_anonymous_access` and `0052_occurrence_access_code_hint` is reserved by the verified-anonymous spec; re-check the next free number at R4 open) carrying `assistant_settings` (ordered candidates per level plus the level's effort JSONB, default level, `sidebar_order` JSONB route pattern -> ordered capability ids for AC-25, updated_by/at), `assistant_usage` (officer, level, day -> requests, tokens, and the `actions` counter added by decision 28 - not `auth_rate_limits`), `assistant_action_audit` (append-only: actor, capability id, target, level, outcome, at + member-purge scrub hook); R4 pre-authorised by name; `smoke`, PGlite migration test, drift check.
17. **Admin-role gate (Q17)** — middleware `requireAssistantAdmin()` called on both settings verbs; `src/authn/roles.ts` holds the seam and the backlog-row identity; route test asserts it runs; Admin page renders no admin-only claim; the existing backlog row stays the owner.
18. **No new packages (Q18)** - zero new dependencies across R1-R6: provider adapter over plain `fetch` (`ASSISTANT_PROVIDER_KEY` env-only; model ids only in `assistant_settings`; no SDK), data-processor/DPA decision written into this spec and signed before R5, client `UiDirective` guards hand-written (`ui` has no Zod; server Zod remains the contract with a conformance test), hand-written palette matcher, browser Web Speech API only for voice (R6), server-side STT a later round if needed. **A2UI and CopilotKit are deliberately not adopted (owner, 2026-12-17):** our closed `UiDirective` registry is the declarative contract and the guided prefill flow (AC-23) is built with Fluent UI v9 and client-side code; A2UI is revisited only if a second independent agent/host must render our directives or our host must render external agent-authored UI — then through an adapter into the same closed Fluent registry under the §16 gate.
19. **Guided prefill flow (owner, 2026-12-17)** - a capability's registry entry declares `intake` (`kind: 'guided' | 'none'`; `steps`; `field` specs with key, label, control, required, options source, shared pure validator, help, default, `maskInSummary`; `initialDraft()`/`toPrefill(draft)`; `target` = surface id + kind page/dialog/drawer + host route + opener + `openLabel`; guardrails). One generic `GuidedFlowBlock` renders every declaration; step cards hold 3-4 related fields at once with labels above Fluent controls, progress, inline validation, `Continue`/`Back`/`Skip` where declared, and a completion summary with `Open <Surface>`; each declaration lists only its required intake fields (optional fields stay in the owning surface); validation reuses the owning surface's pure validators (e.g. `member-form.ts`) while the API stays authoritative at submit. The Add a New Member exemplar is required-only and three cards (owner, 2026-12-19): Step 1 Identity (first name, other names, member number), Step 2 Personal (date of birth, gender, place of residence - all required by the 2026-12-19 create-contract change, decision 27; gender starts blank with explicit choice including Undisclosed and the `undisclosed` default is removed from `createEmptyMemberForm` and `MemberFormValues.gender` becomes `Gender | ''`), Step 3 Reach (phone, email, WhatsApp, with `Skip Contacts` revealing the guardian picker and Continue disabled until a contact or guardian exists); the four-row summary (Name, Details, Residence, Reach) masks contacts; Church, Ministries, Subscription, Shepherd and other optional fields remain in `MemberFormPage`/edit. Quick Paste is a deterministic client-side pre-step card (labelled lines / contact-card snippets / optional one-member table; one member per flow, a multi-member paste refused and pointed at the member import) whose parsed draft renders in the client-owned `proposal` block and, on `Use These Details`, prefills the flow draft across its steps; optional parsed fields outside the required cards (address line, joined on) ride the in-memory handoff into the owning form's initial values; R5 model extraction (AC-23/AC-24) feeds the same proposal block. The Log a Call exemplar mounts `LogCallDialog` directly with an optional `initial?: Partial<CallFormValues>` prop (no roster navigation) after resolving the current assignment; no-assignment members are offered Assign Shepherd instead. Only capabilities with a built owning shared surface and ordinary fields are `guided` (e.g. Add/Edit Member → `MemberFormPage`; Log a Call → `LogCallDialog`); reads, confirms, typed-confirmation/OTP/reason fields stay `none`. The engine, renderer, in-memory handoff and two exemplars (one page target, one dialog target) land in the R3 flow part; each later capability adds its declaration and prefill contract as its wave arrives. Flow states render on a grown 480x680 floating panel (other assistant states 420x560) and `Cancel Flow` sits in the panel header top right (owner, 2026-12-17); a side drawer was considered and rejected by the owner the same day ("keep as-is. revert to previous dimension. hiding and showing is key to showing underneath form"), so the floating non-modal panel stays. The deterministic Quick Paste parser and manual entry need no model; flow step answers, drafts and summaries never reach the model; the model may start a flow by capability id and, where the capability declares an extraction source, return a closed `ScrapedMemberDraft` proposal only after the officer's explicit per-paste consent and client tokenisation (AC-23/AC-24; owner, 2026-12-19). When a workflow is selected from a sidebar suggestion or active, the client sends only the registry `selectedCapabilityId` and `flowContext` metadata (owner, 2026-12-19).
20. **Agentic-UI refinement (owner, 2026-12-17, all yes on the refinement grill round)** - adopt the interaction patterns of the Microsoft "Build Agentic UI" article (Blazor AI components, AG-UI) with **no .NET/AG-UI/Blazor dependency or protocol coupling** ("protocol-informed, not coupled"): a typed closed client block model (`AssistantBlock` with id, kind, role and per-kind lifecycle: flow active/complete/cancelled/error, model text/directive pending/complete/error, proposal proposed/accepted/dismissed, frontend action idle/pending/opened/failed, each block under a render error boundary; the `proposal` block has per-field edit/drop, `Use These Details` and `Discard`, never writes, and the model may author field values only inside its closed field map, never actions/handlers/labels/URLs); typed client-owned frontend actions (`Open <Surface>` / navigate; an approval block with Approve/Reject only where R5 has a low-tier gateway-write capability; the model may select a capability id, never execute an arbitrary action or supply a handler/URL); the proposal-vs-committed boundary (the flow draft/summary is an uncommitted proposal; the owning surface is the only commit; cancelling or closing rejects and clears it; no sync-back); client-only answers with only the registry-derived `flowContext` metadata in R5 requests; **non-streaming R5 responses** (one validated JSON body) with a pending block and `AbortController` cancellation (no retry/partial directive/write, palette usable); deterministic state-driven progress; **no activity/reasoning/tool-call blocks** (provider reasoning stripped by the adapter, never logged or forwarded); composition feature container / presentational message list / composer / closed block renderer; no generic agent tool bus. R3 gains the block model, flow lifecycle, `Cancel Flow` and typed frontend action; R5 gains pending/abort, non-streaming response and safe `flowContext`; R4/R6 unchanged; zero new packages and the R5 DPA gate unchanged.

21. **Model interactivity - request, palette-first and history (owner, 2026-12-19, model-interactivity grill all yes)** - the chat route is stateless: the client sends `mode` (`'chat' | 'extract'`, default `'chat'`), `message`, `level`, typed minimal `pageContext`, optional `selectedCapabilityId` and `flowContext` metadata, and bounded client-supplied history (last 3 exchanges / 6 turns, capped by the server, which validates and strips unknown fields; no flow answers, drafts, raw contacts, OTPs or tokens; no server-side transcript). The officer-initiated extraction variant (AC-23/AC-24; R5) is one stateless request with `mode: 'extract'` (valid only with a capability that declares an extraction source and paste-step `flowContext`; a mismatched/unknown mode or ineligible capability is `422 validation_error`), `message` = the tokenised pasted source text, `level`, minimal page context, `selectedCapabilityId` and paste-step `flowContext` metadata, no history and no draft/step values; the client tokenises contacts/member numbers before sending and restores them locally, the server rejects raw contact/member-number patterns, and the closed output union gains `extract_member` with a `ScrapedMemberDraft` only for `mode: 'extract'` (no `choice`/`open_surface`/`navigate` in extraction mode). The deterministic Quick Paste is the no-model default; the client tries the deterministic palette and registry-owned sidebar pre-prompts first - a match executes locally with no model call - and calls the model only for unmatched free text or an explicit `Extract with the Model` action after its consent line. The `200` envelope is one typed body `{ mode: 'model' | 'palette', notice?, reply, blocks }`; in palette mode the server returns only the notice/reason and the client renders its local palette result (no server-side palette duplication).
22. **Model interactivity - prompt, scope and noise filtering (owner, 2026-12-19; pre-join order owner, 2026-12-26)** - a server-owned prompt builder assembles a fixed system instruction, the current page descriptor, only the page-applicable capability entries from one metadata source (id, label, one-line purpose, tier, applicability, owning surface, short rule/refusal summary), a compact built-route navigation directory (route/section id, label, one-line purpose only) for cross-page "where" questions, and a small reviewed vocabulary/glossary, in decision 28's fixed pre-join order, including only the typed page-context fields a capability's `design.prejoined` declares (never `displayLabel`, member names, raw contacts or full records) and issuing no database or API read; the raw spec, the whole 85-workflow catalogue, the USSD glossary and out-of-scope/backlog prose are never prompt text. The server computes and enforces the page-scoped allowed set from the validated route pattern, page state, wave and availability using the same applicability predicates as the client registry (parity meta tests); a model-returned id outside the set is rejected and the client re-filters. The sidebar list is the registry's pure selector over decision 14's curated Wave-1 table (built in R3); Meta tests guard the ids/routes/surfaces the metadata source and selector consume; a `PROMPT_VERSION` and response-schema version are recorded in the route contract, and offline prompt-builder and contract tests replace live-model evaluation (no live-model eval harness in R5). **Workflow scope:** when a sidebar suggestion selects a workflow or a guided flow is active, the client sends the registry `selectedCapabilityId` with the AC-9/AC-24 envelope (including `flowContext` metadata when a flow is active); the server validates it is available and applies to the page/context and builds a workflow-scoped prompt containing only that capability's purpose, steps/fields, rules, tier and owning surface plus a short page description. A question about another capability mid-workflow gets a short refusal plus a navigation/palette hint; the existing generic "What Is This Page?" entry is the page-explanation escape (no new control) and sends a page-scoped request without `selectedCapabilityId`; history is filtered to the current workflow's turns and pre-prompt; an invalid/stale id returns `422 validation_error` and the client falls back to page scope/palette. **Extraction scope (owner, 2026-12-19):** in the officer-initiated extraction mode the server builds the workflow-scoped prompt from the registry extraction metadata (capability id, closed field map, tokenisation markers, one-member-only refusal rule) plus the tokenised pasted source text inside a delimited untrusted data envelope; the model never sees the flow step answers, draft or summary, the member record or form state; the client remains authoritative for token restoration, identifier checks, validation and officer confirmation. Client-side duties are adhered to; where the model is needed for extraction/intelligent assistance it is not restricted beyond these security, privacy and closed-schema rules.
23. **Model interactivity - output, clarification, provider and levels with effort (owner, 2026-12-19)** - the model returns one strict JSON reply: plain text plus zero or more closed R5 directives `choice` (2-4 allowed capability ids, labels resolved client-side from the registry), `open_surface` (capability id to its registered surface) and `navigate` (one registered built-route id at most; no off-page workflow execution); no model-authored labels, URLs, HTML, handlers, prefill values or free-form actions (an approval block exists only if R5 ships a low-tier gateway-write capability); anything outside the schema is rejected. In the officer-initiated `mode: 'extract'` request the closed output is only a reply refusing (for example a multi-person paste) or `extract_member` with a `ScrapedMemberDraft` over the capability's declared field map (member number, first name, other names, date of birth, gender, residence, phone, email, WhatsApp, guardian member number, address line, joined on for Add a New Member); absent fields stay blank, the model never invents a member number, guardian, contact value or date, identifiers must be backed by a token and pass the client's pattern check, and no directives or model-authored labels/actions appear in extraction mode. The client validates keys/values, restores tokenised values from the local token map, and renders the closed client-owned `proposal` block; the officer edits/drops fields and confirms `Use These Details` (a typed frontend action, never a submit) before the flow starts; all extracted fields prefill the flow draft across its steps, and fields outside the three cards (address line, joined on) ride the in-memory handoff into the owning form's initial values. Ambiguity is a `choice` over allowed ids; a missing field selects the owning capability/flow rather than inventing values; unknown/out-of-register requests get a short refusal plus a palette hint; placeholder/unbuilt/dev routes say "not available yet". Fixed server-owned system prompt, user message and bounded history as separate untrusted turns, page context as a delimited JSON data block labelled data only, no interpolation of untrusted values into the system prompt; strict server output validation strips unknown fields and reasoning, rejects HTML/URLs/unknown ids, never logs prompt text, and labels are always resolved from registry ids. **Provider:** one configured provider endpoint (`ASSISTANT_PROVIDER_KEY` plus base URL/dialect env) with multiple model ids validated against that endpoint/dialect; on transport/HTTP failure or schema-invalid output the server tries at most one next candidate (at most two candidate attempts per request, configurable down to one; no repair-prompt loop, decision 28); all fail gives `200 { mode: 'palette', notice: 'provider_unavailable' }` (or the appropriate notice), never a `500` and never a provider/model name. **Levels and effort:** the prompt, schema, page-context projection and history cap are identical across Quick/Thoughtful/Deep; the level selects only the admin-ordered candidate model, the level's effort and the per-officer per-level budget bucket, subject to decision 28's effective level (the higher of the requested level and the capability's declared minimum) and attempts cap; no automatic cross-level escalation. Each level carries one provider-neutral `effort: 'low' | 'medium' | 'high'` setting (not per candidate, no numeric scale), which the adapter maps to the configured dialect's request field; the same effort applies while candidates are tried in order; an unknown effort, a dialect-unsupported effort or an empty default level is `422 validation_error`; a non-default level may stay empty as not configured; effort is never shown in the floating chat window, assistant responses or error copy; it is visible only on the Admin Assistant settings page (AC-11).
24. **Model interactivity - privacy, sensitive input, reads, audit and publishers (owner, 2026-12-19)** - the typed, server-validated `PageContext` carries `routePattern`, `section`, `pageKind` (built/placeholder/dev) and an `entity` kind plus safe state enums/booleans (e.g. member `verification: 'unverified' | 'pending' | 'verified' | null`, `confirmed`); the server may keep the settled minimal request reference (`memberNo`) where a capability/audit needs it, but the provider prompt gets a minimised projection: no member name (including `displayLabel`), raw contact value, OTP/code, token/session/bearer, raw query string, DOM text, form/flow values or full member record; member labels are resolved client-side, and prompt assembly issues no database or API read. A client-side guard detects contact-like values in free text before any model call ("find by contact" routes locally to `FindByContactDialog` with the value never sent; otherwise the value is replaced by a placeholder or the send is blocked with an inline hint), and the server independently rejects or redacts raw contact patterns; a member number may be sent only as the minimal identifier the DPA permits, never with a name or contact. R5 is single-shot: no server read-tool loop and no model access to the API/database; the model explains or selects a read capability, the client runs the existing gateway read or renders already-loaded data deterministically; a fixed read-tool loop is deferred to a later spec/round. The chat route audits validated model proposals with outcome `proposed` (actor from the gateway, capability id, level, target only with a server-validated minimal reference, purge-scrubbed); R5 adds no client outcome-reporting endpoint; committed writes stay audited by the owning domain route. Page context publishers: R5 adds publishers only for pages whose capabilities are model-enabled in R5; a page without a publisher gets route-only context, generic explain/navigate and no state-dependent capabilities; the client never infers state from the DOM. **Extraction privacy (owner, 2026-12-19):** the officer-initiated pasted-text extraction is the only path that sends names/dates/residence/address from member text to the provider, and only after the explicit per-paste consent line naming the data processor, with contacts and member numbers tokenised client-side and rejected server-side when raw; the DPA/no-training/no-retention is signed before R5; transcript and proposal mask contacts; the validated extraction audit row is `proposed` with capability id, level, no prompt/value and a member-free target; pasted text is length-capped and consumes the per-officer/per-level budget; provider/level/budget failure disables the action or shows an inline notice while deterministic Quick Paste/manual entry remains; no partial draft or write is created. Client-side duties (memory-only draft, zero writes, owning-surface submit, tokenisation, no PII logs/storage) are adhered to; where the model is needed it is not restricted beyond these security/privacy/closed-schema boundaries.
25. **Workflow and page onboarding (owner, 2026-12-19, onboarding grill all yes with Q2 agreed and Q5 modified to up to five + View more; four-lever declaration owner, 2026-12-26)** - capabilities and pages stay static declarations in code and this spec; Postgres holds only `assistant_settings`, `assistant_usage` and the append-only `assistant_action_audit`; the level preference stays in `localStorage` (`mr.assistant.level.v1`) and the feature flags in env/build (`VITE_ASSISTANT` / `ASSISTANT_ENABLED`). Every new workflow ships one bundle: registry entry (id, label, pre-prompt, applicability, tier, owning surface, wave, availability, the `design` block of decision 28, optional `intake`), a mirrored server id in `tools.ts` for every capability (carrying `prejoined` and `minimumLevel` in R5), reviewed prompt metadata and vocabulary, sidebar selector membership, tests and a spec amendment; a capability that wants model extraction also declares the source kind (pasted text), closed field map, tokenisation rules, consent copy, client validators, proposal block, schema version and tests; a meta test rejects an incomplete bundle, an incomplete or unresolving `design` declaration, or client/server drift. Where the owning surface is already built (the membership exemplars), the marginal work is that declaration, metadata and tests — no new surface is duplicated; with no built owning surface the capability stays explain/navigate only. Capability authors draft prompt metadata and glossary terms in the same spec/PR under review; runtime admin configuration is limited to model candidates, per-level effort, the default level, and the church-wide per-route sidebar order over the curated eligible capabilities (AC-25; R4 `assistant_settings.sidebar_order`, validated against the static page capability sets; never prompts, labels, capabilities, hide/show or enablement). Each built page enters by one reviewed route descriptor (`routePattern`, section, label, one-line purpose, `pageKind`) feeding the navigation directory, plus capability applicability and a `PageContextProvider` publisher only when state-dependent; a page absent from the descriptor set stays route-only/explain-only. A built page shows the generic trio until its first capability arrives; its curated row joins in that wave's amendment; sidebar labels stay static and the curated order is the default, with the per-route admin order override of AC-25 (audit-ranked counts may inform the default later, never silently override the saved order). Mock parity re-cuts only affected signed states (the `View more...` dialog and any five-entry sidebar state are drawn and signed in R3 before code; a metadata-only addition with no pixel change needs no re-cut). "Job + approval" is the deterministic CI/meta validation job (registry completeness, id/surface/route parity, prompt scope, intake/validator references, snapshot/catalogue, zero-write DOM tests, e2e/baseline) plus owner spec-review, mock sign-off and PR approval; an in-app job or agent never generates, writes or enables a workflow/page at runtime (feature requests go backlog → spec → build), and no per-capability runtime enablement table is built in R3–R6 — only, if operations later needs it, a narrow audited boolean override over static ids once the admin-role seam is switched on. Offline scaffolding may draft registry/test/spec checklists under normal review, never auto-merge or auto-enable. Additions are normally batched by page or topic per wave; a standalone addition is only for an independent read/navigate capability that changes no signed pixels.

26. **R3 pilot build, mocks and proof (owner, 2026-12-19, R3 planning grill Q1-Q18 all yes except Q3 agreed with admin ranking and Q7/AC-23 taken to the follow-up grill).** Builds the deterministic flag-gated pilot in `ui/src/assistant/` (flag, capability ids, capabilities, routes, surfaces, page-context, selector, palette, handoff, blocks, flow engine, `GuidedFlowBlock`, provider, launcher, panel, `SuggestedWorkflows`, `ViewMoreDialog`) composed in `AppShell`/`Sidebar` with no router change; the capability registry declares only Wave-1 capabilities, the generic trio, the placeholder trio and named unavailable intents (never suggestions): `/members` find-member (read), add-member (guided flow), find-by-contact (read; opens `FindByContactDialog` with an in-memory `initialContact`, no write); `/members/:memberNo` verify-membership (explain-only in R3; context `verification === 'unverified'` and `hasUnprovenContact`; slot-1 precedence: Revoke wins when `verification === 'verified'`; the Wave-2 `Open Verify Membership` action is deferred), revoke-verification (high; existing confirm; shown when `verification === 'verified'`, i.e. any proof or confirmation), assign-shepherd (low; opens `AssignShepherdDialog` after resolving the current assignment), add-subscription (explain/navigate; page-local tab, never mounted by the assistant), manage-contacts (low; opens `ContactsDialog` editable), edit-member (navigate), notifications (read; opens `MemberNotificationDrawer` on Inbox), archive-member (high; existing confirm); `/members/new` and `/members/:memberNo/edit` help-complete-form (read/explain naming the active `?step=` and required fields), explain-guardian (read/explain), save-and-open-member (read/explain; never submits); `/members/archived` find-archived-member (read), restore-member (high; new `ConfirmDialog` around `restoreMember`), explain-archive-purge (read/explain); `/settings` change-date-format (read/navigate), change-appearance (read/navigate), sign-out (read/explain via account flow, never signs out); `Open Assistant` is the launcher action only. Zero-write boundary: Verify explain-only, Restore confirm added; high tier proved by Revoke/Archive/Restore confirms. Sidebar: the declared curated id set for `/members/:memberNo` is seven ids (verify-membership, revoke-verification, assign-shepherd, add-subscription, manage-contacts, edit-member, archive-member); the first slot is state-conditional with precedence (Revoke when `verification === 'verified'`; else Verify when `verification === 'unverified'` and `hasUnprovenContact`; else omitted, leaving Assign Shepherd, Add Subscription, Manage Contacts, Edit Member and Archive Member as the five shown entries with no `View more...`; while the context loads with `verification: null` and `hasUnprovenContact: false` the conditional slot is omitted and joins when loaded); when slot 1 is present the first five show (Verify/Revoke, Assign Shepherd, Add Subscription, Manage Contacts, Edit Member) plus `View more...` to reach the remaining eligible workflows (for example Archive Member); the palette/registry-only `notifications` capability is declared on this route but is not in the curated sidebar set and never appears in the sidebar or `View more...`; the `View more...` `DialogShell` is titled `Suggested Workflows`, has a muted line naming the current page, a search box (accessible name `Search workflows`) filtering the cards by Title Case label and one-line description (case-insensitive trimmed substring; resets to page 1; an inline empty-state message keeps the dialog open with the search box and Close/Escape operable when nothing matches), and shows all eligible workflows on the page in a responsive two-column context-card grid (Title Case label plus one-line description for judgment) in rank order, four cards per page with a pager (Prev/Next and page indicator; Prev/Next disabled on a single page; pager absent in the no-match empty state), with `Close` (`cancelLabel="Close"`, no confirm), returns focus to the explicit trigger (Escape/backdrop/Close), closes on route change; selecting a card behaves like a sidebar suggestion - closes the dialog, opens the panel if closed (where the pre-prompt is the opening message) or appends the pre-prompt when a conversation is already open, starts the capability and focuses the composer; the 56 px Menu lists five, `View more...`, `Open Assistant`; block capped at `45vh` with internal scroll, entries wrap to at most two lines, submenu nav scrolls above with a minimum height; rail unchanged at 360 px. Palette: the composer is the palette (no always-visible command list); trim + lowercase; exact label, label prefix, then token/substring over labels, aliases and pre-prompts, no fuzzy edit distance; 2-4 matches render a choice list, zero matches a refusal plus page top suggestions; on a page with find-member unmatched text tries a member name/number gateway read (`GET /members?q=`) up to three `Open Member` buttons; a contact-like value is detected before that read, never echoed, and opens `FindByContactDialog` with the value held in memory and the panel says the value is not shown there (search runs only in the dialog); sidebar pre-prompts start by capability id and are never re-parsed; R3 has no model so no degraded strip/notice; active flow keeps composer palette-only within workflow scope (another capability says finish or cancel; `What Is This Page?` remains the page-scope escape). Flows: required-only three-card Add a New Member (decision 19/27); Log a Call direct-mounts `LogCallDialog` with optional `initial?: Partial<CallFormValues>`, resolving the current assignment through the existing read, two cards Call/Notes, notes masked in the summary, no-assignment fallback offers Assign Shepherd; on submit the dialog writes through its existing route, closing returns focus to the composer and the assistant invalidates shepherding/member queries. Handoff: `AssistantHandoffProvider` in `AppShell`; `Open Member Form` stores `{ capabilityId, values, token }` in memory, navigates `/members/new?step=review`, `MemberFormPage` merges into `createEmptyMemberForm()` and passes `initial` to the existing form view, survives StrictMode double mount with a consumed token, no URL/location state/storage; all required fields are validated before the summary; missing/invalid handoff opens normally with inline failure and retry; clears on unmount or successful create. Panel in R3 renders the signed header, context line, thread, squared composer, disclaimer and disabled mic/Read Aloud controls, and **omits the level menu** (R4 adds it); non-modal 420x560 panel for non-flow states and 480x680 for flow states above 861 px, full-width sheet below 861 px with no horizontal scroll at 360 px; panel state in the AppShell provider (`open`, thread, selectedCapabilityId, active flow, draft); closing clears thread/draft; a route change with the panel open keeps the transcript but cancels an active flow; one active flow at a time; a new suggestion while a flow is active offers finish or cancel; Escape closes the topmost layer and returns focus to the launcher/suggestion trigger, nested dialogs return focus to the composer. Flags: R3 defines only `VITE_ASSISTANT` (pure `assistantEnabled()` reads exact `'true'`, default off; stubbed in DOM tests); `ASSISTANT_ENABLED` lands with the first server route (R4); captures run from the default flag-off build for existing baselines unchanged and a second `VITE_ASSISTANT=true` build on a second port/project for assistant-only cases (no assistant live e2e in R3; handoff/handlers proved by DOM tests with fetch spies). Onboarding bundle/meta tests: `ui/src/assistant/routes.ts` descriptors for built, placeholder/unbuilt and dev paths; a meta test flattens the real router and asserts every built page has a descriptor and every descriptor exists; a meta test asserts capability target routes resolve, `intake.field.key` exists in the owning surface's form type and validator references are real; a server `ASSISTANT_CAPABILITY_IDS` id mirror (`src/assistant/tools.ts`, constant only, no route) compared by a meta test; reviewed prompt metadata carried now, prompt builder/`PROMPT_VERSION` in R5. Mocks/catalogue (AC-22): re-cut **05-panel-open** (five entries, no level menu, truthful member state, Verify explain-only) and **06-panel-palette** (no level menu in R3); **07-panel-degraded** stays R2-signed (R5 degraded target; R3 has no model so no degraded strip is re-drawn), **11-flow-step** (Step 1 of 3 Identity), **12-flow-validation** (Step 2 of 3 Personal: dob/gender/residence required messages), **13-flow-summary** (four rows, required-only); add **14-sidebar-five**, **15-view-more-dialog** (all eligible workflows as a two-column context-card grid with a search box and four-card pager; owner, 2026-12-19), **16-rail-five-menu**, **17-panel-360**, **18-flow-reach** (Step 3 of 3 Reach with contact-or-guardian branch and `Skip Contacts`), **19-flow-paste** (Quick Paste pre-step with parsed preview and unmatched lines); the R5 extraction proposal state (e.g. `20-flow-extract`) is deferred to R5; R2 states 01-04, 08-10 stay signed; catalogue entries added/updated and owner signs the folder before the first code commit; baselines for the assistant shell/rail/five-entry/dialog/panel/flow/paste/360 added in the round; AC proof table: R3 claims AC-1..AC-6, AC-19..AC-22, the deterministic part of AC-23 (flow + Quick Paste/proposal); supporting not claimed: AC-17 memory-only assertions; claims the required-field product ACs in the API/UI/member-record specs (implemented in R3); defers AC-7 full, AC-8/9/10, AC-11..AC-15 and AC-25, AC-16, AC-18, AC-24 and extraction to their rounds.
27. **Required create-member fields (owner, 2026-12-19).** `dob` (real calendar date, not in the future), `gender` (`male` | `female` | `other` | `undisclosed`, an explicit choice; `undisclosed` stays a selectable value) and `placeOfResidence` (non-empty text) become required on the `POST /v1/members` create contract, the UI add/edit form and the assistant Add a New Member flow; `updateMemberSchema` stays partial while the edit form requires them on save; existing records missing them are completed on next edit (no backfill migration); the member import, `POST /v1/visitors` (first-time visitor registration) and USSD registration approval are documented exceptions until a data-quality round. The create form's `undisclosed` gender default is removed and `MemberFormValues.gender` becomes `Gender | ''` with the validator and payload guarding empty. `validateMemberForm` and the API schema/OpenAPI snapshot change in R3; the API, UI and member-record specs carry the matching ACs, `smoke` and API/DOM tests. This is a wire-contract hard gate, approved by name in the owner's 2026-12-19 R3 answer.

28. **Action-count design and cost measurement (owner, 2026-12-26; interview draft `agent-workflow-harness-costs.md`; four-lever `grill-flash` round Q1-Q22 all as recommended, Q5 agreed)** - the VentureBeat article's four design levers become an explicit per-capability declaration and admission gate, with the rationale, vocabulary and provenance owned by `documents/specs/agent-workflow-harness-costs.md` and not restated here: (a) **four-lever declaration (Q1, Q2)** - `AssistantCapability` gains a `design` block: `businessQuestion` (one officer question in officer words), `prejoined` (closed list of pre-join sources), `deterministic` (closed list of named code seams), `modelUse: 'none' | 'free-text' | 'extract'`, and `minimumLevel?: 'quick' | 'thoughtful' | 'deep'` (required unless `modelUse` is `'none'`); all 32 existing entries (25 active and 7 named-unavailable intents) declare `modelUse: 'none'`; admission is blocked by meta tests for missing/shape-invalid declarations, unresolving pre-join sources, non-existent deterministic seams and model-use without a minimum level, and by onboarding-grill/spec-review judgement for API-shaped business questions or routine steps declared model-use that could be code; the onboarding skill carries the four-lever checklist and meta tests; (b) **Lever 1 - business-question grain (Q4-Q6)** - one capability answers one officer question in one action (officer-phrase label/aliases/pre-prompt, intent not endpoint, at most one officer turn and one model call; fragments merge at the capability or pre-join); all 25 active entries pass, with three recorded borderline cases and no merge now (`add-subscription` until the Welfare tab surface exists; `what-is-this-page` vs `explain-page-actions`; `save-and-open-member` vs `help-complete-form`), placeholder/unavailable intents outside the test; **chatty here** is any of six observable cases (model call where a deterministic answer exists; asking for data page context already carries; clarification round-trip a closed `choice` in the same response avoids; one intent split across two capabilities; vague aliases causing palette misses; candidate attempts above one); sub-questions only as deterministic flow steps or a closed `choice` inside the single response, never a second model call; API nouns refused in officer copy; (c) **Lever 2 - pre-join (Q7-Q9)** - the R5 prompt builder assembles in the fixed order: fixed system instruction; route descriptor (section, label, purpose, pageKind); route capability catalog (workflow-scoped to the selected capability plus a short page description); compact navigation directory; vocabulary; only the typed page-context fields the capability declared in `design.prejoined` (on `/members/:memberNo`: `memberNo`, `verification`, `archived`, `hasUnprovenContact`, `confirmed`; `displayLabel` explicitly excluded, no member names, raw contacts or full records); selected capability + `flowContext` metadata; bounded history (last three, workflow-filtered); extract mode only: tokenised paste and closed field map in the untrusted envelope. Assembly issues no database or API read; lazy after the model are gateway reads, member search, contact values, owning-surface data, the in-memory handoff and form state; the assistant caches nothing. Never pre-join the full registry, off-route capabilities, raw spec, names/contacts/records, drafts/form state or alias list. `prejoined` is the closed enum `route-descriptor`, `page-context:<field>`, `capability-catalog`, `navigation-directory`, `vocabulary`, `selected-capability`, `history`, `extract-envelope`, each source resolved by meta tests; the onboarding bundle's route descriptor, page-context publisher and prompt metadata are the contract; the R5 server mirror carries `prejoined` and `minimumLevel`; (d) **Lever 3 - deterministic steps (Q10-Q12)** - MUST be deterministic: palette matching and sidebar/pre-prompt click; page explanation (`what-is-this-page`, `explain-page-actions`); `find-related-page` and navigation; guided-flow steps, validation, summary, handoff; Quick Paste parser; owning-surface opens; typed confirmations; unavailable/placeholder replies; contact guard/tokenisation; candidate-attempt cap. MAY call the model: unmatched free text; ambiguity `choice` in the same response; "why/rule" questions beyond descriptor copy; consented extraction (`mode: 'extract'`); workflow-scoped free-text question. Each of the 38 route descriptors gains an authored reviewed `explanation` (one or two sentences from its purpose and built surfaces); `explain-page-actions` derives from the route's capability list; both generic explain capabilities stay zero-action at R5; only signed states that draw explanation text are re-cut after checking baselines. DOM tests assert no `/v1/assistant/chat` request for palette match, pre-prompt, sidebar click, deterministic explanation, guided flows, unavailable replies and contact guard; a meta test asserts each built route's explanation equals its descriptor copy; the R5 prompt-builder test asserts palette-first and that `modelUse: 'none'` never appears in a request payload; (e) **Lever 4 - reasoning reserve (Q13, Q14)** - effective level is the higher of the requested level (the admin default unless the officer selected another) and the capability's declared minimum; effort stays the per-level admin setting; `modelUse: 'none'` declares no level; criteria Quick = short registry-grounded explain/navigate on one capability, Thoughtful = disambiguation among allowed capabilities or a rule "why" answer with bounded history, Deep = consented extraction from a messy paste or multi-field proposal mapping; seed guidance default Quick; no automatic cross-level escalation (candidate pass stays inside the effective level, capped at two attempts; escalation only via officer level choice or a closed choice in the same action); compare levels per completed workflow, not per action price; the R4 Admin page lists each model-capable capability's declared minimum level read-only inside the already-scheduled mocks 09/10 re-cut, omitting `modelUse: 'none'`; (f) **Measurement, rollout and ownership (Q3, Q15, Q18)** - product unit: actions per answered turn = 1 + failed candidate attempts, counted per capability from the R4 `actions` counter and the proposal audit, with the per-officer/per-level budget kept as an abuse fence, not a forecast; the parent is the measurer and reconciles the counter against the provider invoice for the first billing cycle; seat unit: dispatches per finished task per class (grill = round delivered with a whole frontier; worker = diff accepted or findings answered at Tier 0; reviewer = verdict issued, a REWORK counting as finished work; git-executor = verb result verified; publish = stack healthy; parent = round accepted), retries counted separately, tokens `unreported`, no fabricated figures; round-doc `## Cost ledger`, one row per dispatch, six fields (seat class, model, outcome incl. `failed-limit`, wall-clock if known, tokens or `unreported`, skills loaded), shape-checked by `check-round` R10 + meta test; first three ledger rounds baseline; no AC states a percentage; rollout gates for a model-using capability: (i) actions per answered turn counted per capability, (ii) R5 plan carries one arithmetic line - expected actions per answered turn, answered turns per completed workflow, monthly volume, cost at 3× volume and 2× actions - written before daily caps are chosen, (iii) shipping round names the action-count owner and drift path (ledger review at round close), automated drift alert backlogged; deterministic capabilities admitted without these three; palette coverage accepted unmeasured (no new telemetry; aliases/pre-prompts judged by officer feedback); task completion approximated by validated-proposal audit rows per capability; (g) **Fences (Q19)** - existing family unchanged (probe once per seat per day, two test re-runs then park, one candidate pass then palette, per-officer/per-level Postgres budgets, paste cap, extraction budget); add at most two candidate attempts per request, configurable down to one (a priced fence - each attempt is a billable action - and the one exception to the baseline rule); add "cancelling a request stops the wait, not the action"; the 12-brief git cap is a consent fence, not a cost model; ledger rows are the measure; (h) **Cache-shape and study-only items (Q20)** - dropped from the Solution (under per-action billing caching reduces tokens inside an action, not action count; it matters only if the pinned R5 provider bills tokens and advertises caching; prefix-equality test only then); study terms are demoted to Further Notes in `agent-workflow-harness-costs.md`; (i) **Ownership and staging (Q17, Q21, Q22)** - `agent-workflow-harness-costs.md` stays rationale, vocabulary and provenance; rules live here (decision 28 + AC-26), in the onboarding skill, `documents/rounds/README.md` and the `AGENTS.md` §10 pointer; `orchestrator-policy.md` untouched and the `.github/merge-policy.md` `interview` row not reopened; **now (docs)**: this amendment, the onboarding skill, the ledger section and the AGENTS §10 pointer; **R4**: the `design` block on all 32 entries (`modelUse: 'none'`) with its meta tests, the `actions` counter in `0053_assistant`, the Admin read-only declared-minimum list inside the 09/10 re-cut, and the `check-round` R10 ledger-shape guard + meta test; **R5**: deterministic page explanation from descriptor copy, effective-level resolution, attempts cap at most two (configurable to one), the `design` block consumed by the prompt builder (fixed pre-join order, `displayLabel` excluded, no DB/API read), the R5 plan arithmetic line before daily caps, and prefix equality only if caching is claimed; **deferred**: automated drift alerts, invoice-reconciliation automation, per-run token attribution, palette analytics, any percentage AC. No model switching or rate negotiation is proposed; all figures in the article are published-rate illustrations, not measurements of this repo.

## Out of Scope

- A member web portal or member-facing chat beyond the existing public acceptance page `/v`; any
  assistant on `/v` or `/connect`.
- Voice/IVR/telephony on USSD, feature phones or any phone channel; any change to USSD copy budgets
  or menu tree.
- New workflow actions not present in the API/UI today (visitor promotion UI/route gap, audiences
  admin, notification defaults editor, offering creation, pledge honor/dishonor/reminders,
  subscription renew/payments UI, return-to-draft control) — those are their own spec/contract
  rounds; the assistant may only say they are unavailable.
- The per-officer authorization/roles feature itself (V2 deliberately has none). Until that auth
  feature lands, the Admin Assistant settings page is **open to any authenticated officer for now**
  (owner, 2026-12-17; audited, no admin-only claim); the admin-role restriction is the tracked
  follow-up switched on with that feature.
- Server-side conversational transcript history, feedback analytics or telemetry of conversations
  with PII (the transcript is session-only in memory; the Q13 append-only action audit is the only
  server record — it holds no prompt text, raw contact value, OTP or token, and a member-naming
  target is purge-scrubbed — and needs its own migration/purge specification).
- Autonomous execution of destructive/typed-confirmation/irreversible actions by the model or by
  voice.
- A second UI library or a hand-rolled Fluent replacement; a generated HTML/markdown renderer.
- Model fine-tuning, prompt-evaluation infrastructure or a production model provider commitment
  beyond the grill decision.
- Switching models, renegotiating contracts or rates, or changing seat rankings as a cost fix
  (owner, 2026-12-26; decision 28).
- Provider prompt-caching billing changes or batch APIs; cache-shape is dropped from the Solution
  and kept only as a Further Notes conditional in `agent-workflow-harness-costs.md`.
- Automatic cross-level escalation, percentage-saving ACs, palette analytics/telemetry, automated
  drift alerts and invoice-reconciliation automation (owner, 2026-12-26; decision 28 defers them).
- Quoting the Writer "Harness Effect" study's percentages as targets; that study is background
  only and not reported by the article.

## Further Notes

- **Action-count rationale (owner, 2026-12-26).** `documents/specs/agent-workflow-harness-costs.md`
  holds the VentureBeat article's rationale, vocabulary and provenance (all figures are
  published-rate illustrations, not measurements of this repo) and the demoted Writer "Harness
  Effect" study background; every rule lives in this spec (decision 28, AC-26) or its named owner,
  never only there.
- **Owner approval and the spec review.** The owner approved this spec on 2026-12-17 ("spec
  approved") after answering the round "all as recommended" and giving the three direct instructions
  above (sidebar suggested workflows; admin-defined model priority + level control unknown to the
  user; admin-role gate open for now until the auth feature lands). The independent `0813` spec
  review is required before an implementer builds against it (AGENTS §2; orchestrator skill step
  1b); its verdict and the reviewed revision are recorded in the Status line above and in the round
  doc.
- **Why "every page" is a spec change, not a component drop-in.** The shell contract, FR-9a action
  grammar, `ui-patterns.md` admission rule, mock parity and the privacy NFRs each touch the
  assistant's entry, sidebar block, modality, persistence and copy; this spec holds the assistant
  FRs/ACs, the UI spec gains a shell pointer plus a short shell amendment for the sidebar block, and
  the API spec gains an amendment if a route is added.
- **Settled additions that carry their own gates.** The sidebar block changes shell chrome (re-cut
  the shell mock states and sign off, and add the shell pointer/amendment); the Q13 action-audit
  table is a migration (hard gate under AGENTS §17 unless the round is pre-authorised by name);
  the Q18 feature flag is a new small mechanism (off by default); the Q4 server route is a
  wire-contract change (Zod/OpenAPI snapshot); any model SDK/speech package is a §16 dependency
  decision.
- **Admin-defined model priority and the user level control (owner, 2026-12-17).** Adds a new
  Admin-section settings page (`#/admin/assistant`, unbuilt; mock parity) and a Postgres-backed,
  audited settings endpoint (proposed `GET/PUT /v1/assistant/settings`; a migration if a new table —
  hard gate under AGENTS §17 unless pre-authorised by name). The client sends only the level enum
  (1–3); the server resolves the admin's ordered model priority per level; model/provider names are
  unknown to the user and never appear in assistant UI, responses or errors; an unconfigured level
  has no model call and the deterministic palette still works. **Admin-role gate (owner,
  2026-12-17):** the settings require an admin role in target, but the Admin page is open to any
  authenticated officer for now, until the per-officer authorization/auth feature lands; the
  settings route keeps an authorization-check seam for the gate, and the gate is a backlog follow-up
  when that feature arrives (the auth feature itself is out of scope).
- **Why the preview's "USSD voice" and "member-facing" framing is wrong.** The app's member-facing
  surface is the public acceptance page and its USSD channel is a telco text menu; the pages named
  are officer pages. A member chat/web portal would be a separate product decision.
- **Backlog pointers relevant to this initiative:** visitor promotion route missing from the OpenAPI
  contract; `/admin/audiences` picker/dialog and admin page unbuilt; notification defaults admin
  placeholder; one member-detail cache-key shape; the admin-role gate for the assistant settings
  (added to `documents/backlog.md` 2026-12-17); package-rule machinery (check-round/deps guard)
  applies if any new package is introduced.
