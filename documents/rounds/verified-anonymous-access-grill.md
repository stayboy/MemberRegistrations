# Round - verified-anonymous-access-grill (verification-code-gated anonymous access to event media and activities)

|                        |                                                                                                                                               |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | APPROVED 2026-12-25 - owner approved after §2 ACCEPT and diff-glance CONFIRMED; owner-named gates recorded; spec package committed            |
| Tier                   | 2 - grill round for a new anonymous access surface; migration, wire, visibility, USSD and mock consequences                                   |
| Mode                   | `attended`                                                                                                                                    |
| Base                   | `6e9c244`                                                                                                                                     |
| Review rounds          | 0                                                                                                                                             |
| Gate runs in parent    | 0                                                                                                                                             |
| Spec                   | `documents/specs/member-registrations-verified-anonymous-access.md` (APPROVED 2026-12-25) + occurrence-media, USSD, event-audience references |
| Workers                | `single`                                                                                                                                      |
| Implementer            | parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (round doc via the grill-flash seat, no worker)                                         |
| Verbs this round needs | `commit` (owner verb 2026-12-25; parent commits the approved package)                                                                         |

Worktree `wt-occ-r3`, branch `feat/occurrence-media-ussd`, base `6e9c244` per the dispatch brief. The
worktree also carries unrelated uncommitted round-3 fix-pass state and the uncommitted draft spec
`documents/specs/member-registrations-verified-anonymous-access.md`; this seat touches none of it and
writes only this file.

## Context

The owner's `interview` brief (2026-12-25, verbatim):

> "Add a verification code gated access to event media and activities, as anonymous user will be in
> attendance. Allow officer to indicate which post or media can be allowed verified anonymous access.
> Interview this"

The `interview`/`to-spec` seat captured the draft spec with Q1–Q23. This `grill-me` round restates and
sharpens the whole frontier in one numbered round, with a recommendation and cost per question. Nothing
in the draft is settled beyond the brief: no code format, schema, route, flag, USSD state, copy or mock
is authorised by this round.

What the tree stands on in this worktree:

- **Anonymous USSD today.** The anonymous main menu is Register, Offerings, Activities, Attendance,
  Exit (`src/ussd/machine.ts:2982-2993`; signed `mockups/ussd/01-anonymous-main.png`). The anonymous
  Activities list shows active non-cancelled occurrences whose audience set is exactly the seeded
  `Everyone` audience, without rule evaluation (`src/ussd/services.ts:252-283`; event-audience A-4).
  Anonymous callers get no Media action or read: `occurrenceMedia` is loaded only when `session.member`
  exists (`src/ussd/machine.ts:4364-4370`), and the existing test asserts the anonymous detail has no
  Media action and rejects the key (`tests/api/ussd-occurrence-media.test.ts:465-491`). Anonymous
  `Attendance` answers `Invalid choice` (`src/ussd/machine.ts:3819-3830`). There is no join-in-service
  surface and the USSD occurrence detail does not render sub-activities; it renders event, date/time
  and venue only (`src/ussd/machine.ts:1438-1483`).
- **Occurrence media and the public link.** An item belongs to one occurrence or one sub-activity and
  is prepared in draft, published by **Post** (`status='published'`, `posted_at/by`), then optionally
  withdrawn or expired (`src/db/migrations.ts:3771-3857`; `src/repos/occurrence-media.ts`). There is no
  separate "post" entity: Post is the publish verb on the media item. `/m/{token}`, legacy
  `/m/<16-hex>` and the first-party short host `<short-host>/<10-char Crockford base32>` are
  possession-based, share the live resolver and the 60/min/IP Postgres limiter, and are permanent for
  sent links (`src/routes/public-media.ts`; `tests/api/occurrence-media-public.test.ts`). The current
  `occurrence_media_items` schema has no officer allow flag or anonymous-access column. The USSD
  `activities.media` screen lists title, type (`PDF`/`Link`) and the shortened host/path at 182/120
  with pageSize two/one (`src/ussd/machine.ts:1485-1566`; signed `mockups/ussd/10c-activities-media.png`
  and `10d-activities-media-nalo.png`). Its edge fallback is `activities.media_link_sms`
  ("Link by SMS"), which would be false for an anonymous caller unless SMS delivery is added.
- **Existing codes and verification copy.** Attendance/registration codes are six-digit single-use,
  15-minute, HMAC-SHA-256 under `USSD_CODE_PEPPER`, five failed attempts per phone hash per 15
  minutes, stored in `attendance_codes` with a purpose check of `attendance_punch|registration`
  (`src/repos/attendance-codes.ts`; `src/db/migrations.ts:763-780`). They create attendance or
  registration side effects and are issued from the existing USSD → Codes page
  (`ui/src/pages/ussd/UssdCodesPage.tsx`). Member-contact verification uses "Verify contact" / "Verify"
  copy and a six-digit code on the acceptance page (`src/ussd/glossary.ts:19-33`; member-record spec
  Phase 3). Neither is the mechanism this brief asks for.
- **Sessions and privacy.** USSD sessions live in `ussd_sessions` with a three-minute idle expiry,
  phone-hash binding, anonymous/member identity and JSONB context; the pipeline already rate-limits
  frames per phone and IP in Postgres (`src/ussd/pipeline.ts:46-212`). `Cache-Control: no-store`,
  `X-Actor-Id` on bearer writes, V2's no per-officer authorization, append-only history, no raw phone
  storage/logging and member purge leaving church-owned media intact are existing rules (AGENTS §5–§6;
  occurrence-media Q25; API spec; member-record spec).
