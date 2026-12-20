# Opening & Title — Sortie production brief
Producer approved isolated formal OP/title on 2026-12-11. This does not pass the core combat gate. Producer accepted the opening and title on 2026-12-12 and authorized P4.1 main integration. Root is production launch. /sortie.html?mode=game preserves the previous clean player, /game.html opens the playable battle, /sortie.html retains the previous timeline and /op.html is the legacy Lab.

## Battle radio C02 · 2026-12-17

C02 approved for production from v0.5.337. Root, index.html and game.html?prepare=1 use the same 15 P02 radio calls as radio.html. R12 supplies the event catalog, sortie and results. Explicit voicePool comparisons retain their original behavior and previous C01/C02 review links select C02. Plain Playground remains quiet.

src/battle-radio.ts binds exact takes to 40 ms exposures. src/radio-face.ts renders five cels per expression. Keep Rose composed on critical calls and Ash's speech centered on takedown A/C. Preserve the current five Ash battle recordings until specific replacements are approved. Re-time only changed takes and recheck the matching radio hashes in scripts/runtime-comms.mjs.

## New cast review (2026-12-15)
Producer requests a static first pass in the OP lab. Use /sortie.html?cast=new (append &preview=title for direct Title) and /battle-sortie.html?cast=new for the Hub insert. Existing timing, soundtrack and launch/formation assets unchanged. New pilot, helmet and Operator PNG masters are normalized into alpha WebP at build; no legacy blink/hair patches applied. This historical comparison uses static portraits.

## OP V2 U4.1 · 2026-12-16

Producer approved U4.1 as the default opening and title at / in v0.5.297. /op-v2u.html shares the approved cut with review controls. The game uses the existing skip, music, replay and Hub handoff. Use ?cue=salvo to start at 26.84 s and append &cut=u4 to compare with the previous visor. Both irises shift once under fixed lids. The four reflections turn from diamonds to squares for 150 ms each, with a brief amber glint. Keep their original staggered placement. Tap to show 入场 and 齐射 shortcuts. Use ?cut=u3 for the earlier valley. Preserve Take 1 and all 15 boundaries. Earlier cuts are available only in review. Battle rules stay unchanged.

Keep mountain skirts outside the cinematic corridor. Use battle variants for the six crossings, bases, districts, repair sites and both armies. Preserve the long river paths and raid staging. The R4.3 body uses D4 and a seekable action sample at the original 24.56352 s hit. Astra 07 retains A2 KEY paint with a higher orbit and satin finish. The helmet insert uses the existing pilot painting, staggered visor reflections and the original hand drawings at 28.805 s. Keep the eyes readable and clear both insets before the wide shot.

U4 times three strong gusts to the 12 s portrait cycle. The first crests during the reveal, with the operator 105 ms behind. Reduced motion still holds frame zero.

## OP V2 U3 · 2026-12-16

Use /op-v2u.html?cut=u3 for this cut, or &preview=title for its idle loop. Add &cut=u2 for the previous restrained animation or &cut=u1 for the original wind comparison. Preserve T's 15 shots, soundtrack, title placement and U2 breathing. This integration belongs to the new OP, with production root and Sortie unchanged.

The two approved ink plates drive Ash V2 and Rose V4 in src/op-v2/cels/. Both use the same absolute visual clock, 360 exposures at 30 Hz and precomputed angular responses. Each portrait worker draws on demand. While busy it skips intermediate requests and converges on the latest seek target. Inline rendering uses the same rig if workers or offscreen canvases are unavailable. Reduced motion holds frame zero with no breathing. The pilot has extra headroom for the lifted crest. Protect the operator's narrow hairline splice, headset and cheek registration.

Run REVISION=U node scripts/review-op-v2.mjs after the build. Verify reproducible poses, protected regions, audio, replay, previous entries and both orientations. Review mobile performance and silhouettes on a physical handset before changing production.

## OP V2 T · 2026-12-15
Review /op-v2t.html or /op-v2t.html?preview=title. Take 1, 15 boundaries and the strike at 24.564 s stay fixed. Between 23.290 and 24.461 s the illustrated eye and fist share one soft-edged foreground plane. The hand enters 212 ms later and both clear before contact. The live shot tracks right. Salvo keeps the paired panels.

The producer saw bright blocks on both silhouettes in a rotated phone browser. Generate T-only lossless mattes directly from the approved V2 masters. Check the connected alpha region and decoded RGBA. Use a single 2D canvas per actor without CSS drop shadows or masks. Follow P3.10 registration with complete cached local redraws. Four pilot and three operator locks each use 13 ink and shade poses interpolated from authored contours. Keep headset, crown, costume and face plate fixed. Blink cels are independent. Avoid portrait texture displacement and separate flyaway strokes.

After build, set REVISION=T and run node scripts/review-op-v2.mjs. Check the mobile return seek, changed pixels inside the allowed regions, actual compositor settings and 15-shot playback. Recheck the silhouette on physical iOS before acceptance.

## OP V2 S · 2026-12-15

/op-v2s.html adds Studio to R's Reel. The launch, music, shot boundaries, Title blocking and prior routes stay in place. No production promotion. Review with CHROME_CHANNEL=chrome REVISION=S FULL_TAKE=1 node scripts/review-op-v2.mjs after build.

- Stage the three releases in separate lanes, inherit bay velocity and settle before dispatch. Render additional landscape and batched detail only on the OP stage.
- wingbeat.webp is an experimental atlas based on the R illustrations, with back wings and unlit sockets. Animate the lens and hilt inside diagonal apertures before the strike. Preserve 24.56352 contact on the actual A2 rig. Sample the trail from the blade in world space. Reframe the existing two salvo cels.
- Use one continuous shared-vertex surface per original cast-v2 portrait, with a separate lid texture. Protect the entire headset and boom from hair motion. No extra drawn strands. Keep the R portraits isolated for comparison.

## OP V2 R · 2026-12-15

/op-v2r.html constructs Reel without Studio. Add ?preview=title for the silent idle view. The two new transport cues seek within the same Take 1 audio. Keep both this and /op-v2.html separate from formal until review.

