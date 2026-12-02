# v306 bounded plan: stage 3 of 6

Stage 2 closed in pinned commit 5de57f33b99a59bd2aebc7e67c0a42990b9ba7c6, CI 46909941387 8/8, pin CI 46913245707 SUCCESS. Verified ZIP and three file hashes; Main and deployed v30602 unchanged. Stage 3 begins on separate branch to preserve this immutable milestone.

Scope: remaining profile create/edit/delete and isolation, economy (purchase/chest/sale/archive, concurrent tabs), settings and teacher settings, achievements/quest reward idempotency. No new features. Stage 4 retains explicit damaged profile recovery blocker; stages 5–6 unchanged.

First candidate: distinguish a committed operation with failed presentation from a failed storage write. Keep receipt and prevent another debit until restart. Adapt existing economy regressions to actual readiness and IDB, retain their original invariants; new native browser fault injection exercises real reveal. No real student data, no backend changes, no release.

- CI 46914169385 SUCCESS 7/7, including concurrent quest claim (one receipt); candidate b504d27d2cb51127e151185f1762a0ba128c9cf739a9f59b132c9b4ce248b694.
- CI 46916023804: achievement race and quest pass; PIN reset test and balance fixture failed. CI 46916395279 SUCCESS 3/3: actual Vue PIN reset and CAS, profile mutation/identity/stale deletion, achievement replay in boot drain; same candidate f02116fa8a64f46423239f24fc6f118fb35732b50e3b9136dbc6abd3778ddb04. No new UI features.
- Final targeted changes: free quest reroll serialized, profile selection resolves immutable ID in fresh authority, PIN read fails closed. Check concurrent reroll/purchase, and targeted regression of affected learning/atomic/profile isolation. Stage 4 still owns recovery of damaged historical data and import/export.

- Final targeted CI 46916844435 SUCCESS 6/6 at 34434bac47f499aa8a7d7674220d5dec1d69584d: profile mutation, isolation 3/3, quick trainers 4/4, atomic replay and abort, concurrent quest reroll and direct purchase. Candidate index SHA256 1609671191f3fd102c9b954aea8c94129c843b155f67aedb0934ad94bba5ffda. Pin exact deterministic candidate in working branch only. Stage 4: recovery of corrupt historical native or live data, verified export/import and restoration, old pending records without reward evidence and original-byte retention policy. Local PIN remains interface protection, not server authentication. No real student data or production changes.
