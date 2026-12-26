# Round — mobile-app-grill (interview on `member-registrations-mobile.md`)

|                        |                                                                                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | APPROVED — rounds 1–5 written into the spec; ACs + registry delivered; `reviewer-pro` re-review ACCEPT; **owner approved the amended spec 2026-12-26 ("approve and merge")**; merge chain (commit → push → PR → checks → squash merge) in flight |
| Tier                   | 1 (spec drafting)                                                                                                                                                                                                                                |
| Base                   | `845cd204` (origin/main at the rebase before merge; branch first prepared from clean main `322972c`)                                                                                                                                             |
| Review rounds          | 2 (spec review REWORK by `ollama-cloud/mimo-v2.6-pro`; re-review ACCEPT by `ollama-cloud/mistral-large-4`)                                                                                                                                       |
| Gate runs in parent    | 1 (`node scripts/verify.mjs docs` PASS 4/4 after `npm ci`; first attempt failed only on the missing local prettier binary)                                                                                                                       |
| Implementer            | parent opencode/muse-ember-1.1-free (spec drafting, grill orchestration, merge); worker opencode/deepseek-v4.1-flash-free (ACs + journey registry draft)                                                                                         |
| Mode                   | attended (`interview` verb, 2026-12-25)                                                                                                                                                                                                          |
| Branch / worktree      | `chore/mobile-app-research` / `wt-mobile-research` (clean `main` at `845cd204` (rebased)), work uncommitted                                                                                                                                      |
| Spec                   | `documents/specs/member-registrations-mobile.md` (APPROVED 2026-12-26)                                                                                                                                                                           |
| Research note          | `documents/research/mobile-ussd-flutter-vs-react-native.md`                                                                                                                                                                                      |
| Grill seat             | `grill-flash` — `opencode/deepseek-v4.1-flash-free` failed (usage limit, disabled for the day); served by `cline-pass/cline-pass/deepseek-v4.1-flash-1214` (peak rung 2). A mis-dispatched 1017 attempt was voided and its round not used.       |
| Deviations             | none — the round below is the seat's, unedited. Fact corrections are noted beside it only.                                                                                                                                                       |
| Verbs this round needs | `merge` (owner, 2026-12-26: "approve and merge" — commit → push → PR → checks → squash merge)                                                                                                                                                    |
| git-seat-budget: 6     | declared for the merge-chain brief (rung 1 free serving exhausted today; rung 2 serves)                                                                                                                                                          |

## Round 1 — seat: `grill-flash` (`cline-pass/cline-pass/deepseek-v4.1-flash-1214`), 2026-12-25

❓ **Q1** - **Phone-proof method and member session**: USSD's gateway-asserted MSISDN does not transfer to an app, and Play treats broad SMS read for account verification as an invalid use case. Should Release 1 use manual six-digit SMS OTP as its only phone proof — typed number and typed code, single-use, short-lived, hashed at rest, rate-limited in Postgres, delivered through a new SMS port with console/no-op adapters in development and tests — with a new revocable server-side member session credential stored in OS secure storage and never the API bearer, and with no SMS Retriever/User Consent auto-read and no WhatsApp OTP in Release 1?

➡️ Yes — adopt manual SMS OTP plus a revocable server-side member session; leave SMS Retriever/User Consent and WhatsApp OTP as later upgrades.

**Cost:** A new SMS vendor/data-processor and per-message cost in Ghana (UNVERIFIED), new auth endpoints, session storage, rate-limit tests and a security review; manual entry adds friction compared with automatic SMS reading.

---

❓ **Q2** - **Identity bootstrap, account creation and account deletion**: Sign-in should match the proven phone only to an owned `member_contacts` phone/WhatsApp row, using the same owned-contact rule as USSD rather than allowing linked-only or unmatched numbers to self-identify. Should Release 1 therefore have no self-service account creation and no auto-created member rows — unmatched numbers stay anonymous and use Register or the office — so Apple's account-deletion rule is not triggered? Release 1 still provides sign-out plus clearing of the session and local data, and erasure goes through the repo's documented member-purge path (AGENTS §5); if account creation is ever added, in-app account deletion must ship in the same release.

➡️ Yes — keep the owned-contact match, no self-service account creation in Release 1, and record the future coupling that account creation cannot ship without in-app deletion.

**Cost:** Members whose phone is not recorded, or who use a shared number, cannot self-serve until the office updates their contact; Release 1 has no in-app erasure request; a future account-creation feature adds the deletion build and review work.

---

❓ **Q3** - **Fluent token-first §16 exception**: AGENTS §16 requires a documented rewrite argument wherever Fluent would otherwise provide a control. Fluent 2 has no React Native component library: `@fluentui/react-components` is DOM/Griffel-only, `@fluentui/react-native` is alpha with peers ending at RN 0.81, and Flutter's `fluent_ui` is third-party. Should we accept token-first Fluent as the mobile §16 exception: Fluent 2 neutral/status/light-dark tokens and the `ui/src/theme/brand.ts` ramps applied to thin RN primitives, no second component library, and no copied Fluent font/icon assets in Release 1 (system fonts and app-authored icons, with any icon renderer still clearing the §16 gate) until the separate Fluent assets licence and notices are recorded?

➡️ Yes — adopt token-first Fluent with no component kit and no Fluent asset copy in Release 1; the round doc names the components tried and the cited limitation for each.

**Cost:** Focus, keyboard and accessibility behaviour for controls must be built and tested in-house; visual parity with the web portal is token-level only, and font/icon differences remain; every primitive and future asset port carries §16 review burden.

---

❓ **Q4** - **One binary or two**: Should Release 1 ship one Expo binary containing all in-app member and presbyter journeys, with presbyter surfaces gated by server-returned role facts rather than a separate presbyter app? Two binaries would mean two store listings, signing/review paths and update streams.

➡️ Yes — ship one binary with server-authoritative role gating.

**Cost:** Larger install and review surface for every member; presbyter changes ship to all members and role checks must be tested server-side; in exchange there is one distribution and OTA path.

---

❓ **Q5** - **Presbyter/officer boundary in the app**: Should the app include only the USSD-parity presbyter actions in Release 1 — clock-in for an actively shepherded member, senior-presbyter clock-in with the present-or-delegate rule, the four-lane new/correct headcount, and session delegation — with those same rules enforced server-side, while officer administration (code issuance, registration approval, products/subscriptions, member updates and claims) stays in the web portal?

➡️ Yes — mobile presbyter is limited to clocking, headcount and delegation; no officer administration is rebuilt in the app.

**Cost:** Staff still need the web portal to issue codes, approve registrations and manage products/records; the app needs role-gated surfaces plus tests for shepherd scope, delegation expiry and session-only authority; it must not imply officer-wide register rights (AGENTS §6).

---

❓ **Q6** - **Release 1 member journey scope**: Should Release 1 include every member-facing USSD-equivalent journey in this spec — giving (events, amount, split, confirmation), pledges and redemption, payments summary, welfare services, activities, attendance check/day/period/code, notifications inbox/mute/block, profile and Verify contact, and anonymous registration — with no member journey deferred to a later release?

➡️ Yes — Release 1 carries the full member surface; door-staffing presbyter journeys are covered by Q5, and real money movement remains behind the payment gate recorded in the draft.

**Cost:** The first release carries the whole surface, so every journey's mocks, state tests and missing `/v1` contracts must land before ship; slower first ship and a large spec review, compared with a phased subset reaching users sooner.

---

❓ **Q7** - **Offline queue scope for clock-in and headcount**: Should Release 1 be online-only for presbyter clock-in and headcount — an honest offline banner with writes disabled — and defer the offline queue to a later release whose own spec covers client-timestamp trust, exactly-once idempotency, correction/conflict precedence, secure local storage and sign-out wipe? User story 10's queued writes would move with it.

➡️ Yes — defer the offline queue; Release 1 refuses writes while offline instead of queuing them.

**Cost:** Presbyters without signal must retry or record later, so user story 10 is not met in Release 1; in exchange there is no launch risk of lost or double-counted records and no untested offline storage or auth-expiry semantics.

---

❓ **Q8** - **Payment initiation hand-off**: Should Release 1 build mobile money flows only through the existing `PaymentGateway` port/stub with real Pay disabled in production for giving, pledge redemption and member-paid subscriptions, until named primary sources settle MTN MoMo Ghana initiation/fees/KYC/settlement and Apple Guideline 3.1.x for donations? Mobile may reach the confirmation sheet, but no deep link or aggregator is chosen by guess.

➡️ Yes — keep real money initiation out of Release 1 production; the payment UI can be built and tested against the stub.

**Cost:** No live in-app payments at launch and the Give tab cannot collect funds in production; a later payment spec and Tier 2 review are required; USSD is also production-disabled until a real aggregator/gateway exists, so channel parity holds.

---

❓ **Q9** - **Notification delivery channel**: Should Release 1 notifications stay in the in-app inbox only — list, unread state, open/mark-read, mute/block — with no push, SMS or WhatsApp delivery sent by the mobile app until Ghana cost/reach economics and a consent/data-processor arrangement are verified from named sources?

➡️ Yes — in-app inbox only in Release 1; decide any push or external delivery channel later with evidence.

**Cost:** No real-time alerts or background wake-ups; members see notifications only when they open or refresh the app; adding push later requires a third-party service gate and device-token handling; USSD remains the alert channel meanwhile.

---

❓ **Q10** - **OS/device floor and signed viewports**: Should we keep the two signed mock viewports — low-end Android 360×740dp (governing) and iPhone 390×844 — and set the product OS floor at Android 8 (API 26) and iOS 16, verified against the pinned Expo SDK at preflight, adopting the SDK's floor and recording the change if it is higher?

➡️ Yes — keep those two signed viewports and target Android 8/iOS 16, with the pinned Expo SDK's actual floor checked at preflight.

**Cost:** Phones below Android 8 and iOS 16 are excluded; the current Expo SDK minimum is UNVERIFIED until preflight and may raise the floor; device/emulator testing and frame checks must cover both viewports.

---

❓ **Q11** - **Distribution track**: Should distribution start on closed tracks — Google Play closed testing and Apple TestFlight — and then promote the same binary to public Play Store/App Store once compliance items are complete (data safety, account deletion if account creation ever ships, payment rules), with USSD remaining the primary channel?

➡️ Yes — closed pilot first, public stores after compliance, USSD live throughout.

**Cost:** No public download until after the closed pilot; store accounts, signing, listings and review cycles are needed; closed-track/TestFlight membership must be managed and promotion adds another review cycle.

---

❓ **Q12** - **OTA policy**: Should Expo Updates (EAS Update) be the mechanism for JS/styling/image-only fixes on every track — channel-separated staging/production, gated on the full mobile checks and signed baseline, with rollback — while native, permission or SDK changes ship as a new binary, and production OTA stays off until EAS Update pricing/terms and current store policy are verified and recorded in the spec?

➡️ Yes — adopt Expo Updates for JS-only fixes under gates and rollback, with production OTA held back until the economics and store policy are verified.

**Cost:** EAS Update pricing/terms in Ghana and store acceptance are UNVERIFIED; two release paths must be tested and rollback rehearsed; misclassified native changes still need binaries; the update service is a third-party introduction requiring review before production.

---

❓ **Q13** - **Tab set and information architecture**: Should the permanent mobile IA be four tabs Home / Give / Activities / Profile, with Home carrying identity and attendance status, Notifications, Welfare & Services (eligible products and My services) and Register for anonymous callers; Give carrying giving, pledges/redeem and My payments; Activities carrying the date-grouped agenda, event detail with Give/Attendance, member attendance check/day/period/code and presbyter clocking/headcount/delegate; and Profile carrying profile, Verify contact, notification settings and sign out — short tab labels, glossary full forms for screen titles, and any deferred domain hidden until it ships?

➡️ Yes — fix the four-tab shell and that mapping; screen copy keeps the glossary full forms.

**Cost:** Attendance, Welfare & Services and Notifications lose top-level tabs and depend on Home/Activities/Profile entry points; mobile IA intentionally diverges from USSD's one-entry-per-domain menu; more navigation and deep-link tests are needed.

---

❓ **Q14** - **Mobile shell continuity with the desktop portal**: Should the mobile shell share brand tokens and copy with the desktop portal but not its layout — a phone-native frame with status bar, app bar (series/church name and back), content, bottom tab bar and safe areas, with no sidebar/topbar or desktop DOM component reuse?

➡️ Yes — share tokens and copy only; keep the mobile shell phone-native.

**Cost:** Navigation chrome differs from desktop and needs its own shell components and frame check; there is no shared shell code between web and mobile; continuity is limited to tokens, typography and copy.

---

❓ **Q15** - **Mock set and catalogue under current AGENTS §14**: The draft and research call `mockups/` git-ignored, but AGENTS §14 (owner 2026-12-23) says mockups are tracked in the repository, cited by repo path and linked from `documents/mock-links.md`. Should the mobile set follow the current rule — commit `mockups/mobile/` PNGs, capture scripts and history, link every state in `documents/mock-links.md`, keep the catalogue in protected `documents/mock-claims/mobile.json` with signed/target/auto-signed semantics, and prove it with Expo-web Playwright zero-tolerance baselines plus Maestro Android smoke?

➡️ Yes — follow AGENTS §14: track and index the mocks and keep the catalogue protected; correct the draft's git-ignored statement.

**Cost:** Checked-in PNGs, scripts and history grow the repository; every recut changes tracked binaries, the index and a protected catalogue entry requiring review; capture and native smoke maintenance continues.

---

