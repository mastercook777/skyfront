# Breakwater playtest archive

[Current rules and reproduction](../modules/breakwater.md)

## 406 checks · 2026-12-19

The 405 pilot report (148548) ended 488.84 to 493.72 with all four posts held by blue. Three blue Leviathans dealt no HQ damage. Preserve the HQ result rule and all combat and economy values.

Use the same probe on c7114fe and 406, with the commands for 148548 and 7351 in the module guide. Each run automates all four seats for 24 games. The seeds reproduce the starting conditions, without the player's actions.

| Measure across both teams | Balanced 405 | Balanced 406 | Rotating 405 | Rotating 406 |
| --- | ---: | ---: | ---: | ---: |
| Commander grounded nearby during pressure samples | 180/3627 | 822/3569 | 78/3295 | 752/3177 |
| Leviathans damaging HQ / reaching HQ | 11/20 | 15/24 | 6/10 | 13/20 |
| Seconds holding four posts | 1366 | 1368 | 1035 | 680 |
| Enemy HQ damage per minute holding four | 173 | 223 | 210 | 312 |
| Ground contribution per minute holding four | 125 | 99 | 132 | 115 |
| Games reaching timeout | 7 | 4 | 7 | 3 |

Sample pressure at 10 Hz with a live pilot within 20 units of the convoy and a grounded enemy hero within 16. Count a live, grounded commander within 20. These samples measure proximity. Separately, all 64 two-attacker scenarios require actual commander damage within five seconds, including when the pilot stays airborne. Four-post windows count ownership including reconnects. Ground-only output fell and assault remained the dominant core. Keep watching both in player matches. These short runs do not establish win balance.

## 405 checks · 2026-12-19

The escort picks a reachable flank outside the hull and prioritizes an attacker working on Leviathan. Recheck after disengagement and when the pilot is unavailable. In the rear attack regression, a Vanguard follows the hull for two seconds. Mirror both lanes with both escort chassis and six starting positions. In 404, eight of the 24 scenarios still showed no retaliation after five seconds. In 405 every escort dealt damage within two seconds. The attacker can still land hits.

Use the esbuild command in the 402 section and run `node output/bw-tactics.cjs 823537 24 pilot`. This fixes blue to Pilot Vanguard and steps seeds by three to retain the heavy orange deck. Compare with the same probe on 1ca35af. All pilots are automated. A match seed cannot reproduce player controls.

| Orange team in 24 games | 404 | 405 |
| --- | ---: | ---: |
| Activated squads | 48 | 82 |
| Activations with distinct unit types | 46 | 81 |
| COMBINED core (armor, fire, repair) | 9 | 11 |
| Drops with fewer than three units | 65 | 39 |
| Full drops without a valid recipe | 16 | 4 |
| Matches with no activation | 2 | 1 |
| Eligible drops within 16 m of HQ | 44 | 72 |
| Matches at time limit | 4 | 6 |

In 405, eight of those 72 drops had a grounded opponent within 16 m at release, none had two. Across both sides, pilots within 18 m of their Leviathan had flight selected in 961 of 11065 samples at 10 Hz, down from 3513 of 12775. Check the increased raid frequency and late stalemates in human play.

Compare each pilot's airlifts (release time, coordinates, cargo, recipe and status) with team squads (actual touchdown). Partial, spent, busy, no-recipe or interrupted drops do not grant a new squad. Forming means still in flight at the end of the sample. Active records a successful activation even if its bonus has since expired.

## 404 checks

The HQ regression in battle.test.ts starts both defenders in flight directly above their HQ. It mirrors seven attack formations over both teams and both diagonals. Test actual hits, including Bastion's salvo, after a legal landing. With seed 7351 the last pilot touched down by 1.20 s and both had inflicted damage by 1.80 s in all 28 cases. The longest initial interval with both in full flight was 0.47 s. In the 401 diagonal tank case (74, 8) both remained in flight for the full six-second observation. Test carried reinforcements separately.

Repeat the 402 bot sample below on 404. Blue won 17 of 32, mean duration was 297 s, seven reached time limit. There were 84 confirmed HQ squad drops. Both pilots defended small groups for 81.5 team-seconds. Distant unassigned defense after a hit totaled 103.5 team-seconds. One 0.5 s sample counted a stale SECURE B goal on the respawn tick (seed 9146 at 303.5 s). Respawn resets the thinking timer and the next decision runs before movement. Watch for delayed return from a committed attack in human matches.