- Ten experimental WebPs in public/op/direction follow the new cast and A2 KEY references. Rear ignition and wheel projection use the guide painting's vanishing point. The 13.838 vocal changes viewpoint to the departing jet. Its terminal framing matches the old formation join. Do not reuse the three-quarter painting on the runway.
- The 3D rig crouches, braces and follows through, with two illustrated close-ups straddling 24.56352. Retain 28.805 and all other raid and salvo cues. R7 escorts and original Title staging remain. Cast animation uses the confirmed cast-v2 portraits, independent masks, wind curves, eyes and breath. No external animation runtime.
- Only V2 R falls back to the native media clock if AudioContext is absent. Read the existing bundled MP3 URL, validate 104.712 s and use the measured Take 1 menu cues. NATIVE_TAKE=1 with REVISION=1 exercises this path in Chrome.
- npm test covers trajectory. After build set REVISION=1 for scripts/review-op-v2.mjs. Use FULL_TAKE=1 to exercise post-song idle, and optionally pass the deployed base URL. Physical phone assessment and art sign-off remain open.

## OP V2 Lab · 2026-12-15

Use /op-v2.html from Workspace → 演出与角色. Tap to reveal transport, Space to pause. The lab passes its own direction into the existing opening and 3D player. V2 R shares the player with separate direction. Do not promote without producer acceptance. The separate static cast reviews remain static.

- Use cast-v2 pilot-helmet for the launch link, pilot for Title and operator for both. Register cels in 760-high portrait coordinates. Mouth exposures follow the cut-in, with no new voice audio. Keep approved A2 KEY / R7 models and original layered launch art.
- Share sortie-timeline, salvo and raid clocks, PCM-derived Title cues and the full official Take 1. Maintain callback at 33.468, wingmen at 34.745 and Title at 36.43721. New tracking rejoins the climb before the cloud handoff.
- After build run node scripts/review-op-v2.mjs with Playwright Chromium. Optional CHROME_CHANNEL=chrome, FULL_TAKE=1 for song-end idle verification. Pass the Pages base URL including trailing slash to review online. Physical phone performance and visual sign-off require separate review.

## Director intent (approved)
Sortie ritual → soft painted-to-live formation → hero breaks formation and dives alone → combined-arms battlefield → ground-form engagement → airborne reverse transformation and climb → all-out missile salvo → rapid forward surge → wingmen return → continuous dynamic title. Producer accepts P2.12 overall rhythm on 2026-12-11; action continuity revision approved, latter shots not art-locked. Player feels like pilot/commander, not spectator of a model reel. No new lore lock. Male pilot, female operator. Music first: establish arrangement sections, vocal phrases/rests, measured beats and emotional accents BEFORE assigning shots; listen to the actual cut, then refine timings. Do not equate structural boundaries, lyric alignment, downbeats and audible accents. Producer approval locks shots; runtime coverage does not.

## Take 1 music map
Beyond the Skyfront Take 1, Suno f19af22b-5e2a-40fd-b0c2-713db47f2368 (cover source 8ee5a7db-f255-469a-8ab5-f04efd4af143). 141.5 BPM, 4/4, Bb major; average bar ~1.696s. Suno analysis: A 0–13.44, B 13.44–26.56, C 26.56–61.76 (structural labels, not exact chorus entrance). Full track 104.712s decoded target; play from zero. LOCK: vocal entry/launch exit flash 13.838s, launch end 16.07306, original measured title reveal 33.04402 retained as reference; P2.24 trial Title at 36.43721 (two-bar extrapolation, not measured). Ground sequence through cloud exit is producer-accepted and locked in P2.23. Title anchor remains provisional until aerial climax review.
- Measured downbeats after launch: 16.07306, 17.76965, 19.46712, 21.16679, 22.86571, 24.56352, 26.26065, 27.95679, 29.65252, 31.34821, 33.04402. Useful mid-bar accents: 18.61817, 20.31690, 25.41225, 27.10931, 30.50042, 32.19619.
- Word alignment: phrase ends 18.495, next starts 20.240; subsequent phrase 22.073–26.507, next 27.081–29.844, next 30.225–33.341. Suno listening agent instead estimates first rest ~18.6–19.4 and perceives an instrumental/percussion build ~29.65–33; conflicts with alignment, so these are approximate listening hypotheses, NOT confirmed vocal-free intervals. Both support a cadence near 26.56 and strongest arrangement entrance near 33; verify actual soundtrack with producer before locking new cuts.
- Original MP3 supplied by producer (8cb268f), exact blob e57492b49257e8f4d80c6609a1758adaf18ae127, 2,437,295 bytes; public/op/audio/beyond-the-skyfront-take1.mp3. Approved distribution only for this take; verify source/Suno commercial rights before release. Preserve same-origin decode, song-zero hardware audio clock, mute persistence and local fallback. Never substitute music or signed URL.

