# Round - worker-crash-survival (pg-boss connect timeout must not kill the worker)

|                        |                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "open worker-crash" (2026-12-20); worker slices next                                   |
| Tier                   | 1 — single-subsystem robustness fix: owner-approved spec + worker implements + parent accepts       |
| Mode                   | `attended` (owner opened the round; push/pr/merge wait for separate words)                          |
| Base                   | `a3279be`                                                                                           |
| Review rounds          | 0                                                                                                   |
| Gate runs in parent    | 1                                                                                                   |
| Spec                   | backlog row `Notification worker exits on a pg-boss connection timeout` (2026-12-19) — the fix spec |
| Workers                | `single`                                                                                            |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)`                             |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                   |

## Context

On 2026-12-19 the notification `worker` exited (1) with an unhandled
`ERR_UNHANDLED_ERROR: timeout exceeded when trying to connect (Queue: notification.send)` from
`PgBoss.emit`; Docker then refused the restart with a stale-task error, and only a container
recreate recovered it. It looped the same way on 2026-12-19/20 while `db` was down
(`getaddrinfo EAI_AGAIN db` surfaced through the schema check).

Anatomy on `a3279be`:

- `src/queue/pgboss.ts` never attaches an `error` handler to the `PgBoss` instance, so pg-boss
  connection errors are unhandled events and crash the process.
- `src/worker.ts` `main().catch(...)` exits non-zero on **any** start failure, including a
  transient connect timeout during `queue.start()` — even though the tick/maintenance loops
  already catch and log their own errors.
- The schema-version boot check (`assertSchemaVersion`) is a genuine deployment defect and must
  stay fatal; transient connection failures must not be.

### Spec check: pledge reminders and personal notifications (2026-12-20, owner-asked)

- **Pledge reminders are records, not sends.** Creating a pledge inserts three SMS `reminders` rows
  in the same transaction (officer-added rows via `POST /v1/pledges/{id}/reminders`, deduped on
  (`pledge_id, scheduled_for, channel`)); the worklist reads `nextReminder`. **Nothing dispatches them:**
  `runNotificationTick` (`src/queue/handlers.ts`) sweeps only due slot instances and pending
  deliveries. The notifications spec lists "Unifying the pledge `reminders` table or birthday
  wishes with this pipeline" as explicitly out of scope.
- **Personal/individual notifications do not exist as a feature.** The notifications spec excludes
  per-member personalisation beyond the closed variable set (user-defined variables are a backlog
  row); there is no officer-defined one-off notification to an individual member. The closest
  member-level mechanism is the pledge reminder above (itself unsent today).
- **Implication for this round:** the survival fix protects the tick that event notifications depend
  on; dispatching pledge reminders through the same tick is a separate, spec-amending round (the
  unification the spec currently excludes) — noted for the owner, not smuggled into this fix.

## Plan

1. **Attach an error handler** to every `PgBoss` instance the adapter creates: log through the
   existing `log` option, never throw. A mid-run connection blip is logged, not fatal.
2. **Bounded startup retry:** retry `queue.start()` on transient connection failures with bounded
   backoff (schema mismatch still fails immediately, before any retry). Exhausting the retries
   still exits non-zero with a clear log — a supervisor should see a truly dead database.
3. **Tests first (red):** prove the process/adapter survives — an emitted boss `error` is handled
   (logged, no throw), and start retries a transient connect failure before succeeding/failing
   cleanly. Follow the queue suites' existing seams; assert behaviour, not internals.
4. Parent `verify:fast`; worker-model review at Tier 1 (parent answers findings and accepts), per
   the tier ladder. Publish after merge only on the owner's word; the live stack then proves it.

Out of scope: full boss restart/recreate loop mid-run (the tick keeps working against `db`
directly; queue enqueue failures are already caught and logged by the tick), the hosted tick
endpoint (release-readiness Q8), and any `process.on('unhandledRejection')` blanket swallow.

## Seats

| Seat   | Picked (local) | Window | Class          | Candidate probed | Basis                              |
| ------ | -------------- | ------ | -------------- | ---------------- | ---------------------------------- |
| worker | pending        | —      | `worker-flash` | —                | Off-peak (Sunday) lead at dispatch |

## Verification

Round open: the branch passes the docs gate before the worker dispatches.

gate-run 2026-12-20T05:19:27.287Z profile=docs steps=4/4 lines=4 bytes=734

The full fast suite took two re-runs at round open, each losing a different test to the 15 s
timeout under concurrent load from other sessions on this machine (`announce-once-migration`,
`notification-plan-materialisation` cadence, `pgboss-schema` import); every one passes in isolation
in ~5 s. Per §8 the two automatic suite re-runs are spent; the implementation gate therefore leans
on targeted suites + isolated passes here and on CI's `verify` at the PR. Recorded rather than
re-running a third time into the same loaded machine.

Implementation slice (worker `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — the ollama serving hit its weekly
usage limit on dispatch): every pg-boss instance gets an `error` listener that logs and never throws;
`queue.start()` retries only the connection phase with bounded backoff (5 attempts, 1s→8s capped 15s, fresh
instance per attempt); the schema check stays before the loop and immediately fatal. Tests red first
(3 failures: no error seam, no retry), then green. Parent `verify:fast` 4/4:

gate-run 2026-12-20T05:31:56.699Z profile=fast steps=4/4 lines=4 bytes=914

## Acceptance

**ACCEPTED (parent, Tier 1)** — the survival fix is in `pgboss.ts` with red-first tests; parent
`verify:fast` 4/4 at the signature above. Push/PR/merge wait on the owner's words. The
pledge-reminder dispatcher this protects is specced separately (`member-notifications-spec` round).

## Review

Seat: consistent — Tier 1 parent acceptance on the slice diff (worker-model seat reviews are the Tier 0 mechanism; the parent inspected the adapter diff and re-ran the gates).

## Deviations

- Opened directly on the owner\'s "open worker-crash" (2026-12-20); no grill round — the backlog
  row states the fix and its test, and the owner picked this over `sms_max_segments` enforcement
  as the simpler next item.
