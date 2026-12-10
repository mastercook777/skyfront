# Art direction and procedural production
Skyfront: original Japanese real-robot military machines, aviation romance, melee and combined arms. Readability at phone-scale first, but procedural does not mean low-poly. Use references for design principles, never copy IP assets, distinctive silhouettes, names or logos.

## References and exclusions
- Gundam: functional armor, proportions, differentiated ace/production machines and melee weapons.
- Macross: credible aircraft silhouette, identifiable cockpit/wing/engine components, transformation and multi-lock missiles.
- Metal Armor Dragonar: athletic aviation-influenced humanoid, heroic helmet, specialist roles. https://www.dragonar.net/mechanics/e01.php
- Full Metal Panic: credible military equipment and restrained markings.
Avoid Transformer-like fragmented bodies, alien faces, arbitrary spikes, chibi or toy proportions and decorative clutter. Prefer coherent primary volumes, selective panel seams, believable hardpoints, restrained industrial colors and team accents. Battlefield landmarks must read as military infrastructure, not abstract tiles (warfield.md). Building reference grammar: design distinct functional plan silhouettes before details; no shared square plinth, use negative space and independent anchored modules, directional docking and visible machinery. Share structural footprints with navigation; allow real asymmetry only where map fairness remains intact. Producer accepts v0.1.55+ functional building silhouette direction in actual iPhone combat (2026-12-10); preserve this baseline, refine materials later without redesigning primary forms.

## Procedural art contract
All game meshes, materials, rigid rigs and animation are generated in Three.js/TypeScript; no external mesh/GLB dependency without explicit producer approval. Concept images may guide design, not replace the rendered asset. Establish proportion/silhouette and key poses before details. Use cross-section lofts, chamfered extrusions, faceted panels and deliberate normals; shared materials and geometry. Separate geometry from pivots, named grips, muzzle, nozzle and mount transforms. Generate once, animate transforms. Plan shared components and clearance for eventual continuous transformation. Use authored poses, IK, planted feet and state blends, separate simulation from presentation. Add procedural markings, roughness and lighting after primary forms work.

## QA and performance
Review real front/side/rear/three-quarter, normal game camera and inspection; assess clips for motion/attack/transform. A unit test cannot certify art. Keep a known accepted silhouette and regression list; use producer phone review as gate. Measure transfer size (compressed JS/assets), startup, render calls/triangles, memory and actual FPS/frame time separately. Avoid per-frame geometry allocation; merge rigid pieces by material, share geometry, instance repeated props, optimize shadow casters and LOD based on measurements. Tiny packages can still be GPU-heavy.

Vanguard is the first reference chassis for future heroes; its concrete model/motion/equipment acceptance lives in [vanguard-spec.md](vanguard-spec.md). Do not create duplicate standards documents.

Producer-approved exception for 2D HUD assets (v0.1.44): use original AI-generated tactical pictograms for mobile UI; two replaceable local transparent atlases under public/ui, not external 3D meshes. Do not bake changing cooldowns, selection or unit counts into icon pixels. Review at phone-scale before further art expansion.

Art 2.5 (v0.1.64): shared restrained physical material finish, lower exposure/fill, warm key and cool fill, worn cohesive terrain palette, anisotropic mip sampling. Preserve team contrast and accepted primary shapes. No postprocessing or extra shadow pass; producer accepts visual quality improvement in v0.1.64. Preserve this baseline; use non-overlapping surface geometry for layered props.