- **Current portal Media tab.** `OccurrenceMediaPanel` renders item rows with Post live, Edit, Replace
  and Stop sharing verbs, a read-only state for archived/cancelled events, and the existing
  shareable-by-link / no-member-personal-data warning (`ui/src/pages/OccurrenceMediaPanel.tsx`). Its
  signed mock is `mockups/v2-events/47-occurrence-media.png` (owner-signed 2026-12-24); `48-media-add`,
  `49-media-post` and `50-media-post-no-notice` are signed too. There is no per-item anonymous-access
  control or code-issue surface today.
- **Audience and guardian boundary.** A-4 makes an unauthenticated caller see `Everyone` only, hidden
  occurrences absent/404, and leaves A-4 direct-guardian/member visibility unchanged
  (`member-registrations-event-audience.md`). A code that opens a restricted occurrence would be an
  explicit amendment to that rule, not an incidental read change.

**Design tree (frontier map).** Root: an anonymous attendee at an event proves possession of an
officer-issued code and reaches only officer-allowed occurrence media/context. Branches:

1. Scope and vocabulary — Q1 (activities, post/media, join-in-service).
2. Entry and credential — Q2 (channel/entry), Q3 (issuer/scope), Q4 (format/storage), Q5 (shared vs
   single-use), Q6 (time window), Q8 (session lifetime), Q16 (abuse limits), Q21 (how the code is
   learned), Q22 (default/discoverability), Q23 (terminology).
3. Grant and boundaries — Q7 (what it grants), Q9 (officer flag), Q10 (audience override), Q11 (public
   link interaction), Q12 (verified actions), Q13 (member/guardian/registration), Q14 (lifecycle).
4. Control and delivery — Q15 (management/revocation), Q17 (audit/privacy/retention), Q18 (data model,
   migration, cross-spec amendments), Q19 (portal UI/mocks), Q20 (USSD copy/screens/gates/rounds).

## Seats

| Seat        | Picked (local) | Window | Class         | Candidate probed                                 | Basis                                                                                                                                                                       |
| ----------- | -------------- | ------ | ------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | `2026-12-25`   | peak   | `grill-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1214` | parent dispatch; `grill-me` resolved and wrapped `grilling`, loaded before writing; peak paid rung after the free rung was exhausted today; writes only this round document |

## Grill

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1214 (peak) - skill: grill-me

1. ❓ **Q1 - What do "activities" and "post or media" mean in this brief, and is a join-in-service surface in scope?** In the repo, "Activities" is the USSD event list, an occurrence is a dated child with optional sub-activities, and the occurrence detail shows event, date/time and venue only (no sub-activity schedule). "Post" is the publish verb on an occurrence media item; there is no separate post object, and no join-in-service/live-service surface exists. Should v1 map "activities" to the existing occurrence detail/context and "post or media" to published occurrence media items (including items owned by a sub-activity) on that occurrence, deferring a sub-activity schedule renderer and any new join-in-service surface unless the owner names them now?

   ➡️ Recommendation: yes - scope v1 to existing occurrence detail/context plus published occurrence media items (including sub-activity-owned items); add no new post object, no join-in-service action and no sub-activity schedule screen in v1.

   💸 **Cost:** low for reusing the existing detail and media surfaces; a new join-in-service/live-service surface or a sub-activity schedule renderer adds new data/API/USSD/portal surfaces, security/visibility review and mocks (multi-day). If the owner meant a live-service join action, it must be named before the frontier closes.

---

2. ❓ **Q2 - Which channel and entry point should an anonymous attendee use to enter the code?** Anonymous callers already have the USSD menu; the browser surfaces are media destinations (`/m`/short links), not a code-entry page. The anonymous menu currently has no natural door for a code: Activities→event only exists for `Everyone` occurrences, and if Q10 opens restricted occurrences by code, a restricted event would not appear there. Should v1 use the anonymous USSD session only, with a new top-level `Event access` entry in the anonymous menu (leaving the member menu untouched and adding no public browser code-entry page), and should the verified result be reached directly from that entry rather than through a second door on the occurrence detail?

   ➡️ Recommendation: yes - USSD-only entry, one top-level anonymous `Event access` entry (new label/copy settled in Q23), no public browser code-entry page and no duplicate occurrence-detail door in v1.

   💸 **Cost:** USSD states, glossary keys, screen guard and mock re-cut (`01-anonymous-main`, where Exit moves from 5 to 6), plus navigation/back tests; a public browser page adds a route/UI/session/rate-limit/security surface. Putting the entry only inside Activities detail would leave a restricted occurrence unreachable if Q10 allows code access to it.

---

3. ❓ **Q3 - Who issues a code, what is its scope, and how many codes may be active?** Options are per media item, per occurrence, per event series/recurrence, or church-wide; any authenticated officer per V2 (no per-officer authorization), or a restricted role. Should any authenticated officer issue a code in the portal, scoped to one occurrence (not an item, series or church-wide), with the per-item allow flag separate, and at most one active non-expired non-voided code per occurrence at a time (issuing a new one supersedes/voids the previous active code, both kept in history)?

   ➡️ Recommendation: yes - any authenticated officer, occurrence-scoped, with a separate per-item flag and one active code per occurrence at a time; no per-item, series-wide or church-wide codes in v1.

   💸 **Cost:** moderate - code table/scope checks, issue/void/list service and tests; one active code makes venue announcements unambiguous and limits blast radius. Multiple simultaneous active codes add officer UI/confusion; per-item codes multiply issuance; series/church-wide codes expand the blast radius and need stronger revocation and targeting controls.

---

