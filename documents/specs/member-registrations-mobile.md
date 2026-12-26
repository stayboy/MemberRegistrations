# Spec — Member mobile app: USSD journey equivalence on React Native (Expo)

**Status:** **APPROVED by the owner 2026-12-26 ("approve and merge"). Originally DRAFT 2026-12-25
— amended with grill round 1 answers (owner, 2026-12-25; Q9 amended
by the owner to allow push notifications for event notifications), reviewed REWORK by the
`reviewer-pro` seat (`ollama-cloud/mimo-v2.6-pro`) and mechanically reworked, and amended with
grill round 2 answers (owner, 2026-12-25 — all ten yes: push as a normal event-notifications
channel permitted-when-ready; Verify contact keeps the acceptance page; anonymous visitor giving
and anonymous Activities in R1; V5 candidates deferred to backlog; client UUID commit idempotency
keys; `/member-auth/*` + `/member-gateway/v1/*` member gateway; 30-day-idle/90-day member sessions
with device labels and a portal Sessions panel; numbered ACs + journey-state registry before
mocks; `verify:mobile` standalone; path-specific classifier), and amended with grill round 3
answers (owner, 2026-12-25 — all ten yes, **Q5 agreed with an owner amendment: a separate write
and read database, properly synced, to keep mobile + USSD responsive and real-time** — corrected
by the owner to "avoid database read contention"), and amended with grill round 4 answers (owner,
2026-12-25 — all yes; Q1/Q9 carry the owner's question whether a cheap NoSQL read store with
flattened fields beats the RDBMS read replica), and amended with grill round 5 answers (owner,
2026-12-26 — all yes: Neon same-project read replica kept as the R1 baseline; NoSQL read store
weighed and deferred with TCO definition, outbox + projector rules, flattened-document bounds,
§16/processor gate, ops/tests and measured reopening triggers). The numbered requirements
(FR-MOB-1..120), acceptance criteria (AC-MOB-1..92) and journey-state registry
(`documents/specs/mobile-journey-states.json`, 143 states) are now in this change.
`reviewer-pro` re-review (`ollama-cloud/mistral-large-4`, 2026-12-26): **ACCEPT** with 2 P2
wording/record fixes and 2 P3 notes, folded in here. **Still pending before any implementation:**
the API-spec / owning-spec amendments (pre-code text), the guard extensions named in
FR-MOB-112/AC-MOB-87 (`scripts/round/mock-claims.mjs` `acIdOf`/`resolveAnchor` recognising
`AC-MOB-…`; `mobile/package.json` in `MANIFEST_PATHS`; the mobile classifier/meta-test edits) —
these are requirements, **not yet implemented**. The owner approved this amended text on
2026-12-26 ("approve and merge"); approval does not by itself authorise code — implementation
rounds follow Tier 2 with the pre-code deliverables above landing first.** Captured from the owner's `interview` instruction with the `to-spec`
skill, from the research note `documents/research/mobile-ussd-flutter-vs-react-native.md`
(2026-12-25) and the local contracts it rests on (`documents/specs/member-registrations-ussd.md`,
`member-registrations-ui.md`, `member-registrations-api.md`, `openapi.json`). The grill round is
recorded in `documents/rounds/mobile-app-grill.md` (`grill-flash` seat,
`cline-pass/cline-pass/deepseek-v4.1-flash-1214`). Nothing here is implemented yet; nothing here
has been committed.

**Supersede note (AGENTS §1).** This spec reverses two Out-of-Scope bullets of
`member-registrations-event-notifications.md` — "A native mobile app or public member web portal"
and "Push notifications (APNs/FCM/Web Push)". The owning spec is to be amended before any push or
mobile code lands; the owning-spec edits are a pre-code deliverable.

**Sources.** The research note's primary-source citations (Microsoft Fluent 2 platform list;
`microsoft/fluentui-react-native`; `fluent_ui` on pub.dev; reactnative.dev 0.82/0.84 and versioning
policy; docs.flutter.dev; Expo web/Updates/E2E docs; TanStack Query RN; OpenAPI Generator Dart;
Google Play SMS-permission policy; Apple review guidelines; Fluent assets licence; Tamagui Pro
licence). Claims the research could not verify from a primary source are marked **UNVERIFIED** and
must not be specced against until a named source exists.

In one line: convert the USSD menu tree's **journeys** — giving, pledges, welfare, activities,
attendance, notifications, profile, registration — into equivalent mobile UI journeys on a
**React Native (Expo)** app, with Fluent 2 design tokens rather than Fluent web components, a
phone-shell mock set signed the same way the desktop and USSD sets are, and the same spec-first
workflow the USSD build followed.

## Vocabulary

Terms this spec owns or reuses. **USSD terms** keep the definitions in
`member-registrations-ussd.md` (Display glossary, short/full forms, MSISDN, phone hash).

- **Journey equivalence** — a mobile flow preserves what a USSD flow guarantees (who acts, what is
  confirmed in lay terms, what is recorded, append-only history, idempotent commit), not its
  182-character screens or numbered menus.
- **Mobile shell** — the frame every mobile mock and build carries: status bar, app bar (series or
  church name + back), content region, bottom tab bar, safe areas. Phone-native; the mobile
  counterpart of the desktop shell (`ui-patterns`/`mock-build`) and of the USSD handset frame.
- **Tab** — the bottom navigation's four destinations (settled, Q13): **Home, Give, Activities,
  Profile**. Short tab labels are their own mobile glossary keys; screen titles and confirmations
  use the USSD glossary's `full` forms. A tab is a domain entry, never a numbered prompt.
- **Confirmation sheet** — the bottom sheet that restates a money or record action in lay terms
  before the commit: the mobile equivalent of USSD `offerings.confirm` / `welfare.confirm` /
  `attendance.headcount.confirm`. It renders the lay restatement text **returned by the API**, per
  the USSD rule that the text is returned so that it is testable and identical on every channel.
- **Token-first Fluent** — Fluent 2 token values (brand ramps, neutral/status tokens, light/dark)
  applied to thin React Native primitives because no official Microsoft Fluent component library
  exists for React Native (or Flutter). The owner-settled app-level approach (Q3); **AGENTS.md §16
  is not amended by this spec** — the round doc carries the §16 rewrite argument naming every
  Fluent component tried and the cited limitation.
- **Member proof (SMS OTP)** — the settled mobile proof (Q1): a manual six-digit SMS code proving
  phone possession, replacing the USSD aggregator's asserted MSISDN.
- **Three code kinds that must never be conflated:**
  - **Member proof SMS OTP** (above) — proves phone possession for sign-in.
  - **Officer-issued one-time code** (`attendance_punch` / `registration`) — proves officer
    issuance for one event session.
  - **Verify-contact code** — the member-record verification fact
    (`member-registrations-member-record.md`, `member-verification-initiation.md`): issued to the
    register-chosen contact (email → WhatsApp → phone) with a short link. Settled (round 2, Q2):
    the mobile Profile → Verify contact action only **initiates** through the existing
    verification `issue` service via the member gateway, shows the masked destination and expiry,
    and opens the acceptance-page link in the system browser via `Linking` (no in-app browser
    package in R1), where the member enters the six-digit code. The acceptance page stays the
    single completion surface; there is no in-app verify-contact code entry.
- **Member session** — the revocable server-side session credential minted after a successful SMS
  OTP, stored in OS secure storage and sent as a bearer; never the API bearer. Settled (round 2,
  Q7): consumer lifetime — 30 days idle with a 90-day absolute cap, sliding on use,
  re-authenticated by SMS OTP after expiry; automatic **device label** (platform, device model/
  name where available, app version); the officer portal's member record gains a `Sessions` panel
  listing each live session with label, created and last-used time, with audited revoke-one and
  revoke-all; the app's Sign out revokes the current session.
- **Member gateway** — the member-auth namespace settled in round 2, Q6: `/member-auth/*` (OTP
  request/verify/me/logout) and `/member-gateway/v1/*` for member-app traffic, using the shared
  in-process rewrite helper. The member gateway validates the member session, allows only an
  explicit allowlist of member-safe `/v1` routes, injects the API bearer server-side, discards any
  client `X-Actor-Id`, and derives `X-Actor-Id = member:<memberNo>` on every write; presbyter
  actions stay authorised server-side by role facts. The API bearer never reaches the app.
- **Commit key** — settled in round 2, Q5: a client-generated random UUID v4 per commit intent,
  created when the confirmation sheet first submits, retained with the frozen payload in memory /
  secure storage until the outcome is resolved (a repeat submit or relaunch after timeout sends
  the same key), reusing the existing `idempotencyKey` contract (one group key per split gift with
  deterministic children `<groupKey>:<n>`; one per pledge; one per subscription payment; identical
  replay returns the same record/reference; a different payload on the same key is
  `409 idempotency_conflict`). A new key starts only when the payload changes or a new commit
  begins; no server-issued key or prepare endpoint; one in-flight commit (no offline queue).