## Shot map — locked first six / proposed music-led latter six
| Song seconds | Shot / treatment |
|---|---|
| 0–2.50842 | 01 fortress above cloud sea; organic atmosphere, painted bow and lift jets |
| 2.50842–5.89204 | 02 armored bow gate opens; pressure, dormant cabin |
| 5.89204–9.28006 | 03 tunnel guide lights near-to-far, red |
| 9.28006–10.97617 | 04 helmeted pilot, opaque operator cut-in |
| 10.97617–12.67612 | 05 illustrated grip/lever, red-to-green instrument |
| 12.67612–16.07306 | 06 layered catapult; 13.838 vocal/exit sync; continuous attitude and exhaust |
| 16.07306–18.61817 | 07 soft bridge: outgoing painted sky/craft silhouette blends under cloud/airflow into distant rear-oblique live 3D formation, wingmen join |
| 18.61817–20.31690 | 08 lead banks/pitches into solo dive, wingmen remain above; cloud occlusion reveals a vast three-front battle panorama with both bases, bridges, districts and ongoing combat, then follow hero toward drop |
| 20.31690–22.01625 | 09 accelerated banked curve beyond the active fronts into enemy rear |
| 22.01625–23.29016 | 10 compressed sequential airdrop; each landed unit immediately disperses and shoots |
| 23.29016–24.98788 | 11A transform, land, dash, one saber swing on 24.56352 downbeat cleaves three staged targets; brief follow-through, no post-hit walk |
| 24.98788–27.10931 | 11A sustained powered climb, reverse-transform, cloud crossing on 26.26065, emerge and level into attack camera |
| 27.10931–28.805 | 11B encounter, four enemies already visible during cloud exit; sustained lock and dual cut-ins |
| 28.805–30.078 | close release, three staggered waves |
| 30.078–32.19619 | wide fan-out and moving missile chase camera |
| 32.19619–33.468 | enemy evasion/impacts, original 33.04402 accent used for hero surge |
| 33.468–36.43721 | callback and formation return; wingmen approach from rear/outboard on separate 3D formation lanes, enter on second through at 34.745 |
| 36.43721–39.83040 | trial Logo and staggered title reveal; preserve prior relative timings |

07–12 producer-approved overall rhythm and revised action chain; new internal subcuts provisional until music/render review. Check each section with music; use phrasing and strong accents, not cuts on every beat. Protect six accepted shots (0–16.07306) and vocal timing, including existing art registration, camera, organic atmosphere, illumination, throttle and launch motion. Do not redesign them.

## Cinematic rules (approved direction)
Use OP-specific render layer: 30–60° oblique coverage near game’s designed 45° angle, varied distant/rear tracking; no long level close-ups or isolated model showcases. Prioritize silhouettes and combined-arms choreography; light, shadow, layered smoke/clouds, tracers, explosions, foreground occlusion, localized illumination and air motion support composition and conceal limited mesh detail without hiding key actions. Original painted plates for sky/atmosphere, actual procedural models for action; preserve approved design/livery. No gameplay/balance or asset pack changes. Title shares shot 07 flight environment and formation logic; continue flight instead of hard-loading a new background. Safe 16:9 mobile framing, skip and functional menu only, audio stops on game navigation. Limited layered portrait movement, not promised Live2D.

## P2.23 aerial climax — producer-approved scope
- Lock 0–27.10931 (P2.22 dive, drop, cleave, climb accepted); do not modify game, HUD, music or early footage. P2.24 producer accepts extended aerial rhythm and camera sequence through 33.468; protect it. Title 36.43721 remains provisional; producer defers exact logo/character cue polish.
- Four staggered enemy aircraft, original Vanguard mounts. Stylized Japanese mecha missile circus: 32 independent cinematic missiles (8 per target, not live payload), actual animated magazine hatches, three overlapping waves, irregular fan-out in depth, bending and converging into assigned targets, soft expanding age-faded smoke ribbons, staggered blooms and fragments. Preserve silhouette and avoid a screen of parallel lasers.
- Left fire-control cut-in (four acquiring diamonds becoming lock squares); right animated gloved thumb physically depresses launch key. P2.28 physical painted MFD with perspective-registered scope/glass/spill is producer-approved and locked. P2.29 right insert: new matched independently painted full cels, ready and thumb pressing side key inward; switch at 28.805 and hold through fade, only localized optical flash. No deformation/cutouts or downward part movement. Reference official SEED Phase-35 still for readability, not assets. Reuse approved console plate unchanged; new right cel sheet is a candidate pending producer acceptance. Windows stagger and clear before the full barrage peaks; omit extra face panel initially to avoid covering missiles.
- P2.24 provisional timing as above; retain 33.04402 reference. Camera passes: encounter, lock, close release, wide fan, moving missile chase, enemy impact, surge; world positions persist across cuts. Four enemies already rendered when ascent sky first appears. Extended cut-ins retain original timing and footprint; P2.29 retains original cut-in timing/footprint, left MFD and all accepted choreography.
- Deterministic song-clock trajectories, pooled geometry, seek/replay regression, check actual phone legibility and shader performance. Full Title assets and soundtrack continuation later. Normal entry unchanged.

## Checkpoint
P2.22 v0.5.43 Pages/Take 1 verified; 39 OP tests, 338 total passed, 3 historical audio/mech failures; prior browser review 22 pass/4 historical fortress pixel-repeat failures. P2.23.1 v0.5.47 Pages/MP3 verified, 42 OP tests pass. P2.24 v0.5.49 Pages/exact Take 1 verified, 44 OP tests pass; producer accepts cameras and rhythm. P2.25 v0.5.51: Suno word alignment confirms second through begins 34.745s (first at 33.975s). Bilateral off-frame approach and eased entrance keyed to 34.745, settle at unchanged 36.43721; exact Logo/portrait/menu cues still provisional. P2.25 deployed/exact Take 1 verified, 45 OP tests pass; producer confirms lyric cue, rejects projected trajectory. P2.26 v0.5.53 corrects wingman world-space paths and refines two cut-ins using accepted registered paintings. P2.26 deployed/exact Take 1 verified, 46 OP tests pass. P2.27 v0.5.54 Pages/exact Take 1 verified, 48 OP tests pass. P2.28 v0.5.56 deployed/exact Take 1 verified, 48 OP tests pass. Producer accepts left MFD, rejects downward right press. P2.29 v0.5.58 independently painted side-press cels; build/Pages succeeded, browser 22 pass/4 failures; producer accepts right, both cut-ins locked. P2.30 v0.5.59 refines only aerial destruction: first actual missile contact, hot opaque-centered expanding fire, short forward tumbling hull with engine off, irregular panel debris/hot sparks, delayed swept smoke; retain all previous cues, models, assets and trajectories. CI/Pages/producer device review pending. Earlier milestones retained in Git. See art/op/README.md for independent asset intake.

