# Current handoff — v0.5.409

Updated 2026-12-19. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Battle music loop audition

[Loop Lab](https://mastercook777.github.io/skyfront/battle-music.html): original vs A/A+/B sample-accurate seams for both battle tracks. The producer liked A but noticed the level drop; A+ adds +2 dB at the incoming seam with a four-bar smooth release. Producer noticed a brief dip just before Breakwater A+ wraps; 397 compensates only that 405 ms overlap with equal-power weights. See [loop contract](modules/battle-music.md). The harbor now uses the approved A+ seam from catapult release through combat.

## Breakwater · 2v2

**409 · Operation preview.** [Title and both maps](https://mastercook777.github.io/skyfront/?preview=operations) · [Breakwater in the Hub](https://mastercook777.github.io/skyfront/?preview=breakwater). Check A1+ across the cloud cut, the apron after both aircraft leave, and Bastion port flashes and trails during mass fire. Switch maps with the arrows. Both roles use a separate five-unit lineup with at least one capture unit. The preview uses the approved A1+ loop. Keep the 406 AI and balance frozen. The default root stays on 1v1 pending review. Chrome verified matched gain across entry, a clean apron and 24 Full Salvo trails. Check physical iOS Safari audio, WebGL recovery and repeated sorties before opening the selector to everyone.

Independent lab · [Commander](https://mastercook777.github.io/skyfront/breakwater.html?role=commander) · [Pilot](https://mastercook777.github.io/skyfront/breakwater.html?role=pilot). [Mode contract and balance evidence](modules/breakwater.md). Versions 386–388 improved the harbor, restored locked landscape and two-thumb transformation, and corrected landing feedback. Keep the main menu unchanged.

**406 · coordinated attacks.** The commander reinforces a pressured pilot and screens the last approach. Check four linked stations, forward pickups and the final 18 seconds. The 64 local two-attacker fixtures passed, including hits from the wing. Check the difference in automated and human results. [Evidence](history/breakwater-playtests.md) and [workflow](https://mastercook777.github.io/skyfront/map-development.html#breakwater). Check increased HQ raids and late stalemates with a human. Physical phone and hardware gamepad checks remain open. Keep the approved A Take 1 lab soundtrack and production combat presentation.

## Field airlift and Last Stand

[Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1&rev=383). Both sides dispatch paid completions immediately and LOAD only field units. The rival collects moving trios. A pressured HQ can group a short defensive wave. SIM airlift starts with real troops. See [army](modules/army.md) and [match AI](modules/match-ai.md).

Review squads, transfers, freshDrop and lastStand in copied reports. Nine two-minute automated field scenarios (stationary blue pilot) produced 13 rival squads in eight scenarios. This checks activation, not human difficulty. Human review should assess regroup timing and whether siege deliveries leave enough time to respond.

## Last Stand HUD
Rally shows actual held defenders in three compact slots; counterattack uses a distinct amber release notice. Friendly HQ warning breathes red around its segmented meter and cap. No AI, dispatch or balance changes. Focused HUD state coverage added; full-device visual acceptance pending.

## Last Stand radio · v0.5.389
Producer accepts P02-R8-LAST-STAND A/A (`op.rally.r8a`, `op.charge.r8a`). Exact radio files replace old R04-B recordings; event behavior and decoded-buffer mouth timing are unchanged. New request version prevents stale audio. Both frames share Rose. The voice lab's immutable alternatives remain unapproved. Verify the two radio hashes in build/online checks; producer has accepted audio, in-match retest pending.
