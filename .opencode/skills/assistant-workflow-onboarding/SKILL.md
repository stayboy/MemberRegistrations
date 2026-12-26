---
name: assistant-workflow-onboarding
description: Use when adding or changing a page workflow or capability in the page-aware officer assistant — onboarding a page or route, adding a workflow definition, prompt metadata, sidebar suggestion, guided flow or model extraction. Runs the onboarding prompt, the planning grill, the spec/mock/AC gate sequence and the bundle checklist. Triggers: "add a page workflow", "onboard a page", "assistant capability", "workflow bundle", "workflow grill", "page descriptor", "sidebar suggestion", "guided flow", "assistant extraction".
---

# Assistant page-workflow onboarding — procedure

This is a **protected document** under `AGENTS.md` section 10a: edit it only through the
`protected-writer` seat and re-record its hash in `documents/agents/protected-doc-reviews.json` in the
same commit. Its policy owners are `documents/specs/member-registrations-assistant.md` (decisions
14-28, AC-1..AC-26) and the canonical orchestrator skill (`~/.agents/skills/orchestrator/`); this file
runs their procedure and never restates their rules.

It is **documentation and review scaffolding**. It never generates, writes or enables a workflow or
page at runtime, never auto-merges, and never replaces the repo's spec, mock, AC or §16 gates.

## 1. When to use, and the non-negotiables

Use it when a built page needs a new assistant workflow, when an existing capability gains a guided
flow or an extraction source, when a new route enters the assistant's navigation directory, or when
the sidebar suggestion set for a page changes.

Non-negotiables, each already settled in the owning spec:

- **Static declarations only.** Capabilities and pages are static code plus spec text (decision 25).
  Postgres holds only `assistant_settings`, `assistant_usage` and the append-only
  `assistant_action_audit`; the level preference is `localStorage` `mr.assistant.level.v1`; flags
  are env/build (`VITE_ASSISTANT`, `ASSISTANT_ENABLED`).
- **No runtime generation or enablement.** An app job or agent never creates, edits or switches on a
  capability; feature requests go backlog → spec → build (decision 25, Q8).
- **No new package** without the `AGENTS.md` §16 gate; the closed Fluent UI v9 / `UiDirective`
  registry is the only renderer (AC-8, decision 18).
- **The model never writes and never invents identifiers.** It selects registry ids and may propose
  field values only inside a capability's closed field map (AC-6, AC-8, AC-23, AC-24).
- **The owning surface is the only submitter.** The assistant opens the shared page, `DialogShell` or
  `DrawerShell` prefilled; it never reimplements or submits a form (AC-7, Q10).
- **Zero-write suggestions.** A sidebar click, pre-prompt, palette match or `Open <Surface>` handoff
  issues no write request and never satisfies a typed confirmation (AC-4, AC-6, AC-23).
- **The model never sees flow state.** Step answers, the draft, the summary, the member record, form
  state, raw contacts, OTPs and tokens stay client-side (AC-9, AC-23, AC-24).
- **Client-side duties are adhered to without exception.** Deterministic palette, zero writes,
  owning-surface submit, contact guard and tokenisation, memory-only draft, no PII in logs or storage
  (AC-23, AC-24). Where the model is needed for intelligent assistance it is **not** restricted
  beyond the security, privacy and closed-schema boundaries (owner, 2026-12-19).
- **Off by default.** The feature flag, while off, hides every assistant surface; each round tests
  both directions, and production exposure follows AC-21's recorded gates and the owner's word
  (decision 15).
- **Mock parity is affected-states-only:** only touched signed states are re-cut; a metadata-only
  addition with no pixel change needs no re-cut (AC-22, decision 25).
- **Batch by page or topic.** Additions are normally batched by page or topic per wave; a standalone
  addition is only for an independent read/navigate capability that changes no signed pixels
  (decision 25).
- **Four-lever design declaration.** Every capability declares its `design` block —
  `businessQuestion`, `prejoined`, `deterministic`, `modelUse` and (when model use is not `none`)
  `minimumLevel` — with all 32 existing entries `modelUse: 'none'` (decision 28, AC-26). Admission is
  meta-tested for shape and resolving sources/seams, and judged at the onboarding grill for
  business-question grain and code-before-model choices. Deterministic paths stay zero-action; the
  model is reserved for unmatched free text, why/rule questions, consented extraction and
  workflow-scoped questions.
