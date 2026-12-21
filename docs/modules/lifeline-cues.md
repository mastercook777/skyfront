# Mission 01 · Lifeline media intake

[D02 read](https://mastercook777.github.io/skyfront/lifeline-script/d02.html) · [Voice Lab](https://mastercook777.github.io/skyfront/voice-lab/?version=P05-R2-LIFELINE) · [Source](../../public/lifeline-script/d02.html). 11 proposed en-US lines, 25.97 s of dialogue in a 37.06 s rehearsal. Inter-scene gaps are compressed. Keep the event triggers, skip and interruption policy in the script. Prefix article IDs with `lifeline.part-i.valley.`. [D01](https://mastercook777.github.io/skyfront/lifeline-script/) remains an archive.

[First read](https://github.com/mastercook777/skyfront/actions/runs/50714900548) used young Ash R06-B, Rose P02-R2 with P02-R7 guides, Duncan’s P03 design and A1 seed 23207, and one new synthetic Highwatch technician. [Pickup](https://github.com/mastercook777/skyfront/actions/runs/50716071086) changed only 03.stranded for clearer pronunciation. Automatic transcription now hears “High watch”. The 2.88 s take fits the 3.17 s shot. [Pinned manifest](https://github.com/mastercook777/skyfront/blob/0e42b4255a30b30cd36b0b5bf1d4aef389d86771/public/voice-lab/p05-r2-lifeline/manifest.json) covers both reels and all 11 clean/radio pairs. Ten pairs are byte-identical to R1. Check character continuity and performance by ear. No runtime changes or take approvals.

The cues below describe the existing chart fallback. The [full PV](../narrative/PV.md) has its own timing and dialogue. Do not concatenate the two intros.

Part I / en-US / candidate v0.5.414. All rows are **subtitle only** and pending final script and recording approval. Keys have prefix `lifeline.part-i.`. Read 072 as “zero seven two” and AF as letters. No character speaks the section headings. Times are reading windows, never gameplay conditions.

| Event | Speaker | Window | Subtitle |
|---|---|---|---|
| intro.0 | Narration | 5 s | Before the war, the same freighters called at all three ports. |
| intro.1 | Narration | 5 s | Ore from the interior crossed the sea to Aurora’s mills. |
| intro.2 | Narration | 5 s | Their engines flew east again, carrying the next season’s supplies. |
| intro.3 | Narration | 5 s | In the Free Ports, crews kept the cargo moving between them. |
| intro.4 | Narration | 5 s | Aurora wanted one escort command to keep every flight safe. |
| intro.5 | Narration | 6 s | Meridian refused to yield control of its skies. The ports demanded free passage. |
| intro.6 | Narration | 5 s | Escorts became patrols. Now every crossing needs clearance. |
| intro.7 | Narration | 5 s | A Compact counterattack has cut the Commonwealth supply line at Red Span. |
| intro.8 | ROSE | 5 s | Ash, the convoy is stranded west of the bridge. Get our people across. |
| intro.9 | BASTION | 3.7 s | I’ve got the other pass, Ash. Take the river. |
| intro.10 | ASH | 4 s | Copy. Tell those drivers to keep their engines running. |
| arrival | Rose | 5 s | Ash, reach the west approach. Look for the red towers. |
| intervention | Rose | 5 s | Break their armor before it reaches the trucks. |
| airlift | Rose | 5 s | Get infantry across Red Span. Secure the freight terminal. |
| hold | Rose | 5 s | They’re coming down the valley. Keep the road open! |
| retake | Rose | until control returns | The line is down! Get infantry back in. |
| convoy | Rose | 8.8 s | First convoy across Red Span. They’re waving at you, Ash. |

- Intro 0–3 recall ordinary trade. 4–6 tighten from disagreement to mobilization. 7 identifies the immediate cut. 8 is a direct order, 9 a familiar reassurance and 10 dry confidence. Priority 1, sequential per story beat. Resume repeats the interrupted beat. Skipping cancels the entire sequence.
- Phase entries are priority 2. Guide, identify threat, direct transfer, then warn. One subtitle at a time, superseded by the next live phase. Retry repeats only the restored phase. Retake is urgent priority 3, continuous while unsecured. Convoy replaces every previous line with relief, skippable once.
- The independent lifeline-pv route uses a scoped realtime player. The optional film argument remains a video URL. Current motion uses original route graphics over the shipped cloud-sea-v1.webp. Existing LiveSortie clearance/catapult, battle feedback, field music, Wayfarer and SIM reuse their production assets. No new voice, face, mouth animation or altered master. Disable regular HQ chatter here.
- Pending Voice Lab intake per [contract](campaign.md#campaign-voice-and-2d-production--v01) for narration, Rose, Ash and Bastion. Use the [2D registry](../../art/2d/README.md) and [OP sources](../../art/op/README.md) for Part I Rose bridge, Ash and Bastion flight portraits, port/escort establishing art and Red Span convoy cut. Commission only missing poses after selection. Record approved hashes, duration and mix before substitution.
