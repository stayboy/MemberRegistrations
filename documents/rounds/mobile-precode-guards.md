# Round — mobile-precode-guards (pre-code docs + guards for the approved mobile spec)

|                        |                                                                                                                                  |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED by parent (Tier 1) — gates green locally; owner authorised the merge chain 2026-12-26                                   |
| Tier                   | 1 (spec-approved guards/CI/docs; no product behaviour, wire contract, migration or auth code)                                    |
| Mode                   | attended (owner "go" scoped to pre-code docs + guards, 2026-12-26)                                                               |
| Base                   | `a2f61847` (origin/main; approved mobile spec #402)                                                                              |
| Review rounds          | 0                                                                                                                                |
| Gate runs in parent    | 3 (full profile: 5/7, stopped only on missing TEST_DATABASE_URL locally; fast profile PASS 4/4; meta/ci targeted 363 tests PASS) |
| Spec                   | `documents/specs/member-registrations-mobile.md` (APPROVED 2026-12-26) + `documents/specs/mobile-journey-states.json`            |
| Workers                | single                                                                                                                           |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1214 (off-peak paid rung, free rung exhausted 2026-12-26)                                |
| Verbs this round needs | `merge` (owner, 2026-12-26: merge chain commit, push, PR, checks, squash merge)                                                  |
| git-seat-budget: 0     | declared for the merge-chain brief                                                                                               |

Worktree `wt-mobile-precode`, branch `chore/mobile-precode-guards`, base `a2f61847` (origin/main).
No other worktree has this branch checked out.

## Plan

Deliver the approved mobile spec's pre-code artefacts (no `mobile/` app code, no mocks, no wire
contracts, no migrations):

1. **Owning-spec amendments**
   - `member-registrations-api.md`: `/member-auth/*` + `/member-gateway/v1/*` member gateway
     (allowlist, bearer injection, `member:<memberNo>` actor, own-member scoping), `Db`/`ReadDb`
     seam + optional `DATABASE_READ_URL`, read-freshness NFR (2-second budget, per-session pin,
     write-DB fallback), deployment/environment names, project layout note for the future
     `mobile/` workspace, changelog line.
   - `member-registrations-event-notifications.md`: amend the Out-of-Scope bullets ("A native
     mobile app or public member web portal", "Push notifications (APNs/FCM/Web Push)") to record
     they are superseded by the approved mobile spec (push = normal `push` delivery channel,
     permitted-when-ready; owning-spec rules for channels extend to push as settled in round 5).
   - `member-verification-initiation.md` / member-record verification text: change only if the
     mobile Verify-contact flow (initiate only, acceptance page completes) contradicts it;
     otherwise record no-change with the reason.
2. **Guard extensions**
   - `scripts/round/mock-claims.mjs`: `acIdOf`/`resolveAnchor` recognise `AC-MOB-\d+[a-z]?`
     (+ tests).
   - `scripts/check-round.mjs`: `mobile/package.json` joins `MANIFEST_PATHS`; `mobile/**` source
     paths count as code with a Tier 1 floor; mobile surface changes require a
     `## Mock sign-off` row + `Mock coverage:` line resolving to a signed mobile catalogue state
     (+ `tests/meta/check-round.test.ts` cases).
3. **Classifier + CI**
   - `scripts/ci/classify-lanes.mjs`: path-specific triggers — `documents/mock-claims/mobile.json`
     and `mockups/mobile/**` select the `mobile` lane without forcing UI lanes; existing desktop
     catalogues keep UI behaviour; `openapi.json` and shared inputs trigger both lanes; fail-safe
     `mobile=true` default in the `changes` job.
   - `.github/workflows/ci.yml`: always-created required `mobile` and `mobile-e2e` jobs (no
     job-level `if:`); heavy steps gated on the `mobile` output (plus a safe no-op while the
     `mobile/` workspace does not exist yet, so this PR's own checks pass); `mobile` job runs in
     the pinned Playwright container `mcr.microsoft.com/playwright:v1.64.1-noble`; CI meta-gating
     tests extended/extended expectations updated.
4. **Verification recorded here** at acceptance with the `gate-run …` signature line.

## Acceptance

- Owning-spec amendments land as text only (no behaviour change in code).
- `acIdOf` resolves `AC-MOB-87`-style headings; `check-round --staged` enforces the mobile rules
  with tests; classifier output for `mobile.json`/`mockups/mobile/**` selects `mobile` only,
  `ussd.json` still selects `ui`, `openapi.json` selects both.
- CI creates `mobile` + `mobile-e2e` required checks on every PR (no-op heavy steps when the lane
  is unselected or the workspace is absent); this PR's own `verify`/`ui`/`ui-e2e`/`mobile`/
  `mobile-e2e` checks are green.
- Parent runs the gates (format, lint, typecheck, tests incl. meta) and records them below before
  acceptance; nothing is committed without the owner's word.

## Verification

gate-run 2026-12-26T07:05:33.196Z profile=fast steps=4/4 lines=4 bytes=716

- Parent gates in this worktree: `npm run format:check` PASS, `npm run lint` PASS, `npm run typecheck` PASS, `npx vitest run tests/meta tests/ci/classify-lanes.test.ts` PASS (18 files / 363 tests), `node scripts/verify.mjs fast` PASS 4/4 (line above).
- `node scripts/verify.mjs full` stopped at the test step locally only because `TEST_DATABASE_URL` (the pooled pg lane) is unset in this worktree; CI supplies the scratch Postgres. Recorded, not waived.
- Verification text check: no edit to `member-verification-initiation.md` or the member-record verification text — neither contradicts initiate-only mobile Verify contact (worker check, parent-reviewed diff).
- Root `verify:mobile` / `mobile:e2e` scripts are not added here (a scripts-only manifest change would force a lockfile move under R8); they land with the mobile workspace round, behind the CI workspace-present gate.

## Acceptance (parent, Tier 1)

Accepted in writing by the parent: the diff matches the Plan (owning-spec text, AC-MOB guard extensions, path-specific classifier, always-created mobile/mobile-e2e jobs with workspace-absent no-ops), with the worker's five flagged decisions reviewed and kept. Uncommitted pending the owner's commit/merge word; `mobile`/`mobile-e2e` become _required_ in the GitHub ruleset only when the owner adds them there (the jobs themselves are always created and report green as no-ops until the workspace lands).
