# Voice Lab independent draft production

The game continues to load its bundled runtime resources. Drafts are append-only records in the `voice-lab-assets` branch, registry `voice-lab-store/catalog.json`, with audio under `public/voice-lab/`. The existing Voice Lab page merges its bundled catalog with this registry, refreshing once on page open/reload or when the user selects Sync new batches; no polling or foreground-triggered requests. Raw GitHub is authoritative, jsDelivr is a fallback; network failures leave historical batches usable. Both sources are public; do not publish confidential or licensed third-party reference recordings.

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

## Rose B casting · 2026-12-16

[Portrait review](https://mastercook777.github.io/skyfront/voice-rose.html) compares five unchanged R12 scripts using the approved Rose V4 rig. The small mouth overlay follows a short RMS window, without phoneme detection. Reduced motion holds the portrait. This entry does not change the game catalog.

[First read](https://github.com/mastercook777/skyfront/actions/runs/49757531748) uses two original VoiceDesign clearance anchors and Base ICL. [Pickups](https://github.com/mastercook777/skyfront/actions/runs/49758915932) reuse the B1 speaker embedding with independent synthetic performance references. [Generator and settings](https://github.com/mastercook777/skyfront/blob/c49b99fb2ad655fcd052bd4231804aa2217f5a53/tools/voice-lab/generate-rose-b.py). WAVs in Actions artifacts are temporary. Keep approved source audio before expiry.

The recommended B1 set retains the first clearance and briefing, then uses R2 B3 for the HQ distress call, B4 for the quiet victory and B3 for withdrawal. B3 and B4 are performance variants of the same reference. B2 briefing exceeds its 3.4 s budget. No speed or pitch changes. The audition page checks pinned MP3 digests, tries raw GitHub then jsDelivr and keeps R12 references local. Approval remains pending.
