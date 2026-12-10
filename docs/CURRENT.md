# Current handoff — v0.1.71
Updated 2026-12-10. Online https://mastercook777.github.io/skyfront/ ; verify Actions before claiming deployment.

## Latest
Producer accepts v0.1.69 spread-then-track missile animation; requests hold-to-lock/release-to-fire and distinct special-weapon interactions per future chassis. v0.1.70 adds SpecialWeapon lifecycle and source ownership; Vanguard acquires nearest eligible targets sequentially (.20s each, existing 18 range and upgrade capacity). Lock screen reticles, range ring, live count, electronic cues; only completed valid locks fire on release, no-CD Playground, normal match cooldown only on valid salvo. Cancel on interruption/death/reset/modal. F, RMB, touch share rules. Training targets restored explicitly via TARGETS, not silently respawned by salvo. Existing payload/trajectory/damage/AI and independent active skill unchanged. Future sustained magazine/charge weapons not yet implemented. v0.1.70 deployed, 198 unit tests and input browser regressions passed; actual screenshot revealed Playground's legacy world-label hiding also hid reticles. v0.1.71 isolates the lock overlay and adds desktop/mobile visibility assertions. Physical phone feel/audio pending.

## Next spiral
Review lock speed, reticle scale, sound and simultaneous flight/lock on physical phone. Then Combat 2.2 weapon weight/recoil and sound sync; future hero designs define unique weapon interactions.
