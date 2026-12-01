# v306 P0 rescue follow-up and recovery evidence

## Immutable release boundary

Accepted isolated hotfix remains CI 46653597786, artifact 15491717228, HTML SHA256 46c5b3c12d107768a304058fff90e2f2fb467eaffdc192a84c2703373e3b54d4. It has not been published. The separate rescue follow-up materializer asserts that exact HTML hash and the accepted patch blob before changing a disposable checkout. No IndexedDB migration prototype is mounted by the runtime.

## Newly established source facts

- Existing archive database: matkvest-archive-refunds, version 1, object store refunds, key path receipt.transactionId. Actual legacy record survives a failure before profile projection. Classification of matching, unmatched, missing/duplicate profile identity, amount conflict and corrupt receipt never automatically grants coins (CI 46667417892).
- Actual draft keys: mk872_learning_draft_v1_ + encodeURIComponent(profileId). Current code reads schemas 1 and 2, stores schema 2 with full view and values. The previous rescue export did not include that prefix or existing IDB archive rows.
- The legacy draft writer catches failures and logs a warning, with no rescue export. The separate rescue follow-up retains failed draft bytes in volatile memory and includes them plus stored draft bytes in the original explicit export. Archive evidence is a separate explicit read-only capture/download; both are marked incomplete, no automatic import.
- Full synthetic source evidence retained actual authority, draft and archive rows; a real pinned historical v306 document changed the source after capture (CI 46667677400). Thus even repeated matching reads cannot authorize cutover.
- Indirect source index: 230 lexical groups / 399 overlapping matches; nearest preceding declaration is heuristic, not a verified call graph. Existing queue writer, protected replacement rollback, current profile mirrors, settings, draft writer, and archive projection must all route through a single typed authority boundary.

## Recovery prototype acceptance

CI 46668796459 / job 142717990391: 19/19 synthetic Chromium groups PASS. New read-only recovery plan compares immutable incoming checkpoint to the current transaction-consistent checkpoint, enumerates missing and changed profiles/metadata/receipts, detects older/newer/same-revision-conflicting records, reports both digests, rejects automatic merge and restore. A maliciously altered checkpoint with a recomputed unkeyed SHA-256 cannot grant authority. Actual authorized restoration, cryptographic provenance, and real legacy migration remain unimplemented.

## Open UI defect and regression gates

CI 46668341573 failed before browser test due to indentation mismatch in a unique materialization anchor. Fixed. CI 46668600226 materialized successfully but timed out waiting for the actual download event during an active lesson. This is not a successful rescue acceptance. Added click routing, handler and payload diagnostics. Full regression includes original native quota, migration, multi-tab, chest, real PWA upgrade, corruption recovery, draft and isolation checks. Failure in a single test must not hide independent failures or permit candidate artifact publication. No release without successful required gates and explicit authorization.
