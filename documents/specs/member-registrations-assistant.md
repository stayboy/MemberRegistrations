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

## Change log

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
  inputs, Continue/Back/Skip, inline validation shared with the owning surface), collects the answers
  into a client-side memory-only draft, and on completion shows a summary with `Open <Surface>`,
  which opens the owning page, dialog or drawer prefilled through the in-memory handoff; the owning
  surface alone reviews, validates and submits, and no answer is sent to the model.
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
  control (owner, 2026-12-17):** the Admin-section page (`#/admin/assistant`, proposed) stores an
  ordered candidate list of models per level and a default level; the officer sees only
  `Quick` / `Thoughtful` / `Deep` in the floating chat window (Fluent
  control; Title Case) to raise the intelligence of the model. The client sends only the level enum;
  the server resolves the level to the admin's ordered candidates, tries them in order through the
  provider-agnostic adapter and degrades to the palette if none answers. Model/provider names,
  priority and keys are unknown to the user and never appear in the assistant UI, responses or error
  copy; an unconfigured level keeps the palette working and says the model is not configured.

The server route sits under `/v1` behind the gateway session credential; the model receives only the
page- or workflow-scoped prompt built from registry metadata, the typed minimal page context and
bounded client history (single-shot: no server read-tool loop; no OTP, no bearer, no raw contact
values),
and the provider is a named data processor (no-training/no-retention, DPA before production). The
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
  eligible, opening a `DialogShell` dialog listing the remaining eligible entries; collapsed 56 px rail and
  narrow viewport: one Fluent `Button` with `aria-label` + Tooltip opening a Fluent `Menu` with the
  same shown entries (up to five, plus `View more...` when more are eligible) and `Open Assistant`.
  Clicking an entry (or a dialog entry) opens the floating chat window (if
  closed), sends/shows the capability's registry-owned canonical pre-prompt as the officer's opening
  message and initiates the workflow for the current page/record context; if a conversation is
  already open, the pre-prompt is appended to it. The click performs **no write**: the assistant
  proposes and opens the owning dialog prefilled per the capability's tier (Q7/Q9). Suggestions are
  filtered to capabilities that exist, apply to the current context and are available in the
  current wave; placeholders/dev pages offer only explain/navigate entries and an "unavailable"
  state. Wave-1 ranking is the curated per-page list from the workflow catalogue; later it may be
  derived from aggregate action-audit counts (Q13) with no member PII, no prompt text and no
  analytics provider. Sidebar state stays `mr.nav.v1` only (preferences); no member data in labels or
  storage. The block is hidden on `/connect` and `/v`. Shell mock states are re-cut (mock parity).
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
  page's own (e.g. member filters); no member PII enters the assistant's URL/state.
- **Intent and model topology (Q4).** Hybrid: (a) deterministic typed command palette over the
  capability registry — navigation and known safe verbs, always available without a model; (b) free
  text to a server route behind the gateway (`/gateway/v1/assistant/*` → `/v1/assistant/*`) that
  calls the model through a provider-agnostic adapter and returns a schema-validated intent or UI
  directive; the client executes only through the registry. The browser never calls the provider
  directly; the key is server-only; a deterministic fake model implements the provider port in
  tests. Provider failure/rate limit/budget exhaustion degrades to the palette with a visible notice
  (Q15); no partial write, no silent retry of mutating actions; unsupported STT falls back to typing.
- **Data-processor boundary (Q5).** The model sees only the page- or workflow-scoped registry prompt, the
  typed minimal page context and bounded client history (ids, field labels, state enums, masked
  values); never a server read-tool loop; never OTP
  codes, tokens, session credentials, the bearer or full member records. The provider is a named
  data processor with no-training/no-retention and a DPA before production; no prompt containing
  member PII is logged; responses `Cache-Control: no-store`; no PII in logs/telemetry/storage;
  sign-out/expiry clears the transcript with the query cache. The privacy/security decision parks
  for owner approval.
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
  model-candidate list per intelligence level (Quick / Thoughtful / Deep) and a default level; writes are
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
  log a call, filter/navigate) plus the registry sidebar selector for Wave-1 capabilities (up to five shown entries, `View more...` opening a `DialogShell` dialog for the remainder). Wave 2: officer-
  initiated verification, attendance recording and offering count (preview then confirm). Wave 3:
  notification plan compose/publish and USSD registration approval behind the high-risk gates.
  Member purge last (typed confirmation only).

## Acceptance Criteria

Each criterion is testable at an external seam (DOM/API/Playwright) without a live model.

### AC-1: **Given** a signed-in officer on any routed page inside `AppShell`, **When** the shell renders, **Then** one assistant launcher and the sidebar Assistant block render; on `/connect` (no session) and on the public acceptance page `/v` neither renders; on placeholder/dev pages the sidebar block offers only explain/navigate entries. (Scope, Q2)

### AC-2: **Given** a signed-in page, **When** the sidebar is expanded (260 px), **Then** it renders a labelled "Assistant" region with a "Suggested Workflows" heading and at most five Fluent `Button` entries from the capability registry for the current route/context (fewer when fewer are eligible; no synthetic filler); when more than five entries are eligible, the block shows the first five plus a `View more...` action that opens a `DialogShell` dialog listing the remaining eligible entries, and selecting one behaves exactly like a sidebar suggestion; entries that do not apply to the current state (e.g. `Verify Membership` on an already verified member) are absent; no member PII appears in a label. (Sidebar block; up to five + View more)

