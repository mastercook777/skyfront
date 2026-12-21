# Context router
Read AGENTS.md + CURRENT.md + this index at session start. Open only the matching topic and relevant source. Source code is authoritative for current values; playtest notes are evidence, not guarantees.

| Topic | Read | Source |
|---|---|---|
| Breakwater 2v2 Combat Lab | modules/breakwater.md | breakwater.html, src/breakwater/, e2e/breakwater.spec.ts |
| Stable product direction | PROTOTYPE.md | CURRENT.md |
| Campaign engineering & production | [modules/campaign.md](modules/campaign.md) | [Campaign development record](https://mastercook777.github.io/skyfront/campaign-development.html); shared runtime, [F0 Lab](https://mastercook777.github.io/skyfront/campaign-lab.html), voice/2D intake and planned mission data |
| Campaign prologue PV | [Director draft](narrative/PV.md) · [English V1.0](narrative/PV-EN.md) · [Assets](modules/campaign-pv.md) · [Codex assignment](briefs/campaign-pv.md) | [Production record](https://mastercook777.github.io/skyfront/campaign-pv.html) · [Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html) · src/pv/, src/lifeline-story.ts |
| Narrative bible / Campaign lore | [narrative/README.md](narrative/README.md) | Canonical world, history, naming and story design; no runtime changes implied |
| Army, economy, logistics, capture | modules/army.md | src/army.ts, unit-art.ts, logistics.ts, territory.ts, map.ts |
| Hero progression, combat rules, VFX | modules/combat.md | src/hero.ts, combat.ts, melee.ts, fx.ts, weapons.ts, audio.ts, war.ts |
| Rival AI and match | modules/match-ai.md | src/rival.ts, match.ts, awareness.ts |
| Touch, UI, camera / playground | modules/mobile.md; modules/hud-art.md | src/main.ts, playground.ts, style.css, sim.ts; hud.html, src/hud-clite.ts, src/hud-studio.ts |
| Asset intake and separation (game vs OP/Title) | ../art/README.md; ../art/2d/README.md; ../art/op/README.md | art/2d/, art/op/; public/ui/, public/op/ |
| 2D art direction, canonical references and production prompts | modules/hud-art.md; art/2d-v1/production-prompts.md | docs/art/2d-v1/*.webp (reference only) |
| Art direction, procedural engineering and QA | modules/art-direction.md | src/mech.ts, vehicle.ts, world.ts, warfield.ts |
| Vanguard reference chassis, poses, locomotion, equipment and transformation | modules/vanguard-spec.md | src/mech.ts, gait.ts, stance.ts, vehicle.ts |
| Warfield art / scale | modules/warfield.md | src/world.ts, river-art.ts, terrain-art.ts, bridge-art.ts, facilities.ts, facility-layout.ts, warfield.ts, city.ts, city-layout.ts, map.ts, awareness.ts, fx.ts, army.ts, combat.ts, unit-health.ts |
| Persistent production scene runtime | modules/runtime.md | src/entry.ts, scene-scope.ts, runtime-audio.ts, scene-transit.ts, src/sortie.ts, hangar.ts, main.ts |
| Network / runtime delivery | modules/network.md | src/asset-network.ts, .github/workflows/cnb-mirror.yml, src/sortie.ts |
| Hangar / post-title entry | modules/hangar.md | hangar.html, src/hangar.ts, src/hangar-stage.ts, src/hangar-projection.ts, src/hangar.css, art/hub/ |
| Formal sortie / opening / title and legacy Lab | modules/opening.md | op-v2u.html, op-v2t.html, op-v2s.html, op-v2r.html, op-v2.html, src/op-v2/, src/sortie.ts, sortie-timeline.ts, sortie-art.ts, sortie-bow.ts, sortie-launch.ts, sortie.html, src/op.ts, op.html, battle-sortie.html, src/battle-sortie-studio.ts, battle-sortie-timeline.ts, comms.html, src/comms-studio.ts, src/live-comms.ts, src/live-comms.css |
| Battle music loop candidates and review | modules/battle-music.md | battle-music.html, src/battle-music-loop.ts, src/battle-music-lab.ts |
| Voice auditions and candidate pipeline | [Casting & lessons](modules/voice-lab.md) · [Generator contract](modules/voice-lab-production.md) | public/voice-lab/, tools/voice-lab/, .github/workflows/voice*.yml |
| Producer feedback / historical decisions | [Production acceptance and earlier handoff](history/2026-12-15.md), [original brief](history/2026-12-08.md) | CHANGELOG.md (relevant version only) |

## Map iteration

[Published workflow and Breakwater evidence](https://mastercook777.github.io/skyfront/map-development.html) · source in public/map-development.html. Update the lab link and the public check record with each map release.

1. **Define the delta before building.** Run the current 1v1 entry and record the version, frame, inputs and camera. Trace each familiar action from input and simulation through rig, muzzle or contact, sound, effects and HUD. Identify the shared code owner and the map-specific inputs. Keep labs isolated at the entry point. Adapt terrain, teams and timing to shared controllers. A missing interface calls for a shared seam or an adapter, never a silent substitute.
2. **Prove one complete encounter first.** On the new terrain, play the same takeoff, landing, walk, shot, hit and kill sequence with both frames. Check the actual action and event sources. Compare continuous footage with sound at normal battle distance and matched volume. Check a cold portrait-locked touch start and a second finger while steering. Resolve regressions before adding more systems.
3. **Evaluate what's new separately.** Establish a distinctive silhouette, material and movement for each route at phone scale. Check occlusion and tactical readability during a fight. Add the mode-specific objectives and AI. Stress overlapping effects, audio priorities, resets and re-entry with all pilots. Retest 1v1 whenever shared code changes.
4. **Review by experience.** For every reported miss, inspect sibling paths and add a test that fails on the old behavior. Compare the same action again on the deployed build. Record which actions were observed, heard, simulated or untested. A successful deploy or a correct mode label alone cannot establish release quality. Keep unresolved regressions visible in CURRENT.

## End-of-session protocol
1. Commit implementation, tests, version and concise changelog together. Update CURRENT with scope, actual checks, blockers and next task. Verify CI before claiming deployment.
2. Update the owning module in place; merge overlapping rules, remove superseded requirements. New module only for an independent topic with a clear owner; do not create a document for every idea/version. Keep module files roughly <=600 words and CURRENT <=500 words. Archive dated feedback separately; Git retains old text.
3. Do not copy full conversations or code. Keep public docs free of personal information. If docs disagree with code, fix the relevant doc and note discrepancy.
4. New chat: repository URL + task. Read AGENTS/CURRENT/INDEX, inspect HEAD and Pages CI, then relevant module/source. No need to load the history.
