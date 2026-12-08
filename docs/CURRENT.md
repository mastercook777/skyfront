# Current handoff — v0.1.10
Updated 2026-12-08. Online https://mastercook777.github.io/skyfront/ ; main playable branch. Verify latest Actions before claiming deploy.
## Playable
Default Playground (flight, transform, targets, salvo, auto melee, LAB close-up); START BATTLE fresh 1v1. Rules/decks/logistics unchanged.
## Latest
Producer accepted v0.1.9 head ratio, stance and agility, reported same-side arm/leg movement. v0.1.10 uses actual foot trajectory for opposite swing, refinements to face vents/jaw/forehead, rifle aiming/support-arm IK and shot-cooldown recoil, actual muzzle origin for both heroes, twin barrel, melee key poses synchronized to .23s hit and corrected slash arc. Damage, speed, cooldowns unchanged. Pure procedural Three.js. CI/device checks separate.
## Next gate
Phone review: idle/walk/run contralateral motion, target fire and recoil, blade contact/arc, close-up head. Check left hand grip and clipping, moving fire and turn blends. Then improve weapon stow transitions, planted feet, single-rig transform; warfield landmarks and formations. No external model dependency.
## Limits
Approximate contact, rigid arm IK limited by reach, weapon visibility swaps, two-model transform, no formal audio. Actual visual result unverified until playtest.
