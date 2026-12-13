# Opening / cinematic Title asset intake
Independent from the core game 2D art library. [Opening brief](../../docs/modules/opening.md) controls shot direction, timing and producer acceptance. Source intake for newly approved original files: sortie/ (by shot), title/ (logo/portrait/background), portraits/ (pilot/operator cut-ins). Producer approved distributing exact Take 1 on 2026-12-11; runtime public/op/audio/beyond-the-skyfront-take1.mp3. Producer supplied the full MP3 on 2026-12-11 (commit 8cb268f, blob e57492b49257e8f4d80c6609a1758adaf18ae127); duplicate extension normalized without re-encoding. 2,437,295 bytes, 104.736s raw frame duration; do not publish other private audio. Confirm applicable source/Suno rights before commercial release.

The existing runtime images are already physically separated under public/op. Preserve their exact paths and shot registration; the following is an inventory, not a new visual acceptance or permission to alter accepted shots. Some high-resolution originals are not available in this repository; these runtime derivatives must not be described as original source masters.

| Existing runtime path | Purpose / status |
|---|---|
| public/op/hangar.jpg, sky-horizon.jpg | Earlier OP Lab background plates. |
| public/op/pilot.jpg, operator.jpg | Earlier portrait source/experiment images; retained. |
| public/op/pilot-overlay.webp, operator-overlay.webp, cockpit-frame.webp | Portrait and cockpit plates reused by OP Lab and formal Sortie; currently under refinement/shot gates. |
| public/op/sortie/fortress-bow.webp, gate-bow.webp | Formal exterior and gate layers; preserve approved shot. |
| public/op/sortie/guide-painted.webp | Guide tunnel painting; middle-shot refinement. |
| public/op/sortie/throttle-console.webp, throttle-grip.webp | Separate throttle artwork; middle-shot refinement. |
| public/op/sortie/tunnel-painted.webp, plane-layer.webp, sky-hd.webp | Registered launch environment and aircraft layers. |
| public/op/sortie/launch-9.webp, launch-atlas.webp | Retained earlier launch poses/reference atlases. |

Title assets are not yet individually registered here; do not infer a finished title. Newly approved OP/Title masters enter this track only. Opening developers may reference core procedural assets for cinematic gameplay shots, but no duplication of game HUD art into this source tree, no automatic promotion to game portraits, and no change to main game entry without acceptance.

P2.14 flight candidate: existing registered sky-hd.webp reused unchanged for far background; independent runtime-generated cloud sheets and optical layers in src/sortie-flight.ts (not AI-painted masters). No new binary intake; producer flight art acceptance pending.

P2.26 candidate cut-ins: reuse public/op/sortie/throttle-console.webp and throttle-grip.webp without changing their bytes or original registration. New FCS glass/reticles and local thumb/switch motion are runtime layers in src/sortie-salvo-cutin.ts, not new AI masters. Await producer review before any new asset intake.

P2.27 supersedes P2.26 local cutout motion: intact grip inverse raster warp, near-frontal FCS display; same approved source bytes. Reference https://gundam-official.com/seed/seed/story/detail.php?id=33 only for multi-lock visual hierarchy, no external pixels imported. Candidate pending producer review.

P2.28 supersedes P2.27 pixel warp and flat display: original painted console housing with projected emissive glass; full glove and red control cap are separate cached runtime rigid layers, with underpainted hidden mechanical surfaces. Original source bytes unchanged; no new approved master. Candidate pending visual review.

P2.29 candidate: `art/op/sortie/release-key-poses-p2.29.png` (2172×724, original generated two-cel sheet, blob c75e407b89586f7af861589155fe68eced21dc34). Left ready, right side key depressed inward by thumb. `scripts/build-sortie-art.mjs` produces two 720×480 WebP runtime derivatives, no hand/button segmentation or warp. Producer approves P2.28 left physical MFD; preserve it. Right candidate awaits visual approval, never promote to live HUD.

P3.1 Title review candidates: `art/op/candidates/skyfront-p3.1.svg` (hand-authored scalable letter outlines, no external font or tagline), `art/op/candidates/title-operator-p3.1.png` (original generated transparent independent portrait, blob 8481e62f6119573ec726e77853163ea66ae2c47b). Build copies SVG and creates trimmed WebP under public/op/title. Only Title uses new Operator; locked OP portraits and game HUD unchanged. Pilot reused from existing overlay; no new master claim. Pending producer acceptance.

P3.3 candidate: `art/op/candidates/title-cast-p3.3.png` (1774×887 transparent original, blob 7b703c67f71d213e7e406d9f9acdbab65ac0a998; two separate non-overlapping production cels). Original OP male/female references unchanged. Build generates individual 720px open/closed cels, local registered eyelid artwork only; lossless `op/sortie/operator-rose-p3.3.webp` is a costume-only derivative of existing operator.jpg for formal cut-in, not a new master. Producer review required before approved asset intake.

