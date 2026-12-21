# Skyfront 2D Art Direction v1.0
Producer-approved 2026-12-11 — Japanese Real Robot × C-Lite Arcade.
This locks the visual direction, not individual asset acceptance. No runtime replacement is authorized by this document alone. The 3D procedural contract and separate opening production gates remain intact.

## Canonical visual references
Only these five producer-selected concept references define the new 2D language. Original bytes archived outside public/; do not load them at runtime or crop UI components out of the boards.

| Reference | Authority |
|---|---|
| [Vehicle pair](../art/2d-v1/vehicle.webp) | Tank/heavy tank: mechanical linework, warm ivory, deep blue, graphite, believable hard surfaces. |
| [Infantry pair](../art/2d-v1/infantry.webp) | Shared human armor and helmet family; compact thigh-up weapon-first composition. |
| [Five actions](../art/2d-v1/actions.webp) | Skill composition and graphic cel shading; separate target-form mech/fighter icons. Hero fidelity and matched load/drop still require acceptance. |
| [C-Lite comparison](../art/2d-v1/c-lite.webp) | Lower half is primary geometry reference; retain selected segmented arcade rings and armored HQ caps, not the large page frame. |
| [Integrated components](../art/2d-v1/integration.webp) | Primary interface/art relationship, typography, cooldown states and color hierarchy. Not a layout or numeric specification. |

## Visual language
- Real-robot mechanical illustration: controlled dark outlines, selective seams, clear cel-shaded planes, warm ivory and deep blue armor, charcoal mechanics, restrained teal optics. No glossy 3D-render look, chibi/toy proportions, dirty noise, gratuitous greebles or generic neon sci-fi.
- Unit portraits: stable three-quarter view facing right; distinct functional silhouettes. Infantry and rocket are human soldiers, thigh-up. Heavy tank has twin main guns and separate AA pod; AA is a six-wheel autocannon/radar vehicle, not a missile truck. Preserve existing actual role and chassis identity; artistic refinement is not permission to change stats or geometry.
- Skill icons: bolder and more compact than portraits, graphic mechanical cel shading, clear action, restrained accents. Transform displays target form only: current aircraft -> mech icon, current mech -> aircraft icon. No combined form or circular arrows. Both forms match actual Vanguard geometry/livery. Load/drop are producer-approved inverse solid C-Lite arrows (P10/P11), not illustrations: ivory/two-tone panel, one seam, three slashes. Ready, held and blocked state only; no fabricated load cooldown. Other combat skill cooldown and disabled states are runtime layers.
- C-Lite: charcoal panels, silver-gray angular cuts, selective armored end caps, segmented HP/progress/cooldown, bold slightly italic numbers, sparse triple slash motif. Blue/orange identify factions, muted amber indicates resource/action emphasis, green repair/availability, neutral gray. Color is not the only state cue. No full-screen armor border, heavy chrome, bright glass or excessive glow. Concept labels/prices/HP/EN/capacity are mock data: existing game state is authoritative.
- Mobile: top observation, minimap upper right, inset joystick and right-thumb action fan; five-card strip and resources centered on screen, clear of both thumbs. Near-square compact battle cards, no persistent skill labels; numeric cooldown, counts and cargo pips. PC shares art tokens, not touch controls; keep keyboard hints and useful detail. Wide equipment cards belong to loadout. Result/title/menu may use more ceremony. OP/title share the world identity, not mandatory HUD framing; opening.md governs their own shot acceptance.

## Production gates
1. Separate clean chats by vehicle, infantry, skill, UI components, system symbols, portrait/cinematic. Supply only relevant canonical reference(s) and actual model screenshots for shape; no failed trials. One small homogeneous batch at a time.
2. Generate isolated genuine alpha artwork, no fake checkerboard, text, baked border, background, shadow plane or entire HUD. UI concepts are reference only. Static frame parts can be dedicated transparent assets or vectors; dynamic state is programmatic. Preserve source separately, normalize alpha bounds without stretching; use independent images or role-specific atlases only after acceptance.
3. Review silhouette, linework, matching chassis/weapon, direction semantics and actual 32–48px readability on dark and bright battlefield. Inspect edge alpha/halos and effective fill; avoid clipping. Existing candidate may be reused if it passes; no mandatory regeneration. Approve each batch before runtime integration.
4. Implement separately from balance and input changes. Verify mobile aspect ratios, centered strip, safe areas, hit targets, cooldown/disabled states, portrait rotation and desktop controls. Actual screenshots and producer phone review are required; concept boards and geometry tests cannot certify visual quality.

ART/AA/REP/HEL masters approved and ingested 2026-12-11 (see art/2d/units/README.md for the specific REP/HEL lossless separation approval); runtime integration pending. Next: unit batch completion (reuse audit INF/RKT/TNK/HTK); then skills, UI components, separate mobile/PC integration, then out-of-battle screens. See [production prompts](../art/2d-v1/production-prompts.md). No new game mechanics or opening changes in this art phase.