4. ❓ **Q4 - What format, entropy, alphabet and storage contract should the code use?** A shared code announced to a room differs from the single-use 15-minute six-digit attendance code: it may live for an event session and be tried from many phones. Should the code be an **8-digit numeric** CSPRNG value (`00000000`–`99999999`, roughly 26.6 bits), shown once as plaintext and stored only as an HMAC-SHA-256 hash under the existing `USSD_CODE_PEPPER` with a fixed `event-access:` domain prefix (no new secret), with input trimmed and spaces/hyphens ignored and other characters rejected? Six digits (about 20 bits) is easier to type but thin for a shared multi-use code; a longer alphanumeric Crockford code is stronger but harder to read aloud and type on a basic handset.

   ➡️ Recommendation: yes - 8-digit numeric CSPRNG, plaintext shown once, domain-separated HMAC-SHA-256 with `USSD_CODE_PEPPER`, no new config secret, digits-only entry after trimming/ignoring spaces and hyphens.

   💸 **Cost:** moderate - new codec/format tests, prompt/input validation and glossary copy, hash/collision/issue tests; reusing the existing pepper avoids a config/secret gate. Six digits saves one screen character but has a much smaller guess space for a multi-use event code; alphanumeric Crockford is stronger but adds read-aloud/typing ambiguity and a longer prompt.

---

5. ❓ **Q5 - Is the code shared multi-use or single-use, and is it bound to the phone/session?** The existing attendance/registration code is single-use and bound to one phone; an event code cannot be relayed to a room if each attendee needs a private single-use code. Should the event access code be shared multi-use, valid until expiry/void, not bound to a phone hash or session, redeemable by the same phone more than once, with no per-attendee redemption ledger and only an aggregate `redemption_count` plus `last_redeemed_at` on the code row (incremented once per successful session verification; repeated frames idempotent)?

   ➡️ Recommendation: yes - shared multi-use, no phone/person binding, no redemption cap in v1, aggregate count/last timestamp only; expiry and void are the access controls.

   💸 **Cost:** high semantic and test impact versus attendance codes - shared-code table/aggregate counter, concurrency-safe increment, repeated-frame/idempotency and multi-phone tests, no per-phone ledger to protect. Per-phone binding would require a pseudonymous redemption ledger, fail shared/borrowed phones and add retention rules; a redemption cap would risk locking out late attendees.

---

6. ❓ **Q6 - What is the validity window, expiry and timezone basis?** Should a code be valid only from issuance (never back-dated) until an explicit expiry, defaulting to the occurrence's end in the event's timezone (`events.timezone`; end time, else event end time, else end of the occurrence date)? Should the officer be allowed to override the expiry, capped at e.g. 7 days after the occurrence end, and be required to set a future explicit expiry when issuing after the occurrence ends (for late recordings/brochures)? Expiry should be evaluated at every redeem and every verified read.

   ➡️ Recommendation: yes - active from issuance to explicit expiry, default occurrence end in event timezone, officer override capped at 7 days after occurrence end, future explicit expiry required if issuing after the occurrence, live expiry checks.

   💸 **Cost:** moderate - timezone/date-boundary tests on both drivers, expiry validation and status derivation, prompt/dialog fields; a fixed short TTL is cheaper but forces reissuance during a service; a code with no end/cap is simpler but keeps a leaked code alive indefinitely.

---

7. ❓ **Q7 - What exactly does a valid code grant?** Should an occurrence-scoped code grant read-only access to that occurrence's context (event name, date/time, venue) and all currently published, non-expired, non-withdrawn media items on that occurrence that carry the officer's allow flag, including items owned by its sub-activities? Unflagged items should be absent rather than shown locked; the code should not grant other occurrences of the same event, the event's full activity list, member-scoped API routes, attendance/offerings/reminders/notifications, or any member PII.

   ➡️ Recommendation: yes - one occurrence's context plus only its flagged live media items (sub-activity-owned included); unflagged items absent; no other occurrence or member surface.

   💸 **Cost:** medium - filtered query, lifecycle/flag joins, USSD list and tests; per-item code issuance would grant only one item but multiply codes; returning the occurrence's whole media set would violate the officer's per-item choice; exposing member-scoped reads would widen privacy and authorization scope.

---

8. ❓ **Q8 - How long does the verified anonymous state last?** Options are session-only (existing USSD session, three-minute idle expiry, ends with the call), a persisted grant row, or a browser/session cookie returned to the caller. Should v1 keep verification in the current `ussd_sessions.context` only (store the verified code/occurrence ids for that session; require re-entry on a new call; re-check the code live on every verified read), with no new grant table, cookie or cross-call credential?

   ➡️ Recommendation: yes - session-only in the existing USSD session context; new call re-enters the code; live re-check every read; no persistent anonymous grant.

   💸 **Cost:** low - context fields and session tests; persistent grants add a table, expiry/renewal, credential storage/security review and tests. Session-only means an attendee whose call drops re-enters the code, which is acceptable for a venue-shared code.

---

9. ❓ **Q9 - What is the officer allow-list granularity, default and edit semantics?** The brief says the officer indicates which post/media is allowed. Should the control be an explicit per-media-item opt-in flag on the occurrence media item, default **off**, editable while draft (effective only at Post) and while published, read-only for withdrawn items, preserved when a replacement revision is made, and audited with actor/time? Unflagging, withdrawing, expiry, cancellation or archive should remove access immediately at the next read. There should be no occurrence-level toggle in v1, and fliers/offerings/notification posts are not in scope.

   ➡️ Recommendation: yes - per-media-item opt-in flag, default off, draft-or-published editable with effect at Post, replacement keeps the flag/token, every change audited, immediate removal on unflag/lifecycle change.

   💸 **Cost:** moderate - migration/column, portal control, bearer patch route/schema/OpenAPI, audit rows and tests on both drivers; an occurrence-level toggle is cheaper but coarser and cannot express the brief's per-item choice. Allowing draft flags is convenient but requires explicit "not exposed until Post" tests and copy.

