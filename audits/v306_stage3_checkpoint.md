# v306 bounded plan: stage 3 of 6

Stage 2 closed in pinned commit 5de57f33b99a59bd2aebc7e67c0a42990b9ba7c6, CI 46909941387 8/8, pin CI 46913245707 SUCCESS. Verified ZIP and three file hashes; Main and deployed v30602 unchanged. Stage 3 begins on separate branch to preserve this immutable milestone.

Scope: remaining profile create/edit/delete and isolation, economy (purchase/chest/sale/archive, concurrent tabs), settings and teacher settings, achievements/quest reward idempotency. No new features. Stage 4 retains explicit damaged profile recovery blocker; stages 5–6 unchanged.

First candidate: distinguish a committed operation with failed presentation from a failed storage write. Keep receipt and prevent another debit until restart. Adapt existing economy regressions to actual readiness and IDB, retain their original invariants; new native browser fault injection exercises real reveal. No real student data, no backend changes, no release.