## 403 checks

With a local Vite server on port 5173 and Playwright Chromium installed, run `node scripts/breakwater-emitters.mjs 5173`. The probe only instruments its own local test page. Hold B and compare the simulated shell, repair and AA event positions against the actual BattleFX inputs before the bridge enters view, on the bridge, then after troops move out of view again.

Hidden units skip pose updates. A new model can sit at world zero on B. A reused one can retain a previous transform. Use the combat event snapshot for a hidden source and its animated weapon socket when visible. Keep projectiles crossing the edge of the view and avoid applying the visual fallback to targeting or damage.

## 402 checks

tactics.ts evaluates HQ pressure, feasible landing approaches, B arrival time, station supply and lift groups. A player at B can hold alone. Reinforcements respond to pressure. When the player is collecting a squad, their wing avoids starting a competing pickup. A committed drop may draw wing support. Keep the same troop supply, damage, cooldowns, capture speed and respawn rules for both teams.

The existing squadHud consumes the physical bay. Check the squad name, member pips, legal drop highlight, landing arrow, confirmed two-second formation notice, shared team countdown, and spent indicators. A second drop during the team bonus is ordinary. Check both player and wing activations, blocked sea drops and the expanded details panel on touch. Keep the panel readable during confirmation. No additional permanent row.

Reproduce the fixed-step bot sample from the repository root with the installed esbuild CLI.

```sh
npx --no-install esbuild scripts/breakwater-tactics.ts --bundle --platform=node --define:__SKYFRONT_VERSION__=1 --outfile=output/bw-tactics.cjs
node output/bw-tactics.cjs 7351 16
node output/bw-tactics.cjs 9140 16
```

Two independent seed ranges, all four pilots automated, blue Balanced deck and seed-selected orange deck. The sample compares the same scenarios on 18af86c and 402. It does not estimate human win rates.

| Metric | 401 | 402 |
| --- | ---: | ---: |
| Blue wins / 32 | 21 | 15 |
| Mean duration (seconds) | 152 | 314 |
| Time limits reached | 0 | 7 |
| Activated squads dropped within 16 m of enemy HQ | 23 | 85 |
| Ground goal outside valid deck, sampled pilot-seconds | 3417.5 | 0 |
| Both defending against fewer than three ground threats, sampled team-seconds | 693.5 | 124 |
| HQ hit within 1 s with all surviving pilots away and no defense order, sampled team-seconds | 16 | 100 |

AI now sometimes finishes an attack at the cost of a delayed return. Inspect late base trades and prolonged matches during playtests. Goal sampling every 0.5 s excludes loading, dropping and airborne interdiction.

## 401 checks

Keep YOU on the projected production anchor even when cards, radio, upgrade prompts or objectives change. Exercise both roles at 393 × 696, 295 × 521 and 844 × 390. Fly alongside WING and compare the rendered player bar against heroHealthPosition. Only nearby non-player bars may shift vertically.

B shares the four-station row. Check idle, warning, open with both capture tracks, automatic selection, lane and side, Leviathan health and firing. The two landing choices are temporary and Commander-only. Keep the five card targets, economy and action fan clear. Guidance and range sit inside the existing credits panel. Tap the minimap or press M to see wing intent and HP in the same space. Check that both lanes remain readable from above and that the combat camera and fog return on close.

## 400 checks

Breakwater fits a single landscape surface to the visible touch viewport. Undo visual viewport zoom before sizing the camera and canvas. Keep at least 660 logical pixels across to leave room for both thumbs and the centered army bar. Invert the same transform for masks and pointer deltas. A pan alone must leave both drawing buffers intact. Suppress Safari page gestures only during live touch play.

Check Pilot and Commander with B open, including portrait lock and a visible toolbar. Shrink 393 × 696 to 262 × 464 at 1.5×, pan and restore. Confirm unchanged buffer dimensions, working transform and no overlap of B, mission or resources. Also test 295 × 521 at 1× and landscape rotation. Browser emulation does not establish the trigger on iOS.

## 399 checks

Profile a fresh Chrome launch with immediate skip. The production HUD paints under the sortie screen while inert. Confirm that only Skip can be used in entry, controls return at handoff and repeated objective updates preserve unchanged DOM. Compare frame intervals with and without RMB. Keep the music gate at the actual start of play.

