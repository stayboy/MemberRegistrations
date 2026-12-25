# Round - occurrence-media-tinyurl-grill (shortened media URL style in USSD and link surfaces)

|                        |                                                                                                                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - owner frontier unanswered; tinyurl-style short link to settle before round-3 mock re-cut/sign-off and worker dispatch                                           |
| Tier                   | 2 - grill round feeding build round 3 (`occurrence-media-ussd`); security/privacy, wire and mock consequences                                                          |
| Mode                   | `attended`                                                                                                                                                             |
| Base                   | `1d9f529`                                                                                                                                                              |
| Review rounds          | 0                                                                                                                                                                      |
| Gate runs in parent    | 0                                                                                                                                                                      |
| Spec                   | `documents/specs/member-registrations-event-occurrence-media.md` (APPROVED 2026-12-23; Q14/Q17/Q20 define `/m/{token}` and `/m/<16-hex>`) + USSD spec glossary/budgets |
| Workers                | `single`                                                                                                                                                               |
| Implementer            | parent ollama-cloud/deepseek-v4.1-flash:1214 (round doc via the grill-flash seat)                                                                                      |
| Verbs this round needs | `n/a - no git writes` (the seat writes only this document; the parent commits it)                                                                                      |

Worktree `wt-occ-r3`, branch `feat/occurrence-media-ussd`, base `1d9f529` (the round-3 open commit).
The worktree also carries the mock-builder's uncommitted round-3 USSD mock re-cuts; this seat touches none
of them and writes only this file.

## Context

During the round-3 USSD mock review the owner directed (2026-12-25): **"10c media url must be tinyurl
(shortened url). apply to all that apply"**, followed by **"take decision to grill on tinyurl style"**. The
approved occurrence-media spec currently defines one first-party capability URL `/m/{token}` outside `/v1`
(Q17), with `/m/<16-hex>` in SMS/USSD and the full 64-hex token in email (Q14, Q20); USSD Q20 says
`activities.media` lists titles/types and a short `/m/` URL or "link sent by SMS".

What the tree stands on in this worktree:

- **Domain and resolution.** `src/domain/occurrence-media.ts` defines `mediaUrlPath` (`/m/<token>`),
  `shortMediaToken` (first 16 hex of the token) and `shortMediaUrlPath` (`/m/<16-hex>`). Tokens are 32 random
  bytes as 64 hex (`src/repos/occurrence-media.ts:176`), so the short form is 64 bits. `resolvePublic`
  (`src/repos/occurrence-media.ts:722-791`) looks up the exact 64-hex token or a prefix via `LIKE`, requires
  exactly one match (a collision returns not-found), then applies the live occurrence/event/status/expiry
  checks. `src/routes/public-media.ts` accepts `^[a-f0-9]{16,64}$`, streams PDFs with
  `application/pdf`/attachment/`nosniff`/`private, no-store`, answers 302 with `no-store` for links, 410 for
  withdrawn/expired and 404 for unknown/draft/cancelled/archived; there is no rate limiter on `/m` in that
  route.
- **Minting and surfaces.** `PUBLIC_BASE_URL` (`src/config/env.ts:34,95-148`, required in production; default
  `http://localhost:3000`) is the origin for `/m` and flier links. `src/repos/notification-deliveries.ts`
  mints `mediaUrlFull` (`${base}/m/${token}`) and `mediaUrlShort` (`${base}/m/${16-hex}`); email renders the
  long form and SMS/derived inbox the short form (`withLinks`, lines 562-573, 1222, 1270). Preview uses the
  same two forms (`src/repos/notification-preview.ts:341-363`); WhatsApp refuses `mediaUrl` and carries
  title only. The member read API returns relative `url: /m/<token>` and `shortUrl: /m/<16-hex>`
  (`src/schemas/occurrence-media.ts`, `src/repos/occurrence-media.ts:120-136,861-879`); OpenAPI describes
  both and `/m/{token}` (`src/openapi.ts:7310-7355`, snapshot `openapi.json:46670-46705`).