### AC-3: **Given** the sidebar is collapsed to 56 px or the viewport is below 861 px, **When** the block renders, **Then** it is one Fluent icon `Button` with an accessible name and Tooltip that opens a Fluent `Menu` listing the same shown entries (up to five) plus `Open Assistant`; when more than five entries are eligible, the Menu lists the first five, then `View more...`, then `Open Assistant`, and `View more...` opens the same `DialogShell` dialog as the expanded block. On a route with three eligible entries, that is listing the same three entries plus `Open Assistant`. Keyboard reach and focus return work; the block is absent on `/connect` and `/v`. (Sidebar block; up to five + View more)

### AC-4: **Given** a sidebar suggestion click, **When** it is activated, **Then** the floating chat window opens if closed, the registry-owned pre-prompt is the officer's opening message with the current page context, the workflow is initiated, and **no write request is issued by the click**; if a conversation is already open the pre-prompt is appended; the click never satisfies a typed confirmation. (Sidebar block; Q7/Q9)

### AC-5: **Given** any assistant response, **Then** it is grounded only in the capability registry, the current page and the compact built-route navigation directory for cross-page "where" questions; an unknown intent gets a clear refusal; no action exists outside the registry; the assistant is not a general Q&A bot; a selected workflow narrows the scope to that capability, so workflow scope is not a general page answer. (Q3; workflow scope)

### AC-6: **Given** a read capability it may run without confirmation; **Given** a low-tier capability it previews then asks; **Given** a high/typed tier the owning dialog or existing gate opens and the assistant chat or voice cannot complete it; **Given** member purge or the SMS acknowledgement above threshold the existing typed dialog is opened and the model/voice never completes it; **Then** the model never calls the API and never chains a mutating action without a client-owned confirmation. (Q7/Q9)

### AC-7: **Given** an action with an owning shared surface, **When** the assistant assists it, **Then** it opens that shared component prefilled (directly, or through the guided prefill flow of AC-23) and does not reimplement or submit its form; **Given** a workflow with no shared surface, the write is not assisted until one exists. (Q10; guided flow)

### AC-8: **Given** any model/directive payload, **Then** only a schema-validated `UiDirective` from the closed component registry renders (Fluent primitives/shared components); the guided prefill flow block of AC-23 is rendered from registry-owned step and field definitions by the same closed renderer; the assistant renders from a typed closed client block model (`AssistantBlock` per block with identity, kind, role and a per-kind lifecycle status; each block under a render-failure error boundary) with the model at most selecting a capability id; unknown/invalid directives or block kinds fall back to text + the deterministic palette; no raw HTML/JS/CSS/URL is rendered; server and client validate; untrusted text is data, never instructions. (Q8/Q14)

### AC-9: **Given** an assistant request, **Then** the browser sends only the session bearer and never the API bearer or `X-Actor-Id`; the request is stateless: `message`, `level`, the typed minimal page context, an optional registry `selectedCapabilityId` and `flowContext` metadata (capability id, step id/title, current field label, completed/total steps), and bounded client-supplied history capped by the server; guided-flow answers, drafts and raw contact values never enter the payload, and ids are sent instead of prompts; the server sends the model only the page-scoped or workflow-scoped prompt built from registry metadata, the current page context (typed minimal projection: ids, enums and labels; no member names, raw contacts, OTP, tokens, bearer or full member records; identifiers only where strictly required by the DPA) and the bounded client history; R5 is single-shot, so no server read-tool results are sent; responses are `Cache-Control: no-store`; no PII appears in logs/telemetry/storage; the provider is the recorded named data processor. (Q5; guided flow)

### AC-10: **Given** unmatched free text (no deterministic palette or sidebar pre-prompt match), **Then** the client calls the `/gateway/v1/assistant/*` route (rewritten to `/v1/assistant/*`) and executes only through the capability registry; **Given** model/provider failure, rate limit or daily budget cap, the deterministic palette still handles navigation and known safe verbs with a visible notice, there is no partial write and no silent retry of a mutating action, and a write retry reuses the idempotency key; a model request is one complete schema-validated response (non-streaming) with a pending block while waiting, and an in-flight request can be cancelled (aborts without retry, partial directive or write, keeping the palette available). (Q4/Q15)

### AC-11: **Given** the Admin Assistant settings page (proposed `#/admin/assistant`), **When** an authenticated officer views or saves it, **Then** an ordered model-candidate list per level (Quick, Thoughtful, Deep) and a default level can be read and saved, with one provider-neutral effort setting per level (`low` | `medium` | `high`); an unknown level, an unknown or dialect-unsupported effort, a default level with no valid candidate, or an invalid candidate entry is refused `422 validation_error`, while a non-default level may be saved empty and shows as not configured; each save is audited with the derived actor and time; reads/writes are `no-store`; model ids live only on that page and server-side. (Admin model priority)

### AC-12: **Given** V2's no-per-officer-authorization model, **Then** the Admin Assistant settings page is reachable by any authenticated officer and the UI makes no admin-only claim; the settings route keeps an authorization-check seam; the admin-role gate is recorded as a backlog follow-up to switch on when the per-officer authorization/auth feature lands (owner, 2026-12-17). (Admin-role clarification)

### AC-13: **Given** the floating chat window, **When** the intelligence control renders, **Then** it is a compact Fluent menu button showing the current level on one line (for example `Quick`), and its menu lists exactly three Title Case level labels (`Quick`, `Thoughtful`, `Deep`) with the current one marked, a level the admin has not configured shown as `Not configured` and not choosable, and if the saved level is unconfigured the trigger reads `<level> · Not configured` (for example `Thoughtful · Not configured`); no model/provider name or "powered by" text appears anywhere in the assistant UI, responses or error copy, nor any effort setting in the floating chat window, assistant responses or error copy (effort is visible only on the Admin Assistant settings page, AC-11); the selected level persists as validated `mr.assistant.level.v1` (no PII) and is sent as `{ level: 1 | 2 | 3 }` only for the next model call; an unknown/missing level is refused `422 validation_error`. (Level control)

