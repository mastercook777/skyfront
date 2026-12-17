# Current handoff — v0.5.336

Updated 2026-12-17. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Battle radio C02 · v0.5.336

[Listen](https://mastercook777.github.io/skyfront/radio.html?rev=336) · [Match](https://mastercook777.github.io/skyfront/game.html?prepare=1&comms=1&voicePool=r12&battleRadio=c02). Review Rose’s focused brow on critical calls and Ash’s centered delivery on takedown A/C. Same P02 takes, timing and event rules. Local build and 20 focused tests passed. Physical phone and expression acceptance pending. Default root unchanged.

## Vanguard SFX Lab · v0.5.335

[Phone audition](https://mastercook777.github.io/skyfront/sfx-lab/index.html) · [3D review](https://mastercook777.github.io/skyfront/hangar.html?departure=1&fold=A1). Launch camera and shake accepted. Compare A1–D3 with M1 (CC0 mix) dry or tap SORTIE and use the arrows for 2.45 s replays with radio and alarms. 32 focused checks passed. Pending listening approval. Keep production unchanged and preserve fold=1 as a reference.

## Bastion melee animation V3 · v0.5.330

Producer requests a chest-level double-Gatling X with an explosive outward sweep. Both guns remain held in their original grips, pass at staggered depth and sweep simultaneously toward the sides at the shared melee impact; the torso crouches then opens with a planted step and controlled recovery. The same 22 single-target damage, 5m / 5.1m ranges, 0.34s impact, 1.08s cycle, AI and Full Salvo remain unchanged. [Loop/scrub animation](https://mastercook777.github.io/skyfront/bastion.html?action=bash&rev=330). 56 focused tests passed; physical producer review pending.

## Bastion melee animation V2 · v0.5.325

Producer confirms Vanguard's close-range advantage in v0.5.324 but rejects the shallow bash motion. Re-author the existing 1.08s gun ram: cock the strike arm and transfer weight back, advance the right foot and drive the hips/chest/arm through the 0.34s impact, hold the follow-through then recover. Stationary support remains planted, walking blends into the move; grips stay attached, no root displacement or new gameplay effects. All damage, ranges, timing, AI and Full Salvo remain unchanged. [Loop/scrub animation](https://mastercook777.github.io/skyfront/bastion.html?action=bash&rev=325). 56 focused tests and desktop/mobile-size local rendering checks passed; producer physical device review pending.

## Rose V4 mouth review · v0.5.324

[Review D11](https://mastercook777.github.io/skyfront/rose-mouth.html?rev=324). Switch D11/D10 during playback. Review the full face at normal speed first. The three lines now use P02 including the approved R7 B launch. [Listen to all 23 selections](https://mastercook777.github.io/skyfront/voice-review/p02-r7/). Preview only. Local build and 11 focused tests passed. Verified both signals against 46 published Git blobs. Production audio remains R12. Physical phone and producer review pending. Production portraits unchanged.

## Bastion close defense · v0.5.322

Producer reports difficulty reaching Bastion with Vanguard's blade because the rival backpedals while firing. Both player and rival Bastion now switch to a weak automatic gun-body bash within 5m of an eligible grounded target (22 damage, 0.34s windup, 1.08s cycle, 5.1m hit check; no cleave, stun or forced movement). Ordinary Gatling pauses through the swing; healthy rival holds close contact instead of backpedaling, critical recovery and already committed Full Salvo remain. Motion and physical impact FX use the existing two-gun rig. Fixed 3m duel now leaves Vanguard at 84 HP; 10m normal duel and Full Salvo unchanged. Dynamic approach, cancellation/miss, weapon exclusivity and motion regressions pass (68 focused tests, TypeScript). [Vanguard vs Bastion](https://mastercook777.github.io/skyfront/game.html?prepare=1&rival=bastion&rev=322); producer phone playtest pending.

## Approved first combat baseline · v0.5.318

Vanguard 150 HP, Bastion 175 HP; ordinary paired Gatling damage ×0.85 against units, heroes and HQ, shared by player and rival. Full Salvo damage, spread, reload (12s), speed, army and existing upgrades unchanged. Fixed 10m duel: Bastion wins in 3.68s with 25 HP; 3m pre-bash: Vanguard wins with 34.4 HP (superseded by 0.5.322's 84 HP). One Full Salvo leaves stationary Vanguard at 85.36 HP. 32 mirrored AI experiment matches suggested no reliable win-rate improvement; selected 15% for feel and territory contention, not final PvP balance. Counter pilot was experiment-only. TypeScript and 64 focused tests passed locally. Human review next; design distinct frame upgrade pools before implementing cards.

## Rose B audition · v0.5.317

[Listen with Rose V4](https://mastercook777.github.io/skyfront/voice-rose.html). Isolated, awaiting producer selection. R12 stays live. [Draft process and takes](modules/voice-lab-production.md). Two draft jobs, local build and 12 focused tests passed.

## VF-02 BASTION opponent · v0.5.304

[Play Vanguard vs Bastion](https://mastercook777.github.io/skyfront/game.html?prepare=1&rival=bastion&rev=304). Opt-in full match, normal rival remains Vanguard. Producer reports excessive flight, missed close kill opportunities and transforming under massed ground pressure. Bastion AI V2: ground-first assault and escort, bounded .32s immediate Gatling finishing window if the nearest grounded hero is killable (only while viable; no extra damage), walk through short contact gaps, take off only for clear long transit or safe recovery, land promptly near pressure/AA, use ground recovery and viable defensive Full Salvo under massed attack. Discretionary airlift only while safely airborne. Same 175 HP, 8m/s, weapons, upgrade pool and resources as v0.5.303. Report adds rivalBastionAI form seconds, takeoffs/landings, finishing starts/kills, ground recovery seconds and defensive salvos. Fixed-step field simulation and combat regressions; physical player review pending.

## Command Hub · production v0.5.321

[Title](https://mastercook777.github.io/skyfront/?preview=title&rev=321) and [direct Hub](https://mastercook777.github.io/skyfront/hangar.html?rev=321) default to the approved v0.5.320 interface. Local build, 61 focused unit tests and 22 desktop/mobile browser checks passed, including sortie and VR returns. Follow up on slight frame exchange stutter on phones. Haptics deferred.

## Hero durability · v0.5.298

Producer approves Vanguard 150 HP / Bastion 175 HP (enemy Vanguard 150). Both forms, fresh matches, reset and Balance Lab share the same base table; respawn restores upgraded max HP, with armor still +25. Historical pre-v0.5.318 stationary 10m normal duel ended in 3.13s with Bastion at 45 HP; one Full Salvo leaves Vanguard at 85.36 HP. Weapon damage, cooldowns, area multiplier, repairs, HQ and army stats are unchanged. 47 focused tests and TypeScript check passed locally; release and physical match review pending.

## Combat balance · historical benchmark V1 (v0.5.296)

Producer approves a dedicated [Balance Lab](https://mastercook777.github.io/skyfront/balance.html) before frame-specific upgrades. Fixed-step stationary hero duels and passive single/group army targets use actual Combat, hero upgrades and missile impacts; preset, build, distance, HP trace, target HP, baseline matrix and JSON export. Baseline 10m: BASTION normal wins at 2.08s with 10 HP; one cast leaves a stationary 100-HP rival at 35.36 HP. A full salvo kills six 100-HP tanks at equal 10m within the sector; six heavy tanks retain 410.4/1020 HP. Focused tests and isolated build passed; full release/physical review pending. No production balance changes; next review hero-to-hero TTK and Full Salvo area scaling, then frame-specific builds.

## VF-01 R4.3 · production v0.5.302

The player now uses the reviewed R4.3 mech and action controller in the [match](https://mastercook777.github.io/skyfront/game.html?prepare=1), [training](https://mastercook777.github.io/skyfront/game.html), VR and Hub display. The light uses 125% visual length. Keep the Astra 07 A2 KEY aircraft, conversion, existing hit timing and range, rival and opening. Check handheld performance during landing, target swaps and a crowded battle.

[Drive](https://mastercook777.github.io/skyfront/game-astra.html?model=r43) · [Shoot](https://mastercook777.github.io/skyfront/game-astra.html?model=r43&action=fire&camera=close) · [Draw and slash](https://mastercook777.github.io/skyfront/game-astra.html?model=r43&action=slash&camera=close&slow=1) · [Model](https://mastercook777.github.io/skyfront/vanguard.html). [Start with a saber](https://mastercook777.github.io/skyfront/game-astra.html?model=r43&action=saber&camera=close). v0.5.301 follows the producer’s gameplay footage. The hand stays beside the hip with the light extending forward and slightly down. Compare the default length with [125%](https://mastercook777.github.io/skyfront/game-astra.html?model=r43&camera=close&action=saber&blade=125) or blade=115 at phone scale. The opening retains its original pose. Build, focused tests and Chrome simulated touch passed locally. Physical handset and producer review pending. The separate mobile HUD review reported the same army height as before this lab change (99.8 vs 76 at 844 × 390). Astra 07 ground geometry remains available for historical comparisons. See [Vanguard](modules/vanguard-spec.md).

## Battlefield and army · accepted for production

Producer approved the v0.5.279 battlefield with both v0.5.277 armies. Normal matches already use this art. Keep the two HQs, functional A/B/C exits, repair workshops, district roofs, asymmetric riverbanks and six fixed crossings. Retain the original simulation, dispatch rules and cinematic models. See [warfield](modules/warfield.md), [army](modules/army.md) and the [acceptance record](history/2026-12-15.md).

v0.5.282 resolves the two live comms backgrounds against the document URL so bundled CSS loads the existing public artwork. Local production build and 646 tests passed. Chrome simulated touch at 844 × 390 reached a match and its overview from the production shell and the direct entry. Physical handset performance remains unmeasured.

## VF-02 BASTION · motion review

[Close demo](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&action=demo&camera=close) · [Opt-in battle](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&battle=1&camera=battle). Check the planted idle, loaded stride, paired fire, 12 shoulder waves and recovery at phone scale. R replays the demo. The v0.5.284 damage, reload and movement values remain in effect. Local Chrome reviewed from multiple angles and at simulated 844 × 390 touch size. Physical phone, producer motion and balance review pending.

## Independent checks and follow-up

The earlier compact HUD height check, runtime controller/audio/Simulator checks and opening cache test remain separate issues. See the [evidence and run links](history/2026-12-15.md). Investigate them separately from battlefield art. Retain the approved P33 Hub, Astra 07 A2 KEY, R7 escorts and formal opening. VF-02 BASTION remains an opt-in match in the [model lab](modules/vanguard-spec.md). Keep PR #32 paused.

## OP V2 U4.1 · production

[Play from the opening](https://mastercook777.github.io/skyfront/?rev=297) · [Review timeline](https://mastercook777.github.io/skyfront/op-v2u.html?rev=297) · [Previous opening](https://mastercook777.github.io/skyfront/sortie.html?mode=game&rev=297). Producer approved U4.1 for the mounted opening and title. The Hub and playable battle retain their existing presentation. Build and 115 focused tests passed. Physical iOS check pending. See [opening](modules/opening.md).

## OP V2 T · review only
Workspace → 演出与角色 → OP V2 T (/op-v2t.html, ?preview=title for idle). Sustained foreground close-up before the 3D hit. New lossless cast mattes with registered local cel animation. Check hair, headset and shoulders on physical iOS. Formal OP and prior labs retained. Producer review pending.

Previous OP labs and optional cast previews stay separate. See [opening](modules/opening.md). Earlier development notes, including other labs, controller work and Tactical AI, are preserved in the [dated archive](history/2026-12-15.md).
