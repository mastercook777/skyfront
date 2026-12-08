# Current handoff — v0.1.9
Updated 2026-12-08. Online https://mastercook777.github.io/skyfront/ ; main playable branch. Verify latest Actions before claiming deploy.

## Playable
Default Playground (free flight, transform, targets, salvo, auto melee, LAB close-up); START BATTLE fresh 1v1. Existing economy, decks, logistics and match rules unchanged.

## Latest iteration
Producer screenshot v0.1.8: further improvement, walking more natural but arm swing still mechanical, torso not transferring weight enough, head still needs refinement, stance looks like punishment parade. Producer prioritizes posture/animation fundamentals over polygon count. v0.1.9 introduces stance.ts: wider staggered asymmetric ready pose, corrected outward arm roll, open chest, slight contrapposto, blended hip/chest counter-rotation and lateral weight transfer, delayed shoulder/elbow/wrist swing; smaller helmet and jaw. Existing distance-driven stride and simulation unchanged. Actual visuals not reviewed yet. Previous v0.1.8 CI status to check independently; latest CI must be verified.
Long-term procedural Three.js, Macross flight + Dragonar-1 humanoid, no imported models. Read vanguard-spec.md and procedural-art.md.

## Next gate
Review idle from front/three-quarter and normal camera, slow walk/full stick, stopping/turning, attacks. Pose tests are analytic, not visual proof. Next implement world-space foot planting and better braking/turn/attack blends; refine helmet if needed, then continuous transformation and warfield art/army scale. No new gameplay systems until approved.

## Limitations
Procedural current rig, two-model transition, approximate foot contact and arm animation, visibility-switched weapons, no formal audio or phone visual/performance sign-off.
