# Current handoff — v0.1.20
Updated 2026-12-09. Online https://mastercook777.github.io/skyfront/ ; verify latest main Actions before claiming deploy.

## Latest
v0.1.19 final deploy and visual review succeeded (48217862184 / 48217862357). Producer accepts most weapon/melee changes but rifle and saber locomotion feels stiff, saber guard overextended. v0.1.20 layers weapon offsets over existing contralateral gait rather than replacing it; controlled weapon arm and larger free-arm swing across walk/run and rifle aim. Bounded upper-body start/stop/turn accents; narrower forward/down saber guard, moving slash endpoints, stable grip roll. Both heroes share pose code. No gameplay, weapon-state, proportion or exhaust changes. Added phase, inertia, attachment/clearance tests and browser run/stop captures. Verify latest CI and render independently.
## Next gate
Review actual slow/full-stick running and aim with each weapon, free arm/body rhythm, saber clearance and recovery, turns and stops. Phone dynamic acceptance and melee balance remain open. Continue foot planting/transform and warfield separately.
## Limits
First-pass mounting interpolation, two-model transform, approximate contacts, no dual guns/shield/Booster/audio. No final visual approval.
