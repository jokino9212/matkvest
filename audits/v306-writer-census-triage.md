# v306 writer census triage and P0 acceptance

## Accepted isolated hotfix (not deployed)

- Runtime base: 6eb9b1d12cc49d6c91fe444f531192855022ff3d.
- Hotfix CI 46653597786 / job 142663982214 SUCCESS, tested commit 4f59641c3f9284b3f03cb72f193e12a2609998f2.
- HTML SHA-256 46c5b3c12d107768a304058fff90e2f2fb467eaffdc192a84c2703373e3b54d4.
- Artifact 15491717228, GitHub-reported ZIP digest sha256:873dbd64ef0f6d5cd56ea6f5b94124554cd2ab74b1061b37bf6ce6d93cf67002 (not locally downloaded/rehashed).
- Actual previous PWA auto-update, controlling worker fingerprint, exact navigation bytes, offline JSON download and retry PASS at 390/1280. Existing archive-refunds IDB schema v1 preserved.
- This is an independently tested candidate. Main and production are unchanged. Do not mix migration prototypes into this release.

## Census evidence and classification

Baseline source census CI 46653792707 / job 142664680775: 32 files, report SHA-256 4661671d451fc57cef4dab24a209b5158ce87bf1e4550ecc4f0fbb85ea3b5277. Classified 30 direct storage matches and 1 IndexedDB reference in index.html from actual CI log. Line numbers refer to unpatched v306 baseline, not materialized hotfix.

| Source line:column | Category | Match | Required integration |
|---|---|---|---|
| 9941:2 | quarantine / recovery evidence | localStorage.setItem( | Preserve raw bytes; append evidence without deleting existing copies. |
| 9949:21 | quarantine / recovery evidence | localStorage.setItem( | Preserve raw bytes; append evidence without deleting existing copies. |
| 9959:19 | authority / projection commit | localStorage.setItem( | Replace with coordinated IDB transaction; projection never authoritative after cutover. |
| 9976:2 | authority / projection commit | localStorage.setItem( | Replace with coordinated IDB transaction; projection never authoritative after cutover. |
| 9977:6 | authority / projection commit | localStorage.setItem( | Replace with coordinated IDB transaction; projection never authoritative after cutover. |
| 9980:27 | authority / projection commit | localStorage.removeItem( | Replace with coordinated IDB transaction; projection never authoritative after cutover. |
| 9980:72 | authority / projection commit | localStorage.setItem( | Replace with coordinated IDB transaction; projection never authoritative after cutover. |
| 10182:13 | current profile / legacy mirror | localStorage.setItem( | Separate UI selection from durable identity; no stale legacy write-back. |
| 10182:62 | current profile / legacy mirror | localStorage.setItem( | Separate UI selection from durable identity; no stale legacy write-back. |
| 10183:9 | current profile / legacy mirror | localStorage.removeItem( | Separate UI selection from durable identity; no stale legacy write-back. |
| 10183:56 | current profile / legacy mirror | localStorage.removeItem( | Separate UI selection from durable identity; no stale legacy write-back. |
| 10185:3 | pending operation journal | localStorage.removeItem( | Atomic journal consumption + profile + receipt; retain unmatched events. |
| 10195:2 | pending operation journal | localStorage.setItem( | Atomic journal consumption + profile + receipt; retain unmatched events. |
| 10228:9 | generic protected writer / replacement rollback | localStorage.setItem( | Inventory callers; forbid generic storage write after cutover; transactional replacement. |
| 10237:5 | quarantine / recovery evidence | localStorage.setItem( | Preserve raw bytes; append evidence without deleting existing copies. |
| 10259:92 | generic protected writer / replacement rollback | localStorage.setItem( | Inventory callers; forbid generic storage write after cutover; transactional replacement. |
| 10265:24 | generic protected writer / replacement rollback | localStorage.removeItem( | Inventory callers; forbid generic storage write after cutover; transactional replacement. |
| 10266:10 | generic protected writer / replacement rollback | localStorage.setItem( | Inventory callers; forbid generic storage write after cutover; transactional replacement. |
| 11666:2 | backup metadata | localStorage.setItem( | Backup timestamp only after verified export; retain original evidence. |
| 13407:6 | application settings | localStorage.setItem( | Preserve settings and teacher configuration; route through typed mutation. |
| 13480:134 | current profile / legacy mirror | localStorage.removeItem( | Separate UI selection from durable identity; no stale legacy write-back. |
| 13480:181 | current profile / legacy mirror | localStorage.removeItem( | Separate UI selection from durable identity; no stale legacy write-back. |
| 26741:59 | generic snapshot rollback | localStorage.removeItem( | Eliminate cross-tab whole-snapshot restoration; transaction abort only. |
| 26741:91 | generic snapshot rollback | localStorage.setItem( | Eliminate cross-tab whole-snapshot restoration; transaction abort only. |
| 27518:7 | developer mode / synthetic profile snapshots | localStorage.setItem( | Isolate test data and settings; no production profile mutation. |
| 27738:74 | developer mode / synthetic profile snapshots | localStorage.removeItem( | Isolate test data and settings; no production profile mutation. |
| 27752:78 | developer mode / synthetic profile snapshots | localStorage.setItem( | Isolate test data and settings; no production profile mutation. |
| 27755:208 | developer mode / synthetic profile snapshots | localStorage.removeItem( | Isolate test data and settings; no production profile mutation. |
| 28236:52 | answer drafts | localStorage.removeItem( | Per-profile durable drafts and deletion tied to completed attempt receipt. |
| 28291:3 | answer drafts | localStorage.setItem( | Per-profile durable drafts and deletion tied to completed attempt receipt. |
| 28725:17 | archive-refund IndexedDB | indexedDB | Separate existing database; export exact store rows and reconcile reward receipts before migration. |

Remaining review: 134 wrapper matches, 78 profile replacements, 153 possible IDB write matches (includes unrelated collection calls), 66 storage references, 32 cross-context matches, 1 dynamic execution match. These are overlapping lexical candidates, not distinct proven writers. Resolve all transitive call sites and module paths before any activation.

## Hard blocker

An uncoordinated historical tab still has same-origin localStorage access and can ignore new epochs. A writer gate is only effective for cooperating code. No authority cutover until actual historical writers are excluded or every late write is safely reconciled. A staging digest, heartbeat, lack of observed tabs, or service-worker activation is not sufficient proof. The new synthetic freeze/resume prototype is deliberately not loaded by index.html.