### AC-14: **Given** a selected level, **When** the server calls the model, **Then** it resolves the level to the admin's ordered candidate list and the level's effort setting, tries candidates in order within the level with that same effort, falls to the next candidate on transport/HTTP failure or schema-invalid output, and degrades to the palette with a visible notice when none answers; the resolved model and effort are never returned to the client. (Admin-defined resolution)

### AC-15: **Given** the admin has not configured the selected level, **Then** the server makes no model call for it, the assistant says the level is not configured and the deterministic palette still answers; no hard-coded default model is used. (No implicit default)

### AC-16: **Given** a session where voice has not been enabled, **Then** typed input is fully usable and microphone/speech-output controls are off/not active; enabling voice requires an explicit consent action naming the processor; unsupported/denied browsers show an inline explanation and typing works; recognition fills the editable composer and never auto-submits; synthesis starts only on click, is stoppable and has a visible text equivalent; voice never performs OTP entry, typed purge confirmation, typed acknowledgement or any write, and is unavailable on USSD and `/v`. (Q6)

### AC-17: **Given** any assistant session, **Then** the transcript exists only in memory, is never written to localStorage/sessionStorage/IndexedDB/cookies/URL/logs, and is cleared on sign-out, unmount (including closing the floating panel) or `401`/`403`, while a route change with the panel open keeps the conversation; a guided-flow draft and its field answers are memory-only like the transcript, cleared on closing the panel, sign-out, `401`/`403` or handoff to the owning surface; the assistant state is cleared with the query cache. The `mr.assistant.level.v1` level preference is the only assistant value in localStorage and holds a level number only (no member PII); it is a UI preference and not part of the transcript. (Q13, UI NFR-4)

### AC-18: **Given** a chat-route validated model proposal (or another server-audited assistant capability action), **Then** the server appends an action-audit row (derived actor, intent/capability id, target, timestamp, outcome - the chat route records outcome `proposed` per validated proposal; committed writes are audited by the owning domain route; palette and pre-prompt actions are not counted until a later audit path) where `target` is a reference that may identify a member (such rows are purge-scrubbed) and writes no free-text prompt, free-form transcript, raw contact value, OTP or token; **Given** a member purge, any audit/transcript row carrying that member's PII (including a member-naming target) is erased/scrubbed; the audit table and purge hook are a migration hard gate. (Q13)

### AC-19: **Given** the assistant and sidebar block, **Then** keyboard-only operation reaches every control; `aria-live="polite"` announces new assistant content only (status and step changes announce politely once; pending and cancelled blocks do not re-announce the transcript); Escape closes the topmost layer and returns focus to the launcher or suggestion trigger; nested dialogs return focus to the composer; 360 px viewport has no horizontal scroll; `prefers-reduced-motion` skips waveform/panel motion; icon-only controls have accessible names; officer-facing labels/headings/buttons are Title Case and use the governed vocabulary/glossary; shared member identity label, date/time formatters and integer-minor-unit money are used everywhere. (Q16; UI NFR-1)

### AC-20: **Given** `/admin/ministries`, `/admin/defaults`, the unbuilt `/admin/audiences`, `/ussd/simulator` (dev-only) or visitor promotion until the promote route is in `openapi.json`, **Then** the assistant says "not available yet" and offers no invented action; placeholder pages show explain-only suggestions. (Q12)

### AC-21: **Given** the feature flag is off (default), **Then** no assistant launcher, sidebar block or entry point renders and no assistant endpoint is called; the assistant is not exposed in production until the spec approval, `0813` review, signed mock and §16 dependency decision (where applicable) are recorded. (Q18)

### AC-22: **Given** the assistant, sidebar block, intelligence control or Admin page is changed, **Then** comparison mocks per **affected signed** state (including the guided-flow states of AC-23; a metadata-only addition that leaves every signed state's pixels and copy unchanged needs no re-cut; only the affected states are added or re-cut, batched) with the claims catalogue and owner sign-off exist before the first code commit and baseline captures land in the round; any new route has Zod schemas, an OpenAPI snapshot and conformance; no new dependency lands without §16 approval. (Mock parity; contracts; §16)

### AC-23: **Given** a flow-capable capability (its registry entry declares `intake.kind: 'guided'`), **When** the officer picks its workflow, **Then** the assistant runs a deterministic client-side guided prefill flow inside the chat: step cards render 3-4 related registry-defined fields at once as Fluent controls with the label above each input (`Continue`, `Back`, optional `Skip`, a progress cue and inline validation from pure validators shared with the owning surface), collecting answers into a memory-only draft; the block follows the lifecycle `active` (step editing) to `complete` (summary) with `cancelled` and `error` outcomes and carries a quiet `Cancel Flow` action in the panel header (top right) that clears the draft and leaves the plain-text line `Flow cancelled. Nothing was saved.`; on completion the block shows a summary of what was entered (declared fields masked, e.g. contacts) and a primary button (`Open <Surface>`) that opens the capability's registered owning page, `DialogShell` dialog or `DrawerShell` drawer prefilled via the in-memory handoff (never URL or storage) as a typed client-owned frontend action (status idle/pending/opened/failed, inline error with retry on opener failure); the summary is an uncommitted proposal (nothing is saved until the owning surface submits) and edits in the owning surface are not synced back; the owning surface alone reviews, validates authoritatively and submits; the assistant never calls a write route, makes no model call per answer, and flow answers never leave the browser for `/v1/assistant/chat` or the provider; while the flow is active its card fields are the answer surface and the chat composer remains for questions/commands within the workflow scope without being parsed into the draft; progress (`Step X of Y`) is deterministic from client state and no agent-generated plan, reasoning or tool-call block is rendered; when the composer is used for a question while a flow is active, the request carries the AC-9/AC-24 envelope plus the registry `selectedCapabilityId` and `flowContext` metadata and the model prompt is scoped to that workflow, so a question about another capability gets a short refusal with a navigation/palette hint rather than a page-wide answer; the existing generic page-explanation entry is the escape and sends a page-scoped request without `selectedCapabilityId`; a capability with no owning shared surface, or whose inputs are typed confirmations, OTPs/codes or reason/authorisation fields, stays `intake.kind: 'none'` and is not guided. (Guided prefill flow; owner, 2026-12-17)