❓ **Q16** - **CI lane shape and required checks**: Should CI add two required mobile checks mirroring UI — `mobile` (format, lint, typecheck, tests, `expo export --platform web`, Playwright baseline) and `mobile-e2e` (Maestro Android smoke) — with both jobs always running and only heavy steps skipped as no-ops when no `mobile/**` or shared input changed, and with `mobile/**`, `openapi.json` and the mobile shared inputs added to `scripts/ci/classify-lanes.mjs` (owner's word before merge)?

➡️ Yes — add `mobile` and `mobile-e2e` as required checks with no-op handling and classifier entries.

**Cost:** Adds two required checks/ruleset entries and Android-emulator CI minutes; Maestro smoke can be slow or flaky; classifier and shared-input edits need the owner's word; a single `mobile` check with Maestro inside would be simpler but slows every mobile PR.

---

❓ **Q17** - **Glossary and copy ownership**: Should mobile own its typed copy map, with a drift test asserting every shared key matches the USSD glossary's `full` form, while mobile-only keys (loading, empty, error, offline, OTP, session-expired, deep-link) are owned by the mobile spec — rather than moving or sharing the USSD glossary module across workspaces in Release 1?

➡️ Yes — give mobile its own copy map held to the USSD full forms by a drift test, and own mobile-only strings in the mobile spec.

**Cost:** Full-form strings exist in both server and mobile maps and are held together by a test or generator; wording changes touch two specs and two maps; mobile-only strings need their own copy review.

---

**Facts to dispatch (not owner questions):**

- Current Expo SDK ↔ React Native pairing and that SDK's exact minimum Android API/iOS versions — needed at preflight to confirm Q10's floor (research marks this UNVERIFIED).
- MTN MoMo Ghana initiation/fees/KYC/settlement and Apple Guideline 3.1.x applicability to donations — already UNVERIFIED; Q8 avoids depending on them, but they gate any later payment spec.
- SMS/WhatsApp/push cost, reach and provider/data-processor options in Ghana — UNVERIFIED; Q1 and Q9 avoid relying on the economics.
- EAS Update pricing/terms and current store policy on OTA; Expo-web versus native pixel parity; low-end Android benchmarks — UNVERIFIED.
- Whether the repo already has any SMS delivery adapter or port (AGENTS §6 names only the email `Mailer` port); dispatch a read-only check before Q1 implementation assumes a new one.
- Store developer accounts and signing setup (Play/Apple) — not stated in the files; needed for the Q11 distribution track.

## Parent notes beside the round (no rewriting of the seat's text)

- **Q1 / SMS port fact:** the repo already has a provider-neutral SMS sender in `src/messaging/senders.ts` (`MessageSender` with HTTP + console/null adapters) and `src/messaging/notification-sender.ts` (`NotificationChannel = 'email' | 'sms' | 'whatsapp'`). The seat's "new SMS port" wording is therefore a confirm-and-reuse question (whether the OTP path reuses this port or adds its own), not a fact gap; the question's decision is unchanged.
- **Q15 fact:** the draft spec and research note were corrected to the current AGENTS §14 rule (mockups tracked, linked from `documents/mock-links.md`) after the seat read them and before this round was presented; the correction the seat asks for is already applied.
- **Voided dispatch:** an earlier `grill-flash` attempt on `cline-pass/cline-pass/deepseek-v4.1-flash-1017` returned a round before the owner corrected the ranking to the 1214 rung; it is void and not recorded here.

## Owner answers (2026-12-25)

Owner: "Q9: agreed. allow push notifications for event notifications. all other yes."

| Q   | Answer                           | Settled decision                                                                                                                                                                                                                                                                                                           |
| --- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Yes                              | Manual six-digit SMS OTP is the only phone proof in R1 (typed number + typed code, single-use, short-lived, hashed at rest, rate-limited in Postgres, via the SMS port); revocable server-side member session credential in OS secure storage, never the API bearer; no SMS Retriever/User Consent, no WhatsApp OTP in R1. |
| Q2  | Yes                              | Sign-in matches an owned `member_contacts` phone/WhatsApp row only; no self-service account creation and no auto-created member rows in R1; sign-out clears session and local data; erasure via member-purge; account creation cannot ship without in-app deletion in the same release.                                    |
| Q3  | Yes                              | Token-first Fluent is the standing §16 exception; no second component library; no copied Fluent font/icon assets in R1; round doc names the components tried and the cited limitation.                                                                                                                                     |
| Q4  | Yes                              | One binary; presbyter surfaces gated by server-returned role facts.                                                                                                                                                                                                                                                        |
| Q5  | Yes                              | In-app presbyter actions = USSD parity only (clock-in, senior present-or-delegate, four-lane new/correct headcount, session delegation); officer administration stays in the portal.                                                                                                                                       |
| Q6  | Yes                              | R1 carries the full member surface (all member journeys, incl. anonymous registration).                                                                                                                                                                                                                                    |
| Q7  | Yes                              | R1 is online-only for presbyter clock-in/headcount (offline banner, writes disabled); offline queue deferred to its own spec; user story 10's queued writes move with it.                                                                                                                                                  |
| Q8  | Yes                              | Payment flows build only through the existing `PaymentGateway` port/stub; real Pay disabled in production until named primary sources settle MoMo Ghana and Apple 3.1.x; no deep link/aggregator by guess.                                                                                                                 |
| Q9  | Agreed, **with owner amendment** | In-app inbox in R1 **and push notifications allowed for event notifications**; no SMS/WhatsApp delivery sent by the mobile app; push transport/payload/device-token/data-processor decision settled before it ships; economics UNVERIFIED.                                                                                 |
| Q10 | Yes                              | Signed viewports 360×740dp (governing) and 390×844; OS floor Android 8 (API 26) and iOS 16, verified against the pinned Expo SDK at preflight (adopt a higher SDK floor and record).                                                                                                                                       |
| Q11 | Yes                              | Closed tracks first (Play closed testing + Apple TestFlight), then promote the same binary to public stores after compliance; USSD the primary channel throughout.                                                                                                                                                         |
| Q12 | Yes                              | Expo Updates for JS/styling/image-only fixes, channel-separated, gated on full mobile checks + signed baseline, rollback; native/permission/SDK changes ship a new binary; production OTA off until EAS Update pricing/terms and store policy are verified and recorded.                                                   |
| Q13 | Yes                              | Four tabs Home / Give / Activities / Profile with the stated mapping; short tab labels are glossary keys, screen titles keep glossary full forms; deferred domains hidden until they ship.                                                                                                                                 |
| Q14 | Yes                              | Phone-native mobile shell; shares brand tokens and copy with the portal only.                                                                                                                                                                                                                                              |
| Q15 | Yes                              | Follow AGENTS §14: `mockups/mobile/` tracked and linked from `documents/mock-links.md`; protected `documents/mock-claims/mobile.json`; Expo-web Playwright zero-tolerance baselines + Maestro Android smoke.                                                                                                               |
| Q16 | Yes                              | Two required checks `mobile` and `mobile-e2e` (always created, no-op heavy steps); add `mobile/**`, `openapi.json` and mobile shared inputs to `scripts/ci/classify-lanes.mjs` (owner's word before merge).                                                                                                                |
| Q17 | Yes                              | Mobile owns its typed copy map with a drift test against the USSD glossary's `full` form; mobile-only keys owned by the mobile spec; no glossary module move/share in R1.                                                                                                                                                  |

All 17 answers are written into `documents/specs/member-registrations-mobile.md` (status amended
2026-12-25). Next per AGENTS §2: spec review by the `reviewer-pro` seat, then the owner's explicit
approval before any code.

## Spec review (AGENTS §2 / §1b) — 2026-12-25

Seat: `reviewer-pro` peak lead, `ollama-cloud/mimo-v2.6-pro` (window 13:55 local, Thursday-Friday
peak 12:00-18:00). Reviewed the amended draft against the round, research note, USSD/member-record/
verification/event-notifications/api specs, `openapi.json`, AGENTS.md and cited local files.

**Verdict: REWORK** — 2 P1, 5 P2, 6 P3.

- **P1-1** Push reverses `member-registrations-event-notifications.md` Out-of-Scope ("native mobile
  app"; "push notifications") with no supersede recorded; which system sends push and how
  mutes/blocks apply are unsettled.
- **P1-2** Verify contact under-determined and collides with `member-verification-initiation.md`
  ("the page remains the single completion surface"); story 12 conflates verify with sign-in OTP;
  three six-digit code kinds must be distinguished.
- **P2-3** Q9's "allow" over-read as R1 content in the scope list.
- **P2-4** Anonymous visitor giving / anonymous Activities silently dropped; V5-candidate list
  disposition unrecorded; "every member-facing USSD journey" over-claims.
- **P2-5** Contract-first omits `member-registrations-api.md`; mobile commit idempotency key
  unspecified.
- **P2-6** Member-session transport/gateway placement and actor attribution ambiguous; "device-
  labelled, revocable from the portal" invented past Q1.
- **P2-7** §16 tried-components list omits Fluent 2's official native iOS/Android kits; "settled
  AGENTS §16 exception" implies AGENTS.md changed.
- **P3** Brand ramps are three (not four) + carry `brand.test.ts` constraints; restore
  `series.timezone`; state lay-restatement source (API-returned); Lane-B purpose + matrix;
  classifier path set / `verify` chaining / emulator API level / protected-catalogue landing
  record; "admin delegation" provenance. No numbered ACs is not a blocker now but the
  journey-state registry is a pre-code deliverable.

**Rework applied (parent, 2026-12-25):** mechanical findings fixed in the spec (supersede note,
three-code vocabulary, Verify contact wording and story 12, brand-ramp wording and constraints,
`series.timezone`, API-returned lay text, Fluent native kits + §16 wording, Lane-B purpose/matrix,
API-spec step, classifier/protected-catalogue details, admin-delegation provenance removed from
the portal list); the opened decisions were written as **Open items for grill round 2** rather
than settled by the parent. Next: grill round 2 by the `grill-flash` seat, re-review, owner
approval.

## Round 2 — seat: `grill-flash` (`cline-pass/cline-pass/deepseek-v4.1-flash-1214`), 2026-12-25

Closes the frontier opened by the spec review (P1-1, P1-2, P2-3–P2-6, P3 registry/CI items).

❓ **Q1** - **Push notifications: event-notifications sender, nudge payload, direct transport and release gate**: Round 1's Q9 amendment allows push notifications for event notifications only. Should that push be delivered by the existing event-notifications fan-out pipeline gaining a `push` delivery channel — same plan revisions, templates, audience resolution, skip precedence, pg-boss retry/dead-letter handling and delivery log as email/SMS/WhatsApp, with the inbox remaining the system of record, never a mobile-only sender — and be **permitted-when-ready rather than R1-committed**, with these rules settled together:

- **Mutes, cadence and blocks apply as a delivery channel.** Event and period mutes (including narrowed kinds) and cadence filter push exactly as they filter other deliveries; inbox rows are still written for every eligible instance. `push` becomes a blockable channel in `member_channel_blocks` (30/90/365 days, same confirmation and audit; settable and liftable in the app and officer portal; USSD's block list remains email/WhatsApp/SMS in R1 because push exists only in the app). Push has no guardian fallback: it goes only to the member's own registered devices and is `skipped/no_contact` when none is registered.
- **Payload is a content-free nudge.** The push carries fixed generic chrome and a deep link/identifier to the specific inbox message — no member name, event name, amount, flier or message body — and the app fetches the rendered inbox row after authenticating.
- **Transport is direct FCM (Android) and APNs (iOS)** behind a server-side `PushSender` port beside `NotificationSender` (unconfigured = `channel_unconfigured`, terminal), with `expo-notifications` used client-side only for permission and device-token acquisition — no Expo Push Service relay in R1. Provider 4xx invalid-token answers revoke the token and mark the delivery `provider_rejected`; 5xx/timeouts retry through pg-boss like other channels; no receipt polling or webhooks.
- **Device tokens are server-side session-scoped records:** each token stores its member, registering session, platform, device label and timestamps; register/refresh/unregister endpoints live on the member-auth gateway; sign-out or session revocation removes the token; multiple devices per member are allowed.
- **Data processor and §16 gate:** FCM/APNs (Google and Apple) are recorded as third-party data processors, the generic nudge keeps personal data out of provider payloads, and production push stays disabled until provider terms and the §16 Lane-A approval of `expo-notifications` (and any accompanying Expo package) are recorded; `member-registrations-event-notifications.md`'s Out-of-Scope and Deferred lines are amended before any push code lands.

➡️ Yes — make push a normal `push` delivery channel owned by the event-notifications pipeline, with mutes/cadence/blocks, nudge payload, direct FCM/APNs behind a port, session-scoped device tokens, and a permitted-when-ready production gate.

**Cost:** Push cannot wait for R1: it ships only after provider credentials, data-processor terms, platform permission flows (Android 13+ and iOS), a new deliveries channel and migration, device-token lifecycle, owning-spec amendment and §16 review are complete; the nudge is less informative and always needs the app opened; no guardian-routed push leaves some households with inbox-only messages; direct FCM/APNs needs server credential/HTTP2 adapters and real-device tests versus a simpler Expo relay.

---

❓ **Q2** - **Verify contact completion surface**: `member-verification-initiation.md` and `member-registrations-member-record.md` make the public acceptance page (`/v#t=<token>`, posting `{ token, code }` to `/portal/verification/accept`) the single completion surface; USSD only initiates. Should the mobile Profile → Verify contact action likewise only initiate through the existing verification `issue` service (via the member gateway) and show the masked destination and expiry, with the message's acceptance-page link opening in the system browser or an in-app browser where the member enters the six-digit code — no in-app verify-contact code entry and no change to the single-completion-surface rule? (An in-app entry would instead require amending that spec and MR-24/MR-37/MR-51, plus an authenticated completion route.)

➡️ Yes — keep the acceptance page as the single completion surface; mobile initiates and the page completes, reached through the link or a deep link.

**Cost:** The member leaves the app flow to enter the code on a page, adding browser hand-off and return-path tests; in-app entry is not offered; keeping the page avoids amending the verification spec and avoids a new high-risk authenticated OTP-completion endpoint.

---

❓ **Q3** - **Anonymous visitor giving and anonymous Activities in Release 1**: USSD's anonymous menu carries Register, Offerings (visitor giving: name prompted before amount, visitor contribution with hashed phone, no member row), Activities (events visible to an anonymous caller) and Attendance, though the USSD machine answers `invalid_choice` for anonymous Attendance. Should Release 1 restore the two silent omissions — anonymous visitor giving (event → amount → offering(s) → visitor name and phone → confirmation; `visitorName` + `visitorPhone` against the existing contribution contract, hashed server-side under `VISITOR_PHONE_PEPPER`, no member record, payments still behind the Q8 stub gate) and anonymous Activities browsing (date-grouped agenda limited to events visible to anonymous callers) — through explicitly allowlisted unauthenticated app routes with their own rate limits, while anonymous Attendance remains member-only?

➡️ Yes — include anonymous visitor giving and anonymous Activities in R1 as USSD-parity journeys; anonymous Attendance stays member-only.

**Cost:** Adds unauthenticated public app reads and writes (events/offerings list and visitor contribution create), rate-limiting and anti-abuse design and tests; the visitor types a phone number on mobile, which must be hashed server-side and never logged; the payment path remains stub-only under Q8; R1 scope grows beyond anonymous registration.

---

❓ **Q4** - **V5-candidate disposition**: The USSD spec names six V5 candidates that are not in the USSD app: recurring gifts, family/group giving, profile editing, subscription claim history and uploads, pledge reminders, and richer attendance/giving analytics. Should all six remain out of Release 1 and be recorded in `documents/backlog.md` as deferred — each needing its own spec, with no R1 mocks, contracts or tests — while R1 keeps only the V5 items it already carries: the full Activities calendar, offering selection in Give, and the notifications inbox?

➡️ Yes — defer all six V5 candidates to `documents/backlog.md`; none is built in R1.

**Cost:** R1 ships without recurring gifts, family/group giving, profile editing, claim history/uploads, pledge reminders or analytics beyond the USSD summaries; each deferred item will need a future spec, review and mock round, and the backlog must keep them visible so they are not silently dropped.

---

❓ **Q5** - **Mobile commit idempotency key**: USSD derives its payment-group key from the USSD session; mobile has no USSD session. Should the mobile client generate a fresh random UUID (v4) per commit intent when the confirmation sheet first submits, keep that key with the frozen payload in memory/secure storage until the outcome is resolved so a repeated submit or a relaunch after a timeout sends the same key, reuse the existing `idempotencyKey` contract (one group key per split gift with deterministic child keys `<groupKey>:<n>`, one per pledge, one per subscription payment; identical replay returns the same record/reference, different payload with the same key is `409 idempotency_conflict`), and start a new key only when the member changes the payload or begins a new commit — with no server-issued key or prepare endpoint?

➡️ Yes — use client-generated UUID v4 keys per frozen commit, retained until the outcome is resolved, against the existing idempotency contract.

**Cost:** The client needs pending-commit bookkeeping, secure-storage persistence and reconciliation/conflict handling; a reliable UUID source must be confirmed in the pinned RN/Expo runtime; the server cannot distinguish an abandoned commit from a changed one, so the app must surface `409 idempotency_conflict` clearly; keeping the mechanism to one in-flight commit avoids building an offline queue.

---

❓ **Q6** - **Member-session transport and actor attribution**: The officer gateway (`/auth/*` + `/gateway/v1/*`) validates officer magic-link sessions, is CORS-scoped to the Pages origin, injects the API bearer and derives `X-Actor-Id` from the officer. Should the member session use the same in-process gateway pattern under a dedicated namespace — `/member-auth/*` for OTP request/verify/me/logout and `/member-gateway/v1/*` for member-app traffic — where the member gateway validates the member session, allows only an explicit allowlist of member-safe `/v1` routes, injects the API bearer server-side, discards any client `X-Actor-Id`, and derives `X-Actor-Id = member:<memberNo>` on every write (presbyter actions still authorised server-side by role facts) — rather than sharing `/auth/*` and `/gateway/v1/*` with officer sessions or exposing `/v1` directly to the app?

➡️ Yes — give member sessions their own `/member-auth/*` and `/member-gateway/v1/*` endpoints using the shared in-process rewrite helper, a member-route allowlist and the derived actor `member:<memberNo>`.

**Cost:** Adds new public auth routes, a second gateway namespace, route-allowlist maintenance and tests, separate CORS/rate-limit handling definitions and API-spec/security review; more code than reusing the officer endpoints, but it keeps officer and member trust boundaries separate and never puts the API bearer in the app.

---

❓ **Q7** - **Member-session lifetime, device labelling and portal revocation**: Should member sessions follow a consumer lifetime — 30 days idle with a 90-day absolute cap, sliding on use and re-authenticated by SMS OTP after expiry — rather than the officer 8-hour/12-hour shape; should each session record an automatic device label (platform, device model/name where available, app version); and should the officer portal's member record gain a `Sessions` panel listing each live session with its label and created/last-used time and allowing an authenticated officer to revoke one session or all sessions (audited), while the app's Sign out revokes the current session?

➡️ Yes — adopt 30-day idle / 90-day absolute member sessions, automatic device labels, and an audited portal `Sessions` panel with revoke-one and revoke-all, plus app Sign out.

**Cost:** A stolen or shared device keeps access for up to 30 idle days unless revoked, and a member idle beyond 30 days must re-enter an SMS OTP; device metadata adds storage, a privacy/data-safety disclosure and tests; the portal needs new session read/revoke endpoints and UI plus audit; V2 has no per-officer authorization, so any authenticated officer may revoke sessions.

---

❓ **Q8** - **Journey-state registry and numbered ACs before code**: The draft has no numbered ACs and names a journey-state registry as a pre-code deliverable. Should the mobile spec adopt numbered acceptance criteria (FR-MOB/AC-MOB per journey group) and a checked-in machine-readable journey-state registry — every USSD-derived and mobile-only state (loading, empty, error, offline, confirmation sheet, success, session-expired, deep-link landings, OTP, etc.) with state id, screen, mock-state id, AC id(s) and test id(s) — plus a completeness test asserting every journey state has a mock state, an AC and a test, with both documents produced before the mock round and gating the first mock build?

➡️ Yes — adopt numbered ACs and the journey-state registry as pre-code deliverables gating the mock round.

**Cost:** Upfront registry and AC authoring plus a spec re-review/re-approval cycle before mocks or code; every new state or screen must update the registry, ACs, mocks and tests; more structure than the USSD screen registry alone, with drift risk unless the completeness test is enforced.

---

❓ **Q9** - **`verify:mobile` chaining**: Should `verify:mobile` remain a standalone profile invoked by the required `mobile` CI check (and locally by whoever touches mobile), not chained into root `npm run verify` or `verify:fast`, while root `verify` stays backend/UI/docs and the required `mobile` and `mobile-e2e` checks carry mobile coverage?

➡️ Yes — keep `verify:mobile` standalone; root `verify` does not chain it.

**Cost:** A developer running `npm run verify` locally will not catch mobile failures and must run `npm run verify:mobile` explicitly; mobile breakage surfaces only in the mobile CI jobs; in exchange root verify does not require the Expo/web export/Playwright/Android toolchain for non-mobile changes.

---

❓ **Q10** - **Classifier triggers for mobile mock claims**: `scripts/ci/classify-lanes.mjs` currently treats every `documents/mock-claims/**` path as a UI-lane input, and `mockups/mobile/**` is not yet a lane input. Should the classifier be made file/path-specific so `documents/mock-claims/mobile.json` and `mockups/mobile/**` trigger the `mobile` lane (and `documents/mock-claims/mobile.json` does not force UI lanes), while `documents/mock-claims/ussd.json` and the desktop catalogues keep their current UI-lane behaviour, and shared inputs (`openapi.json`, package manifests, workflow files) continue to trigger both lanes?

➡️ Yes — make the classifier path-specific for the mobile catalogue and mocks so they select the mobile lane without forcing UI lanes.

**Cost:** Classifier code and tests change and need the owner's word before merge; future mock sets could be missed from the path lists; mixed PRs touching both catalogues still run both lanes; shared-input changes still run both.

**Facts to dispatch (not owner questions):**

- Current Expo SDK ↔ React Native pairing and that SDK's exact minimum Android API/iOS versions (UNVERIFIED) — needed at preflight for Q10's floor and native build/OTA classification.
- Push transport verification for the pinned Expo SDK: whether `expo-notifications` supports direct FCM/APNs device tokens on both platforms or requires the Expo Push Service; FCM HTTP v1 and APNs HTTP/2 credential/key requirements; token rotation and invalid-token response shapes; Android 13+ `POST_NOTIFICATIONS` and iOS permission/push-channel behaviour; payload limits.
- Data-processor terms, privacy/residency, free-tier/price and terms-change risk for Google FCM and Apple APNs (and Expo Push Service only if it were reconsidered); SMS/WhatsApp/push cost and reach economics in Ghana — UNVERIFIED.
- §16 gate evidence for every new mobile/push package (`expo-notifications`, `expo-device`, `expo-secure-store`, `expo-crypto`, Expo/RN suite and `openapi-typescript` Lane-B record): lockfile SPDX, subtree licences/dev flags, install scripts, no-import/no-artefact confinement lines and owner approval naming package, major line and workspace.
- Deep-link/acceptance-page feasibility: current `VERIFICATION_LINK_BASE` host and `/v#t=<token>` handling in a mobile browser or in-app browser; Universal Links/App Links feasibility (AASA/assetlinks on a project-controlled HTTPS domain) and Expo Router linking configuration.
- Maestro/emulator feasibility for the declared Android 8/API 26 floor on the CI runner: KVM/emulator image availability, Maestro version support and Expo debug-build support; if API 26 is unsupported, the lowest supported API level and the recorded reason Q16 requires.
- Store and provider-account setup not recorded in the files: Play closed testing, Apple TestFlight/developer account and signing, Firebase project and APNs key, push provider accounts.
- Repo preflight for implementation: confirm no existing member-session/push-token tables or member-auth routes exist; inspect `notification_deliveries`, `member_channel_blocks` and related check constraints/unique indexes before adding `push`; verify pending-commit and session secure-storage/UUID primitives available in the pinned RN/Expo runtime; verify Node/EAS CLI/Playwright compatibility for `verify:mobile` and CI timings.

## Owner answers — round 2 (2026-12-25)

Owner: "All yes." (followed by a question on real-time messaging and architecture/lint/test coverage — recorded below as open item 1/2).

| Q   | Answer | Settled decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Yes    | Event-notification push is a normal `push` delivery channel owned by the event-notifications fan-out pipeline (same templates, audience, skip precedence, pg-boss retry/DLQ, delivery log; inbox the system of record), **permitted-when-ready** not R1-committed; mutes/cadence/blocks as a delivery channel; `push` blockable in `member_channel_blocks` (30/90/365, app + portal; USSD block list stays email/WhatsApp/SMS); no guardian fallback, own devices only, `skipped/no_contact` when none; content-free nudge with deep link/id to the inbox message; direct FCM/APNs behind `PushSender` port (unconfigured = `channel_unconfigured`; 4xx invalid token → `provider_rejected` + revoke; 5xx retries via pg-boss; no receipts/webhooks); `expo-notifications` client-side only, no Expo Push Service relay; session-scoped device tokens with register/refresh/unregister on member-auth gateway, removed on sign-out/revocation; FCM/APNs recorded processors; production push off until provider terms and §16 Lane-A approval recorded; owning-spec Out-of-Scope/Deferred amended before push code. |
| Q2  | Yes    | Profile → Verify contact only initiates via the existing verification `issue` service (member gateway), shows masked destination + expiry, opens the acceptance-page link in system/in-app browser; no in-app verify-contact code entry; single completion surface unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Q3  | Yes    | R1 includes anonymous visitor giving (event → amount → offering(s) → visitor name + phone → confirmation; `visitorName` + `visitorPhone`, hashed server-side under `VISITOR_PHONE_PEPPER`, no member row, stub payment gate) and anonymous Activities browsing, via allowlisted unauthenticated app routes with their own rate limits; anonymous Attendance stays member-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Q4  | Yes    | All six V5 candidates deferred to `documents/backlog.md` (each its own spec; no R1 mocks/contracts/tests); R1 keeps only the V5 items already carried.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Q5  | Yes    | Client-generated UUID v4 commit key per frozen commit, retained in memory/secure storage until outcome resolved, reusing existing `idempotencyKey` contract; new key only on payload change or new commit; no server-issued key/prepare endpoint; one in-flight commit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Q6  | Yes    | Dedicated `/member-auth/*` (OTP request/verify/me/logout) and `/member-gateway/v1/*` using the shared in-process rewrite helper; member-safe `/v1` route allowlist; server-side API bearer; client `X-Actor-Id` discarded; actor `member:<memberNo>` on writes; presbyter authority still server-side role facts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Q7  | Yes    | Member sessions: 30-day idle / 90-day absolute, sliding, SMS OTP re-auth after expiry; automatic device labels (platform, device model/name, app version); portal member record `Sessions` panel with label, created/last-used, audited revoke-one and revoke-all; app Sign out revokes current session.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Q8  | Yes    | Numbered ACs (FR-MOB/AC-MOB per journey group) + checked-in machine-readable journey-state registry (state id, screen, mock-state id, AC id(s), test id(s)) + completeness test; both before the mock round and gating the first mock build.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Q9  | Yes    | `verify:mobile` stays standalone (invoked by required `mobile` check and locally); root `verify`/`verify:fast` do not chain it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Q10 | Yes    | Classifier path-specific: `documents/mock-claims/mobile.json` and `mockups/mobile/**` trigger the `mobile` lane without forcing UI lanes; `ussd.json` and desktop catalogues keep UI-lane behaviour; shared inputs trigger both lanes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

All ten answers are written into `documents/specs/member-registrations-mobile.md`. Open after round
2: numbered ACs + journey-state registry authoring, re-review, owner approval; and the real-time
messaging question and architecture/lint/test detail raised by the owner (not yet settled — see
"Open items after round 2" in the spec).

## Round 3 — seat: `grill-flash` (`cline-pass/cline-pass/deepseek-v4.1-flash-1214`), 2026-12-25

Raised by the owner after round 2: real-time messaging between connected pieces, and architecture / linters / tests / verification for the mobile direction.

❓ **Q1** - **Real-time live sync deferred out of Release 1**: The approved design is request/response over the member and officer gateways with TanStack Query invalidation/refetch, plus the event-notifications `push` content-free nudge (permitted-when-ready) as the only server-to-device wake-up. The repo has no SSE, WebSocket or `EventSource` path, `vercel.json` builds a single `@vercel/node` function from `src/index.ts`, `src/worker.ts` mounts no port, and inter-service work is pg-boss over Postgres. Should Release 1 therefore exclude real-time/live sync entirely — no SSE, WebSocket, `EventSource` or background polling timers in R1; all reads stay request/response, refreshed on app foreground/reconnect, pull-to-refresh and post-mutation invalidation; and live attendance/headcount collaboration, a live inbox badge while the app is open, live delegation or revocation notices, cross-device giving confirmation mirroring and portal↔app live sync are deferred to their own backlog spec, which must settle transport (SSE vs WebSocket vs adaptive polling vs push-only), long-lived connection authentication/revocation for member and officer sessions, fan-out scope, ordering/idempotency, hosting constraints (Vercel serverless vs the local worker) and battery/data economics in Ghana (**UNVERIFIED**)?

➡️ Yes — keep R1 request/response plus the permitted-when-ready push nudge only, and defer all real-time transport and live views to a dedicated later spec.

**Cost:** Presbyters at the same session may see stale headcounts or clock-ins until refresh or refocus; the inbox badge updates on foreground/resume or push tap, not instantly while open; portal↔app changes are not live-pushed (a revoked session is rejected on its next request); a later real-time spec carries the connection-auth, hosting, ordering and cost work; no SSE/WebSocket building now.

---

❓ **Q2** - **`mobile/` workspace layout and feature/presentational boundary**: Should `mobile` join the root workspaces with `app/` holding thin Expo Router route files (navigation shape settled in Q4) and `src/` holding `theme/`, `ui/` (token-first primitives), `api/` (generated `schema.d.ts`, typed gateway transport and query conventions), `auth/` (member session/OTP/device label), `features/<journey>/` (feature screens/dialogs, query hooks and form models), `copy/`, `e2e/` (Maestro flows and Playwright capture/verify) and `assets/`; with feature components allowed to fetch or own state, presentational primitives in `src/ui` taking props and callbacks only and forbidden by an ESLint `no-restricted-imports` override from importing `api`, `auth`, `features` or TanStack Query; extraction only at the second call site (AGENTS §15); no feature-to-feature imports except through shared modules; and `src/theme` porting the `ui/src/theme/brand.ts` ramps with mobile `brand.test.ts` copies guarding monotonicity and WCAG AA stops (70/80 and 90–110), root `mobile:*`/`verify:mobile` scripts and the manifest/lockfile landing together?

➡️ Yes — adopt that feature-first layout with thin routes, stateful features, presentational-only `src/ui` and the import-boundary lint.

**Cost:** More folders and lint-boundary maintenance than a flat tree; shared widgets must be promoted deliberately; the new workspace expands root install/lockfile handling (`scripts/deps.mjs`, CI installs); brand token data is copied and must be held to the portal by test or spec.

---

❓ **Q3** - **Token-first primitive inventory, error boundary and accessibility baseline**: Should the mobile theme apply Fluent 2 neutral/status/light-dark tokens and the three `ui/src/theme/brand.ts` ramps (`ocean`, `meadow`, `plum`) to a defined RN-core primitive inventory — Screen/AppBar shell, Text, Button, TextField with field error, Card/ListRow, Badge, Spinner/Skeleton, MessageBar/Banner (offline, error, session-expired), BottomSheet/Dialog (including the confirmation sheet), Stepper, Checkbox/Switch, segmented/chip selector, EmptyState and Divider — composed on `Pressable`, `TextInput`, `FlatList`/`SectionList`, `Modal`, `ActivityIndicator` and `Animated`, with no third-party UI kit and no copied Fluent fonts/icons in R1; should it also require a root error boundary whose fallback uses RN-core `Text`/`Pressable` and static token values (never the failed theme/provider tree), plus route-level reset, and an accessibility baseline of accessible roles/labels/hints, minimum 44pt/48dp tap targets, screen-reader ordering/grouping, dynamic-type support without truncating critical amounts or actions, AA contrast, no colour-only status and reduced-motion support?

➡️ Yes — adopt that primitive inventory and theme, the RN-core error-boundary fallback and the stated accessibility baseline.

**Cost:** Every control's focus, screen-reader and accessibility behaviour is built and tested in-house; the primitive surface and tests are a real maintenance load; accessibility and dynamic-type layout work may change baseline pixels; the app loses Fluent icon/font familiarity until the assets licence is recorded.

---

❓ **Q4** - **Expo Router graph, role guards and deep-link policy**: Should the route graph be Expo Router file routes with an `(auth)` group for OTP request/verify, a `(tabs)` group for Home/Give/Activities/Profile with nested journey screens, an unauthenticated route group for anonymous registration, visitor giving and anonymous Activities, a presbyter route group hidden unless server-returned role facts from `me` include presbyter authority (with the server still enforcing), and a modal/sheet route group for confirmation sheets; should deep links use the custom scheme `memberregistrations://` in R1 (Universal Links/App Links only once domain feasibility is verified), redirect unauthenticated links to OTP and resume the intended target after sign-in, send push nudges to an inbox-message route that fetches the rendered message after authentication (unknown messages showing a landing/not-found state, no content in the link), and open the Verify-contact acceptance page in the system browser via `Linking` (no in-app browser package in R1)?

➡️ Yes — adopt that route graph, server-role-gated presbyter group, custom-scheme deep links with post-OTP resume, authenticated inbox-message landing and system-browser handoff.

**Cost:** Route groups and guards add files and tests; a custom scheme alone cannot be opened from an ordinary SMS or email link until Universal Links/App Links are verified; resume targets need safe state handling and clearing on sign-out; browser handoff loses in-app back navigation; deep-link landing and missing-message states need their own mock states.

---

❓ **Q5** - **API types, forms and validation approach**: Should mobile commit TypeScript types generated from `openapi.json` by `openapi-typescript` at `mobile/src/api/schema.d.ts`, wrap `/member-auth/*` and `/member-gateway/v1/*` in a thin typed fetch client (no generated runtime client), and keep form validation in mobile-owned Zod schemas — using the existing `zod` package — type-checked against the generated request/response types (`z.ZodType<...>` or equivalent) rather than importing server `src/schemas/*` across workspaces; with validation on blur/submit and before the confirmation sheet, the server remaining authoritative and problem+json `code`/422/409 mapped to field and global errors using copy-map strings, and no new form library (React Hook Form, Formik) in R1?

➡️ Yes — generate wire types from OpenAPI, use thin typed transport, keep form validation in mobile-owned Zod schemas type-checked against generated types, and map server problem codes to copy-map errors.

**Cost:** Two schema layers (server Zod and mobile Zod) must be kept in step; compile-time checks catch shape drift but not semantic differences until contract tests run; manual form and error state adds boilerplate; `zod` in the mobile manifest and `openapi-typescript` still clear §16.

---

❓ **Q6** - **Client state storage, session cache and environment configuration**: Should the app use `expo-secure-store` for the member session credential, the pending commit key with its frozen payload, and push device-token metadata; clear all secure entries and `queryClient.clear()` on sign-out, session expiry or revocation; scope TanStack Query keys by member/session so no cross-session cache is reused; keep the query cache in memory only in R1 (no persistent query cache, SQLite or AsyncStorage; reads may be cached and labelled stale only within the app process, and an offline relaunch shows the offline state with writes disabled); wire `onlineManager` through NetInfo and `focusManager` through `AppState`, with foreground refetch, 30-second stale time and the UI's retry discipline (max two retries on 5xx only, no write retry); and configure `app.config.ts` with only public `EXPO_PUBLIC_GATEWAY_URL` (the origin for `/member-auth/*` and `/member-gateway/v1/*`) plus build/profile identifiers, never an API bearer, session secret or provider key in `EXPO_PUBLIC_*` or the bundle, with local `.env.local` ignored and staging/production EAS profiles separated?

➡️ Yes — use OS secure storage for secrets and commit state, an in-memory query cache only, session-scoped query keys with wipe on sign-out/revocation, NetInfo/AppState wiring and public-only environment configuration.

**Cost:** Every cold start re-fetches data (no offline cache yet) and a relaunch after timeout relies on the secure-stored commit key; secure storage adds native modules, device tests and a privacy disclosure; build-time environment values are baked into the bundle; query defaults may need per-journey tuning.

---

❓ **Q7** - **`mobile/` ESLint, Prettier and strict TypeScript configuration**: Should `mobile/eslint.config.js` mirror `ui/eslint.config.js` — `@eslint/js` recommended, `typescript-eslint` recommended, `eslint-plugin-react-hooks` flat recommended, `eslint-config-prettier`, explicit RN/Expo/test globals — with **no react-native ESLint plugin or `@react-native/eslint-config` in R1** (new lint plugins only through the §16 gate), a mobile `.prettierrc.json` matching root/ui options and a mobile `.prettierignore` for Expo build, generated and test artifacts; should root add `mobile` to workspaces, ignore `mobile/**` in root ESLint, exclude `mobile` from root `tsconfig.json`, ignore `mobile/` in root `.prettierignore` like `ui/`, and chain `npm --prefix mobile run format:check` from root `format:check` (the UI precedent) while root `lint`, `typecheck` and `test` stay unchanged and `verify:mobile` owns the full mobile gate; and should `mobile/tsconfig.json` extend the pinned Expo base with `strict: true`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noEmit`, `skipLibCheck: true` and typed routes enabled?

➡️ Yes — adopt that standalone mobile lint/format/TypeScript configuration reusing existing tooling with no new RN lint plugin in R1, and keep root `verify`'s mobile work to `format:check` only.

**Cost:** No RN-specific lint rules, so styling and prop pitfalls rest on TypeScript, RNTL and review; Expo's TS base may conflict with strict flags and needs preflight resolution; root `format:check` now parses mobile files; adding a RN lint plugin later requires §16 approval and config churn.

---

❓ **Q8** - **Test runners, backend acceptance matrix and member-gateway scoping**: Should the mobile workspace use `jest-expo` with React Native Testing Library (RNTL) for unit/component/journey-hook tests against a fake gateway fetch (no pixel assertions in Jest), while root Vitest remains the only runner for `tests/api`, `tests/queue` and `tests/meta`, with a contract-drift check (`openapi-typescript` regenerated from `openapi.json` and diffed against the committed `mobile/src/api/schema.d.ts`) run from `verify:mobile`; and should root `verify` require this backend acceptance matrix:

- `/member-auth/*`: OTP request/verify/me/logout; owned `member_contacts` phone/WhatsApp match only; single-use, short-lived, hashed OTP at rest; Postgres rate limits per phone and IP with no account enumeration; 30-day-idle/90-day-absolute sliding session, device label, logout/revocation, audited portal `Sessions` list/revoke-one/revoke-all.
- `/member-gateway/v1/*`: member bearer only; explicit allowlist only (unlisted route refused; anonymous routes allowlisted and rate-limited); server API bearer injected and never returned; client `X-Actor-Id` discarded and write actor `member:<memberNo>`; presbyter actions refused without server role facts; **every member-scoped path or body `memberNo` pinned to the session's own member and a mismatch refused**; personal-data responses `Cache-Control: no-store`.
- Idempotency: identical replay returns the same record/reference; same key with a different payload is `409 idempotency_conflict`; split group and child keys deterministic; commit-key persistence and timeout replay covered by RNTL.
- Push: `push` as an event-notifications channel with `channel_unconfigured` terminal, 4xx `provider_rejected` plus token revocation, 5xx retry via pg-boss, mute/block/cadence/skip precedence, no guardian fallback, content-free nudge payload, session-scoped token register/refresh/unregister and removal on sign-out/revocation.

➡️ Yes — adopt that runner split and require the full backend acceptance matrix, including the gateway's own-member scoping invariant, in root `verify`, with RNTL replay tests and contract-drift in `verify:mobile`.

**Cost:** The root suite and PGlite fixtures grow substantially; new member-auth/session/token tables need migrations, constraints and Tier 2 security review; own-member scoping needs path-template allowlist entries and an explicit shared-read exception list; two runners (Vitest and Jest) mean two configs; push tests need fake sender/queue wiring and careful provider-boundary tests.

---

❓ **Q9** - **`verify:mobile`, zero-tolerance Expo-web baseline and `mobile`/`mobile-e2e` CI shape**: Should standalone `npm run verify:mobile` run mobile `format:check`, lint, typecheck, tests, contract-drift, `expo export --platform web` and Playwright baseline verify; should mobile adopt capture and verify Playwright configs for the two signed viewports (360×740 and 390×844) with pinned locale/timezone/reduced-motion/deviceScaleFactor, animations disabled, **baselines captured and verified inside the pinned Playwright container `mcr.microsoft.com/playwright:v1.64.1-noble`** (tracking the root `playwright` devDependency), and a zero-tolerance compare (`maxDiffPixels: 0`) run in the required `mobile` check, with Expo-web Playwright staying baseline-only (journey behaviour in RNTL and Maestro); should `mobile-e2e` run one Maestro smoke flow on an Android debug build against a deterministic local fixture gateway (seeded member and presbyter, no production test hook) covering launch, OTP sign-in, inbox open, one presbyter-gated surface and the offline banner, on API 26 where the runner supports it or the lowest supported API level with the reason recorded; and should CI add `mobile` to the `changes` job outputs with a fail-safe `mobile=true` default before detection, create required `mobile` and `mobile-e2e` jobs always (no job-level `if`), keep `npm ci` unconditional, gate every heavy step on `needs.changes.outputs.mobile != 'false'`, add a no-op echo step when false, run the `mobile` job in the pinned Playwright container, and extend `scripts/ci/classify-lanes.mjs` (mobile paths, `mockups/mobile/**`, `documents/mock-claims/mobile.json`, `openapi.json`, shared inputs) plus the CI workflow meta-gating test?

➡️ Yes — adopt that standalone `verify:mobile`, container-pinned zero-tolerance Expo-web baseline pair, fixture-backed Maestro smoke and the two always-created mobile CI jobs with no-op heavy steps.

**Cost:** Local baseline recapture requires the pinned container (Docker) rather than a developer browser; any style, font or pixel change requires recapture and protected-catalogue re-record; zero-tolerance in Linux CI diverges from UI's local-only verify and depends on container font stability; Android emulator/Gradle/Maestro CI adds minutes and may not support API 26; the fixture gateway must track the real contract; two new required checks/ruleset entries and classifier edits need the owner's word.

---

❓ **Q10** - **Numbered ACs, journey-state registry, meta-tests and repo-guard coverage**: Should the mobile spec adopt globally numbered `FR-MOB-<n>` / `AC-MOB-<n>` with AC headings such as `### AC-MOB-<n>: **Given** … **When** … **Then** … (FR-MOB-<n>)` under `## Acceptance Criteria`, and a checked-in `documents/specs/mobile-journey-states.json` registry (state id, screen, mock-state-id, AC-MOB id(s), test id(s) as `<repo-relative path>::<title>`) authored with the ACs before the mock round; should `documents/mock-claims/mobile.json` use the existing catalogue schema plus `surface: "mobile"`, `viewport` and `capture` fields over `mockups/mobile/` images; should `scripts/round/mock-claims.mjs` `acIdOf`/`resolveAnchor` (currently matching only `AC-\d+[a-z]?`) be extended and tested to recognize `AC-MOB-\d+[a-z]?`; should meta-tests enforce the mobile catalogue (live PNG hash, one image per state, links in `documents/mock-links.md`), registry completeness (every registry state resolves to a mock state, at least one AC-MOB and at least one real test title; every mobile catalogue state is in the registry), and copy-map drift (shared mobile keys equal the USSD glossary's `full` form, mobile-only keys explicitly owned); and should `scripts/check-round.mjs` be extended for mobile so `mobile/**` source paths count as code (round doc required), set at least a Tier 1 floor (Tier 2 still follows `src/authn`, `src/schemas`, migrations and declared risk), mobile surface changes require a `## Mock sign-off` row resolving to a signed mobile catalogue state plus the `Mock coverage:` line, and `mobile/package.json` joins `MANIFEST_PATHS` so §16 introduction records are enforced, with `tests/meta/check-round.test.ts` cases?

➡️ Yes — adopt `FR-MOB-n`/`AC-MOB-n` plus `documents/specs/mobile-journey-states.json`, extend the mock-claims and check-round guards and meta-tests to mobile, and keep copy-map drift enforced.

**Cost:** AC and registry authoring plus guard edits land before any mock or code; `AC-MOB` support touches a shared guard and its tests; `check-round` changes tighten every mobile round (mock-sign-off row, manifest introduction record, tier floor); the registry must be updated with every new state or test or completeness fails; copy strings live twice and wording changes touch two specs/maps; mobile scripts, e2e and baseline paths need careful non-surface exceptions.

**Facts to dispatch (not owner questions):**

- Current Expo SDK ↔ React Native pairing, its React version (the repo has React 19.3.1; RN 0.84 carried React 19.2.3 in the research) and its exact minimum Android API/iOS versions against the Android 8/API 26 and iOS 16 floor — preflight; adopt and record any higher floor.
- Expo Router version, typed-routes behaviour and custom-scheme/Universal Link/App Link support for the pinned SDK; `Linking` and system-browser handoff; the current `VERIFICATION_LINK_BASE` host and `/v#t=<token>` handling in a mobile browser; whether a project-controlled HTTPS domain exists for AASA/assetlinks.
- Capability, native-module and licence/install-script evidence for the §16 gate on every mobile package: the Expo/RN suite, `expo-router`, `expo-secure-store`, `expo-crypto`, `expo-linking`, `expo-device`, `expo-application`, `expo-notifications`, `expo-updates`, `@react-native-community/netinfo`, `zod` in the mobile manifest, `jest-expo`, RNTL, `openapi-typescript` (Lane-B confinement lines, purpose and matrix), and whether any RN ESLint plugin would later be needed; confirm lockfile subtree licences and no install scripts.
- `jest-expo` + RNTL compatibility with the pinned RN/React/TypeScript pair: Jest/Babel transform, fake timers, React Test Renderer deprecation/peer requirements, and whether RNTL runs cleanly with the generated schema and Zod type checks.
- Playwright/Expo-web determinism: whether the pinned `mcr.microsoft.com/playwright:v1.64.1-noble` container can build/serve the Expo web export and has a stable system-font stack (no Fluent font assets), asset paths under the preview server, screenshot stability with animations disabled and reduced motion, and Node 24 compatibility inside the container.
- Maestro and Android API 26 feasibility on the GitHub-hosted runner: Android SDK/emulator image availability, KVM support, Gradle debug build of the Expo app without EAS credentials, Maestro version/Expo support, timing and whether API 26 is available; if not, the lowest supported API level and the recorded reason.
- Direct FCM/APNs capability with the pinned Expo SDK: whether `expo-notifications` yields direct device tokens on both platforms or requires the Expo relay, FCM HTTP v1 / APNs HTTP/2 credential needs, token rotation and invalid-token response shapes, Android 13+ and iOS permission behaviour, payload limits; Google/Apple processor terms and resident data; Ghana push/SMS/WhatsApp cost and reach (**UNVERIFIED**).
- Real-time facts if a later spec reopens it: Vercel function timeout/streaming/SSE/WebSocket support for the single `src/index.ts` function (**UNVERIFIED**), worker HTTP-hosting constraints, Ghana mobile-data/battery cost of polling/SSE/WebSocket (**UNVERIFIED**), and the repo confirmation that no SSE/WebSocket path exists today.
- Repo preflight for implementation: confirm no member-session, member-auth-route, device-token or member-gateway tables/routes exist; inspect `notification_deliveries`, `member_channel_blocks` and related check constraints/unique indexes before adding `push`; inspect migration/Drizzle conventions for member-session and token tables; verify `scripts/deps.mjs` and npm workspace hoisting with a new `mobile` workspace; check whether member gateway CORS needs an Expo-web preview/dev origin (native requests carry no `Origin`) and how `EXPO_PUBLIC_GATEWAY_URL` is injected at build time.
- Store, provider and signing setup not recorded in the files: Play closed testing, Apple TestFlight/developer account and signing, Firebase project and APNs key, EAS project/Update terms and CI credentials, plus the §16 approval bundle for all mobile packages and the owning-spec amendments before push code lands.

## Owner answers — round 3 (2026-12-25)

Owner: "Q5: agreed. Avoid database read conventions, keeping a separate write and read database, properly synced, to keep mobile+ussd responsive and real-time. All yes"

| Q   | Answer                       | Settled decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Yes                          | R1 excludes real-time/live sync (no SSE, WebSocket, EventSource, background polling timers); reads request/response, refreshed on foreground/reconnect, pull-to-refresh, post-mutation invalidation; push nudge is the only server-to-device wake-up; live views deferred to their own backlog spec.                                                                                                                                                                                                                                                       |
| Q2  | Yes                          | `mobile` joins root workspaces; `app/` thin Expo Router routes; `src/{theme,ui,api,auth,features/<journey>,copy,e2e,assets}`; feature components may fetch/own state; `src/ui` presentational-only with ESLint `no-restricted-imports` boundary; extraction at second call site; brand ramps ported with `brand.test.ts` guards; scripts + manifest/lockfile together.                                                                                                                                                                                     |
| Q3  | Yes                          | RN-core token-first primitive inventory (listed), no third-party UI kit, no copied Fluent fonts/icons in R1; root error boundary with RN-core/static-token fallback + route reset; accessibility baseline (roles/labels/hints, 44pt/48dp targets, screen-reader order, dynamic type, AA contrast, no colour-only status, reduced motion).                                                                                                                                                                                                                  |
| Q4  | Yes                          | Expo Router graph with `(auth)`, `(tabs)`, unauth group, server-role-gated presbyter group, modal/sheet group; custom scheme `memberregistrations://` in R1; unauthenticated deep links resume after OTP; push opens authenticated inbox-message route; Verify-contact acceptance page in system browser via `Linking`.                                                                                                                                                                                                                                    |
| Q5  | Agreed + **owner amendment** | Adopt OpenAPI-generated types, thin typed fetch client, mobile-owned Zod form schemas type-checked against generated types, server authoritative, problem+json mapping, no new form library. **Owner amendment:** "Avoid database read conventions, keeping a separate write and read database, properly synced, to keep mobile+ussd responsive and real-time" — recorded as an open architecture frontier (grill round 4): replication mechanism, freshness/lag, read-after-write consistency, query routing, fallback/failover, migrations, tests, cost. |
| Q6  | Yes                          | `expo-secure-store` for member session credential, pending commit key + frozen payload, push token metadata; clear secure entries + `queryClient.clear()` on sign-out/expiry/revocation; session-scoped query keys; in-memory query cache only; NetInfo/AppState wiring, foreground refetch, 30s stale time, max two 5xx retries, no write retry; `app.config.ts` public `EXPO_PUBLIC_GATEWAY_URL` only, no secrets, `.env.local` ignored, staging/production EAS profiles separated.                                                                      |
| Q7  | Yes                          | `mobile/eslint.config.js` mirroring `ui` (no RN lint plugin in R1); mobile `.prettierrc.json`/`.prettierignore`; root workspace + ignore/exclude wiring + `format:check` chain; `mobile/tsconfig.json` strict flags + typed routes.                                                                                                                                                                                                                                                                                                                        |
| Q8  | Yes                          | `jest-expo` + RNTL for mobile unit/component/journey-hook tests; root Vitest for tests/api/queue/meta; contract-drift in `verify:mobile`; root `verify` requires the backend acceptance matrix including own-member scoping on the member gateway, idempotency replays/409, push channel matrix.                                                                                                                                                                                                                                                           |
| Q9  | Yes                          | Standalone `verify:mobile` (format:check, lint, typecheck, tests, contract-drift, expo web export, Playwright baseline); Playwright container-pinned zero-tolerance baselines at 360×740 and 390×844; one Maestro smoke flow on API 26 or lowest supported with reason; two always-created CI jobs `mobile` + `mobile-e2e` with fail-safe `mobile=true` default and no-op heavy steps; classifier + CI meta-test extension.                                                                                                                                |
| Q10 | Yes                          | `FR-MOB-n`/`AC-MOB-n` + checked-in `documents/specs/mobile-journey-states.json` registry; mobile catalogue schema additions; `acIdOf`/`resolveAnchor` extended for `AC-MOB-\d+[a-z]?`; meta-tests for catalogue/registry/copy drift; `check-round.mjs` extended (mobile code paths, Tier 1 floor, mock sign-off, `mobile/package.json` in `MANIFEST_PATHS`) with tests.                                                                                                                                                                                    |

All eleven items (ten yes + the Q5 amendment) are written into
`documents/specs/member-registrations-mobile.md`. The Q5 amendment opens a new architecture frontier
(separate write and read databases) to be put to the `grill-flash` seat as round 4; the pre-code
ACs + journey-state registry and the spec re-review/owner approval remain.

**Owner correction (2026-12-25):** "Correction: avoid database read contention" — the Q5 amendment's
"read conventions" was a typo for **"read contention"**; the split's purpose is read-contention
relief. Corrected in the spec's wording; the round 4 text below is the seat's and keeps the original
quote with this correction noted beside it.

## Round 4 — seat: `grill-flash` (`cline-pass/cline-pass/deepseek-v4.1-flash-1214`), 2026-12-25

Frontier opened by the owner's round 3 Q5 amendment: "Avoid database read conventions, keeping a separate write and read database, properly synced, to keep mobile+ussd responsive and real-time."

❓ **Q1** - **Sync mechanism and topology**: Should "a separate write and read database, properly synced" mean a **provider-managed read-only replica of the single write primary** — a Neon read replica / secondary compute on the same Neon project and region, reached through a new optional `DATABASE_READ_URL` — with the write database (`DATABASE_URL`) remaining the only writable primary and the only database the migration runner ever touches? This rejects application-level dual writes, app-owned logical-replication publications/subscriptions, a separate hand-built read schema, an external cache (Redis etc.), and per-query "read conventions". The replica is provisioned and operated by the owner in Neon/Vercel, not by app code; when `DATABASE_READ_URL` is unset the app behaves exactly as today's single-database system. Since Neon is already the recorded production database, a read replica on the same project adds no new vendor or data processor; a different replica provider or cache would be a new §16 Lane-A and data-processor question.

➡️ Yes — adopt a managed read-only replica of the one write primary, selected by an optional `DATABASE_READ_URL`, with unset meaning single-database mode; no dual write, no app-managed replication, no cache, no read conventions.

**Cost:** Replica compute and connection cost (UNVERIFIED pricing), dependence on Neon's replica feature and its lag tooling, two connection pools per function instance, and a replica that is a read-scaling endpoint rather than an independent failover primary.

---

❓ **Q2** - **Environment configuration and boot behaviour**: Should `src/config/env.ts` gain an optional `DATABASE_READ_URL: z.string().url().optional()` validated like `DATABASE_URL`, with no development default and **never required** in production, so second `pg` pool and read handle are created only when it is set, and `src/index.ts` passes `writeDb` + `readDb` into `createApp` while `src/worker.ts` and pg-boss stay write-only on `DATABASE_URL`? A malformed `DATABASE_READ_URL` fails boot through the existing Zod schema, but a syntactically valid yet unreachable replica must **not** fail boot — it degrades to the write database at runtime (Q7). Production logs whether it is in `replica` or `single` read mode; `/health` keeps checking the write database for its 200/503 decision and adds the read database's state as non-fatal detail only. Preview deployments use their own branch replica or leave it unset — never the production read URL.

➡️ Yes — add optional `DATABASE_READ_URL` to the validated env schema, open a separate bounded read pool when set, keep the worker write-only, and keep `/health`'s pass/fail on the write database alone.

**Cost:** A new Vercel environment variable for Production (and Preview if used), two pools per warm function with their own `max`/timeout settings, one more config branch to test, and operator error (wrong or missing URL) surfaces as silent single-DB mode or degraded fallback rather than a boot failure.

---

❓ **Q3** - **Where the read/write boundary lives in code**: Should the split be explicit **at the port**: keep `Db` as the write/transaction seam unchanged, add a narrow `ReadDb` read handle (read `query` only — no `exec`, `transaction` or mutating ORM use) backed by the replica pool when configured or aliased to the write handle when unset, and wire `createApp`/services so **read-only repository methods take `ReadDb` and write/transaction methods take `Db`**, with the database itself enforcing read-only (replica endpoint/role) as the backstop? That means raw SQL in the attendance, occurrence and import engine keeps raw SQL and its write/transaction and correction paths stay on `Db`, while its **pure read methods** (e.g. attendance status/day/period, agenda/occurrence reads) accept `ReadDb`; there is no transparent query proxy, no SQL classifier and no ORM middleware deciding per query.

➡️ Yes — make routing a declared, typed port split (`ReadDb` for declared read methods, `Db` for writes and transactions), backed by a read-only database role, with no hidden query inspection or per-call convention.

**Cost:** Repository constructors, service signatures and mixed read/write repositories must be split method by method; `Db`-typed helpers need a type refactor; a misrouted write against the read pool fails loudly only because of the read-only backstop; generic code that today accepts one `Db` has to learn both handles.

---

❓ **Q4** - **Exactly which queries route to the read database**: Should the rule be a **closed read allowlist with a write default** — everything not declared read-only stays on the write database? Never on the read database: `/member-auth/*` OTP request/verify/me/logout, member-session lookup/sliding update/revoke and device-token register/unregister, the portal `Sessions` security reads, USSD nonce replay guard and rate-limit counters, all `ussd_sessions` create/load/touch/reset, idempotency key lookup/replay/commit checks, every mutation and every query inside `db.transaction`, the payment callback, write responses (confirmation references, payment status immediately after commit), and any read of a row the same request just changed. Eligible for the read database (only when `DATABASE_READ_URL` is set and healthy): the USSD menu's domain reads after identity, session and rate-limit have been resolved on the write database (offerings/events, my payments and giving summaries, attendance status/day/period, welfare eligible services, notifications inbox, profile), the member gateway's allowlisted GETs for those same domain views, anonymous Activities and offerings public reads, and portal GET list/detail/report reads other than session/security reads. Reports go to the read database.

➡️ Yes — route only the declared read allowlist (USSD/mobile domain reads, anonymous public reads, ordinary portal reads and reports) to the read database; keep auth, sessions, USSD session/nonce/rate-limit, idempotency, security views, writes and transactions on the write database.

**Cost:** The allowlist and its routing tests must be maintained as routes are added; a newly added read defaults to the write database unless someone declares it, so offload arrives only deliberately; other sessions can see within-budget stale data from the replica; portal reports now depend on replica freshness too.

---

❓ **Q5** - **Read-after-write consistency and per-session pin**: Should every write response come from the write database, and should the acting session be **pinned to the write database for reads until the lag budget has elapsed** — a server-side pin timestamp written on the acting member session row and on the USSD session row inside the same write transaction, read when the session is validated on the write database (which already happens on every request, so deciding the route costs no extra read)? That covers: OTP verify mints a session and the next request validates on write so it works immediately; a revoked or signed-out session is rejected on its next request regardless of replica lag; a confirmation reference or payment status refetch after commit stays on the write database while pinned; a repeated commit or idempotency check always hits the write database; a USSD headcount correction or clock-in is immediately visible to that USSD session's next presses. Cross-device reads by the same member are not pinned and may be stale within the budget; anonymous callers have no pin (their writes are confirmed by the write response; anonymous reads stay within the budget). No client-supplied stickiness token and no per-LSN wait is needed because the pin is server-side and per session.

➡️ Yes — write responses from the write database, per-session server-side write pin for the lag budget, always-write validation for sessions/revoke/idempotency, and no client stickiness or LSN waiting.

**Cost:** A small migration and write-side update for the pin on member and USSD session rows; the pin TTL slightly exceeds real lag; another device of the same member can briefly see within-budget stale data; monotonic reads are guaranteed only inside the pin window, not indefinitely.

---

❓ **Q6** - **Lag budget and stale-read UX**: Should the read database's freshness budget be **2 seconds** — reads route to the write database whenever measured replay lag exceeds 2 seconds or cannot be determined — with the write-pin window (Q5) set to that same budget plus a small margin, and should replica-backed reads inside the budget carry **no stale banner or "possibly out of date" label** (the existing offline stale label from round 2 stays as the only staleness label)? The lag check should use the provider's replay-lag signal or a small heartbeat/replay probe (exact Neon signal UNVERIFIED), evaluated on the read path/serverless invocation and reported in health/metrics. Confirmation references and payment status are never served from the replica at all, so a stale label has nothing to protect on money outcomes.

➡️ Yes — set a 2-second lag budget with fallback above it, keep the pin window equal to budget plus margin, and show no stale label for replica reads within budget.

**Cost:** 2 seconds is a proposal to validate against real Neon lag (UNVERIFIED); measuring lag may need a heartbeat table or provider metric plus a small probe per invocation; without a label a user cannot tell a within-budget stale read from a fresh one, and a quiet database makes replay-lag timestamps easy to misread unless the probe is designed carefully.

---

❓ **Q7** - **Fallback, failure behaviour and failover**: Should the app fall back to the write database rather than fail whenever the read database is unconfigured (dev, tests, PGlite, Compose), unreachable, slower than a bounded read timeout (for example ~500 ms connect / ~1 s query), or over the lag budget — with a short degraded cool-down (for example ~15 s) before probing the replica again, and a log/metric line per fallback? `/health` must stay 200 while the write database answers and only report the replica as degraded detail; a **down write database is still a 503 `database_unavailable` today** — there is no replica-only read mode when the primary is down, because session validation, OTP, rate limits and every write need the primary. Replica promotion or failover is not automatic: disaster recovery remains Neon PITR per `release-cutover.md`; if the replica is deleted or misbehaving, the owner unsets `DATABASE_READ_URL` and redeploys to single-database mode.

➡️ Yes — make the write database the universal fallback on missing, failing, slow or lagging replica, keep `/health` pass/fail on the primary only, and keep replica failover manual (unset the variable or restore via Neon).

**Cost:** Fallback moves read load onto the primary exactly when the replica is unhealthy; the replica-timeout path adds latency until cool-down; a cool-down period serves everything from the primary longer than strictly necessary; there is no read-only survivability if the primary fails.

---

❓ **Q8** - **Does the split change the "real-time" stance**: Should this round settle explicitly that the read/write split is **read latency, offload and freshness within the lag budget plus read-your-own-writes** only, and that round 3 Q1 stands unchanged — no SSE, no WebSocket, no `EventSource`, no background polling timers in Release 1; "responsive and real-time" in the Q5 amendment means fast, fresh-within-budget request/response reads, not live subscription? Live attendance/headcount collaboration, live inbox badges, live revocation notices, cross-device giving mirroring and portal↔app live sync remain deferred to their own backlog spec, which must still settle transport, connection auth, fan-out and Ghana data economics.

➡️ Yes — the split changes read freshness and load, not transport; round 3 Q1's no-real-time-transport decision stands.

**Cost:** Changes made on one device still appear on another only after refresh, refocus or push-tap; live views stay absent in R1; a later live spec will have to re-check routing and pin rules for streamed data.

---

❓ **Q9** - **Migrations, schema compatibility and deploy ordering**: Should migrations keep running **only against the write database** through the existing tracked runner (`npm run db:migrate`), with the replica never migrated directly and always read-only; the deploy order be migrate primary → wait/verify the replica has caught up to the same schema (`schema_migrations` max version and lag within budget) → deploy code expecting the new schema; migrations follow an expand/contract discipline (additive changes first, old readers tolerate the old shape during the replication window, destructive drops only after all readers and code have moved); and the app treat a replica whose schema version is behind as unavailable for reads (fall back to the write database, log/alert) rather than applying anything itself? The existing Drizzle-versus-SQL drift check and forward-only, no-down-migration rules stay as they are.

➡️ Yes — migrate the primary only, verify replica schema catch-up before deploying code, require expand/contract migration compatibility, and fall back to the write database if the replica ledger is behind.

**Cost:** An extra deploy-verification step and runbook choreography; every migration must obey expand/contract or it breaks readers during the replication window; a schema-version probe on cold start/health adds a query; replica schema lag delays a deploy rather than letting it proceed.

---

❓ **Q10** - **Tests, smoke and monitoring**: Should PGlite tests keep one embedded database with `readDb` aliased to the write handle so every existing suite is behaviourally unchanged; and should the new guarantees be tested with an injected spy/second `Db` asserting that every allowlisted read path hits the read handle while OTP, sessions, revoke, nonces, rate limits, idempotency, writes and transactions never do, plus tests that a throwing/timing-out read handle and an over-budget lag reading fall back to the write handle and that unset `DATABASE_READ_URL` never calls it? CI keeps no streaming replica (existing pooled `pg` scratch suites stay single-database); a staging/manual replication smoke step against the Neon replica measures real lag and exercises a write-then-refetch flow, with the result and runbook recorded; the migration-ordering guard has its own test; and monitoring/alerts cover replica errors, fallback count and lag above budget with thresholds and a paged owner recorded in the runbook. Should the failover drill be "disable the replica, confirm the smoke passes via fallback, then unset the variable"?

➡️ Yes — keep PGlite single-database, add spy/fake read-handle routing, fallback and migration-guard tests, add a staging replication smoke and a disable-replica fallback drill, and record lag/fallback monitoring and alert ownership.

**Cost:** Spy and fake tests prove wiring, not real replication; the real-replication check is manual/staging and can drift; `createApp` and test helpers gain a second handle seam; monitoring/alert plumbing depends on Neon/Vercel telemetry availability (UNVERIFIED) and on naming an alerting owner.

---

❓ **Q11** - **Local Docker, CI and dependency footprint**: Should Compose keep a single Postgres 18 service with `DATABASE_READ_URL` unset — no streaming-replica container in R1, since local testing exercises routing with the fake handle and a same-host replica would not prove provider replication — and should CI lanes stay unchanged with no new package (the app uses the existing `pg` pool for the read handle; Neon owns replication and failover)? A local replica service can be a backlog item only if routing needs live exercise locally.

➡️ Yes — leave local Compose and CI single-database with the read variable unset, add no new dependency, and defer any local replica container to backlog.

**Cost:** Developers and CI never run against a live replica, so replication lag, readonly enforcement and provider sync problems are first seen in staging/production; debugging routing locally relies on injected fakes; the `pg` read pool and its timeouts must be trusted without a local replica.

---

❓ **Q12** - **Cost, hosting, residency and §16 status**: Should the owner provision the replica in the same Neon project/region through Neon/Vercel and set `DATABASE_READ_URL` in Vercel Production (pooled replica connection string, separate small pool `max`, same region as the primary — primary region UNVERIFIED; `vercel.json` pins the function to `fra1`), treat the replica as an ongoing paid resource whose cost is accepted only when the owner enables the variable (unset = zero incremental cost), and record that the replica uses the **same Neon data processor, terms and residency as the primary** so no new §16 package approval or data-processor registration is triggered — while any other replica/cache provider would first need a §16 Lane-A gate and a data-processor decision? The runbooks gain the operational steps: enable replica, verify lag, disable via unset variable, recreate, restore via Neon PITR, and alert ownership.

➡️ Yes — same-project Neon replica provisioned by the owner, same region and same processor (no new §16/data-processor gate), production-only variable enablement with unset as the zero-cost default, and runbook entries for enable/disable/restore.

**Cost:** Ongoing replica compute cost (UNVERIFIED amount; a second compute may not scale to zero like the primary), Vercel env-var management and redeploy to toggle, two pools' connection budget against Neon limits, and an unlisted-provider replica would add a significant §16/data-processor gate before it could be used.

---

❓ **Q13** - **Spec amendment, tier and rollout**: Should this round amend `documents/specs/member-registrations-api.md` (Database and access-layer rows, `Db`/`ReadDb` seam, Deployment and environment names, a read-freshness NFR, Testing Decisions, project layout, changelog) and settle the read/write bullet and open item 1 in `documents/specs/member-registrations-mobile.md` (with round 3 Q1's real-time exclusion still standing), and should the implementation be **Tier 2** — cross-cutting, multi-file, touching session/auth-adjacent paths and hosting — with spec review by `reviewer-pro` and owner approval before any code, implemented in two steps: step 1 ships the optional `ReadDb`/`DATABASE_READ_URL` support with the variable unset (behaviour unchanged), step 2 provisions the replica and sets the variable? No wire contract changes; AGENTS §12 stays the governing rule (the `Db`/`ReadDb` pair remains the seam), with any protected-document clarification taken through `protected-writer` and the reviewer record; no §16 introduction unless a new package or provider enters.

➡️ Yes — amend the API and mobile specs, run Tier 2 rounds with the spec re-review and owner approval, ship the code with the variable unset first and enable the replica second, and keep AGENTS §12's seam rule intact.

**Cost:** A spec amendment, re-review and approval cycle before code; two deployment steps and a production toggle; Tier 2 round docs/reviews and guard updates for a cross-cutting change; any AGENTS clarification carries the protected-document review overhead.

---

**Facts to dispatch (not owner questions; UNVERIFIED until a named source or the environment answers):**

- Neon read-replica capability for this project: whether the current Neon plan (via Vercel Marketplace) offers read replicas/secondary computes, how many, whether they are same-project/same-branch and same-region as the primary, whether the replica endpoint is read-only by construction, and pooled vs direct connection strings and connection limits for a replica.
- Neon replica pricing/billing (compute-hours, scale-to-zero behaviour, data transfer) for this low-traffic Ghana register, and whether the Vercel Marketplace integration bills the replica separately; the cost of keeping a replica running versus leaving `DATABASE_READ_URL` unset.
- Neon replication-lag signal: what metric/API exists (`pg_last_xact_replay_timestamp`, provider-reported lag, branch freshness), its accuracy under quiet write traffic, typical p95/p99 lag in the project's region, and whether a heartbeat table is needed for the 2-second budget.
- Current production facts not in the files: actual Neon project region vs Vercel `fra1`; Vercel plan env-var/secrets limits; whether production `DATABASE_URL` is the pooled endpoint; whether any preview database branch exists; whether a read-replica env var name already exists in Vercel (names only, never values) and whether the project currently has a replica enabled.
- Neon data-processing terms/residency for a same-project replica and confirmation that adding a replica on the same project changes no processor, subprocessor or region record (and what data-residency statement the runbook should carry).
- Migration/DDL replication behaviour on the chosen Neon replica: whether schema DDL and the `schema_migrations` ledger replicate automatically, how quickly, and whether a separate read-only role or connection string is recommended.
- Vercel serverless runtime behaviour with a second `pg` pool: cold-start pool reuse, per-function connection budget, whether `/health` or per-invocation lag probes make extra primary connections, and how Preview deployments should point at a branch replica or leave the variable unset.
- Metrics/alerting destinations available today (Vercel function logs/metrics, Neon notifications; `release-cutover.md` still has `<pending — owner input>` as alerting owner) for lag, fallback count and replica-error alerts.
- Whether the existing `pg` dependency covers the read pool and timeout settings with no new package (so §16 is not triggered), and whether AGENTS §12's wording needs only a clarifying mention of `ReadDb` under the existing seam.
- Local-development feasibility and cost of an optional streaming replica in Compose (Postgres 18.6-alpine base backup/WAL receiver) for the Q11 backlog, and whether any staging environment exists now for the manual replication smoke.

## Owner answers — round 4 (2026-12-25)

Owner: "Q1: agreed. can read replica run on the cheapest no-sql db out there (smiling). weigh the options with a flattened fields. Q9: does this not make a good case for no-sql, as against read on rdbms. all other yes"

| Q   | Answer                        | Settled decision                                                                                                                                                                                                                                                                                                                                             |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1  | Agreed, with an open question | Managed read-only replica of the single write primary via optional `DATABASE_READ_URL` (unset = single-DB mode; no dual write/app replication/cache/per-query conventions). **Owner question carries into round 5:** can the read replica run on the cheapest NoSQL database with flattened fields? Weigh options.                                           |
| Q2  | Yes                           | Optional `DATABASE_READ_URL` in env schema (never required); bounded read pool when set; worker/pg-boss write-only; malformed fails boot, unreachable degrades at runtime; log replica/single mode; `/health` pass/fail on write DB; previews never use the production read URL.                                                                             |
| Q3  | Yes                           | Typed port split: `Db` write/transaction seam unchanged; narrow `ReadDb` (read query only) for declared read-only repo methods; database read-only role as backstop; no query proxy/SQL classifier/ORM middleware; raw-SQL engine pure reads take `ReadDb`.                                                                                                  |
| Q4  | Yes                           | Closed read allowlist with write default: auth/sessions/device tokens/security reads/USSD nonces+rate limits+session rows/idempotency/writes/transactions/payment callback/write responses/read-after-write stay on write DB; USSD+mobile domain reads, anonymous public reads, ordinary portal reads and reports eligible for read DB when set and healthy. |
| Q5  | Yes                           | Write responses from write DB; server-side per-session write pin (member session + USSD session rows, written in the same transaction) for the lag budget; always-write validation for sessions/revoke/idempotency; no client stickiness or LSN wait; cross-device and anonymous reads unpinned.                                                             |
| Q6  | Yes                           | 2-second lag budget, route to write DB above/unknown; pin window budget + margin; no stale label within budget (offline stale label stays the only one).                                                                                                                                                                                                     |
| Q7  | Yes                           | Write DB universal fallback on unconfigured/unreachable/slow/over-budget replica, ~15 s degraded cool-down, log/metric per fallback; `/health` 200 while write DB answers; down write DB still 503 `database_unavailable`; replica failover manual (unset var or Neon PITR).                                                                                 |
| Q8  | Yes                           | Split = read latency/offload/freshness-within-budget + read-your-own-writes only; round 3 Q1 no-real-time-transport stands.                                                                                                                                                                                                                                  |
| Q9  | Yes, with an open question    | Migrate write DB only; deploy order migrate → verify replica schema catch-up + lag → deploy code; expand/contract migrations; replica schema behind = unavailable for reads + fallback; drift check unchanged. **Owner question carries into round 5:** does this migration coupling make a good case for NoSQL as against reading from an RDBMS replica?    |
| Q10 | Yes                           | PGlite single DB with `readDb` aliased to write; spy/fake read-handle routing, fallback and migration-guard tests; CI no streaming replica; staging/manual replication smoke; monitoring/alerts (replica errors, fallback count, lag > budget) with paged owner in runbook; disable-replica failover drill.                                                  |
| Q11 | Yes                           | Compose and CI stay single-DB with `DATABASE_READ_URL` unset; no new package; local replica container backlog only.                                                                                                                                                                                                                                          |
| Q12 | Yes                           | Owner provisions same-project/region Neon replica; sets `DATABASE_READ_URL` in Vercel Production (pooled, small pool max); unset = zero incremental cost; same Neon processor/terms/residency → no new §16/data-processor gate; other provider/cache needs §16 Lane-A + data-processor decision; runbook steps.                                              |
| Q13 | Yes                           | Amend `member-registrations-api.md` and the mobile spec; Tier 2; step 1 ships optional `ReadDb`/`DATABASE_READ_URL` with variable unset; step 2 provisions replica and sets it; AGENTS §12 seam intact.                                                                                                                                                      |

All answers are written into `documents/specs/member-registrations-mobile.md`. Open: round 5 on
the owner's Q1/Q9 NoSQL read-store questions (cheap NoSQL with flattened fields vs RDBMS replica;
migration coupling as a NoSQL argument), then the pre-code ACs + journey-state registry and spec
re-review/owner approval.

## Round 5 — seat: `grill-flash` (`cline-pass/cline-pass/deepseek-v4.1-flash-1214`), 2026-12-25

Owner round 4 Q1/Q9 questions: cheapest NoSQL read replica with flattened fields, and whether migration coupling makes the case for NoSQL over an RDBMS read replica.

❓ **Q1** - **R1 decision: keep the Neon read-replica baseline and defer any NoSQL read store**: There is no recorded provider-managed path that makes a NoSQL database a read replica of the Postgres write primary; a NoSQL read store would be a second derived system with its own sync pipeline, document shapes, versioning, backfill, purge propagation, backup/monitoring, DPA and §16 gate. The settled Neon same-project read replica via optional `DATABASE_READ_URL` already gives provider-managed replication, the same schema and repositories, the existing `pg` pool, and the same data processor/terms/residency with no application sync code. Also, a USSD frame still reads rate limits, owned-member identity and the `ussd_sessions` row on the write database, and every member-session check, revoke, OTP, idempotency check and write stays on the write database; either read option only offloads the domain-view reads. Should R1 keep the Neon read replica and treat a NoSQL read store as a later, measured optimisation rather than an R1 dependency?

➡️ Yes — keep the Neon read replica as the R1 baseline; do not build or provision a NoSQL read store in R1.

**Cost:** The owner still pays the unknown Neon replica compute cost once `DATABASE_READ_URL` is set, and the only offload in R1 is the declared read allowlist; no flattened-document optimisation ships now; if Neon's replica capability or price disappoints, the fallback is single-database mode until another provider clears the §16/data-processor gate.

---

❓ **Q2** - **"Cheapest" means total cost of ownership, and the candidate families ranked**: "Cheapest" should mean total cost over a 12-month horizon — provider bill (compute, reads/writes, storage, egress) plus engineer-days to build and operate sync/flattening plus the §16, DPA and residency review cost and incident risk — not the lowest sticker price or a free tier. Prices and capabilities below are **UNVERIFIED**. The function runs in `fra1` and users are in Ghana; a store outside a nearby region adds wide-area round trips on every read and may fail residency. No candidate supplies member/officer authentication: session and revoke checks stay on Postgres and the app never talks to the store directly; provider credentials/IAM are new server-side secrets. Candidate families:

| Option                                                                  | Query fit for flattened docs                                                                                        | Cost shape (UNVERIFIED)                             | Latency/region from `fra1` (UNVERIFIED)                       | Consistency                                                                  | Ops/auth/lock-in                                      | §16 + data processor                              | R1 verdict                                          |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------- |
| **Neon same-project read replica** (settled baseline)                   | Existing SQL, joins and aggregates; flattened shapes can later be SQL views/JSONB on the same replica               | Replica compute; zero incremental when unset        | Same region as primary (primary region UNVERIFIED)            | Streaming replication; 2s lag budget + per-session pin                       | Provider-managed; existing `pg`; no sync code         | Same processor/terms/residency; no new gate       | **Keep for R1**                                     |
| **Flattened read tables/JSONB on Neon** (no new vendor)                 | Domain-shaped JSON/tables queried in SQL; keeps joins and one dialect                                               | Extra compute/storage on Neon                       | Same region                                                   | Same replication lag; versioned projection                                   | Migration + write amplification; existing `pg`        | Same processor; no new gate                       | First optimisation if query shape is the bottleneck |
| **Managed document stores** (Firestore, MongoDB Atlas, Couchbase-style) | Natural per-member nested docs and secondary indexes; multi-document/report queries need design                     | Per-read/write + storage; free/low tiers UNVERIFIED | Regional EU options may exist; latency from `fra1` UNVERIFIED | Usually strong per document; multi-doc transactions need care; projector lag | New SDK/driver, indexes, backups, DPA; vendor lock-in | New vendor → §16 Lane-A + data-processor decision | Defer/reject now                                    |
| **Key-value / wide-column** (Cloudflare KV, Upstash Redis, DynamoDB)    | Key lookup only; lists, filters, search and aggregates need extra indexes or scans                                  | Free tiers/usage pricing UNVERIFIED                 | Edge/regional choices UNVERIFIED; KV replication is eventual  | Eventual or single-key consistency depends on product                        | New credentials/IAM, limits, lock-in; no app auth     | New vendor → §16 Lane-A + DPA                     | Reject for R1                                       |
| **Edge/serverless SQL** (Cloudflare D1, Turso/libSQL, Supabase)         | SQL, but a different engine/dialect from Postgres; SQLite or Supabase Postgres means a second schema/migration path | Usage/free tiers UNVERIFIED                         | Edge placement or regional; read-replica lag UNVERIFIED       | Engine-dependent; edge replicas usually eventual                             | New driver/package, schema translation, DPA           | New vendor → §16 Lane-A + DPA                     | Reject for R1                                       |
| **SaaS tables/spreadsheets** (Airtable-like)                            | Low-code tables/views; weak fit for relational counts, transactions and PII controls                                | Per-seat/base pricing UNVERIFIED                    | API latency/regions UNVERIFIED                                | Weak/API-limited                                                             | Rate/row limits, no app auth, high PII exposure       | New vendor → §16 Lane-A + DPA; likely unsuitable  | Reject                                              |

➡️ Yes — define "cheapest" as total cost of ownership, rank the Neon replica first for R1, and name flattened tables/JSONB on Neon as the first fallback if flattened read shapes are ever needed; reject external NoSQL/serverless-SQL/SaaS read stores for R1 unless a measured trigger reopens the decision.

**Cost:** The comparison cannot commit to exact provider prices, so the owner accepts an unknown replica bill instead of an unknown free-tier/build bill; a potentially cheaper NoSQL offer is not pursued now; the ranking must be re-probed if prices, regions or free tiers change.

---

❓ **Q3** - **Sync mechanism if a derived read store is ever built: transactional outbox plus idempotent projector, never dual-write**: Write-through in the same request/transaction cannot be atomic across Postgres and an external store — a partial failure leaves one side committed and the other missing, unacceptable for money and personal-data reads. A transactional outbox writes the outbox row in the same Postgres transaction as the domain write; a worker/job projects each entry idempotently by document key and source version/watermark, retries through pg-boss/DLQ, ignores older versions for ordering, writes tombstones for ends/archives/purge and supports a full idempotent rebuild/backfill from Postgres as the source of truth. CDC/logical replication carries row changes rather than flattened domain documents and still needs a projector; app-owned replication slots/connectors add permissions and schema coupling. No provider-native Neon-to-NoSQL path is recorded. Scheduled full rebuilds are too slow and stale for a 2-second budget and serve as repair, not primary sync. Note the repo's long-lived worker is the local Compose process; `vercel.json` has one `@vercel/node` function and no cron, so an outbox projector would need hosted execution settled. If a store is ever built, should it use only outbox + idempotent projector, with dual-write and app-owned CDC rejected?

➡️ Yes — no sync pipeline in R1; if ever reopened, use a same-transaction outbox plus an idempotent, version-aware projector with tombstones, DLQ, rebuild/backfill and purge handling, never dual-write or app-owned CDC.

**Cost:** An outbox migration, projector code, worker/scheduler hosting, lag/DLQ monitoring, rebuild and purge drills; none of that build is incurred while NoSQL remains deferred.

---

❓ **Q4** - **Flattened field design if ever built: member-scoped and event/date documents only; portal lists, reports, money outcomes and security stay on Postgres**: The member-scoped USSD/mobile shapes that could flatten are the current event and offerings with terms/exceptions, activities day/week/next, payments summary (week/quarter/year totals, last paid gift, top three events), pending pledges, attendance status/day/period, welfare eligible products plus my services and dependents, notification settings/mutes/blocks, notification inbox, and profile. They fit per-member documents (`member:{id}` with versioned sections) plus per-event/date documents (`event:{id}:{date}`) for shared offerings and activities; an unbounded inbox or attendance history should stay separate keyed/pageable documents rather than one growing document. Portal member list/search/paging, member detail aggregates, attendance denominators, shepherding reports and other cross-member filtering/sorting/aggregation stay relational: the API spec already records that a document store turns "2 of 5" attendance into application-side aggregation over unbounded arrays. Every document is derived and disposable: money totals are display summaries only, contributions/pledges/payment groups remain append-only source records, and payment status, confirmation references and idempotency always read the write database. Documents carry `projectionVersion`, `asOf`, a source watermark, UTC dates and minor-unit currency; no raw phone is copied, personal-data responses keep `Cache-Control: no-store`, and member purge must delete/rebuild affected documents. Should these rules bound any future flattened store rather than allow document copies of reports or money state?

➡️ Yes — if ever built, flatten only member-scoped and event/date read shapes as versioned derived documents; keep portal search/reports, security checks and money outcomes on Postgres, with no raw phone and purge-aware rebuilds.

**Cost:** Duplicated personal data and erasure propagation, document-size and pagination constraints, schema-version/backfill maintenance, loss of ad-hoc SQL joins, and totals that may be stale within the lag budget; no such duplication or cost is incurred in R1.

---

❓ **Q5** - **Consistency and routing with a derived store: keep the per-session pin, 2-second budget, allowlist and write-DB fallback, adding a projection-version and watermark check**: The settled rules are store-agnostic and should not be replaced: server-side session validation stays on the write database; sessions, revoke, OTP, device tokens, security reads, USSD nonces, rate limits, `ussd_sessions`, idempotency, payment callbacks, write responses and any row the request just changed stay on the write database; a member/USSD session remains pinned to the write database for the lag budget, giving read-your-own-writes; cross-device and anonymous reads are unpinned; no stale label appears within budget. If a derived store is ever introduced, a read may use it only when the document's `projectionVersion` matches the deployed code, the projector watermark is within 2 seconds and the store is reachable within the bounded timeout; otherwise it falls back to the write database, with the same degraded cool-down and log/metric. The measured lag signal changes from replica replay lag to projector lag/watermark; the freshness rule itself does not change, and no client stickiness is added. Should those settled rules remain in force unchanged, with only the version/watermark check added for any future store?

➡️ Yes — retain the round 4 pin, budget, allowlist and fallback rules exactly; add a projection-version and source-watermark gate only if a derived store is ever built.

**Cost:** A future store adds a version bump/backfill on every document-shape change and more telemetry to reconcile; fallback still moves load to the write database; none of this additional machinery exists in R1.

---

❓ **Q6** - **Owner Q9 answer: migration/schema coupling does not make the case for NoSQL**: No — the projection layer carries the same compatibility problem, and usually more of it. With the RDBMS replica, the schema moves with replication and round 4 Q9 only requires migrator-primary → verify replica schema ledger and lag → deploy code, with expand/contract migrations; AGENTS §5 and forward-only, no-down migrations already require additive-first discipline. With a NoSQL store, every change to a flattened document still needs a document version, overlapping old/new reader support, backfill/rebuild and a tested rebuild path; CDC copies columns but does not remove the need to transform and re-project a changed domain shape, and a schema-free store is not version-free. A second SQL engine (D1/Turso/Supabase) adds a second migration ledger on top. Should round 4 Q9 stay settled as written and NoSQL be rejected as a fix for migration coupling?

➡️ Yes — keep expand/contract, migrator-primary and replica schema catch-up as settled; migration coupling is not a reason to adopt NoSQL, and any future projector would add its own versioning and backfill work rather than remove it.

**Cost:** The deploy-verification step, additive-first migration discipline and lag/schema guard remain; a future projection store would carry an additional versioning/backfill burden on top.

---

❓ **Q7** - **§16, data-processor and residency: staying on Neon is the cheaper gate in money and process**: No new vendor is approved today; Neon via Vercel Marketplace is the only recorded production database (FCM/APNs are recorded only for the permitted-when-ready push channel). Any new read-store provider — even called by plain `fetch` with no npm package — is a server-side third-party service and triggers the §16 data-processor question: terms, DPA/subprocessors, region/residency, retention, erasure, security and breach terms, plus the owner's approval; a driver/SDK package would also need full Lane-A evidence (feature list with critical tags, weighted candidate scores including the Neon-replica and in-house engineer-day options, generated licence evidence against `documents/agents/licence-allowlist.json`, explicit owner approval naming package, major line and workspace, and manifest + lockfile in one commit). Staying on Neon uses the same processor, terms and residency as the primary, the existing `pg` package and no new gate. Should the repo therefore refuse any new read-store vendor in R1 and require a completed §16 Lane-A record plus data-processor/residency decision before any future provider is even trialled?

➡️ Yes — keep the read path on Neon's processor; a new read-store provider needs the full §16 Lane-A gate and a signed data-processor/residency decision before any code, trial or provisioning.

**Cost:** The repo remains exposed to Neon's replica price and feature limits; no cheaper NoSQL bill can be chased without a costly compliance and review cycle; the owner accepts the DPA/residency oversight and the unknown replica price.

---

❓ **Q8** - **Operations, tests and local workflow: no new store in R1; any later store needs fake adapters, staging lag smoke, rebuild/purge drills and cost alerts**: In R1 PGlite stays one embedded database with `readDb` aliased to the write handle; spy/fake routing tests and the disable-replica fallback drill cover wiring; Compose stays a single Postgres 18 service and CI stays unchanged. If a derived store is ever added: a fake `ReadStore`/projection adapter and document-shape contract tests for PGlite and CI; a staging smoke that measures real projector lag and a write-then-refetch flow; rebuild/backfill and purge drills; disable-store fallback drill; monitoring for projector lag, outbox backlog/DLQ, version mismatch and fallback count; a billing/cost alert with an owner-named cap; backup remains Postgres PITR (documents are disposable and re-projectable, never the system of record); document keys embed the projection version. The developer workflow and local Compose gain nothing new in R1; an optional local provider container is backlog only, with the fake adapter for routine work. Should R1 keep the local/CI/test footprint unchanged and make those drills and alerts a precondition for any future store?

➡️ Yes — no new local service, dependency or CI job in R1; a future store ships only with fake/contract tests, real-lag staging smoke, rebuild and purge drills, monitoring and cost alerts.

**Cost:** Fake tests prove wiring rather than provider behaviour; a future store would add manual staging work, runbooks, on-call load and possibly an optional Compose profile; none of that is paid in R1.

---

❓ **Q9** - **Rollout and reopening triggers: keep the two-step Neon rollout and reopen NoSQL only on measured evidence**: Keep round 4 Q13's two steps — step 1 ships `ReadDb`/`DATABASE_READ_URL` with the variable unset, step 2 provisions the Neon replica and sets the variable. Record a NoSQL/denormalised read store as deferred, reopening only when measured facts justify it. Proposed triggers (all thresholds **UNVERIFIED** until production metrics exist, and measured after the replica is live): over a 14-day window, allowlisted read p95 above 500 ms from `fra1` or missing the mobile/USSD response target; replica lag over 2 seconds or unknown on more than 1% of reads; fallback to the write database above 1% of allowlisted reads; primary CPU/connection contention persisting after replica offload; a specific flattened read shape that indexed SQL cannot meet within target; the database/replica bill exceeding an owner-named monthly cap; or Neon replica capability/pricing becoming unavailable or unacceptable. On a trigger: measured data → grill round → spec amendment and owner approval → §16/data-processor gate if a new vendor → implementation. Should R1 keep the two-step rollout with those measured reopen conditions rather than switching now?

➡️ Yes — keep the two-step Neon rollout, put the NoSQL read store on the deferred/backlog track, and reopen only on measured contention, latency or cost triggers after the replica is live.

**Cost:** No flattened-store optimisation is attempted before evidence; thresholds are proposals until real metrics exist; dashboards and cost alerts, including an owner-named monthly cap, are needed; if contention appears before the replica is set, the first remedy is enabling the replica, not bypassing the gate.

---

❓ **Q10** - **Spec amendment, tier and record**: Should round 5 amend the "Read/write database split" bullet and open item in `documents/specs/member-registrations-mobile.md`, and the corresponding data-access/deployment text in `documents/specs/member-registrations-api.md`, to record that the NoSQL read store was weighed and deferred, that the Neon same-project replica remains the R1 baseline, and that the TCO definition, deferred sync/flattening/consistency rules and reopening triggers are recorded — leaving round 4 Q1–Q13 otherwise intact — with implementation remaining Tier 2, `reviewer-pro` spec review and explicit owner approval before any code, and protected-document edits through `protected-writer`?

➡️ Yes — amend the mobile and API spec text to record this round's settled baseline and deferral, keep the implementation Tier 2 with re-review and owner approval, and write no code for a NoSQL store.

**Cost:** A spec amendment, review and approval cycle before the existing Neon-replica code; the deferred rules take space in the spec/backlog; any protected-text edit carries the reviewer-record overhead; no implementation change results from this round.

---

**Facts to dispatch (not owner questions; UNVERIFIED until a named source or the environment answers):**

- Neon replica capability and price on the current plan: secondary computes/replicas available, same-project/same-region constraints, pooled replica connection limits, compute-hour billing and scale-to-zero behaviour, and whether the current Neon primary region is near `fra1`.
- Current production read contention evidence: Vercel/Neon metrics for read-query p95/p99 latency, DB CPU/connection saturation, slow queries, peak USSD/mobile traffic and read-to-write proportions — no baseline is recorded in the files.
- Candidate provider facts for Cloudflare KV, Cloudflare D1, Upstash Redis, DynamoDB, Firestore, MongoDB Atlas, Turso, Supabase and Airtable-like services: prices/free tiers, storage/request/egress costs, regional availability relative to `fra1`, latency to Ghana users, quotas, terms-change risk — **UNVERIFIED**.
- Data-processor and residency terms for every candidate (DPA, subprocessors, data location/transfers, retention, erasure, breach terms); applicable Ghana data-protection and cross-border transfer requirements — **UNVERIFIED**.
- Provider-native replication/CDC from Neon/Postgres; logical-replication availability on the current Neon plan; connector terms; whether a third-party connector is itself a new data processor — **UNVERIFIED**.
- §16 package/driver evidence for candidates (lockfile SPDX, subtree licences/dev flags, install scripts, allowlist); whether a plain `fetch` adapter avoids a package while still requiring the data-processor gate — **UNVERIFIED**.
- Hosted projector feasibility (Vercel cron/queue/timeout; pg-boss handler invocation; the long-lived worker is local Compose only) — **UNVERIFIED**.
- Document-size/read-shape bounds: max inbox/attendance history, portal list/report row counts and paging, whether any current read query is actually slow — **UNVERIFIED**.
- Production environment: whether a replica exists; read-URL env name present (names only, never values); Vercel env limits for providers; cost-alert destinations, owner-named monthly cap, alerting owner (`release-cutover.md` still pending) — **UNVERIFIED**.
- Privacy/purge impact of copying member profile, giving, welfare, attendance, notification data into a second store; legal retention constraints — **UNVERIFIED**.

## Owner answers — round 5 (2026-12-26)

Owner: "all yes".

| Q   | Answer | Settled decision                                                                                                                                                                                                            |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Yes    | R1 keeps the Neon same-project read replica as the baseline; no NoSQL read store built or provisioned in R1.                                                                                                                |
| Q2  | Yes    | "Cheapest" = 12-month total cost of ownership; ranking: Neon read replica (keep), flattened tables/JSONB on Neon first optimisation, external document/KV/edge-SQL/SaaS stores deferred/rejected for R1.                    |
| Q3  | Yes    | No sync pipeline in R1; if ever reopened, same-transaction transactional outbox + idempotent version-aware projector with tombstones/DLQ/rebuild/purge — never dual-write or app-owned CDC.                                 |
| Q4  | Yes    | If ever built, flatten only member-scoped and event/date read shapes as versioned derived documents; portal search/reports, security, money outcomes stay on Postgres; no raw phone; purge-aware rebuilds.                  |
| Q5  | Yes    | Keep round 4 pin/budget/allowlist/fallback rules; add projection-version + source-watermark gate only for a future derived store.                                                                                           |
| Q6  | Yes    | Migration coupling is not a case for NoSQL; round 4 Q9 stays settled (expand/contract, migrate primary only, replica schema catch-up).                                                                                      |
| Q7  | Yes    | Read path stays on Neon's processor; a new read-store vendor needs full §16 Lane-A gate + signed data-processor/residency decision before code, trial or provisioning.                                                      |
| Q8  | Yes    | No new local service/dependency/CI job in R1; a future store ships only with fake/contract tests, real-lag staging smoke, rebuild/purge drills, monitoring and cost alerts.                                                 |
| Q9  | Yes    | Keep two-step Neon rollout; NoSQL read store on deferred/backlog track with measured reopening triggers (14-day window thresholds listed in the round) → grill → spec amendment/owner approval → §16 gate → implementation. |
| Q10 | Yes    | Amend mobile and API spec text to record the baseline/deferral; implementation remains Tier 2 with re-review and owner approval; no NoSQL code.                                                                             |

All answers written into `documents/specs/member-registrations-mobile.md`. Next: the pre-code
deliverables (numbered ACs + journey-state registry), the API-spec amendment text, the
`reviewer-pro` re-review, then the owner's explicit approval before any code.

## Spec re-review (AGENTS §2 / §1b) — 2026-12-26

Seat: `reviewer-pro` off-peak (Saturday) lead `ollama-cloud/mistral-large-4`. Reviewed the amended
draft `documents/specs/member-registrations-mobile.md` (with FR-MOB-1..120, AC-MOB-1..92),
`documents/specs/mobile-journey-states.json` (143 states) and this round doc.

**Verdict: ACCEPT** — no P1; 2 P2 wording/record fixes and 2 P3 notes.

- Verified mechanically: FR/AC numbering contiguous, every FR cited by an AC, every AC referenced
  by a registry state, 143 unique state ids, all `ussdState` references resolve to
  `documents/mock-claims/ussd.json`, no registry states for deferred domains (only absence
  assertions), rounds 1–5 decisions present and uncontradicted, earlier REWORK findings
  P1-1..P3-13 all resolved.
- **P2-1:** stale pre-grill sentences (Solution "open for grill round 2"; "system or in-app
  browser" in the Verify-contact vocabulary bullet and Implementation Decisions) — fixed: "were
  deferred to `documents/backlog.md` in round 2 Q4"; "system browser via `Linking`" in both
  places, matching round 2 Q2 and AC-MOB-56/FR-MOB-100.
- **P2-2:** status header described the ACs/registry as pending and guard extensions
  (FR-MOB-112/AC-MOB-87: `scripts/round/mock-claims.mjs` `acIdOf` only matching `AC-\d+[a-z]?`;
  `MANIFEST_PATHS` only `['package.json','ui/package.json']`) not yet implemented — fixed: status
  states the ACs/registry are in this change and the guard edits are outstanding pre-code
  requirements, not done.
- **P3-3:** added top-level `ussdStateNote` to the registry explaining the optional `ussdState`
  field (state id in `documents/mock-claims/ussd.json`).
- **P3-4:** cross-spec claims verified (`VISITOR_PHONE_PEPPER`, `idempotencyKey`/
  `409 idempotency_conflict`, contributions/pledges contracts); event-notifications Out-of-Scope
  amendment correctly recorded as pre-code.

Fixes applied by the parent (2026-12-26), Prettier checked. **The spec remains DRAFT pending the
owner's explicit approval; no code yet.**

## Verification

gate-run 2026-12-26T06:25:30.277Z profile=docs steps=4/4 lines=4 bytes=740

-

ode scripts/verify.mjs docs (skill, check-round, format, meta) PASS in the parent worktree after `npm ci`.
-

ode -e JSON.parse on `documents/specs/mobile-journey-states.json` PASS (143 states, 92 ACs referenced).
