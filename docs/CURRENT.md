# Current handoff — v0.1.72
Updated 2026-12-10. Online https://mastercook777.github.io/skyfront/ ; verify Actions before claiming deployment.

## Latest
Producer accepts v0.1.71 missile animation/hold-lock feel, requests removal of unnecessary facility circles and a translucent radar search HUD. v0.1.72 hides facility range rings, ground capture meters and boundary guides by default (LAB Show facility ranges restores them), retains ownership beacons, frontline status, capture and repair feedback. Radar uses one world-space shader plane at the original 18 range, rotating soft wedge, subdued edge and ticks only while held; compact corner reticles show acquisition progress without LOCK/ACQ text. Remove legacy post-launch ground rings; hero pickup marker only when loading. No changes to lock timing, target selection, payload, trajectory, damage, cooldown, collision or repair/capture logic. Added radar/range/FX tests and actual browser hold/release checks. Phone readability remains producer review.

## Next spiral
Review tactical HUD and combat presentation on physical phone; then Combat 2.2 weapon weight/recoil and sound sync.
