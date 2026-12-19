# Breakwater · Operation and Combat Lab

Owner — src/breakwater. Standalone lab via workspace or breakwater.html?role=commander or ?role=pilot. One local player and three AI. Rematch keeps role, frame and deck with a new seed. Skip and fly-in hand off to the same four pilots. Only live play advances 60 Hz simulation.

## Operation · 410

Open the main game and select Operation, or use `/?preview=breakwater` for the real Hub with the harbor selected. Append `&role=pilot` for Pilot. The default entry keeps Frontline. The two arrows switch between built-in maps. Project the harbor from geometry.ts without creating another renderer. Choose a frame in Hangar. Operation owns role and Army Loadout. Both roles can confirm five distinct units with infantry or rocket. Commander can pause their production during play. Pilot delegates production and landing to AI. Cancel discards edits. Keep the last confirmed harbor deck in `skyfront.breakwater.armyDeck` separately from Frontline.

The Hub snapshots role, frame, ordered deck and seed at launch. The selector follows the slopes of the two header panels in logical landscape coordinates. The other frame joins on the far left over the clouds with its own flight path and exhaust. Both bank and dive. The live harbor samples two wakes and returns each visual rig to its real starting position. The shared departure transfers its cover to the real harbor. Skip and normal descent hand off at simulation time zero. Withdraw requires confirmation. Rematch launches through the Hub with a fresh seed. Loadout returns to the harbor editor. Keep 406 AI and combat values frozen. Use projected mobile shadows for fighters and troops. Exclude them from the fixed atlas even on restoration. When the 48 ribbons or 180 particles fill, reuse fading trails and expendable particles for Full Salvo. Local fire can take a background ribbon without changing its missile. Confirm mobile Safari memory, background/restore, audio and alternating missions on device during repeated sorties.

## Battle

map.ts owns the 180 × 112 harbor. Fly to the octagonal island. Only landed frames within 8 m contest it. The 25 s window opens at 55 s and repeats every 75 s unless occupied by an earlier event. Hold uncontested for a cumulative 8 s. Commander chooses north (N) or south (J) by tapping, pressing a key or using D-pad up/down. AI routes after 5 s, or immediately when the player is Pilot. Track routedBy, lane, landed and killed in each round. The 10 s landing sequence travels from B to the west (blue) or east (orange) dock. Use M for the overview.

battle.ts adapts shared hero, combat, production, capture, squad, Last Stand and match rules to two fleets and four independent pilots. Choose Balanced, Siege or Air cover in Commander preparation. C collects physical troops and E drops them on legal ground. Both roles airlift real troops with independent three-slot bays, cargo upgrades and drop shields. Pilot delegates production and route selection to the AI Commander. Hold LOAD within 3 m, DROP over a clear road. Gamepad B loads and A drops outside army selection. Do not reserve or clone a troop for a second carrier. Helicopters launch one guided visual missile from alternating racks. Combat settles the hit exactly once on the original tick. XP and upgrades belong to individuals. Each pilot feeds personal kills, fresh drops, team station IDs and survival into the shared Hero progression logic. Station income belongs to the team. Upstream service requires 12 safe seconds at the near station in that lane. Ground pressure there disables downstream service. Repair is uncapped up to actual max HP, 12 HP/s per landed frame or 3%/s per vehicle. Station guns rebuild after 30 continuous linked seconds.

port.ts, landing.ts and view.ts own the scene. shell.ts and hud.ts use production UI, meters, warnings and debrief. Scope styles to theme.css.

## Soundtrack · 393 / 409

Operation uses A Take 1 with the approved A+ seam, decoded once per sortie on the shared context. The first audible attack follows Frontline at catapult release. The same source and gain continue across clouds and descent, outside the effects compressor. Use the saved harbor level from launch. Hub music mute lasts through the sortie. The standalone lab retains its original playback for comparison.

Producer approved Operation Breakwater (A Take 1), generated with Suno, [song](https://suno.com/song/5d56e673-f162-45be-ae08-a29843146191). Exact downloaded master: `public/audio/breakwater/operation-breakwater-a1.mp3`, 4,409,583 bytes, 190.008 s, SHA-256 `e201840b45c083ec1361bb18b7abb20c41e91e2ce2df35301919bc315601df9e`. Free-plan asset approved only for this personal, non-monetized laboratory build; commercial use requires separate authorization. No changes to the opening or 1v1 music. Arm the media element on deploy, open its gain at live handoff and seek to zero. Preserve the existing 48% music level, 24% during radio, loop, pause and reset.

## Escort and airlift

The escort picks reachable positions around the hull and gives priority to an attacker at the rear. The commander can join a pressured pilot and screen the last turn. With four secure links an AI commander directs three of every four paid dispatches along the main approach. Check a broken link, a player commander, and the HQ margin before timeout. Check actual damage from the escort and its return after disengagement. The carrier searches for local mixed trios and can replace a lost pickup before departure. Compare each pilot's airlifts with team activations. Shared squad recipes and the 15 s bonus belong to squad.ts.

## Reproduction

Run npm test, npm run build and the Breakwater Playwright spec. [Archived playtests and presentation checks](../history/breakwater-playtests.md) cover both lanes, HQ, cargo, combat feedback and the UI. Run the fixed-step comparison from the repository root.

```sh
npx --no-install esbuild scripts/breakwater-tactics.ts --bundle --platform=node --define:__SKYFRONT_VERSION__=1 --outfile=output/bw-tactics.cjs
node output/bw-tactics.cjs 823537 24 pilot
node output/bw-tactics.cjs 148548 24 pilot
node output/bw-tactics.cjs 7351 24
```

The pilot option steps seeds by three to hold the orange deck constant. 823537 selects Siege and 148548 selects Balanced. The default sample rotates roles and decks. Neither includes human controls.
