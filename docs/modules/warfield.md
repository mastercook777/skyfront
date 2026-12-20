# Warfield art and scale

## Red Span · accepted geography, exploration build

[Free flight](https://mastercook777.github.io/skyfront/red-span.html) uses the Vanguard mesh, its flight pose and engine audio. Terrain, structures, navigation and flight logic live in `src/red-span/`. Roads grade the height field before the terrain mesh, woods and chart sample it. Keep approaches clear and test both sides of the central span. Collision assistance uses approximate clearances. Detailed flight controls and reference studies live in the [map record](https://mastercook777.github.io/skyfront/map-development.html#red-span). On 2026-12-20 the producer accepted the v0.5.417 map as the level foundation. Preserve the opening vista, river crossings and landmark relationships while refining details. Keep mission state out of free flight.

## Production baseline

The producer accepted the v0.5.279 battlefield on 2026-12-15. The [main game](https://mastercook777.github.io/skyfront/) and [direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) both mount `src/main.ts`. Matches call `world(scene,true)` and use the battle city. The opening retains its own models. The [13 matched views](https://mastercook777.github.io/skyfront/river-review.html) compare v0.5.277 and v0.5.279. Keep the [army](army.md) readable over the terrain at normal mobile zoom.

## Facilities

Blue HQ has a wide observation deck and orange HQ a stepped tower. Their mirrored approach walls, repair zones and solid foundations remain unchanged. Use the concave outlines in `facility-layout.ts` for navigation. Preserve the open entrances and ownership beacons. Working aprons and ground markings are traversable. Per-role pad models and permanent range circles stay hidden in normal matches.

| Post | Landmark | Forward dispatch |
|---|---|---|
| [A](https://mastercook777.github.io/skyfront/river-review.html#a) | Paired arched halls, south assembly lines | Infantry and rocket infantry |
| [B](https://mastercook777.github.io/skyfront/river-review.html#b) | Open motor pool with gantry, south tracks | Tank, heavy tank and repair |
| [C](https://mastercook777.github.io/skyfront/river-review.html#c) | Twin garages with role pictograms, north apron | Artillery and anti-air |

Repair stations at (0, ±14) have offset workshops and clear cross-marked aprons. They provide service only. See [army](army.md) for capture, healing and supply.

## Terrain and movement

- Keep the 120 × 78 playable rectangle, three lanes and six crossing points. Only the visible course varies. `river-art.ts` shares the bank profiles between terrain, moving water, stone shelves, reeds and radar. Wet shelves remain blocked. The north trusses, central solid spans and southern pontoons share a 7.5 × 4.6 deck at height 0.46. Preserve the continuous deck surface and avoid coplanar paint.
- Bake roads, lots, shoulders and wear into the ground atlas. `road-network.ts` supplies the same paths to the minimap, vegetation clearance and woodland speed exemption. Trees are decorative. Southern woodland slows off-road vehicles to 76%. Infantry retain normal speed.
- Keep city footprints and height limits mirrored across distinct western and eastern districts. Critical shells still block movement. Destruction opens rubble to traffic and invalidates cached routes. Reset restores solids. Aircraft clear roofs.
- Six permanent HQ approach walls block ground movement and landing. Preserve the 13 m HQ attack perimeter and existing artillery exception. Keep obstacle corners until the next segment is clear.
- Blend the near perimeter into the field. Extend the far scenery only during live entry. Show the dashed boundary at ±60 and ±39 during play.

## Verification

Run facility, bridge, navigation, logistics, city, repair and vegetation tests. Inspect normal zoom and overview, especially dense crossings, motion flicker and phone frame time. Simulated touch cannot establish handset performance. See the [acceptance record](../history/2026-12-15.md) and [earlier design references](https://github.com/mastercook777/skyfront/blob/d0204b08b0cdf9ccb94bfecd888a95e4ae3bb3e3/docs/modules/warfield.md).