### AC-24: **Given** free text on a signed-in page, **Then** the client first tries the deterministic palette and registry-owned sidebar pre-prompt (a match executes locally with no model call); unmatched free text is sent to `/gateway/v1/assistant/chat` as a stateless request carrying `message`, `level`, the typed minimal `pageContext`, optional selected capability id and `flowContext` metadata, and bounded client-supplied history (capped by the server; no guided-flow answers, drafts or raw contacts); the server builds the prompt from registry metadata only - a page-scoped allowed capability set for the route, or a workflow-scoped prompt (only the selected capability plus a short page description) when a workflow is selected or active - enforcing the allowed set, using a fixed system instruction and an untrusted data envelope, with a compact built-route navigation directory for cross-page "where" questions and never the raw spec or whole catalogue; it calls one configured provider endpoint single-shot (candidates in order with the level's effort; one pass on failure or schema-invalid output; then `200 { mode: 'palette', notice }`), accepts only the closed output (plain text plus `choice` over allowed ids, `open_surface` or `navigate`, labels resolved from registry ids; no model-authored HTML/URLs/labels), rejects off-scope ids and HTML/URLs, answers ambiguity with a `choice` and unknown/out-of-register with a refusal, and logs no prompt text or PII; a client-side guard detects raw contact values in free text before any model call (routing "find by contact" locally to `FindByContactDialog` with the value never sent, or replacing/blocking with an inline hint) and the server rejects or redacts raw contact patterns; a chat-route validated proposal appends an audit row with outcome `proposed`; a page without a context publisher gets route-only context and no state-dependent capabilities. (Model interactivity; owner, 2026-12-19)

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
   suggestions for the route/context (e.g. Verify vs Revoke by proof state), with `View more...`
   opening a `DialogShell` dialog listing the remaining entries when more than five are eligible; the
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
   **Onboarding (decision 25):** meta tests reject an incomplete capability bundle (registry entry,
   server id, reviewed prompt metadata, sidebar selector membership, intake/validator references),
   a missing route descriptor, or client/server applicability drift; where the owning surface is
   already built (the membership exemplars), the bundle is declaration, metadata and tests with no new
   surface - a workflow/page with no built owning surface stays explain/navigate only.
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

| Round | Scope                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | ACs claimed / deferred                                                                                                                                                                                                                                             | Gates                                                                                                                                                                                                        |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R1    | Docs-only spec amendments: UI shell pointer + §4.2 rule 9 + AC-67; this spec's changelog, Delivery rounds, implementation decisions and feature-flag rule. No code, no API spec.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | none (docs)                                                                                                                                                                                                                                                        | Tier 1 docs profile; owner-directed 1214 (`cline-pass`) spec review + owner approval of the amended text before R2                                                                                           |
| R2    | Mock set in the owner-selected `mockups/chat-assistant/` (launcher/sidebar shell re-cut states and the feature set together) + `documents/mock-claims/assistant.json`; thirteen states (shell expanded/collapsed/menu/360 rail; panel open/palette-answer/degraded; placeholder explain-only; Admin rest + error/unconfigured; guided-flow step / validation / completed summary; panel closed is drawn on the shell resting states); voice states deferred to R6, typed directive blocks to R5                                                                                                                                                                                                                                                                                                                                                                                                                                    | none (mocks)                                                                                                                                                                                                                                                       | owner signs `signed`; shell re-cut re-signed; catalogue §10a pass                                                                                                                                            |
| R3    | UI pilot (flag): `AppShell` launcher, sidebar block with the registry sidebar selector (decision 14: up to five shown entries, `View more...` dialog for the remainder), capability registry + surfaces, the capability onboarding bundle with route descriptors and meta tests (decision 25), the R3 comparison mocks for the five-entry sidebar and the `View more...` `DialogShell` dialog (drawn and signed before their code), and page context provider with `MemberDetailPage` the only Wave-1 publisher, deterministic palette only; the generic guided prefill flow (engine, `GuidedFlowBlock`, in-memory handoff, two exemplar declarations: Add a New Member → `MemberFormPage` page and Log a Call → `LogCallDialog` dialog, plus the `MemberFormPage` prefill seam), the typed closed client block model with flow lifecycle and `Cancel Flow`, and typed client-owned frontend actions; no route, model or migration | claims AC-1…AC-6, AC-19…AC-22, AC-23 (flow itself; its workflow-scoped composer question is R5); defers AC-7 full (model-intent launch to R5), AC-8/9/10 (to R5), AC-11…AC-15 (to R4/R5), AC-16 (to R6), AC-17 (in-memory transcript/draft only), AC-18 (to R4/R5) | Tier 2; baseline captures + coverage line; DOM tests assert zero writes on suggestion/pre-prompt, owning-dialog open, flow steps and the `Open <Surface>` handoff; flow field/validator alignment meta tests |
| R4    | Migration `0046_assistant` (`assistant_settings`, `assistant_usage`, `assistant_action_audit` + purge scrub hook), `GET/PUT /v1/assistant/settings` (API spec + Zod + `openapi.json` snapshot as first commit), Admin page `#/admin/assistant` (with the per-level effort control; mock states 09/10 re-cut and re-signed before the first Admin code commit), level control persistence, `requireAssistantAdmin()` seam (allows any authenticated officer for now; backlog row owns the gate); still no model call                                                                                                                                                                                                                                                                                                                                                                                                                | claims AC-11…AC-13 (settings/level control), AC-17, AC-18 (settings/audit schema and migration; the chat-route `proposed` row lands with R5)                                                                                                                       | migration hard gate pre-authorised by name; `smoke` + PGlite migration + drift check; Tier 2                                                                                                                 |
| R5    | `/v1/assistant/chat` (API spec + Zod + snapshot first commit), `fetch` provider adapter port, admin-ordered level → candidate resolution, per-officer per-level Postgres budgets, 200 + typed `notice` degradation, typed `UiDirective` blocks, one complete non-streaming validated response with a pending block and client abort, registry-derived `flowContext` metadata and `selectedCapabilityId` only (no values); the model-interactivity contract (AC-24: palette-first dispatch, bounded client history, server-built page-scoped and workflow-scoped prompts from registry metadata, page-scoped enforcement, closed output, provider endpoint with one pass through candidates then palette, per-level effort, typed minimal page context, sensitive-input guard, single-shot reads, proposal audit, route-only fallback)                                                                                              | claims AC-7 full, AC-8, AC-9, AC-10, AC-14, AC-15, AC-18 (chat-route proposal audit), AC-23 (workflow-scoped composer question and refusal), AC-24                                                                                                                 | data-processor/DPA decision signed before R5; conformance/e2e; Tier 2                                                                                                                                        |
| R6    | Voice: browser Web Speech API adapter, consent line naming the processor, recognition/TTS states, opt-in/off by default                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | claims AC-16                                                                                                                                                                                                                                                       | Tier 2; speech adapter seam; real mic/speaker manual smoke                                                                                                                                                   |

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
ranked entries only by wave amendment. The registry filters by availability and current context and
offers only capabilities that exist in the current wave; when more than five are eligible, the sixth
and later entries appear only in the `View more...` dialog. Action-audit ranking may reorder later
(decision 14). The generic and placeholder trios stay three entries and are unaffected by the increase.

