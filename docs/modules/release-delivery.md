# Event-driven release contract

**Submitted is not completed.** The deliverable is a verified public playable release.

## Submit
Create `release/<task>` from current main, make scoped changes, increase package version and open a non-draft owner PR with acceptance criteria and recovery context. Other prefixes/drafts never auto-merge. Use `release/l2-...` or `release/l3-...` to raise (not lower) the minimum test tier. No force-push.

## Risk tiers
The trusted main copy of scripts/release-scope.mjs classifies the exact candidate diff; combined changes take the union of required suites. Unknown paths, dependencies, shared runtime/audio/network and CI changes force L3. Local CSS or documentation/version-only changes can use L1. Core feature changes usually require L2. If a cosmetic file changes layout/interaction, raise to L2 explicitly.
- L1: build, all unit tests, release policy/context tests; online identity and real desktop battle entry.
- L2: L1 plus affected browser suites; online desktop/mobile battle and SIM.
- L3: all suites (runtime, comms, lock, live entry, opening, WebKit, visual), workflow lint, full online and CDN fault-injection checks.
Every release still publishes and verifies immutable CNB bytes and real Chromium/WebKit CORS/hash samples. Nightly 03:00 Singapore time, GitHub runs full pre-release regression read-only against main, without merging or deploying. The same exact merge-tree and version checks apply to all tiers. Test execution uses read-only jobs without secrets; the separate privileged handoff executes no candidate code. It rejects stale base, changed head, wrong merged tree and competing delivery, then explicitly dispatches main deployment (token-originated merges do not trigger normal push CI).

## Status
- TESTING: open PR + candidate run, with selected level and required suites.
- DEPLOYING: tested merge recorded in PR and candidate-status.json.
- VERIFYING: Pages deployed; mirror/online checks pending.
- COMPLETED: build, Pages, CNB and tier-specific real online checks succeeded; final PR comment and release-status.json include SHA/version/level/run.
- BLOCKED: any required stage failed or cancelled. Pages can already be live after a later-stage failure; do not call that completed.

Resume via PR/Actions, not chat polling. Before merge, fix and push same branch; stale base requires update and retest. If merge succeeded but dispatch failed, rerun handoff or explicitly dispatch exact SHA/PR. After merge, code fixes use a new release PR; infrastructure-only failures may rerun failed jobs if SHA is still current. No guarantee an AI wakes automatically; GitHub notification delivery depends on subscriptions. Prefer one delivery at a time. Manual main push remains emergency-only and defaults to L3 online checks.

Bootstrap PR #32 installs this mechanism on its fixed owner-controlled branch after L3 passes; then prove a regular release PR before declaring autonomy validated. Existing v0.5.190 Pages succeeded, while old CNB JS-loss recovery, sortie confirmation, intermittent desktop comms and mobile HUD checks exposed debt. Recovery/confirmation and pose entry fixes are in PR #32; remaining failed suites must be investigated, not silently waived.

## Context budget
Only AGENTS.md (3 KiB maximum) and CURRENT.md (1.5 KiB maximum) are mandatory at start. The CI policy test enforces both. Use INDEX and owning modules on demand, archive superseded decisions, never accumulate history in CURRENT.