---

10. ❓ **Q10 - Does a valid code override the anonymous `Everyone`-only audience rule for a restricted occurrence?** A-4 currently makes unauthenticated callers see only events whose audience set is exactly seeded `Everyone`; restricted ministry/Presbyters/age/custom events are absent. Options: (a) code only works on already-anonymous-visible `Everyone` occurrences (cheapest/safest); (b) keep the anonymous Activities list unchanged, but a valid code explicitly opens the occurrence detail and its flagged items for that one occurrence even when its audience is not `Everyone`, because the officer opted in and issued the code; (c) mixed or other audience rules. Hidden/member-date/cancelled/archived occurrences and member/A-4 routes must stay out either way. Should we adopt (b), with an explicit event-audience spec amendment and visibility/security review, or restrict to (a)?

➡️ Recommendation: yes to (b) - anonymous Activities list stays `Everyone`-only; a valid code grants only that explicitly opened occurrence context and its flagged media even if the audience is restricted; A-4/member visibility unchanged; hidden/member-date/cancelled/archived excluded; amend event-audience A-4 explicitly. (If the owner is not comfortable with a restricted occurrence being opened by a shared code, choose (a) instead.)

💸 **Cost:** high - audience-boundary tests, visibility/security review, explicit event-audience amendment and wording; option (a) is cheaper and keeps A-4 untouched but makes the feature useless for restricted events an anonymous guest may attend. The code is a shared possession credential, so a leaked/forwarded code exposes only the officer-flagged content of that one occurrence, not the event list.

---

11. ❓ **Q11 - How does the code interact with the existing `/m/{token}`, legacy `/m/<16-hex>` and short-host links?** Those routes are possession-based, permanent and already sent; gating their bytes/redirect would break sent links or require a new browser credential/session. Should v1 leave all three public capability routes, their headers/statuses/limiter and OpenAPI contract unchanged, with the code gating only the verified anonymous listing/discovery and display of the short link? The portal warning must then still say allowed links/documents remain shareable by link and must not contain member PII; anyone given the short link can open it without a code.

➡️ Recommendation: yes - keep `/m/{token}`, legacy `/m/<16-hex>` and the short host unchanged and possession-based; code gates discovery/listing and link display only; warning copy states the residual shareability; any link-entry gating is a separate amendment with wire/auth/security gates.

💸 **Cost:** low-to-moderate - warning copy, regression tests asserting existing routes/headers/429 remain unchanged; gating the resolver would be high (breaks sent links unless a separate route, new anonymous browser credential/session, security/abuse and wire gates). The residual risk is real: a verified caller can forward the short link and bypass the code.

---

12. ❓ **Q12 - What can a verified anonymous caller do, and what happens when a link does not fit?** Should the verified surface be a read-only USSD list mirroring `activities.media`: occurrence context (event, date/time, venue) and per item title, type (`PDF`/`Link`) and shortened `<short-host>/<10-char Crockford base32>` link without scheme; browser opens the link or downloads the PDF; paging uses the `media` pageSize (two at 182, one at Nalo 120) with back/main; no authoring, no attendance/offerings/reminders, no SMS sending and no join action? Crucially, anonymous callers receive no SMS, so the existing `Link sent by SMS` / `Link by SMS` fallback must **not** be shown to them; if a link genuinely cannot fit (unlikely with one item/page and the 19-char host cap), shrink the title or show a truthful fallback (e.g. link-only page or "Ask the office"), never claim an SMS was sent.

➡️ Recommendation: yes - read-only occurrence/media list with title, type and shortened link, pageSize two/one and browser open; no SMS send; no false "Link sent by SMS" copy for anonymous callers; use a truthful fallback only if a link cannot fit.

💸 **Cost:** low-to-medium - reusing/adapting `activities.media` layout, glossary/guard/budget tests and a truthful fallback key if needed; SMS sending or a join action adds delivery/compliance/identity surfaces and cost. The existing `activities.media_link_sms` key stays for member screens where SMS delivery is real.

---

13. ❓ **Q13 - What are the member, guardian and registration boundaries and side effects?** Should the code path be eligible only in an anonymous USSD session, with an identified member (or A-4 direct guardian) keeping the existing member/guardian path and not using the anonymous code gate to bypass audience rules? The code path must create no member, no registration request, no attendance row, no headcount, no contribution, no visitor identity and no notification; it must not store raw phone or member PII; A-4 direct-guardian and member audience visibility stay exactly as they are; existing six-digit attendance/registration code semantics stay untouched. What if an anonymous caller later becomes identified in another session? The normal member path applies then.

➡️ Recommendation: yes - anonymous-session-only; no member/registration/attendance/headcount/contribution/notification rows; A-4 and member rules unchanged; existing attendance/registration codes untouched.

💸 **Cost:** low - `session.anonymous` guard, no-side-effect tests and privacy assertions; allowing member redemption or creating rows would require owner wording and separate spec amendments and would create a bypass around audience/guardian rules.

---

14. ❓ **Q14 - What happens on withdrawal, expiry, cancellation, archive, unflagging, code void/expiry and replacement?** Should every verified list/detail read re-run the live checks: item published, not withdrawn and not past `visibleUntil`; occurrence not cancelled; event active (not archived); flag still on; code row still active, not expired and not voided? Withdrawn/expired/cancelled/archived items follow the existing public 404/410 rules and disappear from the verified list; if the code is voided/expired or the flag is removed while a session is verified, the next read loses access immediately and shows generic ended/invalid copy without naming removed items. Replacement keeps the stable item, token and flag.

