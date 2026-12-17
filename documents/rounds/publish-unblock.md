# Round - publish-unblock

|                        |                                                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED — merged (#364, `bb249b5`) and the publish ran 2026-12-17 14:56 UTC on `ccb16b1`; every service healthy, both URLs 200 |
| Tier                   | 1 — Q1 answered yes: publish path only, no src/ui change, one round                                                           |
| Mode                   | `attended` (owner opened the round; the amendment waits for answers)                                                          |
| Base                   | `5134a3b`                                                                                                                     |
| Review rounds          | 0                                                                                                                             |
| Gate runs in parent    | 1                                                                                                                             |
| Spec                   | `AGENTS.md` §9 (publish) and `.github/merge-policy.md` (Verb glossary, status checks) — process work                          |
| Workers                | `single`                                                                                                                      |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)`                                                       |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                             |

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

Round 1 — the frontier is nine questions; each is answerable without the others, and "yes" accepts the
recommendation. Nothing here is settled: the owner answers, the answers move the frontier, and the spec
(`AGENTS.md` §9 / `.github/merge-policy.md`) is amended and approved before any code moves.

❓ **1.** - **Tier and scope**: the publish path carries three separable defects — no clean `main` tree the
seat may publish from, MinIO images that cannot be pulled, and an unproven Docker-is-down path. Do we fix
them as **one Tier 1 round** whose scope is the publish path only (governing text, a compose override only
if question 4 falls back to it, the publish evidence), with **no change** to `src/`, `ui/` or deployed
behaviour, and anything not required for one successful publish goes to `documents/backlog.md`?

➡️ Yes — one Tier 1 round, publish path only. Cost: Tier 1 carries a protected-text review plus a reviewer
pass, so this is slower than a Tier 0 fix; the cheaper path leaves the `publish` row in
`merge-policy.md` describing a flow nobody can run, which §1 forbids.

---

❓ **2.** - **Where the publish runs from**: four candidates. (a) A **dedicated persistent worktree
reserved for publish**, holding the real branch `main`, with every other session working on branch
worktrees and the shared checkout giving up `main` on your word to that session. (b) The **shared checkout
parks its WIP** (`M documents/backlog.md`, the untracked assistant spec), is fast-forwarded and then used as
the publish tree. (c) A **fresh clone per publish**. (d) A second worktree **forced onto `main`**
(`git worktree add --force`), which the seat would accept because the branch reads `main`. Do we make (a)
the convention?

➡️ Yes — (a), a reserved clean `main` worktree. Cost: one coordination step now (the other session must move
off `main` in the shared checkout), and thereafter every publish starts from a tree that is clean by
construction. (b) re-litigates another session's WIP at every merge, and the fast-forward still overwrites
`backlog.md` unless that edit is committed elsewhere first; (c) repeats a clone per publish into a tree
nobody owns; (d) puts two checkouts on `main` that can diverge, against §9's assertion that no second
worktree holds the round's branch.

---

❓ **3.** - **Seat precondition set or parent preparation — and where the rule lives**: the seat's four
checks (`main`, empty `git status --porcelain`, `HEAD` equal to `head:`, merge named) are satisfiable
unchanged if question 2 answers (a); the open decision is where "publish runs in a reserved clean `main`
worktree" is written. (a) Only in this round doc. (b) **Two sentences in the `publish` paragraph of
`.github/merge-policy.md`**, with the seat and its four checks untouched. (c) Amend
`.opencode/agents/publish-executor.md` to accept a `tree:` and a detached `HEAD` at the merged commit. Do we
take (b)?

➡️ Yes — (b): the governing text names the reserved tree, the seat and its refusal conditions stay as they
are. Cost: the file is protected under §10a, so `deepseek-v4-pro` build `0813` reviews the exact text, the
entry lands in `documents/agents/protected-doc-reviews.json` with the same commit, and the round parks if
0813 cannot answer. (a) leaves a decision that only a chat transcript and an ephemeral round doc hold;
(c) widens what the seat will publish to a tree whose branch nobody can name, which is the property the
check exists to guarantee.

---

❓ **4.** - **The image-pull path**: `docker manifest inspect minio/minio:latest` is refused with
`unauthorized: authentication required`, and so is `minio/mc`, so this is the machine's Docker Hub path, not
one repository. `quay.io/minio/minio:latest` and `quay.io/minio/mc:latest` both answered "no such manifest".
Compose sets `FLIER_STORE: s3` for `app` and `ui` and depends on the completed `minio-init`, which is why
scoping to `db migrate app ui` still pulls those images; `FLIER_STORE` itself defaults to `db` in
`src/config/env.ts`, and `src/create-app.ts` only builds the S3 store when `S3_ENDPOINT` is set, so the app
boots without MinIO. Candidates: (a) **the owner runs `docker login` once** on this machine with a free
Docker Hub account, outside the seat (the seat's allowlist has no `docker login` and no `docker pull`);
(b) a **publish-only compose override** (`FLIER_STORE: db`, `depends_on: !reset []` on `app`/`ui`, Compose
v5.8.1 here supports it) leaving the dev stack untouched; (c) **profiles** so MinIO is opt-in, which also
needs `app`/`ui` to leave the dependency; (d) a **pinned mirror**, unverified today, which also fights the
file's deliberate floating tag. Do we make (a) primary and (b) the approved fallback in the same round?

➡️ Yes — (a) primary, (b) available if you will not put a credential on this machine, recorded as a known
gap (publish proves the stack healthy, not the S3 flier path). Cost: (a) stores a Docker Hub credential in
Docker Desktop's credential store and restores pulls for every image, not only MinIO; (b) adds a committed
compose file and a parse test, and leaves the flier path unexercised by every publish until (a) happens;
(c) changes the developer stack for a publish problem; (d) trades a credential for an unverified dependency.

---

❓ **5.** - **Compose project name and volume continuity**: `docker-compose.yml` line 1 pins
`name: member-registrations` at the base commit, so Compose does **not** derive the project from the
directory (see the note below the round) — a publish from another tree joins the same project and the same
volumes. `docker compose ls` shows one project, `member-registrations`, with containers created from two
different directories and dead for eight days; `member-registrations_db-data` exists and
`member-registrations_minio-data` does not. Do we keep the pinned name and the shared volumes, accepting
that a publish replaces whatever containers the other directories created and that only one stack may run at
a time, rather than giving the publish tree its own `COMPOSE_PROJECT_NAME` with fresh volumes?

➡️ Yes — keep the pinned name and the volumes. Cost: the two directories manage one Compose project, so the
other session must not bring its own stack up during a publish; the alternative publishes an empty database
(migrations run, no member rows), which shows something other than what you were looking at.

---

❓ **6.** - **When Docker Desktop is down**: candidates are a seat-side failure, a parent pre-flight, or the
parent starting the daemon. Do we adopt all three narrow rules — the parent pre-flights `docker info` and
the four images before dispatch, a failed pre-flight is reported without spending a seat dispatch, and the
seat returns `FALLBACK: docker-unavailable` (a new closed-list entry in
`.opencode/agents/publish-executor.md`) so the round parks until you start Docker and the identical brief is
re-dispatched once?

➡️ Yes — pre-flight, new `docker-unavailable` classification, one re-dispatch. Cost: a publish can wait
until you are at the machine; in exchange no metered dispatch is spent discovering a stopped daemon, and no
brief starts a GUI application as a side effect. The seat file is not on the §10a protected list, so that
edit needs code review, not an `0813` protected review.

---

❓ **7.** - **A repeatable verb with recorded evidence**: today the only record is the seat's `RESULT` line
in a conversation and this round doc, which is ephemeral. Candidates: (a) keep `RESULT` only; (b) a tracked
**`documents/publish-log.md`**, one line per publish — time, merged SHA, project, per-service state, the
`:3000`/`:8080` answer, who dispatched; (c) leave it in the round doc. Do we take (b), with the sentence in
question 3's protected edit pointing at it?

➡️ Yes — (b). Cost: a tracked file that has to stay honest (a stale log is worse than none) and one more
line inside the text `0813` reviews; (a) and (c) leave "what is running, and from which commit" unanswerable
a week later, which is exactly the question a publish is supposed to settle.

---

❓ **8.** - **Which seat answers today**: rung 1 is `opencode/deepseek-v4.1-flash-free`, disabled for the
day on the usage limit; rung 2 is `ollama-cloud/mimo-v2.6-flash` through `publish-executor-fallback.md`,
yet the `git-executor` note in `documents/agents/seats.json` records Ollama credits exhausted on 2026-12-11
and its rungs moved to cline-pass — so rung 2 is unproven today and must be probed, not assumed; rung 3 is
`cline-pass/cline-pass/deepseek-v4.1-flash-1017`. Do we probe rung 2 with a one-line command, dispatch the
first rung that answers, and — if none answers — authorise the parent to run `docker compose build`,
`docker compose up -d` and `docker compose ps` itself for this publish, recorded in this round as the git
executor's 2026-12-10 precedent was?

➡️ Yes. Cost: rung 2 is metered and may answer `429`, which costs one probe; the parent route is a recorded
departure from "the seat runs the publish", so the round doc must state it and the next publish returns to
the seat.

---

❓ **9.** - **What closes the round, what parks it**: do we close only on a publish of **this round's own
merge commit** — `db`, `migrate` (exit 0), `app` and `ui` healthy, `:3000` and `:8080` answering, the log
line written — with a publish of `5134a3b` before the merge counting as a dry run and not closure; and park
on: daemon down and you away; no login and the override route unapproved; the other session refusing to
release `main`; `0813` unavailable for the protected review; both seat rungs failing with the parent route
unauthorised? Where the override route is the only approved one, the round may still close with the S3 flier
path named as an unproven gap and a backlog entry.

➡️ Yes. Cost: the round stays open across its own merge and can be held open for as long as you are away
from the machine — a stricter bar than publishing a tree we already had, chosen because a fix nobody
published is a fix nobody proved.

**Note beside the round — facts corrected, the round above not rewritten.** Two established facts moved
while this grill ran. First, `docker-compose.yml` pins `name: member-registrations` at the base commit, so
the context's "Compose derives the project name from the directory" no longer holds and question 5 is posed
on the pinned name; the context paragraph needs that correction at acceptance, not silently. Second,
`git worktree list` read the shared checkout's `main` as `d4f7196`, not `5400946`; that tree belongs to
another session, so that number is a torn read and no evidence — the parent re-reads branch, `HEAD` and
porcelain at dispatch and fills the brief from `round:preflight`, never from the context table or this
line. Also observed: the project's containers came from both the shared checkout and
`...\worktree\bf3bc8\ussd-budget`, and no `member-registrations_minio-data` volume exists, which is what
says no stack has ever reached MinIO.

### Owner answers (2026-12-17)

The owner answered **all yes for Q1-Q9**. Settled:

1. **Tier 1, publish path only** — governing text, an override only if Q4 falls back, the publish
   evidence; no `src/`/`ui/` or deployed behaviour; the rest to the backlog.
2. **A reserved clean `main` worktree** for publish; other sessions work on branch worktrees and the
   shared checkout gives up `main`.
3. **The rule lives in `.github/merge-policy.md`** (two sentences in the `publish` paragraph); the seat
   and its four refusal checks stay as they are.
4. **Docker Hub login is primary** (owner-run, outside the seat); a publish-only override
   (`FLIER_STORE: db`, MinIO dependency reset) is the approved fallback with the S3 flier path recorded
   as an unproven gap.
5. **Keep the pinned `name: member-registrations`** and the shared volumes; one stack up at a time.
6. **Pre-flight, new `FALLBACK: docker-unavailable`, one re-dispatch** after the owner starts Docker; the
   seat never starts an application.
7. **A tracked `documents/publish-log.md`**, one line per publish, referenced from the merge-policy
   sentence.
8. **Probe rung 2**, use the first rung that answers, and if none answers authorise the parent to run
   `docker compose build`, `up -d` and `ps` itself for this publish, recorded.
9. **Closure on this round's own merge commit** — `db`, `migrate` exit 0, `app`, `ui` healthy, both URLs
   answering, the log line written; publishing `5134a3b` is a dry run; the listed park conditions hold.

## Plan

Protected edit to the `publish` paragraph of `.github/merge-policy.md` (reserved tree, publish log,
`docker-unavailable`), reviewed on the 0813 seat under §10a; the seat file gains the new closed-list
classification; `documents/publish-log.md` is created; then the round merges and the publish of that
merge commit closes it (Q9). The Docker Hub login is the owner's step; the override is the fallback.

## Verification

Round open: the base passes the docs gate in this worktree before any code is written.

gate-run 2026-12-17T12:31:32.608Z profile=docs steps=4/4 lines=4 bytes=739

## Acceptance

**ACCEPTED / CLOSED.** The policy landed (#364, `bb249b5`) and the publish ran at 2026-12-17 14:56 UTC.
State: `db`, `app`, `ui` healthy, `migrate` exit 0, `worker` started (pg-boss schema present),
`http://localhost:3000/health` and `http://localhost:8080/` both 200. Logged in
`documents/publish-log.md`.

