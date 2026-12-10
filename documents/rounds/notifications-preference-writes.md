# Round — notifications-preference-writes

|                        |                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                             |
| Tier                   | 2                                                                                  |
| Mode                   | `attended`                                                                         |
| Base                   | `7605d34`                                                                          |
| Review rounds          | 3                                                                                  |
| Gate runs in parent    | 3                                                                                  |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-10, FR-28, AC-22) |
| Workers                | `single`                                                                           |
| Implementer            | `worker ollama-cloud/deepseek-v4.1-flash:1017 (repo writes, both-driver tests)`    |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                  |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                             | Basis                                                       |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------------ | ----------------------------------------------------------- |
| grill-flash  | `2026-12-09`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` — answered the round | outside-window first rung; the round proves the load        |
| worker-flash | `2026-12-10`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — dispatched         | outside-window first rung; this dispatch is the day's probe |
| reviewer-pro | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — dispatched             | outside-window first rung (section 10a)                     |

## Grill

Grill seat: `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out) - skill: `grill-me` (the wrapper calls `grilling`; the seat quoted the wrapper body before writing the round).

The owner answered **yes** to every question on 2026-12-09. Each question is recorded with its
recommendation and cost, then the settled answer.

1. **One signature set, both callers.** `setCadence(memberNo, {cadence}, source, actor, now)`,
   `createMute(memberNo, {scopeType, scopeId, durationDays}, …)`, `createBlock(memberNo, {channel,
durationDays, reason?}, …)`, `markRead(memberNo, messageId, now)`, `readAll(memberNo, now)`; each resolves
   the member by number (404), takes `source: 'ussd'|'admin'` and `actor`, and returns the schema-derived shape
   (cadence → the full settings payload; mute/block → the new preference row; `markRead` → the message;
   `readAll` → `{marked}`). Unit 5's route and unit 6's session service call these verbatim.
   _Recommendation: yes._ Cost: `setCadence` re-reads to build the payload; `{marked}` becomes a wire property
   unit 5 must honour. A separate service class adds a second place the rules can drift.
   **Settled: yes.**

2. **The settings first write.** A first `PUT` upserts; a read with no row keeps returning `all` and creates
   nothing; every write appends `field='cadence'` with `from_value` the prior value (`all` when no row existed)
   and `to_value` the new one, even when they are equal.
   _Recommendation: yes._ Cost: a repeated press leaves a redundant audit line.
   **Settled: yes.**

