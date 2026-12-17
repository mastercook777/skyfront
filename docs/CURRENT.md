# Current handoff — v0.5.342

Updated 2026-12-17. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Vanguard SFX Lab · v0.5.341

[Phone](https://mastercook777.github.io/skyfront/sfx-lab/index.html?rev=341#W2) · [3D](https://mastercook777.github.io/skyfront/hangar.html?departure=1&fold=W2&rev=341). Producer likes F2 articulation but hears a toy. Preserve the timing reference. Compare W1 and W2 by ear against F2. Battle timing buttons use the same source parts for separate direction and Quick Launch edits. Audio-only battle previews. No production promotion. 36 focused tests passed.

## Hero loss · v0.5.342 · review only

[Vanguard](https://mastercook777.github.io/skyfront/game.html?downReview=1&comms=1&voicePool=r12&battleRadio=c02) · [Bastion](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&downReview=1&comms=1&voicePool=r12&battleRadio=c02). Each button starts a fresh match. Ground loss now kneels in place with arcing before separation. Flight retains its path. Check the heat-darkened panels and embers at match scale or toggle 近看 for a closer look. REDEPLOY still runs for seven seconds. No production promotion. See [combat](modules/combat.md).

## Battle comms · v0.5.337

C02 approved for normal battles and direct match. [Listen](https://mastercook777.github.io/skyfront/radio.html) to all 15 P02 lines. Ash retains the current five battle takes pending any individual pickup decisions. R12 still supplies sortie, results and event metadata. Local build, 35 tests and the 27-file mirror package passed. Phone performance remains unmeasured.

## Battle and Hub

- Keep the approved battlefield, armies, VF-01 R4.3, Command Hub P33, production OP V2 U4.1 and current combat baseline. Vanguard has 150 HP and Bastion has 175 HP. See [combat](modules/combat.md), [hangar](modules/hangar.md) and [opening](modules/opening.md).
- [Bastion motion](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&action=demo&camera=close) · [Vanguard vs Bastion](https://mastercook777.github.io/skyfront/game.html?prepare=1&rival=bastion). Producer approves the V3 cross windup and requests a downward diagonal instead of a horizontal sweep. [V4 motion review](https://mastercook777.github.io/skyfront/bastion.html?action=bash&rev=340): lower the barrels toward both flanks, lean forward and brake low before recovering; 56 focused tests passed. Keep the same timing, damage, AI and Vanguard's close-range advantage. Physical phone review pending.
- [Balance Lab](https://mastercook777.github.io/skyfront/balance.html) and [OP V2 T](https://mastercook777.github.io/skyfront/op-v2t.html) remain independent.

## Independent checks and follow-up

The earlier compact HUD height check, runtime controller/audio/Simulator checks and opening cache test remain separate issues. See the [evidence and run links](history/2026-12-15.md). Investigate them separately from battlefield art. Retain the approved P33 Hub, Astra 07 A2 KEY, R7 escorts and formal opening. VF-02 BASTION remains an opt-in match in the [model lab](modules/vanguard-spec.md). Keep PR #32 paused.
