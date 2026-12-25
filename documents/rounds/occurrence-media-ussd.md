# Round - occurrence-media-ussd (build round 3 of 3: USSD Media screen, inbox/activity-detail re-cut, mock/baseline/glossary)

|                        |                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — alphanumeric-code amendment (10-char Crockford base32) owner-approved; mocks re-cut/signature then worker                      |
| Tier                   | 2 — multi-file USSD behaviour + mocks/baselines + independent review                                                                  |
| Mode                   | `attended` (mocks signed by owner; verbs wait for explicit words)                                                                     |
| Base                   | `322972c` (merged `main` after PR #394)                                                                                               |
| Review rounds          | 0                                                                                                                                     |
| Gate runs in parent    | 0                                                                                                                                     |
| Spec                   | `documents/specs/member-registrations-event-occurrence-media.md` (APPROVED 2026-12-23) + `member-registrations-ussd.md` glossary      |
| Workers                | `single`                                                                                                                              |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1214 (pending dispatch, off-peak); parent ollama-cloud/deepseek-v4.1-flash:1214 (integration) |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                     |

Worktree `wt-occ-r3`, branch `feat/occurrence-media-ussd`, cut from `322972c` (`origin/main`).

## Context

Build round **3 of 3** of the approved occurrence-media spec (Q26 delivery order; round 1 engine
PR #393, round 2 portal UI PR #394). This round delivers the member USSD discovery surface and its
mock/baseline/glossary record:

- **USSD `Activities -> event` Media action (Q20).** The occurrence detail gains a **Media** action
  only when that occurrence has at least one published non-expired media item (audience at occurrence
  date, A-4 direct guardian for a minor; anonymous callers get no Media; hidden/withdrawn/expired/
  cancelled/archived excluded). Opening it enters the new `activities.media` screen.
- **New `activities.media` screen (Q20).** Lists occurrence media titles and types (link/PDF) with
  the short first-party `/m/<16-hex>` URL or "link sent by SMS" within the handset screen budget;
  read-only, paging/back to the occurrence detail; no authoring in USSD.
- **Inbox/activity-detail re-cut (Q26).** Re-cut the USSD activity-detail state and the inbox/item
  mocks that carry occurrence-media link lines (title + short media URL; WhatsApp title only, no URL
  button), with the signed `mockups/ussd/` states updated in the same round.
- **Glossary and spec (Q26).** USSD display glossary (`src/ussd/glossary.ts` and the USSD spec's
  glossary table) gains the new static strings (Media action, screen/summary labels, "link sent by
  SMS" etc.); the USSD spec records the screen/state and its keys, with §2 review if a behavioural
  clause changes.
- **Mocks first.** Round-3 USSD mock states are cut in the tracked `mockups/ussd/` store (new Media
  screen + re-cut activity-detail/inbox states) and presented to the owner for signature; catalogue
  `documents/mock-claims/ussd.json` updates go through protected-writer and §10a review before the
  worker builds against signed drawings.

No migration and no wire-contract change are expected: the member-scoped media read and public
`/m/{token}` route landed in round 1; the USSD response keeps its `text`/`state` shape (the new
screen key is a string). If a contract/schema gap appears, stop and bring the gate to the owner.

## Gates §17 must name

**Owner named gates 2026-12-25: wire-contract** (member-scoped API `shortUrl`/`shortToken` + OpenAPI
`/m` and member-read descriptions; USSD response shape unchanged) and **security/abuse review**
(shorter 12-hex code + `/m`/short-host per-IP rate limiter). No migration gate (deterministic 12-hex
prefix, no alias table) and no external data-processor gate (first-party short host; literal
`tinyurl.com`/`bit.ly` not adopted). **Reopened short-code amendment: §2 ACCEPT (`mistral-large-4`
off-peak) and explicit owner approval 2026-12-25.** **Alphanumeric amendment (10-char Crockford base32):
§2 ACCEPT (`mistral-large-4` off-peak) and explicit owner approval 2026-12-25; gates reconfirmed.** The amended occurrence-media + USSD specs passed §2 review
ACCEPT (`mistral-large-4` off-peak, after one REWORK pass closed) and the owner **approved** the
amended specs 2026-12-25. The owner's mock signature is still required before the worker builds
against the re-cut USSD/portal states.

## Grill

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1214 (off-peak) - skill: grill-me (wrapper resolved; grilling loaded)

Frontier `documents/rounds/occurrence-media-tinyurl-grill.md` (8 questions, recommendation and cost each).
**Owner answers 2026-12-25:**

- **Q1 agreed** — first-party short host adopted (tinyurl-style; literal `tinyurl.com` not adopted;
  owner notes `bit.ly` is much shorter as an example than tinyurl on USSD, so the mock placeholder is
  `bit.ly/<16-hex>` for the configured first-party short host).
- **Q2–Q8 accepted as recommended** — canonical shortened link across USSD/inbox/SMS/email (USSD host/path
  without scheme; SMS/email/API absolute https; WhatsApp title only; API `url` full `/m/{token}`,
  `shortUrl` shortened); 16-hex prefix (64 bits) on the short host, no alias table/migration;
  `activities.media` own pageSize (1 at Nalo 120, ≥2 at 182, `0 More`) with "link sent by SMS" edge
  fallback; same live resolver and headers/statuses on both routes; deterministic derivation from the
  token prefix, both routes permanent; `MEDIA_SHORT_BASE_URL` config (default `PUBLIC_BASE_URL` in
  dev/tests, required in production when distinct), DNS/TLS to same deployment; spec + USSD glossary
  amended first, §2 review and owner re-approval, then mock re-cuts (USSD + Nalo-120 `10c` + portal
  preview/Post mocks showing the short link), protected catalogue/§10a, wire gate named by the owner
  (no migration; no external data processor).

Second grill (reopened short-code length): `documents/rounds/occurrence-media-shortcode-grill.md`
(12 questions, recommendation and cost each). **Owner answers 2026-12-25: all yes as recommended** —
12-hex code (48 bits) on lowercase hex after the first-party short host (`<short-host>/<12-hex>`,
mock placeholder `bit.ly/9c1e4a7b2d8f`); one per-client-IP fixed-window rate limiter (60/min/IP,
Postgres-backed, counting 200/302/404/410, `429 rate_limited` no-store, never echoing the token) on
`/m/*` and the short host; mint-time prefix-uniqueness check with token regeneration + resolver guard;
deterministic derivation from the token prefix (no alias table/migration); keep `/m/{token}`, legacy
`/m/<16-hex>` and the short host on one resolver; short host capped at 17 characters so `10c` keeps two
items in 182; `shortUrl` absolute `https://<short-host>/<12-hex>` and `shortToken` the 12-hex code;
owner named the **wire-contract** and **security/abuse review** gates (no migration, no external data
processor); spec amended before worker dispatch and mocks re-cut/re-signed to the 12-hex placeholder.
Amendment approved by the owner 2026-12-25 after §2 ACCEPT.

Third grill (alphanumeric code): `documents/rounds/occurrence-media-alphanumeric-code-grill.md`
(10 questions, recommendation and cost each). **Owner answers 2026-12-25: all yes, Q3 agreed** — 5-char
codes rejected; adopt **10-character Crockford base32 (50 bits)** on the first-party short host
(alphanumeric 0–9 + letters excluding I/L/O/U; canonical lowercase display; case-insensitive input with
I/L→1, O→0 and hyphens ignored, B/8, S/5, Z/2, G/6 distinct; other special symbols excluded), derived
from the first 50 token bits via 12-hex prefix lookup + full-code verification, no alias/migration;
`/m/*` keeps legacy 16–64 hex and the short code has its own strict short-host matcher (never under
`/m`); host cap 19; `shortUrl` absolute `https://<short-host>/<10-char code>` and `shortToken` the
10-char code; `bit.ly/9c1e4a7b2d` placeholder; owner's wire-contract + security/abuse review gates
reconfirmed as covering this alphabet/length change. Owner asked whether only alphabets were allowed
and no digits/hyphens — clarified Crockford base32 is alphanumeric (digits + letters) and hyphens are
ignored on input, not displayed. **Alphanumeric amendment §2 ACCEPT (`mistral-large-4` off-peak) and
explicit owner approval 2026-12-25; wire + security/abuse gates reconfirmed.**

## Seats

| Seat         | Picked (local) | Window   | Class          | Candidate probed                                        | Basis                        |
| ------------ | -------------- | -------- | -------------- | ------------------------------------------------------- | ---------------------------- |
| mock-builder | 2026-12-24     | off-peak | `mock-builder` | `ollama-cloud/deepseek-v4.1-flash:1017` (pending probe) | off-peak lead per seats.json |

## Mock sign-off

Pending: round-3 USSD mocks to be cut and presented for the owner's signature.

Mock coverage: pending

## Mock parity

Pending: states not yet cut.

## Plan

1. Cut round-3 USSD mock states in `mockups/ussd/` (new `activities.media` screen, re-cut
   `10-activity-detail` with the conditional Media action, inbox/item media link re-cut) following
   `.opencode/skills/mock-build/SKILL.md`; run the USSD capture and checks; present folder/states/hashes
   to the owner for signature.
2. Update `documents/mock-claims/ussd.json` (and any affected catalogue text) via protected-writer and
   record the §10a review in `documents/agents/protected-doc-reviews.json` in the same commit; update
   `documents/mock-links.md`.
3. Dispatch the worker to build: USSD machine/repo/service/screen changes for the Media action and
   `activities.media` screen (visibility by audience at occurrence date, A-4 guardian, anonymous
   excluded, published non-expired only), glossary keys + USSD spec amendments, tests (USSD flow through
   `POST /ussd/session`, budget checks, guardian/anonymous/hidden cases), and any UI/simulator test or
   capture baseline the USSD console/simulator needs.
4. Parent runs `verify:fast`, USSD/API tests, `smoke` if auth/visibility touched, UI gates if `ui/**`
   touched, records baselines/parity, then Tier 2 independent review (Standards + Spec) and owner
   merge chain.

Acceptance criteria:

1. USSD activity detail offers Media only when the occurrence has at least one published non-expired
   item; no write/authoring verbs exist in USSD.
2. `activities.media` lists titles/types and short `/m/<16-hex>` URLs (or "link sent by SMS") within
   the handset budget, honouring audience, A-4 guardian and anonymous rules.
3. Glossary keys and USSD spec update land with the build; no stale copy or missing key.
4. Round-3 USSD mocks are cut, owner-signed, catalogued and any baselines compare as recorded.
5. Tests cover the USSD flow and edge cases; no new direct dependency.
6. No migration or wire-contract change lands without the owner naming it.

## Verification

Base (branch cut from merged `main` `322972c`, 2026-12-24):

gate-run 2026-12-24T22:56:26.072Z profile=docs steps=4/4 lines=4 bytes=731

## Acceptance

Pending.

## Review

Seat: consistent (placeholder — independent Tier 2 Standards + Spec review pending at round close; worker `ollama-cloud/deepseek-v4.1-flash:1214`, off-peak reviewer `ollama-cloud/mistral-large-4`).

## Review

Seat: consistent (placeholder — independent Tier 2 Standards + Spec review pending at round close; worker `ollama-cloud/deepseek-v4.1-flash:1214`, off-peak reviewer `ollama-cloud/mistral-large-4`).

## Deviations

- Round opened on the owner's "go to round 3" (2026-12-24) after PR #394 merged; off-peak window
  (22:5x local). Docker `TEST_DATABASE_URL` frontier remains on hold and the testing grill Q1–Q16
  remains dropped.
