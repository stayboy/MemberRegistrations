# Round - release-readiness (cutover gates checklist and grill)

|                        |                                                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| Status                 | PARKED — owner "skip this for all mvp local release first" (2026-12-19); the local MVP release goes first |
| Tier                   | 1 — pending grill (Q1 settles it)                                                                         |
| Mode                   | `attended` (owner opened the round; answers wait for the owner)                                           |
| Base                   | `844708f`                                                                                                 |
| Review rounds          | 0                                                                                                         |
| Gate runs in parent    | 1                                                                                                         |
| Spec                   | none yet — the checklist lands in a subspec or this doc before any cutover step (§1)                      |
| Workers                | `single`                                                                                                  |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)`                                   |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                         |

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

Seat: `grill-flash`, 2026-12-19. One round, whole frontier; the owner answers. "Yes" accepts the
recommendation under the question; a "no" needs the replacement it names.

Evidence checked in the tree before writing this round: `documents/runbooks/release-cutover.md` already
exists from 2026-11-09, but its state, env list, smoke count and paper-only rollback are stale;
`scripts/drill/backup.mjs` exists and was run once on 2026-11-15 against a thin local stack (the
release claim records 3 of 4 probed tables empty), not against a Neon restore branch; `src/worker.ts`
is a long-lived worker and `vercel.json` has no cron or `/internal/notifications/tick` route (N-8 calls
the hosted trigger a later adapter); `.env.example` is not a complete production inventory while
`src/config/env.ts` is the loader that refuses to boot; Compose still defaults to `FLIER_STORE: s3`
with floating `minio/minio:latest` and `minio/mc:latest`; `git tag` currently lists no tag.

1. ❓ **1. - Is this a Tier 2, checklist-first round that executes every gate the parent can execute
   and holds the production cutover itself as the final owner-gated step?** Choose between
   checklist-only (write the seven-gate checklist and stop), executing gates (close or record every
   gate and stop before production), and cutover itself. I recommend the last two together: the
   checklist is the first reviewed artefact, the parent then executes every in-reach gate (runbook,
   local smoke, drill preparation, flier-path proof where chosen, alerting setup that is not
   owner-only), and the cutover act happens in this round only after all seven gates are done or
   owner-accepted and the owner gives the explicit cutover word. If owner-minted accounts or domains
   are missing, the round parks at that gate rather than pretending to be checklist-only.

   ➡️ **Yes.** Tier 2, checklist first, execute the gates, then cut over only on the owner's explicit
   go.

   Cost: a long, multi-step round needing a Tier 2 independent review; it will visibly park mid-round
   on things only the owner can create; and it requires amending `OS-21` and the local-stack release
   claim before any production tag (see 10). Checklist-only would be cheaper but would not move the
   register any closer to production.

   ***

2. ❓ **2. - Should the production flier path stay `FLIER_STORE=db` for this cutover instead of
   blocking on a bucket?** The choices are: pin a pullable MinIO image and prove the hand-rolled
   SigV4 adapter against it; switch the local stack to SeaweedFS; wait for hosted R2/Azure credentials;
   or use `db` now. I recommend **`db` for production and the default Compose path**, leaving the S3
   adapter's `FLIER_STORE=s3` mode unverified and out of production. Whenever a bucket path is next
   attempted, its evidence bar is: one PUT, GET and DELETE signed by the app against a server that
   actually verifies signatures (SeaweedFS or hosted R2), 2xx on all three, the GET bytes match the
   PUT exactly, a missing key answers 404, and a bad credential or skewed clock is recorded as a
   controlled failure. Until then no production setting says `s3`.

   ➡️ **Yes.** Stay on `db` for cutover; do not pin MinIO, introduce SeaweedFS into the runtime, or
   claim the S3 adapter is verified. Keep the S3 backlog row and that evidence bar.

   Cost: flier bytes live in Postgres/Neon, so the register grows with posters and every backup/PITR
   copy includes them; local Compose's `s3` default should be changed to `db` (or the MinIO services
   moved to an opt-in profile) so operators do not hit the unreachable image; the S3 path remains
   unproven for a later round.

   ***

3. ❓ **3. - Is `src/config/env.ts` (plus the worker's needs) the authoritative production secrets
   inventory, with only the owner generating and storing values?** The inventory must cover at least:
   `API_BEARER_TOKEN`, `DATABASE_URL`, `RESEND_API_KEY`, `MAGIC_LINK_FROM`, `VISITOR_PHONE_PEPPER`,
   `OTP_PEPPER`, `REGISTRATION_PHONE_KEY`, `VERIFICATION_LINK_BASE`, `PUBLIC_BASE_URL`,
   `NOTIFICATION_TRIGGER_MINUTES` (15 hosted, not the local 0), a functional `UI_BASE_URL`,
   `CORS_ALLOWED_ORIGINS`, and `USSD_ENABLED=false` / `PAYMENTS_ENABLED=false`; optional SMS/WhatsApp
   names only when that channel is enabled; USSD/payment/S3 names only if those features are turned
   on. I recommend the owner mint provider/DB credentials in their own dashboards, generate random
   peppers/bearer values locally (`openssl rand -base64 32` or equivalent), set them directly in
   Vercel/Neon and keep the recovery copy in the owner's password manager. The parent verifies names
   and presence only, records the owner per name, and updates `.env.example` with names and
   production notes but **no values**. No secret value may enter git, a round doc, a test, a log,
   a screenshot, a mock or chat; anything already exposed or equal to a dev default is burned and
   rotated. Rotation follows the deploy runbook: change in the provider dashboard/Vercel, redeploy,
   update clients, and note that rotating `VISITOR_PHONE_PEPPER` changes every stored visitor hash
   while rotating `OTP_PEPPER` invalidates only live codes.

   ➡️ **Yes.** Owner-generated and owner-stored values in Vercel/Neon; `env.ts` is the inventory;
   names and owners only in the repo; exposed or default values rotate before go-live.

   Cost: the owner carries the setup and recovery burden; the parent cannot verify values, only
   presence and attestation; and any secret pasted into chat forces a rotation rather than a quick
   copy.

   ***

4. ❓ **4. - Should Resend magic-link/email be configured and proven first, with SMS/WhatsApp enabled
   only if the owner commits the provider details in this round?** Resend is boot-critical and covers
   officer sign-in and email verification/notifications; SMS/WhatsApp share the provider-neutral HTTP
   adapter and need provider URLs, a token, sender-ID registration and approved WhatsApp template
   names. I recommend this order: (a) owner verifies the sending domain and sets `RESEND_API_KEY` and
   `MAGIC_LINK_FROM`; parent proves one live magic link delivered to an owner-controlled inbox can
   sign in; (b) only if the owner chooses SMS/WhatsApp for launch, set `WHATSAPP_SEND_URL`,
   `SMS_SEND_URL`, `MESSAGE_SEND_TOKEN`, complete sender-ID/template approvals, and record one live
   test message per channel to an owner-controlled phone with a redacted provider reference;
   (c) otherwise record the unconfigured channels as an owner-accepted risk and leave them answering
   `503 delivery_unavailable` / `channel_unconfigured` as designed.

   ➡️ **Yes.** Resend magic links and email first and proven live; SMS/WhatsApp either proven live with
   owner-held provider configuration or explicitly accepted as unavailable at launch.

   Cost: Resend domain verification and SMS/WhatsApp sender/template approvals take calendar time
   and provider fees; an email-only launch leaves phone-only members unable to verify and makes their
   notification deliveries fail by design.

   ***

5. ❓ **5. - Should the backup/restore gate be a Neon restore drill into a scratch branch, not merely
   re-running the local `drill:backup` script?** The local script and its 2026-11-15 rehearsal proved a
   script on a nearly empty stack. I recommend defining the gate as: confirm and record Neon's backup
   and PITR retention window; restore a known point into a **new scratch Neon branch/database** (never
   over production); use a non-empty representative dataset — production's real data if it has any,
   otherwise an owner-approved synthetic seed in a non-production branch — and include the
   register's PII and history tables (members, contacts, event instances, attendance, contributions,
   notification deliveries/instances, officers/sessions, pg-boss state) plus flier bytes when
   `FLIER_STORE=db`; pass when declared table row counts match exactly, a spot-checked API read or
   smoke passes against the restored copy, recovery time is measured and recorded, production was
   untouched, and the scratch copy is dropped afterwards. Re-run the local drill as supporting
   evidence only, and record the drill in the runbook.

   ➡️ **Yes.** Production/Neon PITR restore to a scratch branch with non-empty data, exact counts,
   working read/smoke, measured recovery time, and no write to production.

   Cost: owner time in Neon and on call; a synthetic seed is extra setup if production is empty;
   restoring real data into scratch temporarily copies PII and needs access control and deletion;
   the pass is only as good as the chosen restore point (record the RPO alongside the RTO).

   ***

6. ❓ **6. - Is this the minimum alerting gate: an external five-minute `/health` probe plus Vercel
   error-rate and Neon alerts, all landing with a named owner and proven by a test alert?** `/health`
   is the only check that proves the database path. I recommend: one external HTTPS check every five
   minutes from at least one outside region, alerting after two consecutive failures to an
   owner-controlled email and chat/phone destination; Vercel production deployment/error-rate
   notifications configured; Neon database/storage/compute notifications configured; one deliberate
   failed test alert delivered and recorded; and a named alerting owner (not a placeholder). If the
   hosted notification trigger in 8 exists, its missed/failed cron must also be visible through the
   same destination.

   ➡️ **Yes.** Minimum is external `/health` probe + Vercel + Neon notifications to the named owner,
   with a recorded test alert; no heavier APM purchase for this cutover.

   Cost: a monitor account and owner destination must be created; health checks prove the API and DB,
   not every route or worker; thresholds can false-alarm during a cold database wake-up, so the
   owner must tune or acknowledge them.

   ***

7. ❓ **7. - Should the round rewrite `documents/runbooks/release-cutover.md` in place as the single
   production runbook, including smoke, rollback-to-tag and worker-crash handling?** The existing
   file is from 2026-11-09 and records production down and Pages absent; the backlog still says the
   runbook does not exist. I recommend replacing its stale state with one current runbook covering:
   topology and URLs, release identity/tag, pre-flight (checks, env names, Pages setting, migrations,
   officer seeding), local and production smoke sets, the first fifteen minutes and go/no-go record,
   rollback to the release tag for API and UI, corrective forward migration for schema bugs, Neon
   restore for data loss, env-incomplete 500 handling, and the worker-crash response (log capture,
   container recreate/restart, and how to check queued work). State clearly that `npm run smoke` is
   the local compiled-server/PGlite smoke and `npm run smoke:local` is Compose; the production smoke
   is the read-only HTTP set in the runbook. Rehearse the local smoke and any safe local steps; mark
   production rollback as paper-only until first use rather than calling it exercised.

   ➡️ **Yes.** Rewrite the existing runbook in place, with current commands, thresholds, tag rollback,
   worker recovery and honest rehearsal status.

   Cost: the runbook needs review and owner reading; production rollback paths remain first-use risk
   until a real incident exercises them; keeping the old file would be cheaper but would mislead the
   operator at the worst moment.

   ***

8. ❓ **8. - Should the hosted notification trigger and the worker's crash on a pg-boss timeout be
   fixed in this round before cutover?** The tree has only the long-lived `src/worker.ts` (Compose
   service); `vercel.json` has no cron or tick route, and N-8 calls the hosted tick a later adapter.
   Without it, production can queue notification work but nothing runs the tick, and the known
   pg-boss connect timeout exits the local worker. I recommend making this an explicit gate item:
   add the bounded authenticated tick endpoint invoked on a 15-minute Vercel cron (or the owner's
   chosen hosted scheduler), wire the existing handlers through it, add an error handler/retry
   boundary around the pg-boss worker so a connect timeout logs and survives instead of exiting, and
   add a test proving the process survives a timeout; add the worker recreate/recovery step to the
   runbook. If the owner refuses the code slice, record hosted notification delivery as an
   owner-accepted not-shipped risk rather than silently expecting sends.

   ➡️ **Yes.** Include the hosted trigger and the timeout-survival fix and test before production
   cutover.

   Cost: this is a small behavioural/wire-adjacent slice with spec N-8 wording to amend, a new
   schedule/auth path and additional tests; it expands this ops round beyond documentation and can
   add a round of review. Leaving it out is cheaper but means production notification plans never
   send.

   ***

9. ❓ **9. - Should the acceptance page be hosted on GitHub Pages as the emitted `v.html` under the
   project path, rather than adding a new host or rewrite?** The UI build already emits `v.html` as a
   second document and nginx serves it at `/v` locally; Pages has no rewrite, so the public base
   would be the Pages URL ending in `/MemberRegistrations/v.html`. I recommend setting
   `VERIFICATION_LINK_BASE=https://stayboy.github.io/MemberRegistrations/v.html` (exact HTTPS URL
   including the hash token appended by the SMS), enabling Pages with Source: GitHub Actions, and
   proving the public URL renders the acceptance form, accepts a token and does not enter the
   officer `#/` router. If a custom domain is introduced later, the base changes with it.

   ➡️ **Yes.** Host the acceptance page on GitHub Pages `v.html` and prove the full public URL,
   including token handling, at cutover.

   Cost: the default URL exposes the repository path and is tied to the GitHub Pages host; a later
   custom domain or Vercel front is a configuration change and redeploy; Pages must be enabled by the
   owner before this gate can pass.

   ***

