# Current handoff — v0.1.7
Updated 2026-12-08. Online https://mastercook777.github.io/skyfront/ ; main playable branch. Verify latest Actions before claiming deploy.

## Playable
Default Playground (free flight, transform, stationary targets, repeatable salvo, auto melee, minimal HUD, LAB close-up inspection), START BATTLE fresh 1v1. Existing dual decks, economy, rival and match statistics unchanged.

## Latest iteration / producer feedback
v0.1.6 was not visually accepted: screenshot and feedback describe standing robot-dog / small animal silhouette and comical walking, only marginal improvement. Corrected root cause in v0.1.7: near-extended idle stance rather than ~70° knee bend, longer legs/arms, taller pelvis, narrower shoulder/hip/feet, tapered helmet and swept aerials, calmer upper-body and calibrated stride. No flight/combat or movement-stat change. Verify actual build/deploy and phone visuals separately.
Vanguard design reference is Macross flight + Dragonar-1 humanoid, original Japanese real robot. Read art-direction.md and vanguard-spec.md.

## Next gate
Producer explicitly chooses procedural Three.js art as the long-term route for light package and flexibility; do not pivot to external models. Review v0.1.7 silhouette, stance and locomotion at normal and close-up view (not yet user-verified). Next model pass: concept/proportion-first, reusable custom mesh profiles, cohesive armor and helmet, actual rendered multi-view validation, then authored procedural poses, world-space foot planting and blend transitions. See modules/procedural-art.md. Do not claim acceptance from unit tests. Warfield/formation work remains planned.

## Limitations
Two-model transition, current coarse procedural geometry, approximate gait without terrain IK or world-space planted feet, visibility-switched weapons, no formal audio. v0.1.7 build/test step/Pages deploy succeeded (run 48090774485); real-device visual/FPS review outstanding. External models are not a required milestone. This is a docs-only decision update; playable version remains v0.1.7.