P3.4 candidate derivatives: `op/sortie/operator-rose-p3.4.webp` corrects visible body-panel mask using original operator.jpg; original face and shot registration retained. `op/title/{pilot,operator}-hair-p3.4.webp` are generated nine-cel atlases from P3.3 source, tapered local hair deformation and alpha-correct interpolation, separate from original masters. No new approved art intake.


P3.5 retires P3.4 full-head hair atlases from runtime after producer rejects crown motion. Existing master unchanged. Lossless 600px registered open/closed cels and small Operator free-lock patch only; pilot hair fixed. P3.4 rose cut-in accepted and preserved.


P3.6 candidate independent hand-drawn hair-tip cels: `scripts/sortie-cast-motion.mjs` contains original registered vector drawings, five per character including independent in-betweens, composited over the unchanged P3.3 portrait master. Generated `op/title/{pilot,operator}-hair-drawn-p3.6.webp` lossless strips. No deformation or AI master claim. Await producer visual acceptance.


P3.7 supersedes P3.6 drawn hair cels. Original P3.3 painted portrait master retained; two traced free locks per character, local underpaint and seven root-anchored composited patches generated by `scripts/sortie-cast-motion.mjs`. Runtime `op/title/{pilot,operator}-lock{0,1}-p3.7.webp`. No new master promotion. Candidate motion awaits producer review.


P3.8 extends original-art hair motion: four pilot / five Operator independently registered lock atlases, each with seven cached poses plus exact erase-mask strip; `op/title/{pilot,operator}-lockN-p3.8.webp`. No new master promotion. Candidate visual acceptance pending.


P3.9 candidate: supersedes P3.8 crop registration. Original painted master unchanged. Generated `op/title/{pilot,operator}-motion-p3.9.json`, registered lock atlases, neutral open cels and blink delta atlases. Full-pose union bounds and alpha/mask audit; no manual runtime rectangle offsets or new master promotion.


P3.10 runtime motion accepted by producer 2026-12-12: source matte cleanup and complete local pose strips, eye-only blink; original P3.3 master unchanged. Preserve generated registered manifests/atlases and original bytes; no new source-master promotion inferred from motion acceptance. Reusable workflow and QA gates in docs/modules/opening.md.

P3.11: `art/op/candidates/skyfront-logo-{a,c}-r2.svg` are reconstructed R2 vector candidates from the reviewed A/C outlines, stronger keyline/depth and C compact crest. Build copies into `public/op/title/`; no raster/font dependency or approved-master promotion. B rejected. Actual Title acceptance pending.

P3.12: producer selects A direction; `art/op/candidates/skyfront-logo-a-r3.svg` is a focused editable derivative of A R2, exact letter outlines, deep navy edges and Vanguard-inspired emblem. Build validates and copies to `public/op/title/skyfront-logo-a-r3.svg`. C R2 and A R2 retained. No final-master promotion until R3 visual acceptance.

P3.13: `art/op/candidates/skyfront-logo-a-r4.svg` replaces only A R3 aircraft and contrail paths with hand-authored front-quarter vector geometry; runtime `public/op/title/skyfront-logo-a-r4.svg`. Exact non-aircraft art protected at build. R3 remains archived; no final promotion before device review.

P3.14: `art/op/candidates/skyfront-logo-a-r5.svg` is the exact R3 airframe/wordmark with only twin nozzle-registered trails changed. R4 rejected; R3/R4 remain archived. Build validates and copies R5 into `public/op/title/`. Candidate, not approved master.

P3.15: `art/op/candidates/skyfront-logo-a-r6.svg` preserves accepted R5 geometry and translates only the aircraft/exhaust group upward 32 SVG units. Build validates exact remainder and copies R6 into `public/op/title/`. R5 retained; candidate pending spacing approval.

P3.16: producer formally approves A R6 static logo. Exact original SVG copied unchanged to `art/op/title/skyfront.svg` (canonical master); build asserts byte equality with R6 and generates `public/op/title/skyfront-r6-wordmark-mask.svg` from its eight glyph outlines. Runtime R6 SVG binding unchanged. Glint/spark are separate CSS effects awaiting device approval. No approved portrait changes.

P3.17: inline `title-fx-wordmark` clip in sortie.html exactly matches canonical R6 clip; build asserts equality. Separate optical layers, no master edits. Older generated mask retained for compatibility.

D02 dialogue candidate: art/op/candidates/operator-mouth-d02.webp (252×50, three cropped independently generated mouth cels from 2106×747 review sheet, WebP q90). Full sheet retained in producer chat, not an archived original master. Vite imports the strip only in Dialogue Studio; approved P3.10 neutral source unchanged. Rigid registration and skin seam matching, not deformation. Candidate pending visual acceptance.
