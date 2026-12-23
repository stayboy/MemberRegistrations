# Chat & Audio Assistant — research, workflow catalogue, spec draft and grill round

| Field | Value |
| --- | --- |
| Status | **Owner-approved, spec published, independent `0813` spec review ACCEPT 2026-12-17 on the revised text.** Revises the 2026-12-17 early preview of this file. The owner answered the grill round on 2026-12-17 (**all 18 recommendations accepted**), added the sidebar suggested-workflows and admin-defined model priority / 3-level toggle instructions, clarified the admin-role gate (open for now until the auth feature lands), and **approved the spec ("spec approved")**. The approved spec is `documents/specs/member-registrations-assistant.md` (written 2026-12-17, with Acceptance Criteria AC-1…AC-22 added from §5); the admin-role gate row was added to `documents/backlog.md`. Independent `0813` spec review: initial FINDINGS (five P2 clarifications), confirmation FINDINGS (two residual P2s introduced by a briefly-added peak-window rule), final **ACCEPT** 2026-12-17 on the revised text after the owner directed that no model-selection rule be added (model selection is already owned by the repository instructions — the peak-window addition was removed); all retained findings applied; reviewed content sha256 `3a031fc861c23b1ca0d3bc42e6ee9d9db2befc6076da75030032ee090c8b6d42`. No code change, no commit. Local, git-ignored artefact under `mockups/` (AGENTS §14). |
| Scope | A page-aware **chat assistant available on every officer page** of `ui/` — typed prompts, voice input/output, and **generative UI** that helps an officer complete page workflows (create a member, verify a member, record attendance, log a call, approve a USSD registration request, compose a notification plan, record an offering count, …) without knowing the whole system. |
| Owner | Product owner (decisions settled 2026-12-17: all as recommended + sidebar block; see §6 "Answers") |
| Sources | `AGENTS.md`; the specs in `documents/specs/`; `documents/agents/`; `documents/backlog.md`; `ui/src/**` and `src/**` as at `main` `5400946` (2026-12-17) |
| Seams proposed (to-spec step 2) | See §5 Testing Decisions — **agreed with the spec approval (2026-12-17)**; carried into the published spec as "Agreed seams" |
| Grill seat | `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (off-peak, 2026-12-17); rung 1 `opencode/deepseek-v4.1-flash-free` failed on the free pass limit and is disabled for the day; round in §6 |
| Grill answers | Owner, 2026-12-17: **all as recommended** (Q1–Q18) — recorded in §6 "Answers"; no alternative was chosen, all alternatives listed in the round remain rejected. Direct owner instruction same day: **sidebar menu of the top 3 most-used workflows likely on this page, pre-prompting and initiating the workflow in the floating chat window** (§1, §2.7, §3.9, §4, §5). Second direct owner instruction: **the AI LLM must be defined by admin, with a 3-step (3-level) priority setting against top models that the user toggles to improve intelligence; model identity is unknown to the user** (§1, §2.8, §4, §5). Third owner clarification: **the settings require an admin role in target, but are open to any authenticated officer for now, until the per-officer authorization/auth feature lands** (§2.8 G-61, §5, §6 Answers). |

---

## 0. How to read this document

1. **§1 Refined proposition** — what the assistant is, in one page.
2. **§2 Adoption gotchas** — the research: every rule, gap and trap the repo already fixes that a
   "chat to every page + voice + generative UI" build must satisfy (`G-01`…`G-64`, including the
   sidebar suggested-workflows block in §2.7 and the admin-defined model priority / 3-level
   intelligence toggle in §2.8).
3. **§3 User workflow catalogue** — tasks extracted from the built features and specs, in the words an
   officer without system knowledge would use, with what the assistant may do on each (`WF-M01`…),
   plus the initial sidebar top-3 suggestion list per page (§3.9).
4. **§4 Refined mock states** — the original five states, corrected to the real shell, real Fluent UI
   rules and a working hookup, plus the sidebar suggested-workflows block and floating chat window
   (the original preview's fictional FAB group, regex router and USSD voice modal are removed).
5. **§5 Spec draft (`to-spec`)** — the spec synthesised with the `to-spec` skill's template. `to-spec`
   synthesises what the conversation and the repo already know; it does **not** interview. The
   settled decisions from §6 Answers are written into it; the alternatives remain recorded as
   rejected. The **owner-approved published spec** is `documents/specs/member-registrations-assistant.md`
   (2026-12-17), which carries the same text plus the Acceptance Criteria AC-1…AC-22.
6. **§6 Grill round and answers** — the `grill-me` / `grilling` round written by the `grill-flash`
   seat, plus the owner's answers of 2026-12-17 (`all as recommended`, and the sidebar suggested-
   workflows instruction).
7. **§7 Next steps** — the path from this document to an approved spec, mock and build.

Legend used in §3: **Built** = page/dialog calls the API today; **Spec** = specified in a spec but no
call site found in `ui/src`; **Placeholder** = renders `PlaceholderPage`; **Dev** = development-only.

---

## 1. Refined proposition

**One sentence.** Add a shell-level, page-aware **action-first** assistant (not a general chatbot) that
turns "I need to add a member who has no phone", "verify this member", "record yesterday's attendance",
or "who hasn't been called this month?" into a guided completion of the existing workflow — by
explaining, navigating, opening the owning dialog prefilled, and asking the API through the same
validated routes an officer's click uses. The owner's settled answers (§6) make this a hybrid
deterministic-palette + server-side model assistant, propose-and-confirm, with voice opt-in.

**Shape.**

- **Entry point on every officer page.** One Fluent `Button` launcher in the shell (single FAB per Q2;
  placement must not break FR-9a's page action grammar or the shell contract). No entry on `/connect`
  unless signed in; no entry on the public member acceptance page (`/v`).
- **Sidebar suggested-workflows block (owner, 2026-12-17).** In the sidebar on every signed-in page, a
  small "Assistant" block lists the **top 3 workflows most likely on this page** (curated from the
  capability registry per page/context; later ranked from aggregate action-audit counts, Q13 — no prompt text or member data in the ranking). Clicking a
  workflow opens the **floating chat window** if closed, pre-prompts the workflow as the officer's
  opening message and **initiates** it for the current page context — the assistant then proposes and
  opens the owning dialog prefilled; the click never itself performs a write or bypasses a confirmation
  tier (Q7/Q9). In the collapsed 56 px sidebar (and the narrow-viewport rail) the block collapses to one
  accessible icon button whose Fluent `Menu` holds the same three workflows and "Open Assistant".
  Details and initial lists: §2.7, §3.9, §4.
- **One floating chat window**, not a second form. It shows the transcript, the current page context
  ("Member M-1001 · Example Member"), the composer, a microphone toggle (voice input) and a read-aloud
  toggle (audio output). It is **non-modal** by default so the page stays interactive; any modal child
  is opened through `DialogShell`; a drawer-shaped panel composes `DrawerShell`.
- **Deterministic palette first; a model loop for free text (Q4).** A typed command palette over the
  capability registry covers navigation and the known safe verbs without any model. Free text goes to a
  server endpoint behind the gateway (`/gateway/v1/assistant/*` → `/v1/assistant/*`), which calls the
  model through a provider-agnostic adapter and returns a schema-validated intent or UI directive; the
  client executes only through the capability registry. The model never calls the API itself; the
  model proposes and the client/officer confirms (Q7) — reads may auto-run. The model sees only the
  current page's context and bounded, minimised tool results (Q5); it never sees the register in bulk
  and never holds the API bearer; provider = named data processor, no-training/no-retention, DPA before
  production. Provider failure/rate limit/budget exhaustion degrades to the palette with a visible
  notice (Q15).
- **Admin-defined model and 3-level intelligence toggle (owner, 2026-12-17).** The admin chooses which
  top models serve the assistant and sets an ordered **priority list for each of three levels** (Level 1
  → Level 3, lowest → highest intelligence). The browser sends only the level (a validated enum); the server resolves
  the level to the admin's ordered provider/model candidates through the provider-agnostic adapter,
  tries them in order and degrades to the deterministic palette if none answers. Model selection
  itself follows the repository's existing seat instructions; this initiative adds no model-selection
  rule. The officer sees a simple three-step intelligence toggle in the floating chat window (Fluent control; e.g.
  `Quick` / `Thoughtful` / `Deep`) to raise the model's capability; **model
  names, providers, priority order and settings are unknown to the user** — they never appear in the
  client, responses, error copy or user-facing logs. Until the admin configures the mapping, model calls
  are unavailable and the palette still works. The admin surface is an Admin-section settings page
  (proposed `/admin/assistant`; Postgres-backed, audited with the derived actor, `no-store`, keys stay in
  env per Q17). The owner confirmed (2026-12-17) the settings require a privileged **admin role** in
  target, but **make it open for now, until the auth feature gets in**: until the per-officer
  authorization/roles feature lands the page is open to any authenticated officer (audited; no
  admin-only claim in the UI), with the admin-role gate recorded as a tracked follow-up that switches
  on without a schema change when that feature lands (G-61).
- **Generative UI = a versioned typed `UiDirective` schema (Q8)**, not generated HTML. Component ids
  resolve to a closed renderer registry of existing Fluent surfaces (`DialogShell` dialogs,
  `DrawerShell` drawers, `MemberPicker`, `ContactsDialog`, `AssignShepherdDialog`, `ReasonDialog`,
  `ConfirmDialog`, `PublishDoor`, `MemberNotificationDrawer`, …); no arbitrary HTML/JS/URLs; unknown
  directives fall back to text + the palette. Untrusted member/template text is data, never
  instructions; server and client validate (Q14).
- **Actions stay owned by the domain (Q9/Q10).** A fixed four-tier confirmation table sits in the
  capability registry: read (no confirm), low (preview then confirm), high (typed phrase or the
  existing gate), and voice may never satisfy a typed confirmation. Writes default to opening the
  existing shared component prefilled; destructive/publish actions reuse the existing dialog and gate
  verbatim (purge typed member number; large-SMS typed acknowledgement; `PublishDoor`; reason-required
  acts). A workflow with no shared surface is not assisted until one exists. Where the assistant calls
  a route itself it sends the same body, ETag, idempotency key and problem+json mapping.
- **Voice is an adapter, not a second workflow (Q6).** Typed input is primary and always available.
  Voice input/output is opt-in per session and **off by default**, behind an explicit consent line that
  names the processor (Chrome SpeechRecognition sends audio to Google); feature-detect and fall back to
  typing; no speech package until a §16 approval; if the privacy boundary requires it, STT moves
  server-side in a later round. Speech-to-text fills the editable composer (never auto-submits);
  text-to-speech reads the assistant's own sanitised reply on an explicit click, stoppable, with a
  visible text equivalent.
- **Wave order (Q11) and exclusions (Q12).** Wave 1: read/navigate + safe prefill (including the
  sidebar top-3 for available Wave-1 capabilities); Wave 2: officer-initiated verification, attendance
  recording, offering count (preview then confirm); Wave 3: notification compose/publish and USSD
  registration approval behind the high-risk gates; member purge last (typed confirmation only).
  Excluded: member portal beyond `/v`, USSD handset/Simulator, unbuilt `/admin/audiences`, placeholder
  `/admin/ministries` and `/admin/defaults`, and visitor promotion until the promote route is in
  `openapi.json` — each says "not available yet" rather than faking.
- **Persistence and audit (Q13).** The conversational transcript is session-only (in memory; cleared
  on sign-out/expiry; never in localStorage/URL/logs). A server-side **append-only action audit** row
  (actor derived by the gateway, intent, capability id, target, timestamp, outcome) records assistant
  actions, with a member-purge hook for any row carrying that member's PII; it is a new table and a
  migration (a hard gate that needs its own round pre-authorisation under AGENTS §17). No prompt
  containing member PII is logged.
- **Rollout (Q18).** Feature-flagged and off by default; built and tested first in local Compose/dev;
  no production exposure until the spec is approved and `0813`-reviewed, a signed mock covers each
  state, the §16 dependency decision is recorded, and the PR runs the Tier 2 gates. No feature-flag
  switch exists today — it is a new mechanism this decision introduces.

**What changes in the original preview.** The old `chat-directive-panel.md` described a "floating
chat + audio directive panel for member-facing pages", with a fixed bottom-right FAB at
`z-index: 9999`, an "existing FAB group" hookup, keyword regex routing, and a "USSD page full-screen
modal" for feature-phone members. None of those hookups exist in the code, the pages named are
officer pages, and the USSD surface cannot carry browser voice. §2 lists the rules; §4 redraws the
states; §5 synthesises the spec.

---

## 2. Adoption gotchas

Each entry names the rule it comes from and what it means for the assistant. Rule citations use the
spec names as written in this repo (`UI` = `member-registrations-ui.md`, `API` =
`member-registrations-api.md`, `MR` = `member-registrations-member-record.md`, `N` =
`member-registrations-event-notifications.md`, `USSD` = `member-registrations-ussd.md`, `Periods`/
`Events`/`Offerings` = the event specs). `G-01`…`G-56` were written before the owner's answers of
2026-12-17; `G-57`…`G-60` (§2.7) record the sidebar suggested-workflows instruction of the same day,
and `G-61`…`G-64` (§2.8) the admin-defined model priority / 3-level intelligence toggle instruction.

### 2.1 Surface, shell and scope

**G-01 — The preview's wiring is fiction; the real surfaces are the shell and `PageFrame`.**
There is no FAB group, no `ChatDirectivePanel`, and no `startVerification` / `addMinistry` /
`openContactsDialog` export in `ui/src` (grep). `MemberDetailPage` and `MembersPage` are officer
pages built on `AppShell` (56 px top bar, 260/56 px contextual sidebar, one content slot) and
`PageFrame` (breadcrumb, title, action row). The old "Member: John Doe | Attendance | Subscriptions"
header and `z-index: 9999` floating button are not the shell. *Consequence:* the hook point is the
shell and page frame, not an old prototype header.

**G-02 — Every routed page is inside one shell; `/connect` shares it and the public acceptance page
does not (UI FR-1, FR-11, FR-25b).** `AppShell` wraps all routes including `/connect`; the
session-gated routes are under `RequireSession`. The member acceptance page is a separate entry
(`ui/src/portal/`, served at `/v` or `/v.html`) outside the `#/` router and must render no member
data before acceptance. *Consequence:* a shell-level launcher must be hidden/no-op on `/connect` and
must not be added to the acceptance page; "every page" means every **signed-in officer** page.

**G-03 — Page actions have a grammar the assistant must not break (UI FR-9a, D12; P-1).** Page
**verbs** live in one `Actions` menu (or a single visible primary verb); **utilities** such as
`Refresh` are bare icon buttons that lead the run and are never menu items; a form renders no
`Actions` menu. A global "assistant" entry is neither a page verb nor a utility; putting it in
`PageActions` would invent a fake verb on every page and break the one-verb rule. *Consequence:* the
entry is a shell-level affordance or its own ruled widget (grill Q1/Q2), not a member of `PageActions`.

**G-04 — Some "pages" are placeholders, dev-only or unbuilt; the assistant must degrade honestly.**
`/admin/ministries` and `/admin/defaults` render `PlaceholderPage` (`router.tsx`); `/admin/audiences`
is specified (UI FR-42d) but not routed; `/ussd/simulator` is `devOnly` and hidden from the deployed
sidebar (`navigation.ts`); retired routes (`/events/series*`, `/ussd/headcount`, `/imports/attendance`)
redirect. A mock or reply may not invent a control that does not exist (lesson 2026-11-15). *Consequence:*
on a placeholder page the assistant may navigate or explain, never claim a missing action; tools
address canonical routes and current vocabulary (event parent, not series).

**G-05 — There is no member web portal, and USSD is not a browser surface (MR Phase 3; USSD
"USSD session and menu tree"; UI FR-25b).** The member-facing surface is the public acceptance page
only; USSD is a 182-character GSM 03.38 menu tree on feature phones, with a 3-minute Postgres session
and fixed `9 Back` / `0 More` / `00 Main` and budgets (16/60/182). The USSD Simulator is a dev console
over provider adapters. *Consequence:* delete the preview's "USSD page → full-screen modal → voice-
driven navigation for feature-phone members"; the operator USSD pages are ordinary officer pages and
may get the same assistant as any other.

**G-06 — A focus trap and "complete workflows on the page" contradict each other (UI NFR-1; P-3).** A
modal `Dialog` traps focus and makes the page inert; a non-modal panel that drives/prefills page
controls must not trap focus or steal focus on each message. *Consequence:* decide the panel's
modality (grill Q2). If modal, the assistant can only act inside itself; if non-modal, focus returns
to the composer on close, `Escape` closes only the assistant layer, and nested dialogs are
`DialogShell`s that return focus to the assistant.

**G-07 — A cross-page pattern needs a live instance before `ui-patterns.md` admits it (UI patterns,
"What admits a pattern", rule 4; provenance/gate).** `ui-patterns.md` records recurring grammar only
with at least one live instance; its gate is owner approval + a `0813` review (it is not §10a
protected). The preview's "No changes to ui-patterns.md — this file stands alone" is therefore
premature once the surface exists. *Consequence:* the owning spec FR carries the first rules; the
pattern entry waits for the first live instance, or the round records why it is not a pattern.

### 2.2 Security, privacy, audit and data protection

**G-08 — The browser holds only a session credential; the API bearer stays server-side (AGENTS §6;
UI FR-12–FR-19; `src/authn`, `ui/src/api/gateway.ts`).** Every request goes to the gateway
(`/gateway/v1/*` → `/v1/*`) with `Authorization: Bearer <session>`; the gateway holds the API bearer
and derives `X-Actor-Id`; the browser must never send `X-Actor-Id`; the bearer is absent from the
bundle, `localStorage`, cookies, URLs, logs and screenshots; `401`/`403` clears the session and goes
to `#/connect?reason=expired`. *Consequence:* an LLM cannot be called from the browser with a server
key (the key would ship in the bundle), and the UI cannot import a provider SDK that needs one. The
model call lives in a server route under `/v1` behind the same bearer; the UI calls that route with
the session credential only. A client-side rules-only router needs no route but no model either.

**G-09 — Sending member data or voice audio to a third party is the data-processor question (AGENTS §6
and §16 final paragraph; UI NFR-4).** §16 names "a server-side call to a third-party service" as the
data-processor question to put in the grill. Member data includes names, DOB, contacts, giving and
welfare claims, shepherding feedback, notification bodies, and the pending registration request. Chrome's
SpeechRecognition sends audio to Google's servers; any hosted LLM/TTS does the same with text. *Consequence:*
the grill must settle what may leave the server (grill Q4), with minimisation, masking, retention,
region and no-store; the default posture sends only the current page context and bounded tool results,
never the register, never a raw contact value, never an OTP, never a session credential.

**G-10 — No PII in client storage, URLs, logs or analytics; sign-out clears everything (UI NFR-3/NFR-4,
FR-53/57, FR-18, AC-26).** Only the short-lived session credential sits in `sessionStorage`; member and
contact data stay in memory/TanStack Query; `Cache-Control: no-store` is respected; contact values are
never in the grid or list responses. *Consequence:* the transcript must not be written to
`localStorage`/`sessionStorage`/IndexedDB or a URL; it is in-memory and is cleared on sign-out with the
query cache. A deep link or share link must not encode member data (no `?member=…` chat routes).

**G-11 — Verification is a register→channel→acceptance-page flow; the assistant must never see or ask
for the code (MR Phase 3, MR-21/MR-23–MR-31; `member-verification-initiation.md`).** The register picks
the first unproven owned contact (email → WhatsApp → phone); the acceptance page (`/v#t=<token>`) is
the only six-digit entry; `Verify membership` shows the masked destination, completion route and
expiry, never the code; `Confirm member` needs a reason (audited); `Revoke verification` withdraws
every proof with a consequence confirmation; `409 already_verified` / `no_own_contact`, `429`
(60 s / 5 h shared counters in Postgres), `503 delivery_unavailable`; every message carries code +
link and the link never verifies alone. *Consequence:* "verify this member" means *start the code* or
open the existing dialog; the assistant never prompts for or echoes an OTP and never claims the
member is verified; the acceptance page stays the only completion surface.

**G-12 — Typed confirmations cannot be given by voice or a sentence (UI FR-28/54; N N-3, FR-46, FR-50,
FR-98; MR-31).** Member **Purge** requires typing the exact member number (`{ confirm: memberNo }`,
irreversible PII-erasure warning); making/Revising a plan whose SMS reach exceeds
`notification_defaults.sms_confirm_threshold` (default 250) requires the typed `acknowledgement`; a
lift of a mute/block records `authorised_via` + the member's `reference`; confirm/reject/cancel/reassign/
dishonor need a reason. A spoken "yes" is not a typed member number or typed count. *Consequence:* the
assistant routes these to their owning dialogs (`ConfirmDialog`, `ReasonDialog`, `LiftPreferenceDialog`,
the purge dialog, `PublishDoor`'s pick/typed-check dialogs) and stops there; voice cannot confirm a
destructive act.

**G-13 — History is append-only; only member purge deletes (AGENTS §5; API routes; MR Phase 3; N
FR-35–37).** Shepherding calls have no update/delete (correction = new call); member status events,
confirmations, pledge events, contributions, offering terms, recurrence exceptions, notification
revisions/instances/deliveries and preference events are append-only; mutes/blocks are revoked. The
sole hard delete is member purge (PII erasure), which erases settings, mutes, blocks and inbox and
clears delivery destinations, while audit rows survive with a null member id. *Consequence:* no tool
may expose an edit/delete that the API refuses; a retry/replay is a new row under `replay_not_valid` /
`delivery_not_retryable` / `batch_too_large` rules; any transcript/feedback store must join the purge
contract or hold no member PII.

**G-14 — V2 has no per-officer authorization; the actor is derived (UI "Users and Jobs"; UI FR-16;
N FR-38).** Every authenticated officer can read and write the whole register; the UI must not imply
otherwise. Audit attribution is trustworthy because the gateway derives `X-Actor-Id`. *Consequence:*
the assistant must not gate by role or say "you can't do that" from a guessed role; it surfaces the
API's role refusals (`not_presbyter`, `not_senior_presbyter`, `not_shepherd`, `not_eligible`) and writes
through the same domain routes so the audit rows record the real actor and time.

**G-15 — Purge and masking reach any new store and every response (N FR-36, FR-35; MR-21; AC-27).**
Destinations are masked in every response, log and error; no production log line contains an OTP;
member purge erases preference and inbox stores. *Consequence:* assistant logs, traces, prompt logs
and analytics must be PII-free and never carry raw contacts, codes or tokens; if a new store keeps
member text it is added to purge and retention; masking applies to assistant replies too.

**G-16 — Sessions, rate limits and throttles live in Postgres, not memory (AGENTS §6; API AC-28;
MR-27).** The verification throttle is 60 s / 5 h per member shared across officer and member paths;
login rate limits and all USSD session state are in Postgres; a per-instance cache is not authority.
*Consequence:* an assistant/model rate limit and quota counter must be Postgres-backed across
serverless instances; the assistant must not loop around `429 too_many_requests` or re-send
verification codes; a retry policy belongs on the server and must honour the same counters.

**G-17 — Mid-session expiry and gateway boundary rules (UI FR-17; API AC-23/24; AGENTS §6).** A
`401`/`403` clears the session, sends the officer to `#/connect?reason=expired` and does not retry with
the rejected credential; the gateway proxies only `/v1` and rejects unlisted origins. *Consequence:*
an in-flight assistant tool call during expiry fails; drafts or confirmations must not replay after
re-login; the assistant route lives under `/v1`; the UI never falls back to calling the API directly.

**G-18 — Prompt injection and untrusted content (API validation rules; UI FR-53/57; AGENTS §6).** Tool
results, member names, notes, claim reasons, shepherding feedback, notification bodies, imported
cells and pasted text are **data**, not instructions. The model may only choose from an explicit tool
allowlist with server-side Zod validation; it never picks arbitrary URLs, headers, actor ids or
routes; errors are sanitised (`application/problem+json`, no stack/SQL); model output is never rendered
as raw HTML/JS (no `dangerouslySetInnerHTML`). *Consequence:* the system prompt, tool layer and
component renderer each enforce that boundary; a voice transcript is untrusted input too.

### 2.3 UI system, component-first, mock parity and accessibility

**G-19 — Fluent UI v9 first; hand-rolled controls are defects (AGENTS §16; UI patterns P-3/P-4;
component-first §6).** `Button`, `Input`, `Textarea`, `MessageBar`, `Spinner`, `Badge`, `Tooltip`,
`Dropdown`, `Dialog`, `Table`, `Card`, `Divider`, `Text` and their siblings compose directly with
tokens (`makeStyles`); semantic HTML stays for landmarks/headings/lists; a bespoke re-implementation
of a control Fluent provides is a P1 review finding; a second UI library is banned. *Consequence:* the
preview's emoji glyphs, bare `<button>` FAB, `contenteditable` and hand-built panel are replaced with
Fluent primitives and `@fluentui/react-icons` (`ChatRegular`/`MicRegular`/`SendRegular`/`StopRegular`/
`DismissRegular`, filled variants for recording). The preview's own anti-pattern row about
`contenteditable` was right; its other rows need the same treatment.

**G-20 — Every dialog composes `DialogShell` (P-3); every drawer composes `DrawerShell`** (introduced
in round `notifications-deliveries-drawer`; `DialogShell.tsx`/`DrawerShell.tsx`, both presentational
wrappers over Fluent's own `Dialog`/`OverlayDrawer`, keeping focus/Escape/ARIA in the library). The
preview's "Panel composes Fluent Dialog directly (P-3 pattern)" misstates P-3. *Consequence:* the
assistant panel must choose a Fluent primitive that matches its modality; if it is a docked panel or
drawer, a `DrawerShell` extension (e.g. a side/position prop) is a component contract change for the
grill and round doc, with the attempted Fluent component and limitation recorded if a custom shape is
ruled out (AGENTS §16). Do not call `DialogSurface`/`OverlayDrawer` directly.

**G-21 — Component-first triggers and ownership (component-first.md §2–§5).** A design/spec-named
component has a gate: grill first (name, props, call sites, ARIA), draw states, two-call-site rule at
birth or owner exemption; cross-page components live in `ui/src/components/`; a component that fetches
or owns state is a feature component; a single call site stays inline; shared primitives are composed,
not wrapped. *Consequence:* the assistant is a feature component (state, session, queries) plus
presentational children; generative UI must reuse `ContactsDialog`, `AssignShepherdDialog`,
`MemberPicker`, `ReasonDialog`, `ConfirmDialog`, `PublishDoor`, `MemberNotificationDrawer`,
`HeadcountDialog`, `ComposeNoticeDialog` etc. rather than cloning their forms in chat.

**G-22 — Accessibility contract (UI NFR-1, AC-23/24; FR-50; AC-2/AC-23).** WCAG 2.2 AA, full keyboard
operation, visible focus, 200 % zoom, accessible names on icon-only controls, `aria-live` for new
messages, focus returns to trigger, `prefers-reduced-motion` skips animations, 360 px viewport with
no horizontal scroll, narrow shell uses `Sections` menu and 56 px rail. *Consequence:* the panel uses
`aria-live="polite"` and announces only new assistant content (not the officer's own echo or a
duplicate of the full audio text); Escape closes the assistant layer and returns focus to the
launcher; nested dialogs return focus to the composer; waveform/lift/slide animations respect
reduced motion; voice output always has a text equivalent; focus is not stolen into the log on every
reply; the `AppShell` route-focus effect stays intact when the assistant navigates.

**G-23 — Copy and labels are governed (P-4; UI FR-53/55).** Officer-facing labels, headings, tabs,
menu items and buttons are Title Case (`Send Message`, `Stop Audio`, `Close Chat`); field labels and
help text stay sentence case; counts follow the label; no CSS `text-transform`; errors use mapped
problem+json copy without stack traces; success toasts auto-dismiss after 5 s, errors persist; no
PII in a toast/log/URL. *Consequence:* the preview's placeholder copy and mixed casing are rewritten;
the product's exact vocabulary is used (`Verify membership`, `Welfare & Services`, `Publish`,
`Presbyter`, `Repeats`, `Mute`, `Block`, `Offering` count, `Notifications`), not invented synonyms.

**G-24 — The two-search-fields anti-pattern and P-2 (UI patterns P-2; preview anti-pattern row).**
The preview says a chat input is "distinct from the Landing filter bar (different corpora, different
purpose)", but P-2 explicitly forbids two search inputs that read as duplicates and puts the landing
filter bar (search first) above the panel. *Consequence:* on a landing with a P-2 filter bar the
assistant composer must be unmistakably separate (own labelled panel/region, not in the filter bar or
the panel head) and not styled as another search box.

**G-25 — Mock parity is mandatory before the first code commit (AGENTS §14; orchestrator-policy "Mock
parity"; rounds README).** A user-visible surface needs a comparison mock: PNG per state (`rest`,
`empty`, `loading`, `error`, `blocked`, `dense`…) in the surface's existing set (or an owner-ruled own
set — a feature set rather than a round variant), a `documents/mock-claims/<set>.json` catalogue with
file/anchor/verbatim quote for each atom, owner sign-off recorded with sha256, a baseline capture in
`ui/e2e/baseline/` in the same round, and `## Mock sign-off` / `## Mock parity` / `Mock coverage:`
lines. `mockups/` is tracked in the repository (since 2026-12-23); the spec/round doc remains the durable record; no
real member data, contacts, tokens or session credentials in a mock or screenshot; a mock may not
invent a control; read a drawing's HTML markup, not its thumbnail (lesson 2026-11-30). *Consequence:*
this file is a research record, not a signed mock set; the states in §4 are target sketches for the
real mock cut, not a sign-off.

**G-26 — The assistant can change existing mock baselines and the shell set.** The shell mock set is
`mockups/v2-shell/`; notifications owns `mockups/notifications/`; the preview's "USSD page full-screen
modal" and "MembersList hover badge" do not exist in any set. *Consequence:* if the launcher changes
the shell chrome the shell states are re-cut and re-signed; a new assistant state is added once per
state, never a duplicate; the request to the owner names the absolute folder and the hash (AGENTS §14).
The preview's "this file stands alone as the design record" ends here.

**G-27 — Tokens, preferences and the date/time formatter (UI FR-45–FR-50; `ui-date-time-formatting.md`).**
Colours/spacing/type come from Fluent tokens; accent/dark mode and date/time preferences persist in
`localStorage` under versioned keys (preferences only, never PII). Dates have three kinds: calendar
dates (UTC, never shift), instants (convert to reader's zone) and wall-clock session times (event
zone, e.g. `09:00 · Africa/Lagos`); components call `useDateTimeFormat`, never `Intl`/`toLocaleString`
directly. *Consequence:* anything the assistant renders or says about dates/amounts uses the shared
formatters; amounts are integer minor units with explicit currency (no floats, no `Number('10.50')`).

### 2.4 Voice and audio

**G-28 — Web Speech API is browser-native, non-standard and not free of third parties (UI NFR-7;
AGENTS §16).** `SpeechRecognition`/`webkitSpeechRecognition` and `SpeechSynthesis` are not standardised
equally across Edge/Chrome/Firefox/Safari; recognition needs a secure context (HTTPS), microphone
permission and a user gesture; support is absent or partial in some supported browsers; Chrome's
recognition sends audio to Google servers. No speech package is installed in `package.json` or
`ui/package.json`. *Consequence:* feature-detect and degrade to typing; disclose the speech service's
data flow (G-09); if a speech vendor SDK or package is added, it is a §16 gated dependency (features,
critical tags, score per candidate, licence evidence against `licence-allowlist.json`, owner approval
naming the package/major/workspace, lockfile in the same commit as the manifest). The preview's
"Web Speech API" is not a dependency, but it is still a data-processor decision when it leaves the
browser.

**G-29 — Voice input is lossy and unsafe for exact data (API AC-4/AC-12/AC-20; Events FR-21; AGENTS
§4; `format/offering-counts.ts`).** Recognition returns interim/uncertain text; names, member numbers,
phone digits, dates, currency amounts and homophones ("verify" vs "verification code", "one zero zero
one") are error-prone; amounts are integer minor units with explicit currency and no floating point;
dates are UTC calendar dates (events `timezone` is the only "today" override for that event). *Consequence:*
voice never auto-submits a write; the transcript is shown in the composer for correction; the assistant
never asks for or accepts an OTP; purge's typed member number, the typed SMS acknowledgement and any
reason-required confirmation cannot be satisfied by voice; `Send`/typing always work with or without a
microphone.

**G-30 — Recording lifecycle and consent (UI NFR-4; AGENTS §6).** The preview's states (start/stop,
timer, 30 s/silence auto-stop, cancel discards) are right in spirit; the missing rules are: explicit
user-started recording only, no always-on/background capture, stop on panel close and on sign-out,
inline error for denied/unsupported/unrecognised, focus returns to the composer, `aria-live`
announcement of state changes, no audio or transcript in logs or browser storage, and no transcript
sent anywhere until the officer submits it. *Consequence:* the recorder is a small state machine over
a speech adapter with a visible consent/recording state; the browser/OS may still retain audio — say so
if a cloud recogniser is chosen. The preview's "auto-stop after 30s or on silence" and "cancel discards"
stand.

**G-31 — TTS is gesture-gated, must be stoppable, and needs a text equivalent (UI NFR-1; preview
State 4).** Autoplay is blocked without a user gesture (and audio must not play automatically on mount);
mobile voices vary; the spoken text must match the visible reply; the officer needs `Stop Audio` and a
text alternative (the message itself), and in a shared office audio is off by default. *Consequence:*
the preview's `[Audio]` toggle (label `Stop Audio` while playing, `lang` set, waveform + reduced-motion
handling) is kept; its anti-pattern row "Audio plays automatically on mount … initial AI greeting
spoken only after panel opens (useEffect)" is corrected to: no automatic speech at all — only an
explicit click. The ARIA live announcement states that audio started/stopped rather than re-reading
the whole message (which would double-speak with the transcript).

**G-32 — Spoken output is not a trust or privacy boundary.** Do not read member notes, claim reasons,
contact values or model-generated instructions aloud unless they are already the sanitised visible
copy; audio can be overheard. *Consequence:* spoken copy is the assistant's own response text,
sanitised once, never raw tool output.

**G-33 — Voice cannot be delivered through USSD or feature phones (USSD spec; UI FR-25b).** USSD is a
text menu with GSM 03.38 budgets and a dev-only simulator; there is no browser, microphone or audio
channel on a feature phone. *Consequence:* remove the preview's "USSD page / full-screen modal /
voice-driven navigation for feature-phone members". A phone/IVR assistant would be a new channel
(telephony provider, data-processor, USSD/voice gateway) and a separate spec — not in scope here.

**G-34 — Voice testing is adapter-first.** jsdom does not implement Web Speech API. *Consequence:*
define a recognition/TTS adapter port with a fake so the states (idle, listening, auto-stop, cancelled,
unsupported, denied, error, playing, stopped) are DOM-testable; assert `aria-live`, keyboard, focus
return and reduced motion; real microphone/speaker and axe remain a manual smoke / browser gate; no
real voices or member names in fixtures.

### 2.5 Generative UI, model execution and the contract

**G-35 — No AI/LLM infrastructure exists in the repo.** Root and UI manifests have no model SDK or
provider, no LLM env var convention; the server is Express on Vercel functions with Postgres/PGlite,
pg-boss queues, Zod contracts and Zod-generated OpenAPI. *Consequence:* adopting an LLM provider (or
a local model) is a §16 gated dependency and an architecture decision: server route under `/v1`, key
management (never in the UI), provider adapter/port with a deterministic test double, timeout/cost/
streaming decision, rate limit in Postgres, graceful failure that leaves the page usable. A pure
keyword/rules assistant needs none of that but answers only the pre-built intents.

**G-36 — Contract, routes and validation are Zod → OpenAPI (AGENTS §1/§11/§12; `parallel-ui-api.md`).**
Zod schemas are the contract; OpenAPI is generated from them; a new assistant endpoint is a
wire-contract change (spec first, snapshot update, conformance; if UI and API run in parallel the
contract freezes first and the UI builds against generated mocks, hand-written mock bodies rejected).
Values are bound parameters; route handlers map domain errors to problem+json; no ORM error reaches a
route; `Cache-Control: no-store` on personal data. *Consequence:* a server assistant route is a
spec-and-contract round (Tier 2, smoke gate for auth/wire/cross-cutting); a UI-only rules assistant is
smaller but still needs a spec for its intents, copy and accessibility.

**G-37 — Generative UI must be a typed catalogue over Fluent/shared components.** The preview gave no
contract for "generative UI". *Consequence:* the model returns only a validated envelope (e.g.
`summary`, `fields`, `choices`, `confirm`, `link`, `open-dialog`) mapped by a client component table
to Fluent primitives and existing shared components; every string is plain text; all actions are tool
ids from the allowlist; unknown types fall back to text; never model-generated HTML/SVG/JS/CSS, never
remote images, never arbitrary links; no second component library; P-1…P-4 and `DialogShell` apply to
generated surfaces too; a generated form's submit is the owning surface's mutation, not a new endpoint.

**G-38 — The preview's regex router is a defect; route by intent/tool, not keywords.** `if
(/verify|code/i.test(text)) await startVerification(...)` (with non-existent imports) misroutes
"verify" (officer verify, member verify, USSD code, revoke) and calls writes with no confirmation,
no ETag, no error handling, no idempotency key. *Consequence:* a deterministic command/intent map for
safe known phrases, a model tool-call loop for free text with confidence threshold, disambiguation
when ambiguous, an explicit "I can't do that here" reply, and per-step results for multi-step asks
(G-43). The preview's hookup block is deleted.

**G-39 — Actions are owned by the existing surfaces; prefer open-and-prefill over re-implementation
(MR-3; component-first; UI FR-29, FR-42e).** Each mutation already has an owning dialog/surface
(`MemberDetailPage` Actions → `ContactsDialog`/`AssignShepherdDialog`/verify dialogs/archive/purge;
`MemberFormPage` steps; `EventDetailPage` occurrence/attendance/import/headcount/attach dialogs;
`TemplateEditorPage`; `ComposeNoticeDialog`; `LiftPreferenceDialog`; `PublishDoor`). *Consequence:*
the assistant's default write path is: validate intent → open the owning surface prefilled → the
officer confirms/submits. Where it calls a route itself (reads, or a write with no owning dialog) it
sends the same body, the fresh `If-Match` for `PUT`, handles `409` conflicts (reload latest / keep),
and invalidates the same TanStack Query keys (watch the backlog's divergent member-detail cache key
`["member", baseUrl, memberNo]` holding either `MemberDetail` or `{ member, etag }`).

**G-40 — Concurrency and consent checkpoints (API "Concurrency and caching"; UI FR-25/26; Events
FR-42g/h; MR-25; N-3).** `If-Match`/ETag on member/event updates; stale `If-Match` → `409` conflict
dialog; reassignment needs `replaceAssignmentId` + reason (`409 currentAssignment`); offering terms
`baseVersion` → `terms_version_conflict`; notification revisions are immutable and slots resolve in
the event timezone. *Consequence:* generated forms carry the read ETag/version they were built from;
assistant cannot retry a stale write blindly or overwrite silently.

**G-41 — Idempotency, no auto-retry of writes and double-submit guards (API AC-12/AC-17; UI FR-40/56;
USSD "final commit is idempotent").** Contributions, pledges and subscription payments carry
idempotency keys; USSD final commit is idempotent by session id; writes must not auto-retry (NFR-5
only GETs may retry twice); optimistic updates only when reversible, otherwise wait for the server;
controls disable while in flight. *Consequence:* any server-side tool retry reuses the same
idempotency key and never mints a second one; an assistant "retry" button must be the officer's
explicit act; a timeout is not a licence to re-POST a create.

**G-42 — Publishing an event is a high-consequence act (N N-1, N-3, FR-46/98; UI FR-42b; `PublishDoor`).**
Publishing (`PATCH { status: 'active' }`, or `Save and publish` from the form) locks the event record,
schedule, audience and venue (`409 event_locked`), and — inside the same transaction — may open plan
revision 1 in force and materialise it; a `revision`-anchored `announce` sends on the next tick.
Refusals `422 template_ambiguous` open a pick (no default), `422 acknowledgement_required` opens the
typed count check, `422 event_has_no_future_occurrence` refuses, and a held publish is a `200` with
`openedPlan: null`. `Return to draft` refuses while a plan is in force (`409 plan_in_force`); a draft
with history refuses schedule rewrites (`409 recurrence_locked`); archived events are terminal
read-only; cancelled occurrences are read-only (`event_draft`/`reason_required`). *Consequence:*
"publish this event" goes through `PublishDoor` (immediate click, dialogs only on refusal, typed
acknowledgement never spoken); it is not a chat-synthesised PATCH. There is no UI control for
Return to draft today — do not invent one.

**G-43 — Multi-step and partial-failure semantics (UI FR-29a, FR-32–FR-39; MR-9; imports FR-32–39).**
A member create can succeed and its subscription or shepherd step fail: the member stays created, the
form stays open, the primary action becomes `Open member record`; contacts are part of the atomic
create (duplicate `409 contact_in_use` names the value and no member is created); imports preview
before commit, enforce 10,000 rows / 1,048,576 bytes and never auto-chunk (all-or-nothing), discard
file contents/rows after success, and batch lookup is session-scoped (no list endpoint); an attendance
import is scoped to one chosen occurrence. *Consequence:* an assistant "do X and Y" sequences tools
with per-step outcomes and reports partial success honestly; it never retries the create on a failed
subscription (that would 409 on member number); an assistant cannot "upload a file" without the file
picker and preview.

**G-44 — The API's refusals are the truth; never paper over them (API "Errors"; `format/write-errors.ts`).**
Stable problem codes include `no_contact_or_guardian`, `guardian_required`, `guardian_not_eligible`,
`guardian_chain_cycle/unreachable/too_long`, `contact_in_use`, `already_verified`, `no_own_contact`,
`too_many_requests`, `delivery_unavailable`, `not_a_visitor`, `visitor_already_registered`,
`event_locked`, `plan_in_force`, `recurrence_locked`, `headcount_only`, `session_closed`,
`offering_expired`, `invalid_amount`, `invalid_expected_date`, `officer_required`,
`pledge_already_terminal`, `not_eligible`, `claim_not_pending`, `period_already_paid`,
`subscription_not_active`, `not_covered`, `not_presbyter`, `not_shepherd`, `not_senior_presbyter`,
`delegate_required`, `session_not_in_event`, `audience_system`, `audience_name_in_use`, `status`,
`reason_required`, `delivery_not_retryable`, `replay_not_valid`, `batch_too_large`,
`preference_not_live`, `digest_unconfigured`, `import_failed`, `event_not_active`, `code_*`. *Consequence:*
the assistant presents the mapped sentence where the officer acted; no guessing, no inventing a workaround.

**G-45 — Known contract gaps the assistant must not trip over (backlog.md; `router.tsx`; API spec).**
`POST /v1/members/{memberNo}/promote` is in the spec route table but absent from generated
`openapi.json` (backlog: "Visitor promotion route absent from the contract"), so no typed client; UI
FR-83's promote/register-visitor controls have no `ui/src` call sites yet; `/admin/audiences` and the
audiences picker/dialog are unbuilt; `/admin/ministries` and `/admin/defaults` are placeholders; there
is no list-batches endpoint, no `GET /v1/subscriptions/{id}`, and no member portal. *Consequence:*
derive the tool list from the actual contract/schema and built UI, not spec prose; closing a gap is a
spec/contract round, not an assistant workaround.

### 2.6 Domain rules the assistant must respect while completing workflows

**G-46 — Members are reachable by contact or guardian chain (MR-38–MR-42, MR-46, MR-50).** Every
member needs at least one own contact or an active `guardian` relationship to a reachable adult
(18+; chain ≤ 3; no cycle/self/descendant; `guardian_required` on removing the last guardian without
own contact; `no_contact_or_guardian` on create/update). Contacts are optional when present; the
create form sends them atomically; the grid never shows values; the edit form shows current values
and `Manage contacts` opens the dialog; `verified` is not a form control; changing/removing a contact
clears its proof; title/gender restrictions apply (`422` on a forbidden title); `titledOn` not in the
future. *Consequence:* "create a member who has no phone" is not a blocker — the assistant explains
the guardian requirement and opens the form/guardian picker; it never invents a contact or bypasses
the reachability rule.

**G-47 — Contacts, proofs and USSD identity.** An owned phone/WhatsApp identifies the USSD member
(possession, not identity); there is no verification gate; an email-only or contactless member exists
but has no USSD identity; an anonymous number keeps the anonymous menu and visitor giving. *Consequence:*
when the officer says "the member can't log in on USSD", check whether the member owns a phone/WhatsApp
contact and explain the identification rule; do not promise USSD for an email-only member.

**G-48 — Events, occurrences, attendance and headcounts (Events spec; Headcount spec; UI FR-30/31,
FR-36a, FR-61).** Attendance is per occurrence date (a non-occurrence date is `422`, shown inline);
`tracksMembers = false` events are headcount-only (`422 headcount_only`) and offer no named attendance;
cancelled occurrences are read-only; imports are captures that never end a session and replacements
keep manual rows; a session stays open until an explicit End session (then all writes `409
session_closed`); headcount lanes (adults, children, visitors, presbyters) are separate observations —
never sum lanes; a correction supersedes only its lane; `mixed` is retired; a presbyter title maps to
one presbyters bucket; open sessions stay open indefinitely; the event's timezone is the only "today"
override. *Consequence:* "record yesterday's attendance" resolves to an occurrence and refuses a
non-occurrence; "take the count" asks which lane; the assistant never adds lanes.

**G-49 — Events and schedules (Events FR-1–FR-9, FR-42a–h; Periods; N-1).** `eventNo` is optional
(server mints `EVT-<year>-<sequence>`); `venueType` cannot be `church`; duplicate dates are `422`;
audience is only `audienceId` (no `ministry`/`presbyterOnly` on the wire); repeating events use a
closed schedule vocabulary (never raw `rrule`), a server-derived 90-day `POST /v1/events/preview`
summary/dialog (never a client-computed count); recurrence exceptions are append-only directives,
rewriting a rule only while the event has no history; an archived event is terminal; an active event
is locked from edits; the edit form shows dates read-only; occurrences and schedule versions are added
from the detail. *Consequence:* event creation is guided through the form + preview, not free-form
rule generation; the assistant must not compute counts locally.

**G-50 — USSD operator actions (USSD spec; API route table).** Codes: issue a 6-digit code for one
session (returned once), list without the plain value, void unused with a reason. Registration requests:
pending only; approve needs `{ memberNo, phoneOwnership, guardianMemberNo? }` (guardian required when
borrowed), reject needs a reason, never creates a member on reject. Clocking: record a clock-in,
delegate session-scoped duty (`not_senior_presbyter`, `delegate_required`, `delegation_exists`).
Offering counts: per session and offering, record/correct integer minor units. Welfare products:
create + active toggle only (eligibility rules fixed at creation). Claims: record (`not_covered` when
the claimant is not policyholder/covered), decide `pending→approved/rejected`, `approved→paid`, total
claimed is approved+paid. Simulator is dev-only. *Consequence:* the assistant opens the owning dialog
and pre-selects member/session; it never shows an issued code in a chat transcript (the plain code is
returned once to the issuing surface), and it respects the phoneOwnership question.

**G-51 — Notifications (N spec; UI FR-49–FR-53).** A plan is the only send trigger; revisions are
immutable; template edits write `revision + 1`; a plan in force freezes `(template_id, template_revision)`;
re-freeze adopts a newer ready revision without moving instances; a change notice is per date and
append-only; deliveries retry only `failed/transport_unavailable`; replay rules refuse `sent`/`change`
notices, past occurrences, muted/blocked members, etc.; bulk retry caps at 100 ids; mutes/blocks are
revoked, not deleted; member purge erases settings/mutes/blocks/inbox; USSD inbox lists pending-first
and marks read without deleting; verification/OTP bypasses blocks/mutes. *Consequence:* "tell
everyone the service is cancelled" is a change-notice composition (per date, owning dialog), not a
new send; "resend that failed message" is the audited retry/replay path; the assistant never says a
message was sent without the delivery row.

**G-52 — Offerings, contributions, pledges and subscriptions (Offerings spec; API "Subscriptions,
payments and claims").** Offerings have versioned terms-of-reference (update active flag only; terms
require `baseVersion` and a reason after v1); event attachments are end-dated, not deleted; contribution
records require member XOR first-time visitor, amount > 0 integer minor units, currency, attached
offering + valid terms version; first-time visitor phone is hashed, no member created until registered;
pledges need an active presbyter officer (`officer_required`), expected date not past, honor/dishonor
terminal, reassign needs a reason, reminders unique by `(pledge, scheduled_for, channel)`, settle
records a contribution; subscriptions are product-based with eligibility checked first
(`not_eligible`), `paidBy` forced/required per product mode, renew extends from
`max(periodEnd, today)`, payments idempotent, claims state machine. *Consequence:* money actions are
dialog-owned, integer minor units, explicit currency; the assistant never converts a spoken "fifty
cedis" without showing the parsed minor-unit amount and currency and getting confirmation before the
owning dialog's submit.

**G-53 — Shepherding (UI FR-58–FR-66; API Shepherding).** Assignments end, never delete; calls are
append-only with no edit/delete (`409` on ended assignment); `calledOn` not in the future; a reached
outcome requires `stillInChurch`; reassignment requires `replaceAssignmentId` + reason (`409
currentAssignment`); the officer must be an active presbyter; archived/purged members cannot be
assigned; the report and roster windows are UTC dates. *Consequence:* "log the call" opens
`LogCallDialog`; "fix last week's call" explains that a correction is a new call; "assign" opens
`AssignShepherdDialog` / row menu.

**G-54 — Imports (UI FR-33–FR-41; API Imports).** CSV/XLSX parsed client-side, preview with first
five rows and row errors before any request, 10,000 rows / 1,048,576 bytes limit (reject with split
guidance, never auto-chunk), attendance import scoped to one chosen occurrence and datetime checked
against it, all-or-nothing with row-named failure, batch result id/kind/rows/checksum/created shown,
file contents discarded after success, only batch metadata may remain in `sessionStorage`, batch
lookup session-scoped. *Consequence:* the assistant may guide the officer to the import page and
explain errors; it cannot upload or confirm a file by voice, and must not claim server-side batch history.

**G-55 — Settings, connect and appearance (UI FR-7/45–FR-50; UI NFR-2/NFR-3/NFR-10).** Accent/dark
mode/sidebar/date preferences are localStorage preferences; the gateway origin is build-time and not
editable; no API-connected pill renders in the shell; client error reporting is opt-in via
`VITE_SENTRY_DSN` and default builds send nothing. *Consequence:* the assistant does not add a
"connected" pill, a token field or an analytics/telemetry call; its own errors obey the shell's error
boundary and copy rules; "sign me out" routes through the existing account menu/sign-out flow (which
revokes the session and clears caches).

**G-56 — Gates and process for the build (AGENTS §2, §3, §7, §8, §10a, §16, §17; orchestrator-policy;
rounds README).** Spec first; a behavioural spec is reviewed by a separate `0813` session before
implementation; owner explicitly approves the amended spec; at least Tier 2 (multi-file, auth-adjacent,
new route, UI) or FreeMode; a worker implements on the worker seat, independent code review, mock
sign-off before the first code commit; `npm run verify` and `smoke` for auth/wire/cross-cutting; a new
dependency needs the §16 evidence and owner approval naming the package/major/workspace; no
commit/push/PR/merge without the owner's explicit verb. *Consequence:* this document is a research
draft, not an approved spec; the next step is confirming the seams (§5), then publishing the spec and
its review.

### 2.7 Sidebar suggested-workflows block (owner, 2026-12-17)

**G-57 — The sidebar is a shell contract; the suggestions block is a shell amendment, not free space
(UI FR-1, FR-3–FR-6, FR-8; `Sidebar.tsx`).** The 260 px / 56 px contextual sidebar renders the active
section's submenu (`nav` labelled `<Section> submenu` with `aria-current="page"` on the active link),
the section header + collapse toggle, and a footer with `DateTimeMenu` + `ThemeControl`; when collapsed
labels hide and each link carries a Tooltip + `aria-label`; below 861 px the top nav becomes
`Sections` and the sidebar is a 56 px rail; sidebar state persists in `mr.nav.v1`. *Consequence:* the
block is its own labelled region in the sidebar (e.g. between the submenu `nav` and the footer), with
its own heading (Title Case, P-4); it never displaces or restyles submenu links, never reuses the
`aria-current` active-link style for a workflow button, keeps keyboard reach and focus visible,
collapses to one icon button with `aria-label` + Tooltip opening a Fluent `Menu` of the same three
workflows (plus `Open Assistant`) in the 56 px rail, is hidden on `/connect` (no session), and is a
re-cut of the shell mock states under mock parity (G-25/G-26). It carries no member PII in labels or
persisted state.

**G-58 — "Top 3 most used" needs a ranking source, and the repo has no analytics by default (UI
NFR-4; Q13; Q18).** Sentry is opt-in (`VITE_SENTRY_DSN`, default sends nothing); there is no product
analytics or telemetry. *Consequence:* the suggestions come from the capability registry's per-page,
per-context ordered list: Wave 1 uses a **curated** top-3 taken from the workflow catalogue (§3.9);
once the Q13 append-only action audit exists, counts per page/workflow (capability id + outcome, actor
derived, no member PII, no free-text prompt logging) may reorder them. Never count prompts, member
data or voice transcripts for ranking. Only capabilities available in the current wave and current
page/context are offered (no placeholder fake actions; no high-risk suggestion before its tier and
owning gate exist); the registry has an "unavailable" state and the placeholder/dev pages offer only
explain/navigate entries.

**G-59 — A sidebar suggestion pre-prompts and initiates the workflow; it is not an auto-execute (Q7
propose-and-confirm; Q9 four-tier confirmation; owner, 2026-12-17).** Clicking an entry opens the
floating chat window if closed, shows the registry-owned canonical pre-prompt as the officer's opening
message and starts the assistant flow for the current page context (e.g. on a member record "Verify
Membership" opens with the member context; on the members list "Find a Member" asks who or focuses the
page's search). No write is performed by the click; the assistant proposes and opens the owning
surface prefilled (`DialogShell`/shared component) per the capability's tier; typed-confirmation acts
still cannot be satisfied by the suggestion, chat or voice. The pre-prompt copy is registry-owned
(not model-generated) and the entry shows only while the capability applies to the current record's
state (e.g. `Verify Membership` vs `Revoke Verification`). If the chat is already open with a
conversation, the suggestion appends its pre-prompt to that conversation (the spec decides whether it
clears first; default: keep the conversation and add the prompt).

**G-60 — The block is discoverability, so it must read as part of the shell at every width (UI NFR-1,
AC-23, FR-4/FR-8; P-4).** Expanded sidebar: a small muted "Assistant" overline + a "Suggested
Workflows" heading and three Fluent `Button`s (or a Fluent list of buttons), each a Title Case verb
phrase matching the product vocabulary; no emoji, no hand-rolled list rows. Collapsed/rail: one Fluent
`Button` (`ChatRegular`/`ChatSparkleRegular`) with `aria-label="Suggested workflows"` (and Tooltip)
opening a Fluent `Menu` (`MenuTrigger`/`MenuPopover`/`MenuList`/`MenuItem`) holding the three entries
and "Open Assistant". After a click, focus moves to the chat composer (or to the owning dialog if the
assistant opens it); if the menu is dismissed instead, focus returns to the trigger. At 360 px there
is no horizontal scroll; reduced motion respected; screen readers hear the region label and the
entries. The block is absent on `/connect` and the public acceptance page.

### 2.8 Admin-defined model priority and 3-level intelligence toggle (owner, 2026-12-17)

**G-61 — "Admin-defined" meets V2's no-per-officer-authorization rule (UI "Users and Jobs"; UI FR-16;
AGENTS §6, §13).** V2 has no roles/permissions: every authenticated officer can read and write the
whole register, and the UI must not imply otherwise. The Admin section today has `/admin/ministries`
and `/admin/defaults` as `PlaceholderPage` and no `/admin/assistant` route; the notification defaults
API is a precedent for Postgres-backed church settings. *Consequence (settled by the owner,
2026-12-17):* the model-priority settings live on an Admin-section page (proposed `#/admin/assistant`,
a new UI surface with spec + mock parity + baseline capture); **the settings require a privileged
admin role in target**, but **for now the page is open to any authenticated officer, until the auth
feature gets in** (owner's words: "it requires admin role alright. make it open for now, until auth
feature gets in"). While open, the UI must not claim an admin-only restriction. The settings are
Postgres-backed, `no-store`, validated with Zod and audited with the derived actor (who changed the
mapping, when, from → to; append-only history if kept). **The admin-role gate is a tracked follow-up:**
build the settings read/write route with an authorization-check seam so the gate switches on when
the per-officer authorization/roles feature lands (that auth feature itself is out of scope here — a
security/auth change and parking hard gate, AGENTS §6/§17); add a backlog row for the gate. Provider
API keys remain server-only env (Q17), never in the settings row.

**G-62 — The model-priority mapping is server-side and opaque to the user (Q4, Q5, Q17; owner,
2026-12-17).** The admin sets the ordered candidates for each of three intelligence levels against
"top models" (provider/model ids known only to the Admin page and the server). *Consequence:* the
client sends only the selected level (a 3-value enum, Zod-validated server-side; no model id, no
provider, no priority index); the server maps level → ordered candidate list, calls the provider-
agnostic adapter, tries candidates in order within that level (a failed/unhealthy candidate falls to
the next in the same level), and degrades to the deterministic palette with the Q15 visible notice if
none answers. The user-facing response, generated-UI payload, error copy, assistant DOM and client
logs contain no provider/model names; the mapping stays in the server and the Admin page. Admin
settings reads (`GET`) and assistant responses are `Cache-Control: no-store`; any assistant action-
audit row (Q13) records the level and capability id (the resolved model may be recorded internally
for operations, never returned to the client). Do not add a user-facing model name or "powered by"
label.

**G-63 — No implicit default model: "must be defined by admin" (Q15, Q18; owner, 2026-12-17).** The
assistant must not silently pick a hard-coded model when the admin mapping is missing, incomplete or
invalid. *Consequence:* an unconfigured level (or a level whose candidates all fail configuration
validation) means the model call is unavailable for that level — the palette/rules path still works,
the assistant explains that a more capable model is not configured yet, and the toggle shows that
state (or is disabled) while the Admin page shows "not configured". The default level (e.g. Level 1
unless the admin sets another default) and the mapping are admin settings; an unknown level value is
rejected `422 validation_error`. The officer's chosen level is a browser preference
(`mr.assistant.level.v1`, versioned and validated like `mr.theme.v1`/`mr.date.v1`; preferences only,
no PII) unless the spec later makes it a server-side per-officer setting; the toggle applies to
subsequent model calls, not to an existing transcript or an in-flight request.

**G-64 — The 3-step toggle is a Fluent control with governed labels, not a model picker (AGENTS §16;
UI NFR-1; P-4; Q6/Q17).** *Consequence:* the toggle is a Fluent `RadioGroup`/`Slider` (three discrete
steps) or three Fluent buttons with `aria-pressed`, placed in the floating chat window (header or
above the composer; optionally mirrored in Settings), labelled in Title Case with plain labels such
as `Quick`, `Thoughtful`, `Deep` and a short sentence that higher levels
use more capable models (higher cost/latency) — never naming a model or provider; keyboard
operable, visible focus, reduced-motion safe, `aria-live` not spammed on change; the 3-level control
and the Admin priority page each need their own mock states (rest/editing/error/unconfigured) under
mock parity. Cost controls (Q17) are **per officer, per level**: rate limit and daily token/context
budget per level, counters in Postgres (no per-instance memory), degrade to the palette at the cap.

---

> **Model selection follows the repository's existing seat instructions** (`AGENTS.md` §3/§17, `documents/agents/seats.json`, `orchestrator-policy.md` "Seats"); this document adds no rule for model selection. The earlier peak-window addition was removed at the owner's direction, 2026-12-17.

## 3. User workflow catalogue

Tasks a user with **no full knowledge of the system** would ask for, extracted from the built UI
(`ui/src/pages/**`) and the approved specs. The "Assistant assistance" column states the maximum the
assistant should do: **explain / navigate** (read-only), **open + prefill** (an existing dialog or
form, officer submits), or **assist** (typed generative-UI summary/steps inside the conversation).
All writes remain owned by the domain and its dialogs. Where the spec exists but no UI call site was
found, status is **Spec** (or **Placeholder**). `API` names the domain endpoint family, not a new
route.

### 3.1 Members (pages: `#/members`, `#/members/new`, `#/members/:memberNo`, `#/members/:memberNo/edit`, `#/members/archived`)

| ID | Officer intent (plain words) | Page / route | Current built surface + API | Assistant assistance | Guardrails |
| --- | --- | --- | --- | --- | --- |
| WF-M01 | "Find Ama Mensah's record." | Members | Search/filters (URL state) → `GET /v1/members`; cursor paging; no contact values in rows | Explain filters; fill search/filters or navigate to detail; disambiguate same-name hits with the member label | Never a client-side copy of the register (AC-11); no contact values; no PII in URL/log |
| WF-M02 | "Find the member with phone 024…" | Members / Find by contact | `FindByContactDialog` → contact search | Open the dialog prefilled with the number; do not echo it in the list/toast/log | Contact values exist only in the dialog response; no copy/persist |
| WF-M03 | "Add a new member." | Add member (`#/members/new`) | 4-step `MemberFormPage` (Person, Church, Relationships/guardian conditional, Review) → `POST /v1/members` (+ optional subscription `POST …/subscriptions`; optional shepherd assignment) | Explain the steps and required reachability rule; open the form prefilled from the officer's words; on partial failure explain the member exists and offer `Open member record` | Atomic create; duplicate member number `409` on field; contacts in create are atomic; reachability via own contact or guardian; no `verified` control; no invented contact |
| WF-M04 | "She has no phone — can I still register her?" | Add/Edit member | Reachability rule + guardian picker (`?guardianEligible=true&forMemberNo=`) | Explain the rule; list eligible guardians/chain; prefill `guardianMemberNo` | Guardian 18+, reachable, chain ≤ 3, no cycle/descendant; `guardian_required`; never bypass |
| WF-M05 | "Fix the member's phone number." | Member edit / Contacts | Edit form + `ContactsDialog` (add/edit/remove/link) → contacts routes | Open `Manage contacts` prefilled; explain proof clearing | Changing/removing a contact clears its proof; duplicate value `409 contact_in_use`; no hard delete of history |
| WF-M06 | "Verify this member's contact." | Member detail Actions | `Verify membership` dialog → `POST /v1/members/{no}/verification/otp` | Open the dialog; read back masked destination, completion route and expiry | Register picks channel (email→WhatsApp→phone); acceptance page only 6-digit entry; never see/ask/type code; shared 60 s/5 h throttle; `already_verified`/`no_own_contact`/`429`/`503` |
| WF-M07 | "This member has no usable contact — confirm them instead." | Member detail Actions | `Confirm member` dialog (reason) → `POST /v1/members/{no}/confirmation` | Open dialog; explain audited attestation and when to use it instead of OTP | Reason required; audited; not a code relay (MR-29/MR-31) |
| WF-M08 | "A phone changed hands — revoke the verification." | Member detail Actions | `Revoke verification` confirm → `DELETE /v1/members/{no}/verification` | Explain consequence (withdraws every proof + confirmation, keeps contacts); open confirm | Never removes a contact; never blocks an identified phone; confirm |
| WF-M09 | "Assign a shepherd to this member." | Member detail Actions / roster | `AssignShepherdDialog` → `POST /v1/shepherding/assignments` | Open dialog; explain presbyter requirement; prefill member | `not_presbyter`; reassign needs `replaceAssignmentId` + reason on `409 currentAssignment`; archived/purged refused |
| WF-M10 | "Add her to the choir." | Member detail / edit | `MemberMinistriesSection` add by code / remove confirm → ministry routes | Show ministry options; open add; explain unassign (keeps history) | Code immutable; ministry delete `409` while referenced; unassign never deletes ministry/history |
| WF-M11 | "Link her husband / guardian." | Member detail Relationships | Relationship add/remove → relationships routes | Open add; pick related member with `MemberPicker`; explain guardian rules | No member hard delete; `guardian_required`; chain/eligibility refusals |
| WF-M12 | "Add a welfare subscription." | Member detail → Welfare & Services | `MemberSubscriptionsTab` add/end/coverage dialogs + `MemberPicker` → subscription routes; product list for create form | Explain product/eligibility; open add/coverage prefilled | Product eligibility `not_eligible`; payer mode rules; household caps/relationship direction; ended rows kept |
| WF-M13 | "Renew her welfare cover / record a payment." | Welfare & Services (`API` renew/payments; UI only add/coverage today) | API routes; no renew/payment control found in `ui/src` | **Spec/API only**: explain it is not on this page; do not invent a control | Renew from `max(periodEnd, today)`; payments idempotent; `period_already_paid` |
| WF-M14 | "Show her attendance and shepherd calls." | Member detail tabs | Overview cards, Attendance tab, Shepherding tab, Notifications panel → member reads | Summarise from the current detail/read (not from a re-query of the register) | `no-store`; counts from the detail; dates via formatter; no contact values |
| WF-M15 | "Show what we sent her and her mutes." | Member detail Notifications panel / drawer | `MemberNotificationDrawer` (Inbox/Deliveries/Mutes & blocks tabs; shared `DrawerShell`) | Open the drawer on the right tab; summarise pending-first | Opening a message sets no read; masked destinations; counts/settings only as the drawer defines |
| WF-M16 | "Archive this member (or restore them)." | Member detail Actions | `Archive` confirm / `Restore` → `DELETE …/members/{no}`, `POST …/restore` | Explain effect; open confirm; after restore navigate to active view | Confirm; archived leaves active views; history preserved; `Restore` only for archived; no hard delete |
| WF-M17 | "Purge this member's data." | Member detail Actions | `Purge` dialog: type exact member number → `POST …/purge { confirm }` | Explain irreversible PII erasure; open the dialog; **stop** | Typed member number cannot be given by voice/sentence; no auto-confirm; navigation away on 204 |
| WF-M18 | "Promote this visitor to active." | Members (visitor filter) | **Spec only** (UI FR-83; API route missing from `openapi.json` — backlog) | **Spec**: explain it is unavailable until the contract/UI lands; do not call an untyped route | `409 not_a_visitor`; status event append-only |
| WF-M19 | "Register the first-time visitor who gave." | Offerings count / contributions (`API /v1/visitors`; spec FR-83) | **Spec only** in UI (API exists) | **Spec**: guide to owner; do not invent | Phone never rendered back; `409 visitor_already_registered` names the member; hash only |
| WF-M20 | "Change the member's title / membership card." | Add/Edit member | Form fields (`titleCode`, `titledOn`, `membershipCardNo`, `presbyterRank`) | Prefill the form; explain restrictions | Gender-restricted title `422`; `titledOn` not future; clearing presbyter flag clears rank; `verified` not editable |
| WF-M21 | "Move her to another shepherd." | Member detail / roster | Reassign dialog (`replaceAssignmentId` + reason) | Open prefilled; explain conflict retry | `409 currentAssignment` needs confirmation and reason; cannot assign archived/purged |
| WF-M22 | "Delete her shepherding call from last week." | Member detail Shepherding | Calls are append-only; no edit/delete | Explain a correction is a new call; open `LogCallDialog` on the current assignment | Append-only (AGENTS §5); `409` on ended assignment; future `calledOn` refused |

### 3.2 Events, occurrences, attendance and headcounts (pages: `#/events`, `#/events/new`, `#/events/:id`, `#/events/:id/edit`, `#/events/:id/notifications`)

| ID | Officer intent | Page / route | Current built surface + API | Assistant assistance | Guardrails |
| --- | --- | --- | --- | --- | --- |
| WF-E01 | "What events are coming up?" | Events list | Date-windowed list (`GET /v1/events?from&to`); no row write verbs; `New event` visible primary + Refresh utility | Explain window; set/navigate window; open an event | Dates UTC calendar dates; event timezone for "today"; status derived server-side |
| WF-E02 | "Create a Sunday service that repeats weekly." | New event (`#/events/new`) | `EventFormPage` (Identity, Audience, Repeats/schedule builder, Preview dates via `POST /v1/events/preview`, Save draft / Save and publish) | Explain fields; prefill closed-vocabulary schedule; open preview dialog | No raw `rrule`; `eventNo` optional (server mints); audience only `audienceId`; no `ministry`/`presbyterOnly`; no client counts; venueType not `church`; duplicate dates `422`; server preview |
| WF-E03 | "Change the event's name/venue." | Edit event | `EventFormPage` (draft only) → `PATCH /v1/events/{id}` (`If-Match`) | Open edit prefilled; explain lock when active | `409 event_locked` when active; stale `If-Match` `409`; active event locked from record/schedule/audience/venue |
| WF-E04 | "Add another meeting date to the schedule." | Event detail | `AddScheduleVersionDialog` / `AddExceptionDialog` / remove exception → schedule routes | Open dialog with the rule context; explain guards | Schedule editable only while draft and no history; `409 recurrence_locked`; periods rule; exception note required for cancelled |
| WF-E05 | "Cancel this Sunday's occurrence." | Event detail occurrence row | `CancelOccurrenceDialog` (reason) → `POST …/occurrences/{date}/cancel` | Open prefilled; explain read-only consequences | Non-empty reason (`reason_required`); draft parent refuses (`event_draft`); cancelled occurrence takes no attendance; read-only |
| WF-E06 | "Publish the event so people can see it." | Event detail / form | `Publish` primary / `Save and publish` → `PublishDoor` → `PATCH { status: active }`; pick/typed-check dialogs on refusal | Explain consequences; open `PublishDoor` (one click path; dialogs only on refusal) | Locks event; can open a plan and materialise a revision (announce may send next tick); `template_ambiguous` pick has no default; `acknowledgement_required` typed count; typed check never spoken; held publish has no `openedPlan` |
| WF-E07 | "Take the event off the calendar." | Event detail | `Archive` (destructive) confirm → `POST /v1/events/{id}/archive` | Open confirm; explain terminal read-only | Archived is terminal; no Restore; history readable; no action on draft archive |
| WF-E08 | "Record who came to the 9am service." | Event detail occurrence | `EventAttendanceDialog` / attendance row actions → `GET/POST/DELETE …/attendance` | Open attendance dialog with occurrence; explain date rule | Date must be an occurrence (`422` inline); cancelled occurrence read-only; `tracksMembers=false` → `headcount_only`; imported rows delete as suppression, manual survive imports; no hard delete |
| WF-E09 | "Import the attendance sheet from the door." | Event detail occurrence | `SessionImportPanel` (file picker, preview, confirm) → `POST /v1/imports/attendance` | Explain scoping and preview; open the panel for the occurrence | One chosen occurrence before upload; datetime checked; 10,000 rows/1 MiB; all-or-nothing; capture never ends session; file discarded after success |
| WF-E10 | "Record the count for the 9am service." | Event detail / SessionHeadcount | `HeadcountDialog` (modes adults/children/visitors/presbyters; corrections; End session) → headcount routes | Ask which lane; open dialog per mode; explain that lanes are never summed | Lanes separate; correction supersedes only its lane; `mixed` retired; ended session `409 session_closed`; open session stays open until explicit End; date/`asOf` window refusals (`AC-33a`) |
| WF-E11 | "Close the session so nobody can edit it." | Event detail | `EndOfSessionConfirm` → headcount/End session path | Open confirm; explain lock | Ended session refuses attendance, import and headcount writes (`409 session_closed`); stays readable |
| WF-E12 | "Attach the building fund offering to this event." | Event detail | `AttachOfferingDialog` / `DetachOfferingDialog` / `TermsDialog` → event offerings routes | Open prefilled; show attached count + names | Attachment end-dated, never deleted; exception per date (`invalid_exception_date`); expired offering refuses gifts; terms versioned |
| WF-E13 | "Tell everyone the plan for this event." | Event plan page | `EventPlanPage` (status surface), `Revise` dialog, `ComposeNoticeDialog`, `PublishDoor` handoff | Navigate to the plan; explain state; open the owning dialog | Plan revision in force only on active event; revision immutable; typed acknowledgement above SMS threshold; change notice per date; no new send invented |
| WF-E14 | "See which events are attached to the building fund." | Events / Event detail | Event detail offerings list; Offerings landing breakdown | Summarise from reads | No contact data; no locally computed counts |

### 3.3 Notifications (pages: `#/notifications/templates*`, `/notifications/deliveries`, `/notifications/plans`, `/notifications/mutes-blocks*`, `/notifications/reasons`, `/events/:id/notifications`)

| ID | Officer intent | Page / route | Current built surface + API | Assistant assistance | Guardrails |
| --- | --- | --- | --- | --- | --- |
| WF-N01 | "Write a notification template." | New template | `TemplateEditorPage` (details, Applies to scope, schedule slots, content per kind/channel, variables, preview, Save draft/Publish, revisions tab) | Explain the editor's sections and variables; open prefilled draft | One shared validation at save/preview/render; no client HTML; `revision + 1` on edit; ready/draft/superseded; no fallback between kinds |
| WF-N02 | "Preview how the SMS/email looks for this event." | Template editor / plan | `TemplatePreviewDialog` / `Preview` (per kind × channel, counts) | Open preview for the chosen kind/channel | Preview per kind/channel; no `default` variant; server renderer |
| WF-N03 | "Publish the template." | Template editor | `Publish` → publish route | Open confirm; explain it supersedes prior ready revision | Only ready revision serves; supersede previous; no effective dates (retired); archived can still edit/re-freeze for existing plans |
| WF-N04 | "Archive this template." | Templates list / editor | `Archive` action | Confirm and explain | Stops new materialisations; existing frozen plans keep rendering; plan in force untouched |
| WF-N05 | "See which messages failed and retry them." | Deliveries | `DeliveriesPage` (filters, failed retry, bulk retry, replay, send failure report; `MemberNotificationDrawer`; `RetryDeliveriesDialog`) | Explain counts (partition); open retry dialog with selection; summarise masked rows | Retry only `failed/transport_unavailable`; `delivery_not_retryable`; bulk max 100 ids; replay rules (`replay_not_valid`); actor recorded per row; destinations masked |
| WF-N06 | "Who has muted alerts or blocked a channel?" | Mutes & blocks | `MutesBlocksPage` (list, filters, row menu) → member detail `MutesBlocksMemberPage` | Open the member's detail; explain scopes/end dates | Landing row shows no lift; lift requires `authorised_via` + member's reference + actor; row revoked not deleted; `preference_not_live`; counts on event (never names) |
| WF-N07 | "Block SMS for this member for 90 days at her request." | Mutes & blocks | `AddPreferenceDialog` (scope/kind checkboxes, channel, duration) → preferences routes | Open dialog prefilled; explain the confirmation notice and audit | Duration 30/90/365 per spec; source admin; audit; purge erases; verification/OTP bypasses blocks |
| WF-N08 | "Lift the mute for this member." | Mutes & blocks detail | `LiftPreferenceDialog` (authorised via, reference) | Open prefilled; explain fields | Reference + authorised_via required; revoked not deleted; `preference_not_live` |
| WF-N09 | "Tell them only the service is cancelled this Sunday." | Event plan page | `ComposeNoticeDialog` (stepper rail: date/why/content/preview; reason picker; per-channel drafts) | Open composer for the date; prefill event values; never auto-send | Per-date append-only change notice; reasons catalogue; preview per channel; cannot compose for a past date; no send without owning submit |
| WF-N10 | "Cancel the whole plan for this event." | Event plan page | `Cancel plan` action → cancel route | Explain future instances stop, inbox/sent rows remain; open confirm | Plan revision in force cancelled; template untouched; re-arm is officer Revise |
| WF-N11 | "Adopt the newer template revision for this plan." | Event plan page | `Re-freeze` action | Explain it writes `revision + 1`, identical slots, moves no instance | Newest ready revision; no instance moved; no acknowledgement |
| WF-N12 | "Which events have a plan in force?" | Plans landing | `PlansLandingPage` (state chips, search, rows) | Summarise; open plan page | Read-only derived state; no invented coverage |
| WF-N13 | "Add/edit/retire a change reason." | Change reasons | `ReasonsPage` + `ReasonEditorDialog` | Open editor prefilled; explain channels it drafts | Stable order; retire, not delete? (row keeps history); spec-defined usage counts |
| WF-N14 | "Change the church defaults (signature, schedule preset, SMS threshold, digest recipient)." | Admin → Defaults | **Placeholder** (`/admin/defaults`); API exists | Explain the page is not built yet; do not invent | Spec FR-31/FR-40/FR-41; settings live in API; deployed cadence read-only when relevant |
| WF-N15 | "Show me the message we sent this member." | Deliveries / member drawer | `MemberNotificationDrawer` (Inbox/Deliveries tabs) | Open the drawer; summarise pending-first | Opening a message does not mark read; masked destinations; `no-store` |
| WF-N16 | "Send the failure digest now." | Deliveries | `Send failure report` page action | Explain configured recipient requirement; open action | `digest_unconfigured` `409`; audited |

### 3.4 Offerings, giving and pledges (pages: `#/events/offerings`, event detail, `#/ussd/offerings`)

| ID | Officer intent | Page / route | Current built surface + API | Assistant assistance | Guardrails |
| --- | --- | --- | --- | --- | --- |
| WF-O01 | "How much came in this month, by member/offering/event?" | Offerings | `OfferingsPage` (window, summary cards, breakdown tabs, member/group totals, `UssdPreview`) → `GET /v1/offerings/summary` | Set window; summarise; explain the USSD preview | One summary request; no contact data; amounts integer minor units + currency; no locally computed counts |
| WF-O02 | "Who hasn't paid their pledge?" | Offerings | `PledgeWorklist` (unwindowed list, expand details, reassign) → pledge list | Filter/read; open reassign with reason | Reassign needs reason and active presbyter; pledge events append-only; expected date rules |
| WF-O03 | "Reassign this pledge to another presbyter." | Offerings | Reassign dialog (reason, new officer) → reassign route | Open prefilled | Reason required; officer active presbyter; append-only event |
| WF-O04 | "Attach the offering to this event." | Event detail | `AttachOfferingDialog` → event offerings route | Open prefilled; show current attached count/names | `offering_already_attached`; expired offering; end-dated detach |
| WF-O05 | "Record the counted offering cash for this session." | USSD Offerings count | `UssdOfferingsPage` + `RecordCountDialog`, `AnnouncedOffertoryDialog`, `PledgeDialog`; `RecordedOffertoriesList` | Open for the chosen event/session/offering; show parsed amount for confirmation | Per session/offering; integer minor units; correction (not overwrite); terms version |
| WF-O06 | "Record a manual contribution for a member." | USSD Offerings count / contributions | `giving.ts recordManualContribution`, `recordPledge` | Open the owning dialog prefilled | Member XOR visitor; amount > 0; attached offering + terms; idempotency key; no retry with new key |
| WF-O07 | "Create a new offering / new terms version." | Offerings (API exists; no create UI found) | **Spec/API only** | Explain not on this page; do not invent | Terms `baseVersion`, reason after v1; immutable terms; active flag only on update |
| WF-O08 | "Honour / dishonour a pledge, or schedule a reminder." | Offerings (API); UI shows status/details/reassign only | **Spec/API only** (no honor/dishonor/reminder controls in `ui/src`) | Explain; do not invent | Terminal statuses; reason for dishonor; reminder unique by date+channel; `pledge_already_terminal` |

### 3.5 Shepherding (pages: `#/shepherding/officers`, `#/shepherding/roster`, `#/shepherding/report`)

| ID | Officer intent | Page / route | Current built surface + API | Assistant assistance | Guardrails |
| --- | --- | --- | --- | --- | --- |
| WF-S01 | "How are we doing on coverage and calls this quarter?" | Church report / Officers | `ShepherdingReportPage`, `ShepherdingOfficersPage` (date window, totals, coverage, officer rows) → report/officers reads | Set window; summarise; open an officer roster | UTC window dates; read-only; no contact values |
| WF-S02 | "Show me who this presbyter hasn't called." | Roster | `ShepherdingRosterPage` (officer picker, tiles, search, follow-up filter, rows with status badge) → roster read | Open the officer; apply follow-up filter; list rows | Contact values only via `ContactsDialog`; never per-row contact values |
| WF-S03 | "Log that I reached Ama today — yes, still in church." | Roster | `LogCallDialog` (calledOn, outcome, stillInChurch, feedback, issue) → `POST …/calls` | Open prefilled with the row's member; ask missing outcome | Append-only; no edit/delete; `calledOn` not future; reached requires `stillInChurch`; `409` ended assignment |
| WF-S04 | "Move this member to another presbyter." | Roster row / member detail | `AssignShepherdDialog` (reassign mode; reason; `replaceAssignmentId`) | Open prefilled; explain the `409 currentAssignment` retry | Reason required on conflict; active presbyter only; no assignment on archived/purged |
| WF-S05 | "End this assignment." | Roster row | Row menu End → confirm → `DELETE …/assignments/{id}` | Open confirm; explain history stays | End, never delete; `409` when already ended; history readable |
| WF-S06 | "Assign a member who has no shepherd." | Roster | Page action `Assign member` / `AssignShepherdDialog` | Open prefilled from member picker | Same rules; `not_presbyter`; no role scoping implied |
| WF-S07 | "Show this member's shepherd and call history." | Member detail Shepherding tab | `MemberShepherdingTab` → `GET /v1/members/{no}/shepherding` | Summarise; open the tab | Read-only; no edits to calls |
| WF-S08 | "Show me the member's contact details." | Roster/member | `ContactsDialog` (read-only from roster, editable from member page) | Open the dialog for the chosen member | Contact values only in the dialog response; no copy/persist/log |

### 3.6 Imports (pages: `#/imports/members`, `#/imports/batches`; attendance import lives on event detail)

| ID | Officer intent | Page / route | Current built surface + API | Assistant assistance | Guardrails |
| --- | --- | --- | --- | --- | --- |
| WF-I01 | "Import the member database from this spreadsheet." | Imports → Member database | `ImportsPage` (format columns, template download, CSV/XLSX parse, preview, errors, confirm) → `POST /v1/imports/members` | Explain columns/limits; navigate to the page; interpret row errors | Preview before send; 10,000 rows / 1 MiB; all-or-nothing; split guidance, no auto-chunk; file discarded after success; batch result shown |
| WF-I02 | "Import the attendance for last Sunday's service." | Event detail occurrence | `SessionImportPanel` (scoped to occurrence) → `POST /v1/imports/attendance` | Open the panel for the chosen occurrence; explain datetime check | One occurrence chosen before upload; captures replace imported rows, manual survive; never ends session; `headcount_only` refused; no per-row event column |
| WF-I03 | "Look up that import batch." | Imports → Batch lookup | `ImportBatchesPage` (session-scoped list + batch id lookup) → `GET /v1/imports/{batchId}` | Open with the id; explain scope | API has no list endpoint; session-scoped only; only batch metadata may stay in sessionStorage |
| WF-I04 | "Download the import template / see the columns." | Imports | `ImportsPage` (format contract + Excel download) → `GET /v1/imports/formats`, `/templates/{kind}` | Navigate/open; explain | Inline column list if template fetch fails |

### 3.7 USSD operator console (pages: `#/ussd/codes`, `registrations`, `clocking`, `offerings`, `activities`, `products`, `claims`, `simulator` [dev-only])

| ID | Officer intent | Page / route | Current built surface + API | Assistant assistance | Guardrails |
| --- | --- | --- | --- | --- | --- |
| WF-U01 | "Issue an attendance code for this session." | USSD Codes | `UssdCodesPage`: purpose (attendance_punch/registration), session/event context, Issue → code shown once; list codes; void with `ReasonDialog` | Explain purpose; pre-fill context; after issue do not repeat the plain code in chat | Single-use, expiring; list never shows plain value; void unused with reason; code display only in owning surface |
| WF-U02 | "Approve the pending USSD registration request." | USSD Registrations | `UssdRegistrationsPage`: pending list, Approve dialog (memberNo, caller's number, phoneOwnership own/borrowed, guardian if borrowed, masked), Reject with reason | Open the approve dialog with the request; explain the own/borrowed question and masked number | Approval asks own/borrowed; borrowed requires eligible guardian; `contact_in_use`/`guardian_*`; reject never creates a member; masked number only |
| WF-U03 | "Reject that registration request." | USSD Registrations | `ReasonDialog` → reject route | Open reason dialog | Reason required; `registration_not_pending` |
| WF-U04 | "Record a clock-in for this member at today's session." | USSD Clocking | `UssdClockingPage`: session attendance list, "Record a clock-in", delegations (senior presbyter, to, reason) | Open prefilled; explain delegation is session-scoped | `not_shepherd`, `already_clocked`, `session_closed`, `not_senior_presbyter`, `delegate_required`, `delegation_exists` |
| WF-U05 | "Record / correct the offering count for this session." | USSD Offerings | `UssdOfferingsPage` + `RecordCountDialog` (correction mode), contribution/pledge dialogs | Open for the session/offering; show parsed amount | Integer minor units; correction supersedes; no float parsing |
| WF-U06 | "What activities are valid for USSD today?" | USSD Activities | `UssdActivitiesPage` (date, channel, eligibility view; today/week lists) | Change view; explain eligibility | Read-only preview; no writes |
| WF-U07 | "Create a welfare product (and activate/deactivate)." | USSD Products | `UssdProductsPage` create dialog + active toggle | Open create prefilled; explain create-only eligibility fields | Code uppercase unique `409`; premium > 0; period/payment mode/covers/relationship rules; eligibility fixed at creation |
| WF-U08 | "Record a welfare claim / decide one." | USSD Claims | `UssdClaimsPage`: member + subscription pickers, record claim (amount minor units, reason), decide approved/rejected/paid | Open prefilled; explain state machine and total claimed | `not_covered`; `claim_not_pending`; `subscription_not_active`; amount > 0; total claimed = approved+paid |
| WF-U09 | "Simulate a USSD session." | USSD console (dev) | `UssdSimulatorPage` (provider, phone, entry, keypad, new-session, clear-log) | Only in local tools; explain it is dev-only | Hidden from deployed sidebar (`devOnly`); dev-only route; never expose to production users |

### 3.8 Admin and Settings (pages: `#/admin/ministries`, `#/admin/defaults`, `#/connect`, `#/settings`)

| ID | Officer intent | Page / route | Current built surface + API | Assistant assistance | Guardrails |
| --- | --- | --- | --- | --- | --- |
| WF-A01 | "Maintain the ministry list." | Admin → Ministries | **Placeholder**; API `GET/POST /v1/ministries`, `PUT/DELETE /{code}` | Explain the page is not built yet; do not invent | Code immutable; delete `409` when referenced |
| WF-A02 | "Manage audiences." | (unbuilt `/admin/audiences`) | **Spec** UI FR-42d; API audiences routes; audiences picker/dialog unbuilt (backlog) | Explain not built | System audiences `409 audience_system`; rule validated by API; no client evaluation |
| WF-A03 | "Check the connection / sign in." | Connect | `ConnectPage` (magic link, fixed gateway origin, health probe) | **No assistant on `/connect`** (no session); typing only in the form | No API bearer/token field; identical response for unknown/inactive; `#/connect?reason=expired` on 401/403 |
| WF-A04 | "Change theme, sidebar or date format; sign out." | Settings / sidebar footer | `SettingsPage`, `ThemeControl`, `DateTimeMenu`; preferences in `localStorage`; sign out revokes + clears caches | Explain options; open settings; "sign out" routes through the account menu flow | Preferences only in localStorage; no member data; sign-out clears transcript/query cache; no token/secret |
| WF-A05 | "Set which AI models serve the assistant and their priority for Levels 1–3." | Admin → Assistant (proposed `#/admin/assistant`; unbuilt) | **Spec** (new Admin settings page; proposed `GET/PUT /v1/assistant/settings`; Postgres-backed, audited, `no-store`) | **Admin settings surface only** (not the user-facing assistant): show ordered model candidates per level and the default level; save the mapping; the user-facing assistant never shows model names (G-61…G-64) | **Open to any authenticated officer for now** (owner, 2026-12-17; admin-role gate is the tracked follow-up when the per-officer authorization/auth feature lands, G-61); `422 validation_error` on an unknown level or invalid mapping; audit records the derived actor; keys stay in env (Q17) |

### 3.9 Sidebar suggested workflows — initial top-3 per page (owner, 2026-12-17)

The sidebar block (G-57…G-60, §4) lists the **top 3 workflows most likely on the current page**. In
Wave 1 the list is **curated** from this table by the capability registry (G-58; `all as recommended`
Q11/Q13); later the Q13 action audit may reorder the per-page list. The registry shows only
capabilities that **exist and apply to the current context** (for example `Verify Membership` only for
a member with an owned unproven contact; `Revoke Verification` when verified; `Publish` only on a
draft event; `Create an Event` only while the wave and gate allow it). A click opens the floating chat
window with the registry-owned pre-prompt started (G-59); it never writes.

| Page (`route`) | 1st suggestion | 2nd suggestion | 3rd suggestion | Notes |
| --- | --- | --- | --- | --- |
| Members list (`/members`) | Find a Member (WF-M01) | Add a New Member (WF-M03) | Find by Contact (WF-M02) | Read/prefill in Wave 1. |
| Member record (`/members/:memberNo`) | Verify Membership (WF-M06) / Revoke Verification (WF-M08) | Assign Shepherd (WF-M09) | Add Subscription (WF-M12) | Context-filtered by the record's proof state; Wave-1 entries open the owning dialog prefilled. |
| Add/Edit member (`/members/new`, `/members/:memberNo/edit`) | Help Complete This Form | Explain Guardian Requirement (WF-M04) | Save and Open Member | The pre-prompt explains the current step; no auto-submit. |
| Archived members (`/members/archived`) | Find an Archived Member | Restore a Member (WF-M16) | Explain Archive and Purge | Restore opens the owning confirm. |
| Events list (`/events`) | Create an Event (WF-E02) | Show Upcoming Events (WF-E01) | Explain Event Status | Window/filter is page context. |
| Event form (`/events/new`, `/events/:id/edit`) | Preview Dates (WF-E02) | Explain Repeats and Schedule (WF-E02) | Save Draft / Save and Publish | Publish entry only in the publish wave and through `PublishDoor`; never typed acknowledgement by voice. |
| Event detail (`/events/:id`) | Record Attendance (WF-E08) | Take Headcount (WF-E10) | Import Attendance (WF-E09) | Draft event swaps in Publish (WF-E06) when allowed; active event's third entry becomes Cancel Occurrence (WF-E05); archived event explain-only. |
| Event plan (`/events/:id/notifications`) | Compose a Change Notice (WF-N09) | Revise the Plan (WF-E13) | View Deliveries (WF-N05) | Notice/compose only when the plan state allows; Wave 3 gate. |
| Notification templates (`/notifications/templates`) | Create a Template (WF-N01) | Preview a Template (WF-N02) | Archive a Template (WF-N04) | Archived row keeps editor link (FR-75). |
| Template editor (`/notifications/templates/:id`) | Preview This Template (WF-N02) | Publish Template (WF-N03) | Explain Variables | Publish through the owning action. |
| Deliveries (`/notifications/deliveries`) | Retry Failed Deliveries (WF-N05) | Send Failure Report (WF-N16) | Replay a Delivery (WF-N05) | Retry/replay only on eligible rows; masks only. |
| Mutes & blocks (`/notifications/mutes-blocks`) | Create a Mute or Block (WF-N07) | Lift a Mute or Block (WF-N08) | Find a Member's Preferences (`MutesBlocksMemberPage`) | Lift opens `LiftPreferenceDialog` (reference + authorised via). |
| Change reasons (`/notifications/reasons`) | Add a Change Reason (WF-N13) | Edit a Reason (WF-N13) | Retire a Reason (WF-N13) | Retire is state change, not delete. |
| Offerings (`/events/offerings`) | Find Unpaid Pledges (WF-O02) | Reassign a Pledge (WF-O03) | Summarise This Month's Giving (WF-O01) | Window is page context; money read-only in summary. |
| Shepherding roster (`/shepherding/roster`) | Log a Call (WF-S03) | Reassign a Member (WF-S04) | Show Follow-Ups (WF-S02) | Officer context from the page. |
| Shepherding officers/report | Summarise This Quarter (WF-S01) | Show an Officer's Roster (WF-S02) | Show Never-Called Members (WF-S02) | UTC date window. |
| USSD codes (`/ussd/codes`) | Issue an Attendance Code (WF-U01) | Void a Code (WF-U01) | Explain Code Expiry | Issued code stays on its display, not in chat. |
| USSD registrations (`/ussd/registrations`) | Approve a Registration Request (WF-U02) | Reject a Registration Request (WF-U03) | Review Pending Requests | Approve asks own/borrowed + guardian when borrowed. |
| USSD offerings count (`/ussd/offerings`) | Record an Offering Count (WF-O05) | Correct an Offering Count (WF-O05) | Record a Manual Contribution (WF-O06) | Amount shown in minor units before submit. |
| USSD claims (`/ussd/claims`) | Record a Welfare Claim (WF-U08) | Decide a Claim (WF-U08) | Explain Claim Statuses | Member + subscription pickers. |
| USSD products (`/ussd/products`) | Create a Welfare Product (WF-U07) | Activate or Deactivate a Product (WF-U07) | Explain Eligibility | Eligibility fixed at creation. |
| Members import (`/imports/members`) | Import Members from a File (WF-I01) | Download the Template (WF-I04) | Explain Import Limits (WF-I01) | File picker + preview stay on the page; no voice upload. |
| Batch lookup (`/imports/batches`) | Look Up a Batch (WF-I03) | Explain Batch Results (WF-I03) | Find Recent Batches (session-scoped) | No server-side list. |
| Settings (`/settings`) | Change Date Format | Change Appearance | Sign Out | Preference controls only; sign-out routes through the account flow. |
| Placeholders (`/admin/ministries`, `/admin/defaults`, `/admin/audiences`) and dev `/ussd/simulator` | What Is This Page? | What Is Not Built Yet? | Find the Related Page | Explain/navigate only; "not available yet" state (Q12). |
| Public/unauthenticated (`/connect`, `/v`) | — | — | — | No sidebar block and no assistant. |

Pre-prompt examples (registry-owned copy, not model-generated): `Verify Membership` → "Verify the
membership of the member on this page." · `Add a New Member` → "Help me add a new member." · `Log a
Call` → "Help me log a call for this officer's roster." · `Compose a Change Notice` → "Help me compose
a change notice for this event."

The admin model-priority settings page (`#/admin/assistant`, §2.8) is a new Admin surface and does
not exist today; while unbuilt, `#/admin/assistant` is not a route and the placeholder/dev suggestion
rule applies — explain-only entries ("What Is This Page?", "What Is Not Built Yet?"), never a fake
save action.

### 3.10 Built vs spec-only quick map

- **Built UI** (pages with real call sites): Members list/detail/create/edit/contacts/relationships/ministries/subscriptions/archive/purge/verify-confirm-revoke, member notifications panel; Events list/form/detail with schedule versions/exceptions/cancel/publish/archive/attendance/headcount/import/offering attachments; Notifications templates/editor/preview/revisions, deliveries + member drawer + retries/replays, plans landing, event plan (revise/cancel/re-freeze/change notices), mutes & blocks (+ create/lift), reasons; Offerings summary/pledge worklist/reassign/USSD preview; Shepherding officers/roster/report/calls/assign/reassign/end; member & session imports + batch lookup; USSD codes/registrations/clocking/offerings count/activities/products/claims/simulator (dev); settings.
- **Spec/API without UI controls found**: visitor promotion + visitor registration UI (FR-83); renew subscription/payments UI (API + some claims UI); offering creation/terms authoring UI; pledge honor/dishonor/reminder UI; notification defaults Admin editor; audiences admin; assistant model-priority settings (`/admin/assistant`); `Return to draft` event control; member attendance recording from member page (recording lives on event page).
- **Placeholders**: `/admin/ministries`, `/admin/defaults`.
- **Dev-only**: `/ussd/simulator`.
- **Not in this app at all**: member web portal beyond `/v`; USSD voice/IVR.

---

## 4. Refined mock states

These are **target sketches**, not a signed mock. Mock parity (G-25) requires PNG states cut from
HTML in a mock set, a claims catalogue and owner sign-off before the first code commit. Names in the
sketches are clearly sample (`Example Member`) and carry no real data.

### State 1 — Closed: shell launcher + sidebar suggested-workflows block

```
+------------------------------------------------------------------------+
|  Church Register                          Members Events …  [Account]  |
+---------------------+--------------------------------------------------+
| SECTION             |  Section / Submenu          [refresh] [Actions]  |
| Members          <> |  Page title                                      |
| ------------------- |  Page content (PageFrame, dense grid)            |
| [nav] All members   |                                                  |
| [nav] Add member    |                                                  |
| [nav] Archived      |                                                  |
| ------------------- |                                                  |
| ASSISTANT           |                                                  |
| Suggested Workflows |                                                  |
| [ Find a Member   ] |                                                  |
| [ Add a New Member] |                                                  |
| [ Find by Contact ] |                                                  |
| ------------------- |                                                  |
| Date and time       |                                                  |
| Appearance          |                                                  |
+---------------------+-------------------------------------[Assistant]--+
|  sidebar 260/56 px; the launcher is a shell-level Fluent Button       |
+------------------------------------------------------------------------+
```

**Expanded sidebar block (new shell region, G-57/G-60).** Under the section submenu `nav` and above
the footer, its own labelled region: a muted "ASSISTANT" overline, a "Suggested Workflows" heading
(P-4 Title Case) and the three Fluent `Button`s (subtle, full-width, left-aligned) from the
capability registry's per-page top-3 (§3.9). The block updates with the route/context (no member PII
in labels; e.g. `Verify Membership` / `Revoke Verification` switch by proof state). It does not alter
or restyle the submenu links or the footer.

**Collapsed 56 px sidebar / narrow rail.** The block collapses to one Fluent `Button`
(`ChatSparkleRegular`) with `aria-label="Suggested workflows"` and a Tooltip; it opens a Fluent `Menu`
(`MenuTrigger`/`MenuPopover`/`MenuList`/`MenuItem`) listing the same three workflows plus `Open
Assistant`. At `< 861 px` the top nav is the `Sections` menu and the sidebar is a 56 px rail — the same
icon + menu. (No separate per-page FAB group: there is one shell-level launcher, Q2.)

**Launcher.** One Fluent `Button` at shell level (launcher placement is a shell spec decision; e.g.
bottom-right above the content inset or the header/account cluster — not a bare `<button>` at
`z-index: 9999` over content). Icon `ChatRegular`, `aria-label="Open Assistant"`,
`aria-expanded="true"` while the floating window is open, focus ring from tokens, tooltip additive. It
and the sidebar block both open the same floating chat window. No pill, no "connected" indicator.

- Hidden on `/connect` (no session) and never on the public acceptance page `/v`. On placeholder/dev
  pages the block shows explain-only entries ("What Is This Page?", "What Is Not Built Yet?") and the
  assistant never invents a missing action (G-04, Q12).

### State 2 — Open: floating chat window (started from a sidebar suggestion or the launcher)

```
+------------------------------------------------------------------------+
|  Church Register                          Members Events …  [Account]  |
+---------------------+--------------------------------------------------+
| SECTION             |  Section / Submenu          [refresh] [Actions]  |
| Members             |  Page title / content stays interactive          |
| [nav] All members   |                                                  |
| ...                 |  (if it helps, the owning dialog opens prefilled |
| ASSISTANT           |   and focused)                                   |
| Suggested Workflows |                          +-----------------------+
| [ Verify Membership]|                          | Assistant [1|2|3] [x] |
| [ Assign Shepherd  ]|                          | Member M-1001 ·       |
| [ Add Subscription ]|                          | Example Member        |
| ...                 |                          |-----------------------|
|                     |                          | You (pre-prompt):     |
|                     |                          | "Verify the membership|
|                     |                          |  of the member on     |
|                     |                          |  this page."          |
|                     |                          | Assistant:            |
|                     |                          | [Card: Verify         |
|                     |                          |  Membership]          |
|                     |                          | Channel: email        |
|                     |                          | Masked: e…@…          |
|                     |                          | Expires: 10 min       |
|                     |                          | [Open Verify Membership] |
|                     |                          |-----------------------|
|                     |                          | [Ask about this page…]|
|                     |                          | [Mic] [Send] [Read Aloud] [Close] |
|  sidebar 260/56 px  |                          +-----------------------+
|                     |  floating window, non-modal by default            |
+---------------------+--------------------------------------------------+
```

**Behaviour.**

- Opens from a sidebar suggestion (which sends its registry pre-prompt as the first message and
  starts the workflow — G-59) or from the launcher (empty composer focused). A nested dialog is a
  `DialogShell`/shared owning dialog; a drawer-shaped panel composes `DrawerShell`. The window is
  non-modal by default (grill Q2): the page and its dialogs remain interactive; if the owner later
  rules it modal, the page is inert while open and the assistant only opens child dialogs. `Escape`
  closes the topmost layer (nested dialog first, then the assistant) and returns focus to the
  launcher or the suggestion trigger that opened it.
- **Page context** is read from the router (`useLocation`, params, query) and the page's current
  selection (member number, event id, occurrence date, template/plan, …) — never from stale DOM or
  cached data. Header names the context (`Member M-1001 · Example Member`); no contact values.
- **Intelligence level (owner, 2026-12-17).** The window header carries the three-step Fluent toggle
  (e.g. `Quick` / `Thoughtful` / `Deep`, Fluent `RadioGroup`/`Slider` or
  three pressed-state buttons; labels Title Case — never model/provider names). The default level
  comes from the admin setting; the officer's choice persists as `mr.assistant.level.v1` (validated
  preference, no PII) and is sent as `{ level: 1 | 2 | 3 }` with the next model call only (no model
  id). If the admin has not configured that level's model priority, the panel says so and the
  deterministic palette still works (G-62…G-64).
- **Messages** are plain text plus typed generative-UI blocks from the closed `UiDirective` catalogue
  (Q8) rendered by the Fluent component map: summary cards, choice lists, a button that opens the
  owning dialog prefilled; never raw HTML/links from the model. Titles/buttons Title Case (P-4);
  member identity uses the shared label; dates/amounts use the shared formatters. `aria-live="polite"`
  announces only new assistant content.
- **Send** disabled while in flight/listening; Enter sends, Shift+Enter newline (`Textarea`, not
  `contenteditable`). **Read Aloud** off by default, starts only by click; **Close** returns focus to
  the launcher (or to the suggestion trigger). If the window was already open with a conversation, a
  sidebar suggestion appends its pre-prompt to the conversation (G-59).
- Generated UI never renders raw HTML/links from the model; it maps validated blocks to Fluent
  components. A generated "open dialog" hands off to the existing `DialogShell`-based dialog.

### State 3 — Listening (voice input)

```
+---------------------------------------------+
|  Composer:  [listening indicator] 00:05      |
|  "Verify this member…"  (interim transcript) |
|  [Stop Listening]  [Cancel]                  |
+---------------------------------------------+
```

- Explicit start only (mic button) — a user gesture is required; visible recording state and timer;
  auto-stop after 30 s or silence; `Cancel` (or `Escape`) discards the transcript.
- Permission denied / no microphone / unsupported browser / recognition error: inline
  `MessageBar`-style error with a retry action and focus returned to the composer; the recorder
  returns to idle. Transcript is editable in the composer before sending — never auto-submitted.
- Voice can start a read ("how many members…") or open an owning dialog, but never submit a write,
  never supply an OTP, never satisfy a typed-confirmation step (G-12/G-29). `aria-live` announces
  listening/stopped states, not the full transcript on every interim word.

### State 4 — Speaking (audio output)

```
+---------------------------------------------+
|  Assistant: "The member has a code sent to  |
|  the masked email address. Open the link…"  |
|  [Stop Audio]   (waveform, reduced-motion)    |
|  ARIA: "Assistant audio started." / "…stopped." |
+---------------------------------------------+
```

- Started only by an explicit click on **Read Aloud** (`SpeechSynthesis`, `lang` set); the button
  reads **Stop Audio** while playing; the visible message is the text equivalent; `prefers-reduced-
  motion` replaces the waveform with a static indicator. The audio announces start/stop in the live
  region rather than re-reading the reply. In a shared office audio is off by default.

### State 5 — Error / unsupported / assistant unavailable

```
+---------------------------------------------+
|  Could not reach the assistant. Try again.  |  (inline MessageBar / error copy)
|  [Retry]  [Use Typed Input]                 |
+---------------------------------------------+
```

- Model/endpoint down, timeout, `429` quota, session expiry, unexpected payload: the page stays
  usable; the error is inline and announced; no stack/SQL/PII; a session expiry follows FR-17
  (`#/connect?reason=expired`); unsupported voice hides/disables the mic with an explanation and
  typing still works. Nothing is auto-retried (writes never auto-retry, NFR-5).

### State 6 — Intelligence level toggle (user) and Admin model priority (admin)

**User — three-step intelligence toggle in the floating chat window (no model names anywhere).**

```
+-------------------------------------------+
| Assistant   Intelligence                  |
|  ( ) Quick                     |
|  ( ) Thoughtful                     |
|  ( ) Deep                      |
|  Higher levels use more capable models    |
|  (and cost more) — model details unknown  |
+-------------------------------------------+
```

**Admin — proposed `#/admin/assistant` (Admin section; model names live only here and on the server).**

```
+----------------------------------------------------------+
| Admin / Assistant                                        |
| Model priority by intelligence level (ordered candidates)|
| Quick:  [1. provider/model-a  v] [+ Add]      |
| Thoughtful:  [1. provider/model-b  v] [+ Add]      |
| Deep:   [1. provider/model-c  v] [+ Add]      |
| Default level: [Level 1 v]   [Save]                      |
| Status: Configured / Not configured   Last changed by …  |
+----------------------------------------------------------+
```

**Behaviour.**

- **User toggle.** Three-step Fluent `RadioGroup`/`Slider` (or three pressed-state buttons) with
  Title Case labels (`Quick`, `Thoughtful`, `Deep`) and one sentence that
  higher levels use more capable models (and cost more); **no provider/model name or "powered by"
  text** anywhere in the assistant DOM, response, error copy or client payload. Default = the admin's
  default level; the choice persists as `mr.assistant.level.v1` (validated preference, no PII) and
  applies to the next model call; a level the admin has not configured is shown as not configured
  (toggle disabled or an inline note) while the deterministic palette still works (G-62/G-63).
- **Admin page.** New Admin-section route `#/admin/assistant` (unbuilt; spec + mock parity + baseline
  capture). It edits the ordered model candidate list per level and the default level through a
  server-side, Zod-validated, audited setting (Postgres, `no-store`); provider keys remain env-only
  (Q17). Under the owner's ruling (2026-12-17)
  the page is **open to any authenticated officer for now** (audited; no admin-only claim in the UI);
  the **admin-role gate** switches on when the per-officer authorization/auth feature lands (G-61).
  Placeholder until built: explain-only, no fake save.
- **Server.** The client sends `{ level }` only (enum validated); the server resolves the level to
  the admin-ordered candidates, tries them in order via the provider-agnostic adapter, and degrades
  to the palette if none answers (Q15). Model selection itself follows the repository's existing
  seat instructions; this initiative adds no rule. Admin reads/writes and assistant responses are
  `no-store`; the action audit (Q13) records the level and capability id (resolved model may be
  internal ops only, never returned to the client).

### Responsive breakpoints

| Width | Behaviour |
| --- | --- |
| ≥ 1024 px | **Floating chat window** (420 px wide, 480–640 px tall; drawn at 560 - owner, 2026-12-17) anchored to the shell launcher, non-modal over the content; page remains interactive; conversation scrolls; the sidebar shows the full Suggested Workflows block when expanded. If the owner later rules a modal drawer, `DrawerShell` width owns the width. |
| 861–1023 px | Floating window over the content (non-modal, or a `DrawerShell` if the owner rules modal); the page behind is dimmed only if modal; sidebar is still 260/56 px. |
| < 861 px | The narrow shell collapses top nav to `Sections` and the sidebar to the 56 px rail — the suggestions block is the single icon button + Fluent `Menu`; the launcher stays reachable; the assistant opens as a full-width sheet (`DrawerShell` bottom/end or a full-screen dialog) with safe-area inset and no page-level horizontal scroll at 360 px (AC-23). |

### Owner amendments (2026-12-17, R2 re-cut)

**Sidebar position (owner, 2026-12-17).** The Assistant block is pinned at the **bottom of the
sidebar, immediately above the Date and time footer**, not directly under the submenu. Expanded: the
labelled block sits last before `side-foot`; 56 px rail and 360 px: the single icon button sits
immediately above the footer controls. Applies to every page that carries the block (member list,
member record, placeholder, Admin). The block still never displaces or restyles the submenu links
(G-57).

**Surface (owner, 2026-12-17).** The desktop assistant stays a **non-modal floating panel** rather
than a full-height side drawer: the officer needs the page (and its right-hand columns) visible while
the assistant explains and hands off, and the repo's `DrawerShell` is a modal Fluent `OverlayDrawer`.
It is roomier than the first cut: **420 px wide, 480–640 px tall (drawn at 560)**, anchored bottom-right
above the launcher. At < 861 px the full-width sheet is unchanged.

**Composer, from the owner's reference image (2026-12-17).** The floating chat composer is one
Fluent-style input container (message field + mic + speaker/Read Aloud), squared with a slight 4 px
radius rather than a pill (owner, 2026-12-17: "keep text input for chat, fluentui look - more
squared, with slight rounded edge"), with a muted line beneath it:
"The assistant can make mistakes. Check important details." The intelligence control moves out of
the header into the composer footer, right-aligned, as **the reference's compact format**: a
single-line menu button showing the current level (e.g. `Quick`) with a chevron, opening
a Fluent Menu that lists exactly the three Title Case levels (owner, 2026-12-17: "level 1-3, too
bulky ... adopt a menu dropdown"). The header keeps only the title, context line and close. Enter
sends - no send button. **The reference's `+` and the voice-options chevron are deliberately not
drawn:** Wave 1 has no attachment/context capability and no voice options, and the mock does not
invent a control (owner answered the `+` question: "omit the plus", 2026-12-17). Draw them only when
a real capability exists.

### Anti-patterns (corrected from the preview)

| Anti-pattern | Why avoided |
| --- | --- |
| Hand-rolled `<div contenteditable>` | Fluent `Textarea` gives selection, undo, copy, accessibility. |
| Bare `<button>` FAB at `z-index: 9999` | Fluent `Button`; shell placement is a spec decision, not a floating layer over content. Use `ChatRegular`, not `MoreHorizontalRegular`. |
| Wrapping Fluent `Dialog` just to restyle | Compose Fluent primitives; if dialog-shaped, compose `DialogShell` (P-3), never `DialogSurface` directly; record the attempted Fluent component if a non-modal panel has no direct equivalent (AGENTS §16). |
| Two search inputs on one page | The composer is a labelled assistant composer in its own region, distinct from the P-2 filter bar; not styled as a second search field. |
| Audio plays automatically on mount | Browsers block autoplay; speech starts only on an explicit click and is always stoppable with a visible text equivalent. |
| A focus trap in a non-modal panel | A trap makes the page inert and blocks the workflow it is meant to help complete. Focus is managed per layer, not trapped. |
| Keyword-regex router calling writes (`/verify/i` → `startVerification`) | Misroutes ambiguous words; bypasses confirmation, ETag, idempotency and error mapping. Use intents/tools with the owning dialog and server validation. |
| "USSD page full-screen modal" / voice for feature-phone members | USSD is a text channel on feature phones; the Simulator is dev-only. |
| Rendering model output as HTML/markdown links | Validated typed generative-UI catalogue mapped to Fluent components only; no raw HTML/JS/URLs. |
| Persisting the transcript in localStorage/URL | No PII in browser storage/URL; in-memory only (Q13) — the `mr.assistant.level.v1` level preference is the only assistant key in localStorage (a level number, no PII); the append-only action audit stores no prompt text/raw contact/OTP/token, and a member-naming target is purge-scrubbed. |
| Sidebar suggestion as a hover-only list or non-focusable row | It is the discovery surface: labelled region with Fluent buttons in the expanded sidebar; one icon button + Tooltip + Fluent `Menu` in the 56 px rail; keyboard and screen-reader reachable (G-57/G-60). |
| A sidebar suggestion executing the workflow directly | The click only opens the floating chat window and starts the registry-owned pre-prompt; the assistant proposes and the officer confirms/opens the owning dialog (G-59, Q7/Q9). |
| User-facing model/provider picker or a "powered by" label | The admin defines the models and priority for the three levels; the user sees only the 3-step intelligence toggle and never a model/provider name (G-62/G-64). |

### Instances (corrected)

| Surface | Entry point | What the assistant does there |
| --- | --- | --- |
| `MembersPage` | Shell launcher (context: list, filters, window) | Find/filter/explain; open Add member; open Contacts (read-only); open detail |
| `MemberFormPage` | Launcher + form context | Explain steps/reachability; prefill fields; resolve validation errors inline (never re-create on partial failure) |
| `MemberDetailPage` | Launcher + member context | Summarise overview; open Actions dialogs prefilled (contacts, shepherd, ministry, relationship, subscription, verify/confirm/revoke, archive/restore); explain purge and open its typed dialog; open Notifications drawer |
| `EventsListPage` / `EventFormPage` / `EventDetailPage` | Launcher + event/occurrence context | Explain window/schedule; prefill event form; open Preview dates; open occurrence dialogs (attendance, headcount, import, cancel, schedule versions/exceptions); open `PublishDoor`; explain locks/refusals |
| `EventPlanPage` and notification pages | Launcher + plan/template/delivery context | Explain states; open Revise/Re-freeze/Cancel/Compose notice; open retries/replays; open preference dialogs; explain masked destinations |
| `OfferingsPage` / USSD pages | Launcher + session context | Summarise totals; open reassign/record-count/claim/product/code/registration dialogs prefilled; explain state rules |
| `Shepherding*Page` / roster | Launcher + officer context | Summarise report/roster; open log-call/reassign/assign/contacts/end dialogs prefilled; explain append-only corrections |
| `ImportsPage` / `ImportBatchesPage` | Launcher | Explain formats/limits; navigate; interpret batch errors (no file upload by voice) |
| Placeholder pages (`/admin/*`) and dev `UssdSimulatorPage` | Launcher | Explain the page is a placeholder/dev-only; do not invent actions |
| **Sidebar (every signed-in page, expanded + 56 px rail)** | **"Assistant" → "Suggested Workflows" block: top 3 per route/context from the capability registry (§3.9)** | Clicking one opens the floating chat window with the registry-owned pre-prompt started and the workflow initiated for the page context (no write from the click); collapsed rail is one icon button + Fluent `Menu`; hidden on `/connect` and `/v` |
| **Admin → Assistant (proposed `#/admin/assistant`, unbuilt)** | Admin settings page (new Admin-section route) | Set the ordered model candidates for Levels 1–3 and the default level; audited; model names live only here and server-side; open to any authenticated officer for now, admin-role gate when the auth feature lands (G-61…G-64) |
| `/connect`, public acceptance page `/v` | **No launcher, no sidebar block** | Unauthenticated / member-only surfaces are out of scope |

### Technical hookup (corrected skeleton — not implementation)

```tsx
// ui/src/shell/AppShell.tsx + Sidebar.tsx (shell level, session-gated; Q1/Q2)
// One assistant feature at shell level owns session, router/page context and queries;
// its presentational children take props/callbacks only (component-first).
// The sidebar block and the launcher both open the SAME floating chat window.
//
// Capability registry (per route + page context): capability id, label, prePrompt,
// tier (read | low | high | typed), owning surface/dialog, wave, availability.
//
// SuggestedWorkflows (sidebar; G-57..G-60, owner 2026-12-17):
//   expanded: labelled region "Assistant" / "Suggested Workflows" + 3 Fluent Buttons
//     from registry.suggest(route, pageContext) -> top 3 (curated Wave 1 from §3.9;
//     audit-ranked later from Q13 counts). click -> assistant.open({
//     prompt: capability.prePrompt, capabilityId, pageContext }) — the pre-prompt is
//     sent/shown as the opening message and the workflow starts; never a direct write.
//   collapsed / narrow rail (56px): one Fluent Button (ChatSparkleRegular,
//     aria-label "Suggested workflows", Tooltip) + Fluent Menu of the same 3 items
//     and "Open Assistant"; focus returns to the trigger on dismiss.
//   hidden on /connect and /v; no member PII in labels or persisted state.
//
// AssistantLauncher: one Fluent Button at shell level (ChatRegular, aria-label
//   "Open Assistant", aria-expanded) — opens the floating chat window.
//
// FloatingAssistant (ui/src/components/... — feature component):
//   - pageContext from useLocation()/params/query + the page's published context
//     (memberNo / eventId / occurrence date / template / plan ...) — never from the DOM.
//   - send(text): deterministic command palette first; free text -> POST
//     /gateway/v1/assistant/* (-> /v1/assistant/*) with the session bearer; the model
//     returns only a schema-validated { intent | UiDirective }; the client executes
//     only through the capability registry (Q4/Q7).
//   - intelligence level (owner 2026-12-17): 3-step Fluent RadioGroup/Slider in the
//     floating window (titles Quick / Thoughtful / Deep);
//     persists localStorage mr.assistant.level.v1 (validated, no PII); request carries
//     { level: 1|2|3 } only — never a model/provider id; server resolves level ->
//     admin-ordered candidates (G-61..G-64); unconfigured -> model unavailable, palette
//     still works; no model name in UI/response/error copy; per-level budget/rate limit.
//   - admin config: Admin page #/admin/assistant (new; open to any authenticated officer
//     for now per owner 2026-12-17, audited, no admin-only claim), settings in Postgres
//     (proposed /v1/assistant/settings, audited, no-store, Zod), keys stay in env (Q17);
//     admin-role gate switches on with the per-officer authorization/auth feature — keep an
//     authorization-check seam on the settings route (G-61); add a backlog row for the gate.
//   - UiDirective renderer: closed component map -> Fluent primitives / shared
//     components (DialogShell dialogs, DrawerShell drawers, MemberPicker,
//     ContactsDialog, AssignShepherdDialog, ReasonDialog, ConfirmDialog,
//     PublishDoor, MemberNotificationDrawer, HeadcountDialog, ComposeNoticeDialog ...);
//     unknown directive -> text + deterministic palette (Q8).
//   - four-tier confirmation table in the registry (Q9): read (no confirm) | low
//     (preview then confirm) | high (typed phrase or the existing gate) | voice never
//     satisfies a typed confirmation; writes default to opening the owning shared
//     component prefilled (Q10); reads may run through the gateway.
//   - voice adapter (Q6): typed primary; voice opt-in/off by default with consent line
//     naming the processor; detectWebSpeech(); transcript fills the editable composer,
//     never auto-submits; speak() only on click, stoppable; unsupported -> typing.
//   - transcript in React memory only; cleared on sign-out/unmount/401;
//     aria-live="polite"; no PII in logs/URL/storage.
//   - Q13 append-only action audit: server-side row (actor derived by gateway,
//     capability id, target, outcome) plus purge hook — a migration/hard gate;
//     no prompt containing member PII is logged.
//   - Q17 provider adapter server-side (key in env only, pinned model, per-officer
//     rate limit + daily budget, degrade to palette at the cap); Q18 feature flag,
//     off by default, dev/Compose first.
```

---

## 5. Spec draft (`to-spec`)

> Synthesised with the `to-spec` skill from the conversation, the specs and the code. `to-spec` does
> **not** interview; the open decisions were put to the grill round (§6) and **the owner answered
> "all as recommended" on 2026-12-17**, adding the sidebar suggested-workflows instruction and the
> admin-defined model priority / 3-level intelligence toggle instruction. This
> draft records those settled decisions; the alternatives listed in §6 remain rejected. There is no
> GitHub issue tracker in this repo (AGENTS §13), so on approval the published spec lands in
> `documents/specs/member-registrations-assistant.md` (Q1, accepted) with pointers/amendments in the
> specs it touches. **Owner approved the spec on 2026-12-17 ("spec approved"); the published spec
> (`documents/specs/member-registrations-assistant.md`) was written the same day and includes the
> Acceptance Criteria AC-1…AC-22.** A separate `0813` spec review ran on 2026-12-17: initial
> FINDINGS (five P2 clarifications) → confirmation FINDINGS (two residual P2s from a briefly-added
> peak-window rule) → final **ACCEPT** on the revised text after the owner directed that no
> model-selection rule be added (model selection is already owned by the repository instructions; the
> peak-window addition was removed and the retained findings applied). Reviewed content (from
> `## Problem Statement` to end) sha256
> `3a031fc861c23b1ca0d3bc42e6ee9d9db2befc6076da75030032ee090c8b6d42`; recorded in the published
> spec's Status line. A behavioural spec without that review never reaches an implementer (AGENTS §2).

### Problem Statement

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
what it can do on the page they are on. The sidebar should tell them — the three workflows most
likely on that page — so the feature is visible and one click starts the right task.

The model serving the assistant is also a setting, not a constant: the church's admin must choose
which top models back the assistant and their priority across three intelligence levels, and an
officer must be able to trade cost for capability with a simple 3-step toggle without seeing or
caring which vendor/model answers.

The existing preview document ("Chat & Audio Directive Panel") proposed a floating chat panel for
"member-facing pages" with a keyword regex router, fictional hookups and a USSD voice modal. The
pages it named are officer pages, the hookups do not exist, and the design conflicts with the
shell/action grammar, the gateway/session boundary, mock parity and the Fluent UI/component-first
rules. It also predates the verification, notifications, USSD, offerings and shepherding surfaces.

### Solution

Add a **page-aware, action-first officer assistant** available on every signed-in page of the V2
operator UI. The officer discovers it in the **sidebar**, where a small "Assistant" block lists the
**top 3 workflows most likely on this page**; one click opens the **floating chat window**, sends the
registry-owned pre-prompt as the officer's opening message and initiates the workflow for the
current page context. The same window opens from a single shell-level launcher with an empty
composer. The assistant:

- **Explains** the page and the rule in the product's vocabulary (a governed glossary and the
  current spec); it is action-first and grounded in the capability registry and current page, not a
  general chatbot.
- **Navigates** or opens the owning dialog/surface **prefilled** from the current context
  (member, event, occurrence, session, template, plan, delivery, pledge…), so the officer completes
  the workflow where the product already owns it.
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
  toggle (owner, 2026-12-17):** the Admin-section page (`#/admin/assistant`, proposed) stores an
  ordered candidate list of models per level and a default level; the officer sees only
  `Quick` / `Thoughtful` / `Deep` in the floating chat window (Fluent
  control; Title Case) to raise the intelligence of the model. The client sends only the level enum;
  the server resolves the level to the admin's ordered candidates, tries them in order through the
  provider-agnostic adapter and degrades to the palette if none answers. Model/provider names,
  priority and keys are unknown to the user and never appear in the assistant UI, responses or error
  copy; an unconfigured level keeps the palette working and says the model is not configured.

The server route sits under `/v1` behind the gateway session credential; the model receives only the
current page context and bounded, minimised tool results (no OTP, no bearer, no raw contact values),
and the provider is a named data processor (no-training/no-retention, DPA before production). The
conversational transcript lives in memory for the session only and is cleared on sign-out/expiry;
a server-side **append-only action audit** records assistant actions (actor derived by the gateway,
capability id, target, outcome) with a member-purge hook; it is a new table and a migration (a hard
gate). All of this lands behind a feature flag, off by default, with the spec/`0813`/mock/§16 gates
before production.

### User Stories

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
37. As a reviewer, I want the model to see tool results and member text as data, with a fixed tool
    allowlist and validated typed generative-UI blocks rendered only by a component map to Fluent
    components, so that prompt injection cannot execute a new action or render arbitrary content.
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
49. As an officer, I want the sidebar on every signed-in page to show an Assistant block with the
    top three workflows most likely on this page, so that I discover the feature and start the right
    task without knowing the menu path.
50. As an officer, I want to click one of those sidebar workflows and have the floating chat window
    open with that workflow already pre-prompted and initiated for the page I am on, so that one
    click begins the task.
51. As an officer, I want the sidebar suggestions to reflect the record I am looking at and its
    state (for example Verify Membership for an unverified member, Revoke Verification once
    verified), so that a suggestion is never a dead end or the wrong action.
52. As an officer with the sidebar collapsed (56 px) or a narrow viewport rail, I want one
    accessible Assistant/Suggested Workflows icon that opens a Fluent menu with the same three
    workflows and Open Assistant, so that the feature is reachable at every width.
53. As an officer on a placeholder, unbuilt or dev-only page, I want the sidebar suggestions to offer
    only explain/navigate entries and "not available yet", so that I am not promised an action that
    does not exist.
54. As a security-conscious user, I want the sidebar suggestion list to come from the route and the
    capability registry (no member PII in labels or persisted state), and never from stored free
    text, so that discoverability adds no data exposure.
55. As the product owner, I want the "top 3 most used" ranking to start from the curated workflow
    catalogue and later use the PII-free append-only action audit counts, so that usage ranking
    works without new analytics or member data.
56. As an officer, I want clicking a sidebar suggestion to pre-prompt and initiate the workflow in
    the floating chat window but never execute a write or bypass a confirmation tier, so one click
    stays convenient and safe.
57. As a church administrator, I want to open an Admin Assistant settings page, set an ordered
    priority list of top models for each of three intelligence levels and choose the default level,
    so that the church decides which models serve the assistant and in what order.
58. As an officer, I want a three-step intelligence toggle in the floating chat window (Level 1
    Standard / Thoughtful / Deep) to raise the model's capability when I need it,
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
### Implementation Decisions

- **Scope and spec ownership (Q1, Q12).** The assistant lives on every **signed-in officer page**
  inside `AppShell`; absent on `/connect` (no session) and the public acceptance page (`/v`); USSD
  is not a browser surface and gets no voice/IVR. Excluded/unavailable: member portal beyond `/v`,
  USSD handset/Simulator, unbuilt `/admin/audiences`, placeholder `/admin/ministries` and
  `/admin/defaults`, and visitor promotion until `POST /v1/members/{memberNo}/promote` is in
  `openapi.json` — each says "not available yet". The owning spec is
  `documents/specs/member-registrations-assistant.md`; other specs gain pointers/amendments only
  where they own behaviour (verification, notifications, member record, API no-store/append-only/
  If-Match); the UI spec gains a shell pointer and a short shell amendment for the sidebar block
  (shell chrome), not the assistant FRs. This local mock document stays the design record.
- **Entry, launcher and floating chat window (Q2).** One assistant mounted at the `AppShell` level.
  One shell-level Fluent launcher (single FAB per Q2, icon `ChatRegular`, `aria-label="Open
  Assistant"`, `aria-expanded`, focus return) opens a **floating chat window** anchored to it; the
  window is **non-modal** by default so the page stays interactive; a nested dialog composes
  `DialogShell`, a drawer-shaped panel composes `DrawerShell`; no direct `DialogSurface`/
  `OverlayDrawer`. The feature component owns session/router context/queries with presentational
  children (component-first); the cross-page name/props/ARIA are settled before build.
- **Sidebar suggested-workflows block (owner, 2026-12-17; Q2/Q13).** A shell region in the sidebar
  (between the section submenu `nav` and the footer) on every signed-in page: an "Assistant" block
  with a "Suggested Workflows" heading and the **top 3 workflows most likely on the current page**
  from the capability registry. Expanded (260 px): three Fluent `Button`s; collapsed 56 px rail and
  narrow viewport: one Fluent `Button` with `aria-label` + Tooltip opening a Fluent `Menu` with the
  same three items plus `Open Assistant`. Clicking an entry opens the floating chat window (if
  closed), sends/shows the capability's registry-owned canonical pre-prompt as the officer's opening
  message and initiates the workflow for the current page/record context; if a conversation is
  already open, the pre-prompt is appended to it. The click performs **no write**: the assistant
  proposes and opens the owning dialog prefilled per the capability's tier (Q7/Q9). Suggestions are
  filtered to capabilities that exist, apply to the current context and are available in the
  current wave; placeholders/dev pages offer only explain/navigate entries and an "unavailable"
  state. Wave-1 ranking is the curated per-page list from the workflow catalogue (§3.9); later it
  may be derived from aggregate action-audit counts (Q13) with no member PII, no prompt text and no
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
- **Data-processor boundary (Q5).** The model sees only the current page context and bounded,
  minimised tool results the intent needs (ids, field labels, masked contact values); never OTP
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
  holds:** a target reference may be identifying when it names a member (e.g. a member number);
  such rows are the ones the member-purge hook erases/scrubs, while a non-member-identifying target
  may remain. "PII-free" here means no prompt text, free-text transcript, raw contact value, OTP or
  token is stored — not that no member reference appears; the purge hook owns member-referencing
  rows. The audit table and its purge hook are a migration and therefore a hard gate needing its
  own round pre-authorisation (AGENTS §17) unless the owner names that round. No transcript
  persistence or free-text prompt logging by default. The level preference `mr.assistant.level.v1`
  is a UI preference in `localStorage` like `mr.nav.v1` (FR-47), distinct from the memory-only
  session transcript (AC-17).
- **Provider, key and cost (Q17).** Provider-agnostic adapter (like `Mailer`/`MessageSender`) with the
  key server-only in env, a pinned model chosen at implementation, an allowlisted provider,
  **per-officer, per-level** rate limiting and a daily token/context budget that degrades to the
  palette at the cap (counters in Postgres, no per-instance memory — AGENTS §6); no key in the
  bundle; any SDK is a §16
  dependency decision (features, critical tags, scoring, licence evidence, owner approval naming
  package/major/workspace, lockfile with manifest, exit note).
- **Admin-defined model priority and 3-level intelligence toggle (owner, 2026-12-17; Q4/Q5/Q17).**
  A new Admin-section settings surface (proposed `#/admin/assistant`) stores, in Postgres, an ordered
  model-candidate list per intelligence level (Level 1–3) and a default level; writes are
  Zod-validated, audited with the derived actor, `no-store`; provider keys remain server-only env.
  The user-facing floating chat window shows a three-step Fluent intelligence toggle (`Level 1
  Standard`, `Thoughtful`, `Deep` — Title Case, no model/provider names) persisted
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
  initiative adds no rule for model selection. New UI/mock states (toggle, admin page) follow mock
  parity.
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
  log a call, filter/navigate) plus the sidebar top-3 for Wave-1 capabilities. Wave 2: officer-
  initiated verification, attendance recording and offering count (preview then confirm). Wave 3:
  notification plan compose/publish and USSD registration approval behind the high-risk gates.
  Member purge last (typed confirmation only).

### Testing Decisions

**What makes a good test.** Assert external behaviour — what the officer sees, which dialog opens
with which prefilled values, which request body/ETag/idempotency key is sent, which rows/audit are
written, and which error sentence appears — never model internals or prompt text. The model and
speech layers are ports with deterministic fakes; tests run without a live provider, microphone or
speaker. A test command that runs zero tests is a failure; the repo's two-re-run flake rule applies.

**Proposed seams (highest first — to confirm with the owner per to-spec step 2).**

1. **Server assistant/tool seam (if a model route is adopted).** A service/route at the API seam
   (`run`/supertest + PGlite, like `tests/api/*`), with a fake model port returning scripted calls,
   asserting: the tool allowlist and parameter validation (Zod); a destructive/typed act is never
   executed by a tool (it opens/returns the owning surface intent); writes go through the existing
   domain service/repository so the derived actor and append-only rows are recorded; prompt-injection
   text in tool results does not call an unintended tool; rate limits are Postgres-backed and return
   `429`; refusals map to the existing problem codes; responses are `no-store`; no PII/OTP/contact
   value in responses or logs. The hybrid decision (Q4) keeps this seam; the palette only still
   covers the deterministic path. If routes are added, the OpenAPI snapshot + conformance test
   follow the existing contract pattern. Also the admin model-priority/settings service: level enum
   validation, level → candidate resolution in order, fallback within the level, unconfigured → no
   model call + palette, no model/provider id in responses, audited settings write, `no-store`; a
   new table/migration follows the PGlite migration pattern and is a hard gate (AGENTS §17).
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
   The **sidebar block** is covered here too: the expanded 260 px sidebar renders the registry's top
   3 for the route/context (e.g. Verify vs Revoke by proof state), the collapsed 56 px rail renders
   one icon button with the Fluent `Menu` of the same three, keyboard/focus return works, `/connect`
   hides both block and launcher, a placeholder page shows only explain entries, and clicking a
   suggestion opens the floating chat window with the pre-prompt started and **performs no write**.
   It also covers the 3-level intelligence toggle (three labelled levels in a Fluent control, no
   model/provider text, persisted/validated `mr.assistant.level.v1`, sends only the level) and the
   admin settings page when built (three priority lists, validation error, save pending/disabled).
3. **Playwright e2e / live conformance seam** (existing `ui/e2e/` pattern, the `verify` `ui` and
   `ui-e2e` checks): one representative workflow per wave against the seeded/live API, e.g.
   "open member → ask to verify → owning dialog shows masked destination and never a code" and
   "open event detail → ask to cancel an occurrence → dialog requires a reason and the occurrence
   becomes read-only"; plus a baseline capture (`ui/e2e/capture.spec.ts`/`baseline/`) for the new
   screen states. Mock-only passes are not delivery; live-vs-mock conformance applies to any new
   endpoint.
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
`ui/e2e/` and the capture/verify config; contract/OpenAPI snapshot scripts (`scripts/openapi-
snapshot.mjs`, existing conformance tests).

**Modules to test.** Assistant feature + presentational children, the sidebar Suggested Workflows
block (expanded + 56 px rail), the 3-level intelligence toggle, the admin model-priority settings
page and the speech/recognition adapter (DOM/unit); the assistant server route/service/tool
runner/model port and the Q13 action-audit service/purge hook (API, when adopted); one or two
representative e2e flows + baseline captures; generated `UiDirective` block rendering and
confirmation routing; existing owning dialogs unchanged (their own tests still cover them).

### Out of Scope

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
  follow-up switched on with that feature (G-61).
- Server-side conversational transcript history, feedback analytics or telemetry of conversations
  with PII (the transcript is session-only in memory; the Q13 append-only action audit is the only
  server record — it holds no prompt text, raw contact value, OTP or token, and a member-naming
  target is purge-scrubbed — and needs its own migration/purge specification).
- Autonomous execution of destructive/typed-confirmation/irreversible actions by the model or by
  voice.
- A second UI library or a hand-rolled Fluent replacement; a generated HTML/markdown renderer.
- Model fine-tuning, prompt-evaluation infrastructure or a production model provider commitment
  beyond the grill decision.

### Further Notes

- **This draft is now the published, owner-approved spec.** `to-spec` synthesises; the §6 grill
  round's decisions were accepted by the owner on 2026-12-17 ("all as recommended") plus the sidebar
  suggested-workflows instruction and the admin-defined model priority / 3-level toggle and
  admin-role clarifications; the owner approved the spec ("spec approved") and it was written to
  `documents/specs/member-registrations-assistant.md` with Acceptance Criteria AC-1…AC-22 and the
  agreed seams. The separate `0813` spec review returned **ACCEPT 2026-12-17** on the revised text
  (reviewed content sha256 `3a031fc861c23b1ca0d3bc42e6ee9d9db2befc6076da75030032ee090c8b6d42`, after
  the retained P2 clarifications were applied and the briefly-added peak-window rule was removed at
  the owner's direction — model selection stays in the repository instructions); the next steps are
  the cross-spec pointers/amendments, the mock set and sign-off, then the round.
- **Why "every page" is a spec change, not a component drop-in.** The shell contract, FR-9a action
  grammar, `ui-patterns.md` admission rule, mock parity and the privacy NFRs each touch the
  assistant's entry, sidebar block, modality, persistence and copy; the owning assistant spec holds
  the assistant FRs, the UI spec gains a shell pointer plus a short shell amendment for the sidebar
  block, and the API spec gains an amendment if a route is added.
- **Settled additions that carry their own gates.** The sidebar block changes shell chrome (re-cut
  the shell mock states and sign off, and add the shell pointer/amendment); the Q13 action-audit
  table is a migration (hard gate under AGENTS §17 unless the round is pre-authorised by name);
  the Q18 feature flag is a new small mechanism (off by default); the Q4 server route is a
  wire-contract change (Zod/OpenAPI snapshot); any model SDK/speech package is a §16 dependency
  decision.
- **Admin-defined model priority and the 3-level user toggle (owner, 2026-12-17).** Adds a new
  Admin-section settings page (`#/admin/assistant`, unbuilt; mock parity) and a Postgres-backed,
  audited settings endpoint (proposed `GET/PUT /v1/assistant/settings`; a migration if a new table —
  hard gate under AGENTS §17 unless pre-authorised by name). The client sends only the level enum
  (1–3); the server resolves the admin's ordered model priority per level; model/provider names are
  unknown to the user and never appear in assistant UI, responses or errors; an unconfigured level
  has no model call and the deterministic palette still works. **Admin-role gate (owner, 2026-12-17):**
  the settings require an admin role in target, but the Admin page is open to any authenticated
  officer for now, until the per-officer authorization/auth feature lands; the settings route keeps
  an authorization-check seam for the gate, and the gate is a backlog follow-up when that feature
  arrives (the auth feature itself is out of scope).
- **Why the preview's "USSD voice" and "member-facing" framing is wrong.** The app's member-facing
  surface is the public acceptance page and its USSD channel is a telco text menu; the pages named
  are officer pages. A member chat/web portal would be a separate product decision.
- **The owner's earlier preview questions** (collapsed vs expanded, audio, error, responsive) are
  preserved as §4 states but corrected to the real shell, Fluent rules and policy; the settled
  decisions are recorded in §6 Answers and written into the Implementation Decisions above.
- **Backlog pointers relevant to this initiative:** visitor promotion route missing from the OpenAPI
  contract; `/admin/audiences` picker/dialog and admin page unbuilt; notification defaults admin
  placeholder; one member-detail cache-key shape; USSD claims etc. already built; package-rule
  machinery (check-round/deps guard) applies if any new package is introduced.

---

## 6. Grill round (`grill-me` / `grilling` — `grill-flash` seat)

The round below is the **seat's own** round, written after the seat loaded the `grill-me` skill; it is
reproduced verbatim. The owner answered it on 2026-12-17 — **all as recommended** — and added the
sidebar suggested-workflows and admin-defined model priority / 3-level intelligence toggle
instructions; the answers are recorded in "Answers" below. Rung 1
(`opencode/deepseek-v4.1-flash-free`) failed with "Free usage limit reached" on 2026-12-17 and is
disabled for the day; rung 2 (`ollama-cloud/deepseek-v4.1-flash:1017`) served. The seat's opening
line names the seat and skill.

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1017 (off-peak) - skill: grill-me

This round settles the frontier that does not depend on another open answer. It works the tree in this order: record and scope → architecture and trust boundary → interaction contract → coverage → operations and delivery. Provider/model identity, the exact STT vendor, and the field-level schema of the capability catalogue are downstream and wait for the next round.

## Document and scope

**Q1 — Document and spec ownership.**
The refined `mockups/chat-directive-panel.md` was git-ignored at the time (tracked since 2026-12-23) and cannot be the durable record (AGENTS §14); the UI spec is the source of truth (§1). Options: (a) leave it a local mock and let the FRs live nowhere, (b) promote the refined text to an approved spec that owns the assistant FRs, (c) fold the FRs into `member-registrations-ui.md`.
**Recommendation:** Yes — create `documents/specs/member-registrations-assistant.md` as the owning spec for the assistant's FRs and ACs, keep the mock doc as the local design record, and add only pointers or amendments where another spec already owns the behaviour (verification: the officer never sees or types the code; notifications: publish opens the plan, typed SMS acknowledgement, active event locked; member record: purge types the member number; API: no-store, append-only, If-Match). The UI spec gains a shell pointer, not the FRs.
**Cost:** a full spec gate (owner approval, then the `0813` review) and cross-spec amendment bookkeeping before any code.

**Q2 — Entry point and availability.**
The doc draws a per-page FAB group, a member-row hover badge, and a USSD full-screen modal; no FAB group or chat component exists. Options: mount the assistant per page, or once at the shell. Availability could be page-gated or capability-gated.
**Recommendation:** Yes — mount one assistant at the `AppShell` level (single FAB, collapse/expand, Escape and focus return to the trigger), derive page context from the route, and delete the per-page FAB group and the USSD voice modal (USSD is a feature-phone surface, not the officer browser). Availability is capability-gated: the entry point appears on every authenticated officer page, but the capability registry decides which actions are offered, and `/admin/ministries`, `/admin/defaults`, `/admin/audiences` and the missing `POST /v1/members/{memberNo}/promote` say "not available yet" rather than pretending.
**Cost:** page-specific chrome must live in context and the registry, not a per-page component; the registry must track which routes and endpoints exist.

**Q3 — Action-first or general assistant.**
The brief is to complete page workflows for an officer without full system knowledge. Options: a general chatbot with RAG over the docs, an action-first assistant with inline guidance, or help-only.
**Recommendation:** Yes — action-first: the assistant proposes the next workflow step and explains it inline, grounded only in the capability registry and the current page; it is not a general knowledge bot and does not answer questions outside the register.
**Cost:** no free-form "how does the register work" Q&A; the scope stays small and testable.

## Architecture and trust boundary

**Q4 — LLM topology.**
The browser holds only a short-lived session credential sent to the gateway as bearer; the API bearer never reaches the browser; no AI, LLM or speech dependency exists today. Options: a rules-only command palette, a browser-to-provider call, or a server proxy with a deterministic layer.
**Recommendation:** Yes — hybrid: a server endpoint behind the session gateway (`/gateway/v1/assistant/*` rewriting to `/v1/assistant/*`) calls the model and returns a schema-validated intent or UI directive; the client executes only through the capability registry; rules handle navigation and known verbs without the model.
**Cost:** a new wire contract, OpenAPI entry and spec amendment; more moving parts than a pure palette, and a provider outage must degrade to that palette (Q15).

**Q5 — Privacy and data-processor boundary.**
Member data is PII, personal-data responses are `no-store`, and V2 has no per-officer authorization, so every officer can reach the whole register. Options: send full records, send minimal structured context, or send nothing.
**Recommendation:** Yes — the browser never calls the provider; the server sends only the minimum structured context an intent needs (ids, field labels, masked contact values; never OTP codes, never the bearer), treats the provider as a named data processor with no-training/no-retention and a DPA before production, and writes no prompt containing member PII to a log.
**Cost:** a privacy/security gate that parks for owner approval; some answers degrade because the model cannot see the full record.

**Q6 — Voice scope.**
Web Speech API is non-standard; Chrome sends audio to Google (a data-processor question); it needs HTTPS, microphone permission and a user gesture; no speech package is installed; voice is error-prone for OTPs, amounts, dates and names, and cannot satisfy a typed confirmation. Options: typed only, typed plus browser voice, or typed plus server-side STT.
**Recommendation:** Yes — typed is primary and always available; voice input and spoken output are opt-in per session, default off, behind an explicit consent line that names the processor; no speech package until a §16 approval; if the privacy boundary requires it, STT moves server-side in a later round.
**Cost:** two possible voice paths stay unresolved; voice never satisfies a typed confirmation, and unsupported browsers fall back to typing.

**Q7 — Autonomy.**
Options: the model calls the API directly, the model proposes and the client confirms, or the model proposes and auto-runs reads only.
**Recommendation:** Yes — propose-and-confirm: the model never calls the API and never chains a mutating action without a client-owned confirmation; read-only navigation may auto-run.
**Cost:** more clicks; the assistant is an accelerator, not an autonomous agent.

## Interaction contract

**Q8 — Generative UI contract.**
Options: free HTML/JS from the model, a typed discriminated-union directive rendered by a closed registry, or text-only with links.
**Recommendation:** Yes — a versioned `UiDirective` schema whose component ids resolve to a closed renderer registry of existing Fluent surfaces (`DialogShell` dialogs, `DrawerShell` drawers, `MemberPicker`, `ContactsDialog`, `AssignShepherdDialog`, `ReasonDialog`, `ConfirmDialog`, `PublishDoor`, `MemberNotificationDrawer`); no arbitrary HTML, JS or URLs; an unknown directive falls back to text plus the deterministic palette.
**Cost:** every new rendered surface needs a registry entry, a test and a mock state; adding visuals is slower.

**Q9 — Confirmation policy by risk.**
Existing gates: purge types the member number, a large SMS blast needs a typed acknowledgement threshold, publish opens the plan and an active event is locked, and the verification code is entered only on the acceptance page. Options: one confirm everywhere, fixed risk tiers, or the model decides.
**Recommendation:** Yes — a fixed four-tier table owned by the capability registry: read (no confirm), low (preview then confirm), high (typed phrase or the existing gate), and voice may never satisfy a typed confirmation; destructive and publish actions reuse the existing dialog and gate verbatim.
**Cost:** friction on high-risk actions; every capability must declare its tier and be tested.

**Q10 — Action ownership and dialog reuse.**
Options: the assistant renders its own forms, opens the existing shared components prefilled, or only navigates and lets the officer act.
**Recommendation:** Yes — it opens the existing shared component or route prefilled (`ContactsDialog`, `AssignShepherdDialog`, `ReasonDialog`, `ConfirmDialog`, `PublishDoor`, `MemberNotificationDrawer`); it never reimplements a dialog or a page action, and a workflow with no shared surface is not assisted until one exists.
**Cost:** the assistant is only as capable as the shared surfaces; some brief workflows wait on a shared component.

## Coverage

**Q11 — Workflow waves.**
The brief names create member, verify member, record attendance, log a call, approve a USSD registration, compose/publish a notification plan and record an offering count. Options: build all at once, risk-ordered waves, or page-ordered waves.
**Recommendation:** Yes — Wave 1 read/navigate and safe prefill (open a member, open a dialog prefilled, log a call, filter/navigate); Wave 2 officer-initiated verification, attendance recording and offering count (preview then confirm); Wave 3 notification plan compose/publish and USSD registration approval behind the high-risk gates; member purge last, typed confirmation only.
**Cost:** a useful but narrow first release; publish and purge wait.

**Q12 — Explicit exclusions.**
Options: include everything the brief implies, or exclude unbuilt and unavailable surfaces explicitly.
**Recommendation:** Yes — exclude the member portal beyond the public `/v` acceptance page, the USSD handset surface and the dev-only Simulator, the unbuilt `/admin/audiences` and the placeholder `/admin/ministries` and `/admin/defaults`, and visitor promotion until `POST /v1/members/{memberNo}/promote` is in `openapi.json`; each says "not available yet" rather than faking.
**Cost:** some brief workflows are deferred; the registry carries an "unavailable" state.

## Trust, persistence and quality

**Q13 — Transcript and history persistence.**
Options: persist the full conversation, persist an action audit only, or persist nothing.
**Recommendation:** Yes — persist an append-only action audit server-side (actor derived by the gateway, intent, capability id, target, timestamp, outcome) and keep the conversational transcript session-only; a member purge erases any audit or transcript excerpt carrying that member's PII, consistent with §5's single PII-erasure exception.
**Cost:** a table, a retention policy and a purge hook; more build than session-only.

**Q14 — Prompt injection and untrusted content.**
Member fields, template text and any retrieved content are attacker-influenced. Options: trust the model's output, schema-validate everything, or sandbox tool execution.
**Recommendation:** Yes — treat all member, template and retrieved text as untrusted data, never instructions; the model may emit only a schema-validated directive; no tool, URL or HTML execution from model output; the server validates and the client re-validates; untrusted text is quoted and delimited.
**Cost:** some natural-language flexibility is lost; more validation code and tests.

**Q15 — Failure and offline fallback.**
Options: block when the model or provider is down, degrade to a deterministic palette, or retry silently.
**Recommendation:** Yes — a typed command palette over the capability registry always works without the model; provider failure, rate limit or budget exhaustion degrades to it with a visible notice; no partial write and no silent retry of a mutating action; unsupported STT falls back to typing.
**Cost:** two paths to maintain (model plus deterministic palette) and test.

**Q16 — Accessibility.**
Options: meet only the existing baseline, require WCAG 2.2 AA parity, or offer voice-only shortcuts.
**Recommendation:** Yes — full keyboard and screen-reader parity with the rest of the shell, `aria-live="polite"` for streamed text, no autoplay audio, a visible transcript or caption for any spoken output, reduced-motion respected, focus returned to the FAB, and no action reachable only by voice.
**Cost:** extra `dom`/axe tests and design time; the panel cannot rely on audio-only feedback.

## Operations and delivery

**Q17 — Provider, key and cost.**
Options: a provider SDK in the browser, a server-only key behind a provider-agnostic port, or a hard-coded vendor. The key, rate limiting and budget are one operational boundary.
**Recommendation:** Yes — a provider-agnostic adapter (like `Mailer`/`MessageSender`) with the key server-only in env, a pinned model chosen at implementation, an allowlisted provider, per-officer rate limiting and a daily token/context budget that degrades to the palette at the cap; no key in the bundle; any SDK is a §16 dependency decision.
**Cost:** an adapter, ops config and a budget/limit surface; the exact model is deferred to a later round.

**Q18 — Rollout and gates.**
Options: build directly into production pages, feature-flag dev-first, or wait for everything.
**Recommendation:** Yes — feature-flagged and off by default, built and tested first in the local Compose/dev build; no production exposure until the spec is approved and reviewed by `0813`, a signed mock covers each state (PNG plus mock-claims catalogue, §14), the §16 dependency decision is recorded, and the PR runs the Tier 2 gates.
**Cost:** a slower start; the assistant cannot ship before mock parity and review, and every new rendered surface inherits the same gates.

**Parent note beside the round (not a rewrite of the seat's text).** (1) The round's "FAB" is
the shell-level launcher it recommends in Q2; there is no FAB group in the code today. (2) Q13's
server-side append-only action audit and Q18's feature flag are **new** mechanisms — the repo has
no feature-flag switch today, and an audit table is a migration (a hard gate under AGENTS §17 unless
the round is pre-authorised by name), with its own purge hook and retention rule. (3) Q1's filename
`documents/specs/member-registrations-assistant.md` supersedes the §5 working name
`chat-assistant.md` (accepted 2026-12-17, see Answers). (4) Acceptance settles the decisions, not
the spec approval; the spec text still needs owner approval and the `0813` review before any
implementer builds against it.

### Answers (owner, 2026-12-17)

The owner answered the round: **"all as recommended."** Every recommendation Q1–Q18 is accepted; no
alternative option was selected, so the alternatives listed in each question are recorded as
rejected. The owner also gave two direct instructions the same day:

> "also on the side bar to inform user of assistive feature, list out menu of top 3 most used
> workflow likely on page. this pre-prompts and initiates workflow in floating chat window"

> "ai LLM for use must be defined by admin, priority settings of 3 steps (levels) for user to toggle
> to improve intelligence of model. thus admin sets this priority against top models, unknown to
> user"

The owner then settled the admin-role interpretation the same day:

> "it requires admin role alright. make it open for now, until auth feature gets in"

| Q | Settled decision (owner, 2026-12-17) |
| --- | --- |
| Q1 | Owning spec `documents/specs/member-registrations-assistant.md`; this mock document stays the local design record; pointers/amendments in the verification, notifications, member-record and API specs; the UI spec gains a shell pointer plus the short shell amendment for the sidebar block (§2.7/§5). |
| Q2 | One assistant mounted at `AppShell` level (single FAB/launcher, collapse/expand, Escape and focus return to the trigger), page context derived from the route, capability-gated availability; per-page FAB group and USSD voice modal deleted. Plus the owner's sidebar top-3 suggested-workflows block (§2.7, §3.9, §4). |
| Q3 | Action-first assistant grounded in the capability registry and the current page; not a general chatbot; no questions outside the register. |
| Q4 | Hybrid: deterministic command palette + server endpoint behind the gateway (`/gateway/v1/assistant/*` → `/v1/assistant/*`) returning a schema-validated intent or UI directive; the client executes only through the registry. |
| Q5 | Browser never calls the provider; minimal structured context (ids, field labels, masked values; no OTP, no bearer); provider = named data processor with no-training/no-retention and DPA before production; no PII prompt logs; the privacy/security gate parks for owner approval. |
| Q6 | Typed primary; voice input/output opt-in per session, off by default, explicit consent line naming the processor; no speech package until §16 approval; server-side STT later if the privacy boundary requires it. |
| Q7 | Propose-and-confirm: the model never calls the API and never chains a mutating action without a client-owned confirmation; reads may auto-run. |
| Q8 | Versioned `UiDirective` schema → closed renderer registry of existing Fluent surfaces (`DialogShell`, `DrawerShell`, `MemberPicker`, `ContactsDialog`, `AssignShepherdDialog`, `ReasonDialog`, `ConfirmDialog`, `PublishDoor`, `MemberNotificationDrawer`, … plus page-local owning surfaces such as `ComposeNoticeDialog`); no arbitrary HTML/JS/URLs; unknown → text + palette. |
| Q9 | Fixed four-tier confirmation table in the capability registry (read / low preview-then-confirm / high typed phrase or existing gate / voice never satisfies a typed confirmation); existing gates reused verbatim. |
| Q10 | Opens existing shared components/routes prefilled; never reimplements a dialog or page action; a workflow with no shared surface is not assisted until one exists. |
| Q11 | Wave 1 read/navigate + safe prefill (including the sidebar top-3 for Wave-1 capabilities); Wave 2 officer-initiated verification, attendance recording, offering count (preview then confirm); Wave 3 notification compose/publish and USSD registration approval behind the high-risk gates; member purge last, typed confirmation only. |
| Q12 | Exclusions: member portal beyond `/v`, USSD handset/Simulator, unbuilt `/admin/audiences`, placeholder `/admin/ministries` and `/admin/defaults`, visitor promotion until `POST /v1/members/{memberNo}/promote` is in `openapi.json`; each says "not available yet". |
| Q13 | Append-only action audit server-side (actor derived by the gateway, intent, capability id, target, timestamp, outcome) + session-only transcript; `target` is a reference that may identify a member (e.g. a member number) and such rows are purge-scrubbed, while no free-text prompt, raw contact value, OTP or token is stored; new table/retention/purge hook (migration = hard gate). |
| Q14 | Untrusted data never instructions; the model emits only schema-validated directives; no tool/URL/HTML execution from model output; server and client validate; untrusted text quoted/delimited. |
| Q15 | Typed command palette always works without the model; provider failure/rate limit/budget exhaustion degrades to it with a visible notice; no partial write or silent retry of a mutating action; unsupported STT → typing. |
| Q16 | Full WCAG 2.2 AA keyboard/screen-reader parity; `aria-live="polite"`; no autoplay; visible transcript/caption; reduced motion; focus return; no action reachable only by voice. |
| Q17 | Provider-agnostic adapter (like `Mailer`/`MessageSender`), key server-only in env, pinned model at implementation, allowlisted provider, **per-officer, per-level** rate limit + daily token/context budget degrading to the palette; no bundle key; any SDK = §16 decision. |
| Q18 | Feature-flagged off by default; built/tested first in local Compose/dev; no production exposure until spec approved and `0813`-reviewed, signed mock per state (PNG + catalogue), §16 dependency decision recorded, Tier 2 gates. |
| Owner addition | Sidebar block on every signed-in page listing the **top 3 most-used/likely workflows for the current page**; clicking one opens the floating chat window and **pre-prompts and initiates** that workflow (recorded in §1, §2.7 G-57…G-60, §3.9, §4, §5 US 49–56). |
| Owner addition (2) | The AI LLM is **defined by the admin** with a **3-step (3-level) priority setting against top models** that the **user toggles** to improve the model's intelligence; model priority/identity is **unknown to the user** (recorded in §1, §2.8 G-61…G-64, §3 WF-A05, §4 State 6, §5 US 57–64). |
| Owner clarification (3) | The Admin Assistant settings **require an admin role in target**, but are **open to any authenticated officer for now, until the per-officer authorization/auth feature lands** (audited; no admin-only claim; the admin-role gate is a tracked follow-up switched on with that feature, §2.8 G-61, §5, §7). |

---

## 7. Next steps

1. **Grill answers — done (owner, 2026-12-17).** All 18 recommendations accepted, plus the sidebar
   suggested-workflows addition and the admin-defined model priority / 3-level intelligence toggle
   instruction; all recorded in §6 Answers and written into §5. No alternative option was chosen;
   the alternatives remain recorded as rejected.
2. **To-spec seams — agreed with the spec approval (2026-12-17).** Carried into the published spec
   as the "Agreed seams" list (server tool/service seam, UI DOM seam, Playwright/live conformance,
   speech adapter seam, action-audit/purge migration seam).
3. **Publish the spec — done (2026-12-17).** Written to `documents/specs/member-registrations-assistant.md`
   with Acceptance Criteria AC-1…AC-22 and the agreed seams; the admin-role gate row was added to
   `documents/backlog.md`. **Independent `0813` spec review: ACCEPT 2026-12-17** on the revised text
   (reviewed content sha256 `3a031fc861c23b1ca0d3bc42e6ee9d9db2befc6076da75030032ee090c8b6d42`; the
   peak-window addition was removed at the owner's direction and model selection remains governed by
   the repository instructions; recorded in the spec's Status line). The pointers/amendments in the
   verification, notifications, member-record and API
   specs and the UI spec shell pointer + sidebar-block shell amendment follow in the spec-amendment
   step; no implementer builds before that review record (now in the spec's Status line) — AGENTS §2;
   orchestrator-policy "Spec review".
4. **Decide the dependency/data-processor questions** through the §16 gate if a model provider,
   speech package or any other third-party dependency is introduced (licence evidence, scoring,
   owner approval naming package/major/workspace; lockfile in the same commit as the manifest) and
   record the data-processor/DPA decision (Q5/Q6/Q17). **Admin-role gate — settled (owner,
   2026-12-17):** the Admin Assistant settings require an admin role in target but are **open to any
   authenticated officer for now, until the per-officer authorization/auth feature lands** (audited;
   no admin-only claim; settings route keeps an authorization-check seam). Add a `documents/backlog.md`
   row for the admin-role gate when that auth feature arrives; the auth feature itself is out of
   scope here (G-61).
5. **Cut the mock set** (PNG states + claims catalogue in the surface's set — including the re-cut
   shell states with the launcher and sidebar block, the assistant intelligence-level toggle and
   the proposed `/admin/assistant` admin page — owner sign-off with hash; baseline capture in the
   round) before the first code commit — mock parity.
6. **Open a round** at Tier ≥ 2 (or FreeMode per the owner) with a worker implementation on the
   worker seat, independent review, `npm run verify` + `smoke` where auth/wire/cross-cutting applies,
   and explicit owner verbs for commit/push/PR/merge. **Pre-authorise the round by name for the Q13
   action-audit migration and any assistant-settings table/migration (hard gate, AGENTS §17)** if
   those land in it; the Q18 feature flag lands off by default.

---

## 8. Implementation grill round — 2026-12-17, peak (`grill-flash` seat, unanswered)

Opened after the approved spec merged to `main` (PR #363, `d4f7196`). The seat's model: `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (peak rung; the free first rung is disabled for the day after the free usage limit). The round is the seat's, reproduced verbatim; **nothing in it is settled until the owner answers** (AGENTS §2).

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (peak) - skill: grill-me

**Sources read for this round:** `documents/specs/member-registrations-assistant.md` (AC-1…AC-22, Agreed seams, Out of Scope, Further Notes), `mockups/chat-directive-panel.md` (§1, §2.7/2.8, §3.9, §4, §6 answers, §7), `AGENTS.md`, `documents/agents/orchestrator-policy.md`, `documents/rounds/README.md`, `.github/merge-policy.md` (via AGENTS §9), `ui-patterns.md` (P-1…P-4 + "live instance" rule), `component-first.md`, `parallel-ui-api.md`, `member-registrations-ui.md` (§4 shell contract, FR-1/9a, §4.3 map), `member-registrations-api.md` (Errors, Concurrency), `documents/backlog.md` (tail: admin-role gate), `documents/agents/seats.json`, and the code seams `AppShell.tsx`, `Sidebar.tsx`, `navigation.ts`, `app/router.tsx`, `api/gateway.ts`, `test/render.tsx`, `create-app.ts`, `routes/notification-defaults.ts` (the settings precedent), `db/migrations.ts` (latest `0045`; `auth_rate_limits` shape), `scripts/verify.mjs`, `scripts/ci/classify-lanes.mjs`, `ui/e2e/capture.spec.ts`.

**Seat note (fact, not a question):** `grill-flash` rung 1 `opencode/deepseek-v4.1-flash-free` is disabled for the day after the free usage limit; this round runs on rung 2, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`. Local time is Thursday 12:36, inside the peak window.

**Nothing settled is reopened.** Q1–Q18 of the 2026-12-17 round, the three owner instructions and AC-1…AC-22 stand. This frontier is only *how the approved spec becomes code*: round boundaries, mock set, amendment order, seams, gates.

---

## A. The spine

❓ **Q1** - **Five rounds, not one: do we split the implementation into R1–R6 on this shape?**

The spec is one feature but five different kinds of work: docs/contracts, drawings, a UI surface with no server, a migration plus a settings screen, and a model route. Bundling them means one PR with a migration, a wire change, a UI surface and a §16 decision inside it — the exact shape AGENTS §3 says lands at Tier 2 *with* an independent reviewer, and the shape that has failed before when the mock and the build drifted. Proposed split, each a PR off `main` with one round doc:

- **R1** — spec amendments only (UI shell pointer + sidebar-block shell amendment; assistant spec changelog + `## Delivery rounds`). No code. Ends with owner approval.
- **R2** — mock set + claims catalogue (shell re-cut + assistant feature set). Signature before any code.
- **R3** — UI pilot: feature flag, shell launcher, sidebar block, capability registry, page context, **deterministic palette only** (no route, no model, no migration).
- **R4** — migration `0046_assistant` + `GET/PUT /v1/assistant/settings` + Admin page + 3-level toggle persistence (still no model call).
- **R5** — `/v1/assistant/chat` + provider-agnostic adapter + level→candidate resolution + per-officer/per-level budgets + palette degradation.
- **R6** — voice (Web Speech adapter, consent, recognition/TTS states).

➡️ **Recommendation:** Yes — six rounds, that order, one worker each, serial.
**Cost:** Six round opens, six sign-offs, six merges from a metered provider window that closes at 18:00. Between R3 and R5 the product ships a palette-only assistant, so US-43's "Wave 1 plus voice in the composer" is visibly narrowed until R6 — which is why Q11 puts the split in the spec, not only in round docs.

---

❓ **Q2** - **R1 is a docs-only round whose only product is an approved amendment set — do we start there and stop for approval?**

R1 would: add the shell pointer and the short sidebar-block amendment to `member-registrations-ui.md` (§4.2 shell rules + one shell AC for the block/launcher), add a changelog line and a `## Delivery rounds` section to `member-registrations-assistant.md`, and **not** touch the API spec. The assistant spec is not in the §10a protected set, so the parent writes it; AGENTS §2 then requires a `reviewer-pro` 0813 review of the exact text and a separate owner approval before an implementer builds.

➡️ **Recommendation:** Yes — R1 is docs-only, Tier 1, runs the `docs` CI profile, and R2 does not start until the owner approves the amended text.
**Cost:** One extra wait before any drawing or code. R1's diff is unverifiable by tests (it is prose), so its only control is the 0813 review and your reading — the same bar the assistant spec itself passed today.

---

❓ **Q3** - **R3's pilot scope: launcher + sidebar + palette, claiming AC-1…AC-6, AC-19…AC-22, and deferring the rest — do we hold it to that?**

R3 claims: AC-1 (launcher/block present on signed-in pages, absent on `/connect` and `/v`), AC-2, AC-3 (expanded buttons / 56 px rail + Fluent `Menu`), AC-4 (pre-prompt opened, **no write**), AC-5 (registry-only refusal), AC-6 (four-tier table, writes hand off), AC-19 (a11y/copy), AC-20 (placeholder honesty), AC-21 (flag off), AC-22 (mock + baseline). Deferred with dispositions: AC-7 partial (dialog-opens only), AC-8/9/10 deferred (no directives, no route), AC-11…AC-15 deferred to R4/R5, AC-16 to R6, AC-17 partial (in-memory transcript only), AC-18 to R4.

➡️ **Recommendation:** Yes — exactly that claim/defer set, recorded as an AC→round table (Q11), and AC-4/AC-6 proved by a DOM test that intercepts fetch and asserts zero write requests plus a real `ContactsDialog` opened read-only-prefilled.
**Cost:** The pilot's "explain" is registry-owned page copy, not model narrative — a thinner first impression than the spec's vision, and the intelligence toggle is absent until R5 (AC-13 deferred), which a reader will notice before you do.

---

❓ **Q4** - **Tier 2 with the peak seats, single worker, no parallel tracks — is that the execution mode for R2–R5?**

R3–R5 are multi-file behaviour, then a wire contract, then a migration: Tier 2 by `orchestrator-policy.md`. Worker `worker-flash` at peak is `cline-pass/cline-pass/deepseek-v4.1-flash-1017`; the independent code reviewer is the 1214 build (`cline-pass/...-1214` at peak), and non-code text (spec, protected) stays 0813. FreeMode is not recommended: its round open requires a probed-and-free model to present, the only free rung failed on the usage limit today, and FreeMode's review is spec-conformance only — too light for a migration and a wire shape. All of R3–R5 touch shared shell files, `openapi.ts` or `migrations.ts`, so they are not track-disjoint; one worker, serially.

➡️ **Recommendation:** Yes — Tier 2, `worker-flash` peak rung, 1214 code reviewer, 0813 for R1's spec text, one worker, no `Workers: parallel`.
**Cost:** Metered cline-pass tokens for a worker and a reviewer on every round, and a round that spills past 18:00 must switch provider (recorded in the Seats table) or park — the peak window is four working hours from now.

---

❓ **Q5** - **Round mechanics: own worktree, preflight-copied brief fields, five verbs, `publish` only on your word — do we fix that now?**

Each round: cut its own worktree/slot from `main`, `npm run round:preflight` supplies `branch:`/`tree:`/`files:` for every seat brief (never from memory), the round doc is committed first, `Verbs this round needs: branch, commit, push, pr, merge` (five briefs, default cap 12), reviewer dispatched against `documents/rounds/review-brief.md`, and `publish` never pre-authorised.

➡️ **Recommendation:** Yes — record those mechanics in each round doc at open, exactly as above.
**Cost:** Five git chains means five explicit verb approvals from you (§9) unless a round is placed unattended; and a worktree per round pays one dependency install unless the slot's stamp matches.

---

## B. Mocks and parity

❓ **Q6** - **Two homes: re-cut `mockups/v2-shell/` for the launcher and sidebar block, and open a feature set `mockups/assistant/` for the window and Admin page — agreed?**

The launcher and the sidebar block *are* shell chrome (UI spec §4.2, FR-1/FR-4–FR-8), so their states belong in the shell set: `01-shell-expanded-light`, `02-shell-collapsed-light`, `03-shell-expanded-dark`, `06-mobile`. The floating window, its degraded/palette states and `#/admin/assistant` are a surface with its own route and its own operations home — the Notifications precedent for a feature set (`orchestrator-policy.md`, Mock parity exception), needing your ruling that it is a feature and not a round's variant. Its catalogue would be `documents/mock-claims/assistant.json`.

➡️ **Recommendation:** Yes — shell re-cut in `mockups/v2-shell/`, new `mockups/assistant/` set with its own catalogue, your ruling recorded in R2's doc as the admission basis.
**Cost:** Two sets and two catalogues to keep in step; and per the new classifier, every edit under `documents/mock-claims/**` runs the `ui` and `ui-e2e` CI lanes, so catalogue churn costs a few minutes per PR. The shell re-cut also voids the existing shell signature until you sign the re-cut.

---

❓ **Q7** - **R2 draws ten states now and defers the voice states — is that the inventory?**

1. Shell expanded, Assistant block with three buttons · 2. shell collapsed 56 px, one icon button · 3. block's Fluent `Menu` open · 4. 360 px rail, no horizontal scroll · 5. panel closed (launcher only) · 6. panel open, idle/empty · 7. panel with a palette answer and one "opened dialog" result · 8. panel degraded (level not configured / palette notice) · 9. placeholder page, explain-only · 10. Admin page rest, plus 10b error/unconfigured. Deferred to R6: listening, permission-denied, read-aloud. Deferred to R5: typed directive blocks (summary/choices).

➡️ **Recommendation:** Yes — those ten/eleven states in R2, voice and directive states in their own rounds.
**Cost:** A large R2 catalogue and a slow signature sitting; the alternative — six states now — leaves R3's DOM tests asserting states with no drawing, which is a claim with no artefact (`rounds/README.md`, "a new screen has no baseline until its entry is added").

---

❓ **Q8** - **You sign R2 as `signed` (no auto-signed), and R3/R4 carry the baselines and the coverage line — agreed?**

No unattended round is proposed, so `auto-signed` never comes into play. R2's sign-off row names `mockups/<set>/<file>.png` + sha256 + the absolute folder in the request; R3 and R4 add `ui/e2e/capture.spec.ts` and `capture-verify.spec.ts` entries with committed PNGs, and each round carries `Mock coverage: claimed … · e2e-only … · deferred …` matched against the assistant ACs through the catalogue's `acsMatch`.

➡️ **Recommendation:** Yes — owner-signed only, baselines in the same round as the screen, coverage line every round.
**Cost:** R3 cannot merge until the capture lane runs and the hashes are in the round doc; a screen with no drawing yet (Admin page) blocks R4 the same way.

---

## C. Specs and contracts

❓ **Q9** - **Amend the UI spec in R1, and land the API spec + Zod + `openapi.json` snapshot inside R4 and R5 as their first commit — not ahead of them?**

`parallel-ui-api.md` freezes a contract only when UI and API run *in the same round*; here they are the same round for R4/R5, so the contract entry, schemas and snapshot are that round's first commit and the UI builds against stubs derived from them. No unfrozen contract sits in `main` between rounds. The standing backlog exception applies and is recorded again: UI fixtures are hand-written from the contract examples with a conformance test, because no generator exists.

➡️ **Recommendation:** Yes — UI spec in R1; API spec + schemas + snapshot inside R4 (settings) and R5 (chat), each as the round's first commit.
**Cost:** R4/R5 are internally serial (contract commit, then screen), so each is a little slower than a clean parallel build; and a shape discovered late costs a spec amendment PR rather than a client-side workaround.

---

❓ **Q10** - **Degradation is `200` with a typed `notice`, and we add no new problem codes — agreed?**

AC-14/AC-15 say the palette answers when no candidate can be called, and AC-13 says only an unknown/missing level is a refusal. So `/v1/assistant/chat` answers `200` with `{ mode: 'model' | 'palette', notice: 'model_unconfigured' | 'level_not_configured' | 'quota_exhausted' | 'provider_unavailable' }`; `validation_error` stays the only `422`, `too_many_requests` the only `429`, and the API spec's Errors table gains no code.

➡️ **Recommendation:** Yes — 200 + `notice` enum; no new problem codes.
**Cost:** The product then has one place where a soft failure is not a problem+json error, so the assistant must render notices inline (a deliberate, documented difference from write errors), and a reviewer may argue for codes later.

---

❓ **Q11** - **The wave split, the voice deferral and the AC→round table live in the assistant spec — not only in round docs?**

AGENTS §17 and §2 both forbid a decision living only in a round doc, and round docs are ephemeral. The assistant spec would gain `## Delivery rounds` (R1–R6, the ACs each claims, the gates each needs) and a changelog line recording: Wave 1 split into 1a/1b, voice moved to its own round, toggle landing with the model route.

➡️ **Recommendation:** Yes — spec owns the rounds table and the changelog; round docs cite it.
**Cost:** One changelog edit per round (a clarifying edit, no re-approval), but any *wave* change later is a behavioural amendment needing 0813 review and your approval again — which is the point.

---

## D. UI seams

❓ **Q12** - **One capability registry in `ui/src/assistant/capabilities.ts` + `surfaces.ts`, a server `tools.ts` keyed by the same ids, and a meta test that makes the two sets agree — agreed?**

The registry holds id, Title Case label, registry-owned pre-prompt, route matchers, a `when(ctx)` predicate, the confirmation tier, the owning surface id, the wave and availability. `surfaces.ts` maps surface ids to the real components (`ContactsDialog`, `AssignSherpherdDialog`→`AssignShepherdDialog`, `ReasonDialog`, `ConfirmDialog`, `PublishDoor`, `MemberNotificationDrawer`, `HeadcountDialog`, `DialogShell`-based page-local dialogs). `tests/meta/assistant-capabilities.test.ts` parses both files and fails when the id sets differ, when a surface id has no importer, or when a capability names a route missing from `ui/src/app/router.tsx`.

➡️ **Recommendation:** Yes — that split and that guard.
**Cost:** A parser-based guard is brittle against refactors (it reads TS with a regex); the alternative, a shared JSON imported by both builds, drags cross-workspace plumbing into the UI build for no behaviour.

*(Typo guard: `AssignShepherdDialog` — the registry names the existing component.)*

---

❓ **Q13** - **Page context via a `PageContextProvider` in `AppShell` plus one publishing hook, with the member record as Wave 1's only publisher — agreed?**

`ui/src/assistant/PageContextProvider.tsx` wraps `<Outlet/>`, exposes `usePageContext()` to the panel and the sidebar block, and `usePublishPageContext(value)` to pages. `MemberDetailPage` publishes `{ memberNo, verification: 'unverified' | 'pending' | 'verified' }` from its existing detail read; every other page publishes nothing and gets route-only suggestions. No DOM inference, no duplicate query state.

➡️ **Recommendation:** Yes — provider + one publisher in Wave 1.
**Cost:** A new cross-page convention whose second call site (Events) then admits a `ui-patterns.md` entry under the live-instance rule; until then it lives in the round doc and the UI spec amendment, so R3's reviewer will be checking a convention with one instance.

---

❓ **Q14** - **Curated top-3 from §3.9 for the Wave-1 routes, and the generic explain trio everywhere else — agreed?**

Seed the registry with the §3.9 rows for `/members`, `/members/:memberNo`, `/members/new`, `/members/:memberNo/edit`, `/members/archived`, the placeholder routes and `/settings`. Every other route (Events, Notifications, Imports, Shepherding, USSD) shows `What Is This Page?`, `Explain This Page's Actions`, `Open Assistant` until its wave. Ranking stays curated; action-audit counts only after R4's table exists and never before a wave's capabilities are available.

➡️ **Recommendation:** Yes — curated now, generic trio elsewhere.
**Cost:** Most of the product shows the generic trio, so "the three workflows most likely on this page" is literally true only on Members for a while, and the first impression under-sells the feature.

---

## E. Server, data, dependencies

❓ **Q15** - **Two independent switches, both off by default: build-time `VITE_ASSISTANT` in the UI, runtime `ASSISTANT_ENABLED` in the server env schema — agreed?**

The UI compares against the exact string `'true'` (the `isLocalTools` pattern) and hides launcher and block when off; the server mounts the assistant routers only when its own flag is on, so a disabled server answers `route_not_found` and an enabled UI degrades to the palette. No runtime config endpoint in Wave 1 — that would be a route and a wire contract bought for nothing.

➡️ **Recommendation:** Yes — two flags, both default off, no config endpoint.
**Cost:** Turning the assistant on for one church is a rebuild plus an env change (the Compose publish cycle does that anyway), and two switches can drift — each round records both settings and a test covers each direction.

---

❓ **Q16** - **One migration `0046_assistant` carrying three tables, pre-authorised by you naming R4, with `smoke` and the drift check — agreed?**

Tables: `assistant_settings` (single row: ordered candidates per level as JSONB, default level, `updated_by`, `updated_at`), `assistant_usage` (officer, level, day → requests, tokens; dedicated rather than writing assistant keys into `auth_rate_limits`, whose name and window semantics belong to auth), `assistant_action_audit` (append-only: actor, capability id, target, level, outcome, at) plus the member-purge scrub hook. The round runs `npm run smoke`, the PGlite migration test and the ORM/schema drift check.

➡️ **Recommendation:** Yes — one migration, three tables, R4 pre-authorised by name in advance.
**Cost:** A hard gate under §17 that you must name before dispatch; one migration is harder to review than three, and a mistake costs a follow-up `0047` instead of an amend.

---

❓ **Q17** - **The admin-role gate is one middleware `requireAssistantAdmin()` that today allows any authenticated officer, with a test that it runs — agreed?**

`src/routes/assistant-settings.ts` calls it on both verbs; `src/authn/roles.ts` holds the seam, carries the backlog row's identity and the switch point in its comment, and a route test asserts it is invoked while the Admin page renders no admin-only claim. The existing `documents/backlog.md` row remains the gate's owner; no new row.

➡️ **Recommendation:** Yes — one named middleware, one test, the existing backlog row.
**Cost:** Dead code until the auth feature lands, which a reviewer must accept; the alternative is editing the route later, which is exactly the protected change the spec's "keeps an authorization-check seam" exists to avoid.

---

❓ **Q18** - **No new packages anywhere: adapter over plain `fetch`, hand-written directive guards, hand-written palette matcher, Web Speech only for voice — agreed?**

- `src/assistant/provider.ts`: a port plus a `fetch` implementation against an OpenAI-compatible endpoint; key `ASSISTANT_PROVIDER_KEY` server-only in env; model ids only in `assistant_settings`; no SDK, so no §16 package gate.
- The data-processor decision (named processor, no-training/no-retention, DPA before production, region, no prompt logs, `no-store`) is written into the assistant spec and signed by you **before R5 starts**.
- Client-side `UiDirective` validation by narrow hand-written guards in `ui/src/assistant/directive.ts` — the `ui` workspace does not depend on Zod, and promoting it would be a §16 introduction; the server's Zod remains the contract, with a conformance test.
- Palette matching is a hand-written token matcher, no fuzzy-match package.
- Voice in R6 is browser Web Speech API only; no speech package; a server-side STT is a later round if the privacy boundary demands it.

➡️ **Recommendation:** Yes — zero new dependencies across R1–R6, with the DPA decision signed before R5.
**Cost:** Hand-rolled request mapping, timeouts and retry (~a day inside R5) and two validators to keep aligned; and R5's DPA sign-off is a real gate that can hold the round, as it should.

**Parent note beside the round (not a rewrite of the seat's text).** (1) Seat-ranking correction: the `reviewer-pro` class's code-reviewer first rung is `opencode/deepseek-v4.1-flash-free` (the 1214 build) unless the worker ran on 1214, falling to `ollama-cloud/deepseek-v4.1-flash:1214`; the cline-pass peak rung is `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (not a cline-pass `-1214`; see `documents/agents/seats.json` and AGENTS §3). Non-code/spec/protected text remains `ollama-cloud/deepseek-v4-pro:0813` only. (2) Nothing in this round is approved yet; the owner's answers settle the decisions (AGENTS §2). (3) Q6's feature-set admission ruling and Q16's migration pre-authorisation by name are owner decisions the round asks for explicitly.


### Answers (owner, 2026-12-17)

The owner answered the implementation frontier: **"all yes"**, and added: **"put this under feature flag"** — recorded here and in the R1 spec amendments (`documents/specs/member-registrations-assistant.md` `## Delivery rounds` + `## Change log`; `documents/specs/member-registrations-ui.md` §4.2 rule 9 + AC-67).

- **Q1–Q18 accepted as recommended**: six rounds R1–R6 (R1 spec amendments → R2 mock set → R3 deterministic UI pilot → R4 migration `0046_assistant` + settings route + Admin page + toggle persistence → R5 `/v1/assistant/chat` + provider adapter + budgets → R6 voice); R1 docs-only Tier 1; R2–R5 Tier 2 on the peak `worker-flash` seat with independent code review and 0813 for spec text; worktree/preflight/five-verbs mechanics; shell re-cut in `mockups/v2-shell/` + new `mockups/assistant/` feature set (+ `documents/mock-claims/assistant.json`); ten R2 states; owner-signed R2, baselines in R3/R4; contracts inside R4/R5; `200` + typed `notice` degradation with no new problem codes; `## Delivery rounds` owned by the spec; capability registry + server `tools.ts` + meta test; `PageContextProvider` with `MemberDetailPage` the only Wave-1 publisher; curated §3.9 top-3 for Wave-1 routes and generic trio elsewhere; two flags `VITE_ASSISTANT` + `ASSISTANT_ENABLED`; one migration `0046_assistant` (three tables, R4 pre-authorised by name); `requireAssistantAdmin()` seam with the existing backlog row; zero new packages with the data-processor/DPA decision signed before R5.
- **Feature flag instruction**: the whole assistant — launcher, sidebar block, floating chat window, Admin settings page, routes, model calls and voice — sits under the off-by-default feature flag(s); nothing renders or calls when off; tests cover both directions.

---

## 9. R2 surface grill round (2026-12-17, peak) - answered

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (peak) - skill: grilling

The seat mapped the open design choices left after the owner's direct R2 amendments (sidebar pin,
composer reference, compact level menu, squared Fluent input, 420x560 floating panel over a drawer)
and asked twelve numbered questions; the full frontier with the seat's recommendations and costs is
recorded in `documents/rounds/assistant-r2-mocks.md` `## Grill`. Owner's answer: **"all other
yes"**, Q10 agreed, Q9 confirmed as Admin-page-only model editing.

- **Q1 Yes** - bottom-right launcher stays as drawn and remains visible while the panel is open as
  the toggle that closes it (`aria-expanded="true"`), and as the focus-return target.
- **Q2 Yes** - one panel width (420) at every width >= 861, right-anchored, `max-width:
  calc(100vw - 56px)`; at 861-1023 the non-modal panel may cover the page's right column.
- **Q3 Yes** - below 861 px the open assistant is a full-height **modal** end sheet through
  `DrawerShell` (extend its width contract to accept a full-width value); R3 adds the sheet's baseline
  capture because no R2 drawing exists for the open 360 state.
- **Q4 Yes** - mic and Read Aloud render from R3 (visibly unavailable, accessible name + short
  tooltip) until R6 turns voice on; the R2 drawing shows them unavailable.
- **Q5 Yes** - closing the panel unmounts it and clears the transcript; a route change with the panel
  open keeps the conversation.
- **Q6 Yes** - the degraded notice is a persistent slim strip pinned above the composer (not the first
  row of the thread), cleared when a model call next succeeds; state 07 is re-cut.
- **Q7 Yes** - an unconfigured level is marked `Not configured` in the menu and cannot be chosen; if
  the persisted level is unconfigured the trigger reads `Level 2 Not configured` and the palette
  notice shows.
- **Q8 Yes** - only the **default level** must carry a valid candidate; other levels may be saved
  empty as not configured (shown per level); the page badge follows the default level; state 10 is
  re-cut (default-level refusal, per-level Not configured tag, no contradictory last-changed line).
- **Q9 Yes** - model editing lives only on the Admin page (open to authenticated officers until the
  auth feature lands); the chat user has no option to add models. Admin candidate rows are inline
  monospace `provider/model` inputs with position number, Move Up / Move Down / Remove, and
  `Add Candidate` appends an empty row; save validates non-empty, unique and shape.
- **Q10 Agreed** - two route-aware trios: placeholder/unbuilt/dev routes keep `What Is Not Built
  Yet?`; built routes use `Explain This Page's Actions`. Additionally (owner): suggested workflows
  are **prefilled from the specs and features** and undergo **review for ranking with frequent
  system use** (action-audit counts).
- **Q11 Yes** - the launcher's empty-open state is covered by derivation (same frame, empty thread,
  composer focused), recorded in the round doc, with R3's baseline capture showing the built state;
  no eleventh drawing now.
- **Q12 Yes** - keep "Ama Mensah" as sample identity; recorded as fictional in the round doc.

---

## 10. Level names (owner, 2026-12-17)

Owner instruction: **"drop the grill results. keep 'Quick / Thoughtful / Deep' as the 3 lavels
rename, without the standard/enhanced/maximum."** The three level labels are **Quick**, **Thoughtful**
and **Deep** everywhere - the composer trigger, the menu, the Admin group headings and the default-level
select. The visible "Level 1-3" numerals and the Standard/Enhanced/Maximum tier words are dropped. The
stored enum (mr.assistant.level.v1, { level: 1 | 2 | 3 }) is unchanged; an unconfigured saved level
reads `<level> · Not configured` (e.g. `Thoughtful · Not configured`). The naming grill round is
discarded and not recorded.

---

## 11. Guided prefill flow (owner, 2026-12-17)

Owner instruction chain: the first A2UI round did not give the requested feature; the feature is
**picking any workflow and completing its inputs stepwise in the chat, then a button opens the owning
form prefilled with everything supplied** ("member registration form is only an example"). Owner
answers to the further grill rounds: **Q2 agreed** - the chat surface renders **3-4 fields at once**
as a step card, not one input per chat turn; all other questions (Q1, Q3-Q10) yes as recommended.
CopilotKit is not adopted (it is agent plumbing, not our capability declarations; its agent-driven
state would send answers to a provider); A2UI is not adopted; decision 18 unchanged.

- **AC-23** adds the guided prefill flow; AC-7/AC-8/AC-9/AC-17/AC-22 amended; decision 19 records
  the registry `intake` declaration, one generic `GuidedFlowBlock`, shared pure validators,
  the in-memory handoff to owning page / DialogShell dialog / DrawerShell drawer, and the R3 engine
  with exemplars (Add a New Member -> MemberFormPage page; Log a Call -> LogCallDialog dialog).
- **R2** mock set grows to **thirteen** states: 11 `flow-step` (Name card, three fields, Step 1 of 8),
  12 `flow-validation` (Contact card, invalid email error, Skip), 13 `flow-summary` (Ready to Open,
  masked contacts, `Open Member Form`).
- **Refinement from the Microsoft "Build Agentic UI" article** (Blazor AI components, AG-UI):
  typed content blocks rendered by the app's closed renderer; frontend actions executed by the client
  (the `Open <Surface>` handoff); human-in-the-loop as the application boundary (the flow card owns
  structured input; the model may only select the capability id); client-only state for the draft
  (not shared with the agent); protocol-informed, not coupled. Pending owner approval of the amended
  spec text and a fresh 0813 review before R3.

**Refinement grill round (owner, 2026-12-17, all yes).** The Microsoft Agentic-UI patterns were taken
through the grill seat and accepted: typed closed client block model with per-kind lifecycle (flow
`active | complete | cancelled | error`; model blocks `pending | complete | error`; frontend
action `idle | pending | opened | failed`), each block under a render error boundary; flow card
carries a quiet `Cancel Flow` (clears the draft, leaves "Flow cancelled. Nothing was saved.");
typed client-owned frontend actions (`Open <Surface>` / navigate; approval block only for an R5
low-tier gateway write); proposal-vs-committed boundary (the summary is an uncommitted proposal, the
owning surface is the only commit, no sync-back); client-only answers with registry-derived
`flowContext` metadata only in R5 requests; R5 is non-streaming (one validated JSON body) with a
pending block and `AbortController` cancellation; no activity/reasoning/tool-call blocks (provider
reasoning stripped by the adapter); composition feature container / presentational message list /
composer / closed block renderer. Recorded as decision 20 and AC-8/9/10/19/22/23 amendments; flow
states 11-13 re-cut with `Cancel Flow`, inventory stays thirteen states.

**Seat/window note (owner, 2026-12-17).** The peak `grill-flash` selection for these rounds was the
1214 build on `cline-pass` (`cline-pass/cline-pass/deepseek-v4.1-flash-1214`) after the class's
first rung `opencode/deepseek-v4.1-flash-free` hit its free usage limit for the day.

**Existing-implementation survey (2026-12-17).** CopilotKit (MIT), assistant-ui (MIT), Vercel AI SDK
UI (Apache-2.0), the AG-UI TypeScript SDK (MIT) and A2UI were checked against our stack (React 19 +
Fluent UI v9, Vite, Express + Postgres, Zod contract, non-streaming, client-only draft). None supplies
the feature itself: the per-capability step declarations, Fluent step cards, shared validators,
prefill handoff and owning-surface integration are ours in every option, and every library adds a
package/runtime/protocol under the section 16 gate (and prebuilt chat UI would compete with Fluent
UI). assistant-ui is the closest headless chat shell with a custom runtime, tool UI and approvals;
the disposition is to keep the thin in-house block model/flow for R3 and revisit assistant-ui
primitives only if the chat shell work proves heavy (or streaming/thread persistence/multi-agent
becomes a requirement), through section 16 then.

**Flow surface (owner, 2026-12-17).** Cancel Flow sits in the panel header top right, beside the
close X (not in the action row) so the bottom controls stay uncluttered. Flow states render on a
grown floating panel, **480 x 680** (other assistant states 420 x 560): a 420 x 560 panel left only
~334 px of thread, too tight for a 3-4 field step card. The side drawer is still not adopted: a
non-modal docked shell would be new work and covers ~39% of the content width; the grown floating
panel gives the vertical room while keeping the page visible.

**Side drawer rejected (owner, 2026-12-17).** A side drawer was briefly requested ("reduce width of
chat window and adopt a side drawer") and immediately reversed: **"keep as-is. revert to previous
dimension. hiding and showing is key to showing underneath form."** The assistant stays the floating
non-modal panel (420 x 560; flow states 480 x 680), so the officer can hide and show it to see the
owning form underneath. No side drawer.

---

## 12. Model interactivity grill round (2026-12-19, off-peak, free 1214 rung) - answered

Grill seat: grill-flash opencode/deepseek-v4.1-flash-free (off-peak) - skill: grilling

The owner asked how the assistant talks to the model, whether the model understands the spec and all
page functionality, and how it cuts out noise from unrelated pages. The seat mapped the current
spec and asked 16 questions; the owner answered Q1-Q3, Q5, Q7-Q10, Q12-Q16 as recommended, Q4 and
Q6 agreed with the note that a workflow selected from the sidebar is scoped further, and Q11 agreed
that the admin chooses models and effort following how the flash models work. The refinement round
(Q1 sidebar selector, Q2 workflow-scoped prompt, Q3 per-level effort) was answered all yes.

Recorded in the spec as AC-24 and decisions 21-24 (with AC-5/9/11/13/14/18/23 and decisions 14/16/19
amended; R3/R4/R5 rows and Testing Decisions updated): palette-first dispatch and stateless bounded
history; page-scoped prompt from registry metadata only, workflow-scoped when a capability is
selected or a flow is active; closed output choice/open_surface/navigate; one provider endpoint with
one pass through candidates then palette; per-level effort low/medium/high; typed minimal page
context and sensitive-input guard; single-shot reads; proposal audit; route-only fallback; the
decision-14 sidebar selector built in R3; Admin mock 09/10 re-cut at R4 for the effort control.

---

## 13. Workflow onboarding grill round (2026-12-19, free 1214 rung) - answered

Grill seat: grill-flash opencode/deepseek-v4.1-flash-free (off-peak) - skill: grilling

Owner question: how are subsequent workflows built and other pages added; can a user run a job and
approval enable such a feature, or is static-built-upfront more maintainable? Seat answer: static is
more maintainable here; "job + approval" is a deterministic CI/meta validation job plus the existing
spec/mock/PR approvals, not a runtime generator. Owner: Q2 agreed (codify one meta-test-enforced
onboarding bundle; where membership surfaces are already built the marginal work is declaration,
metadata and tests with no new owning surface), Q5 modified (sidebar capacity rises from three to
up to five shown entries, with `View more...` opening a popup Fluent Dialog for the remainder), all
other Q1-Q11 yes.

Recorded in the spec as decision 25 (static definitions, bundle + meta test, reviewed prompt metadata,
route descriptors, affected-states-only mock parity, CI job + owner approvals, no runtime
generation/enablement, deferred narrow override, optional offline scaffolding, batch by page/topic)
and decision 14/AC-2/AC-3 (up to five shown + View more dialog; generic/placeholder trios stay three).