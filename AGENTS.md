# Skyfront — development contract

## Product direction
Skyfront is a mobile-first action RTS, not a conventional micromanagement RTS or a hero-only arena shooter. The player is both hero and commander. Keep aircraft/mech transformation, airlift and deployment, territory control, and escalating armies. Simplify execution while protecting meaningful choices. Player directs the battle through physical actions, airlift and live upgrades rather than manual lane orders or extra command controls. Dual decks are core: Army Deck determines production choices; Hero Deck defines hero-specific in-match three-choice upgrades. Preserve separate army credits and hero XP, and limit active skills to one slot. Keep logistics spatial: one shared stock pool, specialized connected outpost supply, explicit tap/hold field pickup of existing troops or paid stock within the friendly facility service area, one per-role auto production and ground dispatch toggle, optional airlift stock reserve, no per-site inventory management. All initial values and interaction designs are hypotheses until playtested.

## First milestone
At the start of every session read docs/CURRENT.md and docs/INDEX.md. Read only the relevant topic module(s) and source; consult docs/PROTOTYPE.md for stable product direction, historical files only on demand. The complete 1v1 prototype exists; prioritize producer feedback and core combat/strategy quality. The producer's explicit phase gate is repeat-play appeal: polish the actual battlefield until players voluntarily want several more matches. Do not begin the production title, onboarding/tutorial, pre-battle build flow, sortie cinematic, character portraits, BGM integration or live narrative radio dialogue before producer approval of that gate. Exception dated 2026-12-11: producer explicitly approved formal isolated sortie/opening and dynamic title production, staged in /sortie.html; see modules/opening.md. This is not blanket approval for other deferred features or changing the normal game entry before acceptance. Core in-match decks, readability, controls and tactical feedback remain in scope. Do not add accounts, multiplayer, monetization, meta progression or extra maps before the core loop is validated. Deferred experience backlog is in docs/PROTOTYPE.md.

## Engineering
- Use Three.js, TypeScript, Vite and HTML/CSS; keep simulation independent of rendering and input.
- Prefer fixed-step simulation, deterministic seeded AI where practical, data-driven balance, reusable units and effects, and a shared keyboard/touch action interface.
- Procedural art is a long-term product/engineering choice, not a temporary placeholder. Generate original meshes, materials, rigid articulated rigs and animations in Three.js/TypeScript; do not switch to external model packs, AI 3D assets or GLB dependency to compensate for weak art direction without explicit producer approval. Read docs/modules/art-direction.md for art engineering and validation.
- Keep mobile frame time and legibility in mind; pool projectiles and effects, use instancing for repeated objects when useful.
- Battle Lab must expose live parameters, spawning, health, range and path overlays, and reset. No debug features in normal matches unless explicitly enabled.
- Show version and build identifier on screen. Avoid secrets in client assets or git history.

## Workflow — rapid prototype mode
- Use spiral development: establish a playable quality baseline per module, fix narrow feedback, move to the next module, then revisit earlier modules as overall quality rises. Avoid mixing major UI, map and balance experiments in one release.
- Prioritize playable iterations and producer feedback. Read the project brief and relevant code; avoid excessive planning documents.
- Routine features, visual tuning and bug fixes may be committed directly to main. Use branches/PRs only for risky refactors, destructive changes or experiments that could disrupt the playable build. Never force-push.
- Main CI runs dependency install and TypeScript/Vite build, then deploys on success. Keep fast unit tests advisory; full browser tests are manual, useful for milestones and regressions but never a routine release gate.
- Before reporting a repository access blocker, discover the GitHub connector and actually verify repository metadata, main HEAD and the required operation. Never infer absent access from missing tool context or a new conversation; report the actual failed operation/error only. Producer authorization covers implementation, tests, fixes, main integration, deployment and online verification. A playable online build is the deliverable, not a plan.
- Be explicit about checks actually performed and known limitations. Do not claim a successful deployment or visual test without evidence.
- Keep changelog concise and update visible version for meaningful playable iterations.
- Human playtest is the main product gate during prototyping. Reintroduce stricter release checks when the core loop is validated or the project enters public release preparation.

## Session handoff (required)
Follow docs/INDEX.md end-of-session protocol. Update the owning module instead of adding one document per idea; consolidate overlap and superseded requirements. Keep CURRENT short and current, update affected topic docs only, write dated playtest notes separately. Verify main HEAD and Actions before reporting deployment. No need to read whole history or rely on prior conversation. Keep public repo docs free of private personal information.

## Art and combat direction
For any visual or vehicle work read docs/modules/art-direction.md, including its silhouette-first / adaptive technical envelope rule. Prototype dimensions, footprints and legacy bounds are provisional, not art acceptance constraints; adapt dependent systems and tests to approved forms without silently changing balance. Japanese real robot, original military machines; no Transformer-like aesthetic. Close combat is a core ground-form option; preserve automatic execution and player movement control. Future hero specialization includes melee, not just ranged/airlift.

For Vanguard modeling/animation also read docs/modules/vanguard-spec.md; head silhouette, real hands, held weapons and agile grounded movement are required. Use real game view for acceptance, not concept diagrams. For meaningful art refinement, use the approved AI-assisted screenshot-to-concept-to-procedural workflow in art-direction.md when useful; generated references never substitute for playable assets or real render review.
