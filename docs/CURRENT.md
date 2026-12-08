# Current handoff — v0.1.12
Updated 2026-12-09. Online https://mastercook777.github.io/skyfront/ ; verify latest main Actions before claiming deploy.
## Playable
Default Playground (flight, transform, targets, salvo, auto melee, LAB close-up); START BATTLE fresh 1v1. Rules/decks/logistics unchanged.
## Latest
Producer v0.1.11: visual improvement; calf propulsion geometry acceptable, single-hand rifle pose still stiff, mech exhaust direction looks too horizontal. New explicit direction: ordinary ground walk/run (including full stick) uses legs only, no propulsion FX. v0.1.12 disables backpack and calf flames in shared mech pose; preserves hardware, gait, flight thrust, all stats. Future Booster/Dash upgrade may give a real short burst with aligned exhaust and dedicated animation; not implemented. See locomotion.md and vanguard-spec.md. Original procedural Three.js.
## Next gate
Review unpowered running and rifle stance. Research actual gameplay poses (GBO2, Gundam Breaker 4, Extreme VS, AC6, Daemon X Machina); refine relaxed single-hand aim, recoil and movement transitions. Future optional Booster must be separate from base run, with direction, timing, collision and one-active-slot implications reviewed before implementation. Then foot planting, continuous transform, warfield landmarks/formations. 
## Limits
No real dash, true single rig, physical weapon draw, dual-gun/shield models or audio. Device visual acceptance and latest CI separate.
