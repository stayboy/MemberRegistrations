# USSD mocks (local review artifacts)

Tracked in the repository with the rest of `mockups/` (no longer git-ignored, 2026-12-23). The durable record is `documents/specs/member-registrations-ussd.md` and
the round docs; never cite these files as the source of truth.

## PNGs — the review set

Generated from the HTML sources by `node mockups/ussd/capture.mjs` (Playwright, phone viewport at 2×);
`44-ussd-console.png` is the exception, drawn at the portal frame (1440 x 900 at 2×) by
`node mockups/ussd/capture-console.mjs`. The capture hook freezes the handset's topbar clock at
`09:41` (the page keeps its ticking clock), so a PNG's bytes are reproducible and the catalogue's
hash pins the drawing rather than the second it was taken.

**Vocabulary:** this set is the **phone-frame simulator** - a dark handset frame, not the web
portal. When a spec or round says "the USSD screens", it means these PNGs; the portal sets live under
`mockups/v2-*`. The last row is the one page surface: the operator console that hosts the same
handset.

| File | Screen |
| --- | --- |
| `01-anonymous-main.png` | Anonymous main menu — no Notifications entry (AC-30). Its drawing is unchanged this round (only the capture's frozen clock moved its PNG); it still draws `9 Exit`, the key the identified menu moved to `7 Exit` |
| `02-member-main.png` | Member main menu (Offerings, Activities, Attendance, Welfare & Services, Notifications, My Profile, Exit) |
| `03-presbyter-main.png` | Presbyter main menu — the same seven entries, with `Yaw Owusu · presbyter` as its identity line; Clocking lives inside Attendance. Not declared in the catalogue this round: it differs from `02` only by its identity line, so `02` carries the shared AC-20 placement claim |
| `04-offerings-menu.png` | Offerings — give / pledge / my pledges / my payments |
| `05-my-payments.png` | My payments — the summary: this week, this quarter and this year, then the last paid event with its date and amount, and `1 Top events` † |
| `05b-top-events.png` | Top events this year — the three events with the highest paid amount, reached by `05`'s `1 Top events` and returned from with `9 Back` † |
| `06-my-profile-regular.png` | My Profile — demographics, ministries, Regular attendance, shepherd |
| `07-my-profile-non-regular.png` | My Profile — Non-Regular attendance |
| `08-activities-today.png` | Activities — today's events, with More (this week) and A date |
| `09-activities-week.png` | Activities — this week |
| `10-activity-detail.png` | Event detail on the minimal context — event, date/time and venue (`9 Nov 2026 - 09:00` is the machine's `shortDate` + ` - ` + start time), with no offerings or expected-headcount line — carrying routes to attendance and giving, and `3 Media` only when the occurrence has at least one published, non-expired media item (Q20). 109/182 |
| `10b-activity-detail-no-media.png` | The same occurrence with no published media: the Media action is absent, so the conditional is drawn from both sides. 101/182 |
| `10c-activities-media.png` | `activities.media`, reached by `10`'s `3 Media`: the head `Media - Harvest Service` over `9 Nov 2026 - 09:00` and `Main Auditorium`, then the occurrence's published items, two a page at 182, each as its title, its type and the shortened `bit.ly/<10-char>` link (`PDF - bit.ly/9c1e4a7b2d`, `Link - bit.ly/4b7d2e9a0c`). Read-only, `9 Back`. 155/182 |
| `10d-activities-media-nalo.png` | The same list at Nalo 120, one item a page (Q4): the event title and date, the first item with its `bit.ly/<10-char>` link, `0 More` while the second remains, `9 Back`. The venue line is dropped so the link stays on the page. 98/120 |
| `11-welfare-list.png` | Welfare & Services — the top three eligible services, with More |
| `12-welfare-list-all.png` | Welfare & Services — all eligible services |
| `13-give-events.png` | Give — valid events |
| `14-give-amount.png` | Give — amount entry |
| `15-give-offerings.png` | Give — multi-select offerings |
| `16-give-split.png` | Give — split entry in selection order |
| `17-give-confirm-lay-terms.png` | Give — lay-terms acceptance |
| `18-give-done.png` | Give — confirmation code |
| `19-pledge-confirm.png` | Pledge — amount, date and officer |
| `20-my-pledges.png` | Pending pledges |
| `21-redeem-pledge.png` | Redeem a pending pledge |
| `22-attendance-today-member.png` | Attendance — today's status (member actions) |
| `23-attendance-today-presbyter.png` | Attendance — today's status with Clocking |
| `24-one-time-code.png` | One-time code entry |
| `25-anonymous-registered.png` | Anonymous registration reference |
| `26-subscription-detail.png` | Service detail — member-paid, individual |
| `27-subscription-dependents.png` | Household cover — dependent count |
| `28-subscription-done-church.png` | Church-paid subscription confirmation |
| `29-my-services.png` | My services — owned, expired and inherited cover |
| `30-subscription-status-inherited.png` | Inherited cover detail (Husband · Solomon) |
| `31-clocking-menu.png` | Clocking — clock in / expected / delegate |
| `32-presbyter-delegated.png` | Clocking refused — delegation required |
| `33-expected-counts-confirm.png` | Expected male/female/children restated |
| `34-delegate-done.png` | Delegation confirmed |
| `35-back-office-codes.png` | Admin — issue and void one-time codes |
| `36-back-office-requests.png` | Admin — approve/reject registrations |
| `37-back-office-delegation.png` | Admin — heads, presence and delegation |
| `38-back-office-expected.png` | Admin — expected headcounts |
| `39-back-office-products.png` | Admin — welfare products, payer, period and cover rules |
| `40-back-office-subscriptions.png` | Admin — payer, period, covered members, church-paid periods |
| `41-back-office-claims.png` | Admin — claims and totals |
| `42-verify-profile.png` | My Profile for an identified, unverified member (Ama Mensah): demographics, ministries, attendance and shepherd, with `1 Verify contact` above `9 Back` — the initiation point |
| `43-verify-sent.png` | After `1 Verify contact`: the notice `A code was sent to` / `Email a***@example.com` / `Open the link we sent.` / `9 Back` |
| `44-ussd-console.png` | **Operator — the local-only USSD console** at 1440 x 900: the handset, the keypad and the per-frame log on Nalo (120), the console's default provider, showing the member menu with `5 Notifications` before `6 Profile` and `7 Exit` (so the profile is the `6` keypress) and the profile laid out as identity → `1 Verify contact` → data lines, with the attendance and shepherd lines dropped to fit (103/120 characters). Status **`target`**: re-cut over the owner's signature, which only the owner restores |
| `48-inbox.png` | Notifications — the machine's inbox frame: the head `Notifications - 4 new`, **two** rows at 182 (the older messages sit behind `0 More`, which is `inboxPageSize`'s cap at both budgets), then `7 Upcoming`, `8 Profile`, `9 Back`, `00 Main`; row 1 is the posted-media notice's event (`Harvest Service`), because the inbox row is the event-derived title and the media title lives in the body. 118/182 |
| `49-inbox-empty.png` | Notifications — empty (`You have no notifications`), with `8 Alert settings` † |
| `50-item-summary.png` | The posted-media notice's summary as the machine draws it — head `Harvest Service` over the message's `compactDate` (`9 Nov`), then `1 Open`, `2 Mute event`, `3 Mute period`, `4 Read`, `9 Back`, `00 Main`. 77/182 |
| `51-item-body.png` | The posted-media notice's body at 182, the parent frame for `51b`: the head `Harvest Service` / `9 Nov`, then the authored body — the media title `Order of service` and the shortened `bit.ly/<10-char>` link — then `9 Back`, `00 Main`. 71/182 |
| `51b-item-body-nalo.png` | The same media body at Nalo 120. The built body is 71 characters, so this frame is the same text as `51` — one page, no `0 More`, no venue or time line (the built head carries neither). 71/120 |
| `52-system-summary.png` | A system message's summary (`SMS blocked`, `9 Nov`): `1 Open` and `4 Mark read` only, no mute. The system body itself is not drawn; its missing date and venue are the rule, not an omission † |
| `53-duration.png` | The shared mute/block duration: `1 30 days`, `2 90 days`, `3 A year` † |
| `54-mute-confirm.png` | The mute confirmation as the machine draws it — `Muted 9 Dec` (`muted_until`'s short `Muted` with the row's `compactDate`), the snapshotted event `Harvest Service`, then `9 Back`, `00 Main`. 42/182 |
| `55-settings.png` | Alert settings: `1 Muted items`, `2 Blocked channels`, `9 Back`, `00 Main menu` — no cadence row, because the handset has no register-wide alert setting (round `ussd-cadence-retire`) † |
| `55b-settings-nalo.png` | The same settings at Nalo 120 (the parent frame is `55`), on the short glossary forms: `Settings`, `1 Muted`, `2 Blocked`, `9 Back`, `00 Main menu` † |
| `56-muted-items.png` | Muted items — each mute with its end date † |
| `57-blocked-channels.png` | Blocked channels — `1 Add a block` first, then the live blocks numbered from `2` with their end dates (`2 Email - until 9 Dec 2026`, `3 SMS - until 9 Dec 2026`), so every row is selectable and opens the block's own detail (`62`) † |
| `58-block-channel.png` | Block a channel — email, WhatsApp and SMS, never USSD (the channel being read) † |
| `59-block-confirm.png` | A block confirmed: `SMS` / `Blocked until 7 Feb 2027` / `Inbox messages still arrive.` † |
| `61-muted-item.png` | A muted row's detail, from `1 Muted items`: `Muted until 9 Dec 2026` / `Communion Service`, `1 Unmute` † |
| `62-blocked-item.png` | A blocked row's detail, from `2 Blocked channels`: `SMS blocked` / `Until 9 Dec 2026`, `1 Unblock` † |

† Hand-written: the player has no state for the copy the shipped machine renders, so these frames are
drawings, not `render()` output — except the nine occurrence-media states (`10`, `10b`–`10d`, `48`,
`50`, `51`, `51b`, `54`), whose drawn text **is** the machine's own and is pinned to it per state in
`capture.mjs` (parity re-cut 2026-12-25, below). `57` and `61`-`62` were cut from the `ussd-notification-code` round's
copy table — the two item details and the numbered block list are states the build has no renderer for
yet — and the earlier notification frames share that basis; the cadence picker `60`, cut there too, is
retired (below). `44`'s profile frame is
player output; `51b` and `55b` are the Nalo-120 cuts of `51` and `55`. `05` and `05b` are hand-written on
the same basis - the player has no head or sibling state for the payments summary yet, so these two
frames are drawings the code round regenerates.

**Occurrence media (round `occurrence-media-ussd`).** `10`, `48`, `50`, `51`, `51b` and `54` are re-cut
and `10b`/`10c`/`10d` added to one story: the Harvest Service occurrence has a published `Order of
service` PDF and a `Watch the service live` link, so its detail carries `3 Media` (and `10b` draws the
same occurrence without any, where the action is absent), `10c` lists the two items as title, type and
the shortened link, `10d` is the same list at Nalo 120 one item a page, and the pending inbox row for
the posted-media notice opens a summary naming the event and a body carrying the media title and the
same link. Two settled rules shape the drawings (owner 2026-12-25, spec `b5a4411`): USSD keeps the
**minimal** occurrence context - event, date/time and venue, never an offerings count or an
expected-headcount line - and every media address is the **shortened first-party link**
`bit.ly/<10-char>` (`bit.ly/9c1e4a7b2d`, `bit.ly/4b7d2e9a0c`), host and path with no scheme on the
handset, because that is the form a basic-phone member can retype and it fits 182. Email, SMS and the
API carry the absolute `https://` form, and WhatsApp carries the title alone - no URL. The codes are
10-character Crockford base32 - the alphabet is 0-9 plus letters without I, L, O or U, hyphens are
ignored and the canonical form is lowercase - synthetic, never live shortener codes, and the
shortener's own contract (data processor, token lifetime) is the build's decision; the drawing fixes
only the shape `host/<code>` occupies. The media list pages at its declared size: two items at 182,
one at Nalo's 120 with `0 More` while items remain (Q4), and the 120 frame drops the venue line so the
first item's link stays on the page. The copy is drawn at 182 characters per screen (`51b` and `10d`
at Nalo's 120). The inbox row stays the event's name because the machine derives a message's title
from its event (`src/ussd/machine.ts`, `messageTitle`); the media title is body copy there, which is
why `48` changes by one event row and not by a new row shape.

**Parity re-cut (2026-12-25, Tier 2 review).** The nine states above were drawn with the set's display
conventions - a `·` separator, `Sun 09 Nov`-style dates and the long glossary forms - while the built
machine renders GSM-03.38-safe wire text. The drawings now **are** the machine's frames, taken from
`src/ussd/machine.ts`:

| State | Built text, as drawn | Length |
| ----- | -------------------- | ------ |
| `10` | head `Harvest Service` / `9 Nov 2026 - 09:00` / `Main Auditorium`, blank, `1 Attendance summary` / `2 Give to an offering` / `3 Media` / `9 Back` | 109/182 |
| `10b` | the same without `3 Media` | 101/182 |
| `10c` | `Media - Harvest Service` / `9 Nov 2026 - 09:00` / `Main Auditorium`, blank, `Order of service` / `PDF - bit.ly/9c1e4a7b2d` / `Watch the service live` / `Link - bit.ly/4b7d2e9a0c` / `9 Back` | 155/182 |
| `10d` | the same head at 120 with the venue dropped, one item, `0 More`, `9 Back` | 98/120 |
| `48` | `Notifications - 4 new` / `1 Harvest Service - 9 Nov` / `2 Communion Service - 9 Nov` / `0 More` / `7 Upcoming` / `8 Profile` / `9 Back` / `00 Main` | 118/182 |
| `50` | `Harvest Service` / `9 Nov` / `1 Open` / `2 Mute event` / `3 Mute period` / `4 Read` / `9 Back` / `00 Main` | 77/182 |
| `51` | `Harvest Service` / `9 Nov` / `Order of service` / `bit.ly/9c1e4a7b2d` / `9 Back` / `00 Main` | 71/182 |
| `51b` | the same text at 120 - identical by construction, so its PNG is byte-identical to `51` | 71/120 |
| `54` | `Muted 9 Dec` / `Harvest Service` / `9 Back` / `00 Main` | 42/182 |

What moved, in product terms: the `·` between a label and its value is the frame's ` - ` separator
(`SEPARATOR`); `9 Nov 2026 - 09:00` is `shortDate` + separator + start time, and the notification dates
are `compactDate` (`9 Nov`, `Muted 9 Dec`); the handset glossary shorts replace the long forms
(`2 Mute event`, `3 Mute period`, `4 Read`, `Muted`); the inbox is **two** rows at both budgets with the
rest behind `0 More` (`inboxPageSize`), and its footer is `7 Upcoming` / `8 Profile` / `9 Back` /
`00 Main` because the Alert settings home is retired; the item body carries **no** venue or time line,
which is the build's head, and it is short enough that the 120 cut is the 182 frame; `54` shortens to
`Muted 9 Dec`. `capture.mjs` now pins each of the nine to its built text (`BUILT_FRAMES`) and fails the
capture when a drawing drifts, so the guard names the frame's contents, not only its box.

The two things this raises for the owner: `51b` no longer differs from `51` (retire it, or keep it as the
120-budget record), and `48` now draws the built two rows, so the five-row drawing the round recorded
against AC-20/N-11 is gone - but the catalogue's "latest three (two at Nalo's 120)" still disagrees with
the build's two rows at both budgets (`inboxPageSize` caps at two), and that reconciliation is not a
drawing decision.

