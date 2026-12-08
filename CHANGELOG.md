# Changelog

## v0.0.3 — Army Deck / Airlift (candidate)
- Adopt dual-deck design direction in prototype brief and agent instructions.
- Five available army cards, 160 initial credits, +6/s income, sequential production, eight waiting/queued orders, 24 total friendly unit cap, three cargo slots.
- Friendly depot at (-30,0); proximity auto-loads ready units in flight, attached cargo models, explicit E/DROP deployment with water restriction. Landing retains cargo.
- Ground units advance via nearby bridge, fight enemy patrols; enemies return fire at nearest ground target. Repair vehicles heal nearby friendly units. Anti-air only has weak ground fire until enemy aircraft exist.
- No outpost ownership, base damage, hero XP or match end yet. Basic routing and spacing, no full obstacle collision. Build and human visual verification pending.

## v0.0.2 — First Contact (candidate)
- Producer feedback: keep flight movement, aircraft size and zoom baseline 1; widen flight camera and tighten mech camera.
- Smooth 23/16 orthographic half-height transition, 0.65s flight/ground transition, articulated mech and walking, engine trails.
- Five enemy tank patrols, automatic ground-mode attack, return fire, health, kills, impact effects, reset and live combat parameters.
- Limitations: provisional separate meshes scale and unfold during transition, not a physically continuous mechanical transformation; no terrain collision, pathfinding, airlift, capture or match logic. Visual and deployment verification pending.

## v0.0.1 — Battle Lab (candidate, 2026-12-08)
- Three.js miniature battlefield with original procedural jet, tanks, HQs, outposts, bridges and trees.
- Fixed-step flight simulation with smooth acceleration, bounds and keyboard/touch inputs.
- Follow camera, map view, reset, flight telemetry and live parameter panel, target spawn/clear and config export.
- Added simulation tests, desktop/mobile browser tests and GitHub Actions build/deployment workflow.
- Initial CI: dependency install, TypeScript/Vite build and unit tests passed. Playwright browser installation failed; browser tests not executed. Online deployment and human playtest not verified.
- Adopt rapid prototype workflow: direct main updates for routine changes; build gates deployment, unit tests advisory, browser tests manual.
- Limitations: flight only; targets static; no ground collisions, transformation, airlift, combat or territory logic. Terrain river is visual.
- Next: verify deployment and collect actual playtest feedback before v0.0.2.

## Unreleased — project bootstrap (2026-12-08)
- Initialized repository and documented the core product direction, development rules and proposed prototype milestones.
- No playable build, tests or deployment yet.
- Next: v0.0.1 Battle Lab, Three.js scene, PC/touch controls and build pipeline.
