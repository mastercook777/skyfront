# Current handoff — v0.1.5
Updated 2026-12-08. Online https://mastercook777.github.io/skyfront/ ; main playable branch. Verify latest Actions before claiming deploy.

## Current playable scope
Default Playground: unlimited free flight, transform, stationary targets, repeatable salvo, minimal HUD, LAB. START BATTLE resets practice and starts complete 1v1. v0.1.4 added closer practice camera, procedural Vanguard redesign/folding wing/nose, initial instanced ground detail. Both heroes now auto melee grounded nearby enemies with a blade (v0.1.5), no additional button.

## Latest iteration / producer direction
Producer explicitly approved Japanese real robot: Gundam, Macross, Metal Armor Dragonar, Full Metal Panic, not Transformers. Read modules/art-direction.md before visual tasks. Keep military credibility and mecha romance, including close combat. Melee prototype uses shared profile, 3.8m initiation, 4.25m hit tolerance, 34 damage, 0.23s windup, 0.72s cycle, range recheck and no forced movement; blade/swing/arc/sparks. Future melee-specialized chassis welcome; not yet implemented. No broader art rewrite in this patch.
Previous v0.1.4 build/test/deploy succeeded (run 48080126319); verify latest commit for v0.1.5. No device visual check yet.

## Next priorities
Test blade in Playground and match; tune reach/attack responsiveness and impact feel. Then follow real-robot reference guide for original signature aircraft/mech (coherent rig, silhouettes, visible engineering) and larger-feeling military warfield (distinct bases/posts, combined-arms formations, atmosphere/audio). Do not add unrelated systems. Missile salvo is a validated visual direction from producer feedback.
## Limitations
Two-model transformation, procedural art, limited AI, no formal audio/GLB assets, real-device FPS and combat balance unverified. Melee profile provisional; no new roster, cards or combos. 
