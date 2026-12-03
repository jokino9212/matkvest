#!/bin/sh
# Synthetic browser audit only. No private backend, network deploy or output publication.
set -eu
node --test audits/v307_bank_source.test.cjs audits/v307_economy_build.test.mjs
# These tests exercise IndexedDB, replay, and scope changes with synthetic keys.
node audits/v307_r13_draft_migration_browser.cjs
node audits/v307_r13_request_journal_browser.cjs
# The previous workflow step generated layout and artwork from exact v30605.
node node_modules/vite/bin/vite.js build --config frontend/v307-encrypted-audit.vite.config.mjs
node audits/v307_r13_encrypted_vue_browser.cjs
# Keep the visual bank on the local runner so no generated bank is uploaded.
node audits/v307_export_visual_bank.cjs
node node_modules/vite/bin/vite.js build --config frontend/v307-encrypted-journals-audit.vite.config.mjs
export MK307_ENCRYPTED_JOURNALS=1
node audits/v307_quick_browser.cjs
node audits/v307_review_browser.cjs
node audits/v307_economy_browser.cjs
