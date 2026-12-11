# Core game runtime asset inventory (2026-12-11)
Current runtime paths remain unchanged. Inspected src/style.css and public/ui/README.md at the intake base. These are existing runtime derivatives, not approved v1.0 original sources.

| File (public/ui/) | Purpose / lifecycle |
|---|---|
| hud-units-v3.webp | Current eight-unit prototype atlas; 4×2 128px cells. |
| hud-actions-v3.webp | Current prototype action atlas; missile/combined transform/skill. Old load/drop trials in unused cells. |
| units.webp | Legacy 4×3 atlas; hero portrait still directly bound. Retain for compatibility. |
| actions.webp | Legacy 4×3 atlas; flight and utility fallback bindings. Retain for compatibility. |
| hud-art-v2.webp | Superseded page-crop atlas; no live binding in inspected stylesheet. Retain pending explicit runtime cleanup. |
| app-192.png, app-512.png | PWA icons, not battle art. |

public/audio/{battle-bank,jet-bank,weight-bank}.json are game audio banks, with [credits](../../docs/audio-credits.md). public/manifest.webmanifest is application metadata. Original 3D units/terrain and procedural FX are code, not 2D image intake. No assets in public/op are game HUD originals. No runtime files moved, deleted or duplicated in this inventory pass.

Live C-Lite P4: scripts/build-clite-art.mjs generates public/ui/clite/*.webp (13 independent 256px max alpha derivatives) on prebuild/predev from approved units/skills source. Existing atlases remain for unreviewed utility/active skill and legacy compatibility.
