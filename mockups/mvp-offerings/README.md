# MVP offering-capture mocks (local review artifacts)

Tracked in the repository with the rest of `mockups/` (no longer git-ignored, 2026-12-23). The durable record is the spec and
`documents/rounds/mvp-mocks.md`; never cite these files as the source of truth.

Designed from the phase-5 spec, **not** from the built pages. The build is compared to them after
sign-off.

## Shell

Every mock reuses the shell of the prototype that produced
`mockups/v2-settings/02-date-time-sidebar.png` — `TopHeader.tsx`, `Sidebar.tsx`,
`DateTimeControl.tsx` and `ThemeControl.tsx` in the local `v2-shell-mock` workspace. The values below
are its computed styles, not a redraw of the PNG:

- 56 px top bar, padding `0 16px 0 20px`, 8 px gap, 1 px `#E0E0E0` rule. 228 px brand, 32 px mark,
  16 px/600 title, 10 px subtitle; 14 px nav with a 2 px inset active underline; account divider.
- 260 px `#FAFAFA` contextual sidebar: 56 px Section header with no rule, `4px 8px 8px` nav,
  38 px items at `0 10px` with 12 px gap and 20 px icons; active row `#EBEBEB` with a 9 px-inset
  3 px `#0775E4` bar.
- Two footer blocks, each with its own 1 px top rule and `10px 12px 12px` padding: 10 px tracked
  labels, 12 px values, 22 px filled accent field, 32 × 16 switch.

Use this shell for all mock designs; port values from the prototype's computed styles rather than
redrawing the PNG.

## Dashboard landing

`#/events/offerings`, top to bottom:

1. **Header** — crumb, `Offerings`, right-aligned quick ranges (This year / 90 days / This month /
   Custom), From/To and Refresh. No lede, no API pill, no long note.
2. **Four KPI tiles** — Member paid (caption: visitors separate), Counted cash, Reconciliation
   (signed variance, `under`/`over`, diverging bar, `Record a count →`), Open pledges
   (outstanding + pending/overdue). One number per tile; the tiles own the window totals.
3. **Breakdown** — one panel with `By offering | By event | By member` tabs. By offering carries
   share-of-paid bars; counted is a column after a divider in offering/event only; By member is top 10
   by paid with no further page. One footer: "Reconciles to the tiles above."
4. **Pledge worklist** — five rows, five columns (member, offering, amount, expected, status). The
   officer, next reminder and Reassign live in an expandable detail row. Header: "This window: 2
   honored · 0 dishonored". `View all 50` expands in place; footer: "All time · newest first · up to
   50". The expanded mock shows the first eight rows in a scrollable body; the build renders all 50.
5. **USSD footer** — one quiet line, non-interactive.

No chart library. The share bars and the variance bar are hand-built CSS; each has a text
equivalent.

## Screens

| PNG                                  | Surface              | State                                                             |
| ------------------------------------ | -------------------- | ----------------------------------------------------------------- |
| `01-offerings-landing.png`           | `#/events/offerings` | Success, By offering: four tiles, tabs, five-row worklist, USSD    |
| `01-offerings-landing-by-event.png`  | `#/events/offerings` | Breakdown tab By event                                            |
| `01-offerings-landing-by-member.png` | `#/events/offerings` | Breakdown tab By member                                           |
| `01-offerings-landing-worklist.png`  | `#/events/offerings` | Worklist expanded to 8 rows                                       |
| `01-offerings-landing-detail.png`    | `#/events/offerings` | One worklist row expanded: officer, reminder, Reassign            |
| `01-offerings-landing-empty.png`     | `#/events/offerings` | Empty window: per-panel copy, all-time worklist stays              |
| `01-offerings-landing-loading.png`   | `#/events/offerings` | Per-panel skeletons, no full-page spinner                         |
| `01-offerings-landing-error.png`     | `#/events/offerings` | Page-level MessageBar with Retry                                  |
| `01-offerings-landing-1024.png`      | `#/events/offerings` | 1024 wide: tiles 2 × 2, tables scroll, USSD one line               |
| `01-offerings-landing-860.png`       | `#/events/offerings` | 860 wide: tiles 1 column, 3 worklist rows, tables scroll           |
| `01-offerings-landing-dark.png`      | `#/events/offerings` | Dark scheme from the same tokens                                  |
| `02-offerings-count.png`             | `#/ussd/offerings`   | Current count, history, collapsed offertories list, pledge record panel |
| `02-offerings-count-dialog.png`      | `#/ussd/offerings`   | Record-count dialog open                                          |
| `02-offerings-count-offertory.png`   | `#/ussd/offerings`   | Record-announced-offertory dialog open                            |
| `02-offerings-count-pledge.png`      | `#/ussd/offerings`   | Record-pledge dialog open                                         |
| `02-offerings-count-lists.png`       | `#/ussd/offerings`   | `Recorded this session` expanded; compact Pledges record panel    |
| `02-offerings-count-none.png`        | `#/ussd/offerings`   | No count for the session yet; empty history                       |
| `02-offerings-count-correcting.png`  | `#/ussd/offerings`   | Correction dialog prefilled, asOf kept, supersede warning         |
| `02-offerings-count-loading.png`     | `#/ussd/offerings`   | Loading                                                           |
| `02-offerings-count-error.png`       | `#/ussd/offerings`   | Error with Retry                                                  |
| `02-offerings-count-dark.png`        | `#/ussd/offerings`   | Dark scheme                                                       |
| `02-offerings-count-dialog-dark.png` | `#/ussd/offerings`   | Record-count dialog, dark scheme                                  |
| `03-page-actions.png`                | `#/events/series/:id` | Series detail: `Actions` menu open holding **three verbs** (Import attendance, Edit, then Archive after the separator); `Refresh` icon immediately **before** the menu; `Back to series` still visible |

