# Audio credits — v0.1.30
The local sample banks contain the following audio with source, authors and licenses retained. All original entries are CC0; the new metal-slide entry is CC BY 4.0. The bank is bundled locally; no third-party playback requests. All recipes, playback mixing, procedural air/crack/click and pulse laser audition are original Skyfront code.

| Bank entry | Original sound / author | Source |
|---|---|---|
| rifle | machine gun 001 - loop / pgi | Unciv android/assets/sounds/machinegun.mp3 |
| tank | Excerpt from Tanks Shooting / qubodup | Unciv android/assets/sounds/tankshot.mp3 |
| cannon | Cannon5.wav / Isaac200000 | Unciv android/assets/sounds/shipguns.mp3 |
| servo | Tank reload / KieranKeegan | Unciv android/assets/sounds/setup.mp3 |
| clank | wpn 1 generic / SlavicMagic | Unciv android/assets/sounds/metalhit.mp3 |
| sweep | fast simple chop 1 / dave.dev | Unciv android/assets/sounds/whoosh.mp3 |
| rocket | Excerpt from Missile Strike / BaDoink | Unciv android/assets/sounds/missile.mp3 |
| boom | Deep Boom / Za-Games | voidclad-public assets/sfx/core_boom.wav (Freesound 539968) |
| impact | ExplosionMetalGverb / qubodup | voidclad-public assets/sfx/impact_pen.wav (Tiny Naval Battle Sounds Set) |
| jetLoop | Jet Plane Flyby / qubodup — CC0 | [AltSFX src/wav/59.wav](https://github.com/ALEX11BR/AltSFX/blob/master/src/wav/59.wav); [upstream credits](https://github.com/ALEX11BR/AltSFX/blob/master/readme.txt) |
| heavy | GunShotGverb / qubodup — CC0 | voidclad-public assets/sfx/fire_heavy.wav (Tiny Naval Battle Sounds Set) |
| slide | [Metal hit slide](https://freesound.org/people/orginaljun/sounds/149102/) by orginaljun — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Unciv android/assets/sounds/nonmetalhit.mp3 |

Source license records:
- https://github.com/yairm210/Unciv/blob/master/docs/Credits.md (Sound effects; original entries marked CC0; Metal hit slide marked CC BY 4.0)
- https://github.com/euuuuuuan/voidclad-public/blob/main/THIRD_PARTY_ASSETS.md (Combat SFX, CC0)
- https://freesound.org/people/Za-Games/sounds/539968/
- https://opengameart.org/content/tiny-naval-battle-sounds-set
- https://creativecommons.org/publicdomain/zero/1.0/

The MP3 files retain upstream encoding; three WAV recordings converted to mono 22.05 kHz PCM. Runtime trims silence, normalizes peaks, and layers event-specific timing/rates. Credits apply only to the listed audio files, not other third-party repo assets or code. Audio quality requires producer listening approval.

Metal hit slide by orginaljun (Freesound #149102, CC BY 4.0): re-encoded upstream; runtime mono conversion, trim, gain and playback-rate changes, layered with other sounds. In-game LAB links to this credits page. GunShotGverb: mono 22.05 kHz PCM conversion and event-specific playback gain/rate/trimming. No endorsement implied.

Jet Plane Flyby by qubodup (CC0 per AltSFX source readme): mono 44.1 kHz PCM, select 2.6s central loud section and crossfade 0.28s into a 2.32s loop, normalized and filtered in-game. Not a raw engine test recording. No third-party audio requests at runtime.

## v0.1.78 sound pass
Original procedural plasma blade, footfall body and stationary turbine/airflow bed; existing CC0 fast simple chop 1, tank reload and metal hit one-shots reused at event-specific rates/gains. The historical jet flyby bank remains in repository but is not requested or played by runtime. References (design only, no franchise recordings): [Gundam THE ORIGIN sound effects interview](https://www.gundam-the-origin.net/en/special/interview39.html), [ACE COMBAT 7 production interview](https://www.bandainamcostudios.com/en/behind-the-game/205).

## v0.1.80
Beam saber A/B/C variants are original procedural audio from src/beam-saber.ts, based on broad offline frequency/timing observations of producer-supplied reference clips. No source recordings, spectral phase, or reconstructed waveform included. Contact variants are independent original design. No third-party requests.

## v0.1.85
Mech footfalls in src/mech-step.ts are independently generated noise bands and oscillators, informed by aggregate offline frequency/envelope measurements of a producer-supplied walking reference. No source audio, source phase or sampled impulse is included. Device listening remains required.

## v0.2.1 transformation
Original procedural mechanical Foley in `src/transform-sfx.ts` (seeded filtered noise, short resonant metal transients and gear teeth modulation), no new external audio. Four one-shots follow shared visual keyframes; older CC0/CC BY samples remain credited above for other cues.

## v0.2.2 transformation candidates
Three original continuous resonant one-shots generated in `src/transform-sfx.ts` using deterministic noise, independent oscillators, broad envelopes and moving resonant filters. Broad acoustic inspiration only; no source recording, extracted audio or samples redistributed. Previous mechanical cues retained for Lab comparison.

## v0.2.3 mechanical motion
D/E are original procedural noise-driven bandpass and resonance-sweep one-shots. Broad acoustic reference analysis only, no source recording or extracted samples redistributed.

## v0.2.4 articulated motion
F/G are original noise-driven friction and damped modal contact synthesis, no new external assets. Prior candidates remain for comparison.

## v0.2.6 chassis resonance
H/I are independent original synthesis of resonant chassis modes with short mechanical excitations, downward relaxation and decay. Broad reference characteristics only; no source recording or spectral samples included. Original licensed recorded-sample baseline remains default.

## v0.2.7 cascaded resonance study
J uses original independent noise excitation and the same cascaded bandpass algorithm as the accepted beam sound. No external asset or reference recording included.

## v0.2.8 coupled mechanical motion
K is an original procedural study using coherent harmonic excitation, independent modal engagement/release and localized filtered noise; no source samples or extracted reference waveform.

## v0.2.9 original mix refinement
Enhanced reuses credited servo, slide, clank and impact recordings plus existing procedural air cue. Event-specific playback gain, duration, low-pass and mild EQ changes only. No additional assets or reference audio.


## BS03 carrier alarm
Original procedural motor/rotor horn, harmonic port pressure, short room reflections and quiet machinery bed in src/battle-sortie-audio.ts. No external sample or franchise audio. Producer listening approval pending.


## BS04 — CC0 recorded/designed warning candidates
- A: Red Alert Klaxon #3 by Kinoton, https://freesound.org/people/Kinoton/sounds/420650/ (CC0; original stereo 48kHz PCM24, 15s; SHA-256 390af5b14ee1175df38efd96ed31251e9357da2188a0daca83bb4f9a6cbf9418).
- B: Factory Warning Buzzer by qubodup, https://freesound.org/people/qubodup/sounds/832414/ (CC0; derived from AstraPLanetshine's CC0 22 Ton Bridge Crane recording; mono 48kHz PCM24, 2.951s; SHA-256 d69d06b9d0d5b6b1ee23ab6d4df3772e296c039884388aa861ae73c7e0a6de63).
Exact producer-provided masters preserved under art/audio/sortie. Runtime first-three-call selection or repeated one-shot, gain, fade and 16-bit PCM conversion only; source pitch unchanged. Both source pages verified CC0 2026-12-13. No external runtime requests except existing verified asset mirrors.

BS05: compact warning edit uses the same CC0 masters, native sample rate, A sustain edit/crossfade and B shortened tail; no new source or pitch changes.

BS07: producer approves B Factory Warning Buzzer as the battle sortie default; A remains a Studio-only review candidate. No changes to audio bytes or source license.

## Flight Deck 01 · v0.5.331

Carriage, lift, fold and release are original Skyfront stereo renders from scripts/build-departure-foley.mjs. The offline generator takes no audio inputs. It excites damped steel and chassis modes with seeded contacts, moving friction and filtered air, then adds asymmetric early reflections. The output is 32 kHz, 16-bit stereo PCM. Run npm run dev or npm run build to generate the four clips. Only the existing credited BS05-B warning, current radio performances and existing music masters are reused in the preview. No change to in-match audio.

## Flight Deck 01 · v0.5.332 · listening study

The producer rejected all four 331 effects. They are excluded from playback. The default preview keeps the chosen BS05-B alarm, current dialogue and music. scripts/build-fold-study.mjs produces an original, optional fold=1 test from a single irregular train of contacts driving different resonances. No audio inputs, samples, copied waveforms or external sound assets.

### Review method

- [Two public game references](https://www.lfhacks.com/game/starcraft-terran-tank/) were played in a separate browser for coarse timing and spectral comparison. No audio retained. Both last about a second and a half. A sustained low register dominates the later movement. The rejected fold hangs in the low midrange before a late impact. Compare the change in emphasis, without matching pitches or timing to a reference.
- [Blizzard on StarCraft audio](https://news.blizzard.com/en-us/article/20722027/the-sounds-of-koprulu) describes preserving auditory identity and putting mechanical motion behind dialogue. [Erik Aadahl on editing](https://designingsound.org/2010/03/04/erik-aadahl-special-exclusive-interview/) discusses the loss of clarity from too many simultaneous layers.
- Test one motion at a time. Audition the dry sound first, then the animation in mono at phone volume, then with dialogue and score at the same level. Listen for release, continuous travel under load and a distinct stop. Reject a result that reads as a beep, hiss or isolated knock. Check the tail against the following voice.
- If the texture still sounds artificial, change the source. Record fresh close, dry passes of an ordinary sliding drawer or folding stand at different speeds and pressures, retain the best uninterrupted gesture, and edit the timings before adding room reflections. Keep provenance and approval separate. No field recordings are included here. See [Aadahl on original recordings](https://designingsound.org/2010/03/12/erik-aadahl-special-sound-recording-and-design/).

## Flight Deck R05

[Launch edits](https://mastercook777.github.io/skyfront/sfx-lab/r5/cues.json). K1 emphasizes a heavy strike with chassis vibration. K2 has an accelerating drive under the hit. Isolated MOSS performances from parts02 through parts05 and the original R04 kick tail only. No reference samples. The producer approved all R04 sounds except the first second at release.

### Making a revision

1. Freeze the accepted stems, voice, action clock and music. Solo the rejected layer before generating anything. In this case the valve hiss and descending motor masked a useful mechanical transient.
2. Request short isolated physical actions with separate seeds. For this edit use generate.py with parts-r05.json and --session parts05 in the existing local environment. Retain raw performances outside the repo. Reject takes by ear before cutting.
3. Place the initial contact, structural response and travel on distinct attacks. Check the exposed layer in mono, then under dialogue and music. Use release-r05.py REFERENCE OUTPUT with the R04 kick.wav as REFERENCE. Output is mono PCM at 48 kHz. Check the printed true peaks and loudness against the reference.
4. Compare with the same gain, shot, warning pause and music entry. R05 blends back over 920–1000 ms. The renderer asserts identical PCM from 1000 ms to the end. Keep new takes review-only until the producer chooses one.

## Flight Deck R04

[Rehearsal](https://mastercook777.github.io/skyfront/hangar.html?departure=1&rev=343) · [Edit and level manifest](https://mastercook777.github.io/skyfront/sfx-lab/r4/cues.json). Seven new mono 48 kHz stems mix the original local MOSS performances from parts02, parts03 and parts04. Generate parts-r04.json with generate.py in session parts04 then run sortie-r04.py OUTPUT inside the lab with those three render directories and FFmpeg. The audio editor reuses the R02 filters and envelopes. The clips preserve their relative dynamics. Cue times, length and source offsets in the manifest are milliseconds. Gain is linear. W2, radio, alarm and score retain their existing files and credits.

| Cue | Anchor | Sound |
|---|---|---|
| bay | Start | Ventilation behind the glass, air rushing into the bay |
| trolley | 0.62 s, mech only | Pneumatic release, sled travel and docking at 3.10 s |
| lift | Platform lock − 2.35 s | Loaded motor, brake and lock |
| spin | Release − 1.93 s | Turbine rise under the response, ending 120 ms early |
| kick | Release | Lever detent, rail shock and first exhaust blast |
| tunnel | Release + 285 ms | Compressed air, sliding doors and reflections |
| sky | Release + 1.35 s | Pitch fall through daylight and engine receding under music |

## Vanguard SFX Lab R03

[Weight review](https://mastercook777.github.io/skyfront/sfx-lab/index.html?rev=341#W2) · [Edit lists and checksums](https://mastercook777.github.io/skyfront/sfx-lab/r3/manifest.json). F2 established the joint rhythm but lacked mass. W1 adds a loaded drive and a short stop. W2 carries more hull resonance into the tail. Auditions use original MOSS parts only. Use the R02 environment and raw parts plus parts-r03.json in session parts03. Run weight-r03.py OUTPUT alongside fold-r02.py and master.py. The default R02 script still renders F1–F3.

The same raw performances supply independent combat edits for flight to mech (open, 650 ms), mech to flight (fold, 650 ms) and Quick Launch (quick, 400 ms). Key the short edits to src/transform-timing.ts and durations in src/main.ts. Shift and lock marks in milliseconds are 299/585, 351/572 and 216/352 respectively. Decay extends beyond the motion. These dry cuts test identity at gameplay speed. They do not replace the live enhanced slot or simulate interruptions, positional attenuation or concurrent battle sounds.

## Vanguard SFX Lab R02

[Phone lab](https://mastercook777.github.io/skyfront/sfx-lab/index.html?rev=338#F1) · [Edit decisions and hashes](https://mastercook777.github.io/skyfront/sfx-lab/r2/manifest.json). All F takes use original text-to-audio outputs of the same MOSS model and local runtime as R01. No reference soundtrack is sampled. Generate parts-r02.json with generate.py in session parts02. Run fold-r02.py OUTPUT with NumPy, SciPy, SoundFile and FFmpeg available. The mixer uses the sibling master.py. Start times are milliseconds from the 5.75 s cue. Offsets refer to the source files. Stems use the same gain envelope so they sum to the mix within PCM rounding.

The commissioning critique rejected A1–D3 and M1. M1 lands near 6.91 s but thins during the main rotation at 6.44 s. R02 marks initial release separately, concentrates the moving mass around 6.3–6.6 s, lets movement subside, and catches the final seating just before 7 s. The tail leaves room for the pilot at 7.31 s.

## Vanguard SFX Lab R01

[Dry auditions](https://mastercook777.github.io/skyfront/sfx-lab/index.html) · [Generation records](https://mastercook777.github.io/skyfront/sfx-lab/r1/manifest.json). A1–D3 are review-only sounds rendered from original text with [MOSS-SoundEffect v2.0](https://huggingface.co/OpenMOSS-Team/MOSS-SoundEffect-v2.0/tree/517659da401f2702565ddafda9379efc7ccfc6ab) and [OpenMOSS inference code](https://github.com/OpenMOSS/MOSS-TTS/tree/6d24d68d3cb785c9ce8b627e18e1ae83c162c7f0/moss_soundeffect_v2), both marked Apache-2.0. No reference audio, previous Foley, game samples or music were supplied to the model. Model weights stay outside Pages.

M1 is a separate editorial comparison. It uses the CC0 option for [Mekaal’s Robotic Transformations](https://opengameart.org/content/robotic-transformations) and [BMacZero’s Mechanical Sounds](https://opengameart.org/content/mechanical-sounds). [Source filenames and hashes](https://mastercook777.github.io/skyfront/sfx-lab/reference/credits.json) identify the four originals. With those files downloaded, run `python tools/sfx-lab/reference.py SOURCE_DIR EMPTY_WORK_DIR` to repeat the timing, pitch, level and trim edits. No game audio is sampled.

R01 uses local CUDA inference. Load the pinned model from model/ and the pinned OpenMOSS code from moss/ in a dedicated Python 3.12 environment with the requirements in tools/sfx-lab and PyTorch 2.8 CUDA 12.6. Run generate.py with queue.json in the same directory. Read the resulting WAVs and individual JSON files from renders/. The 30-second model context is retained through denoising. Cropping the latent to two seconds before denoising yielded distorted audio in an earlier CPU experiment. No audio from that experiment is included.

Use the source prompts and seeds in queue.json or the generation records to create a new round. The seed applies independently to each take. Keep each round in its own directory. The CPU workflow is optional. Its batched noise initialization differs from the local single-take seeds.

The master.py export function trims initial silence conservatively, fades the edges and applies one constant gain per take toward −18 LUFS with a −1.6 dBTP ceiling. Peaks take priority over loudness. Inspect the manifest and compare the resulting 48 kHz mono files against the dialogue before publishing a review. Only approved sounds can enter a production mix.

## Campaign PV R2 · 2026-12-20

[Review mix](https://mastercook777.github.io/skyfront/pv-review/r2/preview.mp3) · [Source hashes](https://mastercook777.github.io/skyfront/pv-review/r2/credits.json) · [Guide MIDI](https://mastercook777.github.io/skyfront/pv-review/r2/straits.mid). Above the Straits is an original synthesized cue written to the 175 s working cut. The freight pulse leads to a rising fourth, the same figure changes register over the map, and the formation restores it after the airport. Music yields to the impact, intertitle, matched actuator and radio. The MIDI is a fixed-time pitched-note guide. The render includes additional synthesized percussion, spatialization and dynamics.

R2 uses the local OpenMOSS pipeline described above. Twelve original prompts and seeds are in tools/pv-audio/jobs.json. Run tools/sfx-lab/generate.py in the configured offline lab with this queue. No reference music or recorded speech was supplied. Keep source WAVs and JSON metadata in the render directory. From the repo root after prebuild, run tools/pv-audio/score.py, then foley.py with the batch directory as its argument, then check.py with NumPy, SciPy and SoundFile 0.13.1. The last two scripts live beside score.py. Existing project lift, carriage and fold sounds supplement the twelve new sources. No OP music, voice auditions or third-party samples are in this mix.

The stream player retains only the current and next acts. Twenty 32 kHz stereo MP3 stems share the same origin. Music is silent in act I. The 250 ms tail guards each internal cut. Local test files replace the corresponding R2 bus for the current session. The complete stereo preview is a separate render, never requested by ordinary gameplay. Producer mix, final performance levels and device listening still pending.

## Campaign PV · Above the Straits · R3 · 2026-12-20

[Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?shot=05&listen=music) · [Music excerpt](https://mastercook777.github.io/skyfront/pv-review/r3/score.mp3) · [Full review mix](https://mastercook777.github.io/skyfront/pv-review/r3/preview.mp3) · [File hashes](https://mastercook777.github.io/skyfront/pv-review/r3/credits.json).

Original composition and arrangement for picture. The sampled performance uses [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) by Versilian Studios and contributors, CC0 1.0. The 99 source notes and hits are pinned in tools/pv-audio/instruments.json. Each row records cache name, source path, Git blob ID, root MIDI pitch and trim in seconds. No original sample bank ships with the player.

Run tools/pv-audio/chamber.py in the R2 Python environment with the air and fx WAV renders in output/pv-audio. Missing samples are fetched from the pinned VSCO repository into output/pv-score3/wav and checked before use. The score contains 709 timed events with seeded timing, articulation, seating and room reflections. It exports six act stems with overlap, a full rehearsal mix and the unbroken 19.4–153 s excerpt including the war and airport rests. Run tools/pv-audio/check.py to verify both editions after decoding. R2 audition MIDI describes the previous sketch only. Neither edition contains the Ash recording.

## Campaign PV · Act I · Ash · 2026-12-20

The producer selected the complete English read from [P04-R6-ASH-FLIGHT](https://github.com/mastercook777/skyfront/actions/runs/50609431310), item ash.r6.wonder. Skyfront original script and synthetic B2 character voice, Qwen3-TTS 12Hz 1.7B Base with VoiceDesign performance guide. The first two lines retain the R4 B2-B recording. The continuation uses seed 26126902. Only the clean mono 24 kHz master enters Studio. The file at `public/pv-review/voice/ash-01-r6b.mp3` matches `p04-r6-ash-flight/ash.r6.wonder-clean.mp3` from the voice store byte for byte (SHA-256 6b1f9e8f67b2f188491fa467448420edadb5a762fb3d75cac653b55402574f1e). Playback uses the original speed and pitch.

## Campaign PV · Act IV score audition · 2026-12-20

The Studio-only ace-a and ace-b music cues use local [ACE-Step 1.5 Turbo](https://huggingface.co/ACE-Music/Ace-Step1.5/tree/19671f406d603126926c1b7e2adc169acbcade22) with [inference code](https://github.com/ACE-Music/ACE-Step-1.5/tree/2e59c9d00d62c86ddb3d3b779203a20663f001f7). Instrumental text-to-music, no reference audio, 25 s, 8 steps, no 5 Hz LM, D minor, target 144 BPM in 4/4. A uses seed 42123 and B uses 42122. Both take seconds 5–20, resampled to stereo 32 kHz and matched to R3 with 150 ms edge fades against R3. The comparison clip in r3 is a direct excerpt of the existing score. See the R3 sample credits above. No third-party music, OP recording or voice supplied as model input. Evaluation only.

Prompt — Dark industrial cinematic trailer music, instrumental. Massive pounding war drums, distorted synth bass ostinato, staccato low brass stabs, ticking metallic percussion and relentless 16th note strings. Epic military sci-fi game battle soundtrack. Rising intensity, huge dramatic impacts, fast aggressive pulse, explosive finale. 144 bpm.

## Campaign PV · P1 picture review · 2026-12-20

Eight locally rendered MOSS-SoundEffect-v2.0 sources supplement the R2 air and effects tracks. The window, ore train, welding arc, pier, rain, debris, maintenance tools and chin strap use the existing offline 44-step pipeline. See [requests](../tools/pv-audio/spot-jobs.json) and [renders, seeds, model revision, timing and hashes](../public/pv-review/plates/spots.json). Run tools/pv-audio/spots.py with the batch directory after rebuilding the R2 lossless stems. One pier recording recurs at the second view of the port. New air stems cover acts I–IV and new effects cover II and V–VII. No music or voice stems are exported. Isolated review only.

## PV Studio · Ash Act II · 2026-12-20

Producer selection [P04-R9-ASH-MEMORY](https://github.com/mastercook777/skyfront/actions/runs/50619344731), ash.memory.act2. Original English script and synthetic B2 character voice, Qwen3-TTS 12Hz 1.7B Base. R7 opening and close with R9 middle takes 26129102, 26129122 and 26129142. The 175 s Studio uses the unaltered dry mono 24 kHz file at `public/pv-review/voice/ash-02-r9.mp3`, SHA-256 `1610c23a5693d9fe6f251e599c32cfa6e9f452213f0cef8021a6ad724bb6f123`. The Act III audition remains separate.

## PV Studio · Ash Act III · 2026-12-20

Producer selection [P04-R10-ASH-VISIONS](https://github.com/mastercook777/skyfront/actions/runs/50623341463), ash.visions.act3. Skyfront English script and synthetic B2 character voice, Qwen3-TTS 12Hz 1.7B Base. Seeds 26130101, 26130121, 26130143 and 26130162. The 175 s Studio uses the unaltered dry mono 24 kHz master at `public/pv-review/voice/ash-03-r10.mp3`, SHA-256 `5fc85f2c1b7c025001e1d4cefee7383207506bf5f040a6ccbc9f5f0d0db73533`.

## Campaign PV · Listening room 01 · 2026-12-20

[Review](https://mastercook777.github.io/skyfront/pv-review/listening/) · Music by Scott Buckley – released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [www.scottbuckley.com.au](https://www.scottbuckley.com.au/). Excerpts selected, trimmed, faded and level-adjusted for the P4 picture. Credit the selected titles and composer in any video description. No audio fingerprint registration.

- A uses [The Great Sea](https://www.scottbuckley.com.au/library/the-great-sea/) at 17.00–90.08 and 118.93–153.10 s.
- B uses [Signal to Noise](https://www.scottbuckley.com.au/library/signal-to-noise/) at 15.80–73.86, [Juggernaut](https://www.scottbuckley.com.au/library/juggernaut/) at 74.98–90.10 and 106.77–116.23, and [Pathfinder](https://www.scottbuckley.com.au/library/pathfinder/) at 119.20–153.15 s.
- C uses [Hiraeth](https://www.scottbuckley.com.au/library/hiraeth/) at 14.99–49.35 and 124.96–153.08 s.
- D uses no music. All four use the P4 plates/R2 FX and air tracks and selected Ash takes R6 B, R9 and R10. The existing video audio is muted. No music sources were sent to a generative model.

## Campaign PV · Listening room 02 · 2026-12-21

[Review](https://mastercook777.github.io/skyfront/pv-review/listening/ending.html) · Music by Scott Buckley – released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [www.scottbuckley.com.au](https://www.scottbuckley.com.au/). Excerpts trimmed, level-matched, faded and mixed to P4 picture with the same Foley. Use the selected titles and credit in video descriptions. No audio fingerprint registration.

All choices use the existing B audio for the first two cues, [Signal to Noise](https://www.scottbuckley.com.au/library/signal-to-noise/) and [Juggernaut](https://www.scottbuckley.com.au/library/juggernaut/). The control retains [Pathfinder](https://www.scottbuckley.com.au/library/pathfinder/). From 119.20 to 153.15 s B1 reprises Signal to Noise from source time 37.10 s and B2 uses [Emergent](https://www.scottbuckley.com.au/library/emergent/) from 0.98 s. Two 38-second stereo mix excerpts include handles from 117 to 155 s. The player copies B and blends in the alternatives between 119.0 and 153.4 s, including 100 ms fades at both boundaries.

## Campaign PV · B3 Studio · 2026-12-21

[Optional Studio screening](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16&score=b3). Music by [Scott Buckley](https://www.scottbuckley.com.au/) and [PeriTune](https://peritune.com/about/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Excerpts edited for timing, fades and levels. Credit the artists, works, source links and licence with published video. No Content ID registration.

- 15.80–73.86 s · [Signal to Noise](https://www.scottbuckley.com.au/library/signal-to-noise/) by Scott Buckley, from 32.80 s.
- 74.98–90.10 and 106.77–116.23 s · [Juggernaut](https://www.scottbuckley.com.au/library/juggernaut/) by Scott Buckley, from 16.75 and 202.08 s.
- 119.20–152.98 s · [Zephyr Fields](https://peritune.com/blog/2024/01/20/zephyr_fields/) by PeriTune, from 10.70 s. Faded out before the radio scene.

## Campaign PV · Listening room 03 · 2026-12-21

[Review](https://mastercook777.github.io/skyfront/pv-review/listening/sky.html) · Music by [PeriTune](https://peritune.com/about/) and [Scott Buckley](https://www.scottbuckley.com.au/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Excerpts edited, level-matched, faded and mixed with P4 effects for the picture. Credit the selected titles and artists in video descriptions. No audio fingerprint registration.

All four keep Scott Buckley’s [Signal to Noise](https://www.scottbuckley.com.au/library/signal-to-noise/) and [Juggernaut](https://www.scottbuckley.com.au/library/juggernaut/). The control keeps his [Pathfinder](https://www.scottbuckley.com.au/library/pathfinder/). PeriTune cues for 119.20–153.15 s, all published before the [March 2026 update](https://peritune.com/blog/2026/03/01/terms-update/)

- B3 · [Zephyr Fields](https://peritune.com/blog/2024/01/20/zephyr_fields/) from 10.70 s
- B4 · [Flap](https://peritune.com/blog/2017/07/08/flap/) from 1.65 s
- B5 · [Flap2](https://peritune.com/blog/2019/09/11/flap2/) from 15.86 s

Each 38 s mix runs from 117 to 155 s. The player blends the replacement into a copy of B between 119.0 and 153.4 s with 100 ms crossfades and retains the original decoded samples elsewhere.

## Campaign PV P10 · sound edit

The [offline queue](../tools/pv-audio/p10-jobs.json) uses the existing OpenMOSS model and code described above, 40 steps, no reference audio. The [edit](../tools/pv-audio/p10.py) uses local recordings from the R2, spot, detail and P10 batches, original filtered wind and lossless R2 opening, blast and cockpit handles. Run the lab launcher with the new queue and a fresh session. After preparing R2 lossless stems, run the edit with those four render directories in order. The [manifest](../public/pv-review/p10/foley.json) identifies used recordings, timing, seeds, model revision and output hashes. Adjacent acts share 250 ms of audio. The last act ends at 175 s. The P10 film copies P9 picture and subtitles with an effects-only stereo track. Music and voice approvals remain separate.

## Campaign PV P12 · Studio cast review

The opt-in [seven-act review](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3) uses the [approved Skyfront Voice Lab handoff](briefs/campaign-pv-voice-handoff.md), source revision `ba0c39bdafc2fe0ef9e4ae4b30a7198d1969b61c`. Acts I–IV reuse the existing isolated takes. The five files in `public/pv-review/r23` are R19 B, R21, R23 mature Ash and the two R22 radio performances. Only the pauses in V–VI are conformed during playback. Music selection and attribution follow Listening room 03 (B3) above. Act VII has no B3 music. Foley comes from P10.

## Campaign PV P16 · live playback

[P16](https://mastercook777.github.io/skyfront/pv-review/p16/) retains the P15 cue edit and the same three CC BY 4.0 tracks credited below. The opening wind and port ambience have revised levels and the live master has 2.3 dB more headroom. Playback and Studio include links to the works and licence.

## Campaign PV P15 · picture mix

[The Sky We Shared, 187 s](https://mastercook777.github.io/skyfront/pv-review/p15/) uses the credited Scott Buckley and PeriTune selections listed below, under the same CC BY 4.0 licence. This edition rides the music against dialogue, retimes ambience and the impact tail, and lets the cabin air outlast the score. Live playback and Studio retain the track links, creators and licence.

## Campaign PV P13 · film and playable review

[The 182-second P14 cut](https://mastercook777.github.io/skyfront/pv-review/p14/) uses the same credited recordings and licence below. Act IV and V score entries move by three and four seconds within their respective acts. Dialogue pauses, ambience, Foley and levels have been re-edited. P14 playback and Studio carry the credits.

[The Sky We Shared](https://mastercook777.github.io/skyfront/pv-review/p13/) uses [Signal to Noise](https://www.scottbuckley.com.au/library/signal-to-noise/) and [Juggernaut](https://www.scottbuckley.com.au/library/juggernaut/) by Scott Buckley and [Zephyr Fields](https://peritune.com/blog/2024/01/20/zephyr_fields/) by PeriTune under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The B3 excerpts are edited for picture, mixed and faded with the nine approved performances and P10 effects. No music plays in Act VII. Live playback and Studio include attribution. Keep it with redistributed copies. No Content ID registration.
