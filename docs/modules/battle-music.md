# Battle music loop review

The producer approved both original tracks. The workspace's Battle Music Lab compares 8 seconds on either side of each seam. No file edits, new music downloads, or changes to live battle playback until the producer chooses a candidate.

| Track | Candidate | Loop start (s) | Loop end (s) | Crossfade (s) |
|---|---|---:|---:|---:|
| Break Through · 147 BPM | A recommended | 5.9085 | 170.8496 | .410 |
| | B earlier motif | 30.5572 | 148.1166 | .410 |
| Operation Breakwater · 148 BPM | A recommended | 16.6935 | 182.0940 | .405 |
| | B longer tail | 13.4509 | 185.3389 | .405 |

Both tracks analyzed as G minor. Beat-aligned candidates use one beat of smoothstep crossfade on the outgoing side against the natural lead-in to the next loop start. At the last outgoing frame the samples equal the natural predecessor of the incoming frame, independently for stereo channels. Recommended loops retain most of the arrangement including its climax; B offers a different musical transition. Objective sample continuity does not guarantee perceptually natural phrasing: audition before adoption. Baseline preserves the original end-to-start wrap.

On adoption, start the first play at zero and use the same frame-rounded splice and buffer loop points for subsequent passes. Keep the approved MP3 unchanged; retain existing radio ducking, pause, resume, stop and per-round restart. Verify both maps and both Breakwater roles. The lab uses a bounded preview buffer instead of mutating the source; unit tests compare it to the shared actual-loop preparation helper. No commercial rights status changes.