**Retired: `60-cadence.png`.** The global cadence picker is gone from the handset (round
`ussd-cadence-retire`): a register-wide kind filter has no event context, so it pushed members into
blocking or unmuting more than they needed. The stored `cadence` field, the `PUT` route, the contract and
the cadence engine stay server-side with no member surface, so the state and its claim retire and the
frame is not re-cut; the superseded image stays at `mockups/_archive/ussd/60-cadence-v1.png` and
`history.json` records the reason. Both settings frames lose row 1, and the numbering closes up.

`44-ussd-console.png` is the set's first **officer-shell page**: it draws `#/ussd/simulator` as the console
the local `VITE_USSD_CONSOLE=true` build renders (UI spec §2.5), inside the app shell, so it is 1440 x 900
rather than a phone frame. Its numbers are derived, not decorative: `2 frames` is the two visible blocks
(#1 the empty keypress that opens the member menu, #2 `6`), and `103/120 characters` is the last frame's
own response text — the `response.text.length` the page renders against Nalo's 120-character cap. The frames
are the player's own output (`render()` with a synthetic Ama Mensah profile), so they carry the short
glossary forms (`Main`, `Welfare`, `Profile`, `00 Main`) rather than the `02`/`42`/`43` drawings' long forms.
The provider is Nalo (120), the console's default, because the round fixed how a tight frame is laid out: the
profile renders its identity, then `1 Verify contact`, then the data lines, and `fittedScreen` drops whole
data lines from the end until the joined text fits — never cutting one mid-line — so the Nalo profile keeps
the member number and ministries and loses only the attendance and shepherd lines. The session id is masked
(`session …`) on frame #2 — the mock's redaction convention, not a credential. The number 44 is the
console's own and does not revive the archived `44-verify-enter` gate screen below.

Contact verification runs `42-verify-profile` → `43-verify-sent` → the member acceptance page
(`mockups/v2-shell/24-member-acceptance*.png`), where the code is entered. The back-office trigger is the
portal record's action row (`23-member-verification-actions/-badge`). The dark set carries no gate, no
six-digit prompt and no code. The retired gate screens (`42-verify-menu`, `43-verify-sent`,
`44-verify-enter`, `45-verify-wrong`, `46-verify-expired`, `47-verify-attempts`) stay archived under
`mockups/_archive/ussd/` as `-v1` cuts - the archived `43-verify-sent-v1.png` is the retired gate screen,
not an earlier version of the notice now at `43-verify-sent.png`. The simulator's `unverified` persona and
`verify` scenario are gone; `verify-profile` and `verify-sent` render only the two screens above.

## HTML sources

| File | What it shows |
| --- | --- |
| `simulator.html` | Interactive phone flow, three personas, all flows |
| `back-office.html` | The supporting admin surfaces |
| `console.html` | The USSD console page (source of `44-ussd-console.png`); self-contained inline CSS, no external assets |
| `capture.mjs` | Regenerates the PNG set (`node mockups/ussd/capture.mjs`) |
| `capture-console.mjs` | Regenerates `44-ussd-console.png` only (`node mockups/ussd/capture-console.mjs`, 1440 x 900 at 2x); runs the shell guard, then refuses a page that is not 900 px, a clipped log, handset or screen, a character badge that disagrees with the screen, and a log that does not end on `state=profile` |

Open either HTML file directly in a browser. The simulator is keyboard-friendly: digits type, `Enter`
sends, `Backspace` goes back, `Restart` starts a new session.

Canned data only; no API is called. Split text follows selection order, and the lay-terms wording shown
is the copy under review.