The operator page is a **UI** mock under the USSD section: app shell, cards, tables and Fluent-style
dialogs. The handset USSD screens stay in `mockups/ussd/` and are not reused here.

## USSD preview strip

The landing carries one line at the page foot:

- eyebrow `USSD · upcoming`;
- shortcode `*714*88#` and the current/next session;
- the **five offering rows + `0 More`** the spec composes from the events list (not the member
  function menu);
- a pinned `Preview only; no USSD session is opened.` caption.

No handset frame, device chrome, gateway badge or `mockups/ussd/` asset appears in the UI mock. At
1024 and 860 the middle of the strip scrolls horizontally while the preview caption stays visible.

## State copy (for the states not pictured beyond the PNG)

- Landing empty: "No giving in this window" / "Adjust From and To, or pick another quick range."
  The open-pledge tile keeps the window pledge counts; the worklist below is all time.
- Landing loading: role-status "Loading offerings…"; panel skeletons.
- Landing error: "Offerings could not be loaded." + "Check the API connection and try again." + Retry.
- Count loading: "Loading offering counts…"
- Count error: "Offering counts could not be loaded." + Retry.
- Count none: "No count recorded for this session yet. Use Record count to add the first observation."
  and "No observations yet" in the history panel.

## Data consistency

The success values reconcile:

- Member paid 12,450 + visitors 350 = 12,800 recorded; counted 12,000; variance −800.
- Outstanding 1,800 = 3 pending (500 + 800 + 200) + 1 overdue (300).
- The worklist header is window-scoped (`2 honored · 0 dishonored`); the all-time worklist also shows
  the 2025 dishonored and honored rows, so its visible rows do not contradict the header.

## Accessibility

- The breakdown is a real tablist: `role="tab"`, `aria-selected`, `aria-controls`, each panel
  `role="tabpanel"` with `aria-labelledby`; inactive tabs are `tabindex="-1"`.
- The first worklist row is a disclosure: `aria-expanded` plus `aria-controls` to its detail row. The
  other expanders are static in the mock; the build wires one detail row per pledge.
- The variance bar and each share bar have a text equivalent (the signed amount / percentage), so
  colour is never the only signal.
- Loading has a `role="status"` announcement; status uses Badge plus text.
- The build composes Fluent `Card`, `TabList` and `Badge`; the mock's tablist is the visual and
  ARIA contract, and Fluent supplies arrow-key navigation.

## Operator page pattern

Operator pages are **read-first**:

- The page shows status, history and the current lists; no create/edit form is inline.
- Every write action opens a dialog from the panel it belongs to — `Record count` in the toolbar,
  `Correct` on the current/history row, `Record offertory` and `Record pledge` in their panel headers.
- The page stays within the 900 px viewport; the dialog carries the fields and the confirm action.
- After a record, the row appears at the top of its list (or in the Offerings pledge worklist for a
  pledge), a confirmation shows and focus returns to the page.

Apply this to the other operator pages (Headcount next, then Codes, Registrations, Products and
Claims) when they get their mocks.

## Result lists

The count page shows the offertories list, collapsed by default and expanded in the `lists` state:

- `Recorded this session` — offertories recorded for the selected event, offering and session;
  newest first; `View all in Offerings`.
- `Pledges` is a compact record action, not a list: `Record pledge` plus a link to the landing
  pledge worklist.

The offertory list uses the existing `GET /v1/contributions?eventId&offeringId&from&to` read (no wire
change). The session-scoped pledge list was dropped (go-forward grill A5, accepted 2026-11-09) to
avoid an `offeringId`/`eventId` filter on `GET /v1/pledges`; the filter is deferred and the landing
Pledge worklist is the fallback.

The landing keeps the global view: offertory aggregates in the breakdown and the unwindowed Pledge
worklist.

## Regenerate

```powershell
node mockups/mvp-offerings/capture.mjs
```

The script loads each HTML file with `?state=<state>` (and `&theme=dark` where noted) and captures the
full page at 1440, 1024 or 860 wide. It writes 22 PNGs. The page-actions state is captured on its own
because it needs the menu open:

```powershell
node mockups/mvp-offerings/capture-page-actions.mjs
```
