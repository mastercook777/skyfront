# Current handoff — v0.1.48
Updated 2026-12-09. Online https://mastercook777.github.io/skyfront/ ; verify Actions before reporting deployment.

## Latest
v0.1.47 Warfield 2.0 Alpha producer playtests: 6:31 victory (HQ 511/0, 104/112 dispatch, 20/0 airlift, 11/8 captures/lost, 423/589 control-seconds, losses 91/112); 2:41 victory (HQ 800/0, 50/45 dispatch, 9/0 airlift, 5/2 captures/lost, 330/37 control-seconds, losses 37/45). Map direction accepted, balance still variable. Producer observed troops stuck on outposts and rival transforming repeatedly in place. v0.1.48 retains nav corners until next segment visible, caches valid grid edges, recovers invalid starts, bounds crowd avoidance against route progress, shares route stepping on both sides. Rival completes current transformation, ground hold 2.5s, air hold .8s, tolerates up to 2s lost contact, wider retention range, chooses clear landing points; urgent recovery/delivery may override dwell but not reverse animation. Align rival HQ direct fire to existing perimeter. No new damage/economy/production changes. Test actual movement and sustained transformation; physical device acceptance pending.

## Spiral next
1. Validate actual unit movement around all posts and HQ barriers, rival combat decisions, match pacing/FPS.
2. Add distinct repair sites (infantry capture, contested service stops, tentative 6 HP/s hero, 3% max HP/s armor, 7m range, no income or production). Do not mix into current stability fix.
3. Improve AI field pickup and tactical routing; revisit art once rules stabilize. Prior UI accepted baseline.
