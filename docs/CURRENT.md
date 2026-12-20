# Current handoff — v0.5.420

Updated 2026-12-20. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Red Span · map review · 2026-12-20

[Fly](https://mastercook777.github.io/skyfront/red-span.html) · [Field notes](https://mastercook777.github.io/skyfront/map-development.html#red-span). The earlier Lifeline build validates flow only. Review the valley, routes and landmarks before adding rescues or defense. Independent Vanguard flight with seven chart jumps. No mission, saves or changes to the regular game. Local build and 934 unit tests passed. Chrome checked the seven sites, three camera modes and two-finger emulation including the underpass and rotation. Physical mobile performance and producer review pending.

## Ash · PV voice review · 2026-12-20

[Act I · The Sky](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R5-ASH-SKY) · [Voice notes](modules/voice-lab.md). B2-B is the preferred opening. Review one 10.08 s dry master, using the original two lines and the new three-line continuation as controls. Listen to the transition after “sky” and the final “world” before retiming the picture captions. Studio and the game are unchanged. Local build, 937 unit tests, 32 board and lab browser tests and decoded audio checks passed.

## Campaign PV · R2 picture and R3 score · 2026-12-20

[Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en) · [Title](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&lang=en) · [record](https://mastercook777.github.io/skyfront/campaign-pv.html#record) · [production notes](modules/campaign-pv.md). The working cut is 175 s with all seven acts and 28 original shot IDs. Add cut=165 for R1.
[New score](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&shot=05&listen=music) · [Full mix](https://mastercook777.github.io/skyfront/pv-review/r3/preview.mp3). Use the score buttons to compare sampled orchestration and the R2 sketch on the same frame. Keep R2 Foley and opt-in plates. No narration or radio has been integrated. Await the Ash team's approved performance before mixing to voice. Only the review routes use the new cue. A slow hangar frame no longer triggers two audible clock corrections. Check the warm cut at 125 seconds on a cold cache. Producer listening and physical phones pending.

## Lifeline · public recheck on v0.5.416

Two independent fresh Chrome runs through the original [Lifeline Title](https://mastercook777.github.io/skyfront/?preview=lifeline). Keyboard with full intro 165.7 s in combat. Emulated 844×390 touch with skip 165.5 s. Both delivered four infantry, 42 kills, 1 RP once, equipped armor, 175 HP in SIM and resumed with 0 RP. Starting the independent PV and returning to the original profile preserved all fields of the parsed save. Physical hardware and producer acceptance pending. See the [review record](https://mastercook777.github.io/skyfront/campaign-development.html#record). [Software GL](https://github.com/mastercook777/skyfront/actions/runs/50577282614) reached the bridgehead but timed out before the lift. Check grounded mode and allow ten rendered frames per lock without changing input rules, quality or game speed.

Earlier [b030b9d deployment](https://github.com/mastercook777/skyfront/actions/runs/50570886608) and [mirror](https://github.com/mastercook777/skyfront/actions/runs/50570886726) are historical checks. SIM airlift stayed at 2/4 on both 6e89077 and b030b9d. Keep that issue separate from free flight.

## Other active work

[Preparation](modules/campaign.md) and F0 remain independent. Keep [Breakwater](modules/breakwater.md), [field logistics](modules/army.md), [shared runtime](modules/runtime.md), [Title](modules/opening.md) and [voice approvals](modules/voice-lab.md) intact. See the previous revision and the owning modules for prior evidence.