| Route                                                                                                     | 1st suggestion                                            | 2nd suggestion                        | 3rd suggestion            | Notes                                                                                          |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------- |
| `/members`                                                                                                | Find a Member (WF-M01)                                    | Add a New Member (WF-M03)             | Find by Contact (WF-M02)  | Read/prefill in Wave 1.                                                                        |
| `/members/:memberNo`                                                                                      | Verify Membership (WF-M06) / Revoke Verification (WF-M08) | Assign Shepherd (WF-M09)              | Add Subscription (WF-M12) | Context-filtered by the record's proof state; Wave-1 entries open the owning dialog prefilled. |
| `/members/new`, `/members/:memberNo/edit`                                                                 | Help Complete This Form                                   | Explain Guardian Requirement (WF-M04) | Save and Open Member      | The pre-prompt explains the current step; no auto-submit.                                      |
| `/members/archived`                                                                                       | Find an Archived Member                                   | Restore a Member (WF-M16)             | Explain Archive and Purge | Restore opens the owning confirm.                                                              |
| `/settings`                                                                                               | Change Date Format                                        | Change Appearance                     | Sign Out                  | Preference controls only; sign-out routes through the account flow.                            |
| Placeholder routes (`/admin/ministries`, `/admin/defaults`, `/admin/audiences`) and dev `/ussd/simulator` | What Is This Page?                                        | What Is Not Built Yet?                | Find the Related Page     | Explain/navigate only; "not available yet".                                                    |

### Implementation-round decisions (owner, 2026-12-17, "all yes" + "put this under feature flag")