## Asset intake
See [core-game source library](../../art/2d/README.md). Approved masters go in art/2d/{units,skills,hud,system,portraits}; isolated reuse candidates in art/2d/candidates. Opening/title originals belong in art/op. Public/UI files are runtime derivatives, not source masters. The production studio commits only reviewed original files; the main game development session integrates them. Do not ingest screenshots or crop the integrated HUD board.

## C-Lite Studio P1
Standalone /hud.html, linked from Battle Lab. src/hud-clite.ts and CSS reusable visual primitives; src/hud-studio.ts and CSS only review state and layout. Uses original four approved unit masters plus nine isolated candidates in this separate preview, not live game or automatic asset promotion. Preview-only alpha-bound normalization preserves masters. Static armor geometry and real dynamic segment/state layers, full-size and phone-size modes, contrasting surface. Compare with integration.webp; producer acceptance at actual sizes before replacing live HUD. No OP changes. Test e2e/hud-studio.spec.ts. Existing live HUD remains authoritative for gameplay.

Studio P2: P1 visual direction accepted; producer requests a single uninterrupted HQ beam behind the foreground central timer. Preserve existing caps, faction HP segments, timer geometry and other components; use one shared rail with responsive height. Review dark/bright and phone sizes before live integration.

Studio P3: preserve P2's uninterrupted beam and increase the timer's visual hierarchy. Foreground timer silhouette and digits must remain distinctly larger than the HQ beam and HP values at both large and phone sizes; no new ornament or other component changes.

Live P4: producer explicitly accepts Studio P3 for formal battle use (2026-12-11). Four prior unit masters and nine reviewed candidate originals approved for this integration; copies retain exact source blobs. Build generates isolated cropped 256px maximum WebP derivatives; game uses existing state/control DOM, shared HQ/timer geometry, restyled live panels and separate target-form icons. No new mechanics, no OP change. Real device review remains the final visual gate.

P5 (producer iPhone acceptance except right thumb layout): C-Lite is the formal existing-game UI baseline. Mobile missile largest at lower right, transform above, load/drop along inner arc, optional skill outside; reserve footprint symmetrically for centered deck. Extend same steel/charcoal surfaces, typography, approved art and restrained state accents across existing deck, upgrades/build, result, settings, prompts and battle notices. Keep OP/title separate; no new features or mock assets.

P6: producer accepts P5 fan, rejects other live approximations. Studio primitives are implementation authority: use actual shared card inner/title/mark/count/state, slanted portrait/level and segmented live HP/EXP, economy resource/cargo pips, post SVG, stick SVG and map frame (real canvas underneath). Retain mobile compactness and current controls; no mock data. Existing non-Studio screens retain C-Lite system styling.

P7: Studio is visual grammar, not a fixed-size template. In compact combat omit decorative slashes and redundant marks, prioritize readable live numbers/illustration/state; larger loadout cards show actual cost and stats, selected slots are removable, footer remains accessible. Playground uses actual training telemetry, target reset and shared action family. Keep accepted match fan and OP unchanged. Verify small-screen clipping and task completion, not just class presence.

P8: compact live hero card uses dedicated header and two full-width segmented rows, explicit text not pseudo-element values. No forced Studio portrait column at phone scale. Keep track and every segment inside padded frame, check real text bounds and multiple live display states. Studio preview unchanged.

P9 live refinement: permanent mech portrait and level are the identity focus; only EXP remains in corner. No duplicate HP or form text; world overhead health and visible transformation convey combat state. Preserve compact boundaries and upgrade actions; Studio reference unchanged.

Studio P10 logistics candidate: producer selects C (solid directional arrows) and requests internal UI styling. Functional symbols use warm ivory/two-tone angular plate, one seam and triple slash, exact 180° inverse, existing segmented ring. Compare 54px normal/active/blocked and 44px label-free with old illustration on bright/dark surfaces. Active arc is a visual sample, not a new cooldown mechanic. Studio-only; runtime illustrations and controls unchanged pending producer acceptance. Combat skills, transforms and units retain existing illustration grammar.

P11: producer accepts P10 vector pair for formal HUD, sharing the exact glyph. Normal cyan, held amber full ring (no timed arc), disabled dim; no duplicated capacity on buttons. Studio keeps old art comparison. Playground adopts compact matching portrait/telemetry and real speed segments, FPS and target count; shared thumb hierarchy and original inputs. No other art or opening changes.

B3: approved individual clite unit derivatives are the sole binding for Army Loadout, live HUD and legacy deck via src/unit-portraits.css. Remove superseded standalone hud-units-v3 and hud-art-v2 atlases; retain mixed utility sheet for still-used HQ/outpost/health/level/cargo/alert cells, no old unit/hero binding. Preserve approved originals and skill art.

Campaign · v0.5.454. The report uses the U4 Ash V2 ink plate. The flight HUD and transform action share the production Vanguard A2 key render via the C-Lite build. Keep the old fighter source archived. The chart and world pointers share target silhouettes, outline shapes and danger colors.
