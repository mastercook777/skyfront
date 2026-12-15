# Skyfront

A mobile-first action RTS prototype built with Three.js. Pilot a transforming aircraft/mech, transport ground forces, seize outposts and lead an army against an enemy base.

## Project status
[Play Skyfront](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Current handoff](docs/CURRENT.md)

## Design pillars
- Be both a combat hero and a battlefield commander.
- Simplify execution, not strategic decisions.
- Make flight, transformation, ground combat and airlift feel distinct and satisfying.
- Validate a short repeatable human-vs-AI match with dual-deck progression before adding multiplayer.
- Use original assets and identity; classic action RTS games are design references only.

Opening experiment: [Opening Lab](https://mastercook777.github.io/skyfront/op.html). Load a locally downloaded full Take 1 for music sync; no music is distributed.

## Mobile launch
On iPhone, Safari → Page Menu → Hide Toolbar (if available) is recommended for maximum play area. Add to Home Screen → Open as Web App remains optional; iOS may reserve additional system space in installed mode. Virtual landscape rotates the game automatically when the system remains in portrait, so Portrait Orientation Lock can stay on. Supported browsers request fullscreen and landscape on the first Start Battle gesture; disable Auto fullscreen in LAB if desired. Online connection required; no offline service worker. The Home Screen icon stays valid across releases. The game checks the deployed version on launch and foreground return; a cold launch can retry the newest shell once, while live matches are never interrupted. Use LAB → Check for updates or the post-match update action to restart. Local preferences are not cleared.

## Development
[Developer workspace — all labs and studios](https://mastercook777.github.io/skyfront/workspace.html). Original lab URLs and saved content remain independent.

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
