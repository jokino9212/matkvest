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


## Ninth stage: separate rescue follow-up accepted in isolated CI

- CI 46669509975 demonstrated actual offline primary download and archive download; the latter assertion failed because releasing the injected write fault allowed the normal focus-change handler to persist the updated draft. The fault is now held through both downloads until explicit retry; the prior persisted bytes and the volatile draft are both checked.
- The rescue handler bypasses the lesson exit guard only for explicit elements held in a WeakSet, including its temporary download anchor. Both exports retain the active lesson. The native localStorage scenario fills actual remaining quota down to a one-character increment, verifies QuotaExceededError without a Storage monkey patch, retains original draft bytes, exports the new draft, and retries.
- Focused CI 46669928637 / job 142722043662 SUCCESS; full CI 46669928561 / job 142722040134 SUCCESS, tested commit bf0e922a17d85fd4bb93440003a9db1251f60f28. All required stages including economy, legacy migration, multitab, corrupt recovery, exact PWA upgrade and offline downloads at 390/1280, academic drafts 12/12 and profile isolation 3/3 passed.
- Separate candidate HTML SHA256 3e21deaf9f0aa6b4ba926e4dbdd8b7d04075f2992b4db81dbd37d0e0b7b28f2d. Artifact 15499867037, GitHub-reported ZIP SHA256 eb731d913196c9885d5f50a6f3e08790edbc0c0ce0266e439b7b4049f64001e2. ZIP not independently downloaded/rehashed. Original artifact 15491717228 unchanged. No deployment authorized.

## Ninth stage: experimental authority and migration

- CI 46670129918 / job 142722752033 SUCCESS: migration groups 8/8. Immutable checkpoint import in the separate staging namespace preserves exact raw and digest; concurrent replay, conflicting ID, abort/retry, corrupted digest, reload and no authority mutation verified. Import is evidence only, not authorized restore.
- CI 46670879932 / job 142725439700 SUCCESS: previous 19/19 synthetic authority groups plus 2 independent native gates. CDP override configured actual origin quota 65536 bytes before DB open. An 8388608-character incompressible synthetic draft produced actual native QuotaExceededError. Exact pre/post transaction checkpoint equality, receipt absence, retry after removing override confirmed. Actual independent persistent Chromium process restart, full checkpoint equality and receipt replay also passed. This is native rejection under an artificial test quota, not full physical disk exhaustion.
- AST census CI 46670688345 / job 142724751105 SUCCESS: 32 source files, 183 script units/references, zero parse errors, 249 syntactic sink candidates, 265 unresolved dynamic call candidates, 10519 conservatively reachable functions (broad overapproximation due to same-name member methods and containment); artifact 15499902965. Root names 15 found, mkV877ProtectedRemove not found. Additional direct identifier caller report committed in 676b32bce599babb39e9e6f65d9871a089b59f1d and CI 46671002537 pending. This is not a verified call graph.
- Outstanding: classify direct callers, map all academic/economic/profile/settings/import/recovery writes to a typed coordinated authority, real legacy schema conversion, review imported evidence provenance and authorization, verify actual historical writer exclusion. No automatic activation, no real data, no backend publication. Main verified unchanged at 6eb9b1d12cc49d6c91fe444f531192855022ff3d.


### Direct caller review completed (first actionable slice)

CI 46671002537 / job 142725877003 SUCCESS. Extracted 147 identifier-call occurrences to the known roots, without counting member-name collisions as direct calls. Counts: save 57, persistSilently 9, mkV877ProtectedSet 48, mkV877WriteReplacement 1, mk305PublishProfiles 4, mk305QueueProtectedWrite 1, mk305DrainWrites 4, mk305WithProfileTransaction 3, mk861CommitProfileState 2, mk861RestoreStorageSnapshot 1, mk872PersistDraft 6, mk872DeleteDraft 6, mk873RefundJournal 2, mk873RecordRefund 1, mk873ProjectRefunds 2. mkV877ProtectedRemove absent, 0 calls.

Integration order for subsequent isolated runtime work:
1. Central storage queue and write boundary: save, persistSilently, mkV877ProtectedSet, mk305QueueProtectedWrite, mk305DrainWrites, mk305PublishProfiles. Replace whole mutable snapshot saves with typed intent, exact identity and transaction receipts; retain pending/quarantine.
2. Profile lifecycle and teacher: selectProfile, createProfile, deleteProfileById, openProfileAsStudent, migratePersonalizationProfiles, trainingPlanPersistProfile. Preserve ID/generation, tombstones, settings, active drafts; never overwrite another student's state.
3. Economy and awards: buyShopItem, mk861OpenChestTransaction, mk865SellItem, mk305OpenChestLocked, mk305SellItemLocked, award, toggle/equip item. One atomic transaction with receipt, authoritative acquisition and sale rules; remove whole-storage rollback.
4. Learning lifecycle: finishBlock, syncActiveAttempt, archiveInterruptedAttempt, finalizeBlockAttempt, error-work handlers, quickFinishTraining, mk872RestoreDraft, mk872StartOver, mk872PruneCompleted. Couple exact draft/attempt identity, progress and rewards; no stale deletion.
5. Import/backup: syncCurrentForBackup, applySmartImport, replaceWithPendingImport, mkV877WriteReplacement. Separate read-only capture, immutable staged evidence, authorized recovery; do not activate untrusted or stale checkpoints.
6. PWA/history: reloadOnUpdate, mk854RestoreRoute, mk855RestoreBootCosmetics, draft lifecycle. Preserve actual unsaved inputs before update; fail closed on unknown schema.
7. Archive: mk873RestoreRefundJournal and commit call paths. Classify unmatched legacy records and retain evidence; never infer a credit from absence of a matching sale alone.

