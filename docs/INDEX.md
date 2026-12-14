# Context router
Optional lookup: read AGENTS.md + CURRENT.md at session start, then use this index only if needed to locate the affected module. Open only the matching topic and relevant source. Source code is authoritative for current values; playtest notes are evidence, not guarantees.

| Topic | Read | Source |
|---|---|---|
| Stable product direction | PROTOTYPE.md | CURRENT.md |
| Army, economy, logistics, capture | modules/army.md | src/army.ts, unit-art.ts, logistics.ts, territory.ts, map.ts |
| Hero progression, combat rules, VFX | modules/combat.md | src/hero.ts, combat.ts, melee.ts, fx.ts, weapons.ts, audio.ts, war.ts |
| Rival AI and match | modules/match-ai.md | src/rival.ts, match.ts, awareness.ts |
| Touch, UI, camera / playground | modules/mobile.md; modules/hud-art.md | src/main.ts, playground.ts, style.css, sim.ts; hud.html, src/hud-clite.ts, src/hud-studio.ts |
| Asset intake and separation (game vs OP/Title) | ../art/README.md; ../art/2d/README.md; ../art/op/README.md | art/2d/, art/op/; public/ui/, public/op/ |
| 2D art direction, canonical references and production prompts | modules/hud-art.md; art/2d-v1/production-prompts.md | docs/art/2d-v1/*.webp (reference only) |
| Art direction, procedural engineering and QA | modules/art-direction.md | src/mech.ts, vehicle.ts, world.ts, warfield.ts |
| Vanguard reference chassis, poses, locomotion, equipment and transformation | modules/vanguard-spec.md | src/mech.ts, gait.ts, stance.ts, vehicle.ts |
| Warfield art / scale | modules/warfield.md | src/world.ts, facilities.ts, warfield.ts, city.ts, city-layout.ts, map.ts, fx.ts, army.ts, combat.ts, unit-health.ts |
| Persistent production scene runtime | modules/runtime.md | src/entry.ts, scene-scope.ts, runtime-audio.ts, scene-transit.ts, src/sortie.ts, hangar.ts, main.ts |
| Event-driven release / CI status | modules/release-delivery.md | .github/workflows/release-candidate.yml, .github/workflows/ci.yml, scripts/release-online.mjs |
| Network / runtime delivery | modules/network.md | src/asset-network.ts, .github/workflows/cnb-mirror.yml, src/sortie.ts |
| Hangar / post-title entry | modules/hangar.md | hangar.html, src/hangar.ts, src/hangar-stage.ts, src/hangar-projection.ts, src/hangar.css, art/hub/ |
| Formal sortie / opening / title and legacy Lab | modules/opening.md | src/sortie.ts, sortie-timeline.ts, sortie-art.ts, sortie-bow.ts, sortie-launch.ts, sortie.html, src/op.ts, op.html, battle-sortie.html, src/battle-sortie-studio.ts, battle-sortie-timeline.ts, comms.html, src/comms-studio.ts, src/live-comms.ts, src/live-comms.css |
| Voice auditions and candidate pipeline | modules/voice-lab.md | public/voice-lab/, tools/voice-lab/, .github/workflows/voice*.yml |
| Producer feedback / historical decisions | history/2026-12-08.md | CHANGELOG.md (relevant version only) |

## End-of-session protocol
1. Commit implementation, tests, version and concise changelog together. Update CURRENT with scope, actual checks, blockers and next task. Use the release PR and final delivery report; never claim deployment before online acceptance.
2. Update the owning module in place; merge overlapping rules, remove superseded requirements. New module only for an independent topic with a clear owner; do not create a document for every idea/version. Keep modules roughly <=600 words; AGENTS <=3 KiB and CURRENT <=1.5 KiB (CI enforced). Archive dated feedback separately; Git retains old text.
3. Do not copy full conversations or code. Keep public docs free of personal information. If docs disagree with code, fix the relevant doc and note discrepancy.
4. New chat: repository URL + task. Read AGENTS/CURRENT, inspect HEAD and task PR/status, then the relevant module/source via this router only as needed. No need to load the history.
