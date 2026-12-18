# Breakwater · Combat Lab

Owner — src/breakwater. The workspace and breakwater.html?role=commander or ?role=pilot use the same standalone entry. Keep the production hub and game independent. One local player plus three AI. No network session. Rematch keeps frame, role and deck but rolls the seed. A real-time formation fly-in yields the camera to the same four pilots on skip or completion. Only live play advances the 60 Hz simulation.

## Battle

map.ts owns the 180 × 112 harbor. Fly to the octagonal island. Only landed frames within 8 m contest it. The 25 s window opens at 55 s and repeats every 75 s unless occupied by an earlier event. Hold uncontested for a cumulative 8 s. Commander chooses north (N) or south (J), with AI fallback. A landing warning lasts 10 s. Use M for the overview.

battle.ts adapts shared hero, combat, production, capture, squad, Last Stand and match rules to two fleets and four independent pilots. Choose Balanced, Siege or Air cover in Commander preparation. C collects physical troops and E drops them on legal ground. Pilot delegates that entire loop. XP and upgrades belong to individuals. Each pilot feeds personal kills, fresh drops, team station IDs and survival into the shared Hero progression logic. Station income belongs to the team. Upstream service requires 12 safe seconds at the near station in that lane. Ground pressure there disables downstream service. Repair is uncapped up to actual max HP, 12 HP/s per landed frame or 3%/s per vehicle. Station guns rebuild after 30 continuous linked seconds.

port.ts, landing.ts and view.ts own instanced scenery, rigs, effects, camera and rendering. shell.ts and hud.ts bind production UI assets, C-Lite components, world meters, warnings and debrief. Keep map-specific layout changes in theme.css. Radio uses the battle track plus procedural event cues. New calls use text.

## Mobile and scenery · 386

screen.ts passes the visual viewport to the shared immersive helpers. Portrait touch rotates the entire production surface clockwise. Keep the WebGL canvas, labels, menu scroll, joystick and drag aim in logical coordinates. Do not rely on synthesized clicks for a second finger. Keep the reverse transform image preloaded in breakwater.html so a cold first landing shows the takeoff icon. Regression sequence in e2e/breakwater.spec.ts starts at 390 × 844, 360 × 740 and 844 × 390, holds the stick through landing and takeoff, then reverses the viewport and lands again. The 385 single tap check did not catch the issue. Also check a physically locked device when available.

dockyard.ts builds hulls, equipment and structural details. pavement.ts paints the seeded wear pass. The deck alpha mips supply the shoreline to the water shader. The sun renders a static shadow map once. signals.ts handles the offshore rotors, capture beacon and contact textures. Flight clearance is visual. map.ts remains authoritative for land, cover and traffic.

## Reproduction

Run npm test, npm run build, the Breakwater Playwright spec and npx vite-node scripts/breakwater-balance.ts. The latter outputs seeded full simulations and isolated siege controls under output/breakwater. Reports separate browser automation and fixtures from regular play.

Seeds 7351–7358, automated control of all four pilots, station guns on, yielded four blue wins and four losses in 113.5–420 s. Disabling guns changed two winners. Pilot/Vanguard 7354 had first contact at 17.3 s. Blue won the second island round but lost the northern Leviathan before it fired. Orange landed south at 234.6 s, fired at 274.7 s and dealt 332 HQ damage. Blue lost at 286.3 s. These are small balance probes.

Across four isolated ramps, the unopposed 690 HP platform reached HQ firing range in 37.5 s and destroyed the HQ at 69.1 s. Two defending ground frames at lane center destroyed it after 13.8 s. Both scenarios omit supporting troops. Desktop Chrome, RTX 2070 SUPER, 960 × 540, sampled 120 render intervals per scene. Median / P95 was 16.7 / 16.8 ms in 1v1 and the four-frame 20-troop render fixture. Physical phone performance and human balance remain unmeasured.
