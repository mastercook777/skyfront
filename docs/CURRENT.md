# Current handoff — v0.1.87
Updated 2026-12-10. Online https://mastercook777.github.io/skyfront/ ; verify Actions before claiming deployment.

## Latest
v0.1.87 Combat 2.4 A: rebuild Vanguard flight form with original longitudinal lofts, swept airfoil sections, tapered canopy, twin recessed intake/nozzles, separate tailplane and ventral folded-arm pivots, both teams. Add Lab top/underside views and geometry/pivot tests. Preserve existing flight/match stats, accepted mech, sounds, and interim two-model swap. Producer visual review required. Next 2.4 B: integrate matching cockpit/wing/engine motifs into mech; 2.4 C semi-transform, 2.4 D synchronized mechanical audio/VFX. Battlefield replay gate still applies; no title/voice/BGM work.

Producer phase decision (2026-12-10): battlefield replayability first. Defer production title, tutorial, pre-battle build, sortie animation, BGM and live character radio until the producer confirms players want several more matches. Deferred ideas recorded in PROTOTYPE.md. No gameplay changes in this documentation update.

v0.1.86: producer accepts mech footfall; freeze v0.1.85 steps. Resonant blade still too loud: selected swing .46→.30 (−3.7 dB), contact .29→.16 (−5.2 dB), since swing and hit may overlap. B/C waveforms unchanged; original comparison and all other audio preserved. Verify deploy and final volume audition.

v0.1.85: walking reference mono 44.1kHz STFT 1024/hop128: main event .68–1.59s at 5% peak 10ms RMS, ~62.8% energy below 250Hz and ~28.2% at 1–4kHz. Original generated step body: soil .62s, road .68s; measured local 44.1kHz synth road ~64% below 250Hz/~28.9% at 1–4kHz. Quiet tail and gain .24/.26, no separate clank/servo. Existing gait contacts and water suppression retained; blade unchanged. Verify online and producer listening.

v0.1.84: producer accepts v0.1.83 resonant slash direction, requests slightly lower volume. Selected swing gain .62→.46 (~−2.6 dB), contact unchanged .29. B regular (.96s) and C compact (.68s) retained as future melee weapon sound family; B default, A comparison. No synthesis, gameplay or new weapons. Verify deployment and final listening feedback, then move on from saber tuning.

Earlier sound iterations: see CHANGELOG and docs/beam-saber-sfx.md.

## Next spiral
Review airframe at match zoom and Lab three-quarter, top, underside, rear; then 2.4 B/C/D in order, preserving accepted mech and responsive gameplay. Return to core battlefield replayability (AI counterplay, territory/logistics, tactical diversity, combat feel, readability/performance) before deferred experience work.
