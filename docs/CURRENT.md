# Current handoff — v0.1.92
Updated 2026-12-10. Online https://mastercook777.github.io/skyfront/ ; verify Actions before claiming deployment.

## Latest
v0.1.92: producer approves v0.1.91 silhouette and packs, supplies close-up livery reference with paired white markings, red wing stripes, panel seams and dark glass. Preserve all primary volumes and anchors; add batched surface-projected strokes, small structural cockpit beneath translucent canopy. Prefer reference's paired white dorsal mark with short red end marks over long red centerline. No new assets, balance, audio or transform changes. Validate actual gameplay and Lab view before B/C/D.

v0.1.91: producer rejects v0.1.90 too plain for low-poly and magazine design insufficient. Preserve accepted primary silhouette and pack positions; moderate tapered blue dorsal panel, rear nacelle accents, grey wing-root fairings. Original armored shoulder packs with dark mounting saddles, blue-grey casing, distinct red lid, yellow latch; rechecked Super Messiah model hatch reference (HobbySearch 10343500). Adjust launch anchor to new lid; preserve stats, exhaust, audio and mech. Actual visual acceptance pending.

v0.1.90: producer approves v0.1.89 top-down outline and magazine location; blue area excessive. Reviewed actual CI top/three screenshots (run 48502632556) and VF-25F top/marking references. White primary, narrow integral dorsal stripe, reduced blue nacelle/hatch/fin fields; retain red/yellow and rival orange. Preserve hull proportions/anchors. Fix visible exhaust gap by anchoring cone base to nozzle; lighten canopy. Previous capture suite timed out clicking hidden close, fixed inspection loop. Geometry tests and visual review required. No balance or audio changes.

v0.1.89: producer rejects v0.1.88 overlong nose and exposed top-wing missiles; VF-25 preferred design reference. Study fighter schematic/model and Super Pack hatch concept; original airframe redesign with shorter nose, balanced swept wings, blended shoulders, twin nacelles, closed conformal armored magazines. White/blue/red with yellow accents; rival orange. Named launch offsets match new mounts; gameplay, ground mech and audio unchanged. Visual approval pending; B/C/D blocked until flight silhouette passes. See vanguard-spec.md.

v0.1.88 redesign after rejected v0.1.87: elongated fore/aft hull, reduced broad wing chord, lower canopy/fins, six visible stores in independent conformal racks. Remove legacy absolute size bounds; derive inspection framing from hull; align flight salvo side offset to racks while preserving gameplay. CI captures top/three/underside/rear; producer visual approval still required. Ground mech, audio, navigation and transform timings unchanged.

Producer rejects v0.1.87 flight silhouette (chibi, short/needle nose, broad wings, absent signature missiles). New project-wide art rule: prototype dimensions and bounds are provisional; establish correct shape, adapt dependent systems/tests, preserve gameplay fairness and approved art. See art-direction.md and vanguard-spec.md; v0.1.87 vehicle.test.ts has old size bounds that must be revised with redesign. This is a docs-only update; no model/test changes yet.

v0.1.87 Combat 2.4 A: rebuild Vanguard flight form with original longitudinal lofts, swept airfoil sections, tapered canopy, twin recessed intake/nozzles, separate tailplane and ventral folded-arm pivots, both teams. Add Lab top/underside views and geometry/pivot tests. Preserve existing flight/match stats, accepted mech, sounds, and interim two-model swap. Producer visual review required. Next 2.4 B: integrate matching cockpit/wing/engine motifs into mech; 2.4 C semi-transform, 2.4 D synchronized mechanical audio/VFX. Battlefield replay gate still applies; no title/voice/BGM work.

Producer phase decision (2026-12-10): battlefield replayability first. Defer production title, tutorial, pre-battle build, sortie animation, BGM and live character radio until the producer confirms players want several more matches. Deferred ideas recorded in PROTOTYPE.md. No gameplay changes in this documentation update.

v0.1.86: producer accepts mech footfall; freeze v0.1.85 steps. Resonant blade still too loud: selected swing .46→.30 (−3.7 dB), contact .29→.16 (−5.2 dB), since swing and hit may overlap. B/C waveforms unchanged; original comparison and all other audio preserved. Verify deploy and final volume audition.

v0.1.85: walking reference mono 44.1kHz STFT 1024/hop128: main event .68–1.59s at 5% peak 10ms RMS, ~62.8% energy below 250Hz and ~28.2% at 1–4kHz. Original generated step body: soil .62s, road .68s; measured local 44.1kHz synth road ~64% below 250Hz/~28.9% at 1–4kHz. Quiet tail and gain .24/.26, no separate clank/servo. Existing gait contacts and water suppression retained; blade unchanged. Verify online and producer listening.

v0.1.84: producer accepts v0.1.83 resonant slash direction, requests slightly lower volume. Selected swing gain .62→.46 (~−2.6 dB), contact unchanged .29. B regular (.96s) and C compact (.68s) retained as future melee weapon sound family; B default, A comparison. No synthesis, gameplay or new weapons. Verify deployment and final listening feedback, then move on from saber tuning.

Earlier sound iterations: see CHANGELOG and docs/beam-saber-sfx.md.

## Next spiral
Review v0.1.91 livery, magazine articulation and plume fix at normal and Lab zoom; preserve producer-approved top-down silhouette and magazine positions. Update relevant geometry tests, anchors and camera framing; review at match zoom and Lab angles. Only after producer approval move to 2.4 B/C/D, preserving accepted mech and responsive gameplay. Return to core battlefield replayability (AI counterplay, territory/logistics, tactical diversity, combat feel, readability/performance) before deferred experience work.
