# Round — mobile-readdb-step1 (ReadDb seam + DATABASE_READ_URL, variable unset)

|                        |                                                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED by parent (Tier 2 review ACCEPT) — gates green; awaiting owner merge word                                                                          |
| Tier                   | 2 (cross-cutting Db seam, session-adjacent paths, hosting config; independent code review required)                                                         |
| Mode                   | attended (next-steps grill Q1/Q10, all yes 2026-12-26)                                                                                                      |
| Base                   | `cd0006eb` (branch `chore/mobile-next-steps-grill`; amended mobile/api specs carried in-tree)                                                               |
| Review rounds          | 0                                                                                                                                                           |
| Gate runs in parent    | 2 (fast: first run interrupted by backgrounding; final `verify:fast` PASS 4/4 with `gate-run 2026-12-26T08:37:29.801Z profile=fast steps=4/4`)              |
| Spec                   | `documents/specs/member-registrations-mobile.md` (APPROVED) + `member-registrations-api.md` member-gateway/read-split text (reviewer-pro ACCEPT 2026-12-26) |
| Workers                | single-track with `chore/mobile-mocks-tranche1` (file-disjoint: this round owns `src/`, `tests/`, config only)                                              |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1214 (off-peak paid rung — free rung exhausted 2026-12-26)                                                          |
| Verbs this round needs | `merge` (owner, 2026-12-26: "Merge step 1")                                                                                                                 |
| git-seat-budget: 0     | declared for the merge-chain brief                                                                                                                          |

Worktree `wt-mobile-readdb`, branch `chore/mobile-readdb-step1`. No other worktree has this branch
checked out. Runs beside the mock tranche 1 round (file-disjoint).

## Plan

Step 1 of the settled two-step rollout (round 4 Q13): ship the optional read-database seam with
`DATABASE_READ_URL` **unset** — behaviour unchanged when unset.

- `src/config/env.ts`: optional `DATABASE_READ_URL` URL, never required; malformed fails boot.
- Narrow `ReadDb` port (read `query` only) beside the unchanged `Db` write/transaction seam;
  `pg` read pool created only when the variable is set, otherwise `ReadDb` aliases the write
  handle. `createApp` takes both handles; worker/pg-boss stay write-only.
- Route the declared read allowlist's pure-read repository/service methods to `ReadDb` (USSD
  domain reads after identity/session/rate-limit resolve on write; ordinary portal GET reads and
  reports); auth, sessions, USSD nonces/rate limits/`ussd_sessions`, idempotency, transactions,
  payment callback and write responses stay on `Db`. The database read-only role stays the
  backstop when a replica is later provisioned (step 2, separate owner step).
- Per-session write pin + 2-second lag budget + fallback/cool-down: implement the routing/fallback
  seam so unset/unreachable/over-budget degrades to the write DB; if the pin needs a migration,
  draft it additively (expand-only) and flag it — migrations run one at a time under the parent.
- `/health` pass/fail stays on the write DB; log `replica` vs `single` mode.
- Tests: PGlite suites keep passing with `readDb` aliased; spy/fake handle tests assert allowlisted
  reads hit `ReadDb` and never-listed paths never do; fallback tests for throwing/timing-out and
  unset-variable paths. No new dependency (`pg` only), no wire-contract change.

## Acceptance

- With `DATABASE_READ_URL` unset, behaviour is identical (full existing suites green).
- With a fake/spy read handle, allowlisted reads route to `ReadDb`; auth/idempotency/write paths never do.
- `npm run verify:fast` green in the parent worktree; independent Tier 2 code review (Standards +
  Spec) ACCEPT before the owner merge word. Step 2 (provision replica, set variable) is NOT in
  this round.

## Tier 2 code review (independent, AGENTS §3) — 2026-12-26

Reviewer: `reviewer-pro` lead `ollama-cloud/mistral-large-4` (worker ran on the 1214 build). **Verdict: ACCEPT** — no P1/P2. Verified: every method moved to ReadDb is a pure read; write responses read back on `Db` (offerings/pledges/registration-requests/series/events/subscriptions/members/headcounts); never-listed paths untouched (`ussd_sessions`/nonces/rate limits, member-auth n/a, payment callback, queue/worker, `/health`); `ReadDb` query-only, `Db` write/transaction seam unchanged, raw SQL stays raw and parameterised; env optional in both windows incl. production, malformed fails boot, unset aliases write and creates no replica pool; fallback tested with real routing assertions and HTTP-level spy; deferred items acceptable for step 1.

P3 findings and dispositions:

- **P3-1 comment** (`src/db/read.ts` said /health detail) — fixed: comment now reads boot-log only, non-fatal /health detail lands with step 2.
- **P3-2 migration-order guard test** — added `tests/db/migration-read-boundary.test.ts`: migration runner takes `Db` not `ReadDb`; migrate-cli and worker never reference `DATABASE_READ_URL`.
- **P3-3 overlag fallback test** — deferral recorded here: the lag signal itself lands with the replica in step 2; step 1 covers the bounded-timeout fallback path.
- **P3-4 replica-mode real pool** — exercised only via fake/spy handles in CI (no streaming replica per spec Q11); real-pool path covered by step 2 staging smoke.

Deferred to step 2 (as briefed): per-session write-pin migration; 2-second lag probe; non-fatal /health read-mode detail; real replica pool staging smoke.

## Verification

gate-run 2026-12-26T08:37:29.801Z profile=fast steps=4/4 lines=4 bytes=715

- `npm run verify:fast` PASS: format, lint, typecheck, test 4/4 (line above, in `wt-mobile-readdb`).
- Targeted suites after the P3 fixes: `tests/db/migration-read-boundary.test.ts`, `tests/db/read-db.test.ts`, `tests/api/read-routing.test.ts`, `tests/config/env.test.ts` — 4 files / 30 tests PASS.
- Tier 2 independent review (`reviewer-pro` `ollama-cloud/mistral-large-4`): ACCEPT, no P1/P2; P3-1 comment fixed, P3-2 migration-order guard test added, P3-3/P3-4 deferrals recorded above.
- Step 2 (Neon replica provisioning, DATABASE_READ_URL set, staging smoke, fallback drill, write-pin migration, lag probe) is NOT part of this round — separate owner-scheduled step per next-steps Q7.

## Review

Seat: consistent — independent Tier 2 reviewer `reviewer-pro` `ollama-cloud/mistral-large-4` (worker ran on the 1214 build); verdict ACCEPT, no P1/P2, P3 nits disposed (comment fixed, migration-order guard test added, step-2 deferrals recorded).