This is a triage of actual identifier call occurrences, not complete binding resolution or completed integration. Dynamic aliases, other UI event handlers and historical tabs remain release blockers for migration, not for the accepted isolated rescue follow-up.


## Tenth stage: actual isolated runtime integration (not a release)

- CI 46675247774 / job 142741173797 extracted exact source functions from the immutable legacy HTML. The earlier probe 46675062859 failed only from an out-of-range EOF window, fixed without changing source.
- CI 46676030196 / job 142743995844 SUCCESS: 5 actual runtime browser groups. The accepted expanded hotfix is materialized in a disposable CI checkout, verified by exact HTML SHA256, then augmented with the synthetic authority and runtime bridge scripts. Committed repository index.html and sw.js remain unchanged.
- CI 46676376454 / job 142745257526 SUCCESS: 6 groups, adds postcommit renderer failure. Durable receipt returned even if reveal fails, further debits blocked.
- CI 46676550279 / job 142745890238 SUCCESS: 6 groups including actual chest UI click (coins, XP, inventory, pity, receipt before reveal), stale second tab rejected, actual profile selection from IDB, untyped legacy save and legacy archive opening denied, late same-origin legacy writer drift blocks typed commits and persistent source digest rejects reactivation, actual legacy input events and full schema-2 draft codec persisted in IDB; unsupported draft deletion denied.
- Materialized HTML SHA256 748f8f7b2953a09e3192553945948526507b8556e41fa2f06bffadb3f17be33e. This hash covers only HTML; the external bridge/core scripts have independent content identities. It is not a distributable package fingerprint. No experimental runtime artifact uploaded for deployment.
- CI 46676550131 / job 142745889590 SUCCESS, existing 21 synthetic authority groups including native CDP quota rejection and independent persistent process restart.
- Runtime bridge activation is gated by HTTP loopback + explicit query + synthetic session marker, with two generated fixture profiles in a disposable context. Profile selection is tab-local. The first exercise is started in the synthetic legacy UI before switching the draft writer. Full create/rename/delete, new attempt initialization, answer awards, attempt completion, sales/purchases, settings and import application are NOT integrated. Synchronous legacy callers are deliberately not told a queued draft is durably saved. Unsupported writes throw or reject; the bridge is not a usable full application.
- Source digest is pinned during explicit fixture initialization and checked on subsequent sessions and around commands. This detects drift but cannot create an atomic cross-store fence or stop historical same-origin scripts; direct aliases, preexisting transactions, storage property writes and external archives remain threats. No real-data cutover.
- Signed draft recovery candidate at 749375f36576faa832de4377e313b828ee28a274: external synthetic ECDSA P-256 issuer public key pinned at fixture initialization; grant scoped to missing draft of exact active block attempt, profile, revision, frozen epoch, freeze identity and bounded validity; verification before transaction and pinned-key recheck inside; atomically restores only draft and recovery receipt. Existing draft, wrong attempt, stale revision, wrong fence, expired/altered grant and changed replay rejected. Synthetic freeze/resume remains test-controlled, issuer lifecycle not production authorization. CI 46676992761 and 46676992715 pending.
- Both accepted hotfix artifacts remain independent and unchanged. No Main/production/backend changes, real pupils or publication.

### Signed active-draft recovery acceptance
- CI 46676992761 / job 142747483398 SUCCESS, exact tested commit 749375f36576faa832de4377e313b828ee28a274: 7/7 actual isolated runtime groups, including the previous six and signed draft recovery. External Node-held private key, actual schema-2 legacy draft, exact active attempt and pinned public key. Invalid signature, wrong revision, wrong freeze ID, expired grant, atomic abort/retry, exact replay, same-ID changed grant and an existing draft all exercised. Legacy localStorage unchanged and profile record payload unchanged apart from the new draft, revision and receipt.
- CI 46676992715 / job 142747483586 SUCCESS: 21/21 existing authority and native persistence groups repeated on the same commit.
- Recovery is limited to a missing active block draft in synthetic fixtures. A production authorization service, authenticated operator, key lifecycle/revocation, general profile restore, start/completion of actual learning attempts, typed shop purchases/sales, all remaining writers and verifiable historical writer exclusion are still required. Do not mount this bridge in production.
