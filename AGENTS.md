# Skyfront — development contract

## Product direction
Skyfront is a mobile-first action RTS, not a conventional micromanagement RTS or a hero-only arena shooter. The player is both hero and commander. Keep aircraft/mech transformation, airlift and deployment, territory control, and escalating armies. Simplify execution while protecting meaningful choices. All initial values and interaction designs are hypotheses until playtested.

## First milestone
Read docs/PROTOTYPE.md before implementation. Prioritize a playable flight/transform/attack/transport sandbox, then one complete 1v1 AI match. Do not add accounts, multiplayer, monetization, menus, meta progression, or extra maps before this loop is validated.

## Engineering
- Use Three.js, TypeScript, Vite and HTML/CSS; keep simulation independent of rendering and input.
- Prefer fixed-step simulation, deterministic seeded AI where practical, data-driven balance, reusable units and effects, and a shared keyboard/touch action interface.
- Begin with original stylized procedural models; no copied game assets. Plan for GLB assets later.
- Keep mobile frame time and legibility in mind; pool projectiles and effects, use instancing for repeated objects when useful.
- Battle Lab must expose live parameters, spawning, health, range and path overlays, and reset. No debug features in normal matches unless explicitly enabled.
- Show version and build identifier on screen. Avoid secrets in client assets or git history.

## Workflow
- Read README, this file, prototype brief, and changelog before each iteration. Record scope and acceptance criteria before implementation.
- Use small branches and PRs for unverified changes; merge tested changes to main for the stable playable build. Never force-push.
- Run build, unit tests, and browser smoke tests (desktop and landscape mobile viewport) before calling a build verified. Record actual results and any unavailable checks; never invent screenshots or test results.
- Review actual rendered frames and interaction when possible; player feel requires human playtesting.
- Update CHANGELOG.md with meaningful changes, checks and known limitations.
- Configure GitHub Pages deployment from main through Actions once a runnable build exists; verify the actual URL and version after deployment.