➡️ Recommendation: yes - live checks on every read; unchanged public 404/410 semantics; immediate loss of access on void/expiry/unflag/lifecycle change; replacement keeps item/token/flag; no new cleanup job.

💸 **Cost:** moderate - lifecycle transition tests across both drivers, session re-check tests and generic copy; a session snapshot without live checks is cheaper but would keep access after a leak or withdrawal.

---

15. ❓ **Q15 - Where does the officer manage codes, and what statuses/verbs exist?** Should issue/list/void live beside the per-item flags in the portal event detail Media tab for the selected occurrence (keeping flag and code in one context), rather than adding a third purpose to the existing USSD → Codes page (which is single-use attendance/registration semantics)? The list should show active/expired/voided (not `used`, because the code is shared multi-use), the plaintext code should be shown only once at issue with a copy affordance and never recoverable/listed again, void should require actor/time and an optional reason, and issuing a new code should confirm superseding any active code (Q3). No USSD authoring.

➡️ Recommendation: yes - event detail Media tab management (issue, show-once/copy, list, void), statuses active/expired/voided, plaintext never recoverable, void with reason/audit, issuing confirms superseding the active code, no USSD authoring.

💸 **Cost:** medium - portal panel/dialogs, bearer routes, audit and tests; reusing USSD → Codes page would avoid a new panel but would mix shared event codes into a single-use attendance/registration page and split the flag from the code. Plaintext recovery/listing would be a security defect.

---

16. ❓ **Q16 - What brute-force and rate-limit controls apply, and how do errors behave?** Should failed/attempted redemptions use the existing Postgres `auth_rate_limits` fixed-window pattern, e.g. five attempts per phone hash per 15 minutes (same rhythm as attendance codes), keyed under a new event-access prefix, while the USSD pipeline's existing per-phone/per-IP frame limits continue to apply? Should there be no per-code global lockout (an attacker could deny the whole venue), generic `Invalid code` / `Too many attempts` copy that reveals nothing about existence/expiry/void/wrong scope, `no-store` on errors, and the existing `/m` 60/min/IP limiter untouched? Should an already-verified session survive a later attempt-limit hit until its own expiry/void?

➡️ Recommendation: yes - five attempts per phone hash per 15 minutes in Postgres plus existing USSD frame limits; no per-code global lockout; generic errors; `/m` limiter unchanged; a limit blocks new attempts but does not prematurely end an already-verified session (which still live-checks the code).

💸 **Cost:** low-to-medium - rate-limit repo tests on both drivers, generic-error/no-store/log tests and abuse tests; thresholds depend on Q4's entropy and Q6's window. A per-code lockout would be simple but enables trivial denial of service to the whole room.

---

17. ❓ **Q17 - What audit, privacy, retention and purge contract applies?** Should the code row store only the hash, occurrence id, issuer/time, expiry, void fields (actor/time/reason) and aggregate redemption count/last timestamp; no raw phone, no member name/number, no per-attendee redemption ledger/list, and no phone hash on the code row? Should rate-limit counters remain only in `auth_rate_limits`, flag/issue/void changes append actor/time audit rows, logs never contain the plaintext code/raw phone/token, expired/voided code rows remain as audit history with no automatic cleanup job in v1, and member purge leave the church-owned media and anonymous code rows intact while still erasing member data?

➡️ Recommendation: yes - hash/audit/aggregate only; no raw phone or per-person ledger; flag/issue/void audited with actor/time; retained as history; no cleanup job in v1; purge leaves shared media/code rows intact; logs scrubbed.

💸 **Cost:** low-to-medium - privacy/log tests, audit rows, retention note and purge regression test; per-phone redemption tracking or raw phone storage would add PII/pseudonymous retention and erasure obligations. No new cleanup job keeps audit history but means expired rows accumulate.

---

18. ❓ **Q18 - What data model, migration and cross-spec amendments does this need?** Should we add a new `occurrence_access_codes` table (not overload `attendance_codes`, whose purpose check is attendance/registration and whose semantics are single-use) with occurrence FK, unique code hash, issuer/time, expiry, void fields, aggregate redemption count/last timestamp, plus a default-off allow flag (and actor/time fields) on `occurrence_media_items` rather than revisions? Does the change need a new migration, Drizzle schema mirror and drift test, both-driver repository tests, and no change to media tokens/alias tables? Should this remain a standalone spec with explicit amendment lines once answers land in the occurrence-media spec (Q8/Q17/Q19/Q20/testing/out-of-scope), the USSD spec (anonymous entry/states/glossary/paging), the event-audience spec only if Q10 adopts the override, and the API spec/OpenAPI for the new bearer flag/code routes — with no `/m` wire change?

➡️ Recommendation: yes - new occurrence-scoped code table and item flag column/audit; new migration + Drizzle mirror + both-driver tests; standalone spec carrying precise cross-spec amendments; no `/m` route/token change. Owner must name the migration and wire-contract gates for the build rounds.

💸 **Cost:** moderate - migration, schema mirror/drift, repositories/tests on PGlite and pg, OpenAPI snapshot/routes if the bearer API changes; overloading `attendance_codes` is cheaper but conflates shared multi-use access with single-use attendance/registration and risks side effects. Adding a wire/route also needs a named wire-contract gate; changing `/m` would need a separate security/wire gate.

---

19. ❓ **Q19 - What officer portal UI, copy, warnings and mock set does this require?** Should the event detail Media tab gain a per-item `Allow verified anonymous access` control (default off, shown with a clear badge on allowed items, disabled/read-only for ended/cancelled/archived rows) plus an occurrence-level `Event access code` issue/reveal/list/void panel/dialog, with explicit warning copy that allowed links/PDFs remain shareable by link and must not contain member personal data? Should the affected signed portal mocks (`47-occurrence-media`, `48-media-add`, `49-media-post`, `50-media-post-no-notice` as copy dictates) be re-cut and new states cut for flag-on and code-issued/voided, then go through protected-writer, §10a catalogue review and owner signature before the worker builds?

