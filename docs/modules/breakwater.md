# Breakwater · Combat Lab

Owner — src/breakwater. Lab only via workspace or breakwater.html?role=commander or ?role=pilot. One local player and three AI. Rematch keeps role, frame and deck with a new seed. Skip and fly-in hand off to the same four pilots. Only live play advances 60 Hz simulation.

## Battle

map.ts owns the 180 × 112 harbor. Fly to the octagonal island. Only landed frames within 8 m contest it. The 25 s window opens at 55 s and repeats every 75 s unless occupied by an earlier event. Hold uncontested for a cumulative 8 s. Commander chooses north (N) or south (J), with AI fallback. A landing warning lasts 10 s. Use M for the overview.

battle.ts adapts shared hero, combat, production, capture, squad, Last Stand and match rules to two fleets and four independent pilots. Choose Balanced, Siege or Air cover in Commander preparation. C collects physical troops and E drops them on legal ground. Pilot delegates that entire loop. XP and upgrades belong to individuals. Each pilot feeds personal kills, fresh drops, team station IDs and survival into the shared Hero progression logic. Station income belongs to the team. Upstream service requires 12 safe seconds at the near station in that lane. Ground pressure there disables downstream service. Repair is uncapped up to actual max HP, 12 HP/s per landed frame or 3%/s per vehicle. Station guns rebuild after 30 continuous linked seconds.

port.ts, landing.ts and view.ts own the scene. shell.ts and hud.ts use production UI, meters, warnings and debrief. Scope styles to theme.css.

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

Across four isolated ramps, the unopposed 690 HP platform reached HQ firing range in 37.5 s and destroyed the HQ at 69.1 s. Two defending ground frames at lane center destroyed it after 13.8 s. Both scenarios omit supporting troops. Desktop Chrome, RTX 2070 SUPER, 960 × 540, sampled 120 render intervals per scene. Median / P95 was 16.7 / 16.8 ms in 1v1 and the four-frame 20-troop render fixture. Physical phone performance and human balance remain unmeasured.