P2.30 aerial destruction accepted by producer; protect both cut-ins, aerial climax, callback and all timing. P2.31 producer-requested exception to earlier shot locks: gate pressure and independent shake, touch-only launch compositing optimization, throttle crop coverage, level progressive airlift braking, forward diagonal ascent and remove fake underside gas. Preserve source artwork, cargo timing, cleave, cloud and all music/shot anchors. No game/HUD changes. Actual phone frame pacing/visual review required.

## P3.1 actual Title production
Producer accepts P2.31 and advances to Title; protect all OP shots and callback. Begin with two established roles (helmeted male pilot, female Operator), no placeholder Rival or new lore. Original vector SKYFRONT only (no unapproved subtitle), independently generated Operator high-collar navy/ivory/amber uniform for Title only, reuse pilot portrait; title candidate assets in art/op/candidates, separate runtime derivatives; never crop whole concept boards. Preserve live sky and three-plane formation, foreground portrait layers left/right (P3.1 comparison, superseded by P3.2 trial), C-Lite charcoal/steel/blue controls using actual shared marks, Start Game/replay/fullscreen. Keep provisional beat grid until music-led review; full-track continuation implemented in P3.2 trial. No normal entry change. Candidate only until producer acceptance.


## P3.2 title composition and musical reveal
Producer approves grouped cast direction. Keep male pilot in front, Operator behind on left; original wordmark and C-Lite menu share a right-side optical axis (not global center). Preserve all formation world paths and exact callback endpoint; ease a real camera/target truck and slight pullback after 36.43721, keeping aircraft upper right. Three menu slots have fixed geometry and sequential quarter-note entries near 38.55811, 38.98196, 39.40629. Decode-based transient refinement within ±80ms only, grid fallback for silence/weak accents; this is an onset heuristic, not verified drum transcription. Full Take 1 continues beyond 39.83040 timeline end with the original hardware clock, dynamic title holds, replay/navigation stop the source. Legacy OP Lab audio trimming unchanged; local matching short cut still accepted. Composition, actual audible sync and device render await producer/CI review. Protect all prior shots, art and music cues.


## P3.3 living Title and unified cast
Producer accepts P3.2 direction and authorizes Operator costume change in pilot cut-in only. New transparent production sheet (separate unhelmeted pilot and rose Operator), identity reference public/op/pilot.jpg and operator.jpg, not P3.1 candidate face. Candidate runtime cels cropped on fixed equal halves, local hand-registered eyelids, tapered hair-tip movement and asynchronous blink schedule from song/idle visual clock; no whole-face warp. Preserve original cut-in composition/face by local costume panel repaint instead of regenerating the accepted shot (lossless derivative, source intact). Navy collar, ivory trim, amber badge, low-saturation rose body. Higher formation via post-callback aim change only, bounded independent station-keeping; logo size and all other OP cues unchanged. Actual device acceptance pending; no automatic source promotion.

## P3.4 coordinated flight and cast refinements
Producer reports cut-in still looks old and requests more natural hair plus a coordinated right bank on title transition. Keep approved original cut-in face/registration; repaint the visible body panels, preserve navy collar, headset and gold trim. Existing P3.3 title cast retained; nine offline alpha-correct local hair deformation cels per character with registered independent eyelids, 24Hz playback, reduced-motion neutral pose. No whole-face or torso deformation. Title-only aircraft travel toward screen-right (-X), climb, bank and nose-up with staggered lead/wingman cues; independent cruise resumes, camera and callback handoff preserved. No source promotion or other OP changes. Producer visual acceptance remains required.


## P3.5 hair correction
Producer accepts P3.4 formation and cut-in; lock both. Rejects moving crown as unnatural. Supersede P3.4 full-head hair atlases: both crowns, hair roots, headset and face fixed, male short hair static. Female loose lock below jaw only, tip bend from fixed root, 5 source pixels maximum, small lossless patch atlas; no idle whole-portrait translation. Keep registered blinks. Browser regression compares identical crown pixels across exposures. Art, menu, music, shot timing and gameplay unchanged. Producer visual review required.


## P3.6 cinematic terrain and drawn hair exposures
Producer requests visible but refined hair movement for both leads, independently drawn instead of deformation, and authorizes OP-only landscape changes. Five original locally drawn tip silhouettes per character (including two independently drawn in-betweens and stationary root seam fade) replace P3.5 warp, staggered uneven holds; crown, face, headset, uniform and locked cut-in unchanged. Cinematic landscape uses its own continuous terrain, naturally bending channels and roads, fields/woods and extended relief; preserves six bridge anchors, actual models, raid coordinates, camera and music boundaries, no gameplay map change. Phone visual review required.


## P3.7 close terrain and registered hair layers
Producer accepts P3.6 wide landscape; rejects near texture/detail, intersecting tanks and drawn hair tips. Preserve geography, camera and far fields; feather original high-resolution terrain grammar over central area using cinematic roads and banks, add material relief, water pattern, multi-part vegetation and local contact shadows. Shared swept panorama stations avoid each other, buildings, barriers, banks and reserved raid corridor; remove redundant local extras without changing hit timing. Original portrait hair locks traced into independent layers, hidden skin reconstructed locally, fixed roots with staggered gusts and seven cached local patch poses per lock. No whole-head or face warp, no rejected vector hair. Device visual review required; no gameplay changes.


## P3.8 final dressing and multi-lock motion candidate
Reuse the actual game's woodland geometry and materials with cinematic-specific clustered positions, higher valley density and swept actor clearance. Preserve accepted far landscape and raid. Ground atlas adds fine soil variation, soft baked canopy shadows and small stones. Pilot four locks, Operator five; original painted hair, independent rooted poses, delayed gust and recovery, per-pixel erase/replacement strips so neighboring locks do not cancel each other. Build rejects inactive masks. Crown, headset, blink and accepted shots protected. Device visual review required.


## P3.9 full hair registration audit
P3.8 battlefield accepted and locked. Producer rejects remaining title hair cut omissions. Replace polygon extraction with compact continuous neighborhood sampling around nine individual free-lock tips, avoiding connected hair mass holes; source master retained. Generate crop from the union of all full-pose pixel differences with padding and manifest, reserve crown/eyes, use exact independent masks and validated blink delta; stricter blink-only export trial withdrawn after failed build checks. Build verifies all exposures, no overlapping masks or new deep interior alpha holes, lossless atlas alpha/mask roundtrip. No other OP or game change. Device visual review required.


