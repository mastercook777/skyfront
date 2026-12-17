# Army, territory and logistics

## Production visuals

The producer accepted both eight-role armies on 2026-12-15. [Compare the approved portraits and match models](https://mastercook777.github.io/skyfront/battle-review.html#units). `army.model` calls `createBattleUnitModel` for player, rival and cargo. Blue carries single ivory bands and orange paired gold bands. Preserve readable shoulders, skirts, repair joints, wheel hubs and helicopter fan. Batch paint by pivot. Keep lamps, glass and steel distinct. Dispose instance geometry and retain shared templates. Actual displacement drives steps and tracks. Health bars hide on healthy and falling units. The opening retains `createUnitModel`.

## Shared production and capture

Each side chooses five of eight roles. Use `army.ts` for the catalog, `logistics.ts` for service and dispatch, `territory.ts` and `capture.ts` for ownership, and `rival.ts` for opposing inventory. Each team starts with 280 credits and earns 15/18/20/21 per second for 0/1/2/3 posts. One shared queue and paid stock pool per side. One toggle per role controls production and dispatch. Disabling a role preserves paid jobs, stock and deployed units. Reserve one is optional and off by default.

| Forward site | Compatible units | Unit cost in credits |
|---|---|---|
| A Barracks | Infantry, rocket infantry | 40, 65 |
| B Motor Pool | Tank, heavy tank, repair | 80, 180, 60 |
| C Arsenal | Artillery, anti-air | 120, 100 |
| HQ only | Helicopter | 140 |

HQ also serves ground units. Both teams need 12 secure seconds to link a post. Enemy presence resets the timer. Infantry capture at full rate, rocket infantry at half rate, capped at two infantry equivalents. Other ground units contest. Helicopters cannot capture, contest, use ground repairs or be carried.

During losing-side counteroffensives shared auto-production remembers recent paid orders and reserves credits for missing enabled armor or other firepower rather than repeatedly replacing fallen infantry. Normal production, capacity and user toggles are unchanged.

## Movement and dispatch

- At 0/75/150 seconds the combined cap is 36/42/48 and dispatch cadence 1.5/1.25/1 seconds. Two production bays become three at 75 seconds. Shared queue and stock cap 14, per-role cap four.
- Blocked dispatch tries alternate legal exits, retaining stock on failure. Shared tactical plans prioritize two dispatches in three, leaving one for other lanes. Meaningful landed transfers of at least 10 m can trigger 16 seconds of support. No manual lane orders.
- LOAD/C prioritizes existing troops within 3.1 m, then compatible paid stock inside HQ service or a linked post's 5.7 m radius. Tap once or hold 0.24 seconds then repeat every 0.12 seconds. Start with three cargo slots. Blocked drops retain cargo. Preserve transferred unit identity, HP and shield decay without repeated XP.
- Repair sites use 4.8 m capture and 7 m service. Hostile ground presence cuts service. Heroes recover 12 HP/s and landed vehicles 3% max HP/s. These sites grant no income, dispatch or victory points.

See [warfield](warfield.md) for geometry and [earlier tuning and visual references](https://github.com/mastercook777/skyfront/blob/d0204b08b0cdf9ccb94bfecd888a95e4ae3bb3e3/docs/modules/army.md) for historical values. Source and regression tests govern current gameplay.
