# Mobile HUD icon atlases

Original AI-generated artwork, approved by producer for prototype integration. Transparent source sheets cropped and centered into uniform 128×128 cells, WebP quality 86. Each atlas is 512×384. Row-major indices:

- actions: transform, missile, load, drop, skill, map, reset, lab, sound, target, flight, land.
- units: infantry, tank, artillery, aa, repair, hero, hq, outpost, health, level, cargo, alert.

Use CSS 400% 300% background-size and x positions 0/33.333/66.667/100%, y 0/50/100%. Replace artwork without changing control logic. All gameplay states and numbers remain DOM-driven.

Current prototype v3 atlases and retained legacy resources are catalogued in [art/2d/runtime-inventory.md](../../art/2d/runtime-inventory.md). New v1.0 originals are reviewed under art/2d/, never edited directly here by production studios. OP/Title assets stay under public/op. This note does not change runtime bindings.

B3 runtime unit art: use generated `clite/{unitId}.webp` through `src/unit-portraits.css` for every unit surface. Old standalone prototype unit/page atlases removed. Mixed `units.webp` retained only for utility icons; do not bind its unit cells.