## P3.10 — accepted dynamic portrait production standard (2026-12-12)
Producer confirms final hair refinement on device. Lock P3.10 motion and P3.8 battlefield together with previously accepted OP shots, formation, rose cut-in and soundtrack cues. This is motion acceptance, not blanket Title/menu or main-entry acceptance.

Reusable workflow for painted portraits and local cut-ins:
- Preserve the original master and registration. Clean the runtime alpha matte before motion extraction: connected silhouette, weak-alpha remap and detached fringe removal. Do not alter facial identity, crown, hair roots, headset or costume to hide defects.
- Animate only genuinely free locks, not whole head or uniform; retain fixed roots and local underpaint. P3.10 uses four pilot and five Operator locks, seven cached poses each, separate eye-only blink, staggered gust/recovery with quiet holds. Neutral pose under reduced motion. No synchronized oscillation or whole-portrait warp.
- Compute the full union of all pose pixel differences plus 4px padding at source resolution. Export disjoint complete local pose rectangles (including both old and new silhouettes), not sparse erase masks or frozen edge pixels. Clear the complete registered rectangle before replacement; redraw neutral base and changed poses. Keep coordinates in generated manifests, never manually align runtime crops.
- Audit decoded alpha and visible RGB, atlas dimensions/registration, crown/costume invariance, eye-only blink, no new interior holes, no detached alpha, and fourteen mixed poses per lead. Inspect neutral and extreme composites against the actual background at source and target scale; inspect motion on phone and desktop. Visible quality gate overrides a passing asset build.
- Retain generation in scripts/build-sortie-art.mjs and scripts/sortie-cast-motion.mjs, runtime in src/sortie-title-cast.ts; 600px runtime cels from 887px sources. Cache poses, update only changed pose keys. Reuse this method where appropriate, but choose independently painted full cels for large structural/hand movements (P2.29). Do not revive rejected P3.4 crown warp, P3.6 vector tips or P3.8–9 sparse-mask variants.

P3.10 v0.5.74 commit 85a7352: Build and deploy succeeded (run 48914259396); Opening Lab review 25 passed / 5 failed (run 48914259456: four bow/organic-air seek pixel-repeat assertions and one desktop bundled-audio mute persistence test). Do not claim all tests pass. Producer visually accepts hair; no runtime changes needed for this documentation checkpoint. Next: full music-led OP-to-Title continuity and menu/entry review, without modifying locked content or changing normal game entry until explicitly accepted.

## P3.11 logo review
Producer rejects B military emblem; retain A retro airframe and C modern heroic crest. Integrate both R2 independently editable, font-free transparent SVG candidates with identical optical width on existing Title. Default A for review, C selectable via footer; VIEW TITLE and `?logo=c&preview=title` direct preview, selection alone never seeks or changes audio. Preserve accepted cast, formation, cues and three existing actions. No source promotion or normal entry changes. Select logo on actual device before menu refinement.

## P3.12 A R3 sky contrast
Producer selects A retro direction over C, requests improved sky/cloud legibility and identifiable aircraft. Preserve eight glyph path geometries, overall asymmetric composition, proportions and Title optical axis. Stronger navy keylines, darker lower blue enamel, defined silver values, restrained stage-relative shadow. Redraw upper-right original fighter emblem using accepted Vanguard long nose/canopy, swept wings, twin nacelles and tailplane vocabulary; separate cool/warm contrails. A R3 default, C R2 available as reference, A R2 retained for rollback. Build checks unchanged glyph geometry, vector-only asset, transparent unclipped phone-width raster and dark-pixel increase (proxy, not a visual acceptance). No menu, cast, formation, music, timing or main-entry change. Await producer phone review.

## P3.13 A R4 aircraft perspective
Producer accepts R3 contrast improvement but rejects the aircraft reading as top/rear view. Redraw only the aircraft and contrails in an original front-quarter oblique view, nose up-right, raised canopy, visible near fuselage side, asymmetrical projected wings, paired nacelle sides with rear outlets occluded. Contrails end behind tail. Preserve every other R3 SVG group and stage binding/layout; A R4 default, C R2 reference. Build audits unchanged non-aircraft SVG, phone-scale alpha/edges and contrast proxy. Await actual device approval; no menu, OP, music, portrait or gameplay change.

## P3.14 A R5 nozzle registration
Producer rejects R4 viewpoint, explicitly requests R3 aircraft restored with only exhaust position/direction fixed. Preserve every R3 path except cool/warm contrails. Both taper aft along local -X from paired nozzle centers (-113, ±16) in the unchanged translate(1140 376) rotate(-17) transform. Root overlaps the engine edge, avoids detached or sideways trails. A R5 default, C R2 reference; no change to letterforms, layout, cast, formation, music, menu or game. Phone approval pending.

## P3.15 A R6 spacing
Producer accepts R5 airframe/exhaust and requests slightly more separation from lettering. Translate the common aircraft-and-contrails group upward 32 SVG units only (approx. 7 px at a 300px-wide logo). All inner paths, relative nozzle alignment, colors, viewBox, wordmark, ring and Title layout unchanged. A R6 default, C R2 reference. Candidate awaiting spacing approval.

## P3.16 final R6 static logo / optical motion
Producer approves R6 static design. Exact master registered at art/op/title/skyfront.svg; never redraw or move it without approval. Generate an independent transparent mask from eight exact letter paths; CSS-only low-frequency (10s) left-to-right sheen and single restrained T upper-right sparkle anchored at (1386,471). No effect on fighter, ring, sky, cues, menu or game. Runs only while A Title visible, disabled for reduced motion; C stays static comparison. Motion visual acceptance pending.

