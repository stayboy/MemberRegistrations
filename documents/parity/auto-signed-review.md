# Auto-signed mocks — the second-look sheet

**2026-11-29.** Regenerated from `documents/mock-claims/*.json`, which is the authority; the sheet it
replaces was a 2026-11-15 snapshot that no longer matched the catalogues. Every state signed in
unattended mode, grouped by set, with the hash the catalogue holds. AGENTS.md section 17: a state here is
temporary, and this list is what the reviewer reads when the unattended work ends. A state the reviewer
rejects drops to `target` and is re-cut.

The one-line note beside each set says what moved it out of `target`; the round doc named in the
per-set line carries the full reason.

**30 states** across 4 sets.

What moved each set, in one line:

| Set           | Why it is here                                                                                                                             | Round                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `v2-shell`    | the shell states were rebuilt from the spec on one shared source; the roster gained FR-59a's columns and a pinned actions edge             | `mock-shell-recut`, `roster-eleven-columns`           |
| `v2-imports`  | the four attendance-capture states were adopted as records and remain the design for the capture states                                    | `mock-catalogues-v2`                                  |
| `v2-settings` | the settings screen was rebuilt on the shell, then re-cut to the radios and inline preview the build has                                   | `activity-dialogs-and-settings`, `mock-recuts-parity` |
| `v2-events`   | the refresh caught the drawings up with the build; the copy round then re-cut the rule lines and dropped those to `target` for the sitting | `events-mock-refresh-r2`, `period-copy`               |

**`v2-events` is on the sheet again, from the R2 refresh** (2026-11-30). The set held none after
the 2026-11-27 re-cut voided them to `target`; the refresh re-cut the drawings and auto-signed them.
Two of those are the owner's now (`16-event-edit-cycle`, `01-events-list`), and the copy round re-cut
six more rule lines and left them at `target`, because an attended round does not auto-sign a cut it
made. What remains here is the states no round has touched since the refresh.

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

### v2-events (5)

| State                                  | sha256              |
| -------------------------------------- | ------------------- |
| `v2-events/02-event-detail`            | `f2f702b4f779c131…` |
| `v2-events/13-event-detail-draft`      | `7094790bcef4d394…` |
| `v2-events/14-event-detail-archived`   | `cfdad8daccf4882e…` |
| `v2-events/18-event-create-standalone` | `200e941a3ce3a370…` |
| `v2-events/19-event-edit-standalone`   | `d2300254514fb1d4…` |

As of 2026-12-01 the remaining rows are the states the R2 refresh left and no later round has
re-cut: the detail trio, the draft and archived details, and the two standalone forms. Re-cut by
`events-mock-refresh-r2`, the set catching up with the build - the retired `Actions` menu and
offerings panel, the eight form residues, one field order across the create family, and the linked
period with its provenance line. Trimmed by `period-copy`, which took the six rule-line drawings to
`target` for the owner's sitting: the four create arms, both edit rails and the preview dialog, whose
lines now read in the one vocabulary `scheduleLabel` speaks.
