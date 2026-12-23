# V2 shell mockup — review artifact

**Status:** draft, 2026-11-03. **This is a throwaway prototype, not production code.** It lives in the
tracked `mockups/` folder; the durable record is the spec.

The mockup answers one question: what should the shared `MainLayout` / app shell look like before
the V2 UI is built? It is a real Fluent UI React **v9** app (`@fluentui/react-components` 9.75.1,
`@fluentui/react-icons` 2.0.345, React 19, Vite 8), not a static picture. The source is deliberately
kept outside the repo until the layout is approved; the durable record is the spec and these
screenshots.

## What it demonstrates

- Top-level menus (**Members, Attendance, Imports, Shepherding, Admin**) right-aligned over the
  content area, with a brand block on the left.
- A contextual left sidebar that shows the submenus of the active top-level menu.
- Sidebar collapse to a 56 px icon rail, with tooltips on every icon and a collapsed footer.
- Sidebar footer with an accent-theme dropdown and a dark/light switch side by side.
- Fluent UI tokens only; four accent ramps generated with `createLightTheme` / `createDarkTheme`.
- A refined Members landing page: presbyter badge, compact subscription pills with tooltips,
  attendance count/bar with a bare last-attended date, and a `Contacts · n` action instead of raw
  contact values.
- Contacts only through an explicit action: the grid returns a count; a dialog groups phone, email
  and WhatsApp values, with owner/linked status. `Find by contact` is a separate dialog so the value
  never lands in the URL.
- The **Add member** step flow: person and contact, church and involvement, a conditional relationships
  step and a review; the entry screen is `21-add-person-contact.png`.
- The **Subscriptions** surface: policies, household coverage, add-subscription, add-coverage, remove
  coverage and end-subscription dialogs.
- The **contact-verification** states (Phase 3): the per-contact proof badge naming the proof and date,
  the `Actions` menu carrying `Verify membership` / `Confirm member` / `Revoke verification`, the send
  dialog naming the channel and the USSD route, and the public acceptance page outside the shell.
- A full **Shepherding** surface: church report and officer table, per-officer roster with follow-up
  filters, log-call and reassign dialogs, and the still-in-church distribution.
- Responsive fallback: at ≤ 860 px the top nav becomes a sections menu, the sidebar becomes an icon
  rail, and summary cards stack.

The compact grid is the target design. The API currently returns full contact values in
`GET /v1/members` and has no list-level attendance/subscriptions summary; the spec proposes removing
contacts from the list (`contactCount` + a contacts-only fetch) and adding `include=attendance,
subscriptions` list aggregates. The API's request logger also needs to stop logging raw query strings
before contact search can be considered protected.

## Screenshots

