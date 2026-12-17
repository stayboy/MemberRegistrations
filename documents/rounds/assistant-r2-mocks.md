# Round - assistant-r2-mocks (the assistant mock set, ten states)

|                        |                                                                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | PARKED - thirteen states re-cut 2026-12-17 (Quick / Thoughtful / Deep labels, Cancel Flow on 11-13, guided-flow spec amendments, Microsoft Agentic-UI refinement all yes); catalogue `target`; signature pending |
| Tier                   | 2 - mock set only (no code, no route, no migration)                                                                                                                                                              |
| Mode                   | `attended` (owner: "go next. keep all mocks cut in 'chat-assistant' folder", 2026-12-17)                                                                                                                         |
| Base                   | `ccb16b1`                                                                                                                                                                                                        |
| Review rounds          | 0                                                                                                                                                                                                                |
| Gate runs in parent    | 1 (shell guard + mock meta tests; no verify profile - parked before the close)                                                                                                                                   |
| Spec                   | `documents/specs/member-registrations-assistant.md` (R2 row, delivery decisions 6-8, AC-2/AC-3/AC-13/AC-19/AC-22); `documents/specs/member-registrations-ui.md` (4.2 rule 9, AC-67)                              |
| Workers                | `single`                                                                                                                                                                                                         |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (mock drawings and capture script); parent cline-pass/cline-pass/deepseek-v4.1-flash-1017 (plan and catalogue)                                             |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                                                                           |

## Seats

| Seat                                                           | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------------- | -------------- | ------ | -------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| mock-builder                                                   | 2026-12-17     | peak   | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | mock-builder peak rung 1; unclocked class. Probe: the seat answered a one-line dispatch and returned the true `HEAD`.                                                                                                                                                                    |
| reviewer                                                       | 2026-12-17     | peak   | `reviewer-pro` | `opencode/deepseek-v4.1-flash-free`              | Tier 2 code reviewer; the worker did not run 1214, so the first rung serves. Standards + Spec against this round and the spec.                                                                                                                                                           |
| reviewer-pro                                                   | 2026-12-17     | peak   | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813`              | Non-code 10a review of the new protected catalogue `documents/mock-claims/assistant.json`; 0813 only (AGENTS.md 3/10a).                                                                                                                                                                  |
| grill-flash (surface / naming / A2UI-flow / refinement rounds) | 2026-12-17     | peak   | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1214` | Class lead `opencode/deepseek-v4.1-flash-free` (1214 serving) hit its free usage limit for the day (probe failed); the peak 1214 serving on `cline-pass` served the rounds, with the 1017 serving behind it. Skill loaded: `grilling` (harness name; `grill-me` is the session trigger). |

## Grill

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (peak) - skill: grilling

