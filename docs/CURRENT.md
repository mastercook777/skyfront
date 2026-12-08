# Current handoff — v0.1.8
Updated 2026-12-08. Online https://mastercook777.github.io/skyfront/ ; main playable branch. Verify latest Actions before claiming deploy.

## Playable
Default Playground (free flight, transform, stationary targets, repeatable salvo, auto melee, minimal HUD, LAB close-up inspection), START BATTLE fresh 1v1. Dual decks, economy, rival and match stats unchanged.

## Latest iteration
Producer screenshot of v0.1.7: visibly improved upright humanoid over v0.1.6, but bulky face and tiny steps at full stick. 60 FPS displayed in one screenshot, not a benchmark. v0.1.8 targets these issues: narrower tapered mask/jaw/cheeks, slimmer recessed eyes; continuous low-speed walk/high-speed powered run, longer stride and real accepted displacement-driven phase, coordinated arm/torso lean and rear jets. At 8m/s theoretical step cadence 5.6→2.82/s; game speed unchanged. No new button/boost gauge or gameplay change. Orange rival shares gait. See modules/locomotion.md. 
Long-term art direction: original procedural Three.js, Macross fighter + Dragonar-1 humanoid; no external asset dependency. Read art-direction.md, vanguard-spec.md, procedural-art.md. 

## Next gate
Review helmet from front/three-quarter and run at full/partial stick, release and sharp turns, blocked movement, aiming/melee. Evaluate actual motion on phone. Next improve contact/stop/turn blending, weapon hardpoint alignment and single-rig transformation, then warfield scale/landmarks. No feature creep.
## Limitations
Approximate support/contact, not full world-space planted feet, two-model transform, visual weapon swaps, no formal audio. Actual v0.1.8 visuals/device performance and latest CI need independent verification.
