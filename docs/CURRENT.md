# Current handoff — v0.5.417

Updated 2026-12-20. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Red Span · map review · 2026-12-20

[Fly](https://mastercook777.github.io/skyfront/red-span.html) · [Field notes](https://mastercook777.github.io/skyfront/map-development.html#red-span). The earlier Lifeline build validates flow only. Review the valley, routes and landmarks before adding rescues or defense. Independent Vanguard flight with seven chart jumps. No mission, saves or changes to the regular game. Local build and 934 unit tests passed. Chrome checked the seven sites, three camera modes and two-finger emulation including the underpass and rotation. Physical mobile performance and producer review pending.

## Ash · PV voice review · 2026-12-20

[B2 opening comparison](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R4-ASH-B2) · [Voice notes](modules/voice-lab.md). Keep B2 for the mature English narrator. R3 sounded too expressive at the start. Compare R4 A, B and C, then revisit the previous take. Only these three new performances are under review. No voice has been promoted into Studio or gameplay. Build, 930 unit tests and 30 focused browser checks passed locally.

## Campaign PV · R1 · 2026-12-20

[Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en) · [Title](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&lang=en) · [record](https://mastercook777.github.io/skyfront/campaign-pv.html#record) · [asset and runtime notes](modules/campaign-pv.md). Seven acts, 28 realtime shots, 165 s. English V1.0 and Chinese timed separately. No P04 audition takes, new voices or score. Review art and English performance length with the producer. Title review has an isolated journal, chart fallback and shared first flight. Never promote this entry by default. Desktop complete playback, phone-sized Chrome views, simulated gamepad skip, reload, blocked chunk, actual field control and both F0 frames checked locally. Fixed reverse scrubbing after reload. Physical phone and controller still pending.

## Lifeline · public recheck on v0.5.416

Two independent fresh Chrome runs through the original [Lifeline Title](https://mastercook777.github.io/skyfront/?preview=lifeline). Keyboard with full intro 165.7 s in combat. Emulated 844×390 touch with skip 165.5 s. Both delivered four infantry, 42 kills, 1 RP once, equipped armor, 175 HP in SIM and resumed with 0 RP. Starting the independent PV and returning to the original profile preserved all fields of the parsed save. Physical hardware and producer acceptance pending. See the [review record](https://mastercook777.github.io/skyfront/campaign-development.html#record). [Software GL](https://github.com/mastercook777/skyfront/actions/runs/50577282614) reached the bridgehead but timed out before the lift. Check grounded mode and allow ten rendered frames per lock without changing input rules, quality or game speed.

Earlier [b030b9d deployment](https://github.com/mastercook777/skyfront/actions/runs/50570886608) and [mirror](https://github.com/mastercook777/skyfront/actions/runs/50570886726) are historical checks. SIM airlift stayed at 2/4 on both 6e89077 and b030b9d. Keep that issue separate from free flight.

## Other active work

[Preparation](modules/campaign.md) and F0 remain independent. Keep [Breakwater](modules/breakwater.md), [field logistics](modules/army.md), [shared runtime](modules/runtime.md), [Title](modules/opening.md) and [voice approvals](modules/voice-lab.md) intact. See the previous revision and the owning modules for prior evidence.