- **Owner approvals stay separate.** Spec approval, mock sign-off and each git verb are distinct
  (`AGENTS.md` §9); the CI/meta validation job supplements, never replaces, the owner's review.

## 2. Step 1 — Page onboarding prompt

Run this before planning. It elicits the route descriptor and the **built** seams so the grill and
the spec are grounded in code, not prose. Paste it to the exploring agent or answer it yourself by
reading the tree.

```text
Read the built UI for <PAGE_LABEL>. Do not infer behaviour from spec prose.

For the route <PAGE_ROUTE> report:
1. Route pattern and the real router entry in ui/src/app/router.tsx (component, params, query).
2. Section (top-nav area), label, and a one-line purpose in product words.
3. pageKind: built | placeholder | unbuilt | dev-only. Cite the file that proves it.
4. State-dependent context the page can publish (selected member/event/occurrence/plan, ids, safe
   state enums). Name the existing query that supplies each and where it loads.
5. Built surfaces the assistant could open, prefilled: pages, DialogShell dialogs, DrawerShell
   drawers, openers and their props (e.g. `initial`, `initialContact`).
6. Existing pure validators for any fields a flow would collect, with file and export name.
7. Required fields today, and optional fields that stay in the owning surface.
8. Which capability wave applies (1 read/navigate/prefill, 2 preview-then-confirm, 3 high-risk, purge
   last) and whether the page's feature flag is on.
9. Anything absent or unbuilt that must say "not available yet" (AC-20).
10. The one officer business question each capability answers, in officer words (not an API resource or
    verb), and any routine step currently planned for the model that belongs in ordinary code.
11. Data the page publishes and the capability routinely needs together (the `prejoined` sources); what
    stays lazy/client-side; and confirmation that member names, contacts, records, drafts and alias
    lists are never pre-joined.
12. Which steps must be deterministic (palette match, page explanation, guided flow, validation, Quick
    Paste, confirmations, handoff, contact guard) and which may call the model; name each deterministic
    code seam.
13. Whether the capability calls a model (`modelUse: none | free-text | extract`) and, if so, its
    declared `minimumLevel` (`quick | thoughtful | deep`) and why Quick cannot answer; include the
    route-descriptor explanation copy if the page draws it.

Output a short table plus the file:line evidence for every claim. No recommendations yet.
```

If the surface is unbuilt, stop after Step 1: the capability stays explain/navigate only until a
shared surface exists (AC-7), and the page gets a route descriptor with `pageKind` set accordingly.

## 3. Step 2 — Planning grill round

### 3.1 Dispatch rules

- Dispatch the **`grill-flash` seat**; the brief must instruct it to **invoke `grill-me` / the
  `grilling` skill before it writes the round**. A frontier the parent composes and relays is the
  owner answering directly, not a grill, and is recorded under `## Deviations` (`AGENTS.md` §2).
- The seat is **read-only**: it reads the spec, the built UI and the route, and writes nothing.
- It **maps the design tree first**, then asks the **whole frontier in one numbered round**, each
  question carrying a recommendation, its reason and its cost. The round opens with exactly
  `Grill seat: grill-flash <provider/model> (<peak|off-peak>) - skill: grilling`.
- The owner's answers are recorded in the spec; the seat's round is reproduced, not rewritten. A
  factual correction goes in a **note beside the round** (`AGENTS.md` §2, 2026-11-30).

### 3.2 Page-capability grill prompt

Use the dispatch in §9.1 — it is the structure the member-registration R3 planning round used — and
fill `<ROUND_NAME>`, `<FEATURE>`, `<PAGE_ROUTE>`, `<PAGE_LABEL>`, `<PAGE_KIND>`, the round id and
shape, and `<TIER>`. Pair it with the question bank below so the seat maps the tree before it asks a
single question.

### 3.3 Reusable question bank

Ask only the questions the page opens, but ask every one of those in the first round; each answer
lands in the spec.

**A. Capability inventory and tiers.**

1. Which workflows exist on this page today and which are unbuilt? List ids and one-line purposes.
2. What is the maximum assistance per capability (explain, navigate, open-and-prefill, assist), and
   which tier is it: read, low (preview then confirm), or high (typed phrase or the existing gate)?
3. Which capabilities are named unavailable intents (never suggestions) that say "not available yet"?
   **B. Page context and applicability.**
4. Which state does the page publish as typed minimal context (ids, safe state enums and booleans, no
   names), and does a `PageContextProvider` publisher exist, or is route-only context correct
   (decision 24)?
