# Release delivery contract — event-driven (2026-12-14)

Producer approved replacing chat-driven CI polling with repository-owned delivery. The deliverable remains a verified playable public release. **Submitted is not completed.** No agent promises automatic repair or background work.

## Submit

1. Read current main, the owning module and the current release status. Create a fresh same-repository branch named `release/<short-task>` from main. Make scoped changes, increase package.json version and update the owning module/CURRENT. Include concrete acceptance criteria, relevant test additions, producer decisions, and recovery context in the PR body.
2. Open a non-draft PR into main as repository owner. Its branch prefix is the release authorization. No extra manual approval or polling is required after submission. For an experiment not authorized for production use any other prefix (or a draft). Existing non-release branches are never auto-merged.
3. The trusted base workflow `release-candidate.yml` tests the exact PR merge tree, not merely the branch tip. Tests run on read-only isolated jobs without deployment secrets or persisted checkout credentials. All required suites must pass. Tests include build, unit, runtime/SIM, formal and R12 communications, cold missile lock, live entry, opening/dialogue, WebKit title, and visual review. Add task-specific checks to the relevant suite; do not replace them with claims in a PR description.
4. The separate write-capable handoff job runs no candidate code. It checks the exact PR head, tested base, merged tree and version; rejects competing in-flight deployment or stale base. It merges and explicitly dispatches `ci.yml` at main with the expected merge SHA and PR number. The standard token does not trigger ordinary push workflows on merge, hence explicit dispatch. A newer candidate must not silently publish an older commit.

## Delivery and status

- **DEVELOPING**: branch changes not yet submitted.
- **TESTING**: open release PR and running Release candidate workflow; matrix suite conclusions and artifacts are the evidence.
- **DEPLOYING**: candidate passed and merged; PR comment records SHA/version and candidate run. Build and deploy explicitly publishes Pages and calls the existing CNB workflow, then runs the real online browser checks.
- **VERIFYING**: Pages deployed; CNB and real public battle/SIM/identity checks still running. Pages includes release.json (version and immutable source SHA).
- **COMPLETED**: Build and deploy's final report confirms build, deploy (existing online bytes and entry checks), CNB and actual online Chromium battle/SIM checks all succeeded. PR comment and release-status.json artifact provide durable machine-readable result.
- **BLOCKED**: prepare/test/handoff/deployment/mirror/online failed. PR comment or Actions failed/cancelled run identifies the exact stage; candidate-status.json or release-status.json records the checkpoint when report job runs. A cancelled run is never a success. Pages may already be live if later verification failed; report it as deployed but unverified, not completed.

Find the latest release via the release PR, linked Actions run and its report artifact. Resume only the exact failed task. For pre-merge failure fix on the same branch and push; for stale base update branch to main, recheck version and retest. For infrastructure-only failure rerun failed jobs if the tested SHA is still current. If merge succeeded but dispatch failed, rerun handoff (or dispatch Build and deploy manually with exact SHA/PR). For post-merge code failure create a new release PR from current main; do not force push or silently roll back. Manual main pushes remain an emergency/legacy route, not the default. The final report still gates those deployments, but candidate PR tests apply only to release PRs. GitHub notification delivery depends on the user's GitHub subscription settings; the PR/run itself is authoritative.

GitHub Actions concurrency retains at most one pending run in a group; a cancelled run remains visibly cancelled and must be retried if still wanted. Prefer one approved delivery at a time; independent development branches are fine. No waiting loop or scheduled ChatGPT polling. No guarantee that a failed run will wake an AI; inspect PR checkpoint when resuming. Bootstrap this workflow on a non-release branch, verify it before installation, then exercise a real `release/` PR before declaring autonomous delivery validated.

## Initial baseline repairs

Existing v0.5.190 Pages deployed, while CNB recovery test failed because the static opening watchdog never exposed the skip link under total JS loss. Restore the link and a root retry watchdog; ordinary loading remains unchanged. The existing single-document test expected an explicit accepted sortie marker absent since integration; restore the marker at actual command acceptance (not a test-only flag). Legacy pose review targets the explicit Playground route rather than formal root. These are scoped recovery and regression compatibility fixes, not game content changes.
