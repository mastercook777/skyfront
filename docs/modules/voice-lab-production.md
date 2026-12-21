# Voice Lab independent draft production

The game continues to load its bundled runtime resources. Drafts are append-only records in the `voice-lab-assets` branch, registry `voice-lab-store/catalog.json`, with audio under `public/voice-lab/`. The existing Voice Lab page merges its bundled catalog with this registry, refreshing once on page open/reload or when the user selects Sync new batches; no polling or foreground-triggered requests. Raw GitHub is authoritative, jsDelivr is a fallback; network failures leave historical batches usable. Both sources are public; do not publish confidential or licensed third-party reference recordings.

## Ash

Read the [casting and pickup guide](voice-lab.md) first. Use [ash_profiles.py](../../tools/voice-lab/ash_profiles.py) for each new English Ash take after hydrate. Keep the story character Ash and the Lab filter `role="pilot"`. Set `voice` to the explicit profile in the report and catalog. Use a readable `voiceLabel`. Retain the returned `ashReference` in the report.

```python
from ash_profiles import build_prompt

# prompt(wave, text, embedding_only) returns one Qwen VoiceClonePromptItem.
# pcm(path) decodes mono 24 kHz. Load the model revision from ash_profiles.CAST.
condition, ref = build_prompt("young_ash", "scene", "pv.lifeline.youngash", prompt, pcm)
row.update(role="pilot", voice=ref["profile"], voiceLabel="年轻 Ash", ashReference=ref)
# Use condition for this take only. Resolve again at every change of perspective.
# For the older narrator, e.g. build_prompt("mature_ash", "recollection",
#                                         "ash.everyone.ending", prompt, pcm)
```

[Reference registry](../../tools/voice-lab/ash-profiles.json) · [R23 model adapter example](https://github.com/mastercook777/skyfront/blob/voice-draft-ash-morning-fix/tools/voice-lab/generate-ash-morning-fix.py). Keep speaker inputs and delivery guides separate. Verify all files with `python tools/voice-lab/ash_profiles.py` after hydrate. Run `python -m unittest discover -s tools/voice-lab -p test_ash_profiles.py` on a plain checkout. Use the exact model, seed and resolved inputs in the generation record.

Publishing checks identified new Ash rows against the selected profile, perspective, hashes and catalog voice. Old inherited paths and ensemble controls stay playable. These checks verify declared provenance, not the sound of the output. Compare clean performances by ear before acceptance. Extend the registry deliberately for new approved guides, retaining earlier approved keys. Never select the last batch automatically.

## Produce a draft

Create a fresh branch `voice-draft-<unique-name>` from latest main. Add a new generator under `tools/voice-lab/generate-*.py` first, then commit `tools/voice-lab/draft-request.json` with:
```json
{"batch":"P01-R12","generator":"tools/voice-lab/generate-p01-revision12.py"}
```
The request commit triggers the workflow automatically. Alternatively use Actions > Voice Lab independent draft production > Run workflow on the branch, with the same inputs. Use a unique batch ID for each job. A generator writes a new catalog version, report, manifest and clean/radio files, optionally a review seed. The workflow hydrates prior drafts so accepted material can be reused. The publisher checks catalog/report consistency, audio decoding, actual duration, SHA-256, and inherited files, and atomically appends the batch to the store using a non-fast-forward-safe retry. It never pushes main, regenerates approved files, or builds the game. Existing draft batch IDs and asset paths cannot be overwritten; use a new revision.

## Approval and production

Review in Voice Lab and copy the whole batch feedback. Approval records are distinct from generated assets; reuse exact files and inherited approvals in the next batch's review seed. Draft upload does not enable voices in the game. Only explicit approval and a separate game integration PR may promote files from the draft store into the runtime, with full game and browser tests. The existing experimental runtime is unchanged.

## Limits

Browser discovery depends on raw GitHub or CDN reachability and propagation; cached registry entries can lag, especially on CDN fallback. The refresh control does not deploy or modify anything. Actions is still subject to runner quotas, and the branch is public. Historic local assets remain intact. Do not edit prior draft data in place.

## P02-R7 selection · 2026-12-16

[Phone listening room](https://mastercook777.github.io/skyfront/voice-review/p02-r7/) · [D11 comparison](https://mastercook777.github.io/skyfront/rose-mouth.html?rev=324). The [playlist](../../public/voice-review/p02-r7/playlist.json) maps 23 runtime IDs to exact clean and radio MP3s with SHA-256. All 15 Rose lines changed. Use R7 B for launch, F3 for the second capture and C for victory. Ash retains six R12 clips and uses P2/P4 for shootdowns. The MP3s match existing Git objects under public/voice-lab in main at 44763fb and [voice-lab-assets at a1a05a2](https://github.com/mastercook777/skyfront/tree/a1a05a2300b80868af5b3f681487323a1e4e8142/public/voice-lab). Lossless masters and review records remain local. Keep the game on its current R12 pack until the scene integration is reviewed. No audition source, model reference or private feedback export is needed at runtime.

## Rose B casting · 2026-12-16 (historical)

[Portrait review](https://mastercook777.github.io/skyfront/voice-rose.html) compares five unchanged R12 scripts using the approved Rose V4 rig. The small mouth overlay follows a short RMS window, without phoneme detection. Reduced motion holds the portrait. This entry does not change the game catalog.

[First read](https://github.com/mastercook777/skyfront/actions/runs/49757531748) uses two original VoiceDesign clearance anchors and Base ICL. [Pickups](https://github.com/mastercook777/skyfront/actions/runs/49758915932) reuse the B1 speaker embedding with independent synthetic performance references. [Generator and settings](https://github.com/mastercook777/skyfront/blob/c49b99fb2ad655fcd052bd4231804aa2217f5a53/tools/voice-lab/generate-rose-b.py). WAVs in Actions artifacts are temporary. Keep approved source audio before expiry.

The recommended B1 set retains the first clearance and briefing, then uses R2 B3 for the HQ distress call, B4 for the quiet victory and B3 for withdrawal. B3 and B4 are performance variants of the same reference. B2 briefing exceeds its 3.4 s budget. No speed or pitch changes. The audition page checks pinned MP3 digests, tries raw GitHub then jsDelivr and keeps R12 references local. Approval remains pending.
