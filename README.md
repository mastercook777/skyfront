# Skyfront

A mobile-first action RTS prototype built with Three.js. Pilot a transforming aircraft/mech, transport ground forces, seize outposts and lead an army against an enemy base.

## Project status
v0.0.6 Hero Deck candidate: auto production, shared stock, specialized HQ/forward pads, hover loading, and centered outposts. Deployment and visual verification pending.

## Design pillars
- Be both a combat hero and a battlefield commander.
- Simplify execution, not strategic decisions.
- Make flight, transformation, ground combat and airlift feel distinct and satisfying.
- Validate a short repeatable human-vs-AI match with dual-deck progression before adding multiplayer.
- Use original assets and identity; classic action RTS games are design references only.

## Development
Stack: Three.js, TypeScript, Vite, HTML/CSS, Vitest and Playwright. Target desktop and landscape touch browsers first.

See [AGENTS.md](AGENTS.md) and [prototype brief](docs/PROTOTYPE.md) for the roadmap.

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
