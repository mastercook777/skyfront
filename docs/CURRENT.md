# Current handoff — v0.5.347

Updated 2026-12-17. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Bastion melee disengagement · v0.5.347

[Play Vanguard vs Bastion](https://mastercook777.github.io/skyfront/game.html?prepare=1&rival=bastion&rev=347). Producer confirms eight blade kills in v0.5.346 and orders emergency takeoff instead of fatal backpedaling. Bastion reacts to committed blade impact/sustained close pressure (immediate at critical HP), lands at legal ranged distance, avoids AA when possible, and commits to the firing stance during Full Salvo. Normal bash, damage, transformation time and all upgrades unchanged. Fixed-step genuine saber hit leaves 119 HP; one escape and legal landing at 12.9m in 2.10s from contact. Moving-target replan, cooldown, close-range finish, and bounded landing tested. 55 focused tests and TypeScript passed. Physical playtest pending.

## Bastion upgrade pool and Vanguard blade AI · v0.5.344

[Play Bastion vs Vanguard](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&battle=1&camera=battle&rev=344) · [Play Vanguard vs Bastion](https://mastercook777.github.io/skyfront/game.html?prepare=1&rival=bastion&rev=344) · [Balance Lab](https://mastercook777.github.io/skyfront/balance.html?rev=344). Bastion has four initial exclusive passives plus nine shared cards; no baseline weapon changes. Vanguard commits to a legal near-target air landing or running blade approach; normal swap/windup and melee damage remain intact. Report includes rivalVanguardAI rush, landing and strike data. TypeScript and 50 focused tests passed; phone playtest pending.

## Departure audio · v0.5.346

[Launch test](https://mastercook777.github.io/skyfront/hangar.html?departure=1&kick=K1&rev=346). Producer accepted the R04 departure sounds except the first second of launch, which felt like escaping air. Keep those layers fixed. Compare the original, K1 and K2 on pause or after SORTIE. Both candidates await review. No gameplay or default mix changes.

## Hero loss · v0.5.345 · review only

[Vanguard](https://mastercook777.github.io/skyfront/game.html?downReview=1&comms=1&voicePool=r12&battleRadio=c02) · [Bastion](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&downReview=1&comms=1&voicePool=r12&battleRadio=c02). Each button starts a fresh match. Use the shared battlefield hit effects. A small shoulder hit, brief knee sparks and one standard burst replace the special arc and fire treatment. Check the fall and clean debris at match scale or toggle 近看. Future impact upgrades should cover the battlefield together. REDEPLOY still runs for seven seconds. No production promotion. See [combat](modules/combat.md).

## Battle comms · v0.5.337

C02 approved for normal battles and direct match. [Listen](https://mastercook777.github.io/skyfront/radio.html) to all 15 P02 lines. Ash retains the current five battle takes pending any individual pickup decisions. R12 still supplies sortie, results and event metadata. Local build, 35 tests and the 27-file mirror package passed. Phone performance remains unmeasured.

## Battle and Hub

- Keep the approved battlefield, armies, VF-01 R4.3, Command Hub P33, production OP V2 U4.1 and current combat baseline. Vanguard has 150 HP and Bastion has 175 HP. See [combat](modules/combat.md), [hangar](modules/hangar.md) and [opening](modules/opening.md).
- [Bastion motion](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&action=demo&camera=close) · [Vanguard vs Bastion](https://mastercook777.github.io/skyfront/game.html?prepare=1&rival=bastion). Producer approves the V3 cross windup and requests a downward diagonal instead of a horizontal sweep. [V4 motion review](https://mastercook777.github.io/skyfront/bastion.html?action=bash&rev=340): lower the barrels toward both flanks, lean forward and brake low before recovering; 56 focused tests passed. Keep the same timing, damage, AI and Vanguard's close-range advantage. Physical phone review pending.
- [Balance Lab](https://mastercook777.github.io/skyfront/balance.html) and [OP V2 T](https://mastercook777.github.io/skyfront/op-v2t.html) remain independent.

## Independent checks and follow-up

The earlier compact HUD height check, runtime controller/audio/Simulator checks and opening cache test remain separate issues. See the [evidence and run links](history/2026-12-15.md). Investigate them separately from battlefield art. Retain the approved P33 Hub, Astra 07 A2 KEY, R7 escorts and formal opening. VF-02 BASTION remains an opt-in match in the [model lab](modules/vanguard-spec.md). Keep PR #32 paused.