## P3.17 visible optics correction
Producer reports P3.16 glint not perceptible. Code review found weak white-on-silver contrast and per-frame Title hide/show churn; actual iOS root cause not proven. Use registered inline SVG clip from exact R6 glyphs rather than external CSS image mask, brighter finite-width band and localized T-tip sparkle, first pass within one second and 10s loop. Avoid toggling Title visibility on every frame. TEST GLINT restarts optics without altering music when already on Title. Honor reduced-motion; C remains static. Verify actual rendered pixel differences at held phases, not only CSS properties. Master unchanged; device approval pending.

## P3.18 swift optical pass
Producer accepts P3.17 visual quality and requests a swift aviation-like glint. Only timing changes: main sweep 7.5–18.8% of 10s cycle, T sparkle 18.3–22.3%, peak 19.5%. Same colors, size, peak opacity, paths, and cycle; rest remains quiet. Explicit hidden attribute on C reference and reduced-motion display guard address P3.17 visibility regression (both projects passed pixel checks before C hide assertion). Preserve original R6 master and all other Title elements. Final tempo review pending.

## P3.19 formal menu candidate
Producer accepts P3.18 glint and approves START GAME / DATABASE / OPTIONS. Lock R6 plus P3.18 optical geometry and timing. Stack one dominant blue/silver and two quieter steel-blue vector plates on existing right optical axis; no pictorial raster buttons, no new recurring glow. Keep three musical reveal cues. START GAME goes to current playable entry unchanged; DATABASE opens a lightweight roster of existing eight approved units and two Vanguard forms, OPTIONS exposes existing opening music, fullscreen and replay; full database, mode select and global settings deferred. Native modal back/Escape/close and no new gameplay. Candidate pending actual phone review.

## P4.1 production entry and skip
Producer accepts P3.19 menu and requests main integration with unobtrusive skip. Root opens clean production Sortie (no review controls), tap-to-start unlocks browser audio; after 3s, lower-right SKIP seeks both clocks to 33.468s callback, with 70ms incoming audio gain ramp. Existing wingmen join at 34.745, Title at 36.43721 and three beat-led menu reveals unchanged. No skip once callback begins, no replay jump backwards. Start links game.html (existing Playground/deck/battle), Lab can return directly to Title. Loading failure permits direct game entry; review route remains independent. No gameplay/balance changes. Preserve 16:9 and approved artwork. Production device review pending.

## P4.2 seamless landscape opening
Producer rejects P4.1 portrait letterboxing, mandatory start and generic skip. Use battle's virtual landscape sizing with clockwise transform for portrait (native landscape otherwise), including dialog top layer and logical scrolling. Only a restrained loading rail and R6 logo before playback; no TAP TO START. Try audio resume with bounded wait; on browser autoplay denial keep OP running silently and unlock soundtrack at current timeline on first gesture, without changing cue times. Compact C-Lite SVG skip with 44px touch area, still available 3–33.468s. No static art/optics/menu/shot/game changes. Physical iOS review pending.

## P4.3 sound and navigation
Producer accepts P4.2. Production root always opens OP, one-shot explicit preview=title return removes query, reload ignores stale preview; review routes retain query. This addresses a concrete sticky-route risk, not proven device cache cause. Lower-left C-Lite speaker toggle shows audible/blocked/muted state; independent gain and local preference preserve soundtrack timeline and picture, blocked audio can unlock from gesture. Preserve legacy review audio import/clear. Split final Title row into direct REPLAY OP and OPTIONS, both use existing third cue, retain first two actions and approved composition. Physical device review pending.

## P4.4 runtime efficiency
Producer reports heat and rapid battery drain on repeated iPhone 16 OP playback. Keep locked shots, grade, effects, meshes, 1280×720 rendering and frame cadence unchanged. Cache identical launch-tail and static throttle backdrop, stable DOM writes, cached flight gradients and vector scratch storage, calculate each panorama role once and stop re-uploading stationary instances; no hidden pose work. Schedule frames only while playing or visible dynamic Title. Opt-in `?perf=1` tracks rendered frame count, launch-tail draws and cumulative render CPU wall time (not GPU power). Validate fixed-frame cache equivalence and playback/idle scheduling; physical iOS thermal measurement remains required.

## N1 audio hotfix
Safari producer report after network changes. Keep exact Take 1, hardware clock and all shot/cue timings. Larger independent download/decode deadlines, same-origin retry independent of CNB, immutable official cache separate from imported track and mute marker. Expose download vs decode failure diagnostics. Verify actual delayed MP3 and WebKit decoding; physical iOS still required.


## BS01 — Battle Sortie Studio (2026-12-13)
Producer approved a battle sortie tab within the OP Studio, without altering locked opening or gameplay. /battle-sortie.html is isolated preview; /sortie.html formal OP and /op.html legacy share navigation; production title hides tabs. Green clearance + music start, push lever, catapult, solo flight, dive, staged OP battlefield camera easing toward a 45-degree view. 8.55s, 147 BPM provisional grid, actual onset and loop not yet measured. Reuse approved OP assets and renderers, optional battle-only palette and solo camera; do not re-edit OP timeline. Approved demo candidate Break Through (Battle Loop R2 Take 1), Suno 50d876e4-14d1-41b5-889a-bf33348d0a68, 147 BPM/G minor; producer supplied the original downloaded master on 2026-12-13 and approved repository distribution for demo preview. Byte-exact runtime public/op/audio/break-through-r2-take1.mp3, 4,034,603 bytes, 178.8s, 48kHz stereo, Git blob 5d2c337c268ff4d846d340e72d04025b0932c9fb, SHA-256 0881c7d5d84c53de944177b41010803b33ffd949505394f6ba50987ae56636ab. Official source loads first with duration/size checks and a dedicated immutable IndexedDB cache; separate local import fallback never modifies opening cache. No transcoding or trimming. No signed URL in git. Commercial authorization must be checked separately. Actual live battle transition, music continuity and precise loop deferred until producer accepts preview. No real match simulation or fake HUD in Studio.


