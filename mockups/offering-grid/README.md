# Offering count — quick-pick before vs single-pass grid after (local review artifact)

Tracked in the repository with the rest of `mockups/` (no longer git-ignored, 2026-12-23). The durable record is
`documents/specs/member-registrations-events-offerings.md` §“V3 phase 5” and
`documents/specs/member-registrations-ui.md` §2.5; never cite this folder as the source of truth.

This mock compares the current click-to-add entry (`01-before-quick-pick`) with the accepted
single-pass denomination grid and its edge cases (`02`–`12`). The page is read-first throughout:
**Record count** is a header action, **Correct** is a history/current-card action, and both open a
dialog. No write form is rendered in the page body.

## Shell

Reuses the compact shell of `mockups/v2-settings/02-date-time-sidebar.png` through the same
`../mvp-offerings/mock.css` token/panel sheet that `headcount.css` and `hardening.css` use: 56 px top
bar, 260 px contextual sidebar with the Section header and the pinned date/time + appearance footer,
dense content. `offering-grid.css` adds only the section-scoped grid, one-off rows, custom-value cap
line, dialog backdrop and the 360 px stacking state. No new chrome.

Every state lives in one page, each in its own `<section data-capture="…">`; the chrome and page are
rendered into each section so every state is a complete, independent screen. The first eleven are
1440 px wide at their natural content height (no viewport stretch); `12-narrow` is 360 px and is
checked for horizontal overflow.

## Screens

| PNG                        | State                                                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `01-before-quick-pick.png` | **Before**: `Record offering count` dialog with the GHS note/coin quick-pick, custom add and the rows table (one row added) |
| `02-grid-blank.png`        | **After**: the grid with every configured GHS denomination blank, `Total GHS 0.00`, As of, Cancel / Record count |
| `03-grid-filled.png`       | Grid with 200×3, 100×7, 50×4, 20 blank, 1×12, 0.50×9; live total, blank rows still visible                  |
| `04-grid-invalid.png`      | One piece count over the cap, inline `A piece count must be 1,000,000 or fewer.`, submit disabled          |
| `05-grid-pending.png`      | Saving: inputs and actions disabled, submit label `Saving…`                                                |
| `06-grid-error.png`        | Server/API error in the footer (`The count could not be recorded.`), submit still enabled                  |
| `07-correction-oneoff.png` | `Correct offering count`, `Keeping asOf 8 November 2026, 10:42`, prefilled grid plus an editable `GHS 25.50 × 2` one-off row |
| `08-custom-merge.png`      | Custom denomination `25.50`, the sums-into-a-configured-row hint, one custom row and `Custom rows: 1 of 50` |
| `09-unconfigured.png`      | Record dialog for USD: no grid, free-form rows, `No denominations are configured for USD.` + Configure denominations |
| `10-all-hidden.png`        | Every GHS denomination hidden: no grid, free-form rows, `All denominations for GHS are hidden; enter one-off rows.` |
| `11-history-hidden-line.png` | Read-first history: the current observation includes a now-hidden `GHS 25.50 × 2`; the line still reads and the observation is intact |
| `12-narrow.png`            | The filled grid at 360 px: one column, stacked custom field and footer, no horizontal scroll              |

## Fixtures

- Event `EVT-2026-001 · Sunday Service` (4 January 2026), session `8 November 2026 · 09:00`,
  offering `Offertory`, currency GHS unless the state names another.
- Signed-in officer `demo.officer` (avatar `DO`) — obviously fake.
- All totals, pieces and recorded times are fictional. No real member, contact value, token or
  session credential appears anywhere.

## Page vs spec / build

1. **The built entry is still the before state.** `OfferingCountEntry.tsx` renders the quick-pick,
   custom add and removable rows. State `01` draws that; states `02`–`12` draw the accepted grid,
   catalogue conditions and correction one-off rows. The build must change to match the after states.
2. **Slice A is UI-only.** The catalogue lives in the browser for these states; the server-backed,
   register-wide reorder/hide setting and `#/admin/offering-denominations` are slice B, parked behind
   24e. The mock shows the link label, not the admin screen.
3. **Error wording.** The built page raises a MessageBar titled `The offering count could not be
   recorded` plus the API detail. State `06` puts the requested footer line
   `The count could not be recorded.` in the dialog and leaves submit enabled.
4. **Correction dialog.** The built page offers `Cancel correction` inside the inline entry. The mock
   uses the dialog footer `Cancel` / `Save correction`, keeps the `asOf` badge and omits the As of
   input, matching the headcount correction pattern.
5. **Custom-row cap.** `Custom rows: 1 of 50` makes the server's 50-line bound visible; the built
   entry currently exposes only the disabled Add-row state at the cap.
6. **Hidden and absent lines.** The history state keeps `GHS 25.50 × 2` readable even though the
   denomination is no longer configured, and the correction state re-renders it as a pre-filled,
   editable one-off row that submits unless blanked. This is the spec's no-whitelist rule.

## Regenerate

```powershell
node mockups/offering-grid/capture.mjs
```

The script loads `01-offering-grid.html`, waits for all twelve sections, checks eleven 1440 px
screens plus one 360 px screen, rejects horizontal overflow at 360 px, captures each
`[data-capture]` element to the matching PNG, and exits non-zero on any page or console error. Native
date and time controls render in the machine's locale (as in the real app); the mock's own text uses
the shell's day/month/year and 24-hour shape.
