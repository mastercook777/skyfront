# Core game 2D asset library
Art direction: [Japanese Real Robot × C-Lite Arcade v1.0](../../docs/modules/hud-art.md).
This tree is not copied into the game build.

- `units/`: producer-approved original unit illustrations; filenames infantry, rocket, tank, heavy-tank, artillery, anti-air, repair, helicopter.
- `skills/`: producer-approved original operation illustrations; missile, mech-form, fighter-form, load, airdrop, and explicitly approved active abilities.
- `hud/`: producer-approved static components only, no baked numbers or dynamic states.
- `system/`: functional glyph assets when required.
- `portraits/`: game-specific hero portraits, never cinematic cut-ins.
- `candidates/`: isolated style-trial illustrations available for review; not approved sources and not used in runtime.
- [Runtime inventory](runtime-inventory.md): old and current game assets, preserved at their original runtime paths.

Use kebab-case role names, real file format extension, full native resolution and original alpha. No page mockups, screenshots, concepts or failed trials in approved source directories. After explicit producer approval, studio commits only its own original asset and records source/approval; no game version or runtime changes. The main integration session promotes candidates after review and produces compressed derivatives in public/ui. OP/Title assets belong in ../op, not here.
