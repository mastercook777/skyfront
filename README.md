# Skyfront

A mobile-first action RTS prototype built with Three.js. Pilot a transforming aircraft/mech, transport ground forces, seize outposts and lead an army against an enemy base.

## Project status
v0.1.8 Vanguard V1 — Powered Run and Helmet Refinement. Default free-flight playground, start battle for complete 1v1 AI prototype with dual decks, automated dispatch, airlift, minimap and combat feedback. See [current handoff](docs/CURRENT.md) for status and [context router](docs/INDEX.md) for focused development context. Check Actions for deployment confirmation.

## Design pillars
- Be both a combat hero and a battlefield commander.
- Simplify execution, not strategic decisions.
- Make flight, transformation, ground combat and airlift feel distinct and satisfying.
- Validate a short repeatable human-vs-AI match with dual-deck progression before adding multiplayer.
- Use original assets and identity; classic action RTS games are design references only.

## Development
Stack: Three.js, TypeScript, Vite, HTML/CSS, Vitest and Playwright. Target desktop and landscape touch browsers first.

New development sessions: read [AGENTS.md](AGENTS.md), [CURRENT.md](docs/CURRENT.md), and relevant topic from [INDEX.md](docs/INDEX.md); do not load all history. See [prototype brief](docs/PROTOTYPE.md) for stable design.

### Run locally
```sh
npm install
npm run dev
npm run build
npm test
npx playwright install chromium
npm run test:browser
```
Controls: WASD/arrows or touch joystick, Space/transform, 1–5/order, E/drop, Q/upgrade choices, F/active skill, M/map view, R/reset. Lab settings allow live flight tuning and enemy target spawning and combat tuning.

Online preview (once Pages is configured and deployed): https://mastercook777.github.io/skyfront/

Copyright retained. No general open-source license is granted at this stage.
