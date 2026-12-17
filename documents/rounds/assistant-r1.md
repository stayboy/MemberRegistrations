# Round - assistant-r1 (spec amendments for the approved officer assistant)

|                        |                                                                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED - owner approved 2026-12-17 and authorised landing; 1214 (cline-pass) review ACCEPT 2026-12-17 (four P2s applied)                                                                                              |
| Tier                   | 1 - docs-only spec amendment (implementation frontier Q2)                                                                                                                                                               |
| Mode                   | `attended` (owner answered the implementation grill round "all yes" and added "put this under feature flag")                                                                                                            |
| Base                   | `d4f7196`                                                                                                                                                                                                               |
| Review rounds          | 0                                                                                                                                                                                                                       |
| Gate runs in parent    | 1 (docs profile)                                                                                                                                                                                                        |
| Spec                   | `documents/specs/member-registrations-assistant.md` (change log + Delivery rounds + implementation-round decisions + feature flag); `documents/specs/member-registrations-ui.md` (§4.2 rule 9 + AC-67 + change-log row) |
| Workers                | `single`                                                                                                                                                                                                                |
| Implementer            | parent ollama-cloud/deepseek-v4.1-flash:1214 (R1 docs amendments)                                                                                                                                                       |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                                                                                  |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| -------- | -------------- | ------ | -------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill    | 2026-12-17     | peak   | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | Implementation frontier round; rung 1 `opencode/deepseek-v4.1-flash-free` disabled for the day after the free usage limit; seat loaded `grill-me`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| reviewer | 2026-12-17     | peak   | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1214` | Owner directed 2026-12-17 that the R1 spec review runs on the 1214 build of the peak-selected provider (cline-pass); `GET https://api.cline.bot/api/v1/models` lists `deepseek/deepseek-v4.1-flash-1214` and a probe completion answered; the model was added to the local OpenCode config and reloaded so the dispatcher accepts it. Verdict: **ACCEPT 2026-12-17** on confirmation after four P2 fixes (reviewed assistant content sha256 `925aba03a1ead5e9487e6d2c988d069ce45cfaeee6e83fa624ebbae547cf6be0`; the UI amendment was reviewed in the same session). The earlier 0813 pass is superseded; its P2 (rate-limit/quota ambiguity) is fixed in decision 10. |

## Grill

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (peak) - skill: grill-me

The implementation frontier round (Q1–Q18: six rounds R1–R6; Tier 1 docs-only R1; Tier 2 peak
`worker-flash` for R2–R5; shell re-cut + `mockups/assistant` feature set; contracts inside R4/R5;
`200` + typed `notice` degradation; capability registry + page context; two off-by-default flags;
migration `0046_assistant`; `requireAssistantAdmin()` seam; zero new packages) was answered by the
owner **"all yes"** with the added instruction **"put this under feature flag"**. The round and the
answers are recorded in `mockups/chat-directive-panel.md` §8 and written into the spec's
`## Delivery rounds`; no settled decision is reopened.

## Plan

1. Amend `documents/specs/member-registrations-assistant.md`: add the change log, `## Delivery
rounds` (R1–R6, AC→round table, feature-flag rule and the 18 implementation-round decisions),
   keeping AC-1…AC-22 unchanged.
2. Amend `documents/specs/member-registrations-ui.md`: add the shell pointer and rule 9 in §4.2
   (assistant launcher + sidebar Assistant block behind the feature flag), AC-67, the status
   amendment sentence and the change-log row.
3. Keep the git-ignored design record (`mockups/chat-directive-panel.md` §8) in step with the
   answers.
4. Dispatch the independent spec review of the exact amended text on the owner-directed 1214 build of
   the peak-selected provider (`cline-pass/cline-pass/deepseek-v4.1-flash-1214`); record its verdict
   and the reviewed revision in the specs' status lines; then present for owner approval before R2.

Acceptance criteria (R1):

1. The assistant spec carries `## Change log` and `## Delivery rounds` with the R1–R6 table, the
   AC→round claims/deferrals, the feature-flag rule and the implementation-round decisions, and
   AC-1…AC-22 are unchanged in behaviour.
2. The UI spec carries §4.2 rule 9, AC-67, the 2026-12-17 status sentence and the change-log row.
3. Prettier passes on both specs; the docs gate profile passes; the independent owner-directed 1214
   (cline-pass) spec review records ACCEPT (or findings answered); no code, migration or API spec
   change is included.

## Verification

| Gate         | Command                        | Result                                                 |
| ------------ | ------------------------------ | ------------------------------------------------------ |
| docs profile | `node scripts/verify.mjs docs` | see signature below (skill, check-round, format, meta) |

gate-run 2026-12-17T14:36:01.453Z profile=docs steps=4/4 lines=4 bytes=741

## Mock sign-off

n/a - no user-visible surface (docs-only; mocks are R2).

## Mock parity

n/a - no mock.

## Acceptance

Spec review: **ACCEPT 2026-12-17** from the owner-directed 1214 (cline-pass) seat after the four
P2 findings were applied and confirmed (reviewed assistant content sha256
`925aba03a1ead5e9487e6d2c988d069ce45cfaeee6e83fa624ebbae547cf6be0`; the UI amendment was reviewed in
the same session). **ACCEPTED — owner approved the amended text on 2026-12-17 ("Approve and land R1")
and authorised the landing chain.** R2 starts only after this round is on `main`; the PR number and
merge are recorded in the commit body and the completion report.

## Deviations

- **Q14 generic-suggestion label.** The accepted Q14 recommendation named `Open Assistant` as the
  third generic suggestion; the 1214 review found that it collides with AC-2/AC-3, which require the
  three registry entries plus the separate `Open Assistant` launcher entry. The third generic
  suggestion is now `Find the Related Page`, and `Open Assistant` is the launcher action shown once;
  the curated Wave-1 labels are unchanged. Reviewer-mandated clarification of the approved decision.
- **Review seat.** The R1 spec review runs on `cline-pass/cline-pass/deepseek-v4.1-flash-1214` per the
  owner's 2026-12-17 direction (peak-selected provider, 1214 build). The earlier 0813 pass is
  superseded; its one P2 (rate-limit vs quota degradation) is fixed in decision 10.
- **Local model registration.** `cline-pass/deepseek-v4.1-flash-1214` was added to the user's OpenCode
  config (`~/.config/opencode/opencode.json`) and the service reloaded so the dispatcher accepts the
  model; the provider endpoint (`GET https://api.cline.bot/api/v1/models`) lists
  `deepseek/deepseek-v4.1-flash-1214`. No repository file carries that local config.
