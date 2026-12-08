# Current handoff — v0.1.3
Updated 2026-12-08. Online: https://mastercook777.github.io/skyfront/ . Main is the playable branch; inspect latest commit/Actions for actual deploy state.

## What is playable
Complete 1v1 vs orange rival, two HQs, three specialized outposts, dual decks, independent auto production/dispatch, shared stock and manual airlift, hero respawn, minimap/alerts, end stats, landscape mobile HUD. See module docs only as needed.

## Latest iteration
Missile Storm: 3 targets × 3 staggered curved missiles, target reticles, trails and impact damage; other weapon projectiles, effects, upgrade feedback, symmetric escalation. Same salvo damage and cooldown; ordinary shots still resolve damage at fire time. Pierce now applies to tanks only. Lab test salvo requires nearby targets; spawn first. Values and visuals provisional. Initial v0.1.3 implementation c46ea93: build, unit-test step and Pages deploy succeeded ([run 48073434920](https://github.com/mastercook777/skyfront/actions/runs/48073434920)). Follow-up adjusts launch position for moving heroes; verify latest HEAD Actions before claiming its deployment. No iPhone device test performed in this session.

## Producer evidence / priority
Two enjoyable matches reported (~3 min and 4:52). Second victory: 22 auto +26 airlift, 7 captures/6 losses, HQ 765/0, level 6. Player felt mostly firefighting, weak growth and battle payoff. Keep core systems stable; next playtest assess missile spectacle, upgrade feedback, larger late army, whether player feels initiative rather than reactive defense. Then refine combat scale/formation/AI and audio before adding features. See dated history for details.

## Known limitations
Procedural art, limited AI tactics, no formation control or full sound, no verified real-device FPS. Some upgrades visual-only feedback enhancements, not redesign. Safari arbitrary element fullscreen unsupported on some devices. Manual browser tests not release gate. No multiplayer or meta progression. Do not treat single-match feedback as proof of balance.
