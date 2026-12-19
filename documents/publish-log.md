# Publish log

One line per local publish (AGENTS.md §9, `.github/merge-policy.md` `publish`). The publish executor
rewrites the newest entry from its own `RESULT`; the parent verifies the service states and the two
URLs before the line stands. An absent line means the publish never completed.

| At (UTC)             | Merged commit | Project              | db      | migrate | app                         | ui                    | URLs     | Dispatched by                                                                           |
| -------------------- | ------------- | -------------------- | ------- | ------- | --------------------------- | --------------------- | -------- | --------------------------------------------------------------------------------------- |
| 2026-12-17 14:56 UTC | ccb16b1       | member-registrations | healthy | exit 0  | healthy (:3000 /health 200) | healthy (:8080 / 200) | both 200 | parent (Q8: rungs 2-3 shell-denied; Q4b override; volume reset on the owner word)       |
| 2026-12-18 08:47 UTC | 47a4980       | member-registrations | healthy | exit 0  | healthy (:3000 /health 200) | healthy (:8080 / 200) | both 200 | publish-executor rung 2 (ollama mimo flash; rung 1 free exhausted; Q4b override)        |
| 2026-12-19 15:30 UTC | a52b77d       | member-registrations | healthy | exit 0  | healthy (:3000 /health 200) | healthy (:8080 / 200) | both 200 | parent (Q8 route: rung 1 exhausted, rungs 2-3 shell-denied; Q4b override; 0046 applied) |