➡️ Recommendation: yes - per-item control and code panel in the event detail Media tab, explicit warning copy, re-cut/new `v2-events` states with owner signatures and catalogued coverage via protected-writer/§10a; Fluent UI components only.

💸 **Cost:** medium-to-high - portal components/dialogs/tests, several mock re-cuts and new states, owner signatures, protected catalogue update and §10a review, UI baseline recapture where the live surface has one. Reusing the USSD Codes page would avoid the code panel but separate it from the per-item flag; skipping warning copy leaves officers unaware that links remain shareable.

---

20. ❓ **Q20 - What USSD copy, glossary, screens, gates and build-round sequence are needed?** Should the anonymous flow add a minimal set of states/keys: an anonymous main entry (Q2, re-cut `01-anonymous-main`), an event-code prompt (e.g. `prompt.event_code`), a verified media list reusing `activities.media` layout/copy with media pageSize two/one and a truthful fallback (Q12), and generic existing error copy (`error.code_invalid`, `error.too_many_tries`, `error.session_expired`) plus any honest empty state? Every screen must fit 182/120 in basic GSM 03.38 and pass the screen guard/block registry; should the new anonymous flow stay a host sub-flow (or be attached to Activities for blocking) rather than adding a new member block domain if not needed? Should the standalone spec and all cross-spec amendment lines go through §2 review and explicit owner approval, with the owner naming per-build-round §17 gates (migration, wire-contract, auth/security; no external data processor unless Q21 adds delivery), and should delivery split into (1) migration/API/flag/code/redemption/rate-limit/visibility engine and (2) portal control + USSD screens + mocks/baselines?

➡️ Recommendation: yes - minimal new anonymous states/glossary keys, reuse existing error/media copy where truthful, 182/120 basic-GSM guard, no unnecessary new member block domain, §2 review + explicit owner approval, owner-named migration/wire/auth-security gates, two build rounds (engine/API first, then portal + USSD + mocks).

💸 **Cost:** medium-to-high - USSD machine/states/glossary/screens, budget/guard tests, mock re-cuts/signatures, spec review and owner approval, two-round coordination; adding a new admin-blockable domain adds admin UI/mocks; a single build round is faster but bundles a migration, bearer API, anonymous visibility and USSD/mocks behind one gate set. If Q10 adopts the restricted-occurrence override, the auth/security review is material.

---

