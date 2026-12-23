# chat-assistant - the page-aware officer assistant mock set

The target drawings for the assistant feature (`documents/specs/member-registrations-assistant.md`,
AC-1..AC-25). The set lives in the tracked `mockups/` folder at the repository root (AGENTS.md
section 14) and is reviewed through `documents/mock-claims/assistant.json`; it is **not** source.
The shell and tokens are `../mvp-offerings/mock.css`; `assistant.css` declares only the assistant's
own surfaces (sidebar block, launcher, floating panel, composer, level menu, flow card, Quick Paste
and proposal block, View more dialog, Admin priority lists). The R2 signed set was thirteen states;
the R3 drawing round re-cut five (05, 06, 11, 12, 13) and added six (14-19), making **nineteen** live
images. Every image is owned by the recorder in `capture.mjs` (one live file per state, versions in
`history.json` and `../_archive/chat-assistant/`).

The owner signed the thirteen R2 states on their pinned hashes on 2026-12-17 (catalogue
`coverage: "signed"`). All names and member data are fictional sample data. R2 states 01-04, 07, 08,
09 and 10 are unchanged and keep those signed hashes; 07-panel-degraded remains the R5 degraded
target (R3 has no model, so its level menu and degraded strip are not re-drawn).

| State | Frame | What the image shows |
| --- | --- | --- |
| `01-shell-expanded.png` | 1440x900 | Members list in the 260 px shell; the Assistant block (`Find a Member`, `Add a New Member`, `Find by Contact`) pinned immediately above Date and time; shell launcher bottom-right; panel closed. |
| `02-shell-collapsed.png` | 1440x900 | The same page in the 56 px rail: the Assistant block is one chat icon button pinned immediately above the footer; launcher; panel closed. |
| `03-shell-menu.png` | 1440x900 | The rail button's Fluent Menu open (Find a Member / Add a New Member / Find by Contact, divider, Open Assistant), clearing the footer. |
| `04-shell-360.png` | 360x988 | 360 px shell: `Sections` replaces the top nav, 56 px rail with the assistant icon above the footer, launcher reachable, no horizontal scroll. |
| `05-panel-open.png` | 1440x990 | Member M-1001 (Ama Mensah, active, one owned unproven phone contact, not confirmed) with the 420x560 floating panel: member context, Verify Membership explain-only pre-prompt and plain-text explanation (no `Open Verify Membership`, no code), composer without the R3 level menu, disabled mic and Read Aloud, disclaimer; sidebar shows the first five entries (`Verify Membership`, `Assign Shepherd`, `Add Subscription`, `Manage Contacts`, `Edit Member`) plus `View more...`. |
| `06-panel-palette.png` | 1440x900 | Members list, panel open: deterministic palette answer "One match: Ama Mensah (M-1001)" with `Open Member`; no level menu in R3. |
| `07-panel-degraded.png` | 1440x900 | Members list, panel open: a persistent warning strip directly above the composer ("The assistant could not reach a model. Deterministic answers are still available.") with the palette answer in the thread. Stays the R2-signed R5 target; not re-cut in R3. |
| `08-placeholder.png` | 1440x900 | Admin / Ministries placeholder page (dashed placeholder card, `Placeholder` badge) with the explain-only Assistant block (What Is This Page? / What Is Not Built Yet? / Find the Related Page). |
| `09-admin-rest.png` | 1440x900 | Admin / Assistant settings page: Model priority (Quick x2, Thoughtful x1, Deep x1 candidates as inline `provider/model` inputs with position, Move Up/Down and Remove; Add Candidate), Default level select, `Configured` status with last change, Save. Model ids appear only here. |
| `10-admin-unconfigured.png` | 1440x900 | The same page unconfigured: default Quick empty -> inline save refusal naming Quick; Thoughtful empty with a per-level `Not configured` tag; status `Not configured - No default level has been saved yet`. |
| `11-flow-step.png` | 1440x900 | Guided prefill flow on a grown 480x680 floating panel, Add a New Member Step 1 of 3 **Identity**: First name, Other names and Member number all required (labels above Fluent inputs), Continue, disabled Back. Panel header `Cancel Flow` beside the close X; composer without the level menu. |
| `12-flow-validation.png` | 1440x900 | Step 2 of 3 **Personal**: Date of birth / Gender / Place of residence all required, with inline messages (real date of birth, explicit gender choice, residence required), Continue and Back; `Cancel Flow` in the panel header. |
| `13-flow-summary.png` | 1440x900 | Ready to Open four-row summary (**Name**, **Details**, **Residence**, **Reach**) with contacts masked (`Phone added`, `a***@example.com`), primary `Open Member Form`, the prefilled-at-Review note, Back and Edit Answers; `Cancel Flow` in the panel header. |
| `14-sidebar-five.png` | 1440x990 | Member M-1001 record with panel closed; expanded Assistant block shows the five shown entries plus `View more...` (Archive Member is the remainder). |
| `15-view-more-dialog.png` | 1440x990 | The `View more...` `DialogShell` titled `Suggested Workflows` over the member record: muted page line `Member M-1001 · Ama Mensah`, a search box (`Search workflows`), and the first page of all eligible workflows as a two-column context-card grid (Verify Membership, Assign Shepherd, Add Subscription, Manage Contacts - each with a one-line description for judgment), pager `Prev` (disabled) / `Page 1 of 2` / `Next` and `Close`; page 2 holds Edit Member and Archive Member. |
| `16-rail-five-menu.png` | 1440x990 | The 56 px rail on the member record with its Fluent Menu open: five entries, `View more...`, divider, `Open Assistant`. |
| `17-panel-360.png` | 360x988 | 360 px shell with the assistant panel as a full-width sheet below the top bar: palette answer, composer, disabled voice controls, no level menu, no horizontal scroll. |
| `18-flow-reach.png` | 1440x900 | Add a New Member Step 3 of 3 **Reach**: Phone / Email / WhatsApp fields, contact-or-guardian hint, disabled Continue, Back and `Skip Contacts` (reveals the guardian picker). `Cancel Flow` in the panel header. |
| `19-flow-paste.png` | 1440x900 | Quick Paste pre-step: pasted labelled lines, format hint, `Details found` proposal card with the four parsed rows, unmatched-line warning (`Not used: Employer`), `Use These Details` / `Discard`, `Parse Details` / `Start Fresh`; `Cancel Flow` in the panel header. |

## Re-cut

```
node scripts/mock/shell-check.mjs chat-assistant
node mockups/chat-assistant/capture.mjs "<change note>"
```

`capture.mjs` runs `checkShell` on each source page (`01-members.html` feeds states 01-04, 06, 07,
11-13 and 17-19; `02-member-detail.html` feeds 05 and 14-16; `03-placeholder.html` feeds 08;
`04-admin.html` feeds 09-10), fails on any page or console error, records through
`scripts/mock/record.mjs`, and shoots `[data-state~="shell"]`. The flow card's `.flow-field` /
`.flow-input` mirror `mock.css` `.field` / `.input` (their differences are stated in
`assistant.css`). `r3-no-level` hides the level control on the R3 panel states while keeping
`07-panel-degraded` byte-identical to its signed R2 image; `02-member-detail.html` carries the
`View more...` dialog and 56 px menu markup.
