# Opening & Title — Sortie production brief
Producer approved isolated formal OP/title on 2026-12-11. This does not pass the core combat gate. Keep normal game entry unchanged until the complete opening/title is accepted. /sortie.html is the formal review; /op.html is the legacy Lab.

## Director intent (approved)
Sortie ritual → squadron flight → cloud descent → combined-arms battlefield → return to sky/title callback. Player feels like pilot/commander, not spectator of a model reel. No new lore lock. Male pilot, female operator. Music first: establish arrangement sections, vocal phrases/rests, measured beats and emotional accents BEFORE assigning shots; listen to the actual cut, then refine timings. Do not equate structural boundaries, lyric alignment, downbeats and audible accents. Producer approval locks shots; runtime coverage does not.

## Take 1 music map
Beyond the Skyfront Take 1, Suno f19af22b-5e2a-40fd-b0c2-713db47f2368 (cover source 8ee5a7db-f255-469a-8ab5-f04efd4af143). 141.5 BPM, 4/4, Bb major; average bar ~1.696s. Suno analysis: A 0–13.44, B 13.44–26.56, C 26.56–61.76 (structural labels, not exact chorus entrance). Full track 104.712s decoded target; play from zero. LOCK: vocal entry/launch exit flash 13.838s, launch end 16.07306, title reveal 33.04402. Do not extend montage beyond title to fit extra features.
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
| 16.07306–18.61817 | 07 formation: lead aircraft and two wingmen join, rear oblique wide tracking, trails, sky/lighting |
| 18.61817–20.31690 | 08 cloud descent: foreground occlusion, reveal battlefield gradually; bridge painted/3D visual languages |
| 20.31690–22.86571 | 09 combined arms and airlift: ~45-degree wide battlefield, ongoing fighting, readable cargo release without close-up |
| 22.86571–26.26065 | 10 Vanguard ground action: short oblique transform, landing, advance/fire with troops; use dust and motion |
| 26.26065–29.65252 | 11 escalation: cadence/hold around 26.56; return to air and curving missile barrage, impacts; build rather than uniform cuts |
| 29.65252–33.04402 | 12 smoke-to-cloud climb, rejoin squadron, wide sunrise callback; hold through rising music |
| 33.04402+ | Title: same flight scene continues, logo at anchor, then portrait/menu over following bars |

07–12 proposed beat-snapped edit allocation, not approved exact musical cut timing. Check each section with music; use phrasing and strong accents, not cuts on every beat. Protect six accepted shots (0–16.07306) and vocal timing, including existing art registration, camera, organic atmosphere, illumination, throttle and launch motion. Do not redesign them.

## Cinematic rules (approved direction)
Use OP-specific render layer: 30–60° oblique coverage near game’s designed 45° angle, varied distant/rear tracking; no long level close-ups or isolated model showcases. Prioritize silhouettes and combined-arms choreography; light, shadow, layered smoke/clouds, tracers, explosions, foreground occlusion, localized illumination and air motion support composition and conceal limited mesh detail without hiding key actions. Original painted plates for sky/atmosphere, actual procedural models for action; preserve approved design/livery. No gameplay/balance or asset pack changes. Title shares shot 07 flight environment and formation logic; continue flight instead of hard-loading a new background. Safe 16:9 mobile framing, skip and functional menu only, audio stops on game navigation. Limited layered portrait movement, not promised Live2D.

## Checkpoint / next
P2.11 v0.5.23 (39fe217): producer rejected immediate isolated airlift shot as formal direction. Keep src/sortie-airlift.ts as reusable experiment; current online preview still shows it at 16.073–19.467 until replacement. Build/Pages and exact MP3 verified; unit 317 passed/3 pre-existing failures (audio signed zero, wing skin); browser 22 passed/4 pre-existing fortress exact-pixel repeat failures. No art acceptance claimed. Do not weaken regression checks or change accepted rendering just to pass. Source: sortie.ts, sortie-timeline.ts, sortie-bow.ts, sortie-launch.ts, sortie-clearance.ts; assets art/op/README.md and public/op. Historical details remain in prior Git revisions.
P2.12 animatic v0.5.24: src/sortie-animatic.ts uses existing sky-hd plate as distant 2D, live procedural aircraft/ground assets and independent screen-space cloud veil; no new source art. Full music timeline through title at 33.04402 and two-bar preview hold to 36.43721; title typography is temporary, no fake menu. Reusable formation and callback camera, descent hidden cut, wide oblique action, real transformation rig, draft missile curves. 2D strategy for final: painted sky and distant battlefield extension, independently registered foreground cloud/smoke and optional brief pilot/operator cut-in only where music needs it; no static illustrated substitute for airlift/transform/fire. Preserve approved silhouette, matching light/color and occlusion. Review new shots with exact music before allocating new art. CI/Pages/browser and producer review pending. Next formal shot 07 and shared title environment after full rhythm acceptance.