- **Event-notification push** — settled in round 2, Q1: a normal `push` **delivery channel** in the
  event-notifications fan-out pipeline (same plan revisions, templates, audience resolution, skip
  precedence, pg-boss retry/dead-letter and delivery log as email/SMS/WhatsApp; the inbox stays
  the system of record; never a mobile-only sender), **permitted-when-ready** (not R1-committed).
  Event/period mutes (including narrowed kinds) and cadence filter push like other deliveries;
  `push` is a blockable channel in `member_channel_blocks` (30/90/365 days, same confirmation and
  audit, settable/liftable in app and portal; USSD's block list stays email/WhatsApp/SMS in R1);
  no guardian fallback (the member's own registered devices only; `skipped/no_contact` when none).
  Payload is a **content-free nudge**: fixed generic chrome plus a deep link/identifier to the
  specific inbox message, no member name, event name, amount, flier or body; the app fetches the
  rendered inbox row after authenticating. Transport is **direct FCM (Android) and APNs (iOS)**
  behind a server-side `PushSender` port beside `NotificationSender` (unconfigured =
  `channel_unconfigured`, terminal); `expo-notifications` client-side only for permission and
  device-token acquisition; no Expo Push Service relay in R1. Invalid-token 4xx revokes the token
  and marks the delivery `provider_rejected`; 5xx/timeouts retry through pg-boss; no receipt
  polling or webhooks. Device tokens are session-scoped server-side records (member, registering
  session, platform, device label, timestamps) with register/refresh/unregister on the member-auth
  gateway; sign-out or session revocation removes the token; multiple devices per member allowed.
  FCM/APNs (Google, Apple) are recorded data processors; production push stays disabled until
  provider terms and the §16 Lane-A approval of `expo-notifications` (and accompanying Expo
  packages) are recorded; `member-registrations-event-notifications.md` Out-of-Scope and Deferred
  lines are amended before any push code lands.
- **Journey-state registry and numbered ACs** — settled in round 2, Q8 and detailed in round 3, Q10:
  globally numbered `FR-MOB-<n>` / `AC-MOB-<n>` with AC headings
  `### AC-MOB-<n>: **Given** … **When** … **Then** … (FR-MOB-<n>)` under `## Acceptance Criteria`,
  and a checked-in machine-readable registry `documents/specs/mobile-journey-states.json` (state
  id, screen, mock-state-id, AC-MOB id(s), test id(s) as `<repo-relative path>::<title>`), plus a
  completeness test asserting every journey state has a mock state, an AC and a test; both produced
  before the mock round and gating the first mock build.
- **Read/write database split (round 3 Q5 owner amendment; round 4 Q1–Q13 settled, with the
  NoSQL read-store question OPEN for round 5).** Owner: "agreed. **Avoid database read
  contention**, keeping a separate write and read database, properly synced, to keep mobile+ussd
  responsive and real-time" (owner correction 2026-12-25: "read conventions" was a typo for "read
  contention"). Round 4 settled:
  - **Topology (Q1):** provider-managed read-only replica of the single write primary — same Neon
    project/region — reached via optional `DATABASE_READ_URL`; unset = today's single-database
    system. `DATABASE_URL` remains the only writable primary and the only database the migration
    runner touches. No app dual writes, no app-owned logical replication, no cache, no per-query
    read conventions.
  - **Env/boot (Q2):** `DATABASE_READ_URL: z.string().url().optional()` in `src/config/env.ts`,
    never required; separate bounded `pg` read pool only when set; `src/index.ts` passes `writeDb`
    - `readDb` to `createApp`; `src/worker.ts` and pg-boss stay write-only. Malformed URL fails
      boot; syntactically valid but unreachable replica degrades at runtime. Logs report `replica`
      or `single` mode; `/health` pass/fail stays on the write database, read-DB state is non-fatal
      detail. Previews use their own branch replica or leave it unset — never the production read
      URL.
  - **Port boundary (Q3):** `Db` stays the write/transaction seam; a narrow `ReadDb` (read
    `query` only, no `exec`/`transaction`/mutating ORM) backs declared read-only repository
    methods; writes/transactions take `Db`; the database's read-only role is the backstop; no
    transparent query proxy, SQL classifier or ORM middleware. Raw-SQL engine keeps raw SQL; its
    pure read methods take `ReadDb`.
  - **Routing (Q4):** closed read allowlist with write default. Never on the read database:
    `/member-auth/*`, session lookup/sliding update/revoke, device-token register/unregister,
    portal `Sessions` security reads, USSD nonce/rate-limit counters, `ussd_sessions`
    create/load/touch/reset, idempotency lookup/replay/commit, every mutation and
    `db.transaction` query, payment callback, write responses, and any read of a row the same
    request changed. Eligible when the replica is set and healthy: USSD domain reads after
    identity/session/rate-limit resolve on write (offerings/events, payments and giving summaries,
    attendance status/day/period, welfare eligible services, notifications inbox, profile); member
    gateway allowlisted GETs for those views; anonymous Activities/offerings public reads; portal
    GET list/detail/report reads except security reads; reports.
  - **Read-after-write (Q5):** write responses always from the write database; the acting session
    is pinned to the write database for reads until the lag budget elapses — a server-side pin
    timestamp written on the member session row and the USSD session row inside the same write
    transaction, read when the session is validated on write (every request). OTP verify mints a
    session and the next request validates on write; revoked/signed-out sessions are rejected on
    their next request; confirmation-reference/payment-status refetch, repeated commit/idempotency,
    and USSD headcount corrections stay write-pinned. Cross-device reads are unpinned; anonymous
    callers have no pin. No client stickiness token and no per-LSN wait.
  - **Freshness budget (Q6):** 2 seconds; reads route to write whenever measured replay lag
    exceeds 2s or cannot be determined; pin window = budget + small margin; no stale banner or
    label for replica-backed reads within budget (the offline stale label stays the only one).
    Lag check uses provider replay-lag signal or a small heartbeat/probe, reported in
    health/metrics (Neon signal UNVERIFIED).
  - **Fallback/failover (Q7):** write database is the universal fallback when the read database
    is unconfigured (dev, tests, PGlite, Compose), unreachable, slower than bounded read timeouts
    (~500 ms connect / ~1 s query), or over the lag budget, with a short degraded cool-down
    (~15 s) and a log/metric line per fallback. `/health` stays 200 while the write database
    answers; a down write database is still 503 `database_unavailable`; replica failover is
    manual (unset `DATABASE_READ_URL` and redeploy, or Neon PITR per `release-cutover.md`).
  - **Real-time stance (Q8):** the split is read latency, offload and freshness within budget +
    read-your-own-writes only; round 3 Q1 stands — no SSE/WebSocket/`EventSource`/background
    polling timers in R1.
  - **Migrations (Q9):** `npm run db:migrate` runs only against the write database; the replica is
    never migrated and stays read-only; deploy order = migrate primary → verify replica schema
    catch-up (`schema_migrations` max version, lag within budget) → deploy code; expand/contract
    migration discipline; a replica whose schema ledger is behind is unavailable for reads
    (fallback + log/alert); Drizzle-vs-SQL drift check and forward-only rules unchanged.
  - **Tests/smoke/monitoring (Q10):** PGlite stays one embedded database with `readDb` aliased to
    the write handle; spy/fake read-handle tests assert allowlisted read paths hit the read handle
    while OTP, sessions, revoke, nonces, rate limits, idempotency, writes and transactions never
    do; tests for throwing/timing-out/over-budget fallback and unset never calling; CI has no
    streaming replica; staging/manual replication smoke measures real lag and a write-then-refetch
    flow; migration-order guard test; monitoring/alerts for replica errors, fallback count and
    over-budget lag with thresholds and a paged owner in the runbook; failover drill "disable the
    replica, confirm smoke passes via fallback, then unset the variable".
  - **Local/CI footprint (Q11):** Compose stays a single Postgres 18 service with
    `DATABASE_READ_URL` unset; CI lanes unchanged; no new package (existing `pg` pool for the
    read handle); a local replica container is backlog only.
  - **Cost/residency/§16 (Q12):** owner provisions the same-project/region Neon replica through
    Neon/Vercel and sets `DATABASE_READ_URL` in Vercel Production (pooled replica string, small
    separate pool `max`); paid resource only when set (unset = zero incremental cost); same Neon
    data processor, terms and residency → no new §16/data-processor gate; any other provider or
    cache needs a §16 Lane-A gate + data-processor decision; runbooks gain enable, verify lag,
    disable via unset, recreate, PITR restore and alert-owner steps.
  - **Spec/tier/rollout (Q13):** amends `member-registrations-api.md` and this spec; Tier 2 with
    `reviewer-pro` spec review and owner approval; two steps — step 1 ships the optional
    `ReadDb`/`DATABASE_READ_URL` with the variable unset (behaviour unchanged), step 2 provisions
    the replica and sets the variable; no wire contract change; AGENTS §12 seam intact; protected
    clarifying edits via `protected-writer`.
  - **NoSQL read store — weighed and deferred (round 5 Q1–Q10, settled).** R1 keeps the Neon
    same-project read replica as the baseline; no NoSQL read store is built or provisioned in R1.
    "Cheapest" is defined as 12-month total cost of ownership (provider bill + engineer-days for
    sync/flattening + §16/DPA/residency review + incident risk), not sticker price or a free
    tier. Ranking (prices UNVERIFIED): Neon same-project read replica (keep for R1); flattened
    read tables/JSONB on Neon as the first optimisation if query shape is the bottleneck;
    external managed document stores, key-value/wide-column, edge/serverless SQL and SaaS tables
    are deferred/rejected for R1 — each is a new vendor triggering the §16 Lane-A gate and a
    data-processor/residency decision before any code, trial or provisioning.
    **If a derived read store is ever reopened:** same-transaction transactional outbox plus an
    idempotent version-aware projector (pg-boss retry/DLQ, tombstones for ends/archives/purge,
    rebuild/backfill from Postgres) — never dual-write or app-owned CDC. Flatten only
    member-scoped (`member:{id}` with versioned sections) and event/date (`event:{id}:{date}`)
    documents for USSD/mobile domain reads (event/offerings, activities, payments summary,
    pledges, attendance status/day/period, welfare, notification settings/inbox, profile), with
    unbounded histories in separate pageable documents; portal lists/search/paging/reports,
    security checks, money outcomes, confirmation references, idempotency and payment status stay
    on Postgres. Documents carry `projectionVersion`, `asOf`, a source watermark, UTC dates,
    minor-unit currency, no raw phone, `Cache-Control: no-store`, and purge-aware delete/rebuild.
    **Consistency rules stay as round 4** (per-session pin, 2-second budget, allowlist, write-DB
    fallback) with a projection-version + source-watermark gate only if a derived store is ever
    built. **Migration coupling is not a case for NoSQL** (Q6): a projection layer carries the
    same compatibility burden with its own versioning/backfill; round 4 Q9 (expand/contract,
    migrate primary only, replica schema catch-up) stays.
    **Ops/tests (Q8):** R1 footprint unchanged (PGlite single DB, fake read handle, Compose single
    Postgres, CI unchanged); a future store requires a fake `ReadStore`/projection adapter,
    document-shape contract tests, real-lag staging smoke, rebuild/backfill and purge drills, a
    disable-store fallback drill, monitoring (projector lag, outbox backlog/DLQ, version
    mismatch, fallback count) and cost alerts with an owner-named cap.
    **Rollout/reopen (Q9):** keep the round 4 Q13 two-step Neon rollout; the NoSQL read store is
    on the deferred track and reopens only on measured triggers (14-day window: allowlisted read
    p95 > 500 ms from `fra1` or missing the mobile/USSD target; replica lag > 2 s or unknown on
    > 1% of reads; fallback > 1% of allowlisted reads; primary CPU/connection contention
    > persisting after offload; a flattened read shape indexed SQL cannot meet; bill above an
    > owner-named monthly cap; or Neon replica capability/pricing unacceptable) → measured data →
    > grill round → spec amendment and owner approval → §16/data-processor gate if a new vendor →
    > implementation.
    > **Spec/tier (Q10):** amend this spec and the API spec text (pre-code deliverable) to record
    > the weighed/deferred NoSQL store and the Neon baseline; implementation stays Tier 2 with
    > spec review and owner approval; no NoSQL code.
- **Signed mobile mock** — one PNG per state in `mockups/mobile/` (tracked per AGENTS §14, linked
  from `documents/mock-links.md`) at a signed viewport, hashed in the protected
  `documents/mock-claims/mobile.json` catalogue, `target` → `signed` on the owner's sign-off. The
  signed surface is the static phone-frame HTML/CSS wire-design prototype captured by Playwright
  at both viewports (`capture: "static-html"`, amended per next-steps grill Q2, owner 2026-12-26);
  the Expo-web Playwright capture later serves only as the zero-tolerance build baseline compared
  1:1 against the signed mock, and the Maestro Android capture is native smoke evidence, never
  `signed`.
- **Viewport** — a signed phone frame (Q10): low-end Android 360×740dp (governing) and iPhone
  390×844.
- **Expo Updates (OTA)** — over-the-air delivery of non-native JS/styling/image changes; native,
  permission or SDK changes need a new binary. Production OTA is gated (Q12) until pricing/terms
  and store policy are verified and recorded.
- **Contract seam** — the committed `openapi.json` snapshot. New member-facing `/v1` endpoints
  merge (with their `member-registrations-api.md` spec text) before the mobile track branches
  (AGENTS §3a, `parallel-ui-api.md`).

## Problem Statement

A large part of the congregation has no smartphone and no data bundle, which is why the USSD menu
tree exists; that audience keeps USSD. But the members and presbyters who **do** carry smartphones
have no member-facing app: the V2 operator UI is an officer-only desktop app behind the session
gateway, and the only member channel is 182-character USSD screens with numbered prompts, no
loading or empty states, no read state in the inbox, and no offline behaviour. Staff also capture
headcounts and clock-ins through a text entry line (`male,female,children`) where a stepper and a
member picker are obviously better.

The choice in front of us is the mobile stack and the conversion shape. Neither Flutter nor React
Native has official Microsoft Fluent mobile components, so Fluent fidelity alone cannot decide it;
what can is reuse of the existing TypeScript contracts and TanStack Query logic, the signed-mock
approval workflow, the distribution and update path under expensive data, and the small
TypeScript team's ability to maintain it. Alongside that there is a workflow gap: the repo has a
spec-first, mock-signed, gate-enforced procedure for USSD and the web portal, and no mobile
equivalent yet — no phone shell, no mobile mock set or catalogue, no mobile lane in CI.

## Solution

Build a **React Native (Expo managed, New Architecture only) mobile app** as a new `mobile/`
workspace beside `ui/`, carrying **journey-equivalent** mobile flows for the member-facing USSD
journeys listed in Implementation Decisions (the disposition of anonymous visitor giving and the
USSD spec's V5 candidates were deferred to `documents/backlog.md` in round 2 Q4) and the
presbyter journeys, themed with
**Fluent 2 tokens** ported from the existing brand ramps (not Fluent web DOM, not alpha
`@fluentui/react-native`), and consume the same API through generated TypeScript types from
`openapi.json`.

1. **Journey equivalence, not screen 1:1.** Each USSD state group maps to a mobile pattern: giving
   split → amount + offering multi-select + live split editor + confirmation sheet restating the
   split in lay terms; pledge → pledge form + redeem sheet; payments → grouped totals list;
   welfare → eligible-only product cards with dependents checklist; activities → date-grouped
   agenda + event detail; attendance → day picker, period chips, large code field, clocking
   member search, headcount stepper, delegate picker; notifications → inbox with read state and
   sender controls, plus event-notification push as a permitted-when-ready delivery channel;
   profile/verify → profile screen with the Verify contact action (initiates; the acceptance page
   completes); anonymous journeys → register (code entry + name form + reference screen), visitor
   giving (event → amount → offering(s) → visitor name and phone → confirmation, hashed phone, no
   member row) and anonymous Activities browsing (events visible to anonymous callers), with
   anonymous Attendance member-only. The USSD display glossary's **full** forms become the mobile
   copy source.
2. **Mobile-only states are designed, not inherited.** Loading skeletons, empty states, inline
   field errors, an offline banner with writes disabled (Q7), session-expired re-auth and
   deep-link landings exist on every journey that can meet them; every USSD terminal confirmation
   maps to a signed mobile success state.
3. **New member-facing wire contracts are contract-first.** Where a member journey has no `/v1`
   self-service endpoint today (the USSD services wrap domain repos directly), the endpoint is
   added to `member-registrations-api.md`, the Zod contract and the OpenAPI snapshot first, then
   the mobile build consumes generated types.
4. **Mock set first, signed before code.** `mockups/mobile/` (tracked, linked from
   `documents/mock-links.md`) holds one live PNG per state in the phone shell at the two signed
   viewports, with fixture numbers that add up in GHS, captured from the Expo-web export by the
   existing Playwright pattern; `documents/mock-claims/mobile.json` records hash and
   `target`/`signed`; Maestro on an Android emulator is the native smoke pass.
5. **The workflow mirrors the USSD precedent.** Spec-first (this file becomes the approval record),
   grill rounds for open decisions, spec review by a higher-model session, mock sign-off before
   code, contract-first parallel tracks, Tier 2 rounds with round docs, independent reviewer gate,
   verification lanes in CI (`mobile` and `mobile-e2e` alongside `verify`, `ui`, `ui-e2e`), USSD
   left live.

## User Stories

1. As a member with a smartphone, I want a mobile app that recognises me once I prove my phone by
   SMS code, so that I do not type my member number and no longer rely on the aggregator's
   asserted MSISDN.
2. As a member, I want to give to today's events and split one amount across offerings, with the
   split restated in lay terms before I pay, so that I know exactly where the money goes.
3. As a member, I want the whole amount sent silently to one offering, so that the flow stays short.
4. As a member who has no funds, I want to pledge on an offering with an expected date and redeem
   it later, so that I can honour the pledge when I have money.
5. As a member, I want my week, quarter and year giving totals, my last paid gift and my top three
   events on one screen, so that I can see my giving at a glance.
6. As a member, I want to see only the welfare services I am eligible for, subscribe to one, and
   see the status, payer, period and expiry of my plans — including inherited cover labelled by
   relationship — so that my cover is legible.
7. As a member, I want a date-grouped agenda of today and upcoming events, with each event's detail
   and its Give and Attendance actions, so that I no longer read a truncated USSD line.
8. As a member, I want to check my attendance for today, a specific day or a period, and to redeem
   a one-time code when I was present but not clocked in, so that my attendance record is correct.
9. As a presbyter, I want to clock in a member I shepherd, record headcounts with a stepper and
   running total per lane, and delegate clocking duty for a session, so that the door is staffed
   from my phone.
10. As a presbyter, I want a clear offline notice that disables clock-in and headcount writes while
    I am offline instead of pretending a record was saved, so that nothing is lost or double-counted
    (the queued-writes story is deferred to the later offline-queue spec, Q7).
11. As a member, I want an inbox of my notifications with unread state, paging, open/mark-read and
    mute/block controls, and — once push ships — push notifications for event notifications, so
    that alerts reach me when I am not in the app.
12. As a member, I want my profile — member number, demographics, ministries, attendance regular
    status and shepherd — and a Verify contact action, so that I can check my record and ask for a
    contact to be verified.
13. As an anonymous caller who is present at an event, I want to request registration with the
    one-time code the admin gave me and see a reference to show at the desk, so that my details
    can be captured without an account.
14. As a member, I want loading, empty, error and offline states on every screen, so that the app
    never looks broken when the network is slow or down.
15. As the owner, I want the mobile app in the team's existing TypeScript/React/TanStack Query
    stack with types generated from the committed OpenAPI snapshot, so that contract drift is a
    build failure, not a runtime surprise.
16. As the owner, I want Fluent 2 tokens (the three brand ramps, light/dark, status colours)
    applied to thin React Native primitives, so that the app is visibly the same product family as
    the web portal without shipping a DOM library into a native app.
17. As a reviewer, I want the §16 exception recorded in the round doc naming the Fluent components
    tried and the limitation that ruled them out, so that "Fluent-first" is audited, not assumed.
18. As the owner, I want a signed mobile mock for every journey state at a low-end Android and an
    iPhone viewport, with a catalogue entry matching the USSD and web sets, so that mobile designs
    are approved the same way as everything else.
19. As a reviewer, I want a Playwright baseline compare on the Expo-web export at zero tolerance,
    and a Maestro Android smoke flow for the native difference, so that the build is compared to
    the drawing.
20. As an operator, I want the USSD tree to keep working unchanged for the no-smartphone
    congregation, so that adding a channel drops no existing caller.
21. As a finance officer, I want a split gift to be one payment group and one receipt on mobile
    too, with a repeated submit reconciling once, so that reconciliation stays simple.
22. As an operator, I want mobile release gates — format, lint, typecheck, test, build, baseline,
    native smoke — as their own required CI checks beside `verify`, `ui` and `ui-e2e`, so that no
    mobile change reaches `main` unverified.
23. As the owner, I want every new package introduced on the mobile path to pass the §16 five-part
    licence and feature-score gate, with the commercial-split trap recorded, so that a dependency
    cannot enter sideways.
24. As a member, I want updates to the app's screens and text to arrive without reinstalling the
    app, where store rules permit, so that fixes reach low-data users cheaply.
25. As the owner, I want sign-in to match only an owned phone contact and R1 to create no accounts
    of its own, with the coupling recorded that account creation cannot ship without in-app
    deletion, so that store review and append-only history are respected.
26. As an officer, I want officer-only journeys (codes, requests, products, subscriptions, member
    updates, claims) to stay in the web portal, so that the mobile app does not fork the operator
    UI.
27. As the owner, I want the settled decisions recorded in this spec with the rejected alternatives,
    so that no decision lives only in a transcript.
28. As an owner starting a pilot, I want a closed distribution track (Play closed testing,
    TestFlight) before public stores, and production OTA off until its terms are verified, so that
    a small low-data audience gets the app safely.

## Implementation Decisions

- **Stack: React Native via Expo (managed workflow, pinned SDK, New Architecture only).** Chosen
  over Flutter (≈75 vs ≈33 on pre-weighted criteria: TS/code reuse, team skill, OTA, mock fit) and
  over Capacitor/PWA (≈68; kept as a contingency pilot only). Pin the Expo SDK ↔ RN pair at round
  preflight; do not assume parity with the workspace's React 19.3.1.
- **Fluent is token-first on mobile (Q3, settled app-level approach; the round doc carries the §16
  rewrite argument).** Port the brand ramps in `ui/src/theme/brand.ts` (`ocean`, `meadow`, `plum`,
  stops 10–160; the `fluent` accent uses Fluent's own `webLightTheme`/`webDarkTheme`), plus Fluent
  2 neutral/status tokens, into an RN theme; compose thin primitives on RN core. Carry the
  constraints `brand.test.ts` guards: strictly increasing luminance per ramp; stops 70/80 and
  90–110 held to WCAG AA (FR-49). No second component library; no copied Fluent font/icon assets
  in Release 1 (system fonts, app-authored icons; any icon renderer still clears the §16 gate)
  until the Fluent assets licence and notices are recorded. **Fluent components tried and
  limitation:** `@fluentui/react-components` (DOM/Griffel-only, cannot render on RN primitives);
  `@fluentui/react-native` (alpha, peers ending at RN 0.81); Fluent 2's official native iOS
  (Swift) and Android (Kotlin) component libraries (not React Native components; wrapping native
  view managers is native-module work outside the Expo managed workflow); Flutter's `fluent_ui`
  (third-party, single-maintainer, Windows-desktop-oriented; Flutter not chosen). AGENTS.md §16 is
  not amended by this spec. A hand-built substitute for a control Fluent ships for mobile is not
  exempted. Rejected: React Native Paper/Material kits as a second library.
- **Workspace.** New `mobile/` workspace beside `ui/`; Expo Router for navigation (Metro replaces
  Vite); `openapi-typescript` generates TS types from `openapi.json` — a §16 Lane-B introduction
  recorded with the three confinement lines (no import edge from shipped source, no name or
  distinctive string in any built artefact, no install script in its lockfile entry), a one-line
  purpose and a three-column matrix (proposed / one credible peer or status quo / build in-house);
  TanStack Query with RN's `onlineManager` / `focusManager` wiring via NetInfo and `AppState`.
- **API use and contract seam.** Missing member self-service endpoints are added to
  `member-registrations-api.md` (the §1 source of truth), the Zod contract and the `openapi.json`
  snapshot before the mobile track branches. Mobile consumes them through the member gateway
  (`/member-auth/*` + `/member-gateway/v1/*`, round 2 Q6): session validated, member-safe `/v1`
  route allowlist, server-side API bearer, client `X-Actor-Id` discarded, actor derived as
  `member:<memberNo>` on writes, presbyter authority still server-side role facts. Mobile commit
  idempotency is the client-generated UUID v4 **commit key** (round 2 Q5) against the existing
  `idempotencyKey` contract — one in-flight commit, no server-issued key or prepare endpoint.
  Mobile never calls `POST /ussd/session` and never reuses USSD session state.
- **Real-time live sync excluded from R1 (round 3 Q1, settled).** No SSE, WebSocket, `EventSource`
  or background polling timers in R1. Reads stay request/response, refreshed on app
  foreground/reconnect, pull-to-refresh and post-mutation invalidation; the only server-to-device
  wake-up is the permitted-when-ready content-free push nudge. Live attendance/headcount
  collaboration, a live inbox badge while the app is open, live delegation or revocation notices,
  cross-device giving confirmation mirroring and portal↔app live sync are deferred to their own
  backlog spec, which must settle transport (SSE vs WebSocket vs adaptive polling vs push-only),
  long-lived connection auth/revocation, fan-out scope, ordering/idempotency, hosting constraints
  (Vercel serverless vs the local worker) and Ghana battery/data economics (**UNVERIFIED**).
- **Mobile workspace layout and boundary (round 3 Q2, settled).** `mobile` joins the root
  workspaces; `app/` holds thin Expo Router route files; `src/` holds `theme/`, `ui/` (token-first
  primitives), `api/` (generated `schema.d.ts`, typed gateway transport, query conventions),
  `auth/` (member session/OTP/device label), `features/<journey>/` (feature screens/dialogs,
  query hooks, form models), `copy/`, `e2e/` (Maestro flows, Playwright capture/verify) and
  `assets/`. Feature components may fetch or own state; presentational primitives in `src/ui`
  take props and callbacks only and are forbidden by an ESLint `no-restricted-imports` override
  from importing `api`, `auth`, `features` or TanStack Query. Extraction only at the second call
  site (AGENTS §15); no feature-to-feature imports except through shared modules. `src/theme`
  ports the `ui/src/theme/brand.ts` ramps with mobile `brand.test.ts` copies guarding
  monotonicity and WCAG AA stops (70/80 and 90–110). Root `mobile:*`/`verify:mobile` scripts and
  `mobile/package.json` + lockfile land together.
- **Token-first primitives, error boundary and accessibility (round 3 Q3, settled).** RN-core
  primitive inventory — Screen/AppBar shell, Text, Button, TextField with field error,
  Card/ListRow, Badge, Spinner/Skeleton, MessageBar/Banner (offline, error, session-expired),
  BottomSheet/Dialog (including confirmation sheet), Stepper, Checkbox/Switch, segmented/chip
  selector, EmptyState, Divider — composed on `Pressable`, `TextInput`, `FlatList`/`SectionList`,
  `Modal`, `ActivityIndicator`, `Animated`; no third-party UI kit and no copied Fluent fonts/icons
  in R1. Root error boundary whose fallback uses RN-core `Text`/`Pressable` and static token
  values (never the failed theme/provider tree), plus route-level reset. Accessibility baseline:
  accessible roles/labels/hints, minimum 44pt/48dp tap targets, screen-reader ordering/grouping,
  dynamic type without truncating critical amounts/actions, AA contrast, no colour-only status,
  reduced-motion support.
- **Route graph, role guards and deep links (round 3 Q4, settled).** Expo Router file routes:
  `(auth)` group for OTP request/verify; `(tabs)` group for Home/Give/Activities/Profile with
  nested journey screens; unauthenticated group for anonymous registration, visitor giving and
  anonymous Activities; presbyter route group hidden unless server-returned `me` role facts
  include presbyter authority (the server still enforces); modal/sheet group for confirmation
  sheets. Custom scheme `memberregistrations://` in R1 (Universal Links/App Links only once
  domain feasibility is verified); unauthenticated deep links redirect to OTP and resume the
  intended target after sign-in; push nudges open an inbox-message route that fetches the rendered
  message after authentication (unknown messages show a landing/not-found state; no content in
  the link); Verify-contact acceptance page opens in the system browser via `Linking` (no in-app
  browser package in R1).
- **API types, forms and validation (round 3 Q5, settled + owner amendment above).** Mobile commits
  `openapi-typescript`-generated types at `mobile/src/api/schema.d.ts`; wraps `/member-auth/*` and
  `/member-gateway/v1/*` in a thin typed fetch client (no generated runtime client); keeps form
  validation in mobile-owned Zod schemas (`zod` package) type-checked against the generated
  request/response types rather than importing server `src/schemas/*` across workspaces; validates
  on blur/submit and before the confirmation sheet; the server stays authoritative and
  problem+json `code`/422/409 map to field and global errors via copy-map strings; no new form
  library (React Hook Form, Formik) in R1.
- **Client state storage and environment (round 3 Q6, settled).** `expo-secure-store` holds the
  member session credential, the pending commit key with its frozen payload, and push device-token
  metadata; sign-out, session expiry or revocation clears all secure entries and
  `queryClient.clear()`; TanStack Query keys are scoped by member/session; query cache is in
  memory only in R1 (no persistent query cache, SQLite or AsyncStorage; offline relaunch shows
  the offline state, writes disabled); `onlineManager` via NetInfo, `focusManager` via `AppState`,
  foreground refetch, 30-second stale time, max two retries on 5xx only and no write retry;
  `app.config.ts` exposes only public `EXPO_PUBLIC_GATEWAY_URL` (the origin for `/member-auth/*`
  and `/member-gateway/v1/*`) and build/profile identifiers — never an API bearer, session secret
  or provider key in `EXPO_PUBLIC_*` or the bundle; local `.env.local` is ignored; staging and
  production EAS profiles are separated.
- **Lint, format and TypeScript (round 3 Q7, settled).** `mobile/eslint.config.js` mirrors
  `ui/eslint.config.js` (`@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks` flat
  recommended, `eslint-config-prettier`, explicit RN/Expo/test globals) with **no react-native
  ESLint plugin or `@react-native/eslint-config` in R1** (new lint plugins only through the §16
  gate); mobile `.prettierrc.json` matching root/ui options and a `.prettierignore` for Expo
  build, generated and test artifacts. Root adds `mobile` to workspaces, ignores `mobile/**` in
  root ESLint, excludes `mobile` from root `tsconfig.json`, ignores `mobile/` in root
  `.prettierignore`, and chains `npm --prefix mobile run format:check` from root `format:check`;
  root `lint`, `typecheck`, `test` stay unchanged and `verify:mobile` owns the full mobile gate.
  `mobile/tsconfig.json` extends the pinned Expo base with `strict`, `noUnusedLocals`,
  `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noEmit`, `skipLibCheck: true` and typed
  routes enabled.
- **Tests, runners and backend acceptance matrix (round 3 Q8, settled).** Mobile uses `jest-expo` +
  React Native Testing Library for unit/component/journey-hook tests against a fake gateway fetch
  (no pixel assertions in Jest); root Vitest stays the only runner for `tests/api`, `tests/queue`,
  `tests/meta`; contract-drift check (`openapi-typescript` regenerated from `openapi.json` and
  diffed against committed `mobile/src/api/schema.d.ts`) runs in `verify:mobile`. Root `verify`
  requires the backend acceptance matrix: `/member-auth/*` (OTP request/verify/me/logout, owned
  `member_contacts` phone/WhatsApp match only, single-use short-lived hashed OTP at rest,
  Postgres per-phone and per-IP rate limits with no account enumeration, 30-day-idle/90-day-
  absolute sliding session, device label, logout/revocation, audited portal `Sessions`
  list/revoke-one/revoke-all); `/member-gateway/v1/*` (member bearer only, explicit allowlist only
  — unlisted refused, anonymous routes allowlisted and rate-limited, server API bearer injected
  and never returned, client `X-Actor-Id` discarded and write actor `member:<memberNo>`, presbyter
  actions refused without server role facts, **every member-scoped path or body `memberNo` pinned
  to the session's own member and a mismatch refused**, personal-data responses
  `Cache-Control: no-store`); idempotency (identical replay same record/reference, same key with a
  different payload `409 idempotency_conflict`, deterministic split child keys, commit-key
  persistence and timeout replay covered by RNTL); push (the channel matrix: `channel_unconfigured`
  terminal, 4xx `provider_rejected` + token revocation, 5xx retry via pg-boss, mute/block/cadence/
  skip precedence, no guardian fallback, content-free nudge payload, session-scoped token
  register/refresh/unregister and removal on sign-out/revocation).
- **`verify:mobile`, zero-tolerance baseline and CI (round 3 Q9, settled).** Standalone
  `npm run verify:mobile` runs mobile `format:check`, lint, typecheck, tests, contract-drift,
  `expo export --platform web` and Playwright baseline verify. Mobile adopts capture and verify
  Playwright configs for the two signed viewports (360×740, 390×844) with pinned
  locale/timezone/reduced-motion/deviceScaleFactor, animations disabled, baselines captured and
  verified inside the pinned Playwright container `mcr.microsoft.com/playwright:v1.64.1-noble`
  (tracking root `playwright`), zero-tolerance compare (`maxDiffPixels: 0`) in the required
  `mobile` check; Expo-web Playwright stays baseline-only (journey behaviour in RNTL and
  Maestro). `mobile-e2e` runs one Maestro smoke flow on an Android debug build against a
  deterministic local fixture gateway (seeded member and presbyter, no production test hook)
  covering launch, OTP sign-in, inbox open, one presbyter-gated surface and the offline banner, on
  API 26 where supported or the lowest supported API level with the reason recorded. CI adds
  `mobile` to the `changes` outputs with a fail-safe `mobile=true` default, creates required
  `mobile` and `mobile-e2e` jobs always (no job-level `if`), keeps `npm ci` unconditional, gates
  heavy steps on `needs.changes.outputs.mobile != 'false'` with a no-op echo step when false, runs
  the `mobile` job in the pinned Playwright container, and extends `scripts/ci/classify-lanes.mjs`
  plus the CI workflow meta-gating test.
- **Repo guards for mobile (round 3 Q10, settled).** `documents/mock-claims/mobile.json` uses the
  existing catalogue schema plus `surface: "mobile"`, `viewport` and `capture` over
  `mockups/mobile/`; `scripts/round/mock-claims.mjs` `acIdOf`/`resolveAnchor` extended and tested
  to recognise `AC-MOB-\d+[a-z]?`; meta-tests enforce the mobile catalogue (live PNG hash, one
  image per state, links in `documents/mock-links.md`), registry completeness (every registry
  state resolves to a mock state, at least one AC-MOB and one real test title; every mobile
  catalogue state is in the registry) and copy-map drift (shared keys equal the USSD glossary's
  `full` form; mobile-only keys explicitly owned); `scripts/check-round.mjs` extended so
  `mobile/**` source paths count as code (round doc required), a Tier 1 floor applies (Tier 2
  still follows `src/authn`, `src/schemas`, migrations and declared risk), mobile surface changes
  require a `## Mock sign-off` row resolving to a signed mobile catalogue state plus
  `Mock coverage:`, and `mobile/package.json` joins `MANIFEST_PATHS` for §16 introduction records,
  with `tests/meta/check-round.test.ts` cases.
- **Identity and auth (Q1, Q2, Q6, Q7, settled).** Manual six-digit SMS OTP is the only phone proof
  in Release 1: typed phone number and typed code, single-use, short-lived, hashed at rest,
  rate-limited in Postgres, delivered through the SMS port (the repo already has a provider-neutral
  SMS `MessageSender` in `src/messaging/senders.ts` with HTTP and console/no-op adapters — reuse
  vs a dedicated auth sender is an implementation detail), no SMS Retriever/User Consent auto-read
  and no WhatsApp OTP in R1 (later upgrades). A successful OTP mints a revocable server-side
  **member session** (hashed credential in Postgres) stored in OS secure storage and sent as a
  bearer — never the API bearer, never a cookie. Member sessions are consumer lifetime — 30 days
  idle, 90-day absolute cap, sliding on use, SMS OTP re-auth after expiry — carry an automatic
  device label (platform, device model/name where available, app version), and the officer
  portal's member record gains an audited `Sessions` panel listing live sessions (label, created,
  last used) with revoke-one and revoke-all; the app's Sign out revokes the current session.
  Sign-in matches only an **owned `member_contacts` phone/WhatsApp row** (the USSD owned-contact
  rule; linked-only or unmatched numbers do not self-identify). Release 1 has **no self-service
  account creation and no auto-created member rows**; unmatched numbers stay anonymous and use
  Register, visitor giving/Activities or the office. Sign-out clears the session and local data;
  erasure goes through the documented member-purge path (AGENTS §5). **Coupling recorded:** if
  account creation is ever added, in-app account deletion must ship in the same release (Apple
  rule). Rejected: trusting the device's phone number or a typed member number without proof; a
  separate mobile-only code table; self-service sign-up in R1; sharing `/auth/*` and
  `/gateway/v1/*` with officer sessions or exposing `/v1` directly to the app.
- **Verify contact (round 2, Q2, settled).** Profile → Verify contact only initiates via the
  existing verification `issue` service through the member gateway, shows the masked destination
  and expiry, and opens the acceptance-page link in the system browser via `Linking` (no in-app
  browser package in R1), where the member enters the six-digit code; no in-app verify-contact
  code entry and no change to the single completion surface of
  `member-verification-initiation.md` / `member-registrations-member-record.md`.
- **One binary, server-authoritative role gating (Q4, Q5, settled).** One Expo binary contains all
  in-app member and presbyter journeys; presbyter surfaces are gated by server-returned role facts,
  not a client flag. In-app presbyter actions are limited to USSD parity: clock-in for an actively
  shepherded member, senior-presbyter clock-in with the present-or-delegate rule, the four-lane
  new/correct headcount, and session delegation — the same rules enforced server-side. Officer
  administration (code issuance, registration approval, products/subscriptions, member updates,
  claims) stays in the web portal; the app must not imply officer-wide register rights (AGENTS
  §6). Rejected: two binaries; officer administration in the app.
- **Release 1 scope (Q6, round 2 Q3/Q4, settled).** Release 1 carries the **full member surface**
  listed in Q6: giving (events, amount, split, confirmation), pledges and redemption, payments
  summary, welfare services, activities, attendance check/day/period/code, notifications
  inbox/mute/block, profile and Verify contact, and anonymous registration. Round 2 adds the two
  USSD anonymous journeys: **anonymous visitor giving** (event → amount → offering(s) → visitor
  name and phone → confirmation; `visitorName` + `visitorPhone` against the existing contribution
  contract, phone hashed server-side under `VISITOR_PHONE_PEPPER`, no member record, payments
  still behind the Q8 stub gate) and **anonymous Activities browsing** (date-grouped agenda
  limited to events visible to anonymous callers), served through explicitly allowlisted
  unauthenticated app routes with their own rate limits; anonymous Attendance stays member-only.
  The six USSD **V5 candidates** (recurring gifts, family/group giving, profile editing,
  subscription claim history and uploads, pledge reminders, richer attendance/giving analytics)
  are **deferred to `documents/backlog.md`** — none is built in R1; R1 keeps only the V5 items it
  already carries (full Activities calendar, offering selection in Give, notifications inbox).
  Door-staffing presbyter journeys are covered by Q5; real money movement remains behind the
  payment gate below. Push for event notifications is **permitted-when-ready** (round 2 Q1), not
  R1-committed.
- **Offline (Q7, settled).** Release 1 is **online-only for presbyter clock-in and headcount**: an
  honest offline banner with writes disabled; reads may be cached and labelled stale. The offline
  queue is **deferred** to a later release whose own spec covers client-timestamp trust,
  exactly-once idempotency, correction/conflict precedence, secure local storage and sign-out wipe
  (user story 10's queued writes move with it). Rejected: queuing writes in R1; queuing money.
- **Money (Q8, settled; gated on UNVERIFIED vendor research).** Mobile money flows build **only
  through the existing `PaymentGateway` port/stub**, with real Pay disabled in production for
  giving, pledge redemption and member-paid subscriptions, until named primary sources settle MTN
  MoMo Ghana initiation/fees/KYC/settlement and Apple Guideline 3.1.x for donations. Mobile may
  reach the confirmation sheet (which renders the API-returned lay text); no deep link or
  aggregator is chosen by guess. Rejected: choosing MoMo initiation by guess; live payments at
  launch.
- **Notifications (Q9 + round 2 Q1, settled).** Release 1 keeps the in-app inbox (list, unread
  state, open/mark-read, mute/block). Push notifications for **event notifications only** are a
  normal `push` delivery channel in the event-notifications fan-out pipeline (same plan revisions,
  templates, audience resolution, skip precedence, pg-boss retry/dead-letter and delivery log;
  inbox is the system of record; never a mobile-only sender), **permitted-when-ready** and not
  R1-committed. Event/period mutes (including narrowed kinds) and cadence filter push like other
  deliveries; `push` is a blockable channel in `member_channel_blocks` (30/90/365 days, same
  confirmation and audit, settable/liftable in app and portal; USSD's block list stays
  email/WhatsApp/SMS in R1); no guardian fallback — the member's own devices only,
  `skipped/no_contact` when none. The payload is a **content-free nudge** (fixed generic chrome +
  deep link/identifier to the specific inbox message; no member name, event name, amount, flier or
  body); the app fetches the rendered inbox row after authenticating. Transport is **direct FCM
  (Android) and APNs (iOS)** behind a server-side `PushSender` port beside `NotificationSender`
  (unconfigured = `channel_unconfigured`, terminal); `expo-notifications` is client-side only for
  permission and device-token acquisition, no Expo Push Service relay in R1. Invalid-token 4xx
  revokes the token and marks the delivery `provider_rejected`; 5xx/timeouts retry via pg-boss; no
  receipt polling or webhooks. Device tokens are session-scoped server-side records (member,
  registering session, platform, device label, timestamps) with register/refresh/unregister on the
  member-auth gateway; sign-out or session revocation removes the token; multiple devices per
  member allowed. FCM/APNs (Google, Apple) are recorded data processors; production push stays
  disabled until provider terms and the §16 Lane-A approval of `expo-notifications` (and
  accompanying Expo packages) are recorded; the owning `member-registrations-event-notifications.md`
  Out-of-Scope and Deferred lines are amended before any push code. No SMS or WhatsApp delivery is
  sent by the mobile app. Cost/reach economics in Ghana are **UNVERIFIED**.
- **OS/device floor and signed viewports (Q10, settled).** Android 8 (API 26) and iOS 16 as the
  declared floor, verified against the pinned Expo SDK at preflight (adopt the SDK's floor if it is
  higher and record the change). Signed mock viewports: low-end Android 360×740dp (governing) and
  iPhone 390×844.
- **Distribution track (Q11, settled).** Start on closed tracks — Google Play closed testing and
  Apple TestFlight — then promote the same binary to the public Play Store/App Store once
  compliance items are complete (data safety, account deletion if account creation ever ships,
  payment rules). USSD remains the primary channel and stays live throughout.
- **OTA policy (Q12, settled).** Expo Updates (EAS Update) is the mechanism for JS/styling/image-
  only fixes on every track: channel-separated staging/production, gated on the full mobile checks
  and signed baseline, with rollback. Native, permission or SDK changes ship as a new binary.
  Production OTA stays **off** until EAS Update pricing/terms and current store policy are verified
  and recorded in this spec. Rejected: OTA free-for-all; no OTA at all.
- **Tab set and information architecture (Q13, settled).** Four tabs — **Home / Give / Activities /
  Profile**. Home: identity and attendance status, Notifications, Welfare & Services (eligible
  products and My services), Register for anonymous callers. Give: giving, pledges/redeem, My
  payments. Activities: date-grouped agenda, event detail with Give/Attendance, member attendance
  check/day/period/code, presbyter clocking/headcount/delegate. Profile: profile, Verify contact,
  notification settings, sign out. Short tab labels are their own glossary keys; screen titles use
  the USSD glossary's `full` forms; any deferred domain is hidden until it ships.
- **Mobile shell (Q14, settled).** Phone-native frame (status bar, app bar with series/church name
  and back, content, bottom tab bar, safe areas) sharing brand tokens and copy with the desktop
  portal only; no sidebar/topbar, no desktop DOM component reuse.
- **Copy and glossary (Q17, settled).** Mobile owns its typed copy map; a drift test asserts every
  shared key equals the USSD glossary's `full` form; mobile-only keys (loading, empty, error,
  offline, OTP, session-expired, deep-link) are owned by this spec. The USSD glossary module is not
  moved or shared across workspaces in Release 1. `short` forms stay USSD-only; wording changes
  are spec-first.
- **Dates.** Backend dates are UTC calendar dates; every 'today' uses UTC; `series.timezone` is
  the only override, and only for deciding 'today' for that series (AGENTS §4). Clients convert to
  local time.
- **Mock set and catalogue (Q15, settled).** Follow AGENTS §14: `mockups/mobile/` is tracked in
  the repository, cited by repo path, and every state is linked from `documents/mock-links.md`.
  The catalogue is the protected `documents/mock-claims/mobile.json` with the existing
  `signed`/`target`/`auto-signed` semantics; its creation commit carries a
  `documents/agents/protected-doc-reviews.json` entry and later edits go through `protected-writer`
  - reviewer re-record. The signed surface is the static phone-frame HTML/CSS wire-design
    prototype (Playwright capture at both viewports, `capture: "static-html"`; amended per
    next-steps grill Q2, owner 2026-12-26); the Expo-web Playwright capture later serves only as
    the zero-tolerance build baseline compared 1:1 against the signed mock; Maestro Android smoke
    is native evidence, never `signed`.
    `frame-check` analogue of `shell-check.mjs`; minimum states per screen: populated, loading,
    empty, error, offline where applicable, confirmation-sheet open, success. Numbers describe the
    rows (in GHS).
- **CI and gates (Q16, settled).** Two required mobile checks mirroring UI: **`mobile`** (format,
  lint, typecheck, tests, `expo export --platform web`, Playwright baseline) and **`mobile-e2e`**
  (Maestro Android smoke). Both jobs always run; only heavy steps are skipped as no-ops when no
  `mobile/**` or shared input changed. Add `mobile/**`, `openapi.json`, `mockups/mobile/**`,
  `documents/mock-claims/mobile.json` and the mobile shared inputs to
  `scripts/ci/classify-lanes.mjs` (owner's word before merge), made **path-specific** (round 2
  Q10): `documents/mock-claims/mobile.json` and `mockups/mobile/**` trigger the `mobile` lane and
  do not force UI lanes, while `documents/mock-claims/ussd.json` and the desktop catalogues keep
  their UI-lane behaviour; shared inputs (`openapi.json`, package manifests, workflow files)
  continue to trigger both lanes. **`verify:mobile` is standalone** (round 2 Q9): invoked by the
  required `mobile` CI check and locally by whoever touches mobile; root `npm run verify` /
  `verify:fast` do not chain it. Maestro runs at the declared floor (Android 8 / API 26) where the
  runner supports it, or the reason it cannot is recorded.
- **Numbered ACs and journey-state registry (round 2 Q8, settled).** The spec adopts numbered
  acceptance criteria (FR-MOB/AC-MOB per journey group) and a checked-in machine-readable
  journey-state registry — every USSD-derived and mobile-only state (loading, empty, error,
  offline, confirmation sheet, success, session-expired, deep-link landings, OTP, etc.) with state
  id, screen, mock-state id, AC id(s) and test id(s) — plus a completeness test asserting every
  journey state has a mock state, an AC and a test. Both are produced **before the mock round** and
  gate the first mock build.
- **Licences.** Every introduced package passes the §16 gate; Fluent's assets licence (fonts/icons)
  is recorded before porting any asset; Tamagui Pro-class commercial splits are denied by default;
  no MPL-2.0 in the recommended path.
- **Process.** The grill round is the `grill-flash` seat's (recorded in
  `documents/rounds/mobile-app-grill.md`); the answers above amend this spec; the spec review is
  recorded there; reopen questions go back to the grill seat, then the spec is re-reviewed and
  explicitly approved by the owner before any code.

## Requirements

### Shell & navigation

- **FR-MOB-1** The app renders every screen inside the phone-native mobile shell: status bar, app bar (series or church name and back), content region, bottom tab bar where applicable and safe areas.
- **FR-MOB-2** The bottom tab bar has exactly four destinations — Home, Give, Activities and Profile — with short tab labels as their own glossary keys, the USSD glossary `full` forms for screen titles, and a tab as a domain entry, never a numbered prompt.
- **FR-MOB-3** Home carries identity and attendance status, Notifications, Welfare & Services (eligible products and My services) and Register for anonymous callers.
- **FR-MOB-4** Give carries giving, pledges/redeem and My payments.
- **FR-MOB-5** Activities carries the date-grouped agenda, event detail with Give and Attendance actions, member attendance check/day/period/code and presbyter clocking, headcount and delegate.
- **FR-MOB-6** Profile carries profile, Verify contact, notification settings and sign out.
- **FR-MOB-7** Deferred domains (the six USSD V5 candidates and real-time/live views) are hidden until they ship.
- **FR-MOB-8** Mobile owns a typed copy map; shared keys equal the USSD glossary's `full` form, mobile-only keys are explicitly owned by this spec, and `short` forms stay USSD-only.
- **FR-MOB-9** Every journey that can meet loading, empty, error, offline, confirmation-sheet, success, session-expired or deep-link states has designed states for them, and every USSD terminal confirmation maps to a signed mobile success state.
- **FR-MOB-10** The app applies token-first Fluent 2 theme tokens (the `ocean`, `meadow`, `plum` ramps, neutrals, status tokens, light/dark) to thin React Native primitives, with no second component library and no copied Fluent fonts or icons in R1.

### Authentication & session

- **FR-MOB-11** Sign-in uses manual six-digit SMS OTP as the only phone proof: a typed phone number and typed code, no SMS Retriever or User Consent auto-read, and no WhatsApp OTP in R1.
- **FR-MOB-12** An OTP is single-use, short-lived, hashed at rest, delivered through the SMS port, and rate-limited in Postgres per phone and per IP with no account enumeration.
- **FR-MOB-13** Sign-in matches only an owned `member_contacts` phone/WhatsApp row; linked-only or unmatched numbers do not self-identify and stay anonymous.
- **FR-MOB-14** R1 has no self-service account creation and creates no member rows from the app.
- **FR-MOB-15** A successful OTP mints a revocable server-side member session credential stored in OS secure storage and sent as a bearer — never the API bearer and never a cookie.
- **FR-MOB-16** A member session has a 30-day idle lifetime with a 90-day absolute cap, slides on use, and requires SMS OTP re-authentication after expiry.
- **FR-MOB-17** Each session records an automatic device label (platform, device model/name where available, app version).
- **FR-MOB-18** The officer portal's member record has an audited `Sessions` panel listing live sessions (label, created, last used) with revoke-one and revoke-all.
- **FR-MOB-19** The app's Sign out revokes the current session and clears the session and local data; erasure goes through the documented member-purge path.
- **FR-MOB-20** A `401`/`403`, an expired session or a revoked session clears the session and shows the session-expired state leading to SMS OTP sign-in.
- **FR-MOB-21** Mobile never calls `POST /ussd/session` and never reuses USSD session state.

### Giving & commit keys

- **FR-MOB-22** Give offers today's valid events and the chosen event's active attachments/offerings under the USSD offering rules (detached, expired, skipped-on-date and opted-out excluded).
- **FR-MOB-23** The member enters an amount first and selects one or more offerings; one offering takes the whole amount silently, while several trigger a split editor in selection order that must sum to the amount.
- **FR-MOB-24** The confirmation sheet restates the split or action in lay terms using the text returned by the API, with a live split editor before it.
- **FR-MOB-25** A single-offering or split gift commits as one payment group with one gateway charge and one receipt; a split writes all child contributions in one transaction with deterministic child keys `<groupKey>:<n>`, all-or-nothing.
- **FR-MOB-26** On the confirmation sheet's first submit the app generates a random UUID v4 commit key and retains it with the frozen payload in memory/secure storage until the outcome is resolved, so a repeat submit or relaunch after timeout sends the same key.
- **FR-MOB-27** A new commit key starts only when the payload changes or a new commit begins; there is one in-flight commit, no offline queue, no server-issued key and no prepare endpoint.
- **FR-MOB-28** Identical replay of a commit key returns the same record and reference; the same key with a different payload answers `409 idempotency_conflict`, which the app surfaces clearly.
- **FR-MOB-29** All mobile money flows build only through the existing `PaymentGateway` port/stub, with real Pay disabled in production for giving, pledge redemption and member-paid subscriptions until named primary sources settle the open vendor questions.
- **FR-MOB-30** A member gift never prompts for a name, and a committed gift shows its API-returned confirmation code/reference on a success state with the lay restatement.

### Pledges

- **FR-MOB-31** A pledge is made on one existing offering of the chosen event with an amount and an expected date; a pledge is never an offering and never creates one, and multi-offering selection re-prompts with "Choose one offering".
- **FR-MOB-32** The follow-up officer is the member's active shepherd or an active presbyter the back office supplies with a reason; otherwise the pledge is refused with `officer_required`.
- **FR-MOB-33** The pledge confirmation reference is the commit idempotency key; no separate pledge reference is stored, and a past expected date is refused before any write.
- **FR-MOB-34** Redeem lists the member's own pending pledges and pays one through a single-offering payment group carrying the pledge, reusing its offering, event, amount and currency and exempt from event-active, attachment, offering-expiry and session-date gates.
- **FR-MOB-35** A pledge settles at most once: a second settlement answers `409 pledge_already_terminal`, and a failed or absent callback leaves the pledge pending.

### Payments summary

- **FR-MOB-36** My payments shows the member's own paid totals for the week to date (Monday start), quarter to date and year to date plus the last paid contribution's event, amount and date from one member-scoped aggregate.
- **FR-MOB-37** The Top events screen lists at most three events with the highest paid amount this year, ordered by paid amount then name, in the offering currency without FX.
- **FR-MOB-38** Payments totals count only paid member contributions; visitor gifts and non-paid contributions never appear.

### Welfare

- **FR-MOB-39** Welfare lists only products the member is eligible for and hides ineligible products rather than refusing them after entry, showing premium, period, payer and cover in lay terms.
- **FR-MOB-40** The Subscribe list contains only products whose `paymentMode` is `member`; a self-subscription resolves `paid_by` to `member` automatically, the member flow never asks who pays, and no self-subscription is offered for `either` or `church`-paid products.
- **FR-MOB-41** A `church`-paid plan is started or renewed only by the back office, never self-started, and appears in My services as "Paid by the church" with no payment.
- **FR-MOB-42** A household product asks "Cover dependents?" and lists eligible dependents up to `maxDependents` with allowed relationships, each an active member; coverage is stored as explicit rows and never inferred.
- **FR-MOB-43** My services shows each plan's status, payer, period, expiry and total claimed, and renders an unpaid period at `periodEnd` as Expired.
- **FR-MOB-44** Inherited cover appears in My services as inherited, labelled with the relationship from the covered member to the policyholder (spouse as Husband or Wife from gender), with the policyholder's identity in the shared label, read-only.

### Activities

- **FR-MOB-45** Activities opens a date-grouped agenda of today and upcoming applicable events ordered date → priority tier → start time → event number, with a week list, an "A date" DDMMYYYY entry and an event detail carrying Give and Attendance actions.
- **FR-MOB-46** A day with no applicable event shows "0 events today" and the next applicable day's count within a 14-day horizon ("1 event tomorrow", "N events in N days", or "No upcoming events"), with View and This week; an empty week says "0 events this week".
- **FR-MOB-47** A headcount-only event (`tracksMembers = false`) is listed in Activities with its current headcount and takes no per-member attendance, checks, codes or clock-ins.
- **FR-MOB-48** Backend dates are UTC calendar dates, every "today" uses UTC, and `series.timezone` is the only override for deciding "today" for that series; clients convert to local time.

### Attendance

- **FR-MOB-49** A member checks attendance for today, a specific day (DDMMYYYY) or a period (month, quarter or year) through one member-scoped aggregate that returns a count and per-event list and never fabricates absences.
- **FR-MOB-50** Attendance checks, codes and clock-ins apply only to member-trackable events.
- **FR-MOB-51** "I was present" redeems an officer-issued one-time six-digit `attendance_punch` code for the member's today session and refuses expired, used, voided or other-session codes; five failed attempts per phone in 15 minutes answer "Too many attempts" without revealing whether the code exists.
- **FR-MOB-52** The three six-digit code kinds — member-proof SMS OTP, officer-issued one-time code (`attendance_punch`/`registration`) and verify-contact code — are never conflated in UI, copy or behaviour.

### Presbyter clocking, headcount & delegation

- **FR-MOB-53** One Expo binary carries all member and presbyter journeys, and in-app presbyter actions are limited to USSD parity: clock-in for an actively shepherded member, senior-presbyter clock-in with the present-or-delegate rule, the four-lane new/correct headcount and session delegation; officer administration stays in the web portal.
- **FR-MOB-54** Presbyter surfaces are hidden unless server-returned `me` role facts include presbyter authority, the server still enforces every action, and the app never implies officer-wide register rights.
- **FR-MOB-55** Any presbyter may clock in a member they actively shepherd; a member outside their shepherding is refused with `not_shepherd`, and an already-clocked member with `already_clocked`.
- **FR-MOB-56** A senior presbyter may clock in any member for a session, and if not recorded present at that session must first delegate clocking duty for that session to another presbyter with a reason; the delegate may clock in for that session only, and the delegation expires with the session.
- **FR-MOB-57** Headcount offers the four lane entries Adult service, Children service, Visitors and Presbyters; Adult and Children preselect the session's last mode, specialised lanes neither read nor write that memory, and Mixed is retired (existing counts stay readable as "Mixed (retired)", no new Mixed count).
- **FR-MOB-58** Headcount entry uses a labelled three-number stepper with buckets 0–10,000 and total at most 30,000 (all-zero allowed), restates the count in lay terms before save, keeps one current count per mode, appends a new count with `asOf` now, and supersedes on correction while keeping the original `asOf` and recording who corrected it and when.
- **FR-MOB-59** A superseded headcount remains the valid record at its `asOf`, the register-derived `expected` stays separate and labelled "Roster", a headcount is never derived from or fed into per-member attendance or regularity, and a headcount is operator-only and never shown to a member.
- **FR-MOB-60** R1 is online-only for presbyter clock-in and headcount: an honest offline banner disables writes (no queued writes), reads may be cached in-process and labelled stale, and the offline queue is deferred to its own spec.

### Notifications & inbox

- **FR-MOB-61** The in-app inbox lists the member's notifications with unread state and paging, pending-first with the pending count while above zero, and shows "You have no notifications" when empty.
- **FR-MOB-62** Opening an inbox item shows the rendered body and marks it read; Mark read clears a pending item without opening it (no read-all).
- **FR-MOB-63** The member can mute this event or this period for 30, 90 or 365 days (including narrowed kinds), see muted items and unmute them.
- **FR-MOB-64** The member can block a channel for 30, 90 or 365 days with the same confirmation and audit, settable and liftable in app and portal; USSD's block list stays email/WhatsApp/SMS in R1 and push is blockable only in the app and portal.
- **FR-MOB-65** Alert settings shows muted items and blocked channels, states that inbox messages still arrive when a channel is blocked, and shows "Nothing muted"/"No channel blocked" for empty lists.

### Inbox push

- **FR-MOB-66** Event-notification push is a normal `push` delivery channel of the event-notifications fan-out pipeline (same plan revisions, templates, audience resolution, skip precedence, pg-boss retry/dead-letter and delivery log; inbox is the system of record; never a mobile-only sender), permitted-when-ready and not R1-committed.
- **FR-MOB-67** Mutes (including narrowed kinds), cadence, blocks and skip precedence filter push exactly as other deliveries; push has no guardian fallback — it goes only to the member's own registered devices and is `skipped/no_contact` when none is registered — and multiple devices per member are allowed.
- **FR-MOB-68** The push payload is a content-free nudge: fixed generic chrome plus a deep link/identifier to the specific inbox message, with no member name, event name, amount, flier or body; the app fetches the rendered inbox row only after authenticating.
- **FR-MOB-69** Push transport is direct FCM (Android) and APNs (iOS) behind a server-side `PushSender` port beside `NotificationSender` with no Expo Push Service relay, unconfigured = terminal `channel_unconfigured`, invalid-token 4xx revokes the token and marks the delivery `provider_rejected`, 5xx/timeouts retry via pg-boss, and no receipt polling or webhooks.
- **FR-MOB-70** `expo-notifications` is used client-side only for permission and device-token acquisition; device tokens are server-side session-scoped records (member, registering session, platform, device label, timestamps) with register/refresh/unregister on the member-auth gateway, removed on sign-out or session revocation.
- **FR-MOB-71** FCM/APNs (Google, Apple) are recorded data processors, and production push stays disabled until provider terms and the §16 Lane-A approval of `expo-notifications` (and accompanying Expo packages) are recorded, with the owning event-notifications spec Out-of-Scope and Deferred lines amended before any push code lands.

### Profile & verify contact

- **FR-MOB-72** Profile shows the shared identity label, member number, demographics, ministries, attendance regular status and shepherd ("Not assigned" when null) from the member-scoped profile aggregate.
- **FR-MOB-73** Profile → Verify contact only initiates through the existing verification `issue` service via the member gateway, shows the masked destination and expiry, and opens the acceptance-page link in the system browser via `Linking`.
- **FR-MOB-74** Verify-contact completion stays on the acceptance page (the single completion surface) where the member enters the six-digit code; there is no in-app verify-contact code entry.
- **FR-MOB-75** Verify-contact responses and failures use the glossary copy (`A code was sent to <mask>. Open the link we sent.`, too-soon, hourly-limit and not-sent errors).

### Anonymous register

- **FR-MOB-76** Anonymous registration enters a `registration` one-time code, first name and last name, creates only a pending registration request tied to the event session and code, and returns a reference to show at the desk with no member row created.
- **FR-MOB-77** A registration code is refused when expired, used, voided or for another session, and five failed attempts per phone in 15 minutes answer "Too many attempts" without revealing whether the code exists.
- **FR-MOB-78** Registration approval (supplying the member number) and rejection are portal actions; approval is the only path that creates the member, and anonymous Attendance stays member-only.

### Anonymous visitor giving & anonymous activities

- **FR-MOB-79** Anonymous Activities browsing shows a date-grouped agenda limited to events visible to anonymous callers and is served through an explicitly allowlisted unauthenticated route with its own rate limit.
- **FR-MOB-80** Anonymous visitor giving runs event → amount → offering(s) → visitor name and phone → confirmation, prompting for the visitor's name before the amount, sending `visitorName` and `visitorPhone` against the existing contribution contract with the phone hashed server-side under `VISITOR_PHONE_PEPPER` and no member record created.
- **FR-MOB-81** Anonymous visitor giving and anonymous Activities use explicitly allowlisted unauthenticated app routes with their own rate limits; anonymous Attendance remains member-only.

### Privacy, security & gateway

- **FR-MOB-82** Member traffic uses dedicated `/member-auth/*` (OTP request/verify/me/logout) and `/member-gateway/v1/*` endpoints built on the shared in-process rewrite helper, never shared officer `/auth/*`/`/gateway/v1/*` and never the API `/v1` directly.
- **FR-MOB-83** The member gateway validates the member session, allows only an explicit allowlist of member-safe `/v1` routes (unlisted routes refused; anonymous routes allowlisted and rate-limited), and rejects a request without a valid member session.
- **FR-MOB-84** The member gateway injects the API bearer server-side and never returns it; the app bundle and `EXPO_PUBLIC_*` contain no API bearer, session secret or provider key, exposing only public `EXPO_PUBLIC_GATEWAY_URL` and build/profile identifiers, with local `.env.local` ignored and staging/production EAS profiles separated.
- **FR-MOB-85** The member gateway discards any client-supplied `X-Actor-Id` and derives `X-Actor-Id = member:<memberNo>` on every write; presbyter actions are authorised server-side by role facts, and presbyter actions without server role facts are refused.
- **FR-MOB-86** Every member-scoped path or body `memberNo` is pinned to the session's own member and a mismatch is refused.
- **FR-MOB-87** Personal-data responses carry `Cache-Control: no-store`, and no raw phone number is stored, returned or logged by visitor giving or registration.
- **FR-MOB-88** `expo-secure-store` holds only the member session credential, pending commit key with frozen payload and push device-token metadata; the query cache is in memory only (no persistent cache, SQLite or AsyncStorage), TanStack Query keys are scoped by member/session, and sign-out, expiry or revocation clears all secure entries and `queryClient.clear()`.
- **FR-MOB-89** R1 uses no SSE, WebSocket, `EventSource` or background polling timers; reads are request/response refreshed on app foreground/reconnect, pull-to-refresh and post-mutation invalidation, with a 30-second stale time, at most two retries on 5xx only and no write retry.
- **FR-MOB-90** The app never handles real money initiation beyond the confirmation sheet and stub `PaymentGateway`; no deep link or aggregator is chosen by guess.

### Accessibility & error boundary

- **FR-MOB-91** The UI composes the RN-core token-first primitive inventory (Screen/AppBar, Text, Button, TextField with field error, Card/ListRow, Badge, Spinner/Skeleton, MessageBar/Banner, BottomSheet/Dialog including the confirmation sheet, Stepper, Checkbox/Switch, segmented/chip selector, EmptyState, Divider) with no third-party UI kit.
- **FR-MOB-92** A root error boundary whose fallback uses RN-core `Text`/`Pressable` and static token values (never the failed theme/provider tree) plus route-level reset renders when a screen fails.
- **FR-MOB-93** Accessibility baseline: accessible roles/labels/hints, minimum 44pt/48dp tap targets, screen-reader ordering/grouping, dynamic type without truncating critical amounts or actions, AA contrast, no colour-only status and reduced-motion support.
- **FR-MOB-94** The mobile theme ports the three brand ramps with mobile `brand.test.ts` copies guarding strictly increasing luminance and WCAG AA stops 70/80 and 90–110.
- **FR-MOB-95** Forms validate with mobile-owned Zod schemas type-checked against the generated request/response types on blur/submit and before the confirmation sheet, with the server authoritative and problem+json `code`/422/409 mapped to field and global errors via copy-map strings; no new form library is added in R1.

### Deep links

- **FR-MOB-96** The Expo Router route graph has an `(auth)` group for OTP request/verify, a `(tabs)` group for Home/Give/Activities/Profile with nested journey screens, an unauthenticated group for anonymous registration, visitor giving and anonymous Activities, a presbyter group hidden unless server role facts include presbyter authority, and a modal/sheet group for confirmation sheets.
- **FR-MOB-97** R1 deep links use the custom scheme `memberregistrations://`; Universal Links/App Links are added only once domain feasibility is verified.
- **FR-MOB-98** An unauthenticated deep link redirects to OTP sign-in and resumes the intended target after sign-in, clearing resume targets on sign-out.
- **FR-MOB-99** A push nudge opens an authenticated inbox-message route that fetches the rendered message after authentication; an unknown message shows a landing/not-found state and the link carries no content.
- **FR-MOB-100** The Verify-contact acceptance page opens in the system browser via `Linking`, with no in-app browser package in R1.

### Observability, verification & read/write split

- **FR-MOB-101** Missing member self-service endpoints are added to `member-registrations-api.md`, the Zod contract and the committed `openapi.json` snapshot before the mobile track branches; mobile types are generated by `openapi-typescript` at `mobile/src/api/schema.d.ts` and a contract-drift check fails the build when `openapi.json` and the committed types disagree.
- **FR-MOB-102** `/member-auth/*` and `/member-gateway/v1/*` are wrapped in a thin typed fetch client (no generated runtime client).
- **FR-MOB-103** Standalone `npm run verify:mobile` runs mobile `format:check`, lint, typecheck, tests, contract-drift, `expo export --platform web` and Playwright baseline verify; root `verify`/`verify:fast` do not chain it and root `format:check` chains mobile `format:check`.
- **FR-MOB-104** Mobile unit/component/journey-hook tests use `jest-expo` + React Native Testing Library against a fake gateway fetch with no pixel assertions; root Vitest remains the only runner for `tests/api`, `tests/queue` and `tests/meta`.
- **FR-MOB-105** Root `verify` requires the backend acceptance matrix for `/member-auth/*`, `/member-gateway/v1/*`, idempotency replays/409 and the push channel matrix, including RNTL commit-key persistence/timeout replay tests.
- **FR-MOB-106** Playwright capture/verify configs cover the two signed viewports (360×740 governing and 390×844) with pinned locale/timezone/reduced-motion/deviceScaleFactor, animations disabled, baselines captured and verified in `mcr.microsoft.com/playwright:v1.64.1-noble`, zero-tolerance compare (`maxDiffPixels: 0`) in the required `mobile` check, and Expo-web Playwright is baseline-only.
- **FR-MOB-107** `mobile-e2e` runs one Maestro smoke flow on an Android debug build against a deterministic local fixture gateway (seeded member and presbyter, no production test hook) covering launch, OTP sign-in, inbox open, one presbyter-gated surface and the offline banner, on API 26 where supported or the lowest supported API level with the reason recorded.
- **FR-MOB-108** CI adds `mobile` to the `changes` job outputs with a fail-safe `mobile=true` default, always creates required `mobile` and `mobile-e2e` jobs (no job-level `if`), keeps `npm ci` unconditional, gates heavy steps on `needs.changes.outputs.mobile != 'false'` with a no-op echo step when false, and runs the `mobile` job in the pinned Playwright container.
- **FR-MOB-109** `scripts/ci/classify-lanes.mjs` plus its meta-gating test are extended path-specifically: `documents/mock-claims/mobile.json` and `mockups/mobile/**` trigger the `mobile` lane without forcing UI lanes, `documents/mock-claims/ussd.json` and desktop catalogues keep UI-lane behaviour, and shared inputs (`openapi.json`, package manifests, workflow files) trigger both lanes.
- **FR-MOB-110** `mockups/mobile/` is tracked, linked from `documents/mock-links.md` and holds one live PNG per state in the phone shell at both signed viewports with GHS numbers that describe the rows; the protected catalogue `documents/mock-claims/mobile.json` records hash, `surface: "mobile"`, `viewport`, `capture` and `target`/`signed`/`auto-signed` semantics, with Maestro capture never `signed`.
- **FR-MOB-111** Journey-state registry `documents/specs/mobile-journey-states.json` records every journey state's id, screen, mock-state id, AC-MOB id(s) and test id(s) as `<repo-relative path>::<title>`, with a completeness test asserting every registry state has a mock state, at least one AC-MOB and one real test title and every mobile catalogue state is in the registry; table and registry are produced before the mock round.
- **FR-MOB-112** `scripts/round/mock-claims.mjs` `acIdOf`/`resolveAnchor` recognise `AC-MOB-\d+[a-z]?`, meta-tests enforce the mobile catalogue, registry completeness and copy-map drift, and `scripts/check-round.mjs` counts `mobile/**` source as code, applies a Tier 1 floor, requires a `## Mock sign-off` row and `Mock coverage:` line for mobile surface changes, and enforces `mobile/package.json` §16 introduction records.
- **FR-MOB-113** The signed mock is the static phone-frame HTML/CSS wire-design capture at both viewports (`capture: "static-html"`; amended per next-steps grill Q2, owner 2026-12-26), with the Expo-web Playwright capture serving only as the zero-tolerance build baseline compared 1:1 against it and the Maestro Android capture as native smoke evidence only; every screen has at minimum populated, loading, empty, error, offline where applicable, confirmation-sheet open and success states.
- **FR-MOB-114** The declared OS floor is Android 8 (API 26) and iOS 16, adopting the pinned Expo SDK's floor and recording the change if higher; distribution starts on Play closed testing and TestFlight and promotes the same binary to public stores once compliance is complete; USSD stays live as the primary channel.
- **FR-MOB-115** Expo Updates delivers only non-native JS/styling/image fixes on channel-separated staging/production tracks gated on the full mobile checks and signed baseline with rollback; native, permission or SDK changes ship a new binary; production OTA stays off until EAS Update pricing/terms and current store policy are verified and recorded.
- **FR-MOB-116** Every new mobile package passes the §16 gate (feature scoring, licence evidence, owner approval naming package, major line and workspace), Fluent's assets licence is recorded before porting any asset, and Tamagui Pro-class commercial splits are denied by default with no MPL-2.0 in the recommended path.
- **FR-MOB-117** The optional read database is a provider-managed read-only replica of the single write primary in the same Neon project/region via `DATABASE_READ_URL` (unset = single-database mode); no NoSQL read store is built or provisioned in R1 and no second vendor or cache is added.
- **FR-MOB-118** Reads are routed by a closed allowlist with write default: auth, sessions, device tokens, security reads, USSD session/nonce/rate-limit, idempotency, writes, transactions, payment callbacks and write responses stay on the write database; allowlisted mobile/USSD domain reads, anonymous public reads and ordinary portal reads/reports may use the replica when set and healthy.
- **FR-MOB-119** Write responses come from the write database, the acting member/USSD session is pinned to the write database until the 2-second lag budget plus margin elapses, and reads fall back to the write database whenever the replica is unset, unreachable, slower than bounded timeouts, over the lag budget or schema-behind; `/health` pass/fail stays on the write database and no stale label is shown for replica reads within budget.
- **FR-MOB-120** Migrations run only against the write database with PGlite tests using one embedded database aliased to the write handle; spy/fake read-handle routing, fallback and migration-order tests, `/health` replica/single mode logging, monitoring/alerts and the staging replication smoke with disable-replica fallback drill are required before enabling the variable.

## Acceptance Criteria

Each criterion is testable and references at least one requirement.

### AC-MOB-1: **Given** any mobile screen, **When** it renders, **Then** it is inside one phone-native shell with status bar, app bar (series or church name and back), content region, bottom tab bar where tabs apply and safe areas, and no desktop sidebar or topbar. (FR-MOB-1)

### AC-MOB-2: **Given** an authenticated member, **When** the tab bar and entry points render, **Then** exactly four tabs Home, Give, Activities and Profile appear with short labels and USSD glossary full-form screen titles; Home carries identity/attendance, Notifications, Welfare & Services and Register, Give carries giving/pledges/My payments, Activities carries agenda/event detail/attendance/presbyter entries and Profile carries profile/Verify contact/notification settings/sign out; deferred domains are not reachable. (FR-MOB-2, FR-MOB-3, FR-MOB-4, FR-MOB-5, FR-MOB-6, FR-MOB-7)

### AC-MOB-3: **Given** the mobile copy map, **When** the drift test compares it with the USSD glossary, **Then** every shared key equals the USSD `full` form, mobile-only keys are explicitly owned and `short` forms are absent from mobile. (FR-MOB-8)

### AC-MOB-4: **Given** a journey that can meet loading, empty, error, offline, confirmation-sheet, success, session-expired or deep-link states, **When** each state is exercised, **Then** the designed state renders and every USSD terminal confirmation lands on a success state. (FR-MOB-9)

### AC-MOB-5: **Given** the app theme, **When** any primitive renders in light or dark mode, **Then** it uses the three brand ramps and Fluent 2 neutral/status tokens on RN primitives, no second component library is present and no copied Fluent font or icon asset ships. (FR-MOB-10)

### AC-MOB-6: **Given** the sign-in screen, **When** a member signs in, **Then** they type a phone number and six-digit SMS code with no SMS auto-read or WhatsApp OTP; the OTP is single-use, short-lived, hashed at rest, delivered via the SMS port and rate-limited in Postgres per phone and per IP without revealing whether an account exists. (FR-MOB-11, FR-MOB-12)

### AC-MOB-7: **Given** a phone number matching only a linked contact or no owned contact, **When** OTP sign-in is attempted, **Then** no member session is minted and the caller stays anonymous, and no member row or account is created. (FR-MOB-13, FR-MOB-14)

### AC-MOB-8: **Given** a valid OTP for an owned `member_contacts` phone/WhatsApp row, **When** verification succeeds, **Then** a revocable server-side member session is minted, its credential is stored only in OS secure storage and sent as a bearer (never the API bearer or a cookie), with a 30-day idle/90-day absolute sliding lifetime and SMS OTP required after expiry. (FR-MOB-15, FR-MOB-16)

### AC-MOB-9: **Given** a member session, **When** it is created and viewed in the officer portal's member `Sessions` panel, **Then** it carries a device label (platform, device model/name, app version) with created and last-used times, and an authenticated officer can revoke one session or all sessions with audited entries. (FR-MOB-17, FR-MOB-18)

### AC-MOB-10: **Given** a signed-in member, **When** they sign out, **Then** the current session is revoked and secure entries and local data are cleared, a later request with the revoked credential is rejected, and erasure remains through the member-purge path. (FR-MOB-19)

### AC-MOB-11: **Given** a session that is expired, revoked or answered `401`/`403`, **When** the app receives it, **Then** the session is cleared and the session-expired state leads to SMS OTP sign-in; and the app never calls `POST /ussd/session` or reuses USSD session state. (FR-MOB-20, FR-MOB-21)

### AC-MOB-12: **Given** today's valid events, **When** the member picks one in Give, **Then** only active attachments of that event (minus detached, expired, skipped on that date or opted-out) are offered. (FR-MOB-22)

### AC-MOB-13: **Given** an amount and one selected offering, **When** the member proceeds, **Then** the whole amount goes to that offering without a split editor; **Given** several offerings, **Then** a split editor follows selection order and refuses a split that does not sum to the amount. (FR-MOB-23)

### AC-MOB-14: **Given** a split or single gift, **When** the confirmation sheet opens, **Then** it renders the lay restatement text returned by the API, and the live split editor before it reflects each offering's share. (FR-MOB-24)

### AC-MOB-15: **Given** a split gift commit, **When** it succeeds, **Then** one payment group exists with one gateway charge and one receipt, all child contributions are written in one transaction with deterministic keys `<groupKey>:<n>`, and no partial group is visible. (FR-MOB-25)

### AC-MOB-16: **Given** the confirmation sheet's first submit, **When** the request times out and the member repeats the submit or relaunches, **Then** the same client-generated UUID v4 commit key and frozen payload are sent, the identical replay returns the same record and reference, and the pending key is retained in secure storage until the outcome resolves. (FR-MOB-26)

### AC-MOB-17: **Given** a resolved or changed payload, **When** the member changes the payload or begins a new commit, **Then** a new commit key is generated, only one commit is in flight at a time, no offline queue exists and no server-issued key or prepare endpoint is called. (FR-MOB-27)

### AC-MOB-18: **Given** a commit key already used with a different payload, **When** it is submitted again, **Then** the API answers `409 idempotency_conflict` and the app surfaces the conflict clearly. (FR-MOB-28)

### AC-MOB-19: **Given** production configuration, **When** any mobile money flow runs, **Then** it uses only the existing `PaymentGateway` port/stub with real Pay disabled for giving, pledge redemption and member-paid subscriptions, and no deep-link or aggregator is chosen. (FR-MOB-29, FR-MOB-90)

### AC-MOB-20: **Given** a member gift, **When** the member gives, **Then** no name prompt appears and the success state shows the API-returned confirmation code/reference with the lay restatement. (FR-MOB-30)

### AC-MOB-21: **Given** a pledge form on one existing offering with an amount and expected date, **When** the member has selected more than one offering, **Then** the app re-prompts "Choose one offering" without splitting; and a past expected date is refused before any write. (FR-MOB-31, FR-MOB-33)

### AC-MOB-22: **Given** no active shepherd or supplied presbyter, **When** a pledge is submitted, **Then** it is refused with `officer_required`; **Given** an eligible officer, **Then** the pledge is stored without creating an offering and its confirmation reference is the commit idempotency key with no separate pledge reference. (FR-MOB-32, FR-MOB-33)

### AC-MOB-23: **Given** a member with pending pledges, **When** they redeem one, **Then** a single-offering payment group carrying the pledge is created with the original offering, event, amount and currency, exempt from event-active, attachment, offering-expiry and session-date gates, and a failed or absent callback leaves the pledge pending. (FR-MOB-34, FR-MOB-35)

### AC-MOB-24: **Given** an already-settled pledge, **When** redemption or settlement is repeated, **Then** it settles at most once and a second settlement answers `409 pledge_already_terminal`. (FR-MOB-35)

### AC-MOB-25: **Given** a member's paid contributions, **When** My payments loads, **Then** it shows week (Monday start), quarter and year paid totals plus last paid event, amount and date from the single member-scoped aggregate, counting only paid member contributions and excluding visitor gifts. (FR-MOB-36, FR-MOB-38)

### AC-MOB-26: **Given** a year of paid contributions, **When** Top events opens, **Then** at most three events with the highest paid amount this year appear ordered by paid amount then name in the offering currency with no FX. (FR-MOB-37)

### AC-MOB-27: **Given** a member's eligibility, **When** Welfare opens, **Then** only eligible products appear with premium, period, payer and cover in lay terms, and ineligible products are hidden rather than refused after entry. (FR-MOB-39)

### AC-MOB-28: **Given** eligible products, **When** Subscribe is shown, **Then** it contains only `paymentMode: member` products, a self-subscription resolves `paid_by = member` with no who-pays prompt, and `either` or `church`-paid products are not offered for self-subscription; a church-paid plan appears in My services as "Paid by the church" with no payment. (FR-MOB-40, FR-MOB-41)

### AC-MOB-29: **Given** a household product, **When** the member chooses to cover dependents, **Then** only eligible active dependents up to `maxDependents` with allowed relationships can be selected, and coverage is persisted as explicit rows. (FR-MOB-42)

### AC-MOB-30: **Given** owned and inherited plans, **When** My services loads, **Then** each shows status, payer, period and expiry, an unpaid period at `periodEnd` shows Expired, and inherited cover is read-only and labelled with the relationship (spouse as Husband or Wife from gender) and the policyholder's shared identity label. (FR-MOB-43, FR-MOB-44)

### AC-MOB-31: **Given** applicable events, **When** Activities opens, **Then** events are grouped by date and ordered date → priority tier → start time → event number, with a week list, an "A date" DDMMYYYY entry and an event detail carrying Give and Attendance actions. (FR-MOB-45)

### AC-MOB-32: **Given** a day with no applicable event, **When** Activities opens, **Then** it says "0 events today" and names the next applicable day's count within a 14-day horizon ("1 event tomorrow", "N events in N days", or "No upcoming events") with View and This week, and an empty week says "0 events this week". (FR-MOB-46)

### AC-MOB-33: **Given** a headcount-only event (`tracksMembers = false`), **When** it is listed, **Then** Activities shows it with its current headcount and offers no attendance, code or clock-in action. (FR-MOB-47)

### AC-MOB-34: **Given** a timezone-set series and UTC backend dates, **When** "today" is computed, **Then** it uses UTC, or `series.timezone` only for that series, clients convert display to local time, and no timezone-shifted date is sent to the API. (FR-MOB-48)

### AC-MOB-35: **Given** a member, **When** they check attendance for today, a specific DDMMYYYY day or a period (month, quarter or year), **Then** one member-scoped aggregate returns the count and per-event list with no fabricated absences, applying only to member-trackable events. (FR-MOB-49, FR-MOB-50)

### AC-MOB-36: **Given** an officer-issued `attendance_punch` code, **When** the member redeems it for today's session, **Then** attendance is punched; an expired, used, voided or wrong-session code is refused, and five failed attempts per phone in 15 minutes answer "Too many attempts" without revealing whether the code exists. (FR-MOB-51)

### AC-MOB-37: **Given** the three six-digit code kinds, **When** an OTP, attendance/registration code or verify-contact flow renders, **Then** they are never conflated in UI, copy or behaviour and only the flow's own kind is accepted. (FR-MOB-52)

### AC-MOB-38: **Given** a server `me` response without presbyter role facts, **When** the app renders, **Then** presbyter surfaces are hidden, any deeper presbyter action is refused by the server, and officer administration is absent from the app. (FR-MOB-53, FR-MOB-54)

### AC-MOB-39: **Given** a presbyter, **When** they clock in an actively shepherded member, **Then** attendance is recorded; a member outside their shepherding is refused with `not_shepherd` and an already-clocked member with `already_clocked`. (FR-MOB-55)

### AC-MOB-40: **Given** a senior presbyter not recorded present at a session, **When** they clock in another member, **Then** they must first delegate clocking duty for that session to another presbyter with a reason; the delegate can clock in for that session only and the delegation expires with the session. (FR-MOB-56)

### AC-MOB-41: **Given** the headcount lanes, **When** the presbyter opens Headcount, **Then** Adult service, Children service, Visitors and Presbyters are offered, Adult and Children preselect the session's last mode, specialised lanes neither read nor write that memory, Mixed is not offered for a new count and an existing Mixed count stays readable as "Mixed (retired)". (FR-MOB-57)

### AC-MOB-42: **Given** a lane, **When** the presbyter records a new count or a correction, **Then** the labelled three-number stepper enforces buckets 0–10,000 and total at most 30,000 (all-zero allowed), restates in lay terms before save, a new count appends with `asOf` now with one current count per mode, and a correction supersedes keeping the original `asOf` and records who corrected it and when. (FR-MOB-58)

### AC-MOB-43: **Given** a superseded headcount, **When** it is read, **Then** it remains the valid record at its `asOf`; `expected` stays separate labelled "Roster", headcount is never derived from or fed into attendance or regularity, and no member surface shows aggregate headcount. (FR-MOB-59)

### AC-MOB-44: **Given** the device is offline, **When** a presbyter attempts clock-in or headcount, **Then** an honest offline banner is shown, writes are disabled and nothing is queued; reads may be cached in-process and labelled stale. (FR-MOB-60)

### AC-MOB-45: **Given** notifications exist, **When** the inbox opens, **Then** they list with unread state and paging, pending-first with pending count while above zero; **Given** none, **Then** "You have no notifications" is shown. (FR-MOB-61)

### AC-MOB-46: **Given** a pending inbox item, **When** it is opened, **Then** the rendered body shows and the item is marked read; Mark read clears a pending item without opening it and no read-all action exists. (FR-MOB-62)

### AC-MOB-47: **Given** an inbox item, **When** the member mutes this event or this period for 30, 90 or 365 days, **Then** the mute is recorded (including narrowed kinds) and appears in muted items, where it can be unmuted. (FR-MOB-63)

### AC-MOB-48: **Given** notification settings, **When** the member blocks a channel for 30, 90 or 365 days, **Then** the block is recorded with the same confirmation and audit and is liftable in app and portal, inbox rows still arrive, USSD's block list stays email/WhatsApp/SMS and push is blockable in app and portal. (FR-MOB-64, FR-MOB-65)

### AC-MOB-49: **Given** an eligible event notification, **When** the fan-out runs with the `push` channel ready, **Then** it uses the event-notifications pipeline (templates, audience, skip precedence, pg-boss retry/DLQ, delivery log), the inbox remains the system of record, and the channel is permitted-when-ready rather than R1-committed. (FR-MOB-66)

### AC-MOB-50: **Given** push delivery, **When** mutes (including narrowed kinds), cadence, blocks or skip precedence apply, **Then** they filter push as other deliveries; without a registered device the delivery is `skipped/no_contact` with no guardian fallback, only the member's own devices receive it, and multiple devices per member are allowed. (FR-MOB-67)

### AC-MOB-51: **Given** a push is built and sent, **When** the provider payload is inspected, **Then** it is a content-free nudge with fixed generic chrome and a deep link/identifier to the specific inbox message, containing no member name, event name, amount, flier or body, and the app fetches the rendered inbox row only after authenticating. (FR-MOB-68)

### AC-MOB-52: **Given** the push transport, **When** the sender is configured, unconfigured, or answers 4xx or 5xx, **Then** direct FCM/APNs is used behind `PushSender` with no Expo relay, unconfigured is terminal `channel_unconfigured`, an invalid-token 4xx revokes the token and marks `provider_rejected`, 5xx/timeouts retry via pg-boss, and no receipt polling or webhooks exist. (FR-MOB-69)

### AC-MOB-53: **Given** a signed-in device, **When** push permission is granted, **Then** `expo-notifications` is used only for permission and token acquisition, the token is stored server-side as a session-scoped record (member, registering session, platform, device label, timestamps) with register/refresh/unregister on the member-auth gateway, multiple devices are allowed, and sign-out or session revocation removes the token. (FR-MOB-70)

### AC-MOB-54: **Given** production configuration, **When** push is considered for release, **Then** FCM/APNs are recorded data processors and production push stays disabled until provider terms and the §16 Lane-A approval of `expo-notifications` and accompanying Expo packages are recorded, with the owning spec's Out-of-Scope and Deferred lines amended before any push code. (FR-MOB-71)

### AC-MOB-55: **Given** a signed-in member, **When** Profile opens, **Then** it shows the shared identity label, member number, demographics, ministries, attendance regular status and shepherd ("Not assigned" when null) from the member-scoped aggregate. (FR-MOB-72)

### AC-MOB-56: **Given** the Verify contact action, **When** the member taps it, **Then** the app only initiates through the existing verification `issue` service via the member gateway, shows the masked destination and expiry, and opens the acceptance-page link in the system browser via `Linking` with no in-app code entry. (FR-MOB-73, FR-MOB-74, FR-MOB-100)

### AC-MOB-57: **Given** Verify contact responses, **When** the code is sent, too soon, over the hourly limit or not sent, **Then** the matching glossary copy is shown (`A code was sent to <mask>. Open the link we sent.` and the too-soon, hourly-limit and not-sent errors). (FR-MOB-75)

### AC-MOB-58: **Given** an anonymous caller with a `registration` code, **When** they enter the code plus first and last name, **Then** only a pending registration request tied to the event session and code is created with a reference to show at the desk and no member row exists. (FR-MOB-76)

### AC-MOB-59: **Given** a registration code, **When** it is expired, used, voided or for another session, **Then** it is refused; five failed attempts per phone in 15 minutes answer "Too many attempts" without revealing whether the code exists, and anonymous Attendance is not offered. (FR-MOB-77, FR-MOB-78)

### AC-MOB-60: **Given** a pending registration request, **When** it is approved or rejected, **Then** that is done only in the portal and approval is the only path that creates a member. (FR-MOB-78)

### AC-MOB-61: **Given** an anonymous caller, **When** they browse anonymous Activities, **Then** a date-grouped agenda limited to events visible to anonymous callers loads through an allowlisted unauthenticated route with its own rate limit. (FR-MOB-79, FR-MOB-81)

### AC-MOB-62: **Given** anonymous visitor giving, **When** the visitor completes event → amount → offering(s) → visitor name and phone → confirmation, **Then** the name is requested before the amount, `visitorName` and `visitorPhone` are submitted against the existing contribution contract, the phone is hashed server-side under `VISITOR_PHONE_PEPPER` and never stored raw or logged, no member row is created, and the payment gate stays stub-only. (FR-MOB-80, FR-MOB-81, FR-MOB-87)

### AC-MOB-63: **Given** member app traffic, **When** requests are inspected, **Then** they go only to `/member-auth/*` and `/member-gateway/v1/*` (never officer namespaces or `/v1` directly), the gateway validates the member session, allows only the explicit member-safe allowlist (unlisted refused; anonymous routes allowlisted and rate-limited), and never returns the API bearer. (FR-MOB-82, FR-MOB-83, FR-MOB-84)

### AC-MOB-64: **Given** the production bundle and configuration, **When** the bundle, `EXPO_PUBLIC_*` values and storage are searched, **Then** no API bearer, session secret or provider key appears, only public `EXPO_PUBLIC_GATEWAY_URL` and build/profile identifiers exist, `.env.local` is ignored and staging/production EAS profiles are separate. (FR-MOB-84)

### AC-MOB-65: **Given** a member write, **When** the gateway forwards it, **Then** any client-supplied `X-Actor-Id` is discarded and the forwarded actor is `member:<memberNo>`; presbyter actions without server role facts are refused. (FR-MOB-85)

### AC-MOB-66: **Given** a member-scoped request, **When** its path or body `memberNo` differs from the session's own member, **Then** the gateway refuses it and no data leaks across members. (FR-MOB-86)

### AC-MOB-67: **Given** a personal-data response, **When** its headers are inspected, **Then** `Cache-Control: no-store` is present and no raw phone number is stored, returned or logged. (FR-MOB-87)

### AC-MOB-68: **Given** a signed-in session, **When** the cache and storage are inspected, **Then** secure storage holds only the member session credential, pending commit key/frozen payload and push token metadata, the query cache is in memory only with member/session-scoped keys, and sign-out, expiry or revocation clears all secure entries and `queryClient.clear()`. (FR-MOB-88)

### AC-MOB-69: **Given** the running app, **When** traffic and timers are observed, **Then** there is no SSE, WebSocket, `EventSource` or background polling timer, reads refresh on foreground/reconnect, pull-to-refresh and post-mutation invalidation, stale time is 30 seconds, retries are at most two on 5xx only and writes are never retried. (FR-MOB-89)

### AC-MOB-70: **Given** the UI primitives, **When** any screen is composed, **Then** it uses only the RN-core token-first primitive inventory (Screen/AppBar, Text, Button, TextField, Card/ListRow, Badge, Spinner/Skeleton, MessageBar/Banner, BottomSheet/Dialog including the confirmation sheet, Stepper, Checkbox/Switch, segmented/chip selector, EmptyState, Divider) with no third-party UI kit. (FR-MOB-91)

### AC-MOB-71: **Given** a rendering failure inside a screen, **When** the root error boundary catches it, **Then** the fallback renders with RN-core `Text`/`Pressable` and static token values independent of the failed theme/provider tree and offers a route-level reset. (FR-MOB-92)

### AC-MOB-72: **Given** any screen, **When** accessibility is audited, **Then** roles/labels/hints are present, tap targets are at least 44pt/48dp, screen-reader ordering and grouping is correct, dynamic type does not truncate critical amounts or actions, contrast meets AA, status is never colour-only and reduced motion is respected. (FR-MOB-93)

### AC-MOB-73: **Given** the ported brand ramps, **When** the mobile brand test runs, **Then** strictly increasing luminance and WCAG AA stops 70/80 and 90–110 hold and the three ramps match the portal values. (FR-MOB-94)

### AC-MOB-74: **Given** a form, **When** a field is blurred/submitted or the confirmation sheet is about to open, **Then** mobile-owned Zod schemas type-checked against generated types validate it, the server stays authoritative, problem+json `code`/422/409 map to field and global copy-map errors, and no new form library is used. (FR-MOB-95)

### AC-MOB-75: **Given** the route graph, **When** routes are enumerated, **Then** `(auth)`, `(tabs)`, unauthenticated, presbyter (hidden without server role facts) and modal/sheet groups exist as settled. (FR-MOB-96)

### AC-MOB-76: **Given** an unauthenticated `memberregistrations://` deep link, **When** the app opens, **Then** it redirects to OTP sign-in and resumes the intended target after sign-in, clearing resume targets on sign-out; Universal Links/App Links are not used in R1. (FR-MOB-97, FR-MOB-98)

### AC-MOB-77: **Given** a push nudge, **When** it is tapped, **Then** the app authenticates and opens the inbox-message route that fetches the rendered message, and an unknown message shows a landing/not-found state with no content in the link. (FR-MOB-99)

### AC-MOB-78: **Given** `openapi.json` and the committed `mobile/src/api/schema.d.ts`, **When** they disagree or a required member endpoint is missing from the API spec, Zod contract or OpenAPI snapshot, **Then** the contract-drift check fails the build and the mobile track does not branch without the contract; the typed fetch client wraps only `/member-auth/*` and `/member-gateway/v1/*` with no generated runtime client. (FR-MOB-101, FR-MOB-102)

### AC-MOB-79: **Given** `npm run verify:mobile`, **When** it runs, **Then** it runs mobile format:check, lint, typecheck, tests, contract-drift, `expo export --platform web` and Playwright baseline verify, and is not chained from root `verify`/`verify:fast`, while root `format:check` chains mobile format check. (FR-MOB-103)

### AC-MOB-80: **Given** the test runners, **When** mobile tests run, **Then** `jest-expo` + RNTL exercise unit/component/journey hooks against a fake gateway fetch with no pixel assertions, root Vitest remains the only runner for `tests/api`, `tests/queue` and `tests/meta`, and root verify requires the backend acceptance matrix plus RNTL commit-key persistence/timeout replay tests. (FR-MOB-104, FR-MOB-105)

### AC-MOB-81: **Given** the Playwright baseline pair, **When** it verifies, **Then** both viewports 360×740 (governing) and 390×844 render with pinned locale/timezone/reduced-motion/deviceScaleFactor and animations disabled in `mcr.microsoft.com/playwright:v1.64.1-noble`, compare at `maxDiffPixels: 0` in the required `mobile` check, and Expo-web Playwright stays baseline-only. (FR-MOB-106)

### AC-MOB-82: **Given** the `mobile-e2e` job, **When** the Maestro smoke runs, **Then** one flow on an Android debug build against the deterministic local fixture gateway covers launch, OTP sign-in, inbox open, one presbyter-gated surface and the offline banner on API 26 where supported or the lowest supported API level with the reason recorded. (FR-MOB-107)

### AC-MOB-83: **Given** the CI workflow, **When** changes are classified and the workflow is inspected, **Then** `mobile` joins the `changes` outputs with a fail-safe `mobile=true` default, required `mobile` and `mobile-e2e` jobs are always created with no job-level `if`, `npm ci` runs unconditionally, heavy steps are gated on `needs.changes.outputs.mobile != 'false'` with a no-op echo step when false, and the `mobile` job runs in the pinned Playwright container. (FR-MOB-108)

### AC-MOB-84: **Given** the lane classifier, **When** a change touches `documents/mock-claims/mobile.json` or `mockups/mobile/**`, **Then** only the mobile lane is selected without forcing UI lanes; USSD and desktop catalogues keep UI-lane behaviour and shared inputs (`openapi.json`, package manifests, workflow files) trigger both lanes, proved by the CI meta-gating test. (FR-MOB-109)

### AC-MOB-85: **Given** the mobile mock set and catalogue, **When** a state is catalogued, **Then** `mockups/mobile/` holds one live PNG per state in the phone shell at both viewports with GHS numbers describing the rows, linked from `documents/mock-links.md`, and the protected `documents/mock-claims/mobile.json` records hash, `surface: "mobile"`, `viewport`, `capture` and `target`/`signed`/`auto-signed`; Maestro captures are never `signed`. (FR-MOB-110, FR-MOB-113)

### AC-MOB-86: **Given** the journey-state registry and the completeness test, **When** it runs, **Then** every registry state resolves to a mock state, at least one AC-MOB id and at least one real test title `<repo-relative path>::<title>`, and every mobile catalogue state appears in the registry; the ACs and registry are produced before the mock round. (FR-MOB-111)

### AC-MOB-87: **Given** the repo guards, **When** a mobile round touches `mobile/**`, **Then** `acIdOf`/`resolveAnchor` recognise `AC-MOB-<n>[a-z]?`, meta-tests enforce the catalogue, registry completeness and copy-map drift, and check-round counts `mobile/**` as code with a Tier 1 floor, a `## Mock sign-off` row resolving to a signed mobile catalogue state, `Mock coverage:` and `mobile/package.json` in `MANIFEST_PATHS`. (FR-MOB-112)

### AC-MOB-88: **Given** the release floor and distribution, **When** the app is configured and released, **Then** the declared floor is Android 8 (API 26)/iOS 16 or the pinned SDK's higher floor recorded, distribution starts on Play closed testing and TestFlight promoting the same binary, USSD stays live, and production OTA stays off until EAS Update pricing/terms and store policy are verified, with JS-only fixes channel-separated and rollback-gated and native changes shipped as a new binary. (FR-MOB-114, FR-MOB-115)

### AC-MOB-89: **Given** any new mobile package or asset, **When** the §16 gate runs, **Then** it passes feature scoring, licence evidence and owner approval naming package, major line and workspace, Fluent assets are not ported before their licence is recorded, Tamagui Pro-class splits are denied and no MPL-2.0 is in the recommended path. (FR-MOB-116)

### AC-MOB-90: **Given** the read/write database split, **When** `DATABASE_READ_URL` is unset or a healthy same-project Neon replica is within the 2-second lag budget, **Then** unset keeps single-database mode, no NoSQL read store or new vendor/cache is provisioned, only allowlisted domain/public/portal reads use the replica, and auth, sessions, device tokens, security reads, USSD session/nonce/rate-limit, idempotency, writes, transactions, payment callbacks and write responses never do. (FR-MOB-117, FR-MOB-118)

### AC-MOB-91: **Given** the replica is unreachable, slow, over the lag budget or schema-behind, **When** a read is routed, **Then** it falls back to the write database, `/health` pass/fail stays on the write database, write responses come from write and the acting session is write-pinned until the lag budget plus margin elapses, no stale label is shown for replica reads within budget, and mode logging/monitoring report `replica` or `single`. (FR-MOB-119)

### AC-MOB-92: **Given** the test and deploy setup, **When** migrations and suites run, **Then** migrations run only on the write database, PGlite tests use one embedded database aliased to the write handle, spy/fake read-handle routing, fallback and migration-order tests pass, and the staging replication smoke, disable-replica fallback drill and alert owner are recorded before the variable is enabled. (FR-MOB-120)

## Testing Decisions

- **Good test** = external behaviour at the highest existing seam: a mobile journey produces the
  same API-visible records as the USSD journey (a split gift is one payment group with the same
  lay restatement; a headcount correction supersedes while keeping `asOf`; anonymous registration
  creates a request and reference only), an OTP sign-in proves an owned phone contact and mints a
  revocable session, a presbyter surface is refused without the server role facts, a contract-drift
  check fails the build when `openapi.json` and the generated mobile types disagree.
- **Seams (fewest possible):** (1) the API contract — `openapi.json` plus generated types and
  route-level conformance; (2) the mobile journey hooks around TanStack Query, tested without
  rendering pixels; (3) the existing service layer (`createUssdServices` is the precedent — its
  domain methods are the invariant seam). No new backend seam for mobile unless a contract gap
  forces one.
- **Prior art:** `tests/api/ussd*.test.ts` (route-level Supertest + PGlite driving a journey as a
  sequence and asserting prompts/records), `tests/unit/ussd-*.test.ts`, `ui/src/**/*.dom.test.tsx`
  (Testing Library), `ui/e2e/` Playwright capture + zero-tolerance verify pair, React Native
  Testing Library + Maestro as the native layer, Expo-web export for the Playwright baseline.
- **Mock guard:** `tests/meta/mock-claims.test.ts` extended for `documents/mock-claims/mobile.json`
  (hash matches the live PNG; one image per state; catalogue entry per signed state; index link in
  `documents/mock-links.md`).
- **Spec tests and the journey-state registry (round 2 Q8, settled):** the USSD screen-registry/
  budget test is USSD-only. The mobile equivalent — numbered acceptance criteria (FR-MOB/AC-MOB
  per journey group) and a checked-in machine-readable **journey-state registry** enumerating
  every journey state (state id, screen, mock-state id, AC id(s), test id(s)) plus a completeness
  test asserting every journey state has a mock state, an AC and a test — is produced **before the
  mock round** and gates the first mock build. The copy-map drift test asserts shared keys equal
  the USSD glossary's `full` form.

## Out of Scope

- Replacing or changing the USSD menu tree, its adapters or its glossary short forms.
- Rebuilding officer-only portal journeys (code issuance, registration approval,
  products/subscriptions, member updates, claims) in the app.
- Offline queue for clock-in/headcount (deferred to its own spec, Q7); queuing money at any time.
- Self-service account creation and member rows created by the app (Q2).
- In-app Verify-contact code entry — the acceptance page stays the single completion surface (Q2).
- The six USSD V5 candidates (recurring gifts, family/group giving, profile editing, subscription
  claim history and uploads, pledge reminders, richer attendance/giving analytics) — deferred to
  `documents/backlog.md` (round 2 Q4).
- Real-time transport (SSE, WebSocket, `EventSource`), background polling timers and live views —
  deferred to a dedicated backlog spec (round 3 Q1).
- Real mobile-money initiation and any aggregator/deep-link choice (Q8).
- SMS or WhatsApp delivery sent by the mobile app (Q9); the push transport/payload/sender choice
  is a deferred decision (permitted for event notifications only, per Q9, ships when settled).
- Flutter, Capacitor/PWA (contingency pilot only) or any second component library.
- Production OTA before EAS Update terms and store policy are verified; any third-party OTA
  service; native code-push in Flutter.
- Percentage performance claims — **UNVERIFIED** until measured.

## Further Notes

- **UNVERIFIED (do not spec against):** MTN MoMo Ghana initiation/fees/KYC/settlement; Apple
  Guideline 3.1.x on donations; SMS/WhatsApp/push cost and reach; Expo-web vs native pixel parity
  and current SDK ↔ RN pairing (and its OS floor); low-end Android benchmarks;
  `@fluentui/react-native` behaviour on RN 0.84; EAS Update pricing/terms; store developer accounts
  and signing setup.
- **Rejected alternatives (recorded for the grill):** Flutter (third-party single-maintainer
  Fluent package, Dart rewrite, no built-in OTA, golden-font brittleness); Capacitor/PWA (actual
  Fluent DOM, but min-platform exclusions and WebView behaviour; contingency); Fluent web
  components inside a WebView (same reasons, plus desktop chrome in a phone shell);
  `@fluentui/react-native` as the kit (alpha, peers end at RN 0.81); React Native Paper or Tamagui
  kits (second library / commercial split); trusting the device phone number without proof; a
  separate mobile-only code table; self-service account creation in R1; two binaries; officer
  administration in the app; offline write queue in R1; choosing a MoMo initiation path by guess;
  live payments at launch; OTA free-for-all; no OTA at all.
- **Local evidence:** 59 USSD states in `src/ussd/machine.ts`; ~30 service methods in
  `src/ussd/services.ts`; 62 PNGs and `capture.mjs`/`simulator.html` in `mockups/ussd/`;
  `documents/mock-claims/ussd.json`; `ui/src/api/*.ts` hand-mirrored types; `src/authn/router.ts`
  session gateway; `src/payments/gateway.ts` stub; `src/messaging/senders.ts` SMS sender port;
  `ui/src/theme/brand.ts` brand ramps (three).
- **Open items after round 5 (2026-12-26):**
  1. **Pre-code deliverables:** author `FR-MOB-n`/`AC-MOB-n` and
     `documents/specs/mobile-journey-states.json` (round 3 Q10), extend the mock-claims and
     check-round guards, then re-review the amended spec and obtain the owner's explicit approval.
     Owning-spec amendments (`member-registrations-event-notifications.md`,
     `member-registrations-api.md`, `member-verification-initiation.md` as needed) land before
     their code.
  2. **Facts to dispatch (from round 2/3):** Expo SDK ↔ RN pin and OS floor; store accounts &
     signing; §16 approval bundle for the Expo/RN suite and `openapi-typescript` Lane-B record;
     `expo-notifications` direct FCM/APNs capability and permissions; FCM/APNs processor terms and
     Ghana push economics; deep-link/acceptance-page feasibility; Maestro emulator API 26
     feasibility; Playwright container/Expo-web determinism; `jest-expo` + RNTL compatibility;
     repo preflight (`notification_deliveries`, `member_channel_blocks` constraints,
     secure-storage/UUID primitives, workspace hoisting, CORS, env injection); Neon/managed-Postgres
     read-replica capabilities and pricing for the read/write split.
