# Current handoff — v0.1.37
Updated 2026-12-09. Online https://mastercook777.github.io/skyfront/ ; verify Actions before claiming deployment.

## Latest
Producer lost two matches and suspects blue reinforcement failure. Found a practical asymmetry: default per-role hold kept first paid unit of every role in stock; AI actively loaded stock while player fighting did not. Now both sides default to no hold, with optional player hold in DETAILS. Try alternate legal supply exits if preferred congested; preserve paid stock on failure. HUD compares current field counts and match-end auto dispatch/airlift counters. No changes to costs, income, stats, cap or hero AI. Integration tests cover first paid dispatch and neutral opening accounting.
v0.1.36 visual polish retained. v0.1.35 missiles remain 3×2/4×3, 9 each, 6/4s. Field pickup remains.

## Next gate
Full producer match check: compare both sides' deployment counts, posts/income, missile frequency and casualties. No proof yet of the cause of those two losses; AI auto missile and stock airlift vs player manual actions remain asymmetries. Review visuals and phone FPS separately.
