# R1 — persistent production runtime

## Production rematch · 0.5.375

The result’s Rematch routes through the same current flight-deck mount and starts the departure once ready, without a second confirmation or dock-arrival delay. Carry the previous frame, exact ordered player and rival decks, plus opponent preference in the validated internal route; do not reroll Varied AI or depend on browser storage. The normal linked cinematic and SKIP both hand off to a fresh match; direct legacy studios remain independent.

## Scene graphics recovery · 0.5.373

Opening, Hub and battle acquire WebGL 2 on the destination canvas before Three r174 initializes. A normal start keeps the existing settings. On refusal, wait 200 ms, retry, then wait 600 ms and allow the browser to choose the GPU with antialiasing off. Never remount the scene, replay audio or discard the departure link during these attempts. Give up to the existing scene fallback if all three requests fail. A closed scope cannot retry. Verify the context attributes again on Three upgrades.

A lost battlefield pauses simulation until browser restoration. This does not force a driver reset or reload the page. Inspect document.documentElement.dataset.webglHistory for the last twelve local events. Planned disposal is excluded. Run e2e/webgl-recovery.spec.ts for fault injection.

## VF-02 production sortie · 0.5.371

[Review](https://mastercook777.github.io/skyfront/?preview=bastion&rev=369) enters the Hub with VF-02 selected. Launch in either form. The in-memory DepartureLink carries the actual departing frame, sky cover, terrain and music across the scene swap. The wide chase camera follows the folded airframe about its flight pivot. Its landing trail samples the two nacelle exits. SKIP carries the same frame to the final gameplay pose. Both paths start a fresh match clock. Rose briefs the objective after control. Both pilots are playable from the ordinary Hangar. The carrier selection overrides stale URL metadata. Direct match preparation also accepts frame=bastion. Simulator lessons always use Vanguard. Returning from an active match or its report keeps the assigned frame in memory.

## Production flight deck · 0.5.363

[Play](https://mastercook777.github.io/skyfront/). Vanguard uses the flight deck by default in the production Hub. The standalone hangar still requires departure=1 for rehearsal. Save the committed deck URL at SORTIE and keep standard scene preparation and recovery. Bake the two deterministic battle textures on a Hub worker. Consume transferred pixels if ready, otherwise use the original local generators. The worker stops when complete or on scope disposal.

The exit flare covers the cut at release +1.59 s. In the live departure, departure-dive samples the forward vector at 120 Hz so the aircraft and the wakes share the same path. Banking starts at 2.32 s, pitch follows at 2.59 s and the jet crosses the cloud deck at 3.67 s. The high camera tracks the crossing before following through. The near banks sit at separate heights above the new painted cloud-sea-v1.webp plate. Keep the 4.17 s finish and the original launch cue. Pointer starts leave SKIP unfocused. Keyboard focus highlights the shaped skin.

Attach the final sky frame and feathered cloud layers above the body before scene disposal. Let the browser commit the animations before synchronous work. First map render triggers the dissolve. Keep the live approach length and respect reduced motion. Transfer music before disposal. Early SKIP cancels the deck cues and starts the battle song. After ignition keep that source playing. Either skip converges at LIVE_END without replaying the approach. The Hub owns the only SKIP button for a linked flight. The battle scene mounts a SKIP control only for its own independent cinematic and removes it on map reveal.

V4 owns launch dialogue. Suppress sortie comms in the descent. After finishLiveSortie, allow the P02-R7 objective once at 0.8–3 s of unblocked battle time, including after skip. Live events supersede it. It does not consume a normal report slot.

Producer authorizes single-document architecture 2026-12-13 after T1 cross-page fades and N7 prewarm still expose independent document/audio activation. Root launches one persistent document; opening/title → Hub → sortie/battle or simulator → Hub / Operation Loadout. Same release, same hardware AudioContext, no iframe or new document during normal flow. Legacy sortie.html, hangar.html, game.html, OP/HUD/Battle Sortie studios and Playground remain independent dev/direct escape entries.

As of v0.5.297 the opening loader uses op-v2/production.ts for each mounted visit, including returns to Title. It supplies a fresh U4.1 reel to the shared player. The runtime still reads the release-matched stage and styles from sortie.html. Its standalone script remains the previous cut for comparison. Review transport and cut selection are confined to op-v2u.html.

Scene modules export mountOpening/mountHub/mountBattle(scope, route). Separate standalone page wrappers call the same mounts. Runtime lazily imports modules and release-matched presentation HTML/styles; only one active scene DOM and CSS cascade, no hidden battle renderer. Route URL is an in-memory argument including exact validated deck snapshot, not browser navigation. Fade before swap; reveal at first healthy frame or bounded fallback. Game document URL stays at root; refreshing intentionally restarts opening. On scene exit, cancel owned RAF/timers, remove global input/media listeners, disconnect ResizeObservers, stop audio sources, revoke decoded object URLs, dispose renderers and lose their contexts only at scene exit (not the existing live battle reveal or rematch). Retain battle FX sample bank and shared AudioContext; bounded 24MiB verified compressed asset memory plus existing optional CacheStorage, no persistent decoded full-track cache. Trusted initial input primes/resumes shared clock; browser interruption still requires ordinary user input, never forced LAUNCH gate. OP, Ready Room and sortie/music each retain accepted timing and gains. Existing settings/mute remain per source.

Results return to Hub or Operation Loadout (no old configuration dialog in normal result flow). Simulator and legacy Playground remain available. No balance, asset master, OP shot, P33/B3 visual changes. Release mismatch or failed scene presentation exposes Retry and direct entry. Production deployment must be tested on branch: desktop/mobile single-document token, one AudioContext constructor, actual Army Deck selection and battle, return to Hub, no uncaught page errors. Also check direct legacy entry; physical iPhone sustained memory, audio interruption and visual review still required. CI status is evidence, not an assumption.

R2: special Hub→deploy transition keeps source visible during destination preparation, uses bounded verified guide plate as optical bridge through mount; ordinary transitions unchanged. Release cover on healthy reveal or recovery. Preserve one active scene renderer and one shared AudioContext.

R3: wait visibly for destination readiness, then fade scene audio .55s and swap after .6s, including battle withdrawal. Hub guide bridge has no routine loading label. Keep standalone navigation fade; error recovery still labeled. Late music joins with short ramp; original cue and continuous battle source retained.

R4/L7: replace the guide-plate bridge with an isolated snapshot of the actual Hub DOM and freshly rendered canvases, held only through destination mount and dissolved on first healthy sortie frame. Keep only one active renderer. Outgoing music ownership transfers to shared audio retirement: 1.25s scheduled gain ramp, stop/disconnect after the audio-clock deadline, not scene disposal; Hub→sortie retirement begins at reveal. Production sky-only sortie bypasses both inherited OP full-screen white veil and separate full-frame cloud gradient; use one faint edge-cloud layer and preserve approved OP optics and real-world handoff. Physical Safari review required.

R5/L8: producer accepts flash-free R4 and authorizes only sortie polish. Confirm Sortie synchronously (CTA, brief muted-aware tone, peripheral UI recedes); paint before mount. Earlier verified asset prewarm and inactive battle CSS warm without new renderer. Keep actual source frame and audio-clock retirement. Live-only powered descent bounded pitch/curvature bank, edge-masked clouds/airflow and stronger wake; no full-frame white fill. Retain trajectory, camera convergence, OP and locked idle Hub. Physical review pending.

R6: normal production bootstrap and opening asset/audio loading expose no navigation links (even on slow network). Keep approved logo/progress, actual failure recovery only; preserve OP playback Skip and independent developer routes.

R7: root first paint uses inline scoped CSS, the same clockwise virtual-landscape 16:9 stage and Loading appearance as production OP. It must work before module download and respond to physical rotation without a gate. Normal loading remains link-free; only actual failures show recovery. Preserve all scene layouts.

R8: preserve the original OP frame and existing battle full-bleed surface, fill the viewport in Loading, expand wide Title only with height-bounded foreground and uniform sky scaling. Hub measures visualViewport consistently. No OS toolbar override or native fullscreen promise. Keep locked 16:9 layout and L7/L8 flash-free entry.

R9: producer rejects R8; restore R7 geometry and Hub layout. Only match bootstrap and opening Loading background #07101b, including outside the 16:9 stage, while Loading visible. Restore normal authored background after gate closes. No further screen-ratio work.

R10: no screen-ratio changes. Stable #07101b bootstrap/OP/Title outer matte and root/manifest theme; no cold bootstrap scene cover, since both Loading stages match. Other transitions keep original occlusion. Keep authored geometry, OP art and Hub/battle unchanged. Physical Safari chrome still OS-controlled.

R11: producer explicitly approves deleting both original 3% OP bars. Keep authored 16:9 stage and all scene geometry. Bootstrap, OP, Title, Hub, battle, direct-entry meta and scene covers use #07101b for outer document matte; no timing or internal art changes. Safari chrome remains OS-controlled. Do not add framing masks without approval.

C03 experiment: `?comms=1` is read from persistent document URL through scene changes; Hub prewarms only when opted in. Scene-owned voice sources use existing audioContext; music-only duck factor .55, alarm and FX unchanged. No new document, no dialogue gate, stop on skip/reset/departure/hidden, result stays immediately actionable. Optional additional `commsReview=1` gates automated match-damage test hook only. No change to normal entry.

Ready Room continuity (Simulator P1): document-owned music session with scoped UI/gesture listeners. Only successful Hub→game.html?sim=1 and active VR Simulator→Hub transitions preserve the session; other departures retire the source, actual battle entry from LAB retires it too. Bind the new view to the existing source or pending decode without resetting loop phase/mute. Independent HTML routes start their own audio session. Regression instruments real looping source starts and compares source identity across the full round trip.