5. Does every suggestion apply in every state, or do entries appear/disappear (Verify vs Revoke,
   Archive vs Restore)? Which predicates guard them?
6. Is the publish hook idempotent for StrictMode, and does context clear on unmount or path change?
   **C. Owning surfaces and the zero-write boundary.**
7. Which existing page/dialog/drawer is the owning surface, and what props does it accept for prefill?
8. Does a low/high tier open a real confirm, and is a new `ConfirmDialog` (or the existing gate) needed?
9. Which entry is explain-only because no owning surface exists yet?
10. Where is the proof that a suggestion click and `Open <Surface>` issue zero writes?
    **D. Palette and contact guard.**
11. Which labels, aliases and pre-prompts should the composer palette match, in curated order?
12. On unmatched free text, is this a refusal plus top suggestions, or a name/member-number gateway
    read capped at three results?
13. Is a contact-like value possible here? Detect it before any read, route locally to
    `FindByContactDialog`, never echo it in the panel (AC-24).
    **E. Guided flow, if `intake.kind: 'guided'`.**
14. Which fields are required only — 3-4 per card, shared with the owning surface?
15. Which pure validators does the owning form export, and does each flow field reference a real one?
16. What is the prefill seam: an in-memory handoff token plus `?step=review`, a dialog `initial` prop,
    or a drawer?
17. Does a `proposal` block apply (Quick Paste or model extraction), with its per-field edit/drop and
    `Use These Details` / `Discard` lifecycle?
18. Is one member per flow enforced, with a multi-member paste refused and pointed at the import?
    **F. Sidebar.**
19. What are the curated ranks for this route, and how many are eligible at once?
20. Do ranks 1-5 show with the sixth and later in `View more...`, or is the page on the generic or
    placeholder trio (which stay three)?
21. Does the 56 px rail menu mirror the entries, then `View more...`, then `Open Assistant`?
    **G. Model and agent boundary.**
22. Is the job deterministic (palette, Quick Paste, navigation) or does it genuinely need model
    intelligence?
23. If extraction: what is the closed field map, which values are tokenised (`[[phone-1]]`,
    `[[email-1]]`, `[[member-1]]`), and what consent copy names the data processor?
24. Is the DPA/no-training/no-retention signed before this ships (required before R5)?
25. Does the action stay single-shot, with no flow answers, draft, summary or history sent, and does
    refusal keep the deterministic path available?
    **H. Admin ranking and flags.**
26. Does the page join the curated sidebar order, and is the R4 per-route override (AC-25) in scope?
27. Which flag gates this work, and is the round before or after the server flag lands?
    **I. Mocks and AC proof.**
28. Which signed states are affected, which are new, and does the change move pixels at all?
29. Does hidden shared chrome move too (removing the level menu affects every panel state; a sidebar
    change affects the rail and the shell resting states)?
30. Which ACs does this round claim, which are supporting-only, and which are deferred to a later
    round?
31. Which hard gates does the round touch — wire contract, migration, DPA, auth, security, tenant
    isolation, or deleting a public route?

**J. Four-lever design declaration (decision 28, AC-26).**

32. What one officer question does this capability answer, in officer words? Is any sub-question needed
    beyond a deterministic flow step or a closed `choice` inside the single response (never a second
    model call)?
33. Which data does it routinely need together, which sources does the page already publish (the
    closed `prejoined` enum), and what stays lazy or is never pre-joined (full registry, off-route
    capabilities, raw spec, member names/contacts/records, drafts/form state, alias list)?
