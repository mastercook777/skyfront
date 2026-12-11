# Current handoff — v0.4.10
Updated 2026-12-10. Online https://mastercook777.github.io/skyfront/ ; verify Actions before claiming deployment.

## Latest
Battle Lab Cleanup: quick start/reset/lineup/training reset/clear; collapsed battle setup, combat, inspection, game settings, overlays, tuning, archive. Playground-only debug hidden in live battle, original controls retained. Stable IDs and updated browser tests; native disclosure, existing logical scroll. No balance or main HUD changes. CI/physical acceptance pending. Next battle HUD 2.0.

Previous: Army Silhouettes: all eight roles reauthored, reference-first, distinctive functional chassis and palette; new loft geometry, retained rig names, size-aware soft spacing/spawn and cargo/health anchors. No stats or tactical rule edits. Center-point navigation retained (full swept hull collision not implemented). LAB two-row lineup and dedicated render review. CI/physical visual acceptance pending. Next HUD 2.0, then free deck.

Previous: Heavy Armor: HTK 180/8s/170 HP/2.4 speed/11 range/22 damage per 1.45s (two barrels), independent guided AA 10/2.2s range 10. Mirrored armor formations/counters/logistics, airlift and repair, no capture. Default INF/HTK/HEL/RKT/REP; extra mixed armor preset, previous four retained. Eight roles now available in LAB; economy/HQ/airlift bonuses unchanged. CI and physical playtest pending. Next free five-of-eight deck selection, then per-role telemetry and balance.

Previous: Rocket Infantry: RKT 65/3s/30HP/4.5 speed/9 range/9 damage per 1.2s; 1.65× armor and 1.6× air, no capture, transportable, shared barracks stock/dispatch, support formation, original shoulder rocket art/smoke. Both teams prioritize air then armor. Default INF/TNK/HEL/RKT/REP, classic and previous air plus dual-AA presets in LAB. Economy/airlift/HQ and existing card stats frozen. CI/physical playtest pending. Next heavy tank, then free deck selection; defer airlift grouping until roster evaluation.

Previous: Mobile Air Support: helicopters now seek armor and contested/frontline ground threats across lanes; nearby AA prioritized when dangerous. Small retarget margin. Actual range remains 12; maintain 10.7–11.5 band, back off when rushed. HQ secondary to field support; require owned post plus real forward ground attacker, or all three posts controlled. No specific ground card required. Existing costs, damage, ground AI, airlift and economy unchanged. Automated checks and playtest pending.

Previous: Rollback: producer rejected tank-specific siege and requested restoring v0.4.3 before analyzing airlift and formation cohesion. All gameplay, tests and modules restored from v0.4.3; version and changelog only differ. No gameplay buffs. Historical AIRLIFT SUPPORT counts actual paid dispatches assigned to an active airlift plan, not arrivals or causal impact. Next evaluate signal persistence, formation arrivals, escort asymmetry and card-independent capabilities. Verify CI/Pages.

Baseline: Breakthrough: producer won with 700/223 post-seconds, 228/0 HQ damage (91 helicopter, 137 ground), but no HQ destruction. Mirrored local ground HQ relief, identical ground turret targeting and reduced defense envelope 15m/8/1s, distinct assault approaches and retained committed assault. Air units no longer generate ground pressure. Existing economy, cards, flight gun, air HQ defense, timer unchanged. Test and verify via CI; human playtest pending.

Previous: Pursuit Assist: producer reports intermittent pursuit cannon and HQ damage 141/433 despite similar army/control stats. Both heroes now acquire within 14m/150°, retain living target within 16m/176°, never rear fire; update tracking during cooldown. Damage/cadence unchanged. Result reports actual HQ damage by hero, ground and helicopter for both sides. No score or army balance changes pending diagnostic playtest.

Previous: Air Siege & Readability: producer found helicopters stranded at fixed road endpoints and aircraft fire/air unit readability weak. Secured fronts converge on HQ with guided missiles (13 damage); local ground targets first, HQ limited independent AA vs helicopters. Paired cannon traces/flash and actual mount offsets, one damage event unchanged; 16% larger HEL visual envelope, rotor disc, team paint, HP and minimap triangle. LAB air target. Default INF/TNK/HEL/AA/REP, classic optional, no extra combat controls. Existing ground stats unchanged; First gameplay commit built and Pages verified v0.4.1; HQ damage and paired shot regression passed. Follow-up fixes test spawn fixture and covers HQ AA; mobile HUD visual review required a dedicated HEL SVG rather than the five-role sprite sheet assumption. Physical playtest pending.

## Accepted baselines
v0.3.1 action-led dispatch and airlift support; no manual lane buttons. Vanguard flight/stance/rig, Enhanced transform audio, armed gait/melee and B/C blade resonance retained.

## Next spiral
Prioritize airlift-driven reinforcement cohesion and investigate rival escort vs player dispersal; verify with outcome/arrival metrics before balance changes. Validate air-vs-ground readability, relative AA strength and opening economy. Add rocket infantry (65 credits), then heavy tank (180 credits); maintain five slots. Second map/mech after combat validation. Deferred production title/tutorial/build/sortie/BGM/character radio remain gated.
