# Breakwater · Combat Lab

Owner — src/breakwater. Lab only via workspace or breakwater.html?role=commander or ?role=pilot. One local player and three AI. Rematch keeps role, frame and deck with a new seed. Skip and fly-in hand off to the same four pilots. Only live play advances 60 Hz simulation.

## Battle

map.ts owns the 180 × 112 harbor. Fly to the octagonal island. Only landed frames within 8 m contest it. The 25 s window opens at 55 s and repeats every 75 s unless occupied by an earlier event. Hold uncontested for a cumulative 8 s. Commander chooses north (N) or south (J), with AI fallback. A landing warning lasts 10 s. Use M for the overview.

battle.ts adapts shared hero, combat, production, capture, squad, Last Stand and match rules to two fleets and four independent pilots. Choose Balanced, Siege or Air cover in Commander preparation. C collects physical troops and E drops them on legal ground. Pilot delegates that entire loop. XP and upgrades belong to individuals. Each pilot feeds personal kills, fresh drops, team station IDs and survival into the shared Hero progression logic. Station income belongs to the team. Upstream service requires 12 safe seconds at the near station in that lane. Ground pressure there disables downstream service. Repair is uncapped up to actual max HP, 12 HP/s per landed frame or 3%/s per vehicle. Station guns rebuild after 30 continuous linked seconds.

port.ts, landing.ts and view.ts own the scene. shell.ts and hud.ts use production UI, meters, warnings and debrief. Scope styles to theme.css.

## Presentation review

388 · Local Chrome traced Vanguard landing, walking and taking off. Both entries showed identical mode labels. Only 1v1 dispatched staged transformation, landing dust and foot contacts. This measured calls, not audible output.

| Action | Production | Gap at 388 |
|---|---|---|
| Movement | main.ts, audio.ts, fx.ts, gait.ts | Radio groups shift, rockets and ramp. Missing landing and step cues. |
| Weapons | combat.ts, weapons.ts, unit-art.ts, fx.ts, hero-crash.ts | Generic events and canvas strokes lose weapon identity, muzzle pose, trails and breakup. |
| Motion | vanguard-production.ts, equipment.ts, bastion/motion.ts, bastion/full-salvo.ts | Simplified rig inputs. Check switching, melee, bracing, recoil and sweep. |

Keep ship, ramp and Leviathan events distinct. Pass terrain, shooter, target and weapon identity to shared presenters. Verify single damage resolution, pause, mute, rematch and cleanup.

## Mobile and scenery · 386

screen.ts uses shared immersive helpers. Portrait touch rotates the whole production surface clockwise. Map WebGL, labels, scrolling, joystick and aim to logical axes. Preload the flight icon. The 385 single tap missed secondary touches. e2e/breakwater.spec.ts tests sustained steering through landing, takeoff and orientation changes at 390 × 844, 360 × 740 and 844 × 390. Check physical orientation lock separately.

dockyard.ts builds structures. pavement.ts seeds wear. Deck alpha mips drive the shoreline. Solar shadows are static. signals.ts handles rotors, beacon and contact textures. Visual altitude does not change map.ts collision.

## Reproduction

Run npm test, npm run build, the Breakwater Playwright spec and npx vite-node scripts/breakwater-balance.ts. The latter outputs seeded full simulations and isolated siege controls under output/breakwater. Reports separate browser automation and fixtures from regular play.

Seeds 7351–7358, automated control of all four pilots, station guns on, yielded four blue wins and four losses in 113.5–420 s. Disabling guns changed two winners. Pilot/Vanguard 7354 had first contact at 17.3 s. Blue won the second island round but lost the northern Leviathan before it fired. Orange landed south at 234.6 s, fired at 274.7 s and dealt 332 HQ damage. Blue lost at 286.3 s. These are small balance probes.

Across four isolated ramps, the unopposed 690 HP platform reached HQ firing range in 37.5 s and destroyed the HQ at 69.1 s. Two defending ground frames at lane center destroyed it after 13.8 s. Both scenarios omit supporting troops. Desktop Chrome, RTX 2070 SUPER, 960 × 540, sampled 120 render intervals per scene. Median / P95 was 16.7 / 16.8 ms in 1v1 and the four-frame 20-troop render fixture. Physical phone performance and human balance remain unmeasured.