## 398 checks

- Use the original battlefield and harbor at the same viewport. Place a tank 9 m ahead. Hold reverse while firing, switch to lateral motion, then stop. Both frames retreat at 8 m/s. Vanguard resumes 12 m/s and Bastion 8 m/s. Verify lower-body yaw, foot contact and independent gun aim. At a wall the blocked velocity component must clear.
- The movement step takes harbor bounds of ±90 and ±56. The original scene retains the default bounds. RetreatController selects and blends reverse motion. Use the shipped Vanguard reverse cycle and Bastion ankle trajectories. Full Salvo owns the guns while aiming. Check that both thumb drag and pointer aim keep the sector through release.
- Every fixed tick snapshots each pilot before movement. Interpolate position, shortest yaw and travel distance together. Check the camera, rig, shadows, sector, lock origin and health at 60/120 Hz. Respawn and jumps reset history. Cap stall recovery at 80 ms as in the original scene.
- Compare the two muzzle sockets at a 79 ms display interval and with 96 cosmetic projectiles and 180 particles in use. The local barrels get launch-frame tracers and recycle old cosmetic effects. Keep impact time and damage independent. Protected targets must not take damage.

## 394 checks

- Follow the player to all four service pads and both HQs. At rest the mech torso should be centered, with pad text clear of the body. Allow water beyond the field of play. Keep the 0.20 s lead, overview, entry and playable bounds. In flight keep the original ground target, altitude and clearance. Use the aircraft shadow alone while loaded, scanning or climbing over a tower. Check the transform and drop buttons independently.
- Compare both player frames with the original pilot step over 39 landing ticks and 39 takeoff ticks at full stick on a clear lane. Ease between 18 and 12 m/s for Vanguard or 18 and 8 for Bastion. Retain AI navigation and harbor clearance rules.
- Hold right mouse in Bastion flight. Expect 18 m/s at base speed, no aim guide and no deferred burst after landing. Repeat with F, touch and gamepad. At base ground speed expect 8 m/s, 4 during accepted aim and a stop while firing. Takeoff cancels uncommitted aim.
- Move an active squad out of view, then bring it back elsewhere. Its rings must disappear and return at the new positions. Check that a reused troop root emits no wake at its previous position.

## 392 checks

- Compare both modes in the same viewport. Production and harbor share trainingCameraHalf, 22° vertical field, 50° pitch, 25/18 m framing, 0.20 s lead and follow/zoom rates of 4/5. The first map and harbor use defaults.altitude (5 m), the same heightOverRoof function, 1.8 m lateral clearance, 5 m approach, 1.15 m vertical clearance and a ground-level camera target. Verify 5.0 on sortie, both lane centers and all four capture centers. A bridge mast gives 13.16 m and a crane gives 13.26 m. A pair of targets just inside and outside the planar 18 m boundary must not change eligibility during the climb.
- Hide transported roots and the health group together. Keep the fill mesh intact. Check an injured enemy through pickup, release at 4 m, descent at 12 m/s and landing. Compare the original remaining HP and the bar fraction. Keep the player anchored when other ace meters overlap and preserve team colors.
- Review [LV-03 concept](../../public/lv03-study.png) against the combat render. The B deck is mobile. Keep its dry well, moving surface, minimap and passengers on the simulation clock. Test the seal descent, elevator rise, departure, gate, ramp and return with a passenger. At berth the former center is water. Pilot and Commander may take off independently.
- Air cannons follow airGunTarget with airborne candidates. Manual locks retain ground eligibility. HQ service uses hqRepairZone translated to 81 m and 18 HP/s for heroes. One allied ground troop receives up to 8 HP per repair truck cycle (0.7 s base interval). The emitter belongs to the truck. Keep continuous service free of repeated hit effects. LiveComms owns operator messaging.
- station.ts builds retractable harbor control rooms. towerSite supplies both geometry and obstructions. shuttle.ts drives launch clearance, radar and platform along the same four routes. hull.ts supplies contact points for melee and guns, signed clearance and ground separation. Keep the bridge and bypass open. Check blocked drops, return path, gun alignment and simultaneous destruction.
- Chrome touch fixtures exercised both roles, cargo count, route confirmation, lift, transit, offload and escort. Fixed seeds 7351–7358 yielded five blue wins with guns and seven without. With guns, duration ranged from 93.8 to 207.1 s. A pair of isolated defenders stopped the vehicle in 14.2 s. Undefended runs reached firing range at 37.5 s. These samples do not establish player balance.

