# Battle music loop review

The producer approved both original tracks. The workspace's Battle Music Lab compares 8 seconds on either side of each seam. The producer chose Operation Breakwater A Take 1 with the 397 A+ seam for both roles in the 407 Operation preview. From 408 onward, preload the compressed harbor track on selection and schedule its first audible attack at the same release marker as Frontline (9.1 s from mech, 6.7 s from fighter). An early skip advances the cue, and an already audible loop keeps its position. Since 409 the live radio takes ownership without reconnecting the music. Use the harbor level × 48% from catapult through play, 24% during speech. Keep the effects compressor separate. Leave Frontline playback and the original MP3s unchanged.

| Track | Candidate | Loop start (s) | Loop end (s) | Crossfade (s) |
|---|---|---:|---:|---:|
| Break Through · 147 BPM | A / A+ | 5.9085 | 170.8496 | .410 |
| | B earlier motif | 30.5572 | 148.1166 | .410 |
| Operation Breakwater · 148 BPM | A / A+ | 16.6935 | 182.0940 | .405 |
| | B longer tail | 13.4509 | 185.3389 | .405 |

Both tracks analyzed as G minor. Beat-aligned candidates use one beat of smoothstep crossfade on the outgoing side against the natural lead-in to the next loop start. At the last outgoing frame the samples equal the natural predecessor of the incoming frame, independently for stereo channels. A/A+ loops retain most of the arrangement including its climax; B offers a different musical transition. Objective sample continuity does not guarantee perceptually natural phrasing: audition before adoption. Baseline preserves the original end-to-start wrap.

**A+ level balance.** Producer liked A but noticed the lower incoming level. Both A+ versions keep A’s exact boundaries, lift the incoming lead-in and start by up to 2 dB, and return to unity smoothly over 16 beats (6.53 s / 6.49 s). The last pre-start and first start frames share the same gain. Stereo decoded PCM checks at 48 kHz: surrounding RMS gap shrinks from 2.68 to 0.73 dB and 2.79 to 0.84 dB respectively. No file normalization, clipping or whole-track compression. Retain A for direct review. **397:** Breakwater A+ alone normalizes overlap weights in quadrature to reduce the producer-reported pre-seam dip; the 405 ms overlap RMS rises from −18.70 to −17.44 dBFS, without changing either endpoint or the +2 dB release.

On adoption, start the first play at zero and use the same frame-rounded splice and buffer loop points for subsequent passes. Keep the approved MP3 unchanged; retain existing radio ducking, pause, resume, stop and per-round restart. Verify both maps and both Breakwater roles. The lab uses a bounded preview buffer instead of mutating the source; unit tests compare it to the shared actual-loop preparation helper. No commercial rights status changes.