Deviations recorded against Q9:

- **Published `ccb16b1`, not the round's `bb249b5`** — the reserved tree had been fast-forwarded by
  another session; `ccb16b1` is current `main` and contains `bb249b5`.
- **S3 flier path unexercised** — with no Docker Hub credential the Q4b override is in force
  (`FLIER_STORE: db`, `S3_ENDPOINT` cleared, `minio`/`minio-init` behind a profile, the app/worker
  `depends_on` reset to `migrate`). The override lives only in the reserved tree and is git-excluded.
- **Parent route (Q8)** — rungs 2 and 3 returned `shell-permission-denied`, so the parent ran
  `docker compose build`, `up -d` and `ps` itself, as that answer authorises.
- **Volume reset on the owner's word** — the old `member-registrations_db-data` (3 pre-0028 events, 1
  member) was dropped because migration 0028's audience tripwire refuses a register that predates it;
  the fresh volume migrates cleanly and the worker starts.

## Review

Section 10a: `.github/merge-policy.md` ACCEPT on the 0813 seat after two passes (F1-F5 closed on
`1ac360b7…`); the record entry is re-pinned in the same commit. The seat files gained the
`docker-unavailable` classification (not a protected edit; code review only), and
`documents/publish-log.md` is created with the header only.

Seat: consistent — the protected-text review ran on the 0813 pin; the publish seat probe and the
publish itself follow Q8 (rung 2 probed, the parent route recorded if no rung answers).

## Deviations

- The round opens on the owner's word "take to the grill to resolve issues with publish" (2026-12-17).
  No publish was attempted this round; both blockers were reproduced read-only.
