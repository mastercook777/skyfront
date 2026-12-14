# Skyfront — start here

## Start
Read only this file and [CURRENT](docs/CURRENT.md). Inspect main HEAD and the relevant task/PR. Use [INDEX](docs/INDEX.md) only to locate the affected module; read that module and relevant source, not the whole project history. Code and current release results are authoritative. Open historical records only for a specific unresolved question.

## Product locks
Mobile-first action RTS: transforming hero + autonomous army, airlift and outposts; meaningful deck and upgrade choices without manual lane micromanagement. Preserve separate army credits/hero XP, spatial logistics and shared stock. Japanese real-robot original procedural art; preserve accepted Vanguard, OP/Title, Hub P33, R12 comms and live sortie. Do not reopen approved aesthetics, add unrequested features, or change balance implicitly. Operation = Army Loadout; Hangar = future hero/frame loadout; Simulator = training. Root uses one document/audio context; direct Playground and Studio routes remain. No hidden parallel renderer. No accounts, multiplayer, monetization or extra map before producer authorization.

## Work and release
- Implement the user's scoped task; test actual behavior; never force-push or expose secrets.
- Authorized production changes: fresh `release/<task>` branch, bump version, non-draft owner PR to main with acceptance criteria. Draft/other branches are experiments. Direct main is emergency/bootstrap only.
- CI selects minimum tests from changed files: L1 build/unit; L2 affected browser suites; L3 full. Use `release/l2-...` or `release/l3-...` to raise risk. Shared infrastructure or unknown paths force L3.
- Automatic merge, Pages, CNB and online acceptance follow. Only COMPLETED means delivered; BLOCKED retains the PR/SHA/logs. No chat polling or claims of background repair. Check actual GitHub permissions before reporting a blocker.
- CI review images are artifact files only; never emit Base64 image data. Inspect job metadata first; filter raw logs in the tool before returning bounded error excerpts to chat (max 8 KB per job). Never load unfiltered logs or inline image payloads into context.
- Update only affected module and brief CURRENT. Archive history; do not append it to mandatory context. Physical device/visual acceptance is separate from automated checks.

For details: [release](docs/modules/release-delivery.md), [product](docs/PROTOTYPE.md), [topic router](docs/INDEX.md). Art tasks also read the appropriate art contract from the router; accepted masters only, separate core/OP tracks.
