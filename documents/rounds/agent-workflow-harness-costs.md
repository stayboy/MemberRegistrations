# Round - agent-workflow-harness-costs (interview on the VentureBeat action-count article; four-lever spec amendment)

|                        |                                                                                                                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | APPROVED - owner approved the amended text 2026-12-26 ("approve"); spec review `Spec: ACCEPT`, §10a protected-text review `ACCEPT`, docs gate PASS; awaiting owner git verbs; no implementation yet |
| Tier                   | 1 (docs-only behavioural spec and protected-governance amendment)                                                                                                                                   |
| Mode                   | `attended` (owner `interview` 2026-12-21; answered the four-lever grill round 2026-12-26: "Q5: agreed. more happened since spec. merge to main and refresh / all yes")                              |
| Base                   | `a2f61847` (`origin/main` fast-forwarded into `chore/interview-verb` on 2026-12-26 per the owner's "merge to main and refresh")                                                                     |
| Review rounds          | 2 (spec review REWORK then confirmation `Spec: ACCEPT`; §10a protected-text review `ACCEPT`)                                                                                                        |
| Gate runs in parent    | 3 (docs profile 4/4 after the final status/hash note; final signature below)                                                                                                                        |
| Spec                   | `documents/specs/agent-workflow-harness-costs.md` (rationale, vocabulary, provenance) and `documents/specs/member-registrations-assistant.md` (decision 28, AC-26 and amendments)                   |
| Workers                | `single` (parent for non-protected docs; `protected-writer` seat for the three protected docs)                                                                                                      |
| Implementer            | parent ollama-cloud/deepseek-v4.1-flash:1214 (spec amendment, draft refresh, round doc); worker ollama-cloud/deepseek-v4.1-flash:1017 (protected docs via protected-writer)                         |
| Verbs this round needs | `commit, push, pr, merge` (owner's `Merge` 2026-12-26 authorises the whole chain on uncommitted work per `.github/merge-policy.md`)                                                                 |
| Worktree / branch      | `C:/Users/skwar/AppData/Local/Temp/opencode/wt-interview` / `chore/interview-verb`                                                                                                                  |
| Deviations             | see `## Deviations` (refreshed inventory, migration number, superseded earlier re-poses, fast-forward to `main`)                                                                                    |

`git-seat-budget: 4` (one `merge` chain brief; reserve for a rung fallback; within the 12-brief default).

## Plan

**Goal.** Capture the owner-invoked `interview` on the VentureBeat article "How to cut AI agent costs
without switching models or renegotiating contracts" (Nilay Dhamsania, Dec 20, 2026; full text
pasted by the owner 2026-12-21) as a draft spec, record the four-lever grill round and answers,
and land the accepted rules in their owning documents **before any implementation**.

**Scope (docs / governance only; zero product code).**

- `documents/specs/agent-workflow-harness-costs.md` - rationale, vocabulary and provenance
  (article terms governing; Writer "Harness Effect" study demoted to Further Notes; every figure a
  published-rate illustration, not a measurement of this repo).
- `documents/specs/member-registrations-assistant.md` - decision 28 and AC-26; amendments to AC-9,
  AC-10, AC-11, AC-14, AC-24; decisions 16, 22-25; R4/R5 delivery rows; Testing Decisions; Out of
  Scope; R4 migration `0053_assistant`.
- `.opencode/skills/assistant-workflow-onboarding/SKILL.md` (protected) - four-lever declaration,
  onboarding prompt questions, question bank, registry fields, meta tests, deterministic DOM tests,
  current reviewer ranking line.
- `documents/rounds/README.md` (protected) - `## Cost ledger` template section, six fields,
  denominator table, three-round baseline, no-percentage rule.
- `AGENTS.md` (protected) - §10 pointer to the round-doc ledger.
- `documents/agents/protected-doc-reviews.json` - §10a review records for the three protected files.
- `documents/rounds/agent-workflow-harness-costs.md` - this round doc.

**Acceptance criteria.**

1. Provenance and vocabulary are recorded in `agent-workflow-harness-costs.md` with the article
   identified and the study background demoted; no rule lives only in the rationale file.
2. The assistant spec carries decision 28 and AC-26 with the refreshed inventory (32 capability
   entries - 25 active and 7 named-unavailable intents - and 38 route descriptors) and
   `0053_assistant`; no AC states a percentage saving.
3. The three protected documents are edited by the `protected-writer` seat, reviewed on the exact
   bytes by `reviewer-pro` (`ollama-cloud/mistral-large-4`, both-window lead), and recorded in
   `documents/agents/protected-doc-reviews.json`; protected-doc guard passes.
4. The independent `reviewer-pro` spec review records reviewed sha256 and verdict; findings are
   applied (or dispositioned) before the owner's approval.
5. The owner explicitly approves the amended text; no implementation code and no commit, push, PR
   or merge happens without the owner's separate verb.

## Seats

| Seat                          | Picked (local) | Window    | Class              | Candidate probed                                                  | Basis                                                                                                                                                 |
| ----------------------------- | -------------- | --------- | ------------------ | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reviewer-pro` probe          | 2026-12-26     | off-peak  | `reviewer-pro`     | `ollama-cloud/mistral-large-4` — PROBE_OK                         | Both-window lead per AGENTS §10a (owner, 2026-12-25); first candidate.                                                                                |
| `protected-writer` probe      | 2026-12-26     | off-peak  | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` — PROBE_OK                | Off-peak first serving per seats.json (Saturday); first candidate.                                                                                    |
| `protected-writer` README     | 2026-12-26     | off-peak  | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` — completed               | One dispatch for `documents/rounds/README.md`; Prettier clean; diff limited to two inserts.                                                           |
| `protected-writer` AGENTS     | 2026-12-26     | off-peak  | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` — completed               | One dispatch for `AGENTS.md`; Prettier unchanged; one bullet inserted.                                                                                |
| `protected-writer` onboarding | 2026-12-26     | off-peak  | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` — completed               | One dispatch for `.opencode/skills/assistant-workflow-onboarding/SKILL.md`; Prettier clean.                                                           |
| `reviewer-pro` spec review    | 2026-12-26     | off-peak  | `reviewer-pro`     | `ollama-cloud/mistral-large-4` — REWORK, then ACCEPT              | Independent §2 spec review; P1 migration number fixed, P3s dispositioned; confirmation ACCEPT.                                                        |
| `reviewer-pro` §10a review    | 2026-12-26     | off-peak  | `reviewer-pro`     | `ollama-cloud/mistral-large-4` — ACCEPT (3 files)                 | Exact-bytes §10a review; zero P1/P2; three P3 notes deferred to the next protected touching.                                                          |
| `git-executor` rung 1         | 2026-12-26     | unclocked | `git-executor`     | `opencode/deepseek-v4.1-flash-free` — failed-limit                | Free usage limit reached before any command; rung 2 fallback serves the same merge-chain brief.                                                       |
| `git-executor` rung 2         | 2026-12-26     | unclocked | `git-executor`     | `ollama-cloud/mimo-v2.6-flash` — FALLBACK shell-permission-denied | Rung 1 unavailable (free usage limit); rung 2's read-only probes were rejected twice (retried once), so the parent executes per the round actor rule. |

## Grill

Two earlier re-poses (the harness-study draft and the article draft) were superseded when the
owner asked for the four design levers to be explicit adoption and design-review criteria for every
page business workflow. The final round, as written by the seat, follows.

---

## What the four levers become

One declaration per page business workflow — one capability entry in the registry — carrying five fields: **business question** (the officer’s question, in officer words), **pre-joined** (closed list of pre-join sources), **deterministic** (closed list of named code seams), **model use** (`none | free-text | extract`), and **minimum level** when not `none`. All 32 existing entries are declared now with `modelUse: 'none'` — truthful for R3 — so the current inventory is the worked example. Admission is blocked mechanically for missing/invalid declarations and human-judged at the onboarding grill for business-question grain and code-before-model choices.

The round also confirms in the tree: the registry holds 32 capability entries (25 active, 7 unavailable, all wave 1, all deterministic in R3); 36 route descriptors; R4 has not landed and `0046` is already `0046_notification_defaults_sms_max_segments`, so the assistant migration is `0047+`.

---

❓ **Q1** - **Adoption unit and where the four-lever declaration lives** _(new)_: what is "a page business workflow", and where is its four-lever declaration recorded?

➡️ **Recommend: the unit is one capability entry in `ui/src/assistant/capabilities.ts` projected onto one page/route.** Add a `design` block to `AssistantCapability` with five fields: `businessQuestion` (one officer question, in officer words), `prejoined` (closed list of pre-join sources, Q7/Q9), `deterministic` (closed list of named code seams, Q10), `modelUse: 'none' | 'free-text' | 'extract'`, and `minimumLevel?: 'quick' | 'thoughtful' | 'deep'` (required when `modelUse` is not `none`). It lives in the single registry the sidebar, palette, prompt metadata and meta tests already consume; the R5 server mirror carries `prejoined` and `minimumLevel`. Declare all 32 existing entries **now** with `modelUse: 'none'` — truthful for R3 — so the current inventory is the worked example. _Reason:_ one declaration in one file cannot drift from the capability it describes; a separate dossier would. _Cost:_ 32 entries edited (mechanical for the 25 active, one field for each unavailable intent), plus meta-test updates.

❓ **Q2** - **The four-lever review gate — who reviews and what blocks admission** _(new)_: a declaration is only a criterion if something refuses an incomplete or failing one.

➡️ **Recommend: the declaration is part of the onboarding bundle and is tested mechanically where shape allows.** Admission is blocked by: a missing or shape-invalid declaration (meta test); a `prejoined` source that resolves to nothing on that route's descriptor, publisher type or registry scope (meta test); a `deterministic` seam naming no real code export or test (meta test); `modelUse ≠ none` with no `minimumLevel` (meta test); and, by judgement at the onboarding grill and spec review, a `businessQuestion` phrased as an API resource or verb, or a routine step declared model-use that could be code. The parent drafts; the owner approves the spec; the independent spec review checks the declaration; the round review checks the AC proof; mock parity applies only if pixels move. _Reason:_ mechanical checks for what a test can see, human judgement for what it cannot. _Cost:_ one more pass in every onboarding grill and spec review; `deterministic` seam names are declarations a reviewer must trust until R5 tests exercise them.

❓ **Q3** - **The article's three rollout questions as gates, in our unit** _(new, amended)_: "billable actions per typical request — measured by whom", "cost at 3× volume and 2× actions/request", "who owns the count post-live and gets alerted on drift".

➡️ **Recommend: adopt all three, scoped to rollout rather than admission.** (i) **Actions per answered turn = 1 + candidate attempts**, counted per capability from the R4 `actions` counter and the proposal audit; the **parent** is the measurer and reconciles the counter against the provider invoice for the first billing cycle. (ii) The **R5 plan carries one arithmetic line** — expected actions per answered turn, answered turns per completed workflow, monthly volume, and cost at 3× volume and 2× actions — written before the daily caps are chosen, the way the git-seat-budget line is written at round open. (iii) **Post-live owner**: the round that ships a model-using capability names its action-count owner and drift path in the round doc (ledger review at round close); an automated drift alert goes to the backlog. Deterministic capabilities (`modelUse: 'none'`, zero actions) are admitted without these three. _Reason:_ the article's questions are about rollout, and our 25 active capabilities spend zero actions today. _Cost:_ every R5 rollout round carries a line and a named owner; drift between review points is caught late.

❓ **Q4** - **Lever 1 admission test — business-question grain** _(new)_: what makes a capability a business-question tool rather than an API fragment?

➡️ **Recommend: the test is "one capability answers one officer question in one action."** It passes when (a) its label, aliases and pre-prompt read as the officer's phrase, (b) it names an intent, not an endpoint or resource field, and (c) it needs at most one officer turn and at most one model call; fragments merge at the capability or through pre-join. _Reason:_ this is the article's fragmentation lever, and no test can judge wording. _Cost:_ one human judgement per onboarding; borderline cases will be argued once each.

❓ **Q5** - **Lever 1 applied to the R3 inventory** _(new)_: which existing entries pass, which are borderline, and does any merge or split?

➡️ **Recommend: all 25 active entries pass the grain test** — find-member, find-by-contact, add-member, log-a-call, verify-membership, revoke-verification, assign-shepherd, manage-contacts, edit-member, archive-member, restore-member, member-notifications, the form trio, the archived trio, the settings trio — and the placeholder and unavailable intents are outside the test (they answer "not built yet" in one action). **Three are borderline; keep all three for now:** `add-subscription` (explain/navigate placeholder until the Welfare tab surface exists — revisit when it is built); `what-is-this-page` versus `explain-page-actions` (two questions, "what is this page" and "what can I do here"; merging them changes the generic trio's copy on every built route, which moves signed mock pixels); `save-and-open-member` versus `help-complete-form` (distinct questions; revisit after Q11). No merges now. _Reason:_ the grain test is forward-looking, and merging for naming would cost a mock re-cut for no action saving. _Cost:_ two overlapping generic entries persist, and "no merge" is a recorded disposition rather than a silence.

❓ **Q6** - **What "chatty" looks like here, sub-questions, and officer-language aliases** _(new)_: the article's chatty agent has five actions; ours is single-shot.

➡️ **Recommend: define chatty in our design as any of six observable cases** — a model call where a deterministic answer exists; the model asking for data the page context already carries; a clarification round-trip where a closed `choice` in the same response would do; one officer intent split across two capabilities (two turns, two actions); vague aliases causing palette misses on routine asks; candidate attempts above one. A capability may ask sub-questions only as deterministic flow steps or a closed `choice` inside the single response — never a second model call. Aliases, labels and pre-prompts are written in officer language; API nouns are refused. _Reason:_ a checklist with observable cases is what a reviewer can apply. _Cost:_ one more review list per capability; some existing aliases will be reworded, which is copy-only unless a signed state draws them.

❓ **Q7** - **Lever 2 — the exact pre-join list for the prompt** _(new)_: what must the R5 prompt builder assemble for a page workflow, in what order?

➡️ **Recommend: a fixed order** — (1) fixed system instruction; (2) the route descriptor (section, label, purpose, pageKind); (3) the route's capability catalog (id, label, purpose, one-line rules; workflow-scoped to the selected capability when one is selected, plus a short page description); (4) compact built-route navigation directory; (5) vocabulary terms the rules use; (6) the **typed page-context projection — only the fields this capability declared**, which on `/members/:memberNo` means `memberNo`, `verification`, `archived`, `hasUnprovenContact`, `confirmed`, and **explicitly excludes `displayLabel`** (it may be a name; AC-9 forbids member names); (7) selected capability and `flowContext` metadata (ids and labels, no answers); (8) bounded history (last three, workflow-filtered); (9) in extract mode only, the tokenised paste and closed field map in the untrusted envelope. _Reason:_ this is decisions 22–24 made inspectable per capability, and it closes a real leak (`displayLabel`) before R5 is built. _Cost:_ the prompt-builder contract test must assert both the list and the exclusion; every new context field needs a declaration before it can be sent.

❓ **Q8** - **Lever 2 — no duplicate reads, staleness, and the over-join limit** _(new)_: where pre-join stops, and what stays lazy.

➡️ **Recommend: the prompt builder joins only what the client already published plus static registry metadata — it issues no database or API read of its own.** Lazy/client-side after the model: gateway reads (member search via palette), member search results, contact values (contact guard and tokenisation), owning-surface data, the in-memory handoff, form state. Staleness: the page context is the page's live state; a stale id is rejected by the allowed-set check, and the owning surface remains authoritative on submit — the assistant caches nothing. **Never pre-join**: the full registry, off-route capabilities, the raw spec, member names or contacts or records, drafts or form state, or the alias list. _Reason:_ assembly happens in code at the integration layer, not in the model, and privacy fences stay intact. _Cost:_ a page with no context publisher gets a route-only prompt (explain/navigate only) until its publisher exists.

❓ **Q9** - **Lever 2 as a machine-checked contract: the onboarding bundle is the pre-join contract** _(new)_: how is "pre-joined" proven rather than asserted?

➡️ **Recommend: `prejoined` is a closed list of sources** — `route-descriptor`, `page-context:<field>`, `capability-catalog`, `navigation-directory`, `vocabulary`, `selected-capability`, `history`, `extract-envelope` — and the meta tests check that every named source resolves (a descriptor field exists, a context field exists on that route's publisher type, a registry scope exists), that every capability names at least one source, and that a route with no publisher declares `route-descriptor` only. The onboarding bundle's **route descriptor, page-context publisher and prompt metadata** are the contract. _Reason:_ pre-join is otherwise prose; a closed enum makes it testable. _Cost:_ the publisher's type must be exported for the meta test; the bundle grows three checks.

❓ **Q10** - **Lever 3 — the deterministic-first classification rule** _(new)_: what runs in code before any model call, and what may call the model?

➡️ **Recommend: MUST be deterministic** — palette matching and registry pre-prompt/sidebar click; page explanation (`what-is-this-page`, `explain-page-actions`); `find-related-page` and all navigation; guided flow steps, validation, summary and handoff; the Quick Paste parser; owning-surface opens; typed confirmations; unavailable/placeholder replies; contact guard and tokenisation; the candidate-attempt cap. **MAY call the model** — unmatched free text; an ambiguity clarification as a closed `choice` in the same response; "why/rule" questions beyond the descriptor's copy; consented extraction (`mode: 'extract'`); a workflow-scoped free-text question. _Reason:_ it turns the article's deterministic-step lever into a list a review can check. _Cost:_ some rule questions that could be authored copy will still cost an action — accepted until the ledger says otherwise.

❓ **Q11** - **Lever 3 — the deterministic page explanation** _(new)_: R3 already explains pages without a model; R5 must not move it onto the model, and the copy should be reviewed text.

➡️ **Recommend: extend each route descriptor with an authored `explanation`** (one or two sentences of reviewed copy, written from the descriptor's `purpose` and the built surfaces) for the 36 descriptors, and derive `explain-page-actions` from the route's capability list. Both generic explain capabilities stay zero-action at R5; the model is reserved for free-text "why/rule" questions. Re-cut only signed states that actually draw the explanation text (check the baselines first — the explanation may not currently be painted in any signed state). _Reason:_ removes an action from the most common explain request with no quality risk for the "what" half. _Cost:_ 36 copy entries in the route registry, the R5 server mirror needs the explanation copy, and one or more baselines may need re-cutting if the text is drawn.

❓ **Q12** - **Lever 3 — how tests prove zero model calls** _(new, amended)_: what evidence shows a deterministic path never reaches the provider?

➡️ **Recommend: DOM tests assert no `/v1/assistant/chat` request for a palette match, a pre-prompt, a sidebar click, the deterministic explanation, guided flows, unavailable replies and the contact guard; one meta test asserts each built route's deterministic explanation equals its descriptor copy; the R5 prompt-builder test asserts palette-first dispatch and that a `modelUse: 'none'` capability never appears in a request payload.** _Reason:_ external behaviour, offline, deterministic without a live model. _Cost:_ a handful of DOM assertions and one meta test; the R5 test sits inside R5's existing contract tests.

❓ **Q13** - **Lever 4 — effective level and the criteria that assign it** _(new)_: how does a capability's declared minimum interact with the admin's default level?

➡️ **Recommend: effective level = the higher of the admin default and the capability's declared minimum**; effort stays the per-level admin setting (a capability does not set effort); capabilities with `modelUse: 'none'` declare no level. Criteria: **Quick** — free-text whose answer is a short registry-grounded explain or navigate on one capability; **Thoughtful** — disambiguation among the route's allowed capabilities, or a rule "why" answer using bounded history; **Deep** — consented extraction from a messy paste, or multi-field proposal mapping. Seed guidance for the admin: default level **Quick**. _Reason:_ this is the article's reasoning reserve in machinery that already exists, and it changes no ranking. _Cost:_ the R5 server mirror must carry `minimumLevel`; the seed guidance is not enforced, so an admin can still set any default.

❓ **Q14** - **Lever 4 — escalation, the cost of a cheap level, and admin visibility** _(new)_: does a failed cheap attempt escalate, and how is "cheap per action" not mistaken for "cheap per answer"?

➡️ **Recommend: no automatic cross-level escalation.** The candidate pass stays inside the chosen level and is capped at two attempts (Q19); escalation happens only when the officer picks a higher level or answers a closed choice in the same action. Compare levels **per completed workflow** — actions including attempts divided by answered turns that produced a validated proposal — not per action price; a Quick request that degrades to the palette is spend with no completion, and the arithmetic line (Q3) shows it. The **R4 Admin page lists each model-capable capability's declared minimum level** as read-only text, inside the re-cut of mocks 09/10 that R4 already schedules; `modelUse: 'none'` capabilities are omitted. _Reason:_ an automatic escalation is a hidden second bill; visibility costs no new control and no extra mock re-cut. _Cost:_ the R4 Admin page grows a read-only list and one server column; a three-candidate level still needs the attempt cap to stay cheap.

❓ **Q15** - **Effectiveness criteria for a page-workflow assistant, and how each is judged** _(new)_: what makes a workflow "effective", at onboarding, round review and go-live?

➡️ **Recommend: a short table, split by how it is judged.** Offline-testable: deterministic share (capabilities with `modelUse: 'none'` on the route — meta test); pre-join resolution (meta test); zero-model-call paths (DOM tests); actions per answered turn recorded (counter contract test, R5); minimum-level resolution (server unit test, R5); no-write and owning-surface submit (DOM tests); accessibility (DOM/Playwright/axe). Human judgement: business-question grain (onboarding grill); palette coverage (no counter — no analytics by design); cost sensitivity at 3×/2× (the R5 plan arithmetic line); post-live owner named (round doc). Partial: task completion approximated by validated-proposal audit rows per capability. **No AC states a percentage.** _Reason:_ separates what a reviewer can see from what the owner must judge. _Cost:_ palette coverage and drift remain unmeasured between reviews (AC-18 does not record palette actions).

❓ **Q16** - **Onboarding and design-review mechanics — the exact amendments** _(new)_: what changes in the procedure so a new page workflow cannot skip the four levers?

➡️ **Recommend: amend the protected onboarding skill.** Step 1's page-onboarding prompt gains four questions (business question; data routinely needed together; steps that must run in code; may this capability call a model, and at what minimum level). The §3.3 question bank gains the same four under a four-lever heading. §6.1's registry table gains `businessQuestion`, `prejoined`, `deterministic`, `modelUse`, `minimumLevel`. §6.5's meta tests gain the Q2/Q9 declaration and pre-join resolution checks. §7 gains the zero-model-call DOM assertions (Q12). A new page workflow submits the complete declaration with its bundle; the evidence is meta tests, DOM tests, mock/baseline parity, and the R5 prompt-builder contract. _Reason:_ the onboarding skill is the procedure every new workflow follows, so the gate belongs there, not in this spec. _Cost:_ a protected-document edit and review, four extra onboarding questions per capability, and the registry edit of Q1.

❓ **Q17** - **Spec ownership and provenance** _(carried, amended)_: where each rule lives now that the levers are explicit criteria.

➡️ **Recommend: this file stays the rationale, vocabulary and provenance record; every rule goes to its owner** — the four-lever declaration, effective level, deterministic explanation, action counter and attempts cap into `member-registrations-assistant.md` (decision 28 + AC-26); the declaration checklist and meta tests into the onboarding skill; the ledger into `documents/rounds/README.md` with one pointer in `AGENTS.md` §10; fence numbers stay in `orchestrator-policy.md`. Provenance: cite the article by author, title, publisher and date; record that the text came from the owner's paste on 2026-12-21 (the URL does not fetch); mark every figure as the article's published-rate illustration; a claim attributed to the article carries its quote. _Reason:_ one owner per rule; the seven-step narrative becomes a delta list. _Cost:_ three protected reviews now, and the Solution reads less like a plan.

❓ **Q18** - **Measurement seam, unit, denominator, tokens, baseline, durability** _(carried, amended)_: the ledger that proves a workflow's action count.

➡️ **Recommend: product unit = actions per answered turn (1 + attempts), counted per capability; seats = dispatches per finished task per class** (grill: round delivered with a whole frontier; worker: diff accepted or findings answered; reviewer: verdict issued, a REWORK counting as finished work; git-executor: verb verified; publish: stack healthy; parent: round accepted). **Tokens stay `unreported`; no fabricated figures.** Ledger lives as `## Cost ledger` in the round doc, one row per dispatch, six fields (seat class, model, outcome incl. `failed-limit`, wall-clock if known, tokens or `unreported`, skills loaded), shape-checked by `check-round` R10; the first three ledger rounds are baseline; **no AC states a percentage**; no new durable file — git history is the copy. _Reason:_ the article's unit is countable where the study's was not; round docs plus history need no new governance. _Cost:_ every round doc grows by 5–10 rows; the baseline needs a git archaeology pass.

❓ **Q19** - **Fences** _(carried, amended)_: existing family, one new cap, and the brief-count framing.

➡️ **Recommend: keep the existing family unchanged** (probe once per day, two test re-runs then park, one candidate pass then palette, per-officer/per-level Postgres budgets, paste cap). **Add one fence: at most two candidate attempts per request, configurable down to one** — a priced fence (each attempt is a billable action), the one exception to the baseline rule (Q18). Add one sentence: **cancelling a request stops the wait, not the action.** Keep the 12-brief cap labelled a **consent fence, not a cost model**; the ledger rows are the measure. _Reason:_ the third attempt is where a provider hiccup triples one request's bill, and an officer cancelling should not be told the action was saved. _Cost:_ an outage a third candidate would have absorbed now degrades to the palette; the cap needs an AC and a test.

❓ **Q20** - **Cache-shape and the study-only items** _(amended)_: what survives of the Writer material.

➡️ **Recommend: drop cache-shape from the Solution.** Keep one Further Notes line: caching reduces tokens inside an action, not the number of actions, and matters only if the pinned R5 provider bills tokens and advertises caching; the prefix-equality test exists only if caching is claimed. Drop tokenmaxxing, CPM, harness leverage, observation masking and capped summary as governing terms — keep them as labelled study background in Further Notes or cut them. Seat-side delegation and suspend rules are existing practice and are not restated here. _Reason:_ orthogonal to action billing, and keeping them invites a second frame. _Cost:_ one fewer mechanism; if the provider does bill tokens, only the note remains.

❓ **Q21** - **Vocabulary** _(carried)_: which terms govern, and who sees them.

➡️ **Recommend: article terms enter durable specs** — billable action, action count, chatty, metered pricing, business-question tool, pre-joined data, deterministic step, reasoning reserve. **Study terms are demoted** to Further Notes. **"Billable action" is never applied to a seat dispatch** (not vendor-metered; say "dispatch" or "action" for seats only in the ledger's own column). **Officer-facing copy gets none of these terms**, and the article's figures are published-rate illustrations, not measurements. _Reason:_ two vocabularies for one bill is how a spec drifts, and a free dispatch called billable would be false. _Cost:_ a reviewer pass to trim, and the seat side loses the vocabulary it borrowed.

❓ **Q22** - **Staging and hard gates** _(carried, amended)_: what lands now, what rides R4, what waits for R5, and which documents are gated.

➡️ **Recommend: now (docs)** — this spec's rewrite, the assistant spec amendment (decision 28 + AC-26, and correcting the R4 row's migration number to `0047+`, since `0046` is taken), the onboarding skill amendment (Q16), the round-doc ledger section, the `AGENTS.md` §10 pointer. **R4** — the `actions` counter in the `0047+` migration, and the read-only declared-minimum list on the Admin page inside the re-cut of mocks 09/10 that R4 already schedules. **R5** — deterministic page explanation, minimum-level resolution, attempts cap ≤ 2, the four-lever declaration consumed by the prompt builder, prefix equality only if caching is claimed. **Deferred** — drift alerts, invoice-reconciliation automation, per-run token attribution, palette analytics, any percentage AC. **Hard gates**: `documents/rounds/README.md`, `AGENTS.md` §10 and `.opencode/skills/assistant-workflow-onboarding/SKILL.md` (protected: `protected-writer`, reviewer review, hash re-record in one commit); `member-registrations-assistant.md` (behavioural: independent spec review plus owner approval); R4's migration is already a named hard gate, and the `actions` counter rides inside it. `orchestrator-policy.md` is untouched because no brief-cap number changes; the `.github/merge-policy.md` `interview` row is accepted and not reopened. _Reason:_ R4 has not landed, so one column is a design decision now and a migration later; naming the protected set up front keeps the round from parking on a surprise. _Cost:_ three protected reviews with hashes, a small R4 brief growth, and an R4 mock re-cut already budgeted.

---

Grill seat: grill-flash opencode/deepseek-v4.1-flash-free (off-peak) - skill: grilling

---

## Owner answers (2026-12-26)

Owner message verbatim:

> Q5: agreed. more happened since spec. merge to main and refresh
> all yes

All Q1-Q22 recommendations are accepted; Q5 (the R3 inventory grain test — all 25 active entries pass,
three recorded borderline cases kept with no merge) is agreed explicitly. The refresh against merged
`main` (`a2f61847`) recorded the current inventory as 32 capability entries (25 active, 7
named-unavailable intents) and 38 route descriptors, and moved the R4 migration number to
`0053_assistant` (corrected after the spec review's P1: the first refresh mis-read `0049` as the
latest migration; `0050` and `0051` have landed and `0052` is reserved by the verified-anonymous
spec). The migration and count refreshes are applied in the amendment and recorded in
`## Deviations`.

## Mock sign-off

`n/a - no user-visible surface` (docs and governance only; no UI or copy change).

## Mock parity

`n/a - no mock` (docs and governance only; no signed state moves).

## Verification

gate-run 2026-12-26T06:59:03.076Z profile=docs steps=4/4 lines=4 bytes=749

- `node scripts/verify.mjs docs` PASS 4/4 (`skill`, `check-round`, `format`, `meta`) after the
  review fixes; `meta` includes `tests/meta/protected-doc-review.test.ts` (protected-doc guard).
- Protected docs (`AGENTS.md`, `documents/rounds/README.md`,
  `.opencode/skills/assistant-workflow-onboarding/SKILL.md`) are Prettier-clean; §10a ACCEPT
  recorded and their normalized hashes re-pinned in `documents/agents/protected-doc-reviews.json`.
- `scripts/check-round.mjs` PASS on this round doc; `check-round` R10 itself is not yet present and
  is scheduled for R4 (recorded in `documents/rounds/README.md`).

## Git writes

| Brief | Actor                 | Verb    | Variant                                          | Reason                                                                                                                                                                                                                                                                                                                                                                               |
| ----- | --------------------- | ------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | `git-executor rung 1` | `merge` | `checks: chain`                                  | Attempted for the owner's "Merge" (2026-12-26) on uncommitted work; the rung returned `Free usage limit reached` (FALLBACK) before any command; no commit, push, PR or merge happened and the tree stayed at `729d4adf4bd62e165fb5da37ff50fe118fa23c62`.                                                                                                                             |
| 2     | `git-executor rung 2` | `merge` | `ollama-cloud/mimo-v2.6-flash` — `checks: chain` | Attempted; rung 1 unavailable (free usage limit, fallbackReason); rung 2 returned `FALLBACK: shell-permission-denied` on read-only probes, retried once with the identical command and also rejected; no command ran and the tree stayed at `729d4adf4bd62e165fb5da37ff50fe118fa23c62`.                                                                                              |
| 3     | `parent`              | `merge` | `checks: chain`                                  | Both git-executor rungs unavailable today (rung 1 free usage limit before any command; rung 2 shell-permission-denied twice); parent executes the owner's "Merge" (2026-12-26) chain per the round actor rule: commit the seven changed/new docs, push `chore/interview-verb`, open PR against `main`, wait for `verify`/`ui`/`ui-e2e`, squash merge and delete branch, pull `main`. |

## Acceptance

**ACCEPTED** by the owner on 2026-12-26 ("approve") after the independent `reviewer-pro` spec
review (`Spec: ACCEPT`) and the §10a protected-text reviews (`ACCEPT`). Acceptance criteria 1-4 are
met by the amended specs, protected docs, record entries and docs gate; criterion 5's git chain
(`commit`, `push`, `pr`, `merge`) was authorised by the owner's "Merge" on 2026-12-26; rung 1
returned `Free usage limit reached` before any command and rung 2 serves the same brief. Docs-only
round: no implementation code written.

## Review

**Independent spec review (`reviewer-pro`, `ollama-cloud/mistral-large-4`, 2026-12-26):** `Spec: REWORK`
on one P1 and two P3s, all accepted and applied:

- **P1 (fixed):** the "refreshed" migration number was wrong against the tree. `src/db/migrations.ts`
  already holds `0050_occurrence_media_engine` and `0051_verified_anonymous_access`, and the
  verified-anonymous spec reserves `0052_occurrence_access_code_hint`, so the assistant migration is
  **`0053_assistant`** (re-check at R4 open). Corrected across the assistant spec (status, change
  log, R4 row, decision 16, decision 28), the rationale spec and this round doc.
- **P3 (fixed):** Testing Decisions now says the `check-round` R10 meta test checks the ledger shape
  "once the guard lands in R4", matching `documents/rounds/README.md`.
- **P3 (fixed):** the `## Seats` table is filled at round open (above).

The reviewer verified the 32/25/7 capability counts and 38 route descriptors against the tree,
confirmed R4/R5 have not landed, found no AC-26/AC-9/AC-10/AC-11/AC-14/AC-24/decision 28
contradiction, no percentage-saving claim, no automatic escalation and no rule left only in prose.
**Confirmation pass: `Spec: ACCEPT` 2026-12-26**, no remaining findings; the reviewer recomputed
the accepted bytes (`member-registrations-assistant.md` full-file at ACCEPT
`60b85d16962e8a2dca47f8f18587e0f3cf779e2d31718724adf0d924bc66fcd9`, from the `## Problem Statement`
heading to end `ccd23466d35faa6d7b10ac7290966c1910681719e56bf0458e28be18576671e3`;
`agent-workflow-harness-costs.md` full-file at ACCEPT `67eabf4153b70ea7a7146a5929917edf72f6842993389cf046770efb6cc62003`)
and confirmed the three §10a record hashes recompute against the current protected bytes. Owner
approval of the amended text remains the separate explicit next step.

**§10a protected-text review (`reviewer-pro`, `ollama-cloud/mistral-large-4`, 2026-12-26):**
**ACCEPT** on the exact working-tree bytes of `AGENTS.md`
(`ab8aee6b29cd11124dfe44c6ba236a78656601fb04c4791e7e29936118587647`),
`documents/rounds/README.md` (`7c36039fbfcf3695d6bdd930ae2640d391aff8120f574725fd22459db682ace2`)
and `.opencode/skills/assistant-workflow-onboarding/SKILL.md`
(`3e0b14b720effb28e4e39007374bd99a040b572a78cf6c8a41126b762bd9123b`); zero P1/P2. The three P3
reconciliation notes (README denominator class for probe/protected-writer rows; "R4" wording vs
`check-round` rule id; skill count-mirror clause) are deferred to the next protected touching and
recorded in the record `reason`s. Record entries appended to
`documents/agents/protected-doc-reviews.json`.

## Deviations

- The seat's final round measured 32 entries (25 active, 7 unavailable) and 36 route descriptors;
  after the owner's "more happened since spec. merge to main and refresh" and the fast-forward of
  `chore/interview-verb` to `origin/main` `a2f61847`, the refreshed tree has 32 capability entries
  (25 active, 7 named-unavailable) and **38** route descriptors. The latest applied migration is
  `0051_verified_anonymous_access`; `0052_occurrence_access_code_hint` is reserved by the
  verified-anonymous spec, so the assistant migration is **`0053_assistant`** (not the seat's
  `0047+`; the first refresh mis-read `0049` as latest and was corrected on the spec review's P1).
  Counts and migration number are applied as refreshed facts; the seat's round is reproduced
  unedited above.
- Two earlier grill re-poses were superseded by the owner's request for an explicit four-lever
  adoption standard; only the final round as written by the seat is reproduced above.
- `chore/interview-verb` was based on stale `9d9133c` with a local duplicate `.github/merge-policy.md`
  `interview` row and protected-doc record edit; `origin/main` already landed the row (#390) and a
  newer protected-record chain, so the branch was fast-forwarded/reset to `a2f61847` and the local
  duplicates dropped. The `interview` row and `orchestrator-policy.md` were not reopened.
- No implementation code is written in this round; the `design` block/meta tests, `check-round` R10
  guard, `actions` counter and Admin read-only list are scheduled for R4, and the deterministic
  explanation/level/attempt-cap/prompt-builder consumption for R5 (spec text only now).
- Protected documents are edited only by the `protected-writer` seat; the parent writes the
  non-protected spec files, the record entries after the §10a verdicts, and this round doc.
- The §10a reviewer's three P3 reconciliation notes (README denominator class for
  probe/protected-writer rows; "R4" wording vs `check-round` rule id; skill count-mirror clause)
  are deferred to the next protected touching and recorded in the record `reason`s; none blocks.
- The spec review's P1 was found on the first pass and fixed before confirmation: the first
  refresh mis-read `0049` as the latest migration; the corrected number is `0053_assistant`.

## Cost ledger

| Seat class         | Model                                   | Outcome                                                                                         | Wall-clock | Tokens     | Skills loaded |
| ------------------ | --------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------- | ---------- | ------------- |
| `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` | probe `PROBE_OK`                                                                                | -          | unreported | none          |
| `reviewer-pro`     | `ollama-cloud/mistral-large-4`          | probe `PROBE_OK`                                                                                | -          | unreported | none          |
| `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` | completed: `documents/rounds/README.md` cost-ledger section                                     | -          | unreported | none          |
| `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` | completed: `AGENTS.md` §10 pointer                                                              | -          | unreported | none          |
| `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` | completed: `.opencode/skills/assistant-workflow-onboarding/SKILL.md` four-lever checklist/tests | -          | unreported | none          |
| `reviewer-pro`     | `ollama-cloud/mistral-large-4`          | spec review `REWORK` (P1 migration number + P3s; fixed)                                         | -          | unreported | none          |
| `reviewer-pro`     | `ollama-cloud/mistral-large-4`          | spec confirmation `ACCEPT` (no remaining findings)                                              | -          | unreported | none          |
| `reviewer-pro`     | `ollama-cloud/mistral-large-4`          | §10a protected-text review `ACCEPT` (3 files; P3 notes deferred)                                | -          | unreported | none          |
| `git-executor`     | `opencode/deepseek-v4.1-flash-free`     | `failed-limit` (free usage limit reached before any command)                                    | -          | unreported | none          |
| `git-executor`     | `ollama-cloud/mimo-v2.6-flash`          | `FALLBACK: shell-permission-denied` (retried once; no command ran)                              | -          | unreported | none          |
| `parent`           | `ollama-cloud/deepseek-v4.1-flash:1214` | approved; parent executes merge chain (both git-executor rungs unavailable)                     | -          | unreported | -             |
