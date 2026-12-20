# Round - mvp-local-release (cut the local `v0.1.0-mvp` claim)

|                        |                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Status                 | OPEN — owner signed all 25 auto-signed states and approved the clean-volume boot (2026-12-20); catalogue pass next |
| Tier                   | 1 — ops/docs round; the tag itself is a separate owner verb (§9), the catalogue edits are §10a-gated               |
| Mode                   | `attended` (owner\'s verdicts gate the sitting; tag waits for its own word)                                        |
| Base                   | `9c29467`                                                                                                          |
| Review rounds          | 0                                                                                                                  |
| Gate runs in parent    | 1                                                                                                                  |
| Spec                   | `documents/releases/v0.1.0-mvp.md` (the draft claim being certified) + OS-21                                       |
| Workers                | `single`                                                                                                           |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (checklist, gates, claim update)`                                    |
| Verbs this round needs | `branch, commit, push, pr, merge` (tag on its own word only)                                                       |

## Context

Cutting the **local** `v0.1.0-mvp` tag: it certifies the local Docker Compose stack, reproducible
from a clean volume, screens compared against drawings — explicitly not production (OS-21). The
draft claim (`documents/releases/v0.1.0-mvp.md`) names the gate in front of the tag and the
verification table to re-run at the cut.

**The gate:** the owner\'s verdicts over the **25 auto-signed mock states**
(`documents/parity/auto-signed-review.md`: 17 `v2-shell`, 5 `v2-imports`, 3 `v2-settings`). By rule
each must end **owner-signed** or drop to **target** (and be re-cut) before the tag may describe
the catalogue as settled. Catalogue JSONs are §10a-protected: verdicts land through the
`protected-writer` seat + reviewer pass + hash re-pin in one commit.

**Current local state (2026-12-19):** the reserved publish tree is at `844708f`-era code with the
merge `9c29467` on top; the stack is **down** (app/db/ui exited ~5h ago; worker restart-loops on
db DNS). Reviving it needs a publish onto the current tree — the claim\'s first row requires the
harder proof anyway: `compose down -v` then `up --build -d` on a clean volume.

## Checklist

1. **Owner sitting over the 25 auto-signed states** — verdict per state (sign / drop to target).
   Parent presents the list with hashes and what moved each set; no catalogue edit before verdicts.
2. **Catalogue pass** — apply verdicts via `protected-writer` (signatures or target drops), §10a
   review, record re-pins, in one commit with the guard change if any.
3. **Clean-volume boot** — `docker compose down -v`, `up --build -d` (the claim\'s first row);
   db healthy, migrate exit 0, `/health` 200. (Down -v destroys the local test volume — asked
   explicitly below.)
4. **Re-run the claim table at the cut** — `npm run smoke:local`, full `npm run verify`,
   `npm run verify:fast` (record counts), `npm run ui:e2e`, `npm run drill:backup` (the drill is a
   rehearsal on a thin stack; its row says so).
5. **Update the claim** (`documents/releases/v0.1.0-mvp.md`): fresh measured numbers/dates, the
   sitting\'s outcome, status line still DRAFT until the tag.
6. **Tag** — `v0.1.0-mvp` annotated, on the cut commit, **only on the owner\'s explicit tag word**
   (§9). Then flip the claim status line ("when the tag is cut, this file\'s status line changes
   and nothing else needs to be true again").

Out of scope: production readiness (parked round `release-readiness`), the Pages deploy, production
secrets/tag, the hosted trigger — OS-21 excludes all of it until 0.3.

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed | Basis                                                          |
| -------- | -------------- | ------ | -------------- | ---------------- | -------------------------------------------------------------- |
| reviewer | pending        | —      | `reviewer-pro` | —                | §10a pass for the catalogue edits, per the ranking at dispatch |

## Grill

No separate grill round: the scope is the draft claim\'s own gate and table, settled 2026-11-16
(OS-21) and reaffirmed by the owner\'s direction to do the local release first. The sitting
verdicts are the owner\'s decisions, taken state by state below.

### Owner answers (2026-12-20)

- **Sitting:** sign **all 25** auto-signed states (17 `v2-shell`, 5 `v2-imports`, 3 `v2-settings`) —
  owner-signed as-is; none drops to `target`.
- **Clean-volume boot:** approved `docker compose down -v` + publish onto latest `main` (the local
  test volume is disposable; it was already reset once on 2026-12-17).
- The **tag** stays on its own separate word (§9).

## Plan

Owner sitting (item 1 question) → catalogue pass → clean-volume boot + table re-runs → claim
update → tag on the owner's word.

## Verification

Round open: the base passes the fast gate in this worktree before the catalogue pass.

gate-run 2026-12-20T00:10:44.201Z profile=fast steps=4/4 lines=4 bytes=1075

## Acceptance

Pending.

## Review

Seat: pending — the §10a catalogue review follows the sitting.

## Deviations

- Opened directly on the owner\'s "skip this for all mvp local release first" (2026-12-19), which
  parked `release-readiness` (#379). No tag is cut by this round opening.
