# v306 P0: IndexedDB migration safety contract (draft, not activated)

## Status and scope

The hotfix and long-term migration are separate deliverables. The existing v306 runtime remains the authoritative localStorage writer. The synthetic prototype in audits/v306_idb_shadow_candidate.js is not mounted, does not migrate any live data, and does not replace the current runtime. The prototype demonstrates atomic per-profile revision CAS and persistent idempotency receipts, not an accepted migration.

## Required invariants

- Never clear site data, localStorage, existing IndexedDB, pending events, quarantine, or backup copies to make space.
- Preserve exact profile identity, academic progress, attempt history (including any separate existing IDB stores), settings, balances, inventory, tombstones, completed rewards, pending events and consumed operation IDs.
- Every writer (study, teacher actions, profile CRUD, economy, imports, recovery, archived rewards, existing tabs, PWA, fallback UI) must use one coordinated boundary; no synchronous fallback to localStorage after IDB cutover.
- An acknowledged operation is durable only after the IDB transaction's complete event; profile, metadata, journal and receipt changes must commit or abort together. Reject mismatched operation IDs; never drop receipts without a verified replay fence.
- Record schema, epoch and revision; unknown schemas, missing markers after activation, blocked upgrades, failed writes or inconsistent source must fail closed. No auto-create empty data after loss of an activated DB.
- Store and verify exact migration source and manifest, including old authority/projection, pending/quarantine, independent IDB stores and the latest observed source revision. Canonical hashes must be computed before write transaction, then source revision rechecked under a coordinated boundary; hashes alone do not prove source consistency.
- A legacy tab can ignore new locks and markers. Service Worker update alone cannot revoke its ability to write localStorage. No automatic authoritative cutover while uncoordinated legacy writers can operate. Explicit maintenance and verifiable writer exclusion or an architecture that safely reconciles all late writes is mandatory.
- No deletion of old copies and no space-reclamation cleanup as a side effect of migration. Activation requires an independent validated export and explicit approval. Treat old stores as retained recovery evidence; do not blindly import or merge them after new writes.
- On interruption before activation, keep the old authority; after activation, fail closed and resume from IDB authority. Cross-store localStorage/IDB updates are not atomic; do not represent a localStorage marker as the sole authoritative commit record.

## Acceptance sequence

1. Synthetic shadow engine: native IDB transactions, concurrent initialization, conflicting CAS, identical and conflicting replay, abort, reload, offline, native localStorage full, versionchange and 100 profiles >10 MB. No production mount.
2. Inventory all current writers and IDB stores. Define exact source schema, identity and receipts, create read-only exporter plus deterministic verification and replay rules.
3. Build shadow migration with interruption points before/after durable staging, source changes, quarantine and pending events. Do not mount it before writer fencing is established.
4. Integration with all current UI and economy entry points; validate safe read-only state on failure, old tabs and no Web Locks.
5. Native Chromium/WebKit/Firefox, real browser restart, IDB quota/blocked/abort/versionchange, large dataset and actual previous PWA upgrade; test all academic and economy regressions with synthetic fixtures.
6. Review acceptance evidence, migration and recovery documentation. No production activation without separate explicit approval.

## Known limits of the current prototype

Synthetic balances and XP deltas only; not a business-rule engine. No integrated academic operations, import/export, legacy source conversion, cross-store migration fencing, source validation against real v306 profiles, durable browser-restart proof or real IDB quota exhaustion proof yet. A native localStorage-full test is not a native IDB quota-exhaustion test.