- **No shortener or short-domain setting exists.** No short-domain env var, DNS/redirect route or shortener
  integration is in the tree; `documents/backlog.md` has no short-link item. The earlier
  `documents/rounds/member-verification.md` decision 5 **rejected a third-party shortener** in favour of the
  first-party `/v#t=<token>` acceptance page. AGENTS §6/§16 treat a server-side call to a third-party
  service as a data-processor/security question.
- **Round-3 mocks are pre-signature cuts showing `tinyurl.com/<8-hex>`.** `mockups/ussd/10c-activities-media.png`
  (v2 2026-12-25, 161/182), `51-item-body.png` (v3, 96/182) and `51b-item-body-nalo.png` (v3, 78/120) draw
  synthetic `tinyurl.com/9c1e4a7b` / `tinyurl.com/4b7d2e9a` (8 hex = 32 bits) instead of `/m/<16-hex>`
  (`history.json`, `simulator.html:155-163` comments: "the shortener itself is a build decision, not a
  drawing one"). `tinyurl.com/9c1e4a7b` is 20 characters; `/m/9c1e4a7b2d8f3c60` was 19. `10c` has no
  Nalo-120 cut; two items with titles, types and links do not fit 120. These cuts are uncommitted and
  `documents/mock-claims/ussd.json` still records older signed hashes (`10c` is not catalogued yet);
  `mockups/ussd/README.md` is only partly updated (lines 33/71/98 disagree). The USSD spec's Display
  glossary has no occurrence-media keys yet.
- **USSD budgets.** The USSD spec fixes 182 characters for the HMAC reference and 120 for Nalo (both basic
  GSM 03.38, one char per septet), with per-list `pageSize` `{3,5,3}` for events/offerings/notifications
  and a budget guard over every reachable state. `src/ussd/glossary.ts` is the code-owned display glossary.
- **Signed portal mocks also show `/m/9c1e`.** `documents/mock-claims/v2-events.json` records owner-signed
  `83-template-trigger-preview` (sample `/m/9c1e`, variable description "short first-party link · /m/9c1e"),
  `49-media-post` and `50-media-post-no-notice` (Post dialog copy naming `/m/9c1e`); UI var copy/fixtures
  repeat it. A different shortened URL changes those surfaces too.
- **Budget/ownership numbers for the questions.** With a 12-character short host (for example
  `m.church.org`) and a 16-hex code, `10c` with two items is 179/182, `51` is 105/182 and `51b` is 87/120;
  an 8-hex code is 161/182, 96/182 and 78/120 with `tinyurl.com`. The 16-hex form fits `10c` only while the
  short host is at most 15 characters.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                        | Basis                                                                                                                                                                   |
| ----------- | -------------- | -------- | ------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | `2026-12-25`   | off-peak | `grill-flash` | `ollama-cloud/deepseek-v4.1-flash:1214` | parent dispatch; `grill-me` resolved and wrapped `grilling`, which this seat loaded before writing the round; serving model recorded in the Grill seat line and session |

## Grill

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1214 (off-peak) - skill: grill-me

❓ **Q1** - **Shortener ownership and displayed host (first-party short host vs literal tinyurl.com)**: should the shortened media URL be a tinyurl-style link on a first-party short host configured for the register (for example `m.<short-domain>/<code>`) that serves the same live media capability, rather than a literal `tinyurl.com/<code>` alias created through TinyURL's API? A literal `tinyurl.com` alias would be an external data processor: it would send church link inventory/capability tokens to a third party, add TinyURL API credentials, terms, availability and revocation dependencies, and repeat the third-party shortener that `member-verification` decision 5 rejected; a first-party short host keeps the capability, live withdrawal/expiry check and `no-store` headers in our boundary. If the owner genuinely requires the literal `tinyurl.com` domain, the answer should say so explicitly so the data-processor question is asked and answered rather than assumed.

➡️ Recommendation: yes - adopt a tinyurl-style short link on a first-party short host (`<short-host>/<code>`) and treat `tinyurl.com/<code>` in the worktree cuts as the style placeholder to be re-cut to the configured host; do not adopt the literal `tinyurl.com` service.

Cost: a new short-host setting, owner-side DNS/custom-domain/TLS routing to the same deployment, and re-cut of `10c`/`51`/`51b` (local/tests fall back to `PUBLIC_BASE_URL`); if literal `tinyurl.com` is instead required, add TinyURL API integration, a secret credential, alias creation/storage/idempotency/retry, data-processor/terms and security/privacy review, and outage fallback - with the shortener still pointing at our `/m` route so withdrawal stays live.

---

❓ **Q2** - **Which surfaces carry the shortened URL, and in what display form**: should every URL-bearing member surface use one canonical shortened link - USSD `activities.media` (`10c`), USSD/inbox body (`51`/`51b`), SMS body and email body/text - with USSD showing host/path without a scheme (`<short-host>/<code>`, to fit the handset), SMS/email using the absolute `https://...` form, WhatsApp staying title-only (Q14 unchanged), API `url` staying the full first-party `/m/{token}` path while `shortUrl` becomes the shortened link, and the OpenAPI descriptions, preview variable copy and fixtures updated to match? The alternative is to keep email on the full `/m/<64-hex>` form while only USSD/SMS/inbox show the shortened URL.

➡️ Recommendation: yes - one canonical shortened link across USSD, inbox, SMS and email; USSD omits the scheme, SMS/email/API use absolute HTTPS; WhatsApp remains title-only; `url` remains the full `/m/{token}` canonical path and `shortUrl` is the shortened link; update OpenAPI/member-read descriptions, UI variable copy/fixtures and preview copy.

Cost: email moves from the full 256-bit token to the shortened form; changing `shortUrl` semantics and the OpenAPI `/m`/member-read descriptions is a wire-contract change the owner must name as a §17 gate; notification renderer/preview tests, UI copy/fixtures and the signed portal mocks that show `/m/9c1e` (`83-template-trigger-preview`, `49-media-post`, `50-media-post-no-notice`) need re-cutting or explicit acceptance of drift.

---

❓ **Q3** - **Short code length and entropy if the shortener is first-party**: if Q1 chooses a first-party short host, what should the path code be? The current token is 64 hex with a 16-hex prefix (64 bits); the mock's 8-hex code (`9c1e4a7b`) is only 32 bits on an unauthenticated capability route with no `/m` rate limiter, and a collision/brute-force on a PDF or link is a privacy leak. A dedicated 10-12 character base32 code gives roughly 50-60 bits but needs a new code column/table, uniqueness and a backfill migration. With a 12-character short host and the existing 16-hex prefix, `10c` is 179/182 (three characters of headroom, so the chosen host must be at most 15 characters), `51` is 105/182 and `51b` is 87/120; an 8-hex code gives 161/182, 96/182 and 78/120. Should we keep the 16-hex prefix (64 bits) on the short host rather than truncating to 8 hex?

➡️ Recommendation: yes - keep the existing 16-hex prefix (64 bits) on the first-party short host, with a short host of at most 15 characters so `10c` stays inside 182; no new code table or migration and one live resolution path. Do not ship a 32-bit 8-hex capability code; if an even shorter code is mandatory, add a dedicated 10-12 character base32 short code with uniqueness/backfill rather than weakening the prefix.

Cost: `10c`/`51`/`51b` codes become 16 hex (and `10c` sits at 179/182, close to the cap); if an 8-character or non-hex code is required, add a schema migration/backfill, uniqueness/collision and rate-limit consideration, tests and a migration gate; if Q1 chooses literal TinyURL, TinyURL's own code length applies and this question is moot.

---

❓ **Q4** - **USSD `activities.media` at Nalo 120, paging and the "link sent by SMS" fallback**: even with shortened links, `activities.media` with two items does not fit Nalo's 120-character budget - `10c` is drawn only at 182, and two rows of title + type + link exceed 120. The USSD spec requires every reachable state to fit 182 and 120 without truncation and uses per-list `pageSize` (`{3,5,3}` today). Should `activities.media` gain its own `pageSize` (for example one item per page at Nalo 120 and at least two at 182, with `0 More` when more remain) and keep the shortened URL visible on the shown item's page? The alternative is a compact row or the spec's "link sent by SMS" fallback, but "link sent by SMS" can be false when a member muted or blocked SMS or SMS was suppressed, so it should not be the normal Nalo rendering.

➡️ Recommendation: yes - add a `pageSize` for `activities.media` so Nalo 120 shows one item per page and 182 shows at least two, keeping the shortened URL on the item row and `0 More` for remaining pages; reserve "link sent by SMS" only as a documented edge fallback where a URL genuinely cannot be shown, not as the normal 120 layout.

Cost: new paging state/glossary keys and budget tests at 182 and 120, a Nalo-120 `10c` mock cut, and a decision on what the screen shows when a member has no SMS delivery path; paging adds one screen step, while a compact/fallback layout risks dropping the URL or making a false "sent by SMS" claim.

---

❓ **Q5** - **Liveness, withdrawal, expiry and redirect behaviour through the shortened link**: should the shortened link be only an alias over the same live capability check - PDFs stream with the existing `application/pdf`, attachment/`nosniff`/`private, no-store` headers, links answer 302 to the stored HTTPS target with `no-store`, withdrawn/expired answer 410, cancelled/archived/draft/unknown answer 404, and no shortener cache or alias state can bypass that check? On a first-party short route, should it call the same resolver and return those results directly (one redirect fewer for links); if a literal TinyURL alias is used, should it only 30x to `${PUBLIC_BASE_URL}/m/<token>` and withdrawal never depend on deleting the TinyURL alias?

➡️ Recommendation: yes - one live resolver behind both the first-party short route and `/m/{token}`; the first-party short route answers the same status/headers directly with `no-store`; any external alias only redirects to `/m/<token>` and liveness is enforced there, never by relying on external alias deletion.

Cost: short-route branches and tests for PDF/302/410/404/`no-store` on both forms; with an external shortener its redirect cache, 301/307 behaviour and alias takedown latency are outside our control (a withdrawn link may first see TinyURL's redirect and only then our 410); the first-party route avoids that and needs only route/config work.

---

❓ **Q6** - **Identity, persistence and backwards compatibility of the shortened link**: should the shortened link derive deterministically from the existing stable item token/prefix, with no new persisted alias table or code column - replacement re-points the same link, withdrawn/expired codes are never reused, and both `/m/{full-token}` and the short form resolve the same item - or should a dedicated short-code/alias table be introduced and backfilled for existing rows? The full `/m/{token}` and short `/m/<16-hex>` already resolve through `resolvePublic`; a deterministic short-host path adds no migration.

➡️ Recommendation: yes - derive the short link from the existing stable token prefix (the 16-hex choice under Q3), keep `/m/{token}` and the existing resolution path, add no alias table and no backfill migration; freeze the chosen prefix/format once links are sent because changing it breaks already-delivered links and printed handset copy.

Cost: zero migration/backfill if derived; if a dedicated 8-character/non-token code or stored external aliases are chosen, add a table/column, uniqueness/collision and backfill migration, idempotent alias creation and a migration/backfill gate; deterministic derivation also means the prefix rule must remain compatible forever for sent links.

---

❓ **Q7** - **Config, DNS/deployment and rollback for the short host**: how should the short host be configured and operated? `PUBLIC_BASE_URL` (required in production, default `http://localhost:3000`) is the only public origin today and there is no short-domain setting. Should we add a validated short-link base setting (for example `MEDIA_SHORT_BASE_URL`, defaulting to `PUBLIC_BASE_URL` in development/tests and required in production when it differs), route the short custom domain/DNS/TLS to the same Express app/Vercel deployment that serves the short route, and keep both the short host and `/m` alive for rollback so already-sent links keep resolving? If literal TinyURL is selected, should the TinyURL API token be a secret with idempotent alias creation/retry and a fallback to the `/m` form on outage?

➡️ Recommendation: yes - add one validated `MEDIA_SHORT_BASE_URL` setting (default `PUBLIC_BASE_URL` locally/tests, required in production when distinct), serve the short route on the configured first-party short host through DNS/TLS to the same deployment, and treat both the short host and `/m` as permanent for sent links; rollback changes only which base new links mint from, never removes the old host or route. For external TinyURL, keep the API token secret, make alias creation idempotent with retry, and fall back to the `/m` form when TinyURL is unavailable.

Cost: env schema/tests, `.env.example`/Compose/Vercel docs and runbook updates, owner-side DNS/custom-domain/TLS setup and verification, short-host route mounting/tests; an external TinyURL adds a third-party outage/credential, terms/data-processor review and a fallback path, and rolling back cannot undo an already-created TinyURL alias without the service's API.

---

❓ **Q8** - **Spec, mock, glossary, catalogue and gate package before the worker builds**: what must land before round-3 code? The approved occurrence-media spec fixes Q14/Q17/Q20 around `/m/{token}`/`/m/<16-hex>`; the USSD spec's Display glossary and screen record have no occurrence-media keys yet; `10c`/`51`/`51b` are uncommitted owner-review cuts pending signature; and signed portal mocks `83-template-trigger-preview`, `49-media-post` and `50-media-post-no-notice` still draw `/m/9c1e`. Should the owner's answers first amend the occurrence-media spec (and USSD glossary/screen record) with the chosen host/form, code/entropy, surfaces and liveness, undergo §2 re-review and explicit owner re-approval, then re-cut and owner-sign the USSD states (including the Nalo-120 `10c`), update `mockups/ussd/README.md`/`history.json`, `documents/mock-claims/ussd.json` via protected-writer and §10a review, `documents/mock-links.md`, update UI variable copy/fixtures and re-cut or explicitly record drift on the affected portal mocks; and should the owner name the §17 gates this changes - wire-contract if `shortUrl`/OpenAPI descriptions move, migration only if a new code/alias table is chosen, and security/data-processor review if literal TinyURL is chosen?

➡️ Recommendation: yes - amend the spec and USSD glossary/screen record first, obtain §2 re-review and explicit owner re-approval before code, then re-cut/re-sign the USSD states and the Nalo-120 `10c`, update README/history/catalogue/mock-links and the portal preview/Post copy and mocks (or record owner acceptance of drift, but signed drawings showing `/m/9c1e` should not silently drift); the owner names the wire gate if `shortUrl`/OpenAPI descriptions move, a migration gate only for a new code table, and security/data-processor review if literal TinyURL is selected. No worker dispatch until signatures and gates are named.

Cost: one spec review/re-approval cycle, protected-doc review for `ussd.json`, several mock re-cuts/re-signatures and catalogue hash updates, UI fixture/test copy updates and possibly portal mock re-cuts; delaying re-cut leaves signed portal preview/Post mocks and the USSD README/history inconsistent with the built short URL; a new alias table or TinyURL service adds the corresponding migration or security/data-processor gates.

### Not in this round's frontier

These hang off answers above and are deferred, not guessed: the exact short-domain name or TinyURL alias format; final screen copy and pagination keys for `activities.media` at 120; any rate-limit design if a shorter code is ever chosen; external shortener contract/DPA terms if literal TinyURL is selected; and whether SMS/email templates keep the old `/m/<16-hex>` form as a rollback display option.

## Plan

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1214 (off-peak) - skill: grill-me

Goal: map the design tree for settling the tinyurl-style shortened media URL (ownership, display form/length, token entropy, surfaces, liveness, spec/wire/mock/glossary impact, config/DNS/deployment and rollback), and put the whole current frontier to the owner in one numbered round with a recommendation and cost per question.

Scope: documents only - this round writes `documents/rounds/occurrence-media-tinyurl-grill.md` and nothing else. No spec edit, code, migration, wire change, mock cut, catalogue entry, protected-file edit or commit by the seat. The answers amend the spec and glossary; mock re-cuts, signatures and the round-3 worker follow only after the owner answers and the gates are named.

Expected files: `documents/rounds/occurrence-media-tinyurl-grill.md`.

Acceptance criteria:

1. The frontier is one numbered round covering shortener ownership/display host, surfaces/display scheme, code length/entropy, USSD Nalo-120 paging, liveness/withdrawal, identity/persistence, config/DNS/deployment/rollback, and the spec/mock/glossary/catalogue/gates package.
2. Every question carries a recommendation and a cost and rests on a spec line, code fact or drawing in this worktree.
3. The seat writes only this document; the parent presents the round and records the owner's answers.
4. The verification section carries a real gate-run signature line from `node scripts/verify.mjs docs` in this worktree.
5. `node scripts/check-round.mjs --files documents/rounds/occurrence-media-tinyurl-grill.md` passes.

## Verification

Run in this worktree (`feat/occurrence-media-ussd`, base `1d9f529`, with the mock-builder's uncommitted round-3 USSD mock cuts present):

| Gate        | Command                        | Result |
| ----------- | ------------------------------ | ------ |
| skill       | `node scripts/verify.mjs docs` | PASS   |
| check-round | `node scripts/verify.mjs docs` | PASS   |
| format      | `node scripts/verify.mjs docs` | PASS   |
| meta        | `node scripts/verify.mjs docs` | PASS   |

gate-run 2026-12-25T06:52:18.475Z profile=docs steps=4/4 lines=4 bytes=729

## Acceptance

| Criterion | Met | Evidence                          | Verdict                     |
| --------- | --- | --------------------------------- | --------------------------- |
| AC1       | yes | `## Grill`, Q1-Q8                 | OPEN - owner answer pending |
| AC2       | yes | every Q has Recommendation + Cost | OPEN - owner answer pending |
| AC3       | yes | `## Context`, `## Seats`          | OPEN - owner answer pending |
| AC4       | yes | real `gate-run` line above        | ACCEPTED (verification)     |
| AC5       | yes | `check-round --files`             | ACCEPTED (gate)             |

The frontier is open; the owner's answers settle the short-link style, then the spec amendment, mock
re-cut/signature, protected-doc review and named §17 gates precede any worker build.

## Review

Seat: consistent - this is a grill round, not an implementation: its Implementer row records the parent dispatch to the grill-flash seat, and no worker slice, spec change, code change, mock cut or catalogue entry is claimed; the Tier 2 review of the build follows the owner's answers and the signed mocks.

## Mock sign-off

This round writes no drawing itself; the signed mock the frontier rests on is named here so R6 resolves when the build's diff touches the surface. The occurrence-detail entry point is catalogued signed at its 2026-12-21 hash; the worktree file is a 2026-12-25 re-cut target pending re-signature, and the `10c`/`51`/`51b` shortened-link cuts are uncommitted pre-signature drawings.

| Surface                             | Mock                                  | Capture                       | sha256                                                             | Signer | Date         | Verdict |
| ----------------------------------- | ------------------------------------- | ----------------------------- | ------------------------------------------------------------------ | ------ | ------------ | ------- |
| Member USSD occurrence detail entry | `mockups/ussd/10-activity-detail.png` | n/a - no UI baseline for USSD | `d150f432af915d26918183ac6df022b21f64778668ba6e66d5477e19b83597fb` | owner  | `2026-12-21` | signed  |

Mock coverage: claimed 3 · e2e-only 1 · deferred 0 · prose 1

## Mock parity

n/a - no mock compared; this round changes no surface.

## Deviations

- Tier 2 parent-authored: this is a grill-round document only; the `grill-flash` seat wrote the frontier and the parent integrates it into round-3 once the owner answers, with no worker slice authorised by this grill and no spec, source, mock, catalogue or protected file touched.
- Base row names `1d9f529` per the brief; the worktree also carries the mock-builder's uncommitted round-3 USSD mock re-cuts (`10-activity-detail`, `48`, `50`, `51`, `51b`, `54`, README/capture/simulator/history; new `10b`/`10c`; archived v1/v2), left untouched by this seat.
- `10c`/`51`/`51b` show the owner's 2026-12-25 review copy `tinyurl.com/<8-hex>`; they are uncommitted target cuts pending signature, `documents/mock-claims/ussd.json` still records older signed hashes for the touched states and has no `10c` entry, and `mockups/ussd/README.md` is only partly updated. Q1-Q8 treat those cuts as style placeholders, not signed proof of a literal TinyURL integration.
- No short-domain or shortener exists in the tree; `documents/rounds/member-verification.md` decision 5 rejected a third-party shortener, and `documents/backlog.md` has no short-link item. The 120-character Nalo `activities.media` layout has no mock yet; Q4 grounds that gap in the USSD spec's budget and pageSize rules.
