# Round - publish-unblock

|                        |                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "take to the grill to resolve issues with publish" (2026-12-17); grill seat writing the frontier |
| Tier                   | 1 — pending grill (Q1 settles the tier and the scope)                                                         |
| Mode                   | `attended` (owner opened the round; the amendment waits for answers)                                          |
| Base                   | `5134a3b`                                                                                                     |
| Review rounds          | 0                                                                                                             |
| Gate runs in parent    | 1                                                                                                             |
| Spec                   | `AGENTS.md` §9 (publish) and `.github/merge-policy.md` (Verb glossary, status checks) — process work          |
| Workers                | `single`                                                                                                      |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)`                                       |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                             |

## Context

The owner asked for a publish (rebuild the local Compose stack from clean `main` after the merge) and the
publish executor seat could not run it. Two blockers, both reproduced on 2026-12-17:

1. **No clean `main` checkout the seat may use.** The seat refuses unless `git branch --show-current` is
   `main`, `git status --porcelain` is empty and `git rev-parse HEAD` is the merged commit. The shared
   checkout `C:\Users\skwar\source\repos\memberregistrations` belongs to another session: `main` at
   `5400946` (behind the merged `5134a3b`), with `M documents/backlog.md` and an untracked
   `documents/specs/member-registrations-assistant.md`. A fast-forward there would overwrite that
   session's edit (the merged PR #361 changed `backlog.md`). A second worktree cannot check out `main`
   while the shared checkout holds it, and a detached worktree is not `main`, so the seat refuses it.
2. **The MinIO images cannot be pulled.** `docker pull minio/minio:latest` returns `pull access denied …
may require 'docker login'` and `~/.docker/config.json` carries no auth entries (`credsStore:
desktop`). `docker compose up -d` pulls `minio/minio` and `minio/mc` even when scoped to
   `db migrate app ui`. The app and UI images build and exist locally
   (`member-registrations-api:local`, `member-registrations-ui:local`); Postgres is local.

Also relevant: Compose derives its project name from the directory, so a separate clone used for the
publish would bring the stack up under a different project with fresh volumes; `docker compose build`
succeeded earlier today on a clean worktree, so only the pull and the checkout are blocking.

## Seats

| Seat        | Picked (local) | Window | Class         | Candidate probed                                             | Basis                                                                                                  |
| ----------- | -------------- | ------ | ------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| grill-flash | 2026-12-17     | peak   | `grill-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — answering | Free opencode rung disabled for the day (usage limit); peak order puts cline-pass first among the paid |

## Grill

Pending the grill seat's round.

## Plan

Pending the grill answers.

## Verification

Round open: the base passes the docs gate in this worktree before any code is written.

gate-run 2026-12-17T12:31:32.608Z profile=docs steps=4/4 lines=4 bytes=739

## Acceptance

Pending.

## Review

Seat: pending — no reviewer has run yet; the Implementer row is judged at the close review.

## Deviations

- The round opens on the owner's word "take to the grill to resolve issues with publish" (2026-12-17).
  No publish was attempted this round; both blockers were reproduced read-only.
