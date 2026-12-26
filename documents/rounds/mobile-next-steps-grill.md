# Round — mobile-next-steps-grill (sequencing after the pre-code guards merged)

|                     |                                                                                                                                                                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status              | ANSWERED 2026-12-26 — all eleven yes (landed order, static wire-design mocks, 32-state first tranche, Tier 1 mock rounds, ruleset now, Neon step 2 separate, SDK-pin preflight, one R1-core §16 bundle gating code only, contract seam, mobile-foundation milestone) |
| Tier                | 1 (grill/record; sequencing decisions feed Tier 1/2 rounds)                                                                                                                                                                                                          |
| Mode                | attended (owner "grill on next steps", 2026-12-26)                                                                                                                                                                                                                   |
| Base                | `cd0006eb` (origin/main; pre-code guards #404 merged)                                                                                                                                                                                                                |
| Review rounds       | 0                                                                                                                                                                                                                                                                    |
| Gate runs in parent | 0                                                                                                                                                                                                                                                                    |
| Spec                | `documents/specs/member-registrations-mobile.md` (APPROVED 2026-12-26) + `documents/specs/mobile-journey-states.json`                                                                                                                                                |
| Deviations          | none — the round below is the seat's, unedited. Fact corrections are noted beside it only.                                                                                                                                                                           |
| Grill seat          | `grill-flash` — free rung failed mid-task 2026-12-26 (usage limit, disabled for the day); served by `ollama-cloud/deepseek-v4.1-flash:1214` (off-peak paid rung).                                                                                                    |
| Implementer         | parent opencode/muse-ember-1.1-free (grill orchestration, answers record, Q2 spec amendment, ruleset update)                                                                                                                                                         |

Worktree `wt-mobile-nextsteps`, branch `chore/mobile-next-steps-grill`. No other worktree has this
branch checked out.

## Parent notes beside the round (no rewriting of the seat's text)

- State facts the seat relied on were verified by the parent before dispatch: `mockups/mobile/` and
  `documents/mock-claims/mobile.json` do not exist; the `mobile/` workspace does not exist; the
  `mobile`/`mobile-e2e` jobs exist as green no-ops and are not yet in the ruleset required list
  (the ruleset currently requires `verify`, `ui`, `ui-e2e`); `ReadDb` code and the Neon replica do
  not exist yet.

## Round — seat: `grill-flash` (`ollama-cloud/deepseek-v4.1-flash:1214`), 2026-12-26

❓ **Q1** - **Landing order of the next rounds**: The mobile pre-code guards are merged. Among the work now unblocked — the first mobile wire-design mock tranche, the Expo workspace scaffold, the §16 package bundle approval, and the backend rounds (ReadDb step 1; member-auth/member-gateway) — should the order be: preflight facts dispatched now and a `reviewer-pro` spec review of the amended `member-registrations-api.md` text (the pre-code round recorded 0 review rounds) ahead of any backend code round; the first mobile mock tranche first on the mobile track; ReadDb step 1 as its own Tier 2 round, file-disjoint from the mobile track, running beside that tranche; the member-auth/member-gateway contract-only PR after the wire designs it needs are signed; the Expo workspace scaffold after the §16 bundle is approved; then member-auth/member-gateway implementation and mobile feature rounds against the frozen contract?

➡️ Yes — mobile wire design and signed mock first, the API-spec review and preflight facts ahead of any code, ReadDb step 1 running independently beside the mock tranche, the member-auth/member-gateway contract-only PR after the relevant signed wire designs, and the workspace scaffold after the §16 approval.

**Cost:** mock-first delays the first green mobile workspace and the member-auth/member-gateway backend by the owner's signing turnaround; the static wire-design prototype is throwaway work; running ReadDb step 1 beside a mock tranche doubles concurrent review, gate and worktree load; the API-spec review adds a dispatch before backend code.

---

❓ **Q2** - **How the first signed mock exists before an Expo build**: The approved spec says the signed surface is the Expo-web Playwright capture at both viewports, yet `check-round` R6 refuses a change under `mobile/app/` or `mobile/src/` without a `## Mock sign-off` row resolving to a signed state in `documents/mock-claims/mobile.json`, and an Expo-web capture needs an Expo app — which in turn needs the §16 bundle and the SDK pin — to exist. Should the mobile wire-design mock be cut as USSD was: a static phone-frame HTML/CSS prototype under `mockups/mobile/` (like `mockups/ussd/simulator.html`), captured by a Playwright script at 360×740 and 390×844 with a frozen clock and animations disabled, recorded in the protected catalogue with `capture: "static-html"` and signed by the owner as the wire design — with the Expo-web Playwright capture later serving only as the zero-tolerance build baseline compared 1:1 against those signed mocks, and the spec sentence naming the Expo-web capture the signed surface amended before the first mock round? (The alternative is a minimal Expo workspace scaffold rendering fixture states, with the §16 approval and SDK pin first, so the first signed PNG comes from the Expo-web export.)

➡️ Yes — cut the first signed wire-design mock from a static phone-frame prototype, sign it as the drawing, amend the spec's capture wording before the mock round, and keep the Expo-web capture as the zero-tolerance build baseline against the signed mock.

**Cost:** one spec amendment with re-review and owner approval before the mock round; the static prototype is throwaway and must mirror the RN token primitives closely, so a font or metrics mismatch between HTML and Expo-web may force a re-cut and protected-catalogue re-record; the build is compared against a drawing not rendered by the app itself.

---

❓ **Q3** - **First mock tranche scope**: The registry has 143 states — shell-navigation 9, authentication 10, giving 13, pledges 11, payments 4, welfare 11, activities 5, attendance 9, presbyter 14, notifications 10, push 5, profile 7, register 6, anonymous 6, privacy 9, deep-links 4, verification 10. Should the first mock tranche be the 32-state slice of shell-navigation (9) + authentication (10) + giving (13) — 64 PNGs at the two viewports — with the remaining 111 states in later journey-group tranches, rather than all 143 states in one tranche (286 PNGs) or a thinner shell + authentication slice (19 states)?

➡️ Yes — first tranche is the 32-state shell + authentication + giving slice; the remaining 111 states follow in later journey-group tranches.

**Cost:** until later tranches land the mobile catalogue's `Mock coverage:` line carries many `deferred` ACs and R6 blocks building surfaces beyond shell/OTP/giving; later tranches may need re-cuts (each recut is a protected-catalogue re-record); the first tranche already carries the most complex states (split editor, confirmation sheets) before any app screen exists.

---

❓ **Q4** - **Who cuts, catalogues, links and signs each mock tranche**: Should each mock tranche round run as: the worker seat builds the static phone-frame HTML/CSS and capture script under `mockups/mobile/` and writes the PNGs; a dispatched `protected-writer` seat creates or edits the protected `documents/mock-claims/mobile.json` (never the parent); `reviewer-pro` reviews that exact catalogue text with its gap pass and the parent records the `documents/agents/protected-doc-reviews.json` entry with the recomputed sha256 in the same commit; the parent updates `documents/mock-links.md` with one `mockups/mobile/...` row per state and writes the round doc's `## Mock sign-off` rows; and the owner alone flips states from `target` to `signed` with `{by, at, sha256}`?

➡️ Yes — worker cuts, protected-writer writes the catalogue, reviewer-pro reviews it, parent links and records, owner signs.

**Cost:** every tranche and every recut pays the protected-writer → reviewer-pro → record-entry chain and an owner signing pass before its states are `signed`; the parent cannot touch the catalogue itself, so a late catalogue fix waits on a seat; `mock-links.md` gains a row per state (up to 286 rows for the full set); `auto-signed` is available only in an unattended round.

---

❓ **Q5** - **Tier of the mock tranche rounds**: Should each mock tranche be a Tier 1 round — plan in the round doc, a worker implements prototype and capture, `protected-writer` writes the catalogue, `reviewer-pro` reviews the protected catalogue, the parent accepts in writing — rather than Tier 0 (which a protected-document change cannot be alone), with code rounds keeping their settled tiers (workspace scaffold Tier 2 under the `mobile/` floor, §16 runtime packages and multi-file change; ReadDb step 1 Tier 2; member-auth/member-gateway Tier 2), and preflight facts run as dispatches folded into the round they serve rather than as a round of their own?

➡️ Yes — each mock tranche is a Tier 1 round; fact-finding is a dispatch; code rounds keep their settled Tier 2.

**Cost:** a Tier 1 round per tranche adds a worker dispatch, round doc and written acceptance for drawing work; a preflight recorded only in its round doc is not a standalone artefact; Tier 0 would be lighter but cannot carry the protected catalogue without the pro review anyway.

---

❓ **Q6** - **Required-check ruleset timing**: `mobile` and `mobile-e2e` are created on every PR and report green as no-ops while `mobile/` is absent, and the `main - require verify` ruleset requires only `verify`, `ui` and `ui-e2e`. Should the owner add `mobile` and `mobile-e2e` to the ruleset now — as soon as one PR has shown both checks reporting green — so the required set is complete before any mobile path can merge, rather than waiting for the workspace round that makes the jobs run real steps?

➡️ Yes — the owner adds both checks to the ruleset now, once both have reported green on a PR.

**Cost:** every PR until the workspace lands waits on two checks that only echo a no-op; an owner ruleset edit now and possibly a second adjustment if job names change at the workspace round; the required checks give no real assurance until the heavy steps run.

---

❓ **Q7** - **Neon replica provisioning trigger (step 2)**: Step 1 ships the optional `ReadDb`/`DATABASE_READ_URL` with the variable unset and needs no replica. Should step 2 — the owner provisioning the same-project Neon read replica, running the staging replication smoke and the disable-replica fallback drill, recording lag/fallback monitoring and the runbook, then setting `DATABASE_READ_URL` in Vercel Production — be a separate step opened only after step 1 has merged and deployed variable-unset, not gated on a measured contention threshold, and kept out of step 1's round?

➡️ Yes — step 2 is a separate owner-scheduled step after step 1 merges, not gated on a measured trigger and not folded into step 1.

**Cost:** replica compute starts billing when the variable is set (amount UNVERIFIED); an extra Vercel env change and redeploy; step 2 needs the replica to exist before the staging smoke can run; if Neon replica capability or pricing is unavailable, step 2 parks and production stays single-database.

---

❓ **Q8** - **Expo SDK pin and OS floor as a dispatched preflight fact**: Per round 1 Q10 the floor is Android 8 (API 26) / iOS 16, adopting the pinned Expo SDK's floor and recording the change if it is higher. Should the SDK pin be a preflight fact rather than a fresh owner decision — the workspace round's preflight records the current stable Expo SDK with its React Native/React/Node pairing, typed-routes and test-tool compatibility, and its exact minimum Android API and iOS version; the round pins that SDK; if its floor exceeds Android 8 / iOS 16 the raised floor is recorded in the spec as a clarifying amendment; and the §16 bundle approval names the SDK's major line?

➡️ Yes — pin the current stable Expo SDK from preflight facts, record any raised floor in the spec, and let the §16 bundle approval name the major line.

**Cost:** adopting the current stable SDK may raise the OS floor and exclude Android 8 / iOS 16 devices; the newest SDK may have test-tool or typed-routes incompatibilities that force a different pin; the owner sees the exact version only at the §16 approval and the floor edit.

---

❓ **Q9** - **§16 bundle scope and whether it gates mocks or only code**: Should one §16 approval bundle cover the R1 core — the Expo SDK with its React Native/React suite and `expo-router`, `expo-secure-store`, `expo-crypto`, `expo-linking`, `expo-device`, `expo-application`, `@react-native-community/netinfo`, `zod` declared in `mobile/package.json`, `jest-expo`, React Native Testing Library, and `openapi-typescript` as the Lane-B record — with `expo-notifications` and `expo-updates` excluded into a later bundle (push is permitted-when-ready; OTA stays off until its terms are verified), approved with lockfile evidence and the owner's approval naming `mobile/` and each major line before the workspace round; and should that bundle gate only the workspace and code rounds, so a static-HTML mock tranche using the repo's pinned Playwright needs no §16 record?

➡️ Yes — one R1-core bundle (with `expo-notifications` and `expo-updates` in a later bundle) gating the workspace and code rounds only, not a static-HTML mock tranche.

**Cost:** a long evidence table and owner approval naming many packages and major lines (Lane-A feature scoring and critical tags for runtime packages, Lane-B three-line confinement for test and types packages; transitive dependencies ride along only while the subtree scan stays clean); any package name or licence found later needs a second approval; if the mock route were Expo-first this bundle would gate the first mock tranche too.

---

❓ **Q10** - **Backend in parallel with mocks and workspace under the contract seam**: Should the backend tracks run as follows — ReadDb step 1 changes no wire contract and only `src/`, tests and config, so it runs as its own Tier 2 round beside the mock tranche (file-disjoint from `mockups/mobile/**`, `documents/mock-claims/mobile.json`, `documents/mock-links.md`, `mobile/**`); member-auth/member-gateway is a wire-contract and auth change, so its contract-only PR (spec text, Zod schemas, `openapi.json` snapshot) opens and merges after the wire designs it needs are signed, and only then the API and mobile tracks branch against the frozen contract; and the workspace scaffold proceeds without calling any endpoint until that contract is frozen?

➡️ Yes — ReadDb step 1 runs beside the mock tranche now; member-auth/member-gateway starts with its contract-only PR after the relevant wire designs are signed, then API and mobile run in parallel under the frozen contract.

**Cost:** two concurrent tracks double the gate runs, worktrees and owner attention; the contract-only PR must enumerate every member-safe allowlisted route and missing member self-service endpoint up front; a gap found in the signed wire design after the freeze costs a contract-amendment PR; live-vs-mock conformance remains the merge gate for member screens.

---

❓ **Q11** - **What "done" means for the next milestone**: Should the next milestone — say "mobile foundation" — be closed only when: (a) the `reviewer-pro` spec review of the amended `member-registrations-api.md` text and the preflight facts (SDK pin, §16 licence evidence) are recorded; (b) the §16 R1-core bundle is approved; (c) the first mock tranche is cut, catalogued in the protected mobile catalogue, linked from `documents/mock-links.md` and owner-signed; (d) the Expo workspace scaffold is merged with the root scripts in place, the registry-completeness test included, and `verify:mobile` running its real steps green in CI; (e) ReadDb step 1 is merged with `DATABASE_READ_URL` unset — and should the milestone explicitly exclude member-auth/member-gateway code, the Neon replica (step 2), the remaining mock tranches, push and OTA?

➡️ Yes — close "mobile foundation" on (a)–(e) and exclude member-auth/member-gateway code, replica step 2, later mock tranches, push and OTA.

**Cost:** the milestone spans four or five rounds and several seats, so an unattended run needs the owner to name it; the remaining mock tranches and member-auth/member-gateway code stay outside and need a next milestone; if any item slips the milestone stays open and no member journey is demonstrably shippable yet.

---

**Facts to dispatch (not owner questions; UNVERIFIED until a named source or the environment answers):**

- The current stable Expo SDK ↔ React Native ↔ React pairing, Node requirement, minimum Android API and iOS versions (against the Android 8 / API 26 and iOS 16 floor), typed-routes behaviour, and `jest-expo` + RNTL compatibility with that pair — needed at the workspace round's preflight.
- §16 licence and package evidence for the R1-core bundle: lockfile SPDX, subtree licences and dev flags, install scripts, allowlist classification, Lane-A/Lane-B placement for the Expo/RN suite, `expo-router`, `expo-secure-store`, `expo-crypto`, `expo-linking`, `expo-device`, `expo-application`, `@react-native-community/netinfo`, `zod` in mobile, `jest-expo`, RNTL and `openapi-typescript`; plus the same for `expo-notifications` and `expo-updates` in their later bundle.
- Repo preflight: whether the amended `member-registrations-api.md` text has had a `reviewer-pro` review (the pre-code round recorded none); the current `main - require verify` ruleset required-check list and whether `mobile`/`mobile-e2e` have reported on a PR; `scripts/deps.mjs` and npm workspace hoisting for a new `mobile` workspace; whether `scripts/round/mock-claims.mjs` already validates the mobile catalogue's `surface`, `viewport` and `capture` fields or needs a guard extension before the first catalogue.
- Gap analysis of member-facing journeys whose member self-service `/v1` endpoints are missing today (the endpoint list the contract-only PR must add) — per registry journey group.
- Neon read-replica capability and price on the current plan, replay-lag signal, current primary region versus Vercel `fra1`, and whether any staging environment exists for the step-2 replication smoke.
- Store and provider setup not recorded in the files: Play closed testing, Apple TestFlight/developer account and signing, Firebase project and APNs key, EAS project and Update terms.
- Wire-design facts not yet verified from rounds 1–5: current `VERIFICATION_LINK_BASE` host and mobile-browser `/v#t=<token>` handling; Maestro/emulator API 26 feasibility on the runner; Playwright container/Expo-web determinism; `expo-notifications` direct FCM/APNs capability; FCM/APNs processor terms and Ghana push/SMS economics.

## Owner answers

_Pending._

## Owner answers (2026-12-26)

Owner: "all yes".

All eleven answers are written into the sequencing record below; the one spec amendment they require (Q2 capture wording) is applied in `documents/specs/member-registrations-mobile.md` (Vocabulary, Mock set bullet, FR-MOB-113).

| Q   | Answer | Settled sequence                                                                                                                                                                                                                                                                                                                                                 |
| --- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Yes    | Preflight facts + `reviewer-pro` review of amended API spec ahead of backend code; first mock tranche first on mobile track; ReadDb step 1 beside it (Tier 2, file-disjoint); member-auth contract-only PR after relevant wire designs signed; Expo scaffold after §16 approval; then implementation against frozen contract.                                    |
| Q2  | Yes    | First signed mock = static phone-frame HTML/CSS prototype (`capture: static-html`) signed as the drawing; Expo-web capture = zero-tolerance build baseline vs signed mock; spec capture wording amended (done above).                                                                                                                                            |
| Q3  | Yes    | First tranche = 32 states (shell-navigation 9 + authentication 10 + giving 13), 64 PNGs at 360x740 + 390x844.                                                                                                                                                                                                                                                    |
| Q4  | Yes    | Worker cuts PNGs/script; protected-writer writes `documents/mock-claims/mobile.json`; reviewer-pro reviews exact catalogue text; parent records `protected-doc-reviews.json` entry (recomputed sha256) in same commit; parent updates `documents/mock-links.md` + mock sign-off rows; owner alone flips target to signed.                                        |
| Q5  | Yes    | Each mock tranche Tier 1; code rounds keep settled Tier 2; preflight facts are dispatches inside the round they serve.                                                                                                                                                                                                                                           |
| Q6  | Yes    | Owner adds `mobile` + `mobile-e2e` to the ruleset now (both reported green on #404).                                                                                                                                                                                                                                                                             |
| Q7  | Yes    | Neon step 2 separate, after step 1 merged+deployed unset; not threshold-gated; not folded into step 1.                                                                                                                                                                                                                                                           |
| Q8  | Yes    | Expo SDK pin is a preflight fact; pin current stable SDK at workspace round; record any raised OS floor as spec clarification; §16 names major line.                                                                                                                                                                                                             |
| Q9  | Yes    | One R1-core §16 bundle (Expo/RN suite, expo-router/secure-store/crypto/linking/device/application, netinfo, zod in mobile, jest-expo, RNTL, openapi-typescript Lane-B) before workspace round; expo-notifications/expo-updates in a later bundle; bundle gates code only, not static mocks.                                                                      |
| Q10 | Yes    | ReadDb step 1 beside mock tranche (file-disjoint); member-auth contract-only PR after wire designs signed; scaffold without endpoints until contract frozen.                                                                                                                                                                                                     |
| Q11 | Yes    | Milestone `mobile foundation` closes on (a) API-spec review + preflight facts recorded, (b) §16 R1-core approved, (c) first tranche cut/catalogued/linked/signed, (d) workspace merged with root scripts + registry test + verify:mobile real steps green, (e) ReadDb step 1 merged unset; excludes member-auth code, replica step 2, later tranches, push, OTA. |

## Q6 ruleset update (parent, 2026-12-26)

Owner answered Q6 yes. The parent updated ruleset `main - require verify` (26950867) via the GitHub API: required status checks are now `verify`, `ui`, `ui-e2e`, `mobile`, `mobile-e2e` (both mobile checks reported SUCCESS on PR #404 before the update). Verified by re-reading the ruleset after the PUT. The same PUT preserved name/target/enforcement/conditions/rules with only the two contexts added.

## Q1 first steps

- `reviewer-pro` spec review of the amended `member-registrations-api.md` text dispatched 2026-12-26 (`ollama-cloud/mistral-large-4`); verdict to be recorded here and in the API spec status/changelog if rework is required.
- Preflight facts (Expo SDK pin, §16 licence evidence, Neon replica facts, endpoint gap analysis) are dispatches folded into the rounds they serve (Q5).

## API-spec review (AGENTS §2) — 2026-12-26

Seat: `reviewer-pro` (`ollama-cloud/mistral-large-4`). **Verdict: ACCEPT** — no contradictions with the mobile spec, AGENTS §6/§12 or existing contracts; two P2 one-sentence text additions and three P3 notes.

- **P2-1 applied:** API spec Deployment bullet now records the two-step rollout (step 1 variable unset, merged and deployed; step 2 separate owner-scheduled replica provisioning, not threshold-gated, not folded into step 1).
- **P2-2 applied:** Member gateway section now states refusals reuse the existing stable problem+json codes and that the full allowlist enumeration is fixed at the contract-only PR before the freeze.
- **P3-1 applied:** the Member gateway and read/write split block now restates `reviewer-pro` spec review and owner approval before any code.
- **P3-2/P3-3 noted:** AGENTS §6 (`alone holds the bearer`) and §12 (`Db` only access path) literal tensions flagged for a protected-writer clarification when the ReadDb/member-gateway implementation lands; no substance conflict (both gateways server-side in-process; `Db` stays write/transaction seam).
- **P3-4 noted:** allowlist enumeration deferred by design to the contract-only PR (next-steps Q10), now stated in the API spec per P2-2.

## Verification

gate-run 2026-12-26T08:42:25.271Z profile=docs steps=4/4 lines=4 bytes=737

- `node scripts/verify.mjs docs` PASS 4/4 in `wt-mobile-readdb` after the round-doc header rows; prettier clean.
