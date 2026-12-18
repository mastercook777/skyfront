# Current handoff — v0.5.380

Updated 2026-12-18. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Rival squad delivery · v0.5.380

[Airlift](https://mastercook777.github.io/skyfront/game.html?prepare=1&aiStyle=airlift&aiSeed=464446245&rev=380) · [Escort](https://mastercook777.github.io/skyfront/game.html?prepare=1&aiStyle=escort&aiSeed=464446245&rev=380) · [Intercept](https://mastercook777.github.io/skyfront/game.html?prepare=1&aiStyle=intercept&aiSeed=464446245&rev=380). These are normal matches. The parameters select the planner, leaving decks and battle outcomes live. Check orange ground rings and squads.orange in the copied report. The pilot can now collect a paid trio after the first three dispatches. Review how the time spent collecting troops affects pressure on the front.

Local checks passed (820 tests and production build). Across 15 paired simulated scenarios, the old rival activated zero squads and the new rival activated 35. Each simulation stopped at match end or 120 seconds, with automated ground armies and a stationary blue pilot. This measures use, not balance or player acceptance.

## Squad rings and escort gait · v0.5.379

[Both squads](https://mastercook777.github.io/skyfront/game.html?squadReview=duel&rev=379) · [Play](https://mastercook777.github.io/skyfront/game.html?prepare=1&rev=379). Tap DROP in the demo to compare the blue and scripted orange squads. Check the translucent rings on the bridge and in shadows. The rival Vanguard now lifts its feet further and compensates for pelvis movement while walking. Straight escort tests measure both soles at three speeds. Human review of turns, combat transitions and readability is pending.

## Field movement and squad visibility · v0.5.378

[Play](https://mastercook777.github.io/skyfront/game.html?prepare=1&rev=378) · [Both squads](https://mastercook777.github.io/skyfront/game.html?squadReview=duel&rev=378). The isolated demo starts with a scripted orange drop on B and blue cargo ready for DROP. Check color contrast on the bridge, the enemy pilot's short approach and its transition into combat. Normal opponent loading policy is unchanged. Rocket infantry on held lanes can no longer trail their own position. Both frames follow moving targets continuously at close range. Human playtest pending.

## Tactical squads · v0.5.377

[Play](https://mastercook777.github.io/skyfront/game.html?prepare=1&rev=377) · [Four slots](https://mastercook777.github.io/skyfront/game.html?squadReview=four&rev=377) · [Armor](https://mastercook777.github.io/skyfront/game.html?squadReview=armor&rev=377) · [Combined](https://mastercook777.github.io/skyfront/game.html?squadReview=combined&rev=377)

Use normal LOAD and DROP. Optional review links start with cargo aboard and mark reports as samples. See [army](modules/army.md) for the 15-second effects and fourth-slot priority. Thirty controlled 12-second trials covered five loads on all three lanes with and without effects. In human play, check slot legibility and the strength of fire support. Baseline balance is provisional.

## Rival field strategy · v0.5.376

[Random opening](https://mastercook777.github.io/skyfront/game.html?prepare=1&rev=376) · [Airlift](https://mastercook777.github.io/skyfront/game.html?prepare=1&aiStyle=airlift&aiSeed=16&rev=376) · [Escort](https://mastercook777.github.io/skyfront/game.html?prepare=1&aiStyle=escort&aiSeed=20261218&rev=376) · [Intercept](https://mastercook777.github.io/skyfront/game.html?prepare=1&aiStyle=intercept&aiSeed=20261218&rev=376)

The rival pilot coordinates with the first paid wave and reassesses lanes and opposing formations in midgame. The copied report now includes the opening, dispatches, first landing and decisions. See [match AI](modules/match-ai.md). No map, economy, combat stat, repair or respawn changes. Local build and 787 tests passed. Human playtest next. Check whether different openings demand different responses and whether the rival can disrupt a heavy tank and repair push before it reaches HQ.

## Production rematch · v0.5.375

[Play](https://mastercook777.github.io/skyfront/). REMATCH now automatically starts the current flight-deck departure with the same pilot and both actual army lineups. The opponent preference, linked music, SKIP and fresh-clock handoff are preserved. Direct legacy review routes are unchanged. Build and all 777 unit tests pass on the integrated main baseline. Browser regression covers the new flight-deck handoff and exact setups; physical device review pending.

## Level-based redeployment · v0.5.374

[Play](https://mastercook777.github.io/skyfront/game.html?prepare=1&rev=374). Both pilots wait 7 seconds at level 1 and 2 seconds more per chosen upgrade. At level 6 the delay is 17 seconds. The HUD tracks the duration set on defeat. No changes to repair, HQ guns, production or AI decisions. Local build and all 776 tests across 88 suites passed. Check whether troops survive a return for repairs and whether late-game waits feel too long in human play.

## Scene graphics recovery · v0.5.373

[Title to Hub](https://mastercook777.github.io/skyfront/?preview=title&rev=373). Keep normal rendering settings on first success. Recover a refused context on the same canvas and suspend combat on display loss. See [runtime](modules/runtime.md). Build, 774 unit tests and desktop Chrome startup denial, retry and forced loss/restore checks passed. Normal desktop and emulated touch title, Hub, sortie and return preserved normal settings and a single audio context. The older five-second departure marker check also fails on v0.5.372. Physical GPU reproduction remains pending.

## BASTION released · v0.5.371

[Play](https://mastercook777.github.io/skyfront/) → Hangar → Select Bastion → Sortie. The accepted cut-in, cloud flight and battlefield handoff are live. Rose uses the neutral low-health warning on VF-02. P03-R9 radio and the 05 helmet portrait now cover combat and results. Retain Vanguard on fresh entry and in lessons. See [runtime](modules/runtime.md) and [voice](modules/voice-lab.md).

## Historical complete game · v0.5.370

[Pre-Astra v0.5.190](https://mastercook777.github.io/skyfront/history/pre-astra-05190/index.html) pins the last full game commit directly before the first Astra 06.1 experiment. Full OP, Hub, Simulator, departure and battle use the historical code/assets and isolated storage; production is unchanged. Archive build and deployment checks cover all scene entries.

## Tactical AI 2.4 · v0.5.367

Shared losing-side production remembers six recent paid orders, reserves credit for missing firepower, limits capturers to two per four orders when firepower candidates exist, and recruits mixed counterattack squads. Guarded objectives use actual ground support and a bounded 18s rally fallback; normal opening, prices, income, chassis and capture rules stay unchanged. Adds counterMixedLaunches and counterCoverWaitSeconds. Severe attrition regression: blue 28/30 infantry → 5/17, orange 27/30 infantry → 5/17 (same income; immediate loss fixture). Local TypeScript/build and 769 tests across 88 suites passed. Four paired fixed-step runs start with all three posts blue and an idle grounded player (two seeds per rival frame; 120s limit): orange wins 2/4 → 3/4, Vanguard HQ damage 51/0 → 238/800; Bastion wins in 116/103s → 95/91s. Capturer counts fall, but this fixture does not establish a capture-rate or human difficulty improvement. Human competitive validation pending.

## Frontline recovery · v0.5.366

Both captured repair sites heal heroes at 12 HP/s. Vanguard and Bastion rival AI seek a safe faster field stop below 70% HP, within 30m, and return to combat at 85%; loss of service sends them to HQ. Capture rules, ground vehicle repair and HQ service stay unchanged. Bastion retains AA and melee-escape priorities. Local production build and all 762 tests across 88 suites passed. Producer accepted the recovery improvement after testing; the opposing army did not use it in those three matches.

## Vanguard hangar arrival · v0.5.365

[Play](https://mastercook777.github.io/skyfront/?preview=title&rev=365). Enter the C2 Hangar from the title or return from battle to raise Vanguard on the existing lift. The lower-volume departure lift cue locks with the deck and follows Hub mute. Reduced motion parks Vanguard immediately. SORTIE stays available during the rise. Build, 755 unit tests and the desktop and touch-emulated title-to-battle return flows passed. Physical phone review is pending.

## Workspace review · v0.5.364

[Workspace](https://mastercook777.github.io/skyfront/workspace.html) organizes 40 entries, including a project demonstration shortlist, the approved departure, dual-frame isolated matches, result and loss replay, radio, mouth study, voice and SFX, and battlefield art comparisons. Earlier OP versions and historical tools remain available; card IDs and local favorites/recent storage are unchanged. Workspace route/count/syntax checks passed; no gameplay or release availability changes.

## Vanguard departure · v0.5.363

[Play](https://mastercook777.github.io/skyfront/). START and SORTIE launch the approved hangar, pilot cut-ins and cloud dive for Vanguard in either starting form. SKIP remains available during departure and goes to the live HUD and fresh clock. The first battlefield frame and approach are clear of SKIP. Rose gives the objective over battle radio about 0.8 s after control returns. Simulator, Bastion release status and the [standalone board](https://mastercook777.github.io/skyfront/hangar.html?departure=1&board=1) retain their paths.

## Staged Bastion battle integration · v0.5.361

The producer freezes both chassis' first combat baseline and AI. The formal battle mount now resolves a shared frame adapter and the same per-frame hero deck used by rival AI and Balance Lab. Vanguard remains the only released player frame; Hub launch and direct game routes validate frame availability, including manually supplied frame parameters. Bastion is present in the production code but cannot be selected in normal matches or Simulator. The existing opt-in model Lab still uses its real battle adapter and original data. No changes to durability, weapons, card effects, AI, economy, Hub preview, Comms, OP or in-progress departure. Unlock only after the producer accepts the remaining Bastion pilot, presentation and departure integration.

## Vanguard contextual AI upgrades · v0.5.356

[Play Bastion vs Vanguard](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&battle=1&camera=battle&rev=356). Only Vanguard rival upgrade selection changes: evaluate legal offers against current health, visible armor and ground units, allied support, territory, dive landings and actual airlift activity; discourage redundant logistics while preserving useful mobility. No stats, card pool, XP/offering rules, Bastion AI or escape changes. 18 paired headless matches vs v0.5.351 (same combat as v0.5.355): wins 7→8, enemy HQ damage 65.3→132.0, own HQ 527.5→495.8, controlled post share 47.8%→46.6%, Vanguard deaths 10→6; armor-only matchup remains 0/6. Type check and 784 tests across 98 suites passed (result-voice fixture restored separately). Human review pending.

## Departure storyboard · v0.5.357

[Phone review](https://mastercook777.github.io/skyfront/hangar.html?departure=1&board=1&rev=357). SORTIE plays the full departure. Pause for 01 Rose or replay the montage. After the blink and one push, Rose holds her gaze through the last word. The receiver light and mouth still follow the voice. Grip rim, jet cores and wingtip wakes are unchanged. Existing timing, K2, OP assets and production path preserved. Awaiting producer review.

## Live after-action report · v0.5.355

The approved frontal Rose and Ash report now follows Hub and direct battles. Shared P02-R7 playback respects mute, replay, and scene exit. [Sample outcomes](https://mastercook777.github.io/skyfront/game.html?resultReview=1) remain isolated from live statistics.

## Vanguard frontline conversion · v0.5.351

[Play Bastion vs Vanguard](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&battle=1&camera=battle&rev=351). When a nearby hero disengages from Vanguard's blade rush, a five-second local press is allowed only with nearby paid ground support. Clear actual objective defenders alongside a paid capture squad, use legal landings, and retain cargo delivery, critical recovery, HQ relief and renewed close hero threats. No chassis, card, AI upgrade choice or economy changes. Against v0.5.348, 18 paired headless games across three shared decks and swapped sides: Vanguard 7/18 in both, enemy HQ damage 45.7→65.3, own HQ 476.1→527.5, controlled post-seconds 46.6%→47.8%; heavy-only matchup still 0/6. Phone match review pending.

## Bastion melee disengagement · v0.5.347

[Play Vanguard vs Bastion](https://mastercook777.github.io/skyfront/game.html?prepare=1&rival=bastion&rev=347). Producer confirms eight blade kills in v0.5.346 and orders emergency takeoff instead of fatal backpedaling. Bastion reacts to committed blade impact/sustained close pressure (immediate at critical HP), lands at legal ranged distance, avoids AA when possible, and commits to the firing stance during Full Salvo. Normal bash, damage, transformation time and all upgrades unchanged. Fixed-step genuine saber hit leaves 119 HP; one escape and legal landing at 12.9m in 2.10s from contact. Moving-target replan, cooldown, close-range finish, and bounded landing tested. 55 focused tests and TypeScript passed. Physical playtest pending.

## Bastion upgrade pool and Vanguard blade AI · v0.5.344

[Play Bastion vs Vanguard](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&battle=1&camera=battle&rev=344) · [Play Vanguard vs Bastion](https://mastercook777.github.io/skyfront/game.html?prepare=1&rival=bastion&rev=344) · [Balance Lab](https://mastercook777.github.io/skyfront/balance.html?rev=344). Bastion has four initial exclusive passives plus nine shared cards; no baseline weapon changes. Vanguard commits to a legal near-target air landing or running blade approach; normal swap/windup and melee damage remain intact. Report includes rivalVanguardAI rush, landing and strike data. TypeScript and 50 focused tests passed; phone playtest pending.

## Hero loss · production v0.5.349

The producer approved the 348 loss sequence. Player and rival use it in matches, including the Hub route. The hero card counts down seven seconds. [Vanguard replay](https://mastercook777.github.io/skyfront/game.html?downReview=1) · [Bastion replay](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&downReview=1). Keep replay controls isolated. Revisit ordinary impacts together across the battlefield later.

## Battle comms · v0.5.337

C02 approved for normal battles and direct match. [Listen](https://mastercook777.github.io/skyfront/radio.html) to all 15 P02 lines. Ash retains the current five battle takes pending any individual pickup decisions. R12 still supplies sortie, results and event metadata. Local build, 35 tests and the 27-file mirror package passed. Phone performance remains unmeasured.

## Battle and Hub

- Keep the approved battlefield, armies, VF-01 R4.3, Command Hub P33, production OP V2 U4.1 and current combat baseline. Vanguard has 150 HP and Bastion has 175 HP. See [combat](modules/combat.md), [hangar](modules/hangar.md) and [opening](modules/opening.md).
- [Bastion motion](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&action=demo&camera=close) · [Vanguard vs Bastion](https://mastercook777.github.io/skyfront/game.html?prepare=1&rival=bastion). Producer approves the V3 cross windup and requests a downward diagonal instead of a horizontal sweep. [V4 motion review](https://mastercook777.github.io/skyfront/bastion.html?action=bash&rev=340): lower the barrels toward both flanks, lean forward and brake low before recovering; 56 focused tests passed. Keep the same timing, damage, AI and Vanguard's close-range advantage. Physical phone review pending.
- [Balance Lab](https://mastercook777.github.io/skyfront/balance.html) and [OP V2 T](https://mastercook777.github.io/skyfront/op-v2t.html) remain independent.

## Independent checks and follow-up

The earlier compact HUD height check, runtime controller/audio/Simulator checks and opening cache test remain separate issues. See the [evidence and run links](history/2026-12-15.md). Investigate them separately from battlefield art. Retain the approved P33 Hub, Astra 07 A2 KEY, R7 escorts and formal opening. VF-02 BASTION remains an opt-in match in the [model lab](modules/vanguard-spec.md). Keep PR #32 paused.
