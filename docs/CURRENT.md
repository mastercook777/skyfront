# Current handoff — v0.1.45
Updated 2026-12-09. Online https://mastercook777.github.io/skyfront/ ; verify Actions before claiming deployment.

## Latest
Confirmed v0.1.39 playtest: victory 1:36, HQ 800/0, posts 3/0, dispatch 30/30, airlift 0/0, losses 21/30, hero levels 3/4, control-seconds 178/21, hero takedowns/deaths 0/1. Earlier v0.1.38 matches included fast wins and a 7min loss after losing opening posts. Early territorial leverage remains excessive in producer experience. v0.1.40 batches damage during normal combat step until both sides have decided attacks, then removes casualties and evaluates capture. Does not fully eliminate movement/target evaluation ordering. Forward supply link requires 12 uninterrupted safe seconds instead of 5 cumulative seconds. Same income, damage, production, AI and capture rules. Version displayed in match report.

v0.1.41 adds PC battlefield LMB tap/hold load and RMB missile, using mouse events for simultaneous left/right presses, release outside canvas and blur cleanup. HUD and keyboard/touch unchanged; right mouse also runs Playground salvo. No gameplay balance changes.

v0.1.42 fixes desktop Space activating focused HUD buttons (including switching back to Playground): active-game Space transforms; restore canvas focus after reset/mode change, LAB close and battlefield mouse actions. Preserve native keyboard behavior inside settings/upgrade/end overlays. Browser regression added to visual review. No balance changes.

v0.1.43 fixes clipped landscape match-end controls: bounded result card, fixed header/footer and independently scrollable stats/builds, safe insets and reset scroll. No gameplay changes. Producer proposes functional sites (e.g. repair stations) and battlefield layout changes; design discussion only, preserve current three economic posts until reviewed.

v0.1.44 introduces the producer-approved generated 2D icon atlases, mobile-only icon presentation for actions, unit cards and status, dynamic cooldown/count/state indicators and accessible labels. Existing 3D art and controls remain unchanged. No balance/map changes. Next visual gate is mobile readability and touch comfort; functional sites/repair stations remain a design proposal.

v0.1.45 fixes producer-reported mobile unit icons hidden by legacy span CSS, top overlap and oversized bottom HUD. Shared safe-area zones, smaller light army strip, fixed action slots with breathing room and icon-only match return button. Dedicated mobile browser regression across five landscape/safe-inset sizes; verify CI before reporting results. No map/balance changes.

## Next gate
Full match playtest; compare early lead, contested posts, time to HQ damage and ground losses. No proof that first-shot ordering caused observed results; if excessive early advantage persists, investigate actual reinforcement transit time, HQ defense and lane concentration. Avoid artificial comeback income. Device acceptance pending.
