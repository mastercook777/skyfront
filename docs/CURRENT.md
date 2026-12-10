# Current handoff — v0.1.64
Updated 2026-12-10. Online https://mastercook777.github.io/skyfront/ ; verify Actions before claiming deployment.

## Latest
Producer accepts v0.1.63 cities and overhead HP. Requests Art 2.5 cohesive lighting/color/material; reports intermittent backward-looking flight judder and ground flicker. v0.1.64 interpolates last two fixed-step states for rendered pilot/mech and camera (simulation unchanged); resets on respawn, orientation, pause; wall-clock FPS and reduced hero HUD writes. Identified overlapping city pavement/ground meshes and peripheral terrain potentially intersecting field; bake pavement into atlas, exact exterior mesh cutout, separate water/marking layers and tune shadow bias/mip sampling. Shared restrained military finish, lower exposure, directional contrast, ground/water palette without extra postprocess. Tests cover 59/75/90/120Hz interpolation, resets, heading, exterior geometry. Verify actual scene captures/mobile regression; physical iPhone symptom verification still required. Roads, building geometry, overhead UI, combat stats unchanged.

## Next spiral
Review Art 2.5 and device motion/flicker. If accepted, shift to core battle/strategic depth; additional road asymmetry later.