(The seat loaded the method skill `grilling` because this harness lists it under that name; `grill-me`
is the session trigger. The seat's frontier follows as returned.)

### Design tree — what the seat examined

Read in the worktree `wt-r2` (branch `feat/assistant-r2-mocks`): `AGENTS.md` §2; the assistant spec's AC-1…AC-22, the R2 row and decisions 6-8/12-15, and the two 2026-12-17 R2 change-log entries; the UI spec §4.2 rule 9 and AC-67; the design record §2.7/2.8, §3.9, §4 (states 1-6, breakpoints, anti-patterns); the R2 round doc (inventory, re-cut, deviations, hashes); and the drawings' own markup (`01-members.html`, `02-member-detail.html`, `04-admin.html`, `assistant.css`, `capture.mjs`), plus `ui/src/components/DrawerShell.tsx`.

Areas with an **open** choice: the shell launcher and the floating panel's geometry across the two desktop bands and the `< 861 px` sheet; the composer's voice controls in rounds that have no voice; the transcript's life; the degraded notice's home; the compact level menu's unconfigured state; the Admin page's save rule and candidate-row editor; the placeholder trio's label; and whether the launcher's empty-open panel is covered by a drawing.

Not asked because they are settled or derivable: the sidebar block's pinned position and its three entries, the rail's icon + `Menu` content, the composer's reference composition (no `+`, no chevron, no Send), the 420 × 560 non-modal panel over a drawer, Escape/focus return, Title Case labels, `mr.assistant.level.v1`, and the block's overflow at very short window heights (R3 CSS, not a drawing).

#### A. The floating surface

**Q1 - The launcher's corner, and whether it stays on screen while the panel is open**: all ten states draw one 44 px circular `ChatRegular` button fixed bottom-right (20 px inset), with the 420 × 560 panel opening 12 px above it. The design record left launcher placement as a shell decision and offered a header/account-cluster alternative. Which stands — and while the panel is open, does the launcher stay visible as a toggle (`aria-expanded="true"`) or disappear?

➡️ Keep the bottom-right launcher exactly as drawn, and keep it visible while the panel is open as the toggle that closes it. The panel's bottom edge is placed against it, so the two read as one affordance; the launcher is also AC-19's focus-return target, and the header cluster already carries date, appearance and account.
**Cost:** it floats over content, so a dense grid's last row or a footer row can sit beneath it at 900 px tall (the open panel already covers that corner). Moving it to the header cluster frees the content but detaches the panel from its anchor and re-cuts all ten states plus the tooltip/aria wiring.

**Q2 - The 861-1023 px band's panel width**: in that band the sidebar is still 260 px, so the content slot is 601-763 px and the drawn 420 px panel takes 55-70% of it; the old breakpoint table said "360-400 px" before the owner widened the panel. Is the panel one width (420) at every width ≥ 861, or does it narrow in this band?

➡️ Keep 420 at every width ≥ 861, right-anchored, with `max-width: calc(100vw - 56px)` as a guard. The panel is non-modal and dismissible, so the page behind is not required to stay fully visible, and one signed width keeps the mock, the capture and the build identical.
**Cost:** on a 900-wide laptop the page's right column is hidden while the panel is open. A 360-380 px band width would reveal more, but adds a second panel width to draw, capture and re-sign, and contradicts the signed 420.

**Q3 - The shape and modality of the `< 861 px` sheet**: state 04 draws only the closed 360 shell, so the open sheet is undecided. The candidates: a full-height end sheet composing `DrawerShell` (today hard-coded `position="end"`, `width` a px number, modal with scrim and focus trap), a partial-height bottom sheet, or a non-modal full-width surface.

➡️ Full-height end sheet through `DrawerShell`, modal, with `width` extended to accept `100vw` (or a small `fullWidth` prop). On a covered 360 viewport there is no page left to drive, so Fluent's trap costs nothing and buys Escape, focus return and safe-area wiring; a bottom sheet gives away transcript height, and a non-modal surface leaves keyboard focus in an invisible page.
**Cost:** a small component-contract change to `DrawerShell` with its own tests; and because no signed drawing exists for the 360-open state, R3 must add its baseline capture and the round doc must say the sheet's shape came from this answer. A bottom sheet needs bespoke height and keyboard handling with no Fluent equivalent.

#### B. The composer, the transcript and the degraded state

**Q4 - Mic and Read Aloud in the rounds that have no voice**: the composer draws both inside the input from the owner's reference, but R3 ships palette-only and voice is R6. Do both render **disabled with a Tooltip** from R3, or does the ship-only composer omit them until R6?

➡️ Render both, disabled, each with an accessible name and a short tooltip ("Not available yet" — the exact string is R6 copy). AC-16 already says the controls are "off/not active" when voice is not enabled, and the signed mock's composition has to hold at R3's baseline capture or parity fails.
**Cost:** a visibly dead control in every panel for three rounds. Omitting them keeps the composer clean but changes its composition twice (R3 and R6) and needs a second signed state and re-sign — the more expensive path.

**Q5 - The transcript's life**: AC-17 clears the transcript "on sign-out, unmount or 401/403". Does closing the panel count as unmount — conversation cleared, reopening starts empty — or is the conversation kept for the session?

➡️ Closing clears it: the panel unmounts on close rather than being CSS-hidden, and a route change **with the panel open** keeps the conversation, since the panel is shell-level and closing is the officer's own act.
**Cost:** a suggestion clicked after closing always starts a fresh conversation (consistent with G-59's "opens if closed"), and a mis-click loses the thread. Keeping it needs an explicit clear control in the header (a new control in every state) and holds member-referencing text in memory longer.

**Q6 - Where the degraded notice lives**: state 07 draws "could not reach a model" as the first row inside the scrolling thread, so it scrolls out of sight as the conversation grows. Should it instead be a persistent slim strip pinned directly above the composer while the degrade lasts?

➡️ Persistent strip above the composer, cleared when a model call next succeeds and re-shown on a new failure; the thread keeps only the answer. AC-10/AC-15 require a _visible_ notice that the palette is answering, and a notice at the top of a scroll region stops being visible exactly when the officer keeps typing.
**Cost:** re-cut of state 07 (one PNG plus catalogue entry) and ~28 px of the panel's 560 height taken from the thread. Leaving it in the thread needs no re-cut but shows a degraded assistant with no visible explanation after the first scroll.

#### C. The level control

**Q7 - What an unconfigured level looks like in the compact menu**: AC-13's menu lists exactly three levels with the current one marked, while AC-15/G-63 allow a level the admin has not configured; state 05 draws all three as selectable. What does the menu show for an unconfigured level, and what does the trigger read if the saved level becomes unconfigured?

➡️ The item renders disabled with a "Not configured" secondary line; if the persisted level is unconfigured the trigger reads `Level 2 · Not configured` and the panel shows the palette notice. The officer can pick only a level that will answer.
**Cost:** extra menu content (a second line, a disabled state) and a rule in R4's read of the setting. Leaving all three selectable as drawn needs no change but lets an officer choose a level that cannot answer, and AC-15's "the assistant says the level is not configured" then arrives as an error after the click.

#### D. The Admin model-priority page

**Q8 - What may actually be saved** (a spec contradiction, not a taste call): state 10 refuses the save with "Add at least one candidate to Level 2 Enhanced before saving" and shows "Not configured" beside a "Last changed by" line; AC-11 says an "invalid/empty mapping is refused 422", but AC-15/G-63 assume a level _can_ be unconfigured. Must all three levels be populated, or only the default level?

➡️ Only the default level must carry at least one valid candidate; other levels may be empty and save as not configured, shown per level, with the page badge "Configured" tied to the default level. G-63/AC-15 exist so one level can be unconfigured while the others work; requiring all three makes that state unreachable after the first save and forces an admin to fill a level they do not intend to use.
**Cost:** two validation rules in R4 and a re-cut of state 10 — the refusal moves to the default level (or to an invalid id), and "Not configured" must stop contradicting "Last changed by". Requiring all three is simpler to validate and draw but contradicts AC-15 and makes `level_not_configured` a first-run-only notice.

**Q9 - How a candidate row is entered and reordered**: the drawn rows show a model id and a remove button — no visible way to enter an id, and no way to change order, although order is the whole point ("the server tries them in order").

➡️ Each row is an inline monospace text input (`provider/model`) with its position number and Move Up / Move Down / Remove icon buttons; "Add Candidate" appends an empty row; save validates non-empty, unique and shape. Order becomes editable by keyboard alone.
**Cost:** rows grow to ~36 px, so five candidates per level may need an internal scroll at 900 px, and four controls per row is more chrome than the drawn two. Keeping the drawing means order changes only by removing and re-adding in sequence; drag-only ordering would be inaccessible.

#### E. Copy and mock coverage

**Q10 - The placeholder trio's second entry**: the spec's durable table gives placeholder routes `What Is This Page? / What Is Not Built Yet? / Find the Related Page`, while implementation decision 14 gives every other route `What Is This Page? / Explain This Page's Actions / Find the Related Page`. State 08 draws the placeholder set. Are there two trios, chosen by route state?

➡️ Two trios, route-aware: placeholders and unbuilt/dev routes get "What Is Not Built Yet?", built routes get "Explain This Page's Actions"; decision 14 gains one clarifying line so the spec stops reading as if it replaced the placeholder row.
**Cost:** a one-line spec amendment (copy clarification plus changelog entry) and a route-state branch the registry already needs for availability. One trio everywhere would either claim "not built" on a built page or offer "explain actions" where there are none.

**Q11 - The launcher's first state has no drawing**: "panel open, no messages, composer focused" is not among the ten images; `panel-open` carries a conversation. Is it covered by derivation, or does it need its own signed image?

➡️ Covered by derivation — the same frame with an empty thread and the composer focused — recorded in the round doc and the catalogue note, with R3's baseline capture showing the built empty state; no eleventh state now.
**Cost:** a note and an R3 capture; a reviewer reading AC-22 strictly may still ask for the image in R3, which is one small drawing then rather than a re-cut of the set now.

**Q12 - The sample identity in the drawings**: the mocks and catalogue carry "Ama Mensah (M-1001)", while the design record promised names "clearly sample (`Example Member`)". Keep it, or change the label?

➡️ Keep "Ama Mensah" — it makes name disambiguation and a one-match palette answer read realistically — and record in `documents/mock-claims/assistant.json` and the round doc that the identity is fictional and not a register member.
**Cost:** one line in the catalogue. Switching to "Example Member" re-cuts the three panel states that show the context line (05, 06, 07) and makes the one-match answer read artificially.

### Answers (owner, 2026-12-17)

Owner's words: "Q9: model handling is restricted to admin or officer. user has no option to add new
models. is that what you mean? Q10:agreed. also suggested workflows are prefilled from specs and
features, and undergo review for ranking with frequent system use. all other yes"

| Q       | Answer                                                                                                                                                                                             |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1–Q8   | **Yes, as recommended.**                                                                                                                                                                           |
| Q9      | **Yes**, with the clarification: model editing is restricted to the Admin Assistant page (open to authenticated officers until the auth feature lands); the chat user has no option to add models. |
| Q10     | **Agreed**, plus: suggested workflows are prefilled from the specs and features and undergo review for ranking with frequent system use.                                                           |
| Q11–Q12 | **Yes, as recommended.** (Empty-open panel covered by derivation + R3 baseline; "Ama Mensah" kept and recorded as fictional.)                                                                      |

Recorded consequences: AC-11 (default-level validation), AC-13 (`Not configured` item, not
choosable), AC-17 (closing clears, route change keeps), decision 14 (two route-aware trios; curated
suggestions reviewed against usage frequency), all in the spec's change log; state 07's notice moves
to a strip above the composer; states 09/10 gain inline candidate inputs with up/down/remove and the
default-level refusal; the mic and Read Aloud render unavailable until R6; the `< 861 px` sheet is a
modal full-width `DrawerShell` (R3 adds its baseline capture).

### Further grill round - guided prefill flow (2026-12-17)

The first A2UI-only round was rejected by the owner ("doesn't seem to give me the feature I requested") and is not recorded. Two further rounds on the same seat answered the requested feature - picking any workflow and completing its inputs stepwise in the chat, then opening the owning form prefilled with a button.

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1214 (peak) - skill: grilling

| Q   | Frontier (summary)                                                        | Recommendation                                                                                                                                                                                                                                                    | Owner answer                                   |
| --- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1   | Does the approved design deliver the stepwise flow; amend the spec?       | Yes, it is the requested feature; the spec stops at opening the form prefilled; amend AC-7 and add a guided-flow AC                                                                                                                                               | Yes                                            |
| 2   | Does CopilotKit give the feature; adopt it?                               | No - it is agent plumbing without our capability declarations and would send answers to a provider; build our own registry-declared client-side flow. **Owner adaptation: the chat surface renders 3-4 workflow fields at once (not one input per chat turn)**    | Agreed, with the 3-4-fields-at-once adaptation |
| 3   | Where does the flow live and where do answers go?                         | Deterministic client-side flow; answers never reach the model or provider; palette-only path works                                                                                                                                                                | Yes                                            |
| 4   | What must the capability registry declare; which capabilities are guided? | Per-capability `intake` (kind, steps, field specs with shared validator refs, initialDraft/toPrefill, target page/dialog/drawer + opener, guardrails); only built owning surfaces with ordinary fields are guided; typed-confirmation/OTP/reason inputs stay none | Yes                                            |
| 5   | One generic renderer and step UX?                                         | One `GuidedFlowBlock`; 3-4 related fields per step card, labels above inputs, progress, inline validation, Continue/Back/Skip, completion summary with `Open <Surface>`                                                                                           | Yes (the owner's 3-4-fields-at-once form)      |
| 6   | How does the final button open a page, dialog or drawer prefilled?        | One in-memory handoff store with three target adapters: route page `initial` prop, DialogShell/DrawerShell host opener with prefill props; never URL/storage                                                                                                      | Yes                                            |
| 7   | `parent`                                                                  | commit                                                                                                                                                                                                                                                            | -                                              | Guided-flow states (11-13), guided prefill spec amendments, catalogue and round-doc updates, local only, same parking basis as brief 3. |
| 8   | `parent`                                                                  | commit                                                                                                                                                                                                                                                            | -                                              | Refinement answers (decision 20, AC amendments), Cancel Flow re-cut and research note, local only, same parking basis as brief 3.       |
| 7   | Validation ownership across capabilities?                                 | Shared pure validators by reference (e.g. member-form.ts); flow pre-validates inline, owning surface/API remain authoritative                                                                                                                                     | Yes                                            |
| 8   | Rollout order?                                                            | Build the engine, renderer, handoff and two exemplars in R3 (page: Add a New Member → MemberFormPage; dialog: Log a Call → LogCallDialog); later capabilities add declarations by wave                                                                            | Yes                                            |
| 9   | Approve the spec/AC/guardrail package?                                    | Yes: AC-7 amended + new AC-23; AC-8/9/17/22 amended; AC-6/10 unchanged; decision 18 unchanged (no CopilotKit, no A2UI, no new packages)                                                                                                                           | Yes                                            |
| 10  | Where do flow mocks/tests land?                                           | Add the guided-flow states to R2 now (step, validation, summary); implement in R3; R4/R5/R6 unchanged; no CopilotKit/A2UI round                                                                                                                                   | Yes                                            |

**Refinement from the Microsoft "Build Agentic UI" article (owner, 2026-12-17).** The assistant adopts the Agentic-UI interaction patterns without the .NET/AG-UI dependency: typed content blocks rendered by the app's closed renderer (the `GuidedFlowBlock` is such a block with a lifecycle); frontend actions executed by the client (the `Open <Surface>` handoff is a frontend action); human-in-the-loop as the application boundary ("the agent can request an action, while the application determines how the user sees it and when it can proceed" - the flow card collects structured input and the model may at most select the capability id); and client-only state for the draft (deliberately not shared with the agent, unlike the article's shared state; the article's predictive-state "proposal vs committed" idea maps to the reviewed completed form and its submit). Protocol-informed, not coupled.

### Refinement grill round - Microsoft Agentic UI (2026-12-17)

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1214 (peak) - skill: grilling

The owner asked for the Microsoft "Build Agentic UI" article (Blazor AI components, AG-UI) to be taken
through the grill. The seat read the article and the current spec/round/mocks and asked nine
refinement questions; the owner answered **all yes**.

| Q   | Frontier (summary)                                                                                       | Recommendation                                                                                                                                                                                    | Answer |
| --- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | Typed closed client block model with per-block identity and per-kind lifecycle (no AG-UI types/package)? | Yes: `AssistantBlock` union, exhaustively switched renderer, per-block error boundary; per-kind statuses                                                                                          | Yes    |
| 2   | Flow card lifecycle and controls; does the 13-state set change?                                          | Yes: active/complete/cancelled/error; quiet `Cancel Flow` clears draft and leaves "Flow cancelled. Nothing was saved."; opener-error retry; re-cut 11-13 only, no 14th state                      | Yes    |
| 3   | Typed client-owned frontend-action contract for `Open <Surface>` and R5 approvals?                       | Yes: registry-declared action block, officer gesture only, status idle/pending/opened/failed; approval block only for an R5 low-tier gateway write; no generic agent tool bus                     | Yes    |
| 4   | Predictive proposal-vs-committed boundary without an agent-pause engine?                                 | Yes: draft/summary is an uncommitted proposal; owning surface is the only commit; cancel/close clears; no sync-back; no model-originated value proposals                                          | Yes    |
| 5   | Any state shared with the model in R5?                                                                   | Client-only answers; add only registry-derived `flowContext` metadata (capability/step/label/counts) in R5 requests, no values                                                                    | Yes    |
| 6   | Stream model responses in R5 or add pending/cancel?                                                      | Non-streaming validated JSON response; pending block while waiting; `AbortController` cancel aborts without retry/partial directive/write; palette stays usable                                   | Yes    |
| 7   | Activity/reasoning summary blocks?                                                                       | No; provider reasoning stripped by the adapter, never forwarded or logged                                                                                                                         | Yes    |
| 8   | Composition boundaries and tool-call cards?                                                              | Adopt feature-container / presentational message list / composer / closed block renderer with per-block error isolation; no generic tool-call cards                                               | Yes    |
| 9   | Approve the spec/AC/test/mock package; does R3/R5 hold?                                                  | Yes: decision 20; AC-8/9/10/19/22/23 amended; tests added; R3 block model + flow lifecycle + Cancel Flow + typed frontend action; R5 pending/abort + flowContext; no new package, no new DPA gate | Yes    |

**Existing-implementation research (owner, 2026-12-17).** Surveyed the React/our-stack options before
writing the feature: CopilotKit (MIT; AG-UI runtime, generative UI/A2UI 1.0, shared state, HITL, tools),
assistant-ui (MIT; headless React chat primitives, custom runtime, tool UI, inline approvals),
Vercel AI SDK UI (Apache-2.0; `useChat`/message parts/tool UI/HITL, streaming protocol), the AG-UI
TypeScript SDK (MIT; protocol events/client) and A2UI. None supplies the feature itself: the
capability-specific step declarations, Fluent step cards, shared validators, prefill handoff and
owning-surface integration remain ours in every option; each library adds a package/runtime/protocol
under the §16 gate and prebuilt chat UI would compete with Fluent UI. assistant-ui is the closest
headless shell (custom runtime, tool UI, approvals) if the chat-shell work later proves heavy or
streaming/thread persistence/multi-agent becomes a requirement; revisit then through §16. Disposition:
keep the thin in-house block model and guided flow for R3; record the survey with the A2UI/CopilotKit
rejection in decision 18/20.

## Plan

R2 is the drawing round for the approved assistant: the shell re-cut and the feature set, no code.
The arrangement is already settled by the spec and the design record (`mockups/chat-directive-panel.md`
2.7-2.8, 3.9, 4); no new frontier is opened, so no grill round is needed.

Owner instruction 2026-12-17: **all R2 mocks are cut in `mockups/chat-assistant/`**, including the
shell re-cut states. The assistant spec's R2 row and decision 6 named `mockups/v2-shell/` for the shell
re-cut and `mockups/assistant/`; the owner's later instruction supersedes both (recorded in Deviations).

### State inventory (thirteen live images)

The ten states below map one-to-one onto the spec's R2 row; `panel closed` is drawn on the two shell
resting states, so the count is ten.

| #   | State                | Source page                                  | Shows                                                                                                                                                                            |
| --- | -------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | `shell-expanded`     | Members list (v2-shell 01 body)              | 260 px sidebar, Assistant block (`Find a Member`, `Add a New Member`, `Find by Contact`) pinned immediately above Date and time, launcher; panel closed.                         |
| 02  | `shell-collapsed`    | same page, rail layout                       | 56 px rail; the block is one icon button pinned immediately above the footer; launcher; panel closed.                                                                            |
| 03  | `shell-menu`         | same page, rail layout                       | The rail button's Fluent Menu open: the same three entries plus `Open Assistant`.                                                                                                |
| 04  | `shell-360`          | same page, 360 px viewport                   | `Sections` replaces the top nav, 56 px rail, icon button above the footer; no horizontal scroll.                                                                                 |
| 05  | `panel-open`         | Member M-1001 (v2-shell 19-empty)            | Member context, `Verify Membership` pre-prompt, plain-text reply, owning-dialog handoff; Fluent input (squared, 4 px radius), compact level menu open in the footer, disclaimer. |
| 06  | `panel-palette`      | Members list                                 | A deterministic palette answer to "find a member": plain text, one match, an `Open Member` action; no model call implied.                                                        |
| 07  | `panel-degraded`     | Members list                                 | Inline `MessageBar` notice (model unreachable), palette still answering; page stays usable.                                                                                      |
| 08  | `placeholder`        | `/admin/ministries` placeholder              | Explain-only trio (`What Is This Page?`, `What Is Not Built Yet?`, `Find the Related Page`); no invented action.                                                                 |
| 09  | `admin-rest`         | `#/admin/assistant` (new)                    | Three ordered candidate lists (Level 1-3), default-level select, Save, `Configured` status, last changed by. Model ids only here.                                                |
| 10  | `admin-unconfigured` | `#/admin/assistant` (new)                    | Level 2 empty, `Not configured` status, inline save-refused error; palette-only fallback explained.                                                                              |
| 11  | `flow-step`          | Members list, guided flow (Add a New Member) | Panel shows the Name step card: First name / Other names / Member number labelled above Fluent inputs, Step 1 of 8, Continue, disabled Back.                                     |
| 12  | `flow-validation`    | Members list, guided flow                    | Contact step: invalid email with inline error, values kept, Continue/Back/Skip.                                                                                                  |
| 13  | `flow-summary`       | Members list, guided flow                    | Ready to Open summary (contacts masked: "Phone added", "a***@example.com"), primary `Open Member Form`, Back/Edit Answers.                                                       |

Typed `UiDirective` blocks are R5 and voice states are R6; neither is drawn here.

### Owner re-cut (2026-12-17)

After the first cut the owner directed these changes: (1) the Assistant suggestions block is pinned
at the bottom of the sidebar, immediately above the Date and time footer, on every page (expanded,
rail and 360); (2) the floating chat composer follows the owner's reference image - a Fluent-style
text input, squared with a slight 4 px radius (not a pill), with the mic and Read Aloud inside it,
the disclaimer line beneath, and the level control beside it; (3) the level control is the
reference's compact menu button (the current level on one line, e.g. `Level 1 Standard`, opening a
Fluent Menu of the three levels), not three bulky buttons; no Send button (Enter sends). (4) After
weighing a full-height side drawer against the floating panel, the owner kept the **non-modal floating
panel** and made it roomier: 420 px wide, 480-640 px tall, drawn at 560. The
reference's `+` and voice-options chevron are **not** drawn: Wave 1 has no attachment/context
capability and no voice options, and the owner answered "omit the plus". The design record carries
the same amendments. After the answered surface grill round (see `## Grill`), the set was re-cut
once more: voice controls shown unavailable until R6, the degraded notice as a strip above the
composer on state 07, inline editable candidate rows on the Admin page, and state 10 moved to the
default-level refusal with a per-level `Not configured` tag. All ten states carry their current
hashes above; the earlier hashes are superseded.

### Guided prefill flow (owner, 2026-12-17)

The R2 set gains three states (11–13) drawn on the Members page with the 420x560 panel: a step card of 3–4 labelled fields at once (the owner's format), an inline-validation state with Skip, and the completed summary with `Open Member Form`. The feature is general over the capability registry (member registration is the worked example): step cards render registry-defined fields, shared validators pre-validate, the draft is client-side memory-only, and the owning page/dialog/drawer is opened prefilled through the in-memory handoff; nothing is written until the officer submits the owning form. Spec: AC-7/AC-8/AC-9/AC-17/AC-22 amended, AC-23 added, decision 19 added, R2 row now thirteen states, R3 row adds the engine and two exemplar declarations.

### Agentic-UI refinement (owner, 2026-12-17, all yes)

Decision 20 and AC-8/9/10/19/22/23 amendments record the refinement. Drawing effect: flow states 11-13 re-cut to show the quiet `Cancel Flow`; inventory stays thirteen states. R3 adds the typed block model, flow lifecycle, `Cancel Flow` and typed frontend action; R5 adds the pending block/abort, non-streaming response and registry-derived `flowContext`. No new package.

### Acceptance criteria (R2)

1. Ten live PNG states under `mockups/chat-assistant/`, one source HTML family and one recorder, at
   1440 x 900 (desktop) and 360 px (state 04).
2. `node scripts/mock/shell-check.mjs chat-assistant` passes; `chat-assistant` is added to the sweep
   set list.
3. The shell matches the reference: top bar, section head + collapse, submenu with an icon on every
   item, Date and time above Appearance, the shared switch/format sizes.
4. The numbers add up on every page (list counts, footer rows, priority lists).
5. No provider/model name on any officer-facing surface; model ids appear only on the Admin page.
6. `documents/mock-claims/assistant.json` carries the ten states with `coverage: "target"`, then
   `signed` after the owner's signature; `tests/meta/mock-claims.test.ts` passes.
7. The catalogue's 10a review is recorded before merge (0813), and no new dependency is introduced.

## Verification

| Gate          | Command                                                                             | Result                            |
| ------------- | ----------------------------------------------------------------------------------- | --------------------------------- |
| shell guard   | `node scripts/mock/shell-check.mjs chat-assistant`                                  | pass 4/4 mocks carry the shell    |
| mock metadata | `npx vitest run tests/meta/mock-claims.test.ts tests/meta/mock-shell-check.test.ts` | pass 93/93                        |
| docs profile  | `node scripts/verify.mjs docs`                                                      | not run - parked before the close |

gate-run pending (the round is parked at the owner's signature gate, so the close profile is not run)

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                                                                                              |
| ----- | -------- | ------ | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | -       | Round worktree/branch from `main`; the owner's "go next" opens the round.                                                                                                                           |
| 2     | `parent` | commit | -       | Round doc first (AGENTS.md 9); the git-executor seat is not required for a local doc commit.                                                                                                        |
| 3     | `parent` | commit | -       | Parked round commits its work (AGENTS.md 9), local only, with --no-verify: the close signature, the reviewer Seat line and the catalogue's 10a review cannot exist while the signature is withheld. |
| 4     | `parent` | commit | -       | Owner-directed re-cut (sidebar pin + composer reference), local only, same parking basis as brief 3.                                                                                                |
| 5     | `parent` | commit | -       | Grill-answer re-cut, spec amendments and re-pinned catalogue, local only, same parking basis as brief 3; the spec amendments await owner approval and a fresh spec review.                          |
| 6     | `parent` | commit | -       | Level rename (Quick / Thoughtful / Deep), spec/catalogue/round-doc updates and re-pinned hashes, local only, same parking basis as brief 3.                                                         |

## Mock sign-off

The owner has not signed yet; the set carries the thirteen states, with states 11-13 re-cut to show
`Cancel Flow` after the refinement round. The catalogue stays `target`.

| Surface               | Mock                                             | Capture                     | sha256                                                           | Signer | Date | Verdict                                        |
| --------------------- | ------------------------------------------------ | --------------------------- | ---------------------------------------------------------------- | ------ | ---- | ---------------------------------------------- |
| 01-shell-expanded     | mockups/chat-assistant/01-shell-expanded.png     | n/a - R3 captures the build | 4929492ee490799f6659da3a6e426741e7be2ed742760c8fc3a7981aba272327 | owner  | -    | target - refined 2026-12-17, signature pending |
| 02-shell-collapsed    | mockups/chat-assistant/02-shell-collapsed.png    | n/a - R3 captures the build | 5e671067352aa2d8f79ace97fd089122aa81b7dece7a4bbcd39d7c44c8f5479a | owner  | -    | target - refined 2026-12-17, signature pending |
| 03-shell-menu         | mockups/chat-assistant/03-shell-menu.png         | n/a - R3 captures the build | 93517998353d0600427e899655da469e7a4e0fb0260853018c6a4ffd1ade3239 | owner  | -    | target - refined 2026-12-17, signature pending |
| 04-shell-360          | mockups/chat-assistant/04-shell-360.png          | n/a - R3 captures the build | 176df724a7894cf2e841a18881de4086f1de653f9da5c26d0ea2093871657521 | owner  | -    | target - refined 2026-12-17, signature pending |
| 05-panel-open         | mockups/chat-assistant/05-panel-open.png         | n/a - R3 captures the build | 75862e1c4bff038829c623722e9addcc0b6ef6d9527c6c2991e8e9efe5524e13 | owner  | -    | target - refined 2026-12-17, signature pending |
| 06-panel-palette      | mockups/chat-assistant/06-panel-palette.png      | n/a - R3 captures the build | 3c3aed0e7ab0cf2e2f33bd956e587bc92f51bae35f7364e61714f6398881d41c | owner  | -    | target - refined 2026-12-17, signature pending |
| 07-panel-degraded     | mockups/chat-assistant/07-panel-degraded.png     | n/a - R3 captures the build | 5a08e07e5edb4478b77c190e5e003de75c1b5e5b2cb17eeee925da624777caf6 | owner  | -    | target - refined 2026-12-17, signature pending |
| 08-placeholder        | mockups/chat-assistant/08-placeholder.png        | n/a - R3 captures the build | 6bfd2f632cb7b11282b40d85856134325253d376cd603605bebdb03d3bb68bde | owner  | -    | target - refined 2026-12-17, signature pending |
| 09-admin-rest         | mockups/chat-assistant/09-admin-rest.png         | n/a - R3 captures the build | e86165356e2a17a0cb08b88fdeeb42dea8c95fd6bd2f8663d8e514fe4e4d7ba1 | owner  | -    | target - refined 2026-12-17, signature pending |
| 10-admin-unconfigured | mockups/chat-assistant/10-admin-unconfigured.png | n/a - R3 captures the build | d908c35b2b2a434d009b247cc1fa7ad0a89cfe0991706e9fe73c5382262b8f53 | owner  | -    | target - refined 2026-12-17, signature pending |
| 11-flow-step          | mockups/chat-assistant/11-flow-step.png          | n/a - R3 captures the build | 766580623e95b147a234d3ef4af0720e52a3e0be64685c9e16c7f6e8d62429a1 | owner  | -    | target - refined 2026-12-17, signature pending |
| 12-flow-validation    | mockups/chat-assistant/12-flow-validation.png    | n/a - R3 captures the build | 7590bd3d4ecbfe1db74ee00f43ba9977a4c564102d482b0ece489294368e921c | owner  | -    | target - refined 2026-12-17, signature pending |
| 13-flow-summary       | mockups/chat-assistant/13-flow-summary.png       | n/a - R3 captures the build | 73c2b68f24b75153dc442adda7c3f5e3ae2a56ce951b320e03c94f137a1ec066 | owner  | -    | target - refined 2026-12-17, signature pending |

Mock coverage: claimed 9 · e2e-only 0 · deferred 0 · prose 0

## Mock parity

| State                 | mock.sha256   | Capture (baseline path) | Capture hash | Mechanism | Verdict                                                |
| --------------------- | ------------- | ----------------------- | ------------ | --------- | ------------------------------------------------------ |
| 01-shell-expanded     | 4929492ee490… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 02-shell-collapsed    | 5e671067352a… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 03-shell-menu         | 93517998353d… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 04-shell-360          | 176df724a789… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 05-panel-open         | 75862e1c4bff… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 06-panel-palette      | 3c3aed0e7ab0… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 07-panel-degraded     | 5a08e07e5edb… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 08-placeholder        | 6bfd2f632cb7… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 09-admin-rest         | e86165356e2a… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 10-admin-unconfigured | d908c35b2b2a… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 11-flow-step          | 766580623e95… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 12-flow-validation    | 7590bd3d4ecb… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 13-flow-summary       | 73c2b68f24b7… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |

## Acceptance

Not accepted. The thirteen states (the ten plus the guided-flow step, validation and summary) are
cut against the owner's 2026-12-17 amendments and the answered grill rounds, guard-green and
compared 1:1 by the parent; the catalogue is re-pinned and schema-green (77/77) with `target`
coverage (`Mock coverage: claimed 9 · e2e-only 0 · deferred 0 · prose 0`). The spec amendments that
record the grill answers and the guided prefill flow (AC-11, AC-13, AC-17, AC-23, decision 14,
decision 18/19, R2/R3 rows) await the owner's approval of the amended text and a fresh spec review
before R3. The mock signature is pending, so the 0813 10a review, the close gates and the PR do not
run. The round is **parked** at the signature gate, not failed; the work sits on
`feat/assistant-r2-mocks` and the tree is clean.

## Deviations

- **Signature withheld (owner, 2026-12-17).** The owner answered "Do not sign yet" to the first cut,
  directed the sidebar/composer and level-menu/Fluent-input re-cuts, took the surface frontier through
  the grill round, and answered "Do not sign yet" again on the grill-answered re-cut. The catalogue
  stayed `target` throughout; the hashes in this doc are the re-cut the owner was shown.
- **Sidebar position (owner, 2026-12-17).** The Assistant block is pinned at the bottom of the
  sidebar, immediately above the Date and time footer, on every page and in the 56 px rail and 360 px
  rail. The earlier under-the-submenu position is superseded.
- **Surface choice (owner, 2026-12-17).** After comparing a full-height side drawer with the floating
  panel, the owner kept the non-modal floating panel and widened it to 420 px with a 480-640 px height
  (drawn at 560). A desktop drawer would hide about a third of the content width and needs a non-modal
  `DrawerShell` variant; the floating panel keeps the page and its right-hand columns visible and
  covers a corner. The `< 861 px` full-width sheet is unchanged.
- **Composer reference (owner, 2026-12-17).** The floating chat composer is a Fluent-style text input,
  squared with a slight 4 px radius (owner's later refinement: "fluentui look - more squared, with
  slight rounded edge"), with the mic and Read Aloud inside it, the disclaimer line beneath, and the
  compact level menu beside it (current level on one line, menu of the three levels). The header keeps
  only title, context and close; Enter sends and there is no Send button. The reference's `+` and
  voice-options chevron are deliberately not drawn: Wave 1 has no attachment/context capability and no
  voice options, and the owner answered "omit the plus". The design record carries the same amendment.
- **Level names (owner, 2026-12-17).** The three level labels are **Quick**, **Thoughtful** and
  **Deep** (the visible "Level 1-3" numerals and Standard/Enhanced/Maximum tier words are dropped).
  The naming grill round was dropped and is not recorded. Stored enum, `mr.assistant.level.v1` and
  `{ level: 1 | 2 | 3 }` are unchanged; the unconfigured trigger reads `<level> · Not configured`.
- **A2UI / response-input grill (2026-12-17).** The round was presented to the owner; answers are
  pending and no answer is recorded here until they arrive.
- **Grill answers (owner, 2026-12-17).** The R2 surface grill round (twelve questions, recorded above)
  was answered "all other yes", Q10 agreed, Q9 confirmed as Admin-page-only model editing. Spec
  consequences: AC-11 (only the default level needs a valid candidate; non-default levels may save
  empty as not configured), AC-13 (`Not configured` menu item, not choosable), AC-17 (closing the
  panel clears the transcript; a route change with it open keeps the conversation), decision 14 (two
  route-aware trios; curated suggestions reviewed for ranking against usage frequency). These amended
  clauses, with the AC-13 menu amendment, are **pending owner approval and a fresh spec review before
  R3**.
- **Derivations from the grill (no extra R2 drawing).** The empty-open panel (no messages, composer
  focused) is derived from the same panel frame and recorded here; R3's baseline captures the built
  empty state (Q11). Below 861 px the open assistant is a modal full-width `DrawerShell` (Q3); R3
  captures it. The mic and Read Aloud render unavailable until R6 (Q4). The degraded notice is a
  persistent strip above the composer (Q6, state 07 re-cut). The sample identity "Ama Mensah (M-1001)"
  is fictional, not a register member (Q12).
- **Guided prefill flow (owner, 2026-12-17; further grill answers).** The requested feature (any
  workflow: complete its inputs stepwise in the chat, then open the owning form prefilled with a
  button) is added: three new R2 states (11 step, 12 validation, 13 summary), AC-23, AC-7/8/9/17/22
  amendments, decision 19 (registry `intake`, generic `GuidedFlowBlock`, step cards of 3-4 fields at
  once per the owner's adaptation, shared validators, in-memory handoff to page/dialog/drawer,
  R3 engine with the Add a New Member → `MemberFormPage` page exemplar and Log a Call →
  `LogCallDialog` dialog exemplar). CopilotKit and A2UI are not adopted (decision 18); flow answers
  never reach the model. Refined from the Microsoft "Build Agentic UI" article (typed blocks,
  frontend actions, human-in-the-loop boundary, client-only state, protocol-informed not coupled).
  The spec text awaits owner approval and the fresh 0813 review before R3.
- **Agentic-UI refinement (owner, 2026-12-17, all yes).** Decision 20 records the refinement; flow
  states 11-13 carry `Cancel Flow` in the panel header top right (owner refinement, not the action
  row) and render on a grown 480x680 floating panel (other states stay 420x560). A side drawer was
  briefly requested and immediately reverted (owner: "keep as-is. revert to previous dimension.
  hiding and showing is key to showing underneath form"); the floating panel stays so the officer can
  hide/show it over the owning form. The existing-implementation survey (CopilotKit, assistant-ui,
  AI SDK UI, AG-UI SDK, A2UI) found none supplies the feature itself, so the thin in-house block
  model/flow stays for R3 (assistant-ui primitives are the revisit if the chat shell becomes heavy).
  Spec amendments await owner approval and the fresh 0813 review before R3.
- **Mock home (owner, 2026-12-17).** "keep all mocks cut in 'chat-assistant' folder": all ten R2
  states, including the shell re-cut, live in `mockups/chat-assistant/`. Decision 6's
  `mockups/v2-shell/` + `mockups/assistant/` split is superseded; `v2-shell` is not edited this round,
  and R3 re-captures the built shell under its own baseline.
- **Frames.** State 05 is 1440x990 (the source member page's own height) and state 04 is 360x988
  (the signed mobile reference's height); the other eight are 1440x900. The default frame is
  1440x900; a page taller than 900 is cut at its own height so the whole shell is in frame.
- **Plan author.** The parent wrote this plan and the protected catalogue; the worker built the
  drawings, as the mock-claims precedent assigns the catalogue and protected text to the parent.
- **Reviewer seat not dispatched.** A Tier 2 close requires the independent reviewer and its
  `Seat:` line; the round is parked before that point, so no review is recorded rather than a
  fabricated one.
