# Round - release-readiness (cutover gates checklist and grill)

|                        |                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "take 3" (release readiness, item 3 of the status report) (2026-12-19); grill next |
| Tier                   | 1 — pending grill (Q1 settles it)                                                               |
| Mode                   | `attended` (owner opened the round; answers wait for the owner)                                 |
| Base                   | `844708f`                                                                                       |
| Review rounds          | 0                                                                                               |
| Gate runs in parent    | 1                                                                                               |
| Spec                   | none yet — the checklist lands in a subspec or this doc before any cutover step (§1)            |
| Workers                | `single`                                                                                        |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)`                         |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                               |

## Context

Selected by `next-round-grill` Q2/Q8 (owner all-yes, 2026-12-18): release readiness is the round
after preview fidelity, closed against seven named gates, each either done or explicitly recorded
as an accepted risk; the checklist is its first step. The owner picked it ("take 3") on 2026-12-19.

Gate state, evidence-checked 2026-12-19:

1. **Flier path settled** — local stack runs `FLIER_STORE: db` via the tree-local Q4b override; no
   S3 request has been signed against a verifying server. MinIO official images are unreachable
   even authenticated (Docker Hub and Quay both deny `latest`); SeaweedFS verified pullable.
   Target choice (MinIO pin / SeaweedFS / R2 / Azure adapter) is open.
2. **Secrets** — production values exist only as local-dev defaults in compose
   (`local-development-*`); `.env.example` is the inventory. Nothing staged for production.
3. **Provider configuration** — Resend/SMS/WhatsApp env unset locally, so senders build as null;
   magic-link delivery unproven against a live provider. Credentials only the owner can mint.
4. **Backup/restore drill** — `MVP backup and restore drill` backlog row; not yet run (a
   `db-data` volume reset on 2026-12-17 proved the inverse path, not restore).
5. **Alerting decision** — `MVP uptime and error alerting` row; no decision recorded.
6. **Smoke/rollback runbook** — `npm run smoke` exists and passes (with the 0045 publish contract
   fixed in-slice on 2026-12-19); the written runbook and rollback-to-tag procedure do not exist.
7. **Acceptance-page hosting** — `Acceptance-page hosting on a static deploy` row; the public
   `/v` page currently rides the local Compose UI only.
   Plus the cutover act itself: **Production MVP cutover, secrets and the release tag**.

Adjacent live facts the round inherits: the notification worker crashes on a pg-boss connect
timeout (backlogged 2026-12-19, row `Notification worker exits on a pg-boss connection timeout`);
the publish seat's shell is denied in this harness (parent route used for the last three publishes);
Docker Hub login is done (`stayboy`) yet MinIO remains denied, which is a distribution change, not
a credential problem.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                                                                                 | Basis                                                       |
| ----------- | -------------- | -------- | ------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| grill-flash | 2026-12-19     | off-peak | `grill-flash` | free rung probed PROBE_OK 08:00, exhausted by 13:30 the same day → paid rung per dispatch result | Weekend off-peak; free first per class, fallback on refusal |

## Grill

Pending the grill seat's round.

## Plan

Pending the grill answers.

## Verification

Round open: the base passes the fast gate in this worktree before the grill is written.

gate-run 2026-12-19T23:47:35.942Z profile=fast steps=4/4 lines=4 bytes=921

## Acceptance

Pending.

## Review

Seat: pending — no reviewer has run yet.

## Deviations

- The round opens on the owner's "take 3" (2026-12-19), read as item 3 of the status report
  (release readiness). No cutover step is taken until the checklist is written, reviewed, and
  approved item by item.
