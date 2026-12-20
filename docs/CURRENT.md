# Current handoff — v0.5.415

Updated 2026-12-20. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Campaign PV · English V1.0 / Voice Lab, 2026-12-20

[Record](https://mastercook777.github.io/skyfront/campaign-pv.html) · [Codex brief](briefs/campaign-pv.md). Seven acts, 28 shots, 165 s provisional. [English script](narrative/PV-EN.md) and [Ash comparison](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R1-ASH) cover script review and casting. Compare the nine clean takes with the young pilot before choosing a voice. Build, 927 unit tests and 20 desktop/mobile board and lab checks passed locally. No runtime changes. Lifeline still uses its own 11-beat chart. The film and Studio are not implemented in this handoff.

## Lifeline · public validation of b030b9d, 2026-12-20

[Public candidate](https://mastercook777.github.io/skyfront/?preview=lifeline) · [deployment](https://github.com/mastercook777/skyfront/actions/runs/50570886608) · [mirror](https://github.com/mastercook777/skyfront/actions/runs/50570886726). Production gameplay remains opt-in. A fresh public Chrome profile selected Campaign, watched the chart and launch, flew via HUD-guided keyboard controls and delivered three infantry, then replaced the lost guard at 103 HP. Seven assaults, four delivered, 42 kills, 166.02 s in field. The convoy and first report led to Wayfarer, +1 RP, Heavy Armor purchase, 175 HP live SIM, return to Hangar and reload with 0 RP, the same equipment and one result. Local 278.6 s H.264/AAC capture through SIM return and separate resume screenshot. No video committed.

Windows Chrome, RTX 2070 SUPER, 1280×720. Cold navigation to Campaign input 19.4 s, chart + launch 70.4 s, warm reload through Campaign to Hub 9.5 s. Frame intervals P50/P95 17.9/18.0 ms (9277 samples), F0 both frames at volume 85, reference and directed, 17.7–17.9/18.0–18.1 ms. Public touch emulation, four recovery cases and two Hub audio cases passed. No physical iPhone or handheld. Experienced input beat the first-player timing goal. Original SIM airlift course reproducibly stays at 2/4 on both 6e89077 and b030b9d in this browser. [First CI run](https://github.com/mastercook777/skyfront/actions/runs/50570886622) passed F0 and recovery but observed a frozen transformation on reinforcement. The test now waits for the squad landing or a final outcome before sending another command. All reward and equipment assertions remain in force.

## Lifeline · reinforcement HUD

On [8e05205](https://github.com/mastercook777/skyfront/commit/8e05205) the public fresh run reached the seventh assault. At 70 HP the repair prompt hid loaded cargo and drop instructions. Keep logistics ahead of repair throughout the relief flight. Added a priority regression and checked the drop prompt before releasing the second lift. Build and 927 unit tests passed. In a separate local flight AA reduced the pilot to 0 HP. The countdown returned Vanguard west at 150 HP with all four hostiles still present. The 414 online touch run passed portrait rotation, simultaneous movement and missiles, checkpoint return and isolated reset. Pages and the CNB mirror both passed. [Browser evidence and reruns](https://github.com/mastercook777/skyfront/actions/workflows/campaign-f0-review.yml).

## Lifeline · independent review, 2026-12-20

[Play](https://mastercook777.github.io/skyfront/?preview=lifeline) · [reset](https://mastercook777.github.io/skyfront/workspace.html#campaign) · [record](https://mastercook777.github.io/skyfront/campaign-development.html#record). Ordinary entry unchanged. New route from Title to chart, launch, Red Span, report and Wayfarer. Separate persistent profile, one RP, optional refit and SIM. Phase restarts rebuild authored forces. Historical flights never write progression.

Local Windows Chrome keyboard run from zero, 2:46 field time, six infantry delivered over two trips, 42 enemies, Heavy Armor 175 HP in SIM and reload. Faster than the 6–8 min first-time tuning goal. Build, 926 tests, F0 both frames and simulated 844×390 two-finger/rotation passed. Fixed blocked east spawn, convoy parking, first engagement damage and armor-only blockades. Actual field loss/retry, rejected drops, simulated controller entry and quota recovery passed. See [media intake](modules/lifeline-cues.md). Nine desktop regressions including single audio context and both legacy battle routes passed. Public first clear, physical controls, art/pacing acceptance and final media are separate gates.

## Title navigation · 2026-12-20

Producer removes the top-level Database; the existing unit references remain in Hangar and army loadouts. Normal Title: Start Game, Replay OP, Options. Campaign review: Campaign, Free Play, Replay OP, Options. No change to entry promotion or locked art.

## Campaign preparation · 2026-12-20

[Title / preparation review](https://mastercook777.github.io/skyfront/?preview=campaign): independent Campaign/Free Play entry, Wayfarer briefing, isolated persistent review profile, R&D/refit, lineup, snapshot confirmation and real SIM test returning to Campaign. Approved design in [contract](modules/campaign.md); review profile starts with sample 3 RP, distinct from canonical new-game data. No Lifeline battle, story reward, actual sortie or production menu promotion. F0/F1 mission-quality gates remain. Local build and 918 unit tests passed; CI desktop preparation E2E and Pages release passed. Online Chrome verified 3→1 RP, armor/reload snapshot HP 175 and interval 4s, back to Campaign Hangar with same two modules; no story reward. Existing 844×390 army HUD assertion reproduces prior 03bac85 failure; Hub music desktop timeout rerun. Real phone, gamepad and final UI pending.

## Narrative planning · 2026-12-19

[Story bible](narrative/README.md) established with the approved two-era Campaign direction, three factions and the prewar map reference. 072 owns the existing winged insignia; AF-01/02 are the approved lore designations. Legacy VF runtime labels remain pending a separate safe migration. Documentation only; gameplay version unchanged. [Campaign development record](https://mastercook777.github.io/skyfront/campaign-development.html) and [engineering/production contract](modules/campaign.md) define F0–F5; F0 shared encounter/Lab is the first review candidate. Shared combat is a quality floor, not a camera lock: Campaign may author mission/phase camera framing, HUD composition, pacing and directed shots with safe player-control handoff. Campaign art-quality floor v0.1 is provisional and rolling: F0 capture actual current visual references, polished in-engine slice before full map, real-view/device review, raise floor on accepted improvements; no blanket retroactive rebuild. [Lifeline](narrative/LIFELINE.md) is a dedicated non-symmetric map candidate, not Frontline. F0 initial shared-runtime encounter now has its own [Vanguard Lab](https://mastercook777.github.io/skyfront/campaign-lab.html?frame=vanguard) / [Bastion Lab](https://mastercook777.github.io/skyfront/campaign-lab.html?frame=bastion) (seed 72001, reference/director camera, 13 real checkpoints). Production menu unchanged; no Lifeline map or mission director. Voice and 2D intake added to the existing contract; reuse approved voice/cast and existing labs. F0 remains in review until evidence and producer acceptance; see the development record.

## Battle music loop audition

[Loop Lab](https://mastercook777.github.io/skyfront/battle-music.html): original vs A/A+/B sample-accurate seams for both battle tracks. The producer liked A but noticed the level drop; A+ adds +2 dB at the incoming seam with a four-bar smooth release. Producer noticed a brief dip just before Breakwater A+ wraps; 397 compensates only that 405 ms overlap with equal-power weights. See [loop contract](modules/battle-music.md). The harbor now uses the approved A+ seam from catapult release through combat.

## Breakwater · 2v2

**410 · Both maps in Operation.** [Main game](https://mastercook777.github.io/skyfront/) opens on Frontline. Switch to [Breakwater](https://mastercook777.github.io/skyfront/?preview=breakwater) with either arrow, choose Commander or Pilot and confirm a separate lineup with at least one capture unit. AI and combat values remain frozen at 406. Both AI matches pause during manual upgrade selection. Chrome checks covered closing and choosing, flight-deck recovery after failed downloads and a guided helicopter launch. Check repeated sorties and background recovery on physical iOS Safari.

Independent lab · [Commander](https://mastercook777.github.io/skyfront/breakwater.html?role=commander) · [Pilot](https://mastercook777.github.io/skyfront/breakwater.html?role=pilot). [Mode contract and balance evidence](modules/breakwater.md). Versions 386–388 improved the harbor, restored locked landscape and two-thumb transformation, and corrected landing feedback.

**406 · coordinated attacks.** The commander reinforces a pressured pilot and screens the last approach. Check four linked stations, forward pickups and the final 18 seconds. The 64 local two-attacker fixtures passed, including hits from the wing. Check the difference in automated and human results. [Evidence](history/breakwater-playtests.md) and [workflow](https://mastercook777.github.io/skyfront/map-development.html#breakwater). Check increased HQ raids and late stalemates with a human. Physical phone and hardware gamepad checks remain open. Keep the approved A Take 1 lab soundtrack and production combat presentation.

## Field airlift and Last Stand

[Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1&rev=383). Both sides dispatch paid completions immediately and LOAD only field units. The rival collects moving trios. A pressured HQ can group a short defensive wave. SIM airlift starts with real troops. See [army](modules/army.md) and [match AI](modules/match-ai.md).

Review squads, transfers, freshDrop and lastStand in copied reports. Nine two-minute automated field scenarios (stationary blue pilot) produced 13 rival squads in eight scenarios. This checks activation, not human difficulty. Human review should assess regroup timing and whether siege deliveries leave enough time to respond.

## Last Stand HUD
Rally shows actual held defenders in three compact slots; counterattack uses a distinct amber release notice. Friendly HQ warning breathes red around its segmented meter and cap. No AI, dispatch or balance changes. Focused HUD state coverage added; full-device visual acceptance pending.

## Last Stand radio · v0.5.389
Producer accepts P02-R8-LAST-STAND A/A (`op.rally.r8a`, `op.charge.r8a`). Exact radio files replace old R04-B recordings; event behavior and decoded-buffer mouth timing are unchanged. New request version prevents stale audio. Both frames share Rose. The voice lab's immutable alternatives remain unapproved. Verify the two radio hashes in build/online checks; producer has accepted audio, in-match retest pending.
