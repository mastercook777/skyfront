# Context router
Read AGENTS.md + CURRENT.md at session start. Do NOT read this entire directory or CHANGELOG by default. Open only the matching topic(s) below and relevant source code. Source code is authoritative for current values; playtest notes are evidence, not guarantees.

| Topic | Read | Source |
|---|---|---|
| Core product/roadmap | PROTOTYPE.md | CURRENT.md |
| Army, economy, logistics, capture | modules/army.md | src/army.ts, logistics.ts, territory.ts, map.ts |
| Hero progression and combat, VFX | modules/combat.md | src/hero.ts, combat.ts, melee.ts, fx.ts, war.ts, hero-icons.ts |
| Rival AI and match | modules/match-ai.md | src/rival.ts, match.ts, awareness.ts |
| Touch, UI, camera / playground | modules/mobile.md | src/main.ts, playground.ts, style.css, sim.ts |
| Visual identity / real robot references | modules/art-direction.md | src/vehicle.ts, mech.ts, world.ts, warfield.ts |
| Procedural art engineering / visual QA | modules/procedural-art.md | src/mech.ts, gait.ts, vehicle.ts, world.ts, warfield.ts |
| Locomotion / walk and powered run | modules/locomotion.md | src/gait.ts, stance.ts, mech.ts, main.ts, rival.ts |
| Vanguard V1 (approved reference, head / hands / gait) | modules/vanguard-spec.md | src/mech.ts, gait.ts, vehicle.ts |
| Signature vehicle / transformation | modules/hero-vehicle.md | src/vehicle.ts, mech.ts, main.ts, rival.ts |
| Warfield art / scale | modules/warfield.md | src/world.ts, warfield.ts, army.ts, combat.ts, war.ts |
| Prior producer feedback | history/2026-12-08.md | CHANGELOG.md (only relevant version) |

## End of session protocol
1. Commit implementation, tests, version and concise changelog together. Update CURRENT.md with changed scope, actual checks, blockers and next recommended task. Don't claim deployment until CI confirms it.
2. Update only affected topic documents if rules changed. Append producer observations to a dated history entry; create a new monthly/day file instead of expanding CURRENT. Link from INDEX only if useful.
3. Keep CURRENT <= ~500 words and each module <= ~600 words; prune stale statements, link historical details instead of duplicating. Do not copy full conversation or code into docs. If docs disagree with implementation, fix the relevant doc and note the discrepancy.
4. New chat: give repository URL + task. Read AGENTS/CURRENT, inspect current HEAD and Pages CI, then relevant topic/source. No reliance on prior chat memory.