1. **Rounds (Q1)** — six rounds, R1–R6, in the order above, one worker each, serial.
2. **R1 (Q2)** — docs-only Tier 1 round, docs CI profile; R2 waits for owner approval of the amended text after the owner-directed 1214 (`cline-pass`) review.
3. **R3 pilot scope (Q3)** — claims AC-1…AC-6 and AC-19…AC-23; the AC→round table above records the deferrals; AC-4/AC-6 proved by DOM tests that assert zero write requests and open a real owning dialog read-only-prefilled.
4. **Execution mode (Q4)** - R2-R5 at Tier 2, peak `worker-flash` seat, independent code reviewer, spec text on the separate review seat (owner-directed 2026-12-17: the R1 review runs on the 1214 build of the peak-selected provider, `cline-pass`), one worker, no parallel tracks (shared shell files/`openapi`/migrations).
5. **Round mechanics (Q5)** — own worktree/slot from `main`; `round:preflight` fields; round doc committed first; five verbs (`branch, commit, push, pr, merge`); reviewer against `documents/rounds/review-brief.md`; no pre-authorised `publish`.
6. **Mock homes (Q6)** — owner (2026-12-17): all R2 mocks are cut in `mockups/chat-assistant/` (the shell re-cut states and the feature set together) with `documents/mock-claims/assistant.json`; the earlier `mockups/v2-shell/` + `mockups/assistant/` split is superseded (change log).
7. **R2 inventory (Q7)** — the thirteen states above in R2; voice states in R6, typed directive blocks in R5.
8. **Sign-off (Q8)** — owner signs R2 as `signed` (no auto-signed); R3/R4 add baseline captures (`capture.spec.ts`/`capture-verify.spec.ts`) in the same round as the screen; `Mock coverage:` line each round.
9. **Contracts (Q9)** — UI spec amendment in R1; API spec + Zod + `openapi.json` snapshot inside R4 (settings) and R5 (chat) as each round's first commit; no unfrozen contract in `main` between rounds; hand-written fixtures from contract examples with a conformance test (standing backlog exception).
10. **Degradation (Q10)** — `/v1/assistant/chat` answers `200` with `{ mode: 'model' | 'palette', notice: 'model_unconfigured' | 'level_not_configured' | 'quota_exhausted' | 'provider_unavailable' }`; no new problem codes; `validation_error` remains the only `422`, `too_many_requests` the only `429`; notices render inline. A per-officer, per-level **rate-limit** hit is the `429 too_many_requests` refusal (the client shows it as an inline notice and the deterministic palette stays available), while **quota/daily-budget exhaustion** is the `200 { mode: 'palette', notice: 'quota_exhausted' }` degrade; AC-10's "rate limit … visible notice" is satisfied by the surfaced `429`.
11. **Spec owns the rounds (Q11)** — this spec owns the rounds table/changelog; round docs cite it; any wave change later is a behavioural amendment (0813 + owner).
12. **Capability registry (Q12)** — one registry in `ui/src/assistant/capabilities.ts` + `surfaces.ts`, server `tools.ts` keyed by the same ids, and a meta test that the id sets agree, surface ids import, and capability routes exist in `ui/src/app/router.tsx`.
13. **Page context (Q13)** — `PageContextProvider` in `AppShell` + `usePublishPageContext`; `MemberDetailPage` is Wave 1's only publisher (`{ memberNo, verification: 'unverified' | 'pending' | 'verified' }`); no DOM inference, no duplicate query state.
14. **Sidebar suggestions (Q14)** — the curated Wave-1 suggestions table (above) is authoritative for `/members`, `/members/:memberNo`, `/members/new`, `/members/:memberNo/edit`, `/members/archived`, `/settings` and the placeholder/dev routes; it seeds the first three ranked entries per route. Every other route shows the generic explain trio (`What Is This Page?`, `Explain This Page's Actions`, `Find the Related Page`) until its wave; placeholder and unbuilt/dev routes keep the placeholder trio (`What Is This Page?`, `What Is Not Built Yet?`, `Find the Related Page`), so the two trios are route-state chosen and stay three entries. The curated suggestions are prefilled from the specs and features, and their ranking is reviewed against usage frequency (the action-audit counts) as system use accrues (owner, 2026-12-17). `Open Assistant` is the launcher action and appears once in the 56 px `Menu`, never repeated inside the trio (satisfying AC-2/AC-3). Action-audit ranking only after R4's table and available capabilities. The sidebar list is the registry's pure selector (route pattern + page context + current wave) over the curated ranking, filtered to available/applicable capabilities and ordered by the per-route rank (Verify Membership / Revoke Verification by record state), structured for at most five shown entries (owner, 2026-12-19: top 3 is not enough where more workflows exist): the expanded block shows the first five plus `View more...` when more are eligible, and the `DialogShell` dialog opened by `View more...` lists the remaining eligible entries; the 56 px Menu mirrors the shown entries and `View more...`; generic or placeholder trio is the route-state fallback and there is no synthetic filler; the selector and dialog are built in R3.
15. **Feature flag (Q15 + owner instruction)** — two independent flags, both off by default (above); no config endpoint in Wave 1; disabled server answers `route_not_found`; each round records both settings and tests each direction; the whole assistant sits under these flags ("put this under feature flag").
16. **Migration (Q16)** — one `0046_assistant` carrying `assistant_settings` (ordered candidates per level plus the level's effort JSONB, default level, updated_by/at), `assistant_usage` (officer, level, day → requests, tokens — not `auth_rate_limits`), `assistant_action_audit` (append-only: actor, capability id, target, level, outcome, at + member-purge scrub hook); R4 pre-authorised by name; `smoke`, PGlite migration test, drift check.
17. **Admin-role gate (Q17)** — middleware `requireAssistantAdmin()` called on both settings verbs; `src/authn/roles.ts` holds the seam and the backlog-row identity; route test asserts it runs; Admin page renders no admin-only claim; the existing backlog row stays the owner.
18. **No new packages (Q18)** - zero new dependencies across R1-R6: provider adapter over plain `fetch` (`ASSISTANT_PROVIDER_KEY` env-only; model ids only in `assistant_settings`; no SDK), data-processor/DPA decision written into this spec and signed before R5, client `UiDirective` guards hand-written (`ui` has no Zod; server Zod remains the contract with a conformance test), hand-written palette matcher, browser Web Speech API only for voice (R6), server-side STT a later round if needed. **A2UI and CopilotKit are deliberately not adopted (owner, 2026-12-17):** our closed `UiDirective` registry is the declarative contract and the guided prefill flow (AC-23) is built with Fluent UI v9 and client-side code; A2UI is revisited only if a second independent agent/host must render our directives or our host must render external agent-authored UI — then through an adapter into the same closed Fluent registry under the §16 gate.
19. **Guided prefill flow (owner, 2026-12-17)** - a capability's registry entry declares `intake` (`kind: 'guided' | 'none'`; `steps`; `field` specs with key, label, control, required, options source, shared pure validator, help, default, `maskInSummary`; `initialDraft()`/`toPrefill(draft)`; `target` = surface id + kind page/dialog/drawer + host route + opener + `openLabel`; guardrails). One generic `GuidedFlowBlock` renders every declaration; step cards hold 3-4 related fields at once with labels above Fluent controls, progress, inline validation, `Continue`/`Back`/`Skip`, and a completion summary with `Open <Surface>`; validation reuses the owning surface's pure validators (e.g. `member-form.ts`) while the API stays authoritative at submit. Only capabilities with a built owning shared surface and ordinary fields are `guided` (e.g. Add/Edit Member → `MemberFormPage`; Log a Call → `LogCallDialog`); reads, confirms, typed-confirmation/OTP/reason fields stay `none`. The engine, renderer, in-memory handoff and two exemplars (one page target, one dialog target) land in the R3 flow part; each later capability adds its declaration and prefill contract as its wave arrives. Flow states render on a grown 480x680 floating panel (other assistant states 420x560) and `Cancel Flow` sits in the panel header top right (owner, 2026-12-17); a side drawer was considered and rejected by the owner the same day ("keep as-is. revert to previous dimension. hiding and showing is key to showing underneath form"), so the floating non-modal panel stays. Flow answers never reach the model; the model may at most start a flow by capability id. When a workflow is selected from a sidebar suggestion or active, the client sends only the registry `selectedCapabilityId` and `flowContext` metadata (owner, 2026-12-19).
20. **Agentic-UI refinement (owner, 2026-12-17, all yes on the refinement grill round)** - adopt the interaction patterns of the Microsoft "Build Agentic UI" article (Blazor AI components, AG-UI) with **no .NET/AG-UI/Blazor dependency or protocol coupling** ("protocol-informed, not coupled"): a typed closed client block model (`AssistantBlock` with id, kind, role and per-kind lifecycle: flow active/complete/cancelled/error, model text/directive pending/complete/error, frontend action idle/pending/opened/failed, each block under a render error boundary); typed client-owned frontend actions (`Open <Surface>` / navigate; an approval block with Approve/Reject only where R5 has a low-tier gateway-write capability; the model may select a capability id, never execute an arbitrary action or supply a handler/URL); the proposal-vs-committed boundary (the flow draft/summary is an uncommitted proposal; the owning surface is the only commit; cancelling or closing rejects and clears it; no sync-back); client-only answers with only the registry-derived `flowContext` metadata in R5 requests; **non-streaming R5 responses** (one validated JSON body) with a pending block and `AbortController` cancellation (no retry/partial directive/write, palette usable); deterministic state-driven progress; **no activity/reasoning/tool-call blocks** (provider reasoning stripped by the adapter, never logged or forwarded); composition feature container / presentational message list / composer / closed block renderer; no generic agent tool bus. R3 gains the block model, flow lifecycle, `Cancel Flow` and typed frontend action; R5 gains pending/abort, non-streaming response and safe `flowContext`; R4/R6 unchanged; zero new packages and the R5 DPA gate unchanged.

21. **Model interactivity - request, palette-first and history (owner, 2026-12-19, model-interactivity grill all yes)** - the chat route is stateless: the client sends `message`, `level`, typed minimal `pageContext`, optional `selectedCapabilityId` and `flowContext` metadata, and bounded client-supplied history (last 3 exchanges / 6 turns, capped by the server, which validates and strips unknown fields; no flow answers, drafts, raw contacts, OTPs or tokens; no server-side transcript). The client tries the deterministic palette and registry-owned sidebar pre-prompts first - a match executes locally with no model call - and calls the model only for unmatched free text. The `200` envelope is one typed body `{ mode: 'model' | 'palette', notice?, reply, blocks }`; in palette mode the server returns only the notice/reason and the client renders its local palette result (no server-side palette duplication).
22. **Model interactivity - prompt, scope and noise filtering (owner, 2026-12-19)** - a server-owned prompt builder assembles a fixed system instruction, the current page descriptor, only the page-applicable capability entries from one metadata source (id, label, one-line purpose, tier, applicability, owning surface, short rule/refusal summary), a compact built-route navigation directory (route/section id, label, one-line purpose only) for cross-page "where" questions, and a small reviewed vocabulary/glossary; the raw spec, the whole 85-workflow catalogue, the USSD glossary and out-of-scope/backlog prose are never prompt text. The server computes and enforces the page-scoped allowed set from the validated route pattern, page state, wave and availability using the same applicability predicates as the client registry (parity meta tests); a model-returned id outside the set is rejected and the client re-filters. The sidebar list is the registry's pure selector over decision 14's curated Wave-1 table (built in R3); Meta tests guard the ids/routes/surfaces the metadata source and selector consume; a `PROMPT_VERSION` and response-schema version are recorded in the route contract, and offline prompt-builder and contract tests replace live-model evaluation (no live-model eval harness in R5). **Workflow scope:** when a sidebar suggestion selects a workflow or a guided flow is active, the client sends the registry `selectedCapabilityId` with the AC-9/AC-24 envelope (including `flowContext` metadata when a flow is active); the server validates it is available and applies to the page/context and builds a workflow-scoped prompt containing only that capability's purpose, steps/fields, rules, tier and owning surface plus a short page description. A question about another capability mid-workflow gets a short refusal plus a navigation/palette hint; the existing generic "What Is This Page?" entry is the page-explanation escape (no new control) and sends a page-scoped request without `selectedCapabilityId`; history is filtered to the current workflow's turns and pre-prompt; an invalid/stale id returns `422 validation_error` and the client falls back to page scope/palette.
23. **Model interactivity - output, clarification, provider and levels with effort (owner, 2026-12-19)** - the model returns one strict JSON reply: plain text plus zero or more closed R5 directives `choice` (2-4 allowed capability ids, labels resolved client-side from the registry), `open_surface` (capability id to its registered surface) and `navigate` (one registered built-route id at most; no off-page workflow execution); no model-authored labels, URLs, HTML, handlers, prefill values or free-form actions (an approval block exists only if R5 ships a low-tier gateway-write capability); anything outside the schema is rejected. Ambiguity is a `choice` over allowed ids; a missing field selects the owning capability/flow rather than inventing values; unknown/out-of-register requests get a short refusal plus a palette hint; placeholder/unbuilt/dev routes say "not available yet". Fixed server-owned system prompt, user message and bounded history as separate untrusted turns, page context as a delimited JSON data block labelled data only, no interpolation of untrusted values into the system prompt; strict server output validation strips unknown fields and reasoning, rejects HTML/URLs/unknown ids, never logs prompt text, and labels are always resolved from registry ids. **Provider:** one configured provider endpoint (`ASSISTANT_PROVIDER_KEY` plus base URL/dialect env) with multiple model ids validated against that endpoint/dialect; on transport/HTTP failure or schema-invalid output the server tries the next candidate once (no repair-prompt loop); all fail gives `200 { mode: 'palette', notice: 'provider_unavailable' }` (or the appropriate notice), never a `500` and never a provider/model name. **Levels and effort:** the prompt, schema, page-context projection and history cap are identical across Quick/Thoughtful/Deep; the level selects only the admin-ordered candidate model, the level's effort and the per-officer per-level budget bucket. Each level carries one provider-neutral `effort: 'low' | 'medium' | 'high'` setting (not per candidate, no numeric scale), which the adapter maps to the configured dialect's request field; the same effort applies while candidates are tried in order; an unknown effort, a dialect-unsupported effort or an empty default level is `422 validation_error`; a non-default level may stay empty as not configured; effort is never shown in the floating chat window, assistant responses or error copy; it is visible only on the Admin Assistant settings page (AC-11).
24. **Model interactivity - privacy, sensitive input, reads, audit and publishers (owner, 2026-12-19)** - the typed, server-validated `PageContext` carries `routePattern`, `section`, `pageKind` (built/placeholder/dev) and an `entity` kind plus safe state enums (e.g. member `verification: 'unverified' | 'pending' | 'verified'`); the server may keep the settled minimal request reference (`memberNo`) where a capability/audit needs it, but the provider prompt gets a minimised projection: no member name, raw contact value, OTP/code, token/session/bearer, raw query string, DOM text, form/flow values or full member record; member labels are resolved client-side. A client-side guard detects contact-like values in free text before any model call ("find by contact" routes locally to `FindByContactDialog` with the value never sent; otherwise the value is replaced by a placeholder or the send is blocked with an inline hint), and the server independently rejects or redacts raw contact patterns; a member number may be sent only as the minimal identifier the DPA permits, never with a name or contact. R5 is single-shot: no server read-tool loop and no model access to the API/database; the model explains or selects a read capability, the client runs the existing gateway read or renders already-loaded data deterministically; a fixed read-tool loop is deferred to a later spec/round. The chat route audits validated model proposals with outcome `proposed` (actor from the gateway, capability id, level, target only with a server-validated minimal reference, purge-scrubbed); R5 adds no client outcome-reporting endpoint; committed writes stay audited by the owning domain route. Page context publishers: R5 adds publishers only for pages whose capabilities are model-enabled in R5; a page without a publisher gets route-only context, generic explain/navigate and no state-dependent capabilities; the client never infers state from the DOM.
25. **Workflow and page onboarding (owner, 2026-12-19, onboarding grill all yes with Q2 agreed and Q5 modified to up to five + View more)** - capabilities and pages stay static declarations in code and this spec; Postgres holds only `assistant_settings`, `assistant_usage` and the append-only `assistant_action_audit`; the level preference stays in `localStorage` (`mr.assistant.level.v1`) and the feature flags in env/build (`VITE_ASSISTANT` / `ASSISTANT_ENABLED`). Every new workflow ships one bundle: registry entry (id, label, pre-prompt, applicability, tier, owning surface, wave, availability, optional `intake`), a mirrored server id in `tools.ts` for every capability, reviewed prompt metadata and vocabulary, sidebar selector membership, tests and a spec amendment; a meta test rejects an incomplete bundle or client/server drift. Where the owning surface is already built (the membership exemplars), the marginal work is that declaration, metadata and tests — no new surface is duplicated; with no built owning surface the capability stays explain/navigate only. Capability authors draft prompt metadata and glossary terms in the same spec/PR under review; runtime admin configuration stays limited to model candidates, per-level effort and the default level, never prompts, labels, capabilities or sidebar order. Each built page enters by one reviewed route descriptor (`routePattern`, section, label, one-line purpose, `pageKind`) feeding the navigation directory, plus capability applicability and a `PageContextProvider` publisher only when state-dependent; a page absent from the descriptor set stays route-only/explain-only. A built page shows the generic trio until its first capability arrives; its curated row joins in that wave's amendment, and sidebar labels/order stay static (audit-ranked deterministically later, never admin-edited). Mock parity re-cuts only affected signed states (the `View more...` dialog and any five-entry sidebar state are drawn and signed in R3 before code; a metadata-only addition with no pixel change needs no re-cut). "Job + approval" is the deterministic CI/meta validation job (registry completeness, id/surface/route parity, prompt scope, intake/validator references, snapshot/catalogue, zero-write DOM tests, e2e/baseline) plus owner spec-review, mock sign-off and PR approval; an in-app job or agent never generates, writes or enables a workflow/page at runtime (feature requests go backlog → spec → build), and no per-capability runtime enablement table is built in R3–R6 — only, if operations later needs it, a narrow audited boolean override over static ids once the admin-role seam is switched on. Offline scaffolding may draft registry/test/spec checklists under normal review, never auto-merge or auto-enable. Additions are normally batched by page or topic per wave; a standalone addition is only for an independent read/navigate capability that changes no signed pixels.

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

## Further Notes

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