## BS02 — producer feedback
Keep accepted BS01 launch/music beats relative to green; extend pre-roll to 2.4s (9.75s total). Studio-only Hub composite reuses approved bay/room/Operator artwork, fades into dormant guide plate, near-to-far red fixture power-up, brief fully powered hold, green starts exact R2 master. Original synthesized mechanical carrier warning/low bed; no sampled franchise audio. Schedule pre-roll and BGM together on one Web Audio clock; replay/pause/seek cancel both. Paint launch tail continues over first 0.59s of live 3D sky with moving cloud occlusion; existing descent veil covers ground reveal. Actual match/HUD handoff not enabled. Protect formal OP. Review actual phone audio, art registration, motion and loop separately.


## BS03 — warning redesign
Producer rejects BS02 alarm as comical. Replace its competing noninteger pitches and short oscillatory beeps with one continuous rotor phase, sustained dual pressure calls (0.18–1.04s and 1.22–2.10s), integer harmonic horn body, restrained motor bed, stereo short room reflections. Pre-render 44.1kHz stereo before common clock starts; tail fades before unchanged 2.4s green/BGM cue. Deterministic RMS/peak, pause/seek semantics. Original synthesis, no anime audio. Physical phone listening is the quality gate. All BS02 pictures and cue times unchanged.


## BS04 — sampled warning A/B
Producer rejects BS03 and selects two CC0 candidates. Preserve complete supplied 24-bit/48kHz masters at art/audio/sortie. Build 6.5s PCM16 runtime warnings from original A (first three natural calls, gain .64) or B (three starts .32/2.52/4.72s, gain .48), with short anti-click and .32s end fade, no repitch or extra synthesis. Shared clock, A default, B selection resets timeline; failed downloads never substitute toy horn. Extend red power-up to 5.68s and green to 6.5s, all post-green beats unchanged; 13.85s preview. Original OP and R2 MP3 unchanged. Prioritize licensed samples and mixing over synthesis for mechanical/ambient sounds. Actual match integration remains gated.

B master has an oversized RIFF/data length field; original hash is preserved and only complete available PCM frames are decoded (no invented padding or source rewrite).


## BS05 — compact synchronized warning
Replace BS04 6.5s pre-roll with 3.7s; three calls at .78/1.65/2.52s; BS05's fixture-bank synchronization was rejected by producer. Shared JSON controls audio build and green boundary. A edit retains source .24–.91s attack/body and 1.45–2.04s release with .12s crossfade, scheduled .06s early to align audible onset. B retains 1.09s native warning/tail per call. Neither repitched. Distinct runtime paths, unchanged source hashes, gains, post-green choreography and BGM. 11.05s total. Build tests call RMS, separation and end fade; physical listening still required.


## BS06 — continuous independent visuals
Producer accepts compact warning duration but rejects stepped camera/lighting. Red fixtures use continuous independent progress .76–3.01s; camera has separate smooth push from .20s through green clearance, continuing during fully lit hold. No warning-triggered visual pulses or camera plateaus. OP renderGuide default retains exact previous behavior; only Battle Studio passes independent camera parameter. No audio edits, no timeline length or post-green beat changes. Regression tests enforce continuous progress and unchanged sound cue times.


## BS07 — approved warning
Producer selects B (Factory Warning Buzzer by qubodup, CC0). Lock B as default in Battle Sortie, retain A only as an explicit Studio review option; no automatic substitution if B unavailable. Preserve BS05 audio bytes and BS06 independent camera/lighting, 3.7s clearance and 11.05s total. Actual live match handoff remains separate.


## L1 — live battle entry
Producer approves BS07 visuals and B warning, requests actual battlefield with hidden edges. Deck confirmation and rematch use a dedicated overlay, prewarm existing assets and audio while choosing deck, keep early BS07 shots through sky-only animatic, switch at opaque descent cloud to the existing game scene/renderer, never render OP staged battlefield in live match. Presentation-only descent lands exactly at start() flight spawn and normal camera; freeze simulation/input until completion. Existing peripheral relief plus temporary outer scenery; no extra combat actors. HUD fades in; skip or bounded preload failure hands off to legal match state. R2 starts at green and same source continues (full-track demo loop, not verified seamless); global sound controls apply. Studio review unchanged; no OP edits. Verify real device quality.


## L2 — real descent and continuous landscape
Producer rejects L1 straight drop and hard flat HQ edges; defer Hub deck integration. Preserve locked early BS07 and B audio. Add 1.55s to live entry only, shared textured cloud overlay continuously crosses scene swap; real aircraft travels from rear landscape along descending arc with velocity-driven pitch, wake and oblique tracking camera, then eases to exact native projection and spawn. No fake battles. Textured permanent near relief and grouped trees hide hard edges during ordinary play too; temporary outer extent remains purely cosmetic. Whole-track music continuous. Actual frame review required.

## L3 — polish accepted L2 entry
Keep timing, audio and actual map reveal. Add lateral flight curvature, tangent-driven yaw/pitch, restrained banking and pull-up, exact zero-speed spawn. For mobile use reduced cinematic render resolution, lighter cloud layers, lower peripheral geometry cost and reuse static shadows while simulation is frozen; restore settings before player control. Log browser frame intervals and CPU render submission; physical iPhone GPU/FPS review still required. No OP or Studio changes.

## L4 — frame-safe handoff
Producer accepts L3 appearance; reports flash and performance concern. Keep choreography and early audio sync. Guarantee opaque sky/world frames before cloud reveal even after a stalled RAF, continue descent by visual delta (cap .25s). Do not skip landing to catch music clock. Reuse a single sky renderer, omit ground models/wingmen/enemies/salvo from live sky-only mode; never force context loss at handoff. Maintain stable framebuffer DPR, skip redundant resize. Browser metrics and real iPhone acceptance separate. No OP/Studio edits.

## Title regression guard
Producer reports incorrect Title composition (logo above cast, four stacked narrow actions) on 2026-12-13. Legacy base CSS duplicated title geometry and could override approved P3.19/P4.3 styles after Vite bundling. Remove obsolete rules; sortie-title.css is sole geometry authority. Build injects current release into Title and studio label (previous static v0.5.87 was not evidence of old build). Assert logo/cast positions, split final row, menu bounds and release label on production logical landscape and rotated portrait. No art, audio, timing, or Hub changes.

