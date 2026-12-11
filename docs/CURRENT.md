# Current handoff — v0.5.24
Updated 2026-12-11. Online https://mastercook777.github.io/skyfront/ ; formal OP https://mastercook777.github.io/skyfront/sortie.html .

## Opening — active production
Producer accepts all six shots 0–16.07306s, vocal/exit 13.838s and title anchor 33.04402s. P2.12: music-led full animatic through 36.43721s (two-bar title review hold). Shared painted sky + live 3D formation/callback, layered cloud veil, wide oblique combined arms, transform, missile arcs; existing art only, no new assets. Exact Take 1 and original six renderers unchanged. P2.11 close airlift renderer retained but no longer used in preview. Timing and art are drafts pending producer review. Next confirm music rhythm of entire animatic, then formally finish formation/shared title scene; no normal game entry or balance changes. CI/Pages and browser review pending.

P2.11 39fe217: build and Pages verification successful, exact bundled MP3 byte comparison passed. Unit 317 pass/3 historical failures (signed zero and wing skin); browser 22 pass/4 historical fortress exact-pixel repeat failures. No visual acceptance of P2.11. Protect accepted renders; don't weaken tests. Main entry unchanged.

## HUD / source art
Japanese Real Robot × C-Lite Arcade 2D v1.0 approved. Canonical refs docs/art/2d-v1; art/2d distinct from art/op, runtime public/ui and public/op unchanged. ART/AA and REP/HEL masters accepted/ingested, original blobs verified; REP/HEL lossless split x=875; runtime integration pending. Next audit INF/RKT/TNK/HTK reuse candidates, then skills/components. Read modules/hud-art.md and art/README.md.

## Core game
Latest baseline: free five-of-eight Army Deck, saved presets, independent AI deck, command HUD and live touch controls, eight procedural unit silhouettes, airlift-led tactical dispatch. No manual lane orders; keep separate army credits/hero XP, spatial logistics and existing balance. Accepted Vanguard flight/stance/rig and armed gait/melee retained. Next core spiral: per-role telemetry, evaluate airlift reinforcement cohesion and AI escort vs player dispersal, validate AA/air readability and opening economy. Second map/mech after core validation. Formal isolated OP/title exception only; other deferred features remain gated. Topic modules own details; older CURRENT history available in Git.
