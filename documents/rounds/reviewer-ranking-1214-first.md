# Round - reviewer-ranking-1214-first

|                        |                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | ACCEPTED - owner direction 2026-12-17; section 10a accepted on the 0813 pin                                                                            |
| Tier                   | 1 - review-seat ranking only, no product behaviour                                                                                                     |
| Mode                   | `attended` (owner gave the direction directly, 2026-12-17)                                                                                             |
| Base                   | `5e681a2`                                                                                                                                              |
| Review rounds          | 1                                                                                                                                                      |
| Gate runs in parent    | 1                                                                                                                                                      |
| Spec                   | `AGENTS.md` sections 3 and 10a - governance text                                                                                                       |
| Workers                | `single`                                                                                                                                               |
| Implementer            | `worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (protected text); parent ollama-cloud/deepseek-v4.1-flash:1017 (seats, round doc, integration)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                      |

## Plan

Owner direction (2026-12-17), replacing the day's temporary 1214 direction and its owed keep-or-revert
prompt: rank rather than switch. Review roles - spec reviews and section 10a protected-text reviews -
rank the 1214 build first and `deepseek-v4-pro` build `0813` second; the 1214 rung's provider follows the
window (cline-pass at peak, ollama-cloud off-peak). `0813` remains preferred on quality for protected text
but is not budget friendly, so in an attended round over budget the parent asks the owner to choose 0813 or
1214; no answer parks the dispatch, and a 1214 dispatch that fails after it starts parks rather than
falling mid-review.

`documents/agents/seats.json` `reviewer-pro` (not protected) carries the same ranking and the note;
1017, minimax and mimo are no longer reviewer candidates. The code-review seat (`AGENTS.md` section 3,
Tier 2) is unchanged.

## Verification

`protected-doc-review` guard 7/7 after the re-pin; `seat-model` and `seat-rule-agreement` pass;
parent fast gate recorded here. The first run lost nnounce-once-migration to its 15 s timeout under load (40 s file, Docker stack up); the single re-run passed 4/4.

gate-run 2026-12-17T16:27:03.943Z profile=fast steps=4/4 lines=4 bytes=1085

## Acceptance

**ACCEPTED.** Section 10a ACCEPT on the 0813 pin after two passes (G2-G6 closed, G7 kept by the owner);
the record is re-pinned in the same commit. No product code changed; the ranking is live for the first
round that opens after this merge.

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate probed                                 | Basis                                                |
| ---------------- | -------------- | ------ | ------------------ | ------------------------------------------------ | ---------------------------------------------------- |
| protected-writer | 2026-12-17     | peak   | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | Peak order; both passes on the same rung             |
| reviewer         | 2026-12-17     | peak   | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813`              | The current section 10a pin reviews its own demotion |
