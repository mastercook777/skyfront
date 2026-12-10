# Current handoff — v0.1.86
Updated 2026-12-10. Online https://mastercook777.github.io/skyfront/ ; verify Actions before claiming deployment.

## Latest
Producer phase decision (2026-12-10): battlefield replayability first. Defer production title, tutorial, pre-battle build, sortie animation, BGM and live character radio until the producer confirms players want several more matches. Deferred ideas recorded in PROTOTYPE.md. No gameplay changes in this documentation update.

v0.1.86: producer accepts mech footfall; freeze v0.1.85 steps. Resonant blade still too loud: selected swing .46→.30 (−3.7 dB), contact .29→.16 (−5.2 dB), since swing and hit may overlap. B/C waveforms unchanged; original comparison and all other audio preserved. Verify deploy and final volume audition.

v0.1.85: walking reference mono 44.1kHz STFT 1024/hop128: main event .68–1.59s at 5% peak 10ms RMS, ~62.8% energy below 250Hz and ~28.2% at 1–4kHz. Original generated step body: soil .62s, road .68s; measured local 44.1kHz synth road ~64% below 250Hz/~28.9% at 1–4kHz. Quiet tail and gain .24/.26, no separate clank/servo. Existing gait contacts and water suppression retained; blade unchanged. Verify online and producer listening.

v0.1.84: producer accepts v0.1.83 resonant slash direction, requests slightly lower volume. Selected swing gain .62→.46 (~−2.6 dB), contact unchanged .29. B regular (.96s) and C compact (.68s) retained as future melee weapon sound family; B default, A comparison. No synthesis, gameplay or new weapons. Verify deployment and final listening feedback, then move on from saber tuning.

v0.1.83: third slash reference pFaYOzuv3-U measured mono 44.1kHz, active ~.62–1.67s, ~80% energy 1–4kHz, ~12% below 500Hz. Irregular simultaneous resonances and long bright decay, not simple pitch glide. New B Resonant Slash .96s default, C compact .68s; A Electric Edge unchanged; previous B contact retained for both. Independently seeded synthesis, no reference PCM or phase. Test and producer audition required.

v0.1.82: producer finds Electric Edge closer but automatic-door-like. A preserved unchanged; B Cutting Edge (.40s default) and C Snap Slash (.32s) use fast transient, local pitch bend and rapidly decaying body. Include beam-saber.test.ts in default npm test (previous omission). No reference audio or unrelated changes. Verify deployment and listening feedback.

v0.1.81 producer reports muffled saber. Rechecked uploaded reference STFT (prominent midband resonances around 1.7–2.3 kHz and later ~3 kHz). A electric edge and C sharp arc introduce moving FM resonance, reduce sustained low body, increase edge band. B preserves exact v0.1.80 A; original v0.1.78 still available. A default. No reference audio copied; contact is original extrapolation. Verify deployment and subjective audition.

v0.1.80: offline FFT/STFT on two provided Laplus White clips: broad 1–4 kHz energy ~61–62%, low-frequency onset below 500 Hz, mid-body brightens rather than a simple descending pitch. Implement three original resonant noise-filter synthesis pairs (A .52s default, B .64s, C .43s), previous baseline and local overrides retained. Contact is an original extrapolation; no actual reference audio is used. Verify deploy and producer audition. See docs/beam-saber-sfx.md.

Producer prefers source-based or AI-generated beam saber sounds using Laplus White's Gundam-style references. v0.1.79 adds live A/B/C local candidate import and audition; baseline remains v0.1.78. No generated assets bundled yet: external model connection and redistribution rights pending. See docs/beam-saber-sfx.md for brief.

Producer rejects motor-like saber sound and repeated flight audio; requests Gundam-style blade and steps, Ace Combat/Macross-style flight. v0.1.78 short original plasma discharge plus licensed air-cutting sample, contact snap; stationary continuous turbine/airflow bed with restrained speed-dependent mix; footsteps on existing actual gait contacts for both mechs (road vs soil, water suppressed, independent of dust cap). LAB auditions; no gameplay or visual changes. Reference design: Gundam THE ORIGIN sound interview and Ace Combat 7 sound design. Not actual franchise audio; device listening required.

Producer approves blade visuals, rejects visible metal slugs and comic blade audio. v0.1.77 uses short tapered amber trace-only rendering for autocannon and AP; original motor/electrical buzz with Doppler-like swing and gritty arc contact. No approved animation, combat stats, lock audio or movement changes. LAB previews retained. Device listening required; verify deployment.

Producer accepts weapon weight, reports Vanguard fire reads like optical weapon, excessive gunfire loudness, wants fighter cockpit beep for lock and energy rather than metal sword clash. Combat 2.3 v0.1.76 uses compact metal autocannon/AP slug and short muted amber tracer, briefer flash/smoke; gunfire/impact gain reduced and dense voice-dependent attenuation, preserve engine/explosions/master. Original generated stable cockpit tones for scan/lock/full with reserved voice capacity, no pitch randomization/spatial attenuation; energy swing and contact synth replace metal clash. Refined saber windup/fast strike/follow-through, real blade trail fades by vertex age, remove separate ground arc, localized flash/sparks on confirmed hit. Preserve exact melee windup/damage/reach/cycle, movement, weapon cadence, missile/lock/AI rules. Added Lab audio preview and tests. Device audio/visual review required.

## Next spiral
Validate v0.1.86 blade mix in battle; then prioritize core battlefield replayability: AI pressure/counterplay, meaningful territory and logistics, tactical variety, combat feel, readability and performance. Judge through repeat matches and playtest feedback, not feature count. Do not start deferred experience work until the explicit producer gate is met.
