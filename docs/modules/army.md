# Army, territory and logistics

## Production visuals

The producer accepted both eight-role armies on 2026-12-15. [Compare the approved portraits and match models](https://mastercook777.github.io/skyfront/battle-review.html#units). `army.model` calls `createBattleUnitModel` for player, rival and cargo. Blue carries single ivory bands and orange paired gold bands. Preserve readable shoulders, skirts, repair joints, wheel hubs and helicopter fan. Batch paint by pivot. Keep lamps, glass and steel distinct. Dispose instance geometry and retain shared templates. Actual displacement drives steps and tracks. Health bars hide on healthy and falling units. The opening retains `createUnitModel`.

## Squad visibility and movement · v0.5.379

Each living, deployed member carries one translucent, fixed-size team ring. All three use the same squad clock. Opacity peaks on deployment, cycles between 34% and 68% every 2.2 seconds and fades over the final 0.8 seconds. The minimap marks the same members. The dedicated squadReview=duel match demonstrates both sides and marks the report as a sample. All boosts use normal activation and expiry. A rocket launcher remains a capturer, but its support anchor on a held lane must come from a separate advancing infantry or armor unit.

## Tactical squads · v0.5.377

LOAD and DROP keep the same inputs. A matching cargo shows the name and highlights three slot indicators. The expanded bay tries slots 123, 124, 134, 234 in order, skipping units already enhanced. The fourth unit deploys normally. The three selected units must deploy together. A blocked or partial landing that excludes one of them cannot silently switch the trio. Only these three gain the effect for 15 seconds at touchdown.

| Two matching roles | Main effect | As a third role in another group |
|---|---|---|
| Armor (tank, heavy tank) | 20% less incoming damage | 10% less incoming damage |
| Raid (infantry, rocket) | +20% movement and +25% outpost capture for participating capturers | +15% movement |
| Fire (artillery, AA) | +25% main weapon fire rate | +12% main weapon fire rate |
| Repair | No primary | +40% repair frequency for the repair vehicle |

Three of a kind use the main effect once. One armor, one fire and one repair unit form COMBINED with 10% damage reduction, 10% faster fire and 40% faster repairs. The capture bonus respects contested posts. Shields remain separate. A small gold mark identifies enhanced units. Reboarding ends that member's buff forever. A pilot's one active squad stays in force until timeout or the last member is lost or recovered. Other drops remain ordinary and never activate later. The AI uses the same eligibility on field transfers and field squad deliveries. See [rival squad planning](match-ai.md). Copied reports include squads.blue and squads.orange activation history.

## Shared production and capture

Each side chooses five of eight roles. Use `army.ts` for the catalog, `logistics.ts` for service and dispatch, `territory.ts` and `capture.ts` for ownership, and `rival.ts` for opposing production. Each team starts with 280 credits and earns 15/18/20/21 per second for 0/1/2/3 posts. Each role toggle controls future orders. Already paid units deploy automatically on completion from a legal linked exit or HQ.

| Forward site | Compatible units | Unit cost in credits |
|---|---|---|
| A Barracks | Infantry, rocket infantry | 40, 65 |
| B Motor Pool | Tank, heavy tank, repair | 80, 180, 60 |
| C Arsenal | Artillery, anti-air | 120, 100 |
| HQ only | Helicopter | 140 |

HQ also serves ground units. Both teams need 12 secure seconds to link a post. Enemy presence resets the timer. Infantry capture at full rate, rocket infantry at half rate, capped at two infantry equivalents. Other ground units contest. Helicopters cannot capture, contest, use ground repairs or be carried.

During losing-side counteroffensives shared auto-production remembers recent paid orders and reserves credits for missing enabled armor or other firepower rather than repeatedly replacing fallen infantry. Normal production, capacity and user toggles are unchanged.

## Movement and dispatch

- At 0/75/150 seconds the combined cap is 36/42/48. Two production bays become three at 75 seconds. Combined queue and blocked exit cap 14, per-role cap four.
- Blocked dispatch tries alternate legal exits, retrying blocked exits after 0.1s. Shared tactical plans prioritize two dispatches in three, leaving one for other lanes. Meaningful landed transfers of at least 10 m can trigger 16 seconds of support. No manual lane orders.
- LOAD/C only picks up deployed troops within 3.1 m. Tap once or hold 0.24 seconds then repeat every 0.12 seconds. Start with three cargo slots. Blocked drops retain cargo. Preserve transferred unit identity, HP and shield decay without repeated XP.
- Repair sites use 4.8 m capture and 7 m service. Hostile ground presence cuts service. Heroes recover 12 HP/s and landed vehicles 3% max HP/s. These sites grant no income, dispatch or victory points.

See [warfield](warfield.md) for geometry and [earlier tuning and visual references](https://github.com/mastercook777/skyfront/blob/d0204b08b0cdf9ccb94bfecd888a95e4ae3bb3e3/docs/modules/army.md) for historical values. Source and regression tests govern current gameplay.

## Last Stand

Sustained HQ hits (two damage updates, no gap above two seconds) and superior hostile pressure within 20 m can delay completed units until three are ready or six seconds expire. Pressure uses surviving health and armor class. Critical HP or projected lethal damage releases defenders immediately. If pressure clears, resume normal dispatch. Use legal HQ exits for a wave, then allow five seconds of normal dispatch. No free units or automatic squad bonus. The report records both sides' Last Stand batches and unit counts. Last Stand Operator recordings use producer-approved P02-R8-LAST-STAND A/A (Rose), replacing the historical P01-R381 clips from v0.5.389. v0.5.383: C-Lite emergency HUD shows actual held units in three slots, a distinct release notice and a breathing red warning on the friendly HQ meter/cap; reduced motion retains static danger cues.
