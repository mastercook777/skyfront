# Campaign — foundation and production contract

Approved planning 2026-12-19, before Lifeline production. Engineering contract; [narrative](../narrative/README.md) owns lore; [development record](https://mastercook777.github.io/skyfront/campaign-development.html) owns evidence. **Specification, not implemented runtime.**

## Boundary and shared baseline

- Same production input/action interfaces, rigs, combat, logistics, units, collision, sound/FX, HUD components and SceneScope. No forked engine, imitation feedback, or hidden concurrent renderers. Preserve SIM and both Skirmish maps. This is a quality floor, not a Skirmish presentation lock.
- Inherit the [map workflow](https://mastercook777.github.io/skyfront/map-development.html). Audit Frontline 120×78, fixed lanes and `map.ts`, `territory.ts`, `sim.ts`, `match.ts` plus existing adapters; these assumptions are not Campaign geometry.
- Authored asymmetric map data: bounds, collision/height/walkability, route graph, legal spawn/landing/drop, facility/repair IDs, initial ownership. Shared geometry/simulation with tested existing-map adapters; do not duplicate rules to bypass constants.

## Campaign presentation freedom (approved direction)

- Share mechanics and real event semantics; allow mission-authored initial forces, available actions, resources, reinforcements, recovery/respawn and success/failure rules through explicit policies. Keep competitive balance and symmetric pacing specific to Skirmish.
- Campaign owns presentation direction via a small mission/phase-level presentation contract: per-phase camera framing, target/anchor, offset, zoom, angle, transition and optional brief directed shots; contextual HUD composition, music cues and scene pacing. Reuse shared camera/input/HUD/audio implementations, not a second engine. No requirement to duplicate Skirmish camera poses, layout or pacing; author and test actual values per mission. Candidate interface: `CampaignPresentationProfile` (audit existing camera APIs first).
- A controlled parity comparison uses the same camera/input/volume to isolate feedback differences; the actual mission may use its own framing. Validate both the reference and authored views, including mobile readability, lock/target and movement mapping, visibility of threats and objectives, camera collision/clearance and comfortable transitions. Never silently change camera-relative controls during player control. Directed shots must declare input ownership, protect the player from unavoidable damage while control is withheld, allow safe skip where appropriate, restore a valid playable camera/input/HUD state and clean up on retry/exit; camera timing is not an objective-completion signal.
- Start with the smallest useful presentation seam and one configurable view in F0/F1; add directed transitions/shot timing in F3 with real mission triggers. No universal cinematic editor or full shot library required before Lifeline. Concrete shot decisions remain content candidates.

## Foundation gates (planned, not implemented)

| Gate | Work and exit condition |
|---|---|
| F0 · baseline | Freeze a reproducible production reference (version, frame, input, camera, audio); inventory shared/adapted/map-only interfaces. Mount an isolated Campaign Lab, compare a complete encounter from the same shared runtime for both frames, including transformation, movement, first/last hit, down/return, legal airlift/capture, sound and input. Prove the controlled reference view and a narrowly configurable Campaign view without changing controls or feedback; no full map work until core parity is proved. |
| F1 · authored battlefield | Introduce a map descriptor/adapter; prove a small asymmetric test layout with arbitrary bounds, valid routes, facilities and legal spawn/drop. Same asset/physics/rendering/AI interfaces; author camera anchors/clearance and map-specific framing without modifying competitive presets; existing Frontline and Breakwater behavior validated. |
| F2 · mission direction | Versioned mission data, objective IDs, initial state, staged events/conditions, enabled reinforcements, win/loss/retry policy. A small mission director evaluates authoritative simulation events/state once, independently of presentation or frame rate. Capture/connection and delivery use real events; no timers or dialogue pretending an objective occurred. Deterministic seeds and legible objective state. |
| F3 · narrative | Briefing, contextual input hints, typed radio trigger IDs, subtitles, approved voice/portrait and sortie reuse; phase-triggered camera/presentation transitions with explicit input ownership and safe handoff. Skip/pause/interrupt must not advance military objective logic. Respect shared audio and SceneScope ownership; no unapproved generated placeholder recordings in a release candidate. |
| F4 · progress | Versioned local Campaign profile separate from Skirmish/SIM/preferences; completed mission IDs, unlocked entry, story era, checkpoint/replay policy. Commit progress idempotently only on confirmed success. Retry resets mission-owned state; replay must not regress saved progress or switch historical era globally. Select era presentation through a single resolver when Part II is produced; do not implement unused new menus/OP now. |
| F5 · integration | Lab exposes stage selection/reset, seeded encounter, objective/event trace, screenshots/continuous sound footage and report export solely in review mode. End-to-end briefing → sortie → mission → debrief → progress, restart/re-entry, weak network/input and both existing map regressions. Candidate can then be shown for producer acceptance. |

Candidate interface names: `CampaignMissionDefinition`, `MissionDirector`, `ScenarioMap`, `CampaignProgress`. Audit first; prefer minimal shared seams. Existing code: [runtime](runtime.md), [army](army.md), [match AI](match-ai.md), [warfield](warfield.md), [art direction](art-direction.md). SIM `simulator-objectives.ts` is prior event-driven objective evidence, not a Campaign controller.

## Content production after foundations

1. Brief/phase goals → asymmetric topology/routes/landmarks → art concepts → small shared encounter → validated clearance/routes → full environment → real objectives/events/comms → review → approval → production. Blockouts are internal, never the handoff.
2. [Lifeline](../narrative/LIFELINE.md) is a dedicated asymmetric map, not a Frontline reskin. Reuse assets/technology. Map production waits for F0/F1 and the mission seam demonstration.
3. Match camera/input/volume for controlled action comparisons only. Separately accept each mission's authored framing, pacing, HUD and transitions on its own merits; test camera-relative input, targets, threats and safe return from directed shots. Check mobile readability, terrain/landing/clearance, frame time, HUD/voice/camera, scene cleanup, completion/failure/skip/retry/save/replay, both maps, cold public route/build. Separate automated, desktop, simulated touch and device evidence. Keep failures visible; no production before approval.

## Record maintenance
Each iteration records date, scope/commit, direct review URL, baseline/evidence, issues/fixes, acceptance and next gate. Separate planned, observed and accepted; do not rewrite failures. Update this contract in place and `CURRENT.md` with latest handoff.
