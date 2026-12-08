# Prototype brief — Skyfront

Status: proposed initial design; not yet implemented or playtested.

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

## Milestones
| Version | Scope | Acceptance |
|---|---|---|
| 0.0.1 | Scene, camera, input, Battle Lab, build pipeline | PC and landscape touch movement, visible version, reproducible build |
| 0.0.2 | Flight | Responsive acceleration/turning, clear ground shadow, stable camera |
| 0.0.3 | Transformation | Distinct forms, smooth transition, understandable constraints |
| 0.0.4 | Combat | Auto-target, shots, impacts and destruction feedback |
| 0.0.5 | Transport | Select, load, carry and deploy a ground unit, visible capacity and intent |
| 0.1.0 | Complete AI match | Start, capture, produce, fight, win/lose, restart |
| 0.2.0 | Strategy | Multiple credible tactics, counterplay, comeback options |
| 0.3.0 | Replay value | Human playtests support repeat matches |

## Battle Lab
Adjust speed, turn response, HP, damage, range, income, capture time, cargo capacity and unit costs. Spawn friendly/enemy units and reset the scene. Optional range, health, paths and performance overlays; export reproducible configuration.

## Explicit non-goals
No multiplayer, account system, shop, monetization, campaign, meta progression, extensive roster, or production-quality assets in the first playable prototype.

## Open questions
Automatic target priority and override; pickup friction; capture rules; map scale; snowball prevention; match limit and tie-break; camera coverage; minimum mobile performance target. Resolve through prototypes and producer feedback, not by adding systems preemptively.
