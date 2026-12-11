# Opening & Title — Sortie production brief
Producer approved transition from isolated OP experiments to formal shot-by-shot opening production on 2026-12-11. This is limited approval for opening/title, not a claim that the combat phase gate or unrelated deferred features are complete. Keep the current playable game entry intact until the complete opening/title is accepted.

## Director's intent (approved)
From sortie ritual to front-line action to open sky: player feels like the pilot/commander, not a viewer of a model reel. No early lore lock, names, faction history or invented plot. Male Vanguard pilot, female operator. Music is Beyond the Skyfront Take 1 (actual local MP3 104.712s; Suno analysis 141.5 BPM, 104.68s). Play from song zero. The producer identified the climax at ~33s; measured downbeat 33.04402s is the title reveal anchor. Do not animate the remaining song as a full OP. Keep audio private/local until original and Suno commercial permissions are verified.

## Storyboard / production order
Timings below are musical downbeat anchors for phase 1 and proposed anchors for later shots; later shots still require listening/visual acceptance.
| Song seconds | Shot / narrative | Technique |
|---|---|---|
| 0–2.508 | Airborne fortress above cloud sea; reveal its launch bay | painted/motion-book environment, layered drift |
| 2.508–5.892 | Close view of armored bay gate opening; interior becomes visible | separated door leaves and depth/light |
| 5.892–9.280 | Dark launch tunnel; paired red guide lights illuminate near to far | perspective background, independently controlled lamps |
| 9.280–10.976 | Pilot and brief operator confirmation; cockpit, no translucent rectangular seam | 2D cut-in or opaque composed panel |
| 10.976–12.676 | Gloved hand pushes throttle; red changes to green | localized action animation, actual moving lever |
| 12.676–16.073 | Catapult launches Vanguard into open sky | registered aircraft sprite + projected tunnel + separately animated engine FX, no pasted hovering 3D plane |
| 16.073–19.467 | Aircraft carries/deploys troops | actual procedural unit/aircraft assets |
| 19.467–24.564 | Ground battle, quick angled transform, armor/infantry advance and mech firing, city smoke | live Three.js; not empty airborne mech pose |
| 24.564–29.653 | Enemies in air; curving Macross-like missile barrage, impacts and enemy aircraft defeated | reuse original game missile visual vocabulary; no combat balance edits |
| 29.653–33.044 | Climb through clouds, release tension | occlusion / continuity into title |
| 33.044+ | Vast sky, formation flies, title emerges | live 3D continuous background; logo upper area, 2D live pilot at left/center, functional main menu on right |

## Title / implementation acceptance
Title is the climax, not an epilogue. Reveal formation at 33.044; logo then portrait and menu staggered over subsequent bars. Allow skip and immediate real menu action, no invented Continue/Options until actual functions exist. Music may continue until end, then loop or approved idle track; real game navigation stops opening audio. Dynamic portrait means limited layered movement first, not a promise of rigged Live2D. Preserve 16:9 safe composition on portrait/landscape/mobile; no forced full-screen. Original 2D art only in cinematic; existing procedural in-game assets remain unchanged. Prefer coherent 2D motion-book where 3D juxtaposition breaks scale/perspective. Keep transformation short and oblique. Do not confuse concept boards with usable art.

## Assets / checkpoints
Old experiments at /op.html (v0.1–0.3 accepted technology, producer rejected hard hangar merge and visible pilot seam). Formal production at /sortie.html, phase 1 (0–16.073s) only; procedural first-pass fortress/gate/tunnel/throttle artwork, original nine-frame AI launch atlas (all green; previous six-frame atlas retained as reference) under public/op/sortie; current portrait overlays reused. Limited animation policy: separate held backgrounds, character/prop motion, camera and effects where feasible; use original drawn key poses and in-betweens only for important action. Producer approved layer-first production: separate aircraft, background, foreground occlusion, engine/lighting/smoke and camera. Preserve a registered silhouette, add hand-drawn pose variants only when the silhouette must actually change. Catapult now uses one alpha-cleaned aircraft, perspective tunnel with procedural lamps/rails, existing painted sky, separate retracting gear, nozzle-anchored exhaust and continuous deterministic camera. Nine-pose atlas retained as reference. Independent painted tunnel not yet available; the current procedural tunnel is a first-pass visual target, not finished illustration. Do not describe this as full cel animation. Dedicated polished fortress and hand keyframes remain a visual revision target. Phase 2 combat, phase 3 title, phase 4 integration/QA are not yet implemented. Exact downbeats in sortie-timeline.ts; local full MP3 or private phase-1 cut decoded before playback, audio clock drives all animation, no public MP3. Review each shot on phone with music, maintain game build and existing Lab.