## Presentation review

At 388, matching mode labels masked missing transformation, step and impact cues. In 390, compare against game.html and the Bastion battle route at normal camera distance. See [map iteration](../INDEX.md#map-iteration) and [published workflow](https://mastercook777.github.io/skyfront/map-development.html).

| Action | Shared owner | Harbor responsibility |
|---|---|---|
| Landscape, two-thumb input, gamepad | immersive, gamepad | Convert screen axes exactly once. Keep movement during RT, F or pointer hold. |
| Movement | vanguard-production, gait, bastion/motion, audio, fx | Sample each pilot, smooth grounded speed, foot contacts, engine and staged transform. Provide deck polygons to FX and crashes. |
| Equipment and fire | equipment, melee, special-weapon, bastion/gatling, bastion/full-salvo | Independent swap, lock, spin and sweep state per pilot. Release validates identities. |
| Hits | weapons, unit-art, fx, hero-crash | Resolve HP once in Battle. Feed cosmetic shots from live sockets and staggered launch events. No renderer damage callbacks. |
| Presentation | lock-display, bastion/fire-control, hero-health, unit-health, live-comms, debrief | One host per display. Reuse the production radio and release its scene scope. The map channel adds sea bed, ship, ramp, tracks and siege cannon. |
| New terrain | span, dockyard, port, landing | Paired suspension cable fade uses camera rays. Leave L1 and L2 open. Keep central island flight-only. |

Local Chrome comparison recorded WebGL output and audio for both frames in each mode, including landing, movement and takeoff. Compared stage dispatch, landing and actual mix output. In controlled four-pilot sessions verified lock acquisition, six-missile volley, paired Gatling sockets, saber contact, brace, crash, pause and mute. The 1v1 Bastion lab sample contained no foot contact during a short walk. No claim of identical audio output across different traffic or music. An RTX 2070 SUPER at 960 × 540 sampled 120 frames per scene. Median 16.7 ms and P95 16.8 ms in both 1v1 and a four-pilot scene seeded with 20 units. No inference about mobile GPU timings.

Regression runs cover cold sound-bank requests, one lock layer across re-entry, fire control, lock identity, staggered damage, empty-sector suppression, swap, locked portrait steering and simultaneous transformation. Physical device, hardware pad and player acceptance remain open.

## Mobile and scenery · 386

screen.ts uses shared immersive helpers. Portrait touch rotates the whole production surface clockwise. Map WebGL, labels, scrolling, joystick and aim to logical axes. Preload the flight icon. The 385 single tap missed secondary touches. e2e/breakwater.spec.ts tests sustained steering through landing, takeoff and orientation changes at 390 × 844, 360 × 740 and 844 × 390. Check physical orientation lock separately.

dockyard.ts builds structures. pavement.ts seeds wear. Deck alpha mips drive the shoreline. Solar shadows are static. signals.ts handles rotors, beacon and contact textures. Visual altitude does not change map.ts collision.

## Reproduction

Run npm test, npm run build, the Breakwater Playwright spec and npx vite-node scripts/breakwater-balance.ts. The latter outputs seeded full simulations and isolated siege controls under output/breakwater. Reports separate browser automation and fixtures from regular play.

390 · Seeds 7351–7358, both fleets automated, 5 blue wins and 3 losses with guns in 99.8–207.5 s. Without guns, 6 blue wins and 2 losses. Seed 7351, Commander/Vanguard, first contact 17.2 s, blue victory at 167.8 s with HQ 800–0. The first blue Leviathan dealt 154 to HQ. Reproduce with scripts/breakwater-balance.ts. These are smoke samples, insufficient for a win-rate estimate.

In 390, across four isolated ramps, the unopposed 690 HP platform reached HQ firing range in 37.5 s and destroyed the HQ at 69.1 s. Two defending ground frames at lane center destroyed it after 13.8 s. Both scenarios omit supporting troops. Desktop Chrome, RTX 2070 SUPER, 960 × 540, sampled 120 render intervals per scene. Median / P95 was 16.7 / 16.8 ms in 1v1 and the four-frame 20-troop render fixture. Physical phone performance and human balance remain unmeasured.