10. ❓ **10. - Should production cutover use one annotated `v0.1.0-mvp` tag on the release commit,
    rewriting the draft local-stack release claim and amending OS-21 first?** No tag exists locally;
    `documents/releases/v0.1.0-mvp.md` is still a draft certifying the local Compose stack, and
    `OS-21` says production and its tag are out of scope until 0.3. I recommend the owner approves
    amending `OS-21` and the release claim to the production cutover, then the round records the
    release commit and cuts one annotated `v0.1.0-mvp` on it after all gates. Mechanics: the owner is
    the only one who presses the cutover button by giving the explicit merge/tag instruction; the
    parent executes only that verb (via the git executor where applicable) and never infers consent.
    Owner runs production migrations with the tracked runner and production `DATABASE_URL` (or gives
    an explicit instruction naming that command), seeds active officers, and only then merges to
    `main`, which triggers Vercel and Pages. Go-live proof is recorded: both deployment URLs and SHAs
    matching the tag; `/health` 200 with DB path, `/openapi.json` 200, anonymous `/v1/members` 401,
    authenticated read 200, UI loads and reaches `/auth/*` without CORS error, one live magic-link
    sign-in succeeds, and the public acceptance-page URL loads. Record the time, URLs, SHAs and
    decision.

    ➡️ **Yes.** Amend the production scope, use one production `v0.1.0-mvp` annotated tag, owner-only
    cutover instruction, owner-run migrations/seeding, and the recorded live proof above.

    Cost: amending `OS-21` and the release claim removes the local-only MVP framing and needs the
    owner's approval and review; the cutover requires the owner's presence for the verb, migrations
    and any first failure; the tag is not cut if proof fails, and a failed deploy may need rollback
    before retrying.

    ***

