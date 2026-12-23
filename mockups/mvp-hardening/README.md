# MVP release-hardening mocks (local review artifacts)

Tracked in the repository with the rest of `mockups/` (no longer git-ignored, 2026-12-23). The durable record is the spec and
`documents/rounds/mvp-release-hardening.md`; never cite these files as the source of truth.

Designed from the phase-5 / hardening requirements, **not** from the built pages. The build is
compared to them after sign-off.

## Shell

Both mocks reuse the compact shell of `mockups/v2-settings/02-date-time-sidebar.png` through
`../mvp-offerings/mock.css`: 56 px top bar, 260 px contextual sidebar with the Section header and the
pinned date/time + appearance footer, and the dense content grid. `hardening.css` adds only the event
meta grid, the expired row and the USSD notice. Do not stretch a page to fill height; both success
pages are 900 px at 1440.

## Screens

| PNG                              | Surface             | State                                                              |
| -------------------------------- | ------------------- | ------------------------------------------------------------------ |
| `01-active-offerings.png`        | `#/events/event-1`  | Success: every attached offering with its current terms and status |
| `01-active-offerings-empty.png`  | `#/events/event-1`  | No offerings attached; the sessions panel stays                    |
| `01-active-offerings-loading.png`| `#/events/event-1`  | Loading                                                            |
| `01-active-offerings-error.png`  | `#/events/event-1`  | Error with Retry                                                   |
| `01-active-offerings-dark.png`   | `#/events/event-1`  | Dark scheme                                                        |
| `02-simulator-hidden.png`        | `#/ussd/codes`      | Production: the USSD notice and **no Simulator nav item**           |
| `02-simulator-hidden-dark.png`   | `#/ussd/codes`      | Dark scheme                                                        |

## Active offerings panel

The event detail (`#/events/event-1`) gains one read-only panel between the event meta card and the
session list (FR-39, AC-3):

- Title `Active offerings`; meta `Every offering attached · current terms`.
- Columns: Offering, Kind, Currency, Available until, Status, Terms, action.
- **Every attached offering is listed**, including an expired one, because FR-39/AC-3 say every
  offering attached; the expired row is muted and carries an `Expired` badge.
- `View terms` opens the existing terms dialog; the panel itself never edits or creates.
- Footer: `Read-only summary · the full offering detail is post-MVP.`
- Empty copy: `No offerings attached` / `Attach an offering to this event before recording giving.`
- Loading: `Loading the event…`; error: `The event could not be loaded.` + Retry.

The panel is read-only by design: the full offering catalogue/detail is O1 post-MVP.

## Simulator hidden in production

The USSD section in a production build:

- The sidebar keeps Codes, Registrations, Clocking, Headcount, Offerings count, Activities, Products
  and Claims. **The Simulator item is absent.**
- The page carries one notice: `USSD is not live in this production build.` It explains that the
  Simulator is development-only, `POST /dev/ussd/session` refuses, and handset sessions return
  `503 ussd_disabled` until an aggregator and payment provider are chosen.
- A direct `#/ussd/simulator` link keeps the existing development-only MessageBar; the navigation item
  is the changed surface.
- The other USSD pages keep working with the notice; the mocks show Codes as the representative page.

## State copy

- Active offerings empty: "No offerings attached" / "Attach an offering to this event before recording
  giving."
- Active offerings loading: "Loading the event…"
- Active offerings error: "The event could not be loaded." + "Check the API connection and try again." +
  Retry.
- Simulator hidden: the notice text above; no Simulator nav item.
- Simulator deep link (not pictured; existing state): "The simulator is development-only" MessageBar.

## Regenerate

```powershell
node mockups/mvp-hardening/capture.mjs
```

The script loads each HTML file with `?state=<state>` (and `&theme=dark` for the two dark captures)
and writes seven full-page PNGs at 1440 wide.