3. **The mute write.** Name snapshot resolved inside the repository (the event's `name`; `periodById(scopeId).name`);
   `expires_at = now + durationDays` in UTC; one transaction revokes the live `(member, scope_type, scope_id)`
   row with `revoked_by = actor` before inserting — never a 409. Refusals: unknown member `404`, unknown event
   `422`, a period outside `EVENT_PERIOD_IDS` `422` at the schema.
   _Recommendation: yes._ Cost: a supersession shows only as the old row's `revoked_at`/`revoked_by`.
   **Settled: yes.**

4. **The block write.** `channel` (`email|whatsapp|sms`), `duration_days`, `expires_at`, `source`,
   `created_by = actor`, optional `reason` (trimmed, ≤200, null from USSD); a live block on the same channel is
   revoked first in the same transaction (N-5), not refused.
   _Recommendation: yes._ Cost: a double-press replaces the block; refusing needs a `409` the spec does not name.
   **Settled: yes.**

5. **The block notice's transport.** No `notification_deliveries` row: `instance_id` is `not null` with an FK
   to `notification_slot_instances` (`src/db/migrations.ts:2483,2498`), so a row needs a migration, which is a
   section 17 gate this round does not carry. `createBlock` writes the block, the `kind='system'` inbox message
   and the audit in one transaction; **after** the commit it renders the sentence and sends once through the
   shared `Senders` port, and a failed send is logged with the channel only and never rolls back or fails the
   block. The repository takes `senders` as a constructor option (the `NotificationDigestRepository`
   precedent), so `create-app` constructs senders before the preference repository.
   _Recommendation: yes — this is the decision that keeps the round gate-free._ Cost: no Deliveries-grid row and
   no retry for this notice; the inbox row is the guarantee and the push is the courtesy. A nullable
   `instance_id`, a synthetic instance or a queue job is a migration or a new handler and parks for the owner.
   **Settled: yes.**

6. **The best channel and the copy.** Try `email → WhatsApp → SMS`, skipping a channel the row just written (or
   any live block) blocks, a channel whose sender is `null` in this deployment, and a channel with no **own**
   destination; no guardian fallback. Own-contact resolution reuses `pickContact`/`maskDestination`. All blocked
   → inbox-only. Copy: title `SMS blocked`, body `Your SMS notifications are blocked until 9 Dec 2026. Inbox
messages still arrive.`, with ` Reason: <reason>.` before the last sentence when an officer supplied one;
   `d Mon yyyy` in UTC; email carries the title as its subject. The order is a local constant, not
   `DELIVERY_CHANNELS`.
   _Recommendation: yes._ Cost: a guardian-only member gets the inbox only; the copy is invented here.
   **Settled: yes.**

7. **The read marks.** `markRead` sets `read_at` only where null, scoped to the member; a second call returns the
   same message with the first `readAt` (idempotent `200`); another member's or an unknown id is `404`. `readAll`
   marks every pending row and returns the number actually marked (a repeat returns `0`); neither writes an audit
   row. `inboxFor`'s missing `pendingCount` is **unit 5's** and is recorded as a dependency.
   _Recommendation: yes._ Cost: unit 5 gains one counter on a read; until then the USSD head has no pending count.
   **Settled: yes.**

8. **The lifts, widened for unit 6.** `liftMute`/`liftBlock` take `source: 'ussd'|'admin'` and an optional
   authorisation pair; the portal route keeps requiring the pair and passes `admin`; USSD passes `ussd` with no
   pair (`authorised_via`/`reference` stay null, which the 0038 pair check allows) and actor `member:<memberNo>`.
   _Recommendation: yes._ Cost: a shipped method changes and two API tests adjust; otherwise unit 6 forks a second
   lift.
   **Settled: yes.**

9. **The audit vocabulary and actor.** Creates write `field='mute_create'` with `from_value=null` and
   `to_value='event:<id>'`/`'period:<id>'`; `field='block_create'` with `to_value='<channel>'`; cadence per Q2;
   the lifts keep `mute_lift`/`block_lift` with `live → revoked`. `source` is the caller's; `actor` is
   `actorOf(req)` for the portal and `member:<memberNo>` for USSD.
   _Recommendation: yes._ Cost: the audit names the scope rather than the row id; the row's own
   `created_by`/`created_at` pairs with it.
   **Settled: yes.**

10. **The test seam.** One new `tests/api/notification-preference-writes.test.ts`, repository-level over
    `createTestApp()`'s PGlite with capturing senders and a frozen `now`, plus the same contract in a
    `describe.skipIf(!TEST_DATABASE_URL)` block on a scratch `pg` database. Assertions are external: the persisted
    row and its `expires_at`, the system message (`kind`, null instance/event, exact body), the audit row, exactly
    one captured send on the expected channel, the all-blocked case sending nothing while the inbox row exists,
    supersession, idempotent marks and each refusal. The existing file keeps the read/lift API contract and moves
    only with Q8.
    _Recommendation: yes._ Cost: two files for one surface and a second driver suite skipped without
    `TEST_DATABASE_URL`.
    **Settled: yes.**

11. **Scope, tier, gates, spec, verbs, backlog.** Tier 2 (multi-file, the audit and the notice; no migration, no
    wire, no auth → **no hard gate**). `worker-flash` implements; an independent `code-review` runs Standards and
    Spec; the parent integrates and runs `npm run verify`. One backlog row records the deferred delivery row and
    retry. Verbs: `commit`, `push`, `pr`, `merge`.
    _Recommendation: yes._ Cost: the retry is a named backlog row, not dropped.
    **Settled: yes (owner, 2026-12-09), with the amendment below.**

**Amendment forced by the plan gate (2026-12-09).** The plan reviewer returned `Seat: consistent` but **REWORK** on
one P1: N-10's "plus a delivery on the best channel" could not be read as a send with no delivery row unless that
reading is written into the spec (§1, §17). The amendment now lands in
`documents/specs/member-registrations-event-notifications.md`: N-10, FR-28, AC-22 and the Vocabulary "Delivery" entry
say the block notice is a best-effort send through the shared sender with **no `notification_deliveries` row**, the
system inbox message being its durable record, and the change log points here. The spec review and the owner's
re-approval precede the worker dispatch.

## Plan

**Goal.** The five shared preference writes that the USSD notification code (unit 6) and the portal's Mutes &
blocks round (U3) both call in-process, with the audit, the block's system notice and its delivery, on both
database drivers. No routes and no contract: unit 5 owns the member write routes and their zod/OpenAPI.

**Scope.**

- The five methods on `NotificationPreferenceRepository`: `setCadence`, `createMute`, `createBlock`,
  `markRead`, `readAll`.
- The block's `kind='system'` inbox message written in the write's transaction, and one send after commit through
  the shared `Senders` port on the best unblocked channel.
- `liftMute`/`liftBlock` gain `source` and an optional authorisation pair; the portal route passes `admin` and
  keeps its required pair.
- `create-app` builds the senders before the preference repository and passes them.
- The notice copy is one exported pure function in the repository module, so the tests assert an exact body.
- The return types: `setCadence` → `MemberNotificationSettings`; `createMute`/`createBlock` →
  `NotificationPreferenceRow`; `markRead` → `NotificationInboxMessage`; `readAll` → `{ marked: number }` (a local
  type; unit 5 adds the wire schema, and neither `markRead` nor `readAll` has one today).

**Expected files.** `src/repos/notification-preferences.ts`, `src/create-app.ts`,
`src/routes/member-notifications.ts`, `tests/api/notification-preference-writes.test.ts` (new),
`tests/api/notification-preferences.test.ts` (only if the lift signature moves an assertion; the request body and
the `source: 'admin'` audit assertion should not change), `documents/backlog.md`, and the amended
`documents/specs/member-registrations-event-notifications.md`.

**Acceptance criteria.**

1. `setCadence` upserts the settings row; a read with no row returns `all` and creates nothing; every write
   appends a `cadence` audit row with the prior value (`all` when none) even when the values are equal; the
   return is the full `MemberNotificationSettings` payload.
2. `createMute` snapshots the scope name in the repository, computes a UTC `expires_at`, revokes the live
   same-scope row in the same transaction, inserts and audits `mute_create`; an unknown member is `404` and an
   unknown event `422`.
3. `createBlock` revokes a live block on the same channel in the same transaction, inserts the new block and
   audits `block_create`; the channel is one of `email`, `whatsapp`, `sms` and the duration one of 30, 90, 365.
4. The block notice: one `kind='system'` inbox row (null `instance_id`, null `event_id`) in the block's
   transaction; exactly one send after commit on `email → WhatsApp → SMS`, skipping blocked, unconfigured and
   no-own-contact channels; no send when every channel is blocked, with the inbox row still there; a send failure
   does not fail the call or roll the block back.
5. `markRead` is idempotent and member-scoped (`404` for another member's or an unknown id); `readAll` returns the
   number actually marked and `0` on a repeat; neither writes an audit row.
6. `liftMute`/`liftBlock` accept `source` and an optional pair, with the portal passing `admin` and its required
   pair, and the USSD path able to pass `ussd` with a null pair.
7. The `pg` and PGlite drivers pass the same repository tests.
8. `npm run verify` passes; no route schema, OpenAPI or migration change.

## Verification

| Gate        | Command                                     | Result |
| ----------- | ------------------------------------------- | ------ |
| verify:fast | `npm run verify:fast`                       | pass   |
| smoke       | `npm run smoke`                             | pass   |
| verify      | `npm run verify` (with `TEST_DATABASE_URL`) | pass   |

gate-run 2026-12-10T04:29:57.109Z profile=full steps=7/7 lines=7 bytes=967

## Review

**Plan review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`, outside the 12:00-18:00 window): REWORK.**

Seat: consistent

One P1: the block notice's transport was a spec decision living only in this round doc (N-10's "plus a delivery"
read as a send with no delivery row). Fixed by amending N-10, FR-28, AC-22 and the Vocabulary "Delivery" entry, with
the change-log entry; the spec review and the owner's re-approval precede the worker dispatch. Two P2s: the
`markRead`/`readAll` return shapes were unmapped (now named in the plan; unit 5 owns the wire schema), and the
existing preference test file was over-included (now conditional). Nits (the `reason` ≤200 cap, the `field`
vocabulary, the USSD lift's actor and null pair) are decided here and rest on the spec's "field, both values, source,
actor" and the 0038 pair check.

**Spec review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): REWORK.**
One P1: the amendment said "best-effort" but not that the send happens **after** the write's transaction commits and
that a failure never rolls back or fails the block. Fixed in N-10, FR-28 and the change-log entry. One P2: FR-28's
"MUST send ... best-effort" is now "MUST **attempt** a best-effort confirmation send". One nit (the Vocabulary
`Delivery` entry lost its em dash) **was real and is applied**: the terminal read rendered every em dash as a
hyphen, so the first check missed it; the file is em-dash throughout and the entry now matches.

**Spec confirmation (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT.** No remaining P1 or P2; the spec is
the complete source of truth for the block notice's transport and is ready for the owner's re-approval.

**The owner re-approved the amended spec on 2026-12-10**; the worker dispatch follows.

**Code review (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`): Standards ACCEPT, Spec ACCEPT.** No P1 and no P2;
every acceptance criterion maps to code and a test. Four nits applied in one fix pass: specific error codes for the
cadence and scope guards, the dead `_channel` parameter dropped, the member resolved once in `createBlock`, and
`created_at` threaded from the caller's `now` on the three inserted rows. The review also noted the pooled-`pg` block
was a condensed smoke; it now covers the all-blocked no-send case, the idempotent read marks and mute supersession.

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                                                   |
| ----- | -------- | ------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | open    | `feat/notifications-preference-writes` from `main` (`7605d34`) — the owner's "yes" to Q11 declares the round's verbs; the branch pre-dates the round doc |
| 2     | `parent` | commit | open    | this round doc and the spec amendment (`1c31265`) — the owner's "yes" to Q11                                                                             |
| 3     | `parent` | commit | close   | the worker's implementation and tests plus this round doc's close — the owner's "yes" to Q11 declares commit                                             |
| 4     | `parent` | push   | close   | the branch with upstream — Q11 names push                                                                                                                |
| 5     | `parent` | pr     | close   | one PR against `main` — Q11 names the PR                                                                                                                 |
| 6     | `parent` | merge  | close   | squash merge after the required checks and pull `main` — Q11 names merge                                                                                 |

## Mock sign-off

n/a — no mock. The round adds no drawn surface; the block notice's copy is asserted in the tests.

## Mock parity

n/a — no mock.

## Acceptance

| Criterion                                                                                                     | Met | Evidence                                                                                                | Verdict  |
| ------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------- | -------- |
| 1. `setCadence` upserts, audits from the prior value, returns the payload                                     | yes | `notification-preferences.ts` `setCadence`; `notification-preference-writes.test.ts:119-177`            | ACCEPTED |
| 2. `createMute` snapshots, expires in UTC, revokes-then-inserts, 404/422                                      | yes | `createMute`/`scopeName`; tests `:179-299`                                                              | ACCEPTED |
| 3. `createBlock` revokes a live same-channel row, inserts and audits                                          | yes | `createBlock`; tests `:302-484`                                                                         | ACCEPTED |
| 4. The notice: inbox row in the transaction, one best-effort send after commit, all-blocked and failure cases | yes | `blockNotice`/`sendBlockNotice`; tests `:302-484`                                                       | ACCEPTED |
| 5. `markRead` idempotent and member-scoped; `readAll` counts; no audit                                        | yes | `markRead`/`readAll`; tests `:487-517`                                                                  | ACCEPTED |
| 6. Lifts take `source` and an optional pair; the portal passes `admin`                                        | yes | `liftMute`/`liftBlock`; `member-notifications.ts`; tests `:519-587`                                     | ACCEPTED |
| 7. Both drivers pass the same contract                                                                        | yes | the pooled-`pg` block ran in `npm run verify` with a `postgres:18.6` scratch container                  | ACCEPTED |
| 8. `npm run verify` passes; no wire, OpenAPI or migration change                                              | yes | `gate-run 2026-12-10T04:29:57.109Z profile=full steps=7/7`; the diff touches three sources and one test | ACCEPTED |

## Deviations

- **The portal's lift route changes signature, not wire**: `source` is now passed explicitly (`admin`) and the
  authorisation pair stays required, so the request body and response are unchanged.
- **No delivery row for the block notice** (Q5): `notification_deliveries.instance_id` is `not null`, so the row
  needs a migration; the inbox message is the record and the send is best-effort. Backlogged with the retry.
- **The notice copy is invented in this round**: `SMS blocked` plus the date sentence, because N-10 names the
  notice but not its words.
- **The full gate needs the pooled lane**: `TEST_DATABASE_URL` is unset in this worktree, so `npm run verify` stops
  at the test step by design. The run recorded above used a `postgres:18.6` container on `localhost:5432`
  (`mreg-test-pg`); the same lane runs in CI's `verify` job.
