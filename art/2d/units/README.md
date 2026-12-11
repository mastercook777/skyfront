# Approved units source intake
Eight army role portraits. ART/AA may be ingested from the producing chat only from original images, not chat screenshots.
Only producer-approved original files; see [intake rules](../README.md). Pending concepts belong in candidates or the style-reference directory. This README is not an asset approval.

## Approved original masters

| Role | Source | Native resolution | Provenance / approval |
|---|---|---|---|
| ART | [artillery.png](artillery.png) | 1333 × 1180 RGBA PNG | Original AI-generated vehicle studio output, producer approved 2026-12-11; gen dc5b9ac6-a0cf-4cd2-9e2c-0d7589695660. |
| AA | [anti-air.png](anti-air.png) | 1254 × 1254 RGBA PNG | Original AI-generated vehicle studio output, producer approved 2026-12-11; gen ba85f38f-e007-43ff-a5da-8e933fbe6733. |
| REP | [repair.png](repair.png) | 1000 × 1000 RGBA PNG | Original paired vehicle studio output, producer explicitly approved separation and intake 2026-12-11; gen 29bad420-097f-4908-aa64-8860855cb5b5. |
| HEL | [helicopter.png](helicopter.png) | 1000 × 1000 RGBA PNG | Same approved source and separation as REP. |

ART/AA original PNG bytes and alpha preserved; no cropping, conversion, or runtime promotion. ART/AA silhouettes checked at 40 px on dark and light neutral backgrounds. Normalize alpha bounds for runtime derivatives in the main integration session; faint edge pixels (alpha 1) remain in the source originals.

REP/HEL batch-specific producer-approved exception: the original 1774 × 887 transparent PNG (SHA-256 9a074409a25a0587cd5cc8c69ea4d75792ed05dd38ec255f72bdafb16c8f9982) contains two nonoverlapping independent illustrations, not a HUD board. The uploaded WebP matches the original alpha; use the original PNG, not the compressed preview. Split at fully transparent column x=875, trim transparent bounds, center on 1000 × 1000 transparent canvases without resampling or altering retained RGBA pixels. Native alpha bounds: REP 872 × 866, HEL 896 × 814. Both verified against original pixels, actual 40px on light/dark backgrounds, and Git blob hashes; low-alpha fringe retained. No runtime promotion. No general exception to the independent generation / no HUD-board cropping rule. Exact 3D model correspondence and in-game phone review remain pending.

2026-12-11: producer approves Studio P3 for formal battle integration. Promote infantry.webp, rocket.webp, tank.webp, heavy-tank.webp from reviewed candidate originals without altering bytes; retain candidate history. Build creates compressed derivatives, no change to role stats.
