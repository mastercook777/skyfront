# Current handoff — v0.5.291

Updated 2026-12-16. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## VF-01 R4.3 · driving review

[Drive](https://mastercook777.github.io/skyfront/game-astra.html?model=r43) · [Shoot](https://mastercook777.github.io/skyfront/game-astra.html?model=r43&action=fire&camera=close) · [Draw and slash](https://mastercook777.github.io/skyfront/game-astra.html?model=r43&action=slash&camera=close&slow=1) · [Model](https://mastercook777.github.io/skyfront/vanguard.html). [Start with a saber](https://mastercook777.github.io/skyfront/game-astra.html?model=r43&action=saber&camera=close). The producer spotted the older saber gait in v0.5.290. v0.5.291 enables D4 for both props in R4.3. Check the resting silhouette, trailing light at speed and recovery during forward motion. Build, focused tests and Chrome simulated touch passed locally. Physical handset and producer review pending. The separate mobile HUD review reported the same army height as before this lab change (99.8 vs 76 at 844 × 390). Keep Astra 07 in production. See [Vanguard](modules/vanguard-spec.md).

## Battlefield and army · accepted for production

Producer approved the v0.5.279 battlefield with both v0.5.277 armies. Normal matches already use this art. Keep the two HQs, functional A/B/C exits, repair workshops, district roofs, asymmetric riverbanks and six fixed crossings. Retain the original simulation, dispatch rules and cinematic models. See [warfield](modules/warfield.md), [army](modules/army.md) and the [acceptance record](history/2026-12-15.md).

v0.5.282 resolves the two live comms backgrounds against the document URL so bundled CSS loads the existing public artwork. Local production build and 646 tests passed. Chrome simulated touch at 844 × 390 reached a match and its overview from the production shell and the direct entry. Physical handset performance remains unmeasured.

## VF-02 BASTION · field playtest balance

Producer reports the v0.5.282 Full Salvo kills groups too quickly and Vanguard loses HP too rapidly; mobile fire-control panel obstructs sight. v0.5.284 reduces sector damage to 35% of prior, micro-rocket damage 4→3, Full Salvo hero damage multiplier 0.4 and ordinary Gatling versus hero multiplier 0.75. Keep 12s reload, paired fire versus army/HQ, 24 missiles, 2.4s duration and accepted visuals. Hide the large panel on touch/coarse-pointer layouts, retain action state and sector. Playtest pending. [Opt-in battle](https://mastercook777.github.io/skyfront/game-astra.html?model=bastion&battle=1&camera=battle).

## Independent checks and follow-up

The earlier compact HUD height check, runtime controller/audio/Simulator checks and opening cache test remain separate issues. See the [evidence and run links](history/2026-12-15.md). Investigate them separately from battlefield art. Retain the approved P33 Hub, Astra 07 A2 KEY, R7 escorts and formal opening. VF-02 BASTION remains an opt-in match in the [model lab](modules/vanguard-spec.md). Keep PR #32 paused.

## OP V2 U2 · review only

[Watch](https://mastercook777.github.io/skyfront/op-v2u.html) · [Title](https://mastercook777.github.io/skyfront/op-v2u.html?preview=title). The producer preferred the bangs and found the added rear hair exaggerated. Restore the complete fall and subtle independent breathing. Retain T's direction, the formal opening and [U1 wind comparison](https://mastercook777.github.io/skyfront/op-v2u.html?preview=title&cut=u1). Producer and physical handset review pending. See [opening](modules/opening.md).

## OP V2 T · review only
Workspace → 演出与角色 → OP V2 T (/op-v2t.html, ?preview=title for idle). Sustained foreground close-up before the 3D hit. New lossless cast mattes with registered local cel animation. Check hair, headset and shoulders on physical iOS. Formal OP and prior labs retained. Producer review pending.

Previous OP labs and optional cast previews stay separate. See [opening](modules/opening.md). Earlier development notes, including other labs, controller work and Tactical AI, are preserved in the [dated archive](history/2026-12-15.md).
