# Round - occurrence-media-ussd (build round 3 of 3: USSD Media screen, inbox/activity-detail re-cut, mock/baseline/glossary)

|                        |                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — slice + Tier 2 fix pass ACCEPT; gates green; owner push/pr/merge words pending                                                 |
| Tier                   | 2 — multi-file USSD behaviour + mocks/baselines + independent review                                                                  |
| Mode                   | `attended` (mocks signed by owner; verbs wait for explicit words)                                                                     |
| Base                   | `322972c` (merged `main` after PR #394)                                                                                               |
| Review rounds          | 2 (Tier 2 Standards + Spec + wire/security review REWORK → one confirmation ACCEPT 2026-12-25)                                        |
| Gate runs in parent    | 4 (fast ×3 incl. one known PGlite flake isolated; smoke; UI gates)                                                                    |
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

| Seat             | Picked (local) | Window   | Class              | Candidate probed                                                                        | Basis                                                                                              |
| ---------------- | -------------- | -------- | ------------------ | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| mock-builder     | 2026-12-24     | off-peak | `mock-builder`     | `ollama-cloud/deepseek-v4.1-flash:1017` (pending probe)                                 | off-peak lead per seats.json                                                                       |
| grill-flash      | 2026-12-25     | off-peak | `grill-flash`      | `ollama-cloud/deepseek-v4.1-flash:1214`; `opencode/deepseek-v4.1-flash-free` — answered | tinyurl, shortcode and alphanumeric-code grills (`grill-me` loaded); free rung worked today        |
| protected-writer | 2026-12-25     | peak     | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — served                               | peak lead; signed catalogues + §10a fix pass                                                       |
| reviewer-pro     | 2026-12-25     | peak     | `reviewer-pro`     | `ollama-cloud/mimo-v2.6-pro` — §10a ACCEPT                                              | peak lead; `ussd.json` REWORK→confirmation ACCEPT `fc8b28c9…`; `v2-events.json` ACCEPT `d63550d9…` |

## Mock sign-off

13 round-3 states **owner-signed 2026-12-25** in `documents/mock-claims/ussd.json` (9) and
`documents/mock-claims/v2-events.json` (4); §10a ACCEPT by peak `ollama-cloud/mimo-v2.6-pro`
(`ussd.json` REWORK→ACCEPT `fc8b28c9…`; `v2-events.json` ACCEPT `d63550d9…`). Image folders:
`mockups/ussd/`, `mockups/v2-events/`, `mockups/notifications/` (tracked in origin).

| Surface      | Mock                                                      | Capture                                 | sha256                                                             | Signer | Date       | Verdict |
| ------------ | --------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------ | ------ | ---------- | ------- |
| USSD handset | `mockups/ussd/10-activity-detail.png`                     | n/a — mock catalogue (no live baseline) | `b9cbafb556b0bb2612da2b2321b4689aa0c10cef0c40c8a5bd4aa72a5f205957` | owner  | 2026-12-25 | signed  |
| USSD handset | `mockups/ussd/10b-activity-detail-no-media.png`           | n/a — mock catalogue                    | `0df1938503d429c3c399ee01ff64069d5be9f9c096a7913122f3477e1f4c64e1` | owner  | 2026-12-25 | signed  |
| USSD handset | `mockups/ussd/10c-activities-media.png`                   | n/a — mock catalogue                    | `0d221a66760c9badd1f86fc4f8644a0fed764d534b6ae1e0755fc53527cb63dc` | owner  | 2026-12-25 | signed  |
| USSD handset | `mockups/ussd/10d-activities-media-nalo.png`              | n/a — mock catalogue                    | `c2d38d42d0a356e6de9b1a069021d4e048bcf13d569e9b422108706c75002082` | owner  | 2026-12-25 | signed  |
| USSD handset | `mockups/ussd/48-inbox.png`                               | n/a — mock catalogue                    | `08ea5dd9a3b150202c9cbc44658905e706b584be283ffaf2797f8f3ec9bf2bcc` | owner  | 2026-12-25 | signed  |
| USSD handset | `mockups/ussd/50-item-summary.png`                        | n/a — mock catalogue                    | `ad91a59eb9a2c4be8cb336a4313deb5aa761f4534d89e4baad69be2b5736436c` | owner  | 2026-12-25 | signed  |
| USSD handset | `mockups/ussd/51-item-body.png`                           | n/a — mock catalogue                    | `d37ee98156329b2d59228f18bdaaa49d088c02f66204ee2aaae971ecb1952fd1` | owner  | 2026-12-25 | signed  |
| USSD handset | `mockups/ussd/51b-item-body-nalo.png`                     | n/a — mock catalogue                    | `d37ee98156329b2d59228f18bdaaa49d088c02f66204ee2aaae971ecb1952fd1` | owner  | 2026-12-25 | signed  |
| USSD handset | `mockups/ussd/54-mute-confirm.png`                        | n/a — mock catalogue                    | `23139ce340c0439774b4001f1d3c00b1d069da209dfde1d9a290a7d00374c1f7` | owner  | 2026-12-25 | signed  |
| Portal copy  | `mockups/v2-events/49-media-post.png`                     | baseline recapture in worker build      | `a70092bc57af7b33d4dbc83b9ed6b02dd6d1e4db4dba0da68197c2e59d26616f` | owner  | 2026-12-25 | signed  |
| Portal copy  | `mockups/v2-events/50-media-post-no-notice.png`           | baseline recapture in worker build      | `17052a29da7f0d7f5b68043231c9427dc17a11480eb2618ede0e4cea4fa23b94` | owner  | 2026-12-25 | signed  |
| Portal copy  | `mockups/notifications/81-template-trigger-variables.png` | baseline recapture in worker build      | `e2ea95c88151ac89104387bd943a0195d4f3d4748901b87e6baad16bdd484465` | owner  | 2026-12-25 | signed  |
| Portal copy  | `mockups/notifications/83-template-trigger-preview.png`   | baseline recapture in worker build      | `db3ca0bf8853bd75c2c370d53d0043b459ac220631cd6898509dd25dab43aab4` | owner  | 2026-12-25 | signed  |

Mock coverage: claimed 3 · e2e-only 1 · deferred 0 · prose 2 (ussd set; `v2-events` line: claimed 37 · e2e-only 2 · deferred 2 · prose 3)

## Mock parity

USSD handset states are mock-catalogue signed (no Playwright baseline for the handset mock set). Portal states 49/50/81/83 have signed mocks re-cut for the shortened link; their live-build baselines and UI copy/fixtures update in the worker build phase (round 3), so parity comparison follows that build. `80`/`82` images are byte-identical (hidden variables-pane copy updated only). USSD budgets: `10c` 155/182, `10d` 98/120, `51` 71/182, `51b` 71/120 (byte-identical body, kept as the 120 record).

Baseline parity (recaptured portal states, capture-verify pass):

| State                         | mock.sha256                                                        | Capture                                                        | Capture hash                                                       | Verdict                           |
| ----------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------- |
| 49-media-post                 | `a70092bc57af7b33d4dbc83b9ed6b02dd6d1e4db4dba0da68197c2e59d26616f` | `ui/e2e/baseline/event-media-post-live.png`                    | `b3e73cd33fec18240ecddf6ef30db44a8bde67311d1fb6d89227ca1259a1d45b` | recaptured; capture-verify passes |
| 50-media-post-no-notice       | `17052a29da7f0d7f5b68043231c9427dc17a11480eb2618ede0e4cea4fa23b94` | `ui/e2e/baseline/event-media-post-no-notice.png`               | `c74ca18bc245630b4441aa6eacb0b2d56e23ce062b470ed57a269ece8fc0513a` | recaptured; capture-verify passes |
| 81-template-trigger-variables | `e2ea95c88151ac89104387bd943a0195d4f3d4748901b87e6baad16bdd484465` | `ui/e2e/baseline/notifications-template-trigger-variables.png` | `24fca0e4cb603b14c7d1d498b6f5dce9752470b7de256851711eddc6aae6e4f5` | recaptured; capture-verify passes |
| 83-template-trigger-preview   | `db3ca0bf8853bd75c2c370d53d0043b459ac220631cd6898509dd25dab43aab4` | `ui/e2e/baseline/notifications-template-trigger-preview.png`   | `4ddfcf575987c15293e114a6b038f414f7f29ff97a7683791bff1b5c769161c4` | recaptured; capture-verify passes |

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

Base (branch cut from merged `main` `322972c`, 2026-12-24; specs approved/amended `b5a4411`, mocks signed `aa0fcd4`).

gate-run 2026-12-25T14:11:02.396Z profile=fast steps=4/4 lines=4 bytes=708

- Parent `verify:fast` 4/4 (format/lint/typecheck/test; 2094 passed / 83 skipped across 176 files; one isolated 15 s PGlite load timeout in `announce-once-migration.test.ts` on the first run passed isolated 4/4, then full rerun green — known flake, within two-rerun rule).
- Parent `npm run smoke`: **PASS** (compiled server on PGlite; auth/visibility/security gate touched).
- UI: typecheck, lint, api tests 782 passed, build (`VITE_GATEWAY_URL` set) PASS; targeted DOM suites 115 passed; four recaptured baselines (`49`/`50`/`81`/`83`) capture + capture-verify PASS; full `test:dom` run by worker showed four unrelated pre-existing flakes (`ContactsDialog`, `AdminUssdMenuPage`) that pass isolated.
- OpenAPI snapshot regenerated; new tests: codec unit (5), short-code repo both-driver block (4 PGlite + 4 pg when TEST_DATABASE_URL), public route/limiter (5), USSD occurrence-media integration (4), USSD media budget (5), plus updated suites.
- Docs gate before worker: `gate-run 2026-12-25T12:59:12.811Z profile=docs steps=4/4 lines=4 bytes=730`.

## Acceptance

Pending.

## Acceptance

| #   | Criterion                                                                                                                     | Met | Evidence                                                                                                                                                                                                          | Verdict  |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | USSD activity detail offers Media only with published non-expired visible item; no USSD authoring                             | yes | `src/ussd/machine.ts` minimal detail + conditional `3 Media`; `tests/api/ussd-occurrence-media.test.ts` (absence cases, anonymous, A-4 guardian, read-only)                                                       | ACCEPTED |
| 2   | `activities.media` lists titles/types + shortened host/path within 182/120 budgets, pageSize 2@182/1@120, `0 More`, read-only | yes | `src/ussd/{machine,glossary,screens,services,adapters}.ts`; `tests/api/ussd-occurrence-media.test.ts`, `tests/unit/ussd-media.test.ts` (exact 155/98), glossary/budget suites                                     | ACCEPTED |
| 3   | Glossary keys + USSD spec update with approved amendments                                                                     | yes | `src/ussd/glossary.ts` keys; USSD spec + occurrence spec owner-approved `b5a4411`; docs gates 4/4                                                                                                                 | ACCEPTED |
| 4   | Round-3 USSD mocks owner-signed, catalogued, baselines recorded                                                               | yes | 13 states owner-signed 2026-12-25, §10a ACCEPT `ussd.json` final `4b78d618…` + `v2-events.json` final `65261f13…`; portal baselines recaptured (4, capture-verify pass); USSD mock set has no Playwright baseline | ACCEPTED |
| 5   | Tests cover USSD flow/edge cases + short-link config/codec/route/limiter; no new dependency                                   | yes | root 2094 passed; new unit/db/api/USSD suites; no manifest change                                                                                                                                                 | ACCEPTED |
| 6   | No migration/wire change without owner gate; wire + security/abuse gates named                                                | yes | owner named wire-contract + security/abuse review 2026-12-25; no migration, no external data processor; OpenAPI regenerated                                                                                       | ACCEPTED |

## Review

Seat: consistent — Tier 2 independent Standards + Spec + owner-named wire-contract + security/abuse review by peak `reviewer-pro` `ollama-cloud/mimo-v2.6-pro` (different model from worker `cline-pass/cline-pass/deepseek-v4.1-flash-1214` and parent `ollama-cloud/deepseek-v4.1-flash:1214`) on frozen delta `aa0fcd4..0e8df50`: **REWORK**, one docs-level fix pass; implementation otherwise sound. P1: attended-detail reminders spec contradiction + non-attended numbering; P2: MEDIA_SHORT_BASE_URL production wording, mock 49 hint sentence, USSD 10/10c/10d GSM-7 wire-text drift, hidden-occurrence USSD test gap; Nits: docstring/test title/OpenAPI pattern/reserved segments/fail-open limiter row. Fix pass (`6e9c244`, owner re-approved reconciled specs + re-signed parity mocks 2026-12-25; §10a `v2-events.json` ACCEPT `65261f13…`, `ussd.json` REWORK→confirmation ACCEPT `4b78d618…`): specs reconciled (reminders placement, host-config wording, backlog AC-20 row), mocks 10/10b/10c/10d/48/50/51/51b/54 + 49 parity re-cut to built wire text, catalogues re-pinned, hidden USSD test added, fail-closed limiter + doc nits. **Confirmation round: ACCEPT**; wire-contract PASS (unchanged), security/abuse PASS (hardened). Mock parity spot-check passed on recaptured baselines and USSD budgets 155/182, 98/120, 71/71; pre-existing AC-20/N-11 inbox-size gap stays backlogged.

## Deviations

- CI fix-forward after PR #395 ui failure: `OccurrenceMedia.dom.test.tsx` long dialog test hardened for 64-worker CI load (wait for the mounted `[role=dialog]` node by label/text directly, 20s, avoiding Fluent Tabster accessibility-tree starvation; long test 120s); the other CI failure (`assistant-shell.dom.test.tsx`) is a pre-existing unrelated DOM flake.

- Tier 2 REWORK fix pass: specs reconciled (reminders placement attended vs non-attended; MEDIA_SHORT_BASE_URL explicit production), §2 review ACCEPT then owner re-approved 2026-12-25; parity re-cut mocks 10/10b/10c/10d/48/50/51/51b/54 + 49 to built GSM-7 wire text, owner re-signed 2026-12-25; hidden USSD test + doc nits + fail-closed limiter row; catalogues re-pinned via protected-writer + §10a (v2-events ACCEPT `65261f13…`; ussd.json REWORK→confirmation ACCEPT `4b78d618…`; v2-events ACCEPT `65261f13…`).

- Worker deviations: (1) signed mocks 10/10b and the amended USSD detail omit `3 Reminders` on attended events; reminders retained on non-attended detail (`3 Reminders`, Media at `4`), `member-registrations-member-notifications.md` still says event screen `3 Reminders` — reconcile or backlog; (2) `00 Main` line omitted on event detail/media (global `00` still works); (3) `MEDIA_SHORT_BASE_URL` explicitly required in production (may equal `PUBLIC_BASE_URL`; default `PUBLIC_BASE_URL` dev/tests); (4) USSD item body follows existing event-title/compact-date renderer; (5) pre-existing AC-20/N-11 inbox count gap untouched.
- Round-3 mocks re-cut to the settled 10-char Crockford base32 placeholder `bit.ly/9c1e4a7b2d` after three owner-approved spec amendments; portal baselines `event-media-post-live`, `event-media-post-no-notice`, `notifications-template-trigger-variables`, `notifications-template-trigger-preview` recaptured (hashes recorded below).

- Round opened on the owner's "go to round 3" (2026-12-24) after PR #394 merged; off-peak window
  (22:5x local). Docker `TEST_DATABASE_URL` frontier remains on hold and the testing grill Q1–Q16
  remains dropped.
- Peak window noted 12:26 local 2026-12-25 for model selection (protected-writer `cline-pass 1017`, reviewer `mimo-v2.6-pro`).
- Shortened first-party media link settled through three grills and three owner-approved spec amendments:
  Q1 first-party short host / Q2-Q8 surfaces; reopened 12-hex/48-bit + rate limiter; reopened alphanumeric
  **10-char Crockford base32 (50 bits)** (`bit.ly/9c1e4a7b2d` placeholder, lowercase canonical, input
  case-insensitive with I/L→1/O→0 and hyphens ignored, host cap 19, strict short-host matcher, legacy
  `/m/{token}` + `/m/<16-hex>` live, IP limiter 60/min/IP). Gates named: wire-contract + security/abuse
  review; no migration, no external data processor.
- Pre-existing catalogue gap: AC-20/N-11 in `member-registrations-event-notifications.md` say "latest three
  (two at Nalo's 120)" while the owner-signed `48-inbox` drawing shows five (four pending). Left outside
  this round's catalogue diff (UN-20-INBOX restored byte-identical to HEAD); logged in `documents/backlog.md`.
