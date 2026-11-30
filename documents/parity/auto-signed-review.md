# Auto-signed mocks — the second-look sheet

**2026-11-29.** Regenerated from `documents/mock-claims/*.json`, which is the authority; the sheet it
replaces was a 2026-11-15 snapshot that no longer matched the catalogues. Every state signed in
unattended mode, grouped by set, with the hash the catalogue holds. AGENTS.md section 17: a state here is
temporary, and this list is what the reviewer reads when the unattended work ends. A state the reviewer
rejects drops to `target` and is re-cut.

The one-line note beside each set says what moved it out of `target`; the round doc named in the
per-set line carries the full reason.

**38 states** across 4 sets.

What moved each set, in one line:

| Set           | Why it is here                                                                                                                 | Round                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `v2-shell`    | the shell states were rebuilt from the spec on one shared source; the roster gained FR-59a's columns and a pinned actions edge | `mock-shell-recut`, `roster-eleven-columns`           |
| `v2-imports`  | the four attendance-capture states were adopted as records and remain the design for the capture states                        | `mock-catalogues-v2`                                  |
| `v2-settings` | the settings screen was rebuilt on the shell, then re-cut to the radios and inline preview the build has                       | `activity-dialogs-and-settings`, `mock-recuts-parity` |
| `v2-events`   | sixteen drawings caught up with the build in one refresh; fifteen are auto-signed and the signed cycle state rests at `target` | `events-mock-refresh-r2`                              |

**`v2-events` is on the sheet again, with fifteen states from the R2 refresh** (2026-11-30). The set
held none after the 2026-11-27 re-cut voided them to `target`; the refresh re-cut sixteen drawings,
auto-signed fifteen of them, and left `16-event-edit-cycle` at `target` because its signature is the
owner's - a refresh voids a signature through `target`, and only the owner restores it (v3 at
`141572c2...` is in `history.json` and `_archive`).

### v2-shell (17)

| State                               | sha256              |
| ----------------------------------- | ------------------- |
| `v2-shell/roster`                   | `098a2999ccf4e380…` |
| `v2-shell/01-shell-expanded-light`  | `4bfb188864b316e6…` |
| `v2-shell/02-shell-collapsed-light` | `e7b28c8f3d063fc2…` |
| `v2-shell/03-shell-expanded-dark`   | `cf5c356b463cd86d…` |
| `v2-shell/05-meadow-accent`         | `3ca688ee3a6698c0…` |
| `v2-shell/06-mobile`                | `8ab3098bb0561831…` |
| `v2-shell/07-shepherding-officers`  | `f231f0f6e680dba5…` |
| `v2-shell/09-shepherding-report`    | `16f543b0f958eb23…` |
| `v2-shell/10-members-refined`       | `0df0992cdbd8073d…` |
| `v2-shell/12-subscriptions`         | `8438b69d25f87e70…` |
| `v2-shell/13-add-subscription`      | `85b58e377e69b40f…` |
| `v2-shell/14-add-coverage`          | `f1e0dca08ccb0782…` |
| `v2-shell/17-find-contact`          | `01a101922ccf495c…` |
| `v2-shell/22-member-photo-form`     | `cc92205028d1e2ff…` |
| `v2-shell/22-member-photo-dialog`   | `46e25789114df7bf…` |
| `v2-shell/22-member-photo-camera`   | `eb4845b0b67ddfb9…` |
| `v2-shell/22-members-list-photos`   | `bf9c4679b38ee6fe…` |

### v2-imports (5)

| State                               | sha256              |
| ----------------------------------- | ------------------- |
| `v2-imports/attendance-live`        | `4abf39a93eaac85f…` |
| `v2-imports/attendance-ended`       | `287aac46b226dd47…` |
| `v2-imports/attendance-past-open`   | `3072ed27e89886a9…` |
| `v2-imports/attendance-not-started` | `64b2e8e9afbf0f15…` |
| `v2-imports/01-members-import`      | `6eaf15676fa6a12e…` |

### v2-settings (3)

| State                              | sha256              |
| ---------------------------------- | ------------------- |
| `v2-settings/date-time-settings`   | `f6b66b7f834175cb…` |
| `v2-settings/02-date-time-sidebar` | `e2d7cb056baaf8ca…` |
| `v2-settings/02b-display-menu`     | `071da92a6e430a93…` |

### v2-events (13)

| State                                        | sha256              |
| -------------------------------------------- | ------------------- |
| `v2-events/01-events-list`                   | `0c4fd78d7ca29629…` |
| `v2-events/02-event-detail`                  | `f2f702b4f779c131…` |
| `v2-events/10-event-create`                  | `21e330455199080c…` |
| `v2-events/10-event-create-daily`            | `34dc6788da3cfbbf…` |
| `v2-events/10-event-create-monthly`          | `aa92216599cbe97d…` |
| `v2-events/10-event-create-no-match`         | `e1a85a5de9e96558…` |
| `v2-events/10-event-create-period`           | `be7f11f9d79f2e8b…` |
| `v2-events/13-event-detail-draft`            | `7094790bcef4d394…` |
| `v2-events/14-event-detail-archived`         | `cfdad8daccf4882e…` |
| `v2-events/16-event-edit`                    | `da5d500986e4dc00…` |
| `v2-events/17-event-edit-locked`             | `910e11f594b63ed0…` |
| `v2-events/18-event-create-standalone`       | `200e941a3ce3a370…` |
| `v2-events/19-event-edit-standalone`         | `d2300254514fb1d4…` |
| `v2-events/21-event-create-period-recurring` | `6119d1210ffcfff5…` |
| `v2-events/22-event-detail-period`           | `fcfef9db451a7fb9…` |

Thirteen as of 2026-11-30: `10-event-create-period` and `21-event-create-period-recurring` were owner-signed in round `event-form-days-toggle`, and `01-events-list` was re-cut and auto-signed in round `period-date-complete`. Re-cut by `events-mock-refresh-r2`: the set catching up with the build - the retired `Actions` menu and offerings panel, the eight form residues, one field order across the create family, and the linked period with its provenance line. `16-event-edit-cycle` is deliberately absent: it rests at `target`.
