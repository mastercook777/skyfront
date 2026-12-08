# Prototype brief — Skyfront

Status: rapid prototype; dual-deck direction accepted 2026-12-08. Flight and transformation playable; logistics under iteration.

## Experience target
A 4–6 minute landscape 1v1 action RTS against AI. Fly over a miniature sci-fi battlefield, move troops, transform to fight, seize territory and overwhelm the opposing base. Preserve tactical commitment and the satisfaction of a growing army without individual unit micro.

## Core loop
1. Choose a unit to produce using one resource.
2. Fly to a friendly supply point and load ready troops.
3. Fly to a tactical location, preview intended deployment and drop units.
4. Transform into ground combat form and support the troops.
5. Capture territory, increase supply, reinforce or flank, and eventually destroy the opposing base.

## Initial scope (subject to playtest)
- One symmetrical battlefield, two HQs, three capturable outposts, obstacles and ground routes that make airlift useful.
- Aircraft is fast and crosses terrain; ground mech auto-targets and attacks. Aircraft can be threatened by anti-air; transformation has a readable transition.
- One mech, infantry, tank, artillery and anti-air. Infantry capture; tanks provide direct fire; artillery provides range; AA threatens flight.
- Single resource, production and supply; proximity loads units, explicit action deploys. Placement drives clear autonomous objectives. Friendly units must not silently change purpose.
- Desktop WASD/arrow movement, provisional Space transform and E deploy; mobile landscape joystick and transform/deploy buttons. Shared action interface; no required menus during combat.
- Win by destroying opposing HQ; provisional time limit with clear tie-break rule to test later.
- Original stylized low-poly, high readability, blue/orange teams, readable silhouettes, tracers, impacts, dust and explosions. Avoid copied third-party art or branding.

## Dual Deck direction (approved concept; values provisional)
- Army Deck: five selectable pre-match units; all available in combat, no rotating hand. Single-resource production, supply loading, airlift and autonomous objectives. Start with Infantry, Tank, Artillery, Anti-air, Repair.
- Hero Deck: each hero has a default pool of active abilities, passives and stat boosts (initial hypothesis: 12 cards). Upgrade by choosing one of three eligible offers; chosen cards leave the pool, unchosen cards may return. No forced pause in live matches, and at most one active skill slot. Basic transformation and airlift never depend on an upgrade.
- Separate spendable army credits from cumulative hero XP; time grants baseline XP and battlefield actions grant bonuses. Limit runaway progression. Target 4–5 upgrades per 4–6 minute match; tune through playtests.
- Hero builds support assault, logistics and commander playstyles, with meaningful cross-deck synergy. No free-form hero deck editor, meta power grind or monetization initially.

## Milestones
| Version | Scope | Acceptance |
|---|---|---|
| 0.0.1 | Scene, camera, controls | Desktop and touch movement |
| 0.0.2 | First Contact | Flight, transformation and basic combat |
| 0.0.3 | Army Deck / Airlift | Produce, automatically load at supply, carry and drop, autonomous combat |
| 0.0.4 | Territory economy | Capture, reinforcement, enemy army and territory income |
| 0.0.5 | Supply Network | Shared stock, auto production, specialized physical loading pads |
| 0.0.6 | Hero Deck | XP and live three-choice upgrades with actual effects |
| 0.1.0 | Complete AI match | Start, capture, produce, upgrade, fight, win/lose, restart |
| 0.2.0 | Strategy | Multiple heroes and deck combinations, counterplay |
| 0.3.0 | Replay value | Human playtests support repeat matches |

## Battle Lab
Adjust speed, turn response, HP, damage, range, income, capture time, cargo capacity and unit costs. Spawn friendly/enemy units and reset the scene. Optional range, health, paths and performance overlays; export reproducible configuration.

## Explicit non-goals
No multiplayer, account system, shop, monetization, campaign, meta progression, extensive roster, or production-quality assets in the first playable prototype.

## Open questions
Automatic target priority and override; pickup friction; capture rules; map scale; snowball prevention; match limit and tie-break; camera coverage; minimum mobile performance target. Resolve through prototypes and producer feedback, not by adding systems preemptively.

## Vanguard implementation (v0.0.6)
- 12 default cards, five upgrades at cumulative XP 25/85/160/250/340. Baseline 1 XP/s; capped kill/drop bonus budget refills 0.5/s; first capture of each outpost +12. One randomly selected eligible card per branch where possible, unchosen cards remain available. After active choice, other active cards excluded to keep one slot. Offers can be deferred; battle continues. Q opens, F activates, build inspect and Lab grant-level-up available. Values provisional.

- v0.0.6a: permanent hero strip above Army Deck; first upgrade offer opens automatically, subsequent offers highlight button. First threshold 25 XP for prototype feedback.

## v0.1.1 — Rival Hero & Auto Deploy
Independent per-card production and ground dispatch; default infantry/tank both enabled, reserve one ready unit per type unless disabled. Dispatch every 3 seconds from matching active supply sites, deduct shared stock. No air-drop benefits or XP from automatic dispatch. Rival pays the same costs and uses its own inventory, hero deck, territory income and supply ownership; its initial heuristic chooses loading and drops, combat, retreat and respawn. No claims of competitive balance before playtest.

## v0.1.2 feedback and awareness
First reported enjoyable match lasted about three minutes, with near HQ loss and comeback by securing points. Auto dispatch and selective airlift both useful; retain cadence initially. Hero upgrade choices should be recognized from icons, color and short effect values; no mandatory popups. Prioritize awareness and control comfort over adding mechanics. Post-match statistics measure aggregate outpost-seconds (three simultaneous posts count triple), deployment modes, damage and build.