34. Which steps must be deterministic (decision 28's MUST list), which may call the model, and what
    are the named `deterministic` code seams?
35. If `modelUse` is not `none`, why is the declared `minimumLevel` (`quick | thoughtful | deep`) the
    lowest that works, and what actions per answered turn do you expect? Who owns the action count?

### 3.4 Follow-up grill, when the owner changes direction

A direction change (new required fields, a clarified model boundary, a capacity change) opens a
**second round**; it never edits the first. Use §9.2. Record the owner's instruction verbatim in the
spec change log and the design record, then let the seat re-pose only the affected frontier.

### 3.5 Recording

The round doc's `## Grill` reproduces the seat's questions and the owner's answers; every settled
decision is written into the owning **spec**, never only the round doc (`AGENTS.md` §2). A fact the
seat got wrong is corrected in a note beside the round, never by rewriting its text.

## 4. Step 3 — Spec first and approval

1. **Amend the owning spec before code.** `documents/specs/member-registrations-assistant.md` owns the
   assistant FRs/ACs; amend `member-registrations-ui.md` (FR-71, FR-29a, AC-42, AC-67, AC-68, §4.2
   rule 9), `member-registrations-api.md` (create/update contract, AC-41) and
   `member-registrations-member-record.md` (MR-48/49/56, AC-MR47) only where they own the behaviour.
2. **Change log and decisions.** Add a change-log entry naming what changed, why now and what was
   rejected; add an AC where the behaviour is testable at a new seam, a decision row where the rule is
   structural, and a `PROMPT_VERSION` bump when prompt text changes.
3. **Owner approval is a separate explicit step.** Drafting the text does not approve it, and spec
   approval does not authorise a commit, push, PR or merge (`AGENTS.md` §9).
4. **Independent spec review before any implementer builds.** Non-code reviews (spec and protected
   text) follow the `reviewer-pro` class: `ollama-cloud/mistral-large-4` leads in both windows (owner,
   2026-12-25), with the window's following rungs in `documents/agents/seats.json` and `AGENTS.md`
   §3/§10a; an over-budget attended round asks the owner, and an unavailable rung falls to the next
   with a recorded reason. The round records the reviewed sha256 and the verdict.
5. **Hard gates park unless the owner names _that round and that gate_** — wire contract, migration,
   DPA/data-processor, auth, security, tenant isolation, deleting a public route (`AGENTS.md` §17).
   No implementation code until the frontier is empty and the amended spec is approved.

## 5. Step 4 — Affected-states-only mock parity

1. Follow `.opencode/skills/mock-build/SKILL.md` for the drawing, then **list the affected signed
   states** from the catalogue and ask what shares chrome with them. A panel change can touch every
   panel state; a sidebar change touches the expanded block, the rail menu and the shell resting
   states. The R3 rule (decision 26, corrected after review) re-cuts **05-panel-open** and
   **06-panel-palette** (panel without the level menu) and **11-flow-step**, **12-flow-validation**,
   **13-flow-summary**; **07-panel-degraded stays R2-signed** (the R5 degraded target — R3 has no
   model or degraded strip); the added R3 states are **14-sidebar-five**, **15-view-more-dialog**,
   **16-rail-five-menu**, **17-panel-360**, **18-flow-reach**, **19-flow-paste**; `20-flow-extract` is
   deferred to R5. A metadata-only addition with no pixel or copy change needs no re-cut — say so in
   the round doc (AC-22, decision 25).
2. **Catalogue and sign-off.** Write the entry in `documents/mock-claims/<set>.json` with
   `coverage: "target"`, `mock.path`, `mock.sha256` and the source; the assistant set lives in
   `mockups/chat-assistant/` with `documents/mock-claims/assistant.json`. The catalogue is protected
   under §10a (edit → review → re-record in one commit). The sign-off request cites `AGENTS.md` §14:
   the absolute folder (in a worktree), the state, its hash and what changed — a request that omits
   the folder is not a signature.
3. **Capture baselines** in `ui/e2e/baseline/` with the capture/verify pair
   (`ui/e2e/capture.spec.ts`, `ui/e2e/capture-verify.spec.ts`); a new screen adds a case to both. The
   round doc carries a `## Mock sign-off` row and a `Mock coverage:` line (`check-round` R6).

## 6. Step 5 — The onboarding bundle

A capability ships **one bundle**; a meta test rejects an incomplete one (decision 25). Where the
owning membership surfaces are already built, the work is declaration, metadata and tests — no new
surface.

### 6.1 Registry entry — `ui/src/assistant/capabilities.ts`

| Field           | Content                                                                                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`            | Stable capability id; mirrored server-side                                                                                                                                                       |
| `label`         | Title Case officer-facing label                                                                                                                                                                  |
| `prePrompt`     | Registry-owned canonical opening message, never model-generated                                                                                                                                  |
| `aliases`       | Palette match strings (labels, verbs, nouns)                                                                                                                                                     |
| `purpose`       | One line, product vocabulary                                                                                                                                                                     |
| `rules`         | One-line rules/refusal summary for prompt metadata                                                                                                                                               |
| `tier`          | `read` / `low` / `high` (four-tier table, Q9; voice never confirms)                                                                                                                              |
| `applicability` | Pure predicate over route pattern, page context, wave, availability                                                                                                                              |
| `surfaceId`     | Owning surface, resolved through `surfaces.ts`                                                                                                                                                   |
| `wave`          | 1 / 2 / 3                                                                                                                                                                                        |
| `availability`  | Built / unavailable / placeholder                                                                                                                                                                |
| `intake`        | Optional: `kind: 'guided' \| 'none'`, steps, fields, validators, `toPrefill`, target                                                                                                             |
| `design`        | `businessQuestion`, `prejoined` (closed enum), `deterministic` (named code seams), `modelUse` (`none` \| `free-text` \| `extract`), `minimumLevel` (required unless `none`) — decision 28, AC-26 |

### 6.2 Wiring

1. **Server id mirror.** Add the id to `ASSISTANT_CAPABILITY_IDS` in `src/assistant/tools.ts` for
   **every** capability — not "where relevant" (decision 25). From R5 the server mirror also carries
   each capability's `prejoined` and `minimumLevel` (decision 28).
2. **Surfaces.** Map the surface id in `ui/src/assistant/surfaces.ts` to the real Fluent/shared
   component; no arbitrary HTML, JS or URLs (AC-8).
3. **Route descriptor.** Add the page to `ui/src/assistant/routes.ts` with `routePattern`, `section`,
   `label`, one-line purpose, `pageKind` and the authored reviewed `explanation` (one or two sentences
   from the purpose and built surfaces). It feeds the built-route navigation directory and the
   deterministic page explanation (decision 28, AC-26).
4. **Sidebar selector membership.** Add the curated rank to the decision-14 selector; the capability
   joins the route's declared curated capability set that `assistant_settings.sidebar_order` validates
   against in R4 (AC-25: declared state-conditional ids are accepted; unknown, out-of-set and duplicate
   ids are refused). The per-route override applies only to eligible entries over the curated default
   and never adds, hides or enables a capability; palette-only capabilities are not in the curated set.
   The page keeps the generic trio until its first capability, and placeholder/dev pages keep the
   placeholder trio.
5. **Page context.** When the capability is state-dependent, add or extend the `PageContextProvider`
   publisher with typed minimal context (ids, safe state enums and booleans only, no names or PII;
   StrictMode-idempotent; clears on unmount or path change); otherwise confirm route-only context and
   no state-dependent capability. Add the publisher test (§6.5 and §7).
6. **Prompt metadata and vocabulary.** Draft the one-line purpose, rules/refusal summary and any
   glossary terms in the same spec/PR; the server builds the prompt from registry metadata only, never
   the raw spec or the whole catalogue (decision 22).
7. **Spec amendment and tests** — the change-log line, AC or decision row and round mapping, plus
   the tests below and the module/doc test for anything the capability newly renders.

### 6.3 Guided flow checklist — `intake.kind: 'guided'`

- [ ] Required-only fields; optional fields stay in the owning surface (AC-23). Optional
      parsed/extracted fields travel only in the in-memory handoff, never as flow cards.
- [ ] 3-4 related fields per card, labels above Fluent controls.
- [ ] Each field references a real pure validator shared with the owning surface.
- [ ] `Continue` / `Back`, plus `Skip` only where the declaration allows it.
- [ ] A masked summary of the declared fields (contacts masked; the exemplar uses four rows).
- [ ] A typed, client-owned `Open <Surface>` action with status idle/pending/opened/failed and an
      inline retry on opener failure; the handoff is **in memory only** (never URL, location state or
      storage) and StrictMode-safe through a consumed token.
- [ ] `Cancel Flow` in the panel header clears the draft and leaves
      `Flow cancelled. Nothing was saved.`
- [ ] The block lifecycle runs `active` → `complete` with `cancelled` and `error` outcomes, and every
      block sits under a render error boundary (decision 20).
- [ ] The `proposal` block lifecycle runs `proposed` → `accepted` / `dismissed` with per-field
      edit/drop, `Use These Details` and `Discard`.
- [ ] Quick Paste is the deterministic default; model extraction runs only after per-paste consent.
- [ ] No step answer, draft or summary appears in any assistant request payload.
- [ ] Progress (`Step X of Y`) is derived from client state; no agent plan, reasoning or tool block.

### 6.4 Extraction contract, if the capability declares a source

Declare the source kind (pasted text), the **closed field map** (e.g. member number, first name,
other names, date of birth, gender, residence, phone, email, WhatsApp, guardian member number,
address line, joined on), the tokenisation rules for contacts and member numbers, the consent copy
naming the data processor (one of the two permitted places a processor name may appear; the other is
the R6 voice enablement consent), the client validators, the proposal block, and the schema version.
Absent fields stay blank; the model never invents a member number, guardian, contact value or date; a
multi-person paste is refused with a one-member-only refusal. The extraction invariants (AC-9, AC-23,
AC-24):

- The request carries `mode: 'extract'` with `selectedCapabilityId` for a capability that declares an
  extraction source, and paste-step `flowContext`; no history and no draft or step values.
- The server rejects raw contact and member-number patterns in every request.
- The closed output is only a refusal or `extract_member` — no directives or model-authored labels.
- A `proposed` audit row records the capability id, level and a member-free target, with no prompt or
  value.
- Pasted text is length-capped and consumes the per-officer, per-level budget; provider, level or
  budget failure disables the action or shows an inline notice while deterministic Quick Paste and
  manual entry remain.

### 6.5 Meta tests to add

- Capability `id` parity between `capabilities.ts` and `src/assistant/tools.ts`.
- Every descriptor route exists in the flattened real router (`ui/src/app/router.tsx`), and every
  built route has a descriptor.
- Every capability `surfaceId` resolves and every target route exists.
- Every `intake.field.key` exists in the owning surface's form type.
- Every validator reference resolves to a real export.
- Prompt metadata is complete for every capability, and the prompt contains no off-page or
  unavailable capability.
- Client and server applicability predicates do not drift.
- Every capability has a complete registry entry and appears in the decision-14 curated selector
  membership for its route(s) — or intentionally remains on the generic/placeholder trio, or is
  explicitly palette/registry-only (excluded from the curated set); the optional per-route override
  never adds, hides or enables.
- A state-dependent capability has a publisher test (typed minimal context, StrictMode-idempotent,
  cleared on unmount or path change); a route-only capability publishes nothing.
- Every capability has a complete `design` block; all 32 existing entries declare `modelUse: 'none'`
  (25 active, 7 named-unavailable intents); `modelUse: 'none'` declares no `minimumLevel`, and every
  model-using capability declares a valid `minimumLevel` (decision 28, AC-26).
- Every named `design.prejoined` source resolves (a descriptor field exists, a context field exists on
  that route's publisher type, a registry prompt source exists); every capability names at least one
  source; a route with no publisher declares `route-descriptor` only. Every named
  `design.deterministic` seam resolves to a real code export or test.
- Each built route's deterministic explanation equals its descriptor `explanation` copy, and
  `explain-page-actions` derives from the route's capability list.
- A `modelUse: 'none'` capability never appears in an R5 model request payload.

## 7. Step 6 — Tests, baselines, round doc

- **DOM zero-write tests.** A suggestion click, pre-prompt, palette match and `Open <Surface>`
  handoff issue no write request; a low/high capability opens the real owning dialog prefilled.
- **Zero-model-call assertions (decision 28, AC-26).** DOM tests assert no `/v1/assistant/chat`
  request for a palette match, pre-prompt, sidebar click, deterministic page explanation, guided flow,
  unavailable reply, typed confirmation, Quick Paste parse and contact guard. Prompt-builder tests
  assert the fixed pre-join order, only declared page-context fields, `displayLabel`/names/contacts/
  records excluded, no DB/API read during assembly, palette-first dispatch, and `modelUse: 'none'`
  never in a payload; server unit tests assert effective level = max(requested level, capability
  minimum), no cross-level escalation, and at most two candidate attempts (configurable down to one).
- **Flow tests.** Step advance and blocking with the owning validator's messages, `Back` / `Skip`,
  masked summary, draft cleared on close, and no flow value in any request payload.
- **Publisher tests.** A state-dependent capability's publisher publishes typed minimal context and
  clears it on unmount or path change; a route-only page publishes nothing and offers no
  state-dependent entry.
- **Contract and API tests.** Any new route carries Zod schemas, the OpenAPI snapshot and the
  conformance test; wire and extraction changes assert the tokenised request, raw-pattern rejection,
  the closed `ScrapedMemberDraft`, and `422 validation_error` for a bad field or id. A migration or
  schema change runs the PGlite test and `npm run smoke`.
- **Accessibility and layout.** Keyboard operation, `aria-live="polite"` for new assistant text only,
  Escape closing the topmost layer and returning focus, 360 px with no horizontal scroll, Title Case
  labels, and the palette/rail/`View more...` dialog states.
- **Baselines.** Shoot the changed screens with `npm run ui:capture` and run the asserting twin.
- **AC proof table.** Mark each AC claimed, supporting-only, or deferred with its round — never claim
  a deferred AC.
- **Round doc.** `Mock coverage:` and `Seats` lines, the tier, the worktree and branch, `## Cost ledger`
  rows (dispatches per finished task per seat class; tokens `unreported`; no percentage claim), and
  `Verbs this round needs:`. Commit, push, PR and merge each need the owner's verb.

## 8. Worked exemplar — member registration in R3

| Route                                     | Curated entries (ranks 1-6)                                                                                  | Behaviour                                                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `/members`                                | Find a Member, Add a New Member, Find by Contact                                                             | Read; guided flow; contact guard opens `FindByContactDialog` in memory                                          |
| `/members/:memberNo`                      | Verify / Revoke, Assign Shepherd, Add Subscription, Manage Contacts (4), Edit Member (5), Archive Member (6) | Verify explain-only in R3; Revoke/Archive open confirms; when slot 1 is present: 1-5 shown, 6 in `View more...` |
| `/members/new`, `/members/:memberNo/edit` | Help Complete This Form, Explain Guardian Requirement, Save and Open Member                                  | Explain the active `?step=`; never submit                                                                       |
| `/members/archived`                       | Find an Archived Member, Restore a Member, Explain Archive and Purge                                         | Restore opens the owning `ConfirmDialog`                                                                        |
| `/settings`                               | Change Date Format, Change Appearance, Sign Out                                                              | Preference controls only; sign-out via the account flow                                                         |

- **Add a New Member** is the required-only three-card flow: **Identity** (first name, other names,
  member number); **Personal** (date of birth, gender, place of residence — all required by the
  2026-12-19 create contract, decision 27); **Reach** (phone, email, WhatsApp, with `Skip Contacts`
  revealing the guardian picker and `Continue` blocked until a contact or guardian exists). The
  summary has four rows and masks contacts; `Open Member Form` hands off in memory to
  `MemberFormPage?step=review`. Quick Paste is the deterministic pre-step (labelled lines, a
  contact-card snippet or a one-member table): the parsed draft renders in the `proposal` block and
  prefills the flow draft across its steps on `Use These Details`, and optional parsed fields outside
  the required cards (e.g. address line, joined on) ride the in-memory handoff into the owning form's
  initial values.
- **`/members/:memberNo` selection.** The first slot follows the spec's precedence: Revoke when
  `verification === 'verified'` takes precedence; else Verify when `verification === 'unverified'`
  and `hasUnprovenContact` is true (an owned unproven contact exists and no confirmation); else
  omitted (no duplicate fallback). While `verification` is `null` (`hasUnprovenContact` false) the
  slot is omitted and joins when the record loads. When neither applies, slot 1 is omitted and the
  remaining five ranks — Assign Shepherd, Add Subscription, Manage Contacts, Edit Member, Archive
  Member — are all shown with no `View more...`. `notifications` is palette/registry-only, and the
  declared curated id set is the seven ids.
- **Required create fields.** Date of birth, gender and place of residence are required on create and
  in the flow; member import, `POST /v1/visitors` and USSD registration approval remain documented
  exceptions.
- **Log a Call** mounts `LogCallDialog` directly with `initial?: Partial<CallFormValues>` after
  resolving the current assignment; a member with no assignment is offered Assign Shepherd instead.
- **R5 extraction** uses the existing `/v1/assistant/chat` extraction mode (`extract_member` →
  `ScrapedMemberDraft`) after an explicit `Extract with the Model` action, a per-paste consent line
  naming the data processor, and client tokenisation (`[[phone-1]]`, `[[email-1]]`,
  `[[member-1]]`). The DPA/no-training/no-retention is signed before R5.
- **The lesson that carries to the next page:** the client-side rules — zero writes, owning-surface
  submit, contact guard, memory-only draft, tokenisation — are non-negotiable; the model is **not**
  over-restricted where intelligence adds value, so an extraction that helps the officer is built
  fully, inside the security, privacy and closed-schema boundary.

## 9. Paste-ready templates

### 9.1 Planning / page-capability dispatch — the R3 shape, reusable for any page

```text
You are the grill-flash seat for the <ROUND_NAME> round. Invoke `grill-me` (the wrapper that loads
`grilling`; or `grilling` where the harness exposes that name) before writing.

Context
- Repo: MemberRegistrations (React 19 + Fluent UI v9, Express + Postgres).
- Target: <FEATURE> in the page-aware officer assistant, on <PAGE_ROUTE> (<PAGE_LABEL>, <PAGE_KIND>).
- Round: <ROUND_ID> (docs-only | UI | API | migration), base <BASE_SHA>.
- Tier: <TIER>.

Settled — do not reopen
- Static capability declarations; Postgres holds settings/usage/audit only (decision 25).
- Palette-first; the model never writes; the owning surface submits (AC-6, AC-7, AC-24).
- Client-only draft; no flow answers/draft/summary to the model (AC-9, AC-23).
- Closed Fluent `UiDirective`/`AssistantBlock` registry; no package without §16 (AC-8).
- Feature flag off by default (AC-21).

Sources to read (read-only)
- documents/specs/member-registrations-assistant.md (decisions 14-28, AC-1..AC-26); the owning
  UI/API/member-record spec; documents/mock-claims/<set>.json;
  documents/specs/agent-workflow-harness-costs.md.
- ui/src/assistant/*; ui/src/app/router.tsx; the page under ui/src/pages/; this round's worktree only.

Task
1. Map the design tree: registry, surfaces, routes, page context, sidebar, palette, flow, model
   boundary (whichever the page touches).
2. Ask the WHOLE frontier in one numbered round, each question with a recommendation, its reason and
   its cost. Cover capability inventory and tiers; applicability; owning surfaces and the zero-write
   boundary; palette and contact guard; required-only flow fields and prefill seam; sidebar ranks and
   capacity; whether the model is needed; four-lever design declaration (business question, prejoined,
   deterministic seams, model use/minimum level); admin ranking; flags; affected mock states; AC proof
   and deferrals; R3-R6 staging; hard gates.

Output
- The seat line `Grill seat: grill-flash <provider/model> (<peak|off-peak>) - skill: grilling`.
- The tree map, then the numbered round. No files written; no implementation code.
```

### 9.2 Follow-up grill, when the owner changes direction

```text
You are the grill-flash seat for the <ROUND_NAME> follow-up. Invoke `grill-me` (the wrapper that
loads `grilling`; or `grilling` where the harness exposes that name) before writing.

The owner's instruction on <DATE>: "<VERBATIM>".
This opens a new round; it does not edit the first one.

Read: the amended spec sections, the first round's questions and answers, and the built surfaces the
instruction touches.

Task: re-pose only the frontier the instruction opens. For each affected capability/page answer:
1. What changes in the registry entry, applicability, owning surface or tier?
2. Does it change the client-side duty (zero write, tokenisation, memory-only draft)?
3. Does it move the model boundary — consent line, closed field map, DPA, single-shot rule?
4. Which signed mock states and baselines move, including hidden shared chrome?
5. Which AC or decision is amended, added or retired?
6. Which round (R3-R6) claims it, and which hard gate does it touch?

Recommendation + reason + cost per question. Record the owner's words in the spec change log.
```

### 9.3 Extraction-privacy grill

```text
You are the grill-flash seat for the <CAPABILITY> extraction boundary. Invoke `grill-me` (the wrapper
that loads `grilling`; or `grilling` where the harness exposes that name) before writing.

Context: <CAPABILITY> on <PAGE_ROUTE> wants model extraction from pasted text, through the existing
/v1/assistant/chat extraction mode, inside the closed `ScrapedMemberDraft` schema.

Settled: the model never writes, never invents identifiers, never sees flow answers/draft/summary;
client-side duties are adhered to without exception; the model is not restricted beyond security,
privacy and closed-schema rules (AC-9, AC-23, AC-24).

Ask, each with recommendation + reason + cost:
1. Which fields are in the closed map, and which are absent and stay blank?
2. Which values are tokenised client-side before the request, and how are they restored?
3. What consent copy names the data processor, where is it shown per paste, and what is the DPA
   status (does this round park until it is signed)?
4. What does the server reject (raw contacts, member numbers, multi-person pastes, off-scope keys),
   and what does the client validate and confirm before the flow starts?
5. How does deterministic Quick Paste remain the default and the no-model fallback, and what happens
   on provider, level or budget failure?
6. What is audited (`proposed`, capability id, level, member-free target), what is never logged, and
   which tests prove tokenisation, refusal, no write and no draft leakage?

Output the seat line, the map, then the numbered round. Read-only.
```
