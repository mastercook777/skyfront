# Beam saber sound sourcing and generation
Producer reference: https://www.youtube.com/@lapluswhite645/videos — Gundam-style beam saber, not Star Wars. Reference listening only; no extraction or upload of franchise audio without permission.

## Model shortlist
- Stable Audio 3 Small SFX: https://fal.ai/models/fal-ai/stable-audio-3/small/sfx/text-to-audio
- ElevenLabs SFX v3: https://fal.ai/models/elevenlabs/sound-effects/v3
Commercial use alone does not establish permission to redistribute standalone audio in a public source repository. Check output license for chosen provider/plan; keep candidates local until cleared. ElevenLabs creative terms: https://elevenlabs.io/creative-terms.

## Original text prompts (generate 3 swing/contact pairs)
A swing: Single short Japanese retro sci-fi mecha beam blade slash, sharp bright sizzling plasma burst with a tight descending metallic-free electronic edge, fast attack, immediate decay, dry isolated game SFX, no voice, no music, no ambience, no sustained hum.
A contact: Single concentrated beam blade hitting armored metal, sharp electrical crack and brief sizzling energy discharge, compact punchy decay, no sword clang, no music or voice.
B swing: Single powerful mobile-suit energy blade sweep, aggressive compressed broadband plasma whoosh, bright brief crackling energy at the leading edge, tightly gated end, no motor drone, no musical pitch, no background.
B contact: Brief heavy plasma cutting impact, transient electric snap with gritty energy tearing texture and short low body, no ringing metal, no explosion tail, dry isolated.
C swing: Single clean futuristic animated mecha beam saber pass, high-energy sharp electrical hiss with a distinctive quick falling resonant edge, short decisive sound, no humming, no melodic chirp, isolated dry.
C contact: Single bright energy blade contact, crisp crackling discharge and compact low impact, no ringing steel or ambience.

Request about 0.5–1 s per cue if supported. Audition each pair using Battle Lab > Beam saber A/B/C sound lab. Each slot accepts swing and contact independently; selected set applies to real combat and previews; empty parts fall back to original. Files are held in browser memory and reset on reload. Release only approved audio with documented source and standalone redistribution permissions.

## v0.1.80 measured reference observations
Producer supplied two AAC/44.1 kHz stereo MP4s (PH95dgrhf3M and UaCzOhtvYn4). Mono analysis, 1024-sample STFT, 128 hop, 10 ms RMS envelope; activity above 5% of peak RMS spans ~1.78 s and ~1.63 s respectively. Energy in 1–4 kHz ~62.0% and 60.9%; below 500 Hz ~23.3% and 22.2%; 4–8 kHz ~8.0% and 6.0%. Low-frequency onset then a stronger resonant mid/high body. These are coarse descriptive measurements, not a reconstruction of the originals. Source PCM is not included, resampled, embedded, or reused. Reference clips contain slash effects, not verified isolated hit sounds.
Original synthesis in src/beam-saber.ts: seeded noise, cascaded bandpass filters, independent low impact and delayed brighter body, restrained saturation, bounded peak, short game-specific duration. A balanced .52s, B heavy .64s, C fast .43s; original contact variants .19–.29s and reduced gain to avoid doubling the simultaneous attack. Default A; original retained. Lab local overrides reset to built-in. Actual listening quality remains producer acceptance criterion.

## v0.1.81 — brighter edge pass
Reference clips rechecked offline with 1024-sample STFT: strong midband peaks around 1.7–2.3 kHz, later around 3 kHz. User feedback prioritizes brightness over matching aggregate reference band energy. Original A/C moving FM arc plus independent band-limited noise, shorter low-frequency decay. In standalone local synthesis at 44.1 kHz A/C swing centroids ~2.91/3.09 kHz, energy above 3 kHz ~51.5/56.0%, peak .82. These are generated signal measurements, not claims of perceptual matching. B is exact old A. Contact design remains extrapolated. No reference recordings included.

## v0.1.82 — attack gesture
A preserves v0.1.81 Electric Edge. B and C replace continuous rising FM with brief attack, local pitch bend and decaying electrical tail. B default; previous beam-saber tests were absent from explicit npm test list, now included. No reference recordings reused.

## v0.1.83 — third reference
Clip pFaYOzuv3-U (AAC stereo, 44.1kHz), mono analysis with STFT 1024/hop128 and 10ms RMS: activity above 7% peak RMS at .62–1.67s; power fractions <500Hz 11.9%, 500–1000Hz 1.4%, 1–2kHz 22.3%, 2–4kHz 57.7%, 4–8kHz 6.7%, >8kHz .1%. Low onset followed by several changing, overlapping midband peaks and brighter decay, not a single pitch trajectory. Original independent noise banks and weak asynchronous oscillators; B .96s, C .68s for gameplay; preserve A and previous B hit. No recording/phase transferred. Audition required; electronic synthesis does not establish copyright clearance automatically.

## v0.1.84 — producer-approved direction, mix adjustment
Regular and compact resonant slash are the accepted tonal family pending final volume audition. Selected swing playback gain .62→.46 (~−2.6 dB); contact unchanged .29. Preserve waveforms and timing. Future distinct melee weapons may use regular/compact or related variants; no new weapons in this release.

## v0.1.86 — quieter overlapping cues
Producer accepts footfalls but blade still too loud. Selected swing gain .30, contact .16 (previous .46/.29). Preserve resonant waveforms, legacy comparison, gameplay and unrelated audio. Final listening feedback required.