| File                           | State                                                    |
| ------------------------------ | -------------------------------------------------------- |
| `01-shell-expanded-light.png`  | Expanded sidebar, light, Members surface                 |
| `02-shell-collapsed-light.png` | Collapsed icon rail, light                               |
| `03-shell-expanded-dark.png`   | Expanded sidebar, dark                                   |
| `04-imports-placeholder.png`   | Superseded: see `mockups/v2-imports/` (local)            |
| `05-meadow-accent.png`         | Accent-theme dropdown applied (Meadow)                   |
| `06-mobile.png`                | 390 × 844 responsive fallback                            |
| `07-shepherding-officers.png`  | Shepherding: coverage, officer table, warning            |
| `08-shepherding-roster.png`    | Shepherding: roster, follow-up filters, log-call actions |
| `09-shepherding-report.png`    | Shepherding: church report and status distribution       |
| `10-members-refined.png`       | Members grid: compact pills, contacts count, bare date   |
| `11-add-member.png`            | **Archived** as `_archive/v2-shell/11-add-member-v7.png`; add-member entry is `21-add-person-contact.png` |
| `12-subscriptions.png`         | Subscriptions and household coverage                     |
| `13-add-subscription.png`      | Add-subscription dialog                                  |
| `14-add-coverage.png`          | Add-coverage dialog                                      |
| `16-contacts.png`              | Contacts dialog grouped by kind; no values in the grid   |
| `17-find-contact.png`          | Explicit Find by contact dialog with a sample match      |
| `18-contacts-editable.png`     | Editable contacts dialog                                 |
| `19-member-overview-*.png`     | Member record Overview, five states (collapsed, subscriptions, relationships, empty, narrow) |
| `20-member-add-adult.png`      | **Archived** as `_archive/v2-shell/20-member-add-adult-v1.png`; see `21-add-*.png` |
| `20-member-add-guardian.png`   | **Archived** as `_archive/v2-shell/20-member-add-guardian-v1.png`; see `21-add-relationships.png` |
| `20-member-edit.png`           | **Archived** as `_archive/v2-shell/20-member-edit-v1.png`; see `21-edit-*.png` |
| `20-member-actions.png`        | Record action row: `Edit` primary beside the open `Actions` menu |
| `21-add-person-contact.png`    | Step flow, add: step 1 Person and contact (stepper 1 of 3)  |
| `21-add-church.png`            | Step flow, add: step 2 Church and involvement (stepper 2 of 3) |
| `21-add-relationships.png`     | Step flow, add with no contact: step 3 Relationships, guardian required (stepper 3 of 4) |
| `21-add-review.png`            | Step flow, add: Review summary (stepper 3 of 3)             |
| `21-edit-involvement.png`      | Step flow, edit M-1001: step 2 Church and involvement (stepper 2 of 4) |
| `21-edit-review.png`           | Step flow, edit: Review of the changed fields (stepper 4 of 4) |
| `22-member-photo-form.png`     | Photo on the edit form: a square on the left of Identity, its height matching the field stack |
| `22-member-photo-dialog.png`   | Profile photo dialog over the record: preview, `Choose a file` / `Take photo` / `Remove`, `Save photo` |
| `22-member-photo-camera.png`   | `Take photo` dialog: the live frame, `Capture`, and the permission fallback |
| `22-members-list-photos.png`   | Members list: a photo avatar on the first row, initials on the second |
| `23-member-verification-badge.png` | Record header M-1001 - a proven email and an unproven phone: the check badge whose accessible name is `Verified · Email · 18 Nov 2026` and whose tooltip names the proof with its mask, and the open `Actions` menu with `Verify membership` (the second contact), `Confirm member` then `Revoke verification` above the divider, then `Archive` and `Purge` |
| `23-member-verification-actions.png` | Unverified record M-1002: no badge, the open `Actions` menu with `Verify membership` and `Confirm member` above the divider, then `Archive` and `Purge` |
| `23-member-verification-sent.png`  | `Verify membership` dialog, email route: the masked email, the member acceptance page as the completion route, the expiry and `Close` - never the code |
| `24-member-acceptance.png`      | Public acceptance page at `/v#t=…`, outside the officer shell: the heading, the channel-neutral message copy, the six-digit field, `Verify my contact` and the footnote - no member data before acceptance and no code |
| `24-member-acceptance-verified.png` | The same page after the code is accepted: the success bar naming the masked phone and the line that closes the flow |

`24-member-acceptance*.png` are the only states drawn outside the officer shell: FR-25b places the page
at `/v#t=<token>`, outside the `#/` router and without a session credential, so their HTML carries no
shell. `shell-check` names them as standalone exceptions (`STANDALONE_MOCKS` in
`scripts/mock/shell-check.mjs`) and the recorder asserts the absence instead of scoring it. This set has
no browser-chrome style, so no URL bar is drawn; the route and the token live in the spec, and no token
appears in a mock. The entry page shows no member data at all - the masked phone is the **success**
state's one disclosure, which is why the two acceptance states are separate.

## Run it

The prototype lives at `%TEMP%\opencode\v2-shell-mock` during the review:

```powershell
cd $env:TEMP\opencode\v2-shell-mock
npm install
npm run dev
```

Useful review URLs:

- `http://localhost:5173/?theme=light&nav=expanded`
- `http://localhost:5173/?theme=dark&nav=expanded`
- `http://localhost:5173/?theme=light&nav=collapsed`
- `http://localhost:5173/?accent=meadow&theme=light`
- `http://localhost:5173/?section=shepherding&sub=officers`
- `http://localhost:5173/?section=shepherding&sub=roster`
- `http://localhost:5173/?section=shepherding&sub=report`
- `http://localhost:5173/?section=members&sub=add-member`
- `http://localhost:5173/?section=members&sub=all-members&member=M-1001`
- `http://localhost:5173/?section=members&sub=all-members&member=M-1001&dialog=add-subscription`
- `http://localhost:5173/?section=members&sub=all-members&member=M-1001&dialog=coverage`
- `http://localhost:5173/?section=members&sub=all-members&member=M-1001&dialog=contacts`
- `http://localhost:5173/?section=members&sub=all-members&dialog=find-contact`

`theme` accepts `light` or `dark`; `nav` accepts `expanded` or `collapsed`; `accent` accepts
`fluent`, `ocean`, `meadow` or `plum`; `section` accepts a section id such as `imports`; `sub`
selects a submenu such as `roster`; `member` opens a member-scoped mock; `dialog` opens
`add-subscription`, `coverage`, `contacts` or `find-contact`.

## Decisions to confirm

The only open question is **Q2** (credential transport) in **Open Decisions** in
[`documents/specs/member-registrations-ui.md`](../../documents/specs/member-registrations-ui.md). Q13 is settled
as the expanded `include=attendance,subscriptions` aggregate. Do not treat any layout choice here as
settled until the spec is approved.
