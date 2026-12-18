# Current handoff — v0.5.404

Updated 2026-12-18. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Battle music loop audition

[Loop Lab](https://mastercook777.github.io/skyfront/battle-music.html): original vs A/A+/B sample-accurate seams for both battle tracks. The producer liked A but noticed the level drop; A+ adds +2 dB at the incoming seam with a four-bar smooth release. Producer noticed a brief dip just before Breakwater A+ wraps; 397 compensates only that 405 ms overlap with equal-power weights. See [loop contract](modules/battle-music.md). Current battle playback unchanged pending producer audition. No new music downloads.

## Breakwater · 2v2

Lab only. [Commander](https://mastercook777.github.io/skyfront/breakwater.html?role=commander) · [Pilot](https://mastercook777.github.io/skyfront/breakwater.html?role=pilot). [Mode contract and balance evidence](modules/breakwater.md). Versions 386–388 improved the harbor, restored locked landscape and two-thumb transformation, and corrected landing feedback. Keep the main menu unchanged.

**404 · HQ defense.** Test both diagonal approaches. A ground column draws the second pilot already near home and transports can deploy before touching down. Keep checking late returns from distant attacks separately.

**403 · weapon origins.** Hold B while both bridge approaches fight. Offscreen cannons and repair beams now use the recorded shot coordinates. Check again after panning away from a visible battle.

**402 · wing tactics.** Check both roles in the lab. Cover opposite approaches, reinforce a contested B, form a squad, raid the enemy HQ and counter a drop. The production bay now shows squad eligibility, duration and used members. Automated mirrored-side behavior and player-facing checks are distinct. See the [tactics sample](modules/breakwater.md#402-checks).

**401 · combat visibility.** Player health uses the production projection. B occupies the middle of the four post indicators. Navigation shares the economy row with credits and cargo, switching to wing status on the tactical map. Recheck a contested B, overlapping pilots, Commander lane choice and return from overview. No changes to 1v1.

**400 · touch viewport.** Check zoom, pan, toolbar resize and recovery in both roles. Keep the 1.4 render density cap and standard 1v1 HUD. Playwright covers simulated viewport changes. Hardware Safari confirmation remains open.

**399 · first input.** Prepaint the inert battle HUD at launch. Verify immediate skip in a fresh browser session and compare first movement with sustained flight.

**398 · ground motion and gun feedback.** Breakwater now uses the production pilot step, retreat controller and interpolated position. Test backpedaling, lateral fire, crowded muzzle effects and a slow frame with both rigs. [Checks and control ownership](modules/breakwater.md#398-checks). Preserve the music audition and main menu.

**394 · edge framing and combat input.** Follow the local frame through the harbor perimeter, keep deck labels off its body and use the aircraft shadow alone for positioning. Match the first map’s player speed through transformation. Ignore Bastion aim until a new valid ground press. Hide squad rings with their unit roots. Chrome checks include all four service pads, both HQs, flight boundaries, loaded flight and offscreen squad re-entry. See the [map checklist](https://mastercook777.github.io/skyfront/map-development.html#breakwater).

**393 · approved soundtrack.** Operation Breakwater A Take 1 replaces the temporary 1v1 track in the lab. Both roles use the exact local MP3; live handoff begins at zero; radio ducking, loop, pause, resume and per-round restart remain. Personal non-monetized lab use only; commercial release rights not acquired. The browser lifecycle spec covers both the live handoff and replay.

**392 · LV-03 and harbor flight.** Both maps use the same 5 m cruise and roof clearance function. Check the moving octagonal island, four ramp approaches, carried unit visibility, health restoration and ground projection. Both roles can pick up and drop troops. Commander owns production and the five-second route choice. Pilot sees the AI Commander's selection. Test B lift, shuttle, armor collision, retracting stations and cargo on both lanes. Match camera, air targets, HQ and repair truck rules against production. See [current checks](modules/breakwater.md#392-checks).

**390 · shared combat presentation.** Both frames use production BattleAudio, BattleFX, lock or sector controls, weapon sockets, gait, melee, crash and respawn, and battle radio. Keep v389 Last Stand takes. Southern towers, cables and the paired cutaway are in span.ts. [Published workflow](https://mastercook777.github.io/skyfront/map-development.html) and [verification record](modules/breakwater.md#presentation-review). Desktop Chrome action comparisons, paired seeded battles, touch emulation and four-pilot fixtures are developer evidence. Physical mobile, hardware gamepad and player balance review remain open. Avoid promoting the lab to the menu.

## Field airlift and Last Stand

[Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1&rev=383). Both sides dispatch paid completions immediately and LOAD only field units. The rival collects moving trios. A pressured HQ can group a short defensive wave. SIM airlift starts with real troops. See [army](modules/army.md) and [match AI](modules/match-ai.md).

Review squads, transfers, freshDrop and lastStand in copied reports. Nine two-minute automated field scenarios (stationary blue pilot) produced 13 rival squads in eight scenarios. This checks activation, not human difficulty. Human review should assess regroup timing and whether siege deliveries leave enough time to respond.

## Last Stand HUD
Rally shows actual held defenders in three compact slots; counterattack uses a distinct amber release notice. Friendly HQ warning breathes red around its segmented meter and cap. No AI, dispatch or balance changes. Focused HUD state coverage added; full-device visual acceptance pending.

## Last Stand radio · v0.5.389
Producer accepts P02-R8-LAST-STAND A/A (`op.rally.r8a`, `op.charge.r8a`). Exact radio files replace old R04-B recordings; event behavior and decoded-buffer mouth timing are unchanged. New request version prevents stale audio. Both frames share Rose. The voice lab's immutable alternatives remain unapproved. Verify the two radio hashes in build/online checks; producer has accepted audio, in-match retest pending.