11. ❓ **11. - May gates close as owner-accepted risks only by the owner's explicit written word,
    per gate, and only for the capability gates?** I recommend: no agent, reviewer or silence ever
    accepts a gate; the owner may accept a named gate in writing in the round doc with what remains
    broken, the consequence, an owner name and an expiry/recheck date. At this cutover I recommend
    allowing risk acceptance for **SMS/WhatsApp provider configuration** (email-only launch) and for
    **hosted notification delivery if 8 is declined**, while requiring the other gates to be done:
    secrets, backup/restore, smoke/rollback runbook, acceptance-page hosting, alerting minimum and
    flier path (already satisfied by `db`). A gate accepted as risk is not "done" and must not be
    described as met.

    ➡️ **Yes.** Only the owner can accept, in writing, per gate with consequence and expiry; only
    SMS/WhatsApp (and the declined hosted-trigger case) may close as risk, while the safety gates
    must be done.

    Cost: this refuses the tempting shortcut of calling production ready while missing secrets,
    restores, alerting or the public acceptance page; the owner bears the named risk for what is
    accepted, and the round cannot close those gates through the parent's judgement.

    ***

12. ❓ **12. - Should the round close only on evidence rows for all seven gates, and park rather
    than close when owner-minted inputs are missing?** I recommend a checklist table with one row
    per gate: done or owner-accepted risk, evidence link/output, owner, date, and for risks the
    consequence and expiry. Acceptable evidence is command output, deployment URLs/SHAs, recorded
    drill counts and recovery time, redacted provider references, screenshots of the public page and
    alerts, and the owner's written answers — never a secret value. Owner-only inputs that park the
    round are: Vercel/Neon account access and secrets, Resend/SMS/WhatsApp accounts and approved
    senders/templates, domains/DNS, GitHub Pages enabling, Neon restore-branch/migration execution,
    alerting destination, and the final merge/tag/cutover instruction. When one is missing, record
    which gates are done, which is pending and why, leave production untouched, and resume from that
    row; a partially complete round is open or parked, not silently closed.

    ➡️ **Yes.** Close only with per-gate evidence and owner decisions; park on missing owner-only
    inputs and never fabricate or infer closure.

    Cost: the round's finish date depends on owner availability and provider approvals; it may take
    several sittings and will visibly remain open longer than a checklist-only round, but the
    resulting release claim is auditable.

## Plan

Pending the grill answers.

## Verification

Round open: the base passes the fast gate in this worktree before the grill is written.

gate-run 2026-12-19T23:47:35.942Z profile=fast steps=4/4 lines=4 bytes=921

## Acceptance

Pending.

## Review

Seat: consistent — grill round 1 ran on the free 1214 seat (see Grill); parked before answers at the owner's direction, so no reviewer was needed.

## Deviations

- **Parked by the owner (2026-12-19):** "skip this for all mvp local release first". The grill round above is recorded unanswered; resume from the owner answers when the local MVP release is cut.

- The round opens on the owner's "take 3" (2026-12-19), read as item 3 of the status report
  (release readiness). No cutover step is taken until the checklist is written, reviewed, and
  approved item by item.