Producer still reports wrong Title on Safari with correct release label after v0.5.150; Chromium layout passed 2/2, broader opening checks 10/12 (two pixel-repeat failures). Cache not confirmed. Embed title styles in release HTML, use explicitly positioned P4.3 action slots instead of auto placement, add dedicated WebKit static layout audit and online style-release marker check. Physical iPhone retest required. No changes to shots, art, soundtrack or Hub.

## T1 — continuous production entry
Producer requests natural Title→Hub→sortie, prewarm and no repeated sound gate. Use release-inline navy occlusion, 220ms source fade and 280ms destination reveal after first real frame; reduced-motion instant, bounded escape and back navigation. Fade OP/Ready Room gain at departure. Direct Hub sortie starts approved guide/warning rather than redrawing a mismatched fake Hub; preserve existing alarm/clearance, flight, dive and real battlefield. Remove mandatory LAUNCH permission button; attempt resume on new document, continue wall-clock animation if blocked, resume at current cue on normal trusted input (or battle music if already entered). Audio activation is not guaranteed across documents; no claim of persistent shared context. No visual/audio asset changes. N7 warm assets during Hub dwell; verify phone.

R1: formal root mounts the same approved Opening/Title in a persistent document; START invokes runtime scene navigation, not a document load. Standalone sortie.html remains review and direct escape route. Shared AudioContext; no changes to shots/art/clock cue placement. See runtime.md.

D01: producer authorizes isolated Dialogue Animation tab in Cinematic Studio, /dialogue.html. Use approved OP helmet pilot and exact Hub P3.10 Operator. Closed pose is original; local feathered mouth patch, three approximate states and adjustable registration/cadence. Manual/loop and P01/local audio preview, independent local presets and JSON. No phoneme sync, production binding or locked asset modification. Producer must approve actual appearance before reuse.

## D11 Rose V4 style and perspective review

Default at /rose-mouth.html. Switch between D11 and the D10 reference without restarting the voice or changing the selected pose. D11 uses individual Canvas drawings aligned to the original 820 × 960 plate, with asymmetric corners, muted teeth, softened ink and the original lower-lip shadow placed per exposure. Judge the normal-size face during speech first. Both modes use the same P02 timing and neutral plate. R7 B launch, B3 HQ and R5 C victory are hand-timed to the selected radio clips. The original D10 timing below is historical. No production binding.

## D10 Rose V4 isolated dialogue study

Use /rose-mouth.html. Closed uses the exact unpadded operator ink plate. The candidate atlas art/op/candidates/rose-v4-mouth-d10.png was generated with that plate as the image reference. Each exposure carries its own lip, glint and sublabial shadow. Register the skin gap once and cover both old corners and the old shadow before playback. Check the lower edge and gap across all poses, at radio size and in motion. Launch, critical HQ and victory use R12 with manually timed cues, including silent holds. Head and jaw stay still for inspection. Keep the approved production D06/D09, C2 and opening untouched until review.

## D02 dialogue artwork method
Producer rejects D01 displaced mouth pixels and selects independently generated painted local mouth cels. Preserve exact approved closed base and locked title/Hub. Three candidate Operator mouth drawings (half/open/round) composited with rigid registration and localized color/matte only; no generated changes to eyes, headset or silhouette, no aperture warping. Pilot remains D01 legacy pending Operator acceptance; voice uses approximate cadence pending actual envelope implementation. Review only at dialogue.html; no promotion to approved art or production dialogue before visual acceptance.

## C01 — Comms Studio
Producer approves separate /comms.html review tab for timing/UI only. Dialogue Animation independently owns speaking assets. Exact neutral portraits, P01-R3 radio cues, five captured Battle Sortie frames plus phone/PC match captures; result statistics illustrative. Three C-Lite presentation scales: sortie side cut-ins/briefing, compact normal/urgent tactical communications, and debrief side portraits. Timeline seek/replay, phone/PC, portrait scale/edge, safe guide. CI 49113533522 passed build, real frame capture and browser interactions. Static snapshots, not live integration; visual/audio acceptance pending. No production binding or animation changes.

C02: producer requests anime-style sortie cut-ins without communications UI, and tactical communication confined to the space under upper-left hero info. Separate unframed diagonal cinematic portrait composition and independent subtitle from compact C-Lite portrait/subtitle-only battle card. Match actual captured hero rail x/width; below hero controls, above joystick/telemetry. Urgent amber border and warning glyph, no extra labels. Edge adjustment limited to sortie; battle scale changes portrait within fixed envelope. Preserve result design, existing captures, P01-R3 and Dialogue Animation. Review C02 browser rail containment, no extra text and subtitle fit; actual device/creative acceptance pending.

C03: producer requests real-game trial rather than simulated result. Root `?comms=1` gates dynamic LiveComms module (normal URL unchanged). C02 cinematic cuts on live sortie and compact rail anchored to actual hero HUD and joystick/telemetry. Real resultCard retains original report and buttons; inline alternating portrait/subtitle row only. Reuse D06/D09 painted cels at approximate cadence; no portrait artwork changes. Mobile full-flow test 49118562999 passed. Studio remains independent; default stays off until producer approves.


A2 KEY promotion (2026-12-15): producer accepts Vanguard flight paint/seams; use shared production adapter in all 3D shots and R7 02/03 on existing formation/descent/callback/Title paths, including legacy OP. Keep live sortie solo, rival geometry, choreography, audio, painted launch art and registered warm/violet plume anchors unchanged. No new unit gameplay.

## Title navigation simplification · 2026-12-20
Producer removes the redundant Database from both Title variants. Preserve the approved logo, portraits, audio and timing; regular Start Game followed by paired Replay OP / Options, review Campaign then Free Play followed by that pair. Both utilities retain the third cue. Unit reference remains in existing Hangar and army loadout; no new database route or Campaign promotion.
