# Current handoff — v0.5.424

Updated 2026-12-20. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Red Span · airborne rescue review · 2026-12-20

[Fly](https://mastercook777.github.io/skyfront/red-span.html) · [Level design](narrative/LIFELINE.md). Producer approved the v0.5.417 valley (424b420) as the foundation for Lifeline. Preserve its geography and independent seven-site flight route. Detail polish remains open. The earlier campaign build validates flow only. [Play rescue](https://mastercook777.github.io/skyfront/red-span.html?mission=lifeline&lang=zh) with two finite squads and four attacks. Recover three teams per site and cover the convoy. Guide is optional. Defense retry stays in memory. No journal writes, mech mode or Hub progression in this entry. Build and 940 unit tests passed. Local Chrome exercised the route with touch emulation and accelerated frames, plus defense loss and retry on desktop. Physical devices and player review pending.

## Act IV · 2026-12-20

[Score A/B](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lab=grounded&shot=14&score=ace-a&lang=en&plates=1&listen=music) · [Production notes](modules/campaign-pv.md). Studio-only music trial at 75–90 s. R3 remains the default.

## Ash · Act I · 2026-12-20

[Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en) · [Voice notes](modules/voice-lab.md). The producer selected R6 B for the first five lines and rejected A for voice drift. Use B as the mature Ash reference. The 175 s Studio edit cues the clean master at 4.08 s. Later acts await voice sessions. The 165 s reference and Title preview remain unvoiced. Build, 942 unit tests and 38 focused desktop and mobile browser tests passed.

## Campaign PV · motion review · 2026-12-20

[Port](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&shot=07) · [Airport](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&shot=14) · [Original Title](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&lang=en) · [Notes](modules/campaign-pv.md). Studio opt-in only. Chrome checked 07/12/14/22, seeking, return to the original at desktop and mobile sizes, plus missing plate fallback on desktop. R3 is a timing guide. No external recordings bundled. Keep the 175 s cut and Foley. Review remaining narration and final art before promotion.

## Lifeline · public recheck on v0.5.416

Two independent fresh Chrome runs through the original [Lifeline Title](https://mastercook777.github.io/skyfront/?preview=lifeline). Keyboard with full intro 165.7 s in combat. Emulated 844×390 touch with skip 165.5 s. Both delivered four infantry, 42 kills, 1 RP once, equipped armor, 175 HP in SIM and resumed with 0 RP. Starting the independent PV and returning to the original profile preserved all fields of the parsed save. Physical hardware and producer acceptance pending. See the [review record](https://mastercook777.github.io/skyfront/campaign-development.html#record). [Software GL](https://github.com/mastercook777/skyfront/actions/runs/50577282614) reached the bridgehead but timed out before the lift. Check grounded mode and allow ten rendered frames per lock without changing input rules, quality or game speed.

Earlier [b030b9d deployment](https://github.com/mastercook777/skyfront/actions/runs/50570886608) and [mirror](https://github.com/mastercook777/skyfront/actions/runs/50570886726) are historical checks. SIM airlift stayed at 2/4 on both 6e89077 and b030b9d. Keep that issue separate from free flight.

## Other active work

[Preparation](modules/campaign.md) and F0 remain independent. Keep [Breakwater](modules/breakwater.md), [field logistics](modules/army.md), [shared runtime](modules/runtime.md), [Title](modules/opening.md) and [voice approvals](modules/voice-lab.md) intact. See the previous revision and the owning modules for prior evidence.