21. ❓ **Q21 - How do attendees learn the code, and what does "in attendance" mean in the system?** Should the officer generate the code in the portal and announce/display it at the venue (screen/projector/notice/verbally), with no SMS/WhatsApp/email delivery to anonymous callers in v1, because an anonymous caller has no contact record and delivery would add a provider/data-processor/cost/compliance surface? The code proves possession of the venue code, not identity or physical presence; using it creates no attendance/headcount/geo/session record, and issuing it does not mark the occurrence opened, require a live window or tie to an attendance session (subject only to Q6's active occurrence/expiry rules). If the owner wants in-system delivery or attendance proof, that is a separate decision.

➡️ Recommendation: yes - officer generates and displays/announces the code at the venue; no SMS/email/WhatsApp delivery to anonymous callers in v1; no attendance/headcount/identity record from code use; the code is not proof of attendance.

💸 **Cost:** low with no delivery - no vendor, cost or consent surface; SMS/WhatsApp/email delivery adds a delivery integration, cost/compliance/data-processor review and a number-capture flow. Recording attendance from code use would add a pseudonymous attendance/headcount row and conflict with the no-side-effect boundary (Q13).

---

22. ❓ **Q22 - What is the default/discoverability state when no code or no flagged item exists?** Should the anonymous menu always show the `Event access` entry (if Q2 adopts a top-level entry), with no global existence check that would leak whether any event has a live code; when no code is active or the caller enters an invalid/expired code, return the generic invalid/expired prompt rather than a "no code exists" message; when a valid code yields no currently allowed items, show an honest empty state (e.g. "No media available") rather than an item list; and keep anonymous Activities unchanged (`Everyone` only unless Q10 changes it) with no public directory or listing? If Q2 instead puts entry inside Activities, show it only where the settled channel allows and record that choice.

➡️ Recommendation: yes - always show the anonymous entry (top-level per Q2); no existence leak; generic invalid/expired errors; honest empty media state after a valid code; anonymous Activities list and no-directory rule unchanged.

💸 **Cost:** low-to-medium - menu/default/empty-state copy, state tests, mock re-cut and pageSize/guard tests; an entry shown only when a live code exists would need a global lookup and would disclose code existence/timing. An empty state needs one new glossary key and a screen test.

---

23. ❓ **Q23 - What user-facing term and copy should be used, and what is the final review/gate checklist?** Should the user-facing term be **"Event access code"** (menu `Event access`, prompt `Enter event code`) while the spec's provenance keeps the owner's "verification code" wording, avoiding collision with member `Verify contact` and the six-digit attendance/registration codes? Should the final package run §2 review (`reviewer-pro`) over the standalone spec plus exact cross-spec amendment lines to occurrence-media, USSD, event-audience (if Q10) and API/OpenAPI, then explicit owner approval; should protected mock catalogues/docs go through protected-writer and §10a, and should the owner name each build round's §17 hard gates (migration, wire-contract, auth/security; no external data processor unless Q21 adds delivery)?

➡️ Recommendation: yes - user-facing "Event access code" and menu "Event access" (record "verification code" as brief provenance); minimal glossary keys (`menu.event_access`, `prompt.event_code`, optional truthful empty/fallback keys; reuse `error.code_invalid`, `error.too_many_tries`, `activities.media*` where valid); §2 review of the spec package and owner-named gates before any build.

💸 **Cost:** low for copy/docs, but naming affects every USSD screen, portal string, mock, test and spec cross-reference; renaming later re-cuts mocks and tests. §2 review/re-approval and protected-catalogue review add a review cycle before the worker; skipping them contradicts AGENTS §2/§10a.

### Not in this round's frontier

These hang off answers above and are deferred, not guessed: the exact delivery mechanism if the owner rejects Q21's venue announcement; the exact expiry override cap if 7 days is not desired; whether a per-code or per-IP cap beyond the recommended phone/frame limits is needed if Q4 chooses a shorter code; the exact portal warning wording and USSD empty-state string; the exact table/column names and migration number assigned in the build round; and any decision to gate the existing `/m` link bytes or build a public browser code-entry page (Q2/Q11). No code, spec, mock, catalogue, migration or commit is authorised by this round.

## Owner answers (2026-12-25)

The owner answered the grill frontier on 2026-12-25, verbatim:

- **Q1:** "activities used here refers to event occurrence subactivities. scope to this. agreed with 'post' as recommended"
- **Q4:** "make code 6-digit"
- **Q6:** "agreed. future feature will create a presentation canvas, a non-downloadable content, that can expire, much like streaming live and end session. backlog this, for a platform for streaming text, action coordinated by officer from control room."
- **All other questions (Q2, Q3, Q5, Q7–Q23):** yes, as recommended.

The answers are recorded in `documents/specs/member-registrations-verified-anonymous-access.md`
(Q1–Q23 answer table and implementation decisions). **Q1 displaced the seat's Q1 recommendation**
clause "no sub-activity schedule screen in v1": the owner's "activities used here refers to event
occurrence subactivities. scope to this." adds the read-only `access.activities` sub-activity list
to v1 (the rest of Q1 — no new post object, no join-in-service surface — stands). Q7 and Q12 were
media-only questions/recommendations; their sub-activity grant/display is attributed to the Q1
owner answer. The exact cross-spec amendments were applied to the occurrence-media, USSD,
event-audience and API specs; the future presentation-canvas / live text-action streaming platform
is recorded in `documents/backlog.md`. **The amended package received §2 review ACCEPT
(`ollama-cloud/mimo-v2.6-pro`), diff-glance CONFIRMED, and explicit owner approval on 2026-12-25.**
**Owner-named §17 gates (2026-12-25, owner instruction "name gate and commit"):** Round A —
`migration`, `wire-contract`, `auth/security/visibility`; Round B — `auth/security/visibility`
(after owner-signed mocks/catalogues). No implementation has started; build dispatch follows these
gates.

**§2 fix-pass resolutions recorded for owner approval (owner approved the package 2026-12-25):** (1) the reviewer accepted the package
after a fix pass, and two clarifying wording fixes plus notation standardisation followed (all
still unapproved text); (2) **void on archived/cancelled history** is allowed as a safe revocation
(freshly voiding an active unused code; already-voided or expired codes answer `409
code_not_active`), an edge the Q&A did not state explicitly; (3) flag PATCH stays allowed on draft
events per Q9 (effective at Post) while code issuance requires an active event (`409
event_not_active` on draft), and non-shared (member-scoped) or `member_date` occurrences answer
`422 occurrence_not_eligible` on every access-code route and the flag PATCH; (4) an occurrence
whose audience is restricted is explicitly eligible for a valid code (Q10), while the enumerated
ineligible set — non-shared (member-scoped), `member_date`, cancelled, draft/archived-event — is
excluded; (5) "ineligible occurrence" is the single exclusion vocabulary replacing the earlier
ambiguous "hidden".

## Plan

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1214 (peak) - skill: grill-me

Goal: map the design tree for verification-code-gated anonymous access to event media and activities and put the whole draft Q1–Q23 frontier to the owner in one numbered round with a recommendation and cost per question.

Scope: documents only - this round writes `documents/rounds/verified-anonymous-access-grill.md` and nothing else. No edit to the draft spec, any approved spec, `src/`, `ui/`, `tests/`, mockups, catalogues, protected files or git state by the seat. The owner's answers amend the draft spec and cross-spec amendment lines; the §2 review, explicit approval, named gates, mock re-cuts/signatures and worker build follow only after the owner answers.

Expected files: `documents/rounds/verified-anonymous-access-grill.md`.

Acceptance criteria:

1. The frontier is one numbered round covering all draft Q1–Q23 areas (meaning of activities/post/media, channel/entry, issuer/scope, format/storage, shared vs single-use, expiry/timezone, grant, session lifetime, officer flag/default, audience boundary, `/m` interaction, verified actions, member/guardian/registration boundaries and side effects, lifecycle/revocation, code management UI, brute-force/rate limits, audit/privacy/retention/purge, data model/migration/cross-spec amendments, portal UI/mocks, USSD copy/glossary/screens/gates/rounds, delivery/attendance, discoverability/default, terminology/gates).
2. Every question carries a recommendation and a cost rooted in a spec clause, code fact or signed drawing in this worktree; no question settles a decision on the owner's behalf.
3. The seat writes only this document; the draft spec, source, tests, mocks, catalogues and protected files are untouched.
4. The verification section carries a real `gate-run` signature line from `node scripts/verify.mjs docs` in this worktree.
5. `node scripts/check-round.mjs --files documents/rounds/verified-anonymous-access-grill.md` passes.

## Verification

Run in this worktree (`feat/occurrence-media-ussd`, base `6e9c244`, with the unrelated uncommitted round-3 fix-pass state and the uncommitted draft spec present):

| Gate        | Command                        | Result |
| ----------- | ------------------------------ | ------ |
| skill       | `node scripts/verify.mjs docs` | PASS   |
| check-round | `node scripts/verify.mjs docs` | PASS   |
| format      | `node scripts/verify.mjs docs` | PASS   |
| meta        | `node scripts/verify.mjs docs` | PASS   |

gate-run 2026-12-25T15:17:29.720Z profile=docs steps=4/4 lines=4 bytes=730

## Acceptance

| Criterion | Met | Evidence                                              | Verdict                 |
| --------- | --- | ----------------------------------------------------- | ----------------------- |
| AC1       | yes | `## Grill`, Q1–Q23; `## Owner answers`                | ANSWERED 2026-12-25     |
| AC2       | yes | every Q has Recommendation + Cost; `## Context` facts | ANSWERED 2026-12-25     |
| AC3       | yes | only this round doc written; no edits to other files  | ACCEPTED (scope)        |
| AC4       | yes | real `gate-run` line above                            | ACCEPTED (verification) |
| AC5       | yes | `check-round --files` passes                          | ACCEPTED (gate)         |

The frontier is open. After the owner answers, the next steps are amending the draft spec and exact cross-spec amendment lines, §2 review and explicit owner approval, owner-named §17 gates, mock re-cuts/signatures and protected-catalogue review, then the build rounds.

## Review

Seat: consistent - this is a grill round, not an implementation: its Implementer row records the parent dispatch to the grill-flash seat, and no worker slice, spec change, code change, mock cut, catalogue entry or protected file is claimed; the Tier 2 review of the build follows the owner's answers and the signed mocks.

## Mock sign-off

This round writes no drawing itself; the signed mocks the frontier rests on are named here so R6 resolves when the build's diff touches the surfaces. All named files match their catalogue hashes in `documents/mock-claims/` and are owner-signed; the anonymous main and USSD media screens are handset mock-catalogue states (no Playwright baseline), and the portal Media tab is a signed portal mock with a live capture recorded in the round-3 record.

| Surface                       | Mock                                         | Capture                           | sha256                                                             | Signer | Date         | Verdict |
| ----------------------------- | -------------------------------------------- | --------------------------------- | ------------------------------------------------------------------ | ------ | ------------ | ------- |
| Anonymous USSD main menu      | `mockups/ussd/01-anonymous-main.png`         | n/a - no UI baseline for USSD     | `48ecb8ccfc1f9462bbb4710e25080c4ff9fdd78ba8345197548c801bac664820` | owner  | `2026-12-13` | signed  |
| USSD media list (182)         | `mockups/ussd/10c-activities-media.png`      | n/a - no UI baseline for USSD     | `0d221a66760c9badd1f86fc4f8644a0fed764d534b6ae1e0755fc53527cb63dc` | owner  | `2026-12-25` | signed  |
| USSD media list (Nalo 120)    | `mockups/ussd/10d-activities-media-nalo.png` | n/a - no UI baseline for USSD     | `c2d38d42d0a356e6de9b1a069021d4e048bcf13d569e9b422108706c75002082` | owner  | `2026-12-25` | signed  |
| Portal event detail Media tab | `mockups/v2-events/47-occurrence-media.png`  | `ui/e2e/baseline/event-media.png` | `dbd12a711641f01af26da6370b28887081d99501ba707e60e6b287140aaf1c61` | owner  | `2026-12-24` | signed  |

Mock coverage: claimed 3 · e2e-only 1 · deferred 0 · prose 2 (ussd set; v2-events line: claimed 37 · e2e-only 2 · deferred 2 · prose 3)

## Mock parity

n/a - no mock compared; this round changes no surface and writes no drawing.

## Deviations

- Tier 2 parent-authored: this is a grill-round document only; the `grill-flash` seat wrote the frontier and the parent integrates it after the owner answers, with no worker slice authorised by this grill and no spec, source, test, mock, catalogue or protected file touched.
- Base row names `6e9c244` per the brief; no git verb was run by this seat. The worktree also carries the uncommitted draft spec `documents/specs/member-registrations-verified-anonymous-access.md` and unrelated uncommitted round-3 fix-pass state, all left untouched.
- The docs gate was run in this worktree before and after this document was written; the posted signature line is from the green run (`skill`, `check-round`, `format`, `meta` all PASS). `check-round --files` on this document was run separately and passed.
- The signed mock table cites `mockups/ussd/01-anonymous-main.png`, `10c-activities-media.png`, `10d-activities-media-nalo.png` and `mockups/v2-events/47-occurrence-media.png`; the portal capture column names `ui/e2e/baseline/event-media.png`, which `ui/e2e/baseline/README.md` maps to `v2-events/47-occurrence-media.png`; this round made no new capture.
- Q10's recommendation (code opens a restricted occurrence's flagged items) is deliberately flagged as requiring an explicit event-audience A-4 amendment and auth/visibility review; option (a) (`Everyone`-only) remains the cheaper alternative if the owner does not want a shared code to open restricted events.
- Q12 explicitly rejects using `activities.media_link_sms` for anonymous callers because no SMS is sent on this path; that differs from the draft's wording that the fallback remains. The owner may choose an honest anonymous fallback key or link-only page.
- Parent integration note (2026-12-25): after PR #395 merged to `main` at `4a14a54`, this grill doc and the draft spec were moved unchanged from the closed round-3 worktree to worktree `wt-verify-anon`, branch `chore/verified-anonymous-access` at `4a14a54`. The header and verification sections record the seat's original worktree/base (`wt-occ-r3`, `6e9c244`); no content changed in the move. Both files remain uncommitted pending the owner's answer and commit verb.
