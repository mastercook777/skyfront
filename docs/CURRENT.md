# Current handoff — v0.5.416

Updated 2026-12-20. [Production](https://mastercook777.github.io/skyfront/) · [Direct match](https://mastercook777.github.io/skyfront/game.html?prepare=1) · [Developer workspace](https://mastercook777.github.io/skyfront/workspace.html).

## Ash · PV voice review · 2026-12-20

[Voice Lab R2](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R2-ASH-MIX) · [QC and production notes](modules/voice-lab.md). R1 B is a pacing reference only. Compare both ages on the same line, then review the nine new narration takes. The opening leaves a beat after “boy”. Check the “believed” ending in the isolated young and B3 readings. No voice selected or bound to Studio or game. Build, 930 unit tests, 24 board and lab browser checks and decoded audio checks passed locally.

## Campaign PV · R1 · 2026-12-20

[Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en) · [Title](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&lang=en) · [record](https://mastercook777.github.io/skyfront/campaign-pv.html#record) · [asset and runtime notes](modules/campaign-pv.md). Seven acts, 28 realtime shots, 165 s. English V1.0 and Chinese timed separately. No P04 audition takes, new voices or score. Review art and English performance length with the producer. Title review has an isolated journal, chart fallback and shared first flight. Never promote this entry by default. Desktop complete playback, phone-sized Chrome views, simulated gamepad skip, reload, blocked chunk, actual field control and both F0 frames checked locally. Fixed reverse scrubbing after reload. Physical phone and controller still pending.

## Lifeline · public recheck on v0.5.416

Two independent fresh Chrome runs through the original [Lifeline Title](https://mastercook777.github.io/skyfront/?preview=lifeline). Keyboard with full intro 165.7 s in combat. Emulated 844×390 touch with skip 165.5 s. Both delivered four infantry, 42 kills, 1 RP once, equipped armor, 175 HP in SIM and resumed with 0 RP. Starting the independent PV and returning to the original profile preserved all fields of the parsed save. Physical hardware and producer acceptance pending. See the [review record](https://mastercook777.github.io/skyfront/campaign-development.html#record). [Software GL](https://github.com/mastercook777/skyfront/actions/runs/50577282614) reached the bridgehead but timed out before the lift. Check grounded mode and allow ten rendered frames per lock without changing input rules, quality or game speed.

## Lifeline · public validation of b030b9d, 2026-12-20

[Public candidate](https://mastercook777.github.io/skyfront/?preview=lifeline) · [deployment](https://github.com/mastercook777/skyfront/actions/runs/50570886608) · [mirror](https://github.com/mastercook777/skyfront/actions/runs/50570886726). Production gameplay remains opt-in. A fresh public Chrome profile selected Campaign, watched the chart and launch, flew via HUD-guided keyboard controls and delivered three infantry, then replaced the lost guard at 103 HP. Seven assaults, four delivered, 42 kills, 166.02 s in field. The convoy and first report led to Wayfarer, +1 RP, Heavy Armor purchase, 175 HP live SIM, return to Hangar and reload with 0 RP, the same equipment and one result. Local 278.6 s H.264/AAC capture through SIM return and separate resume screenshot. No video committed.

Windows Chrome, RTX 2070 SUPER, 1280×720. Cold navigation to Campaign input 19.4 s, chart + launch 70.4 s, warm reload through Campaign to Hub 9.5 s. Frame intervals P50/P95 17.9/18.0 ms (9277 samples), F0 both frames at volume 85, reference and directed, 17.7–17.9/18.0–18.1 ms. Public touch emulation, four recovery cases and two Hub audio cases passed. No physical iPhone or handheld. Experienced input beat the first-player timing goal. Original SIM airlift course reproducibly stays at 2/4 on both 6e89077 and b030b9d in this browser. [First CI run](https://github.com/mastercook777/skyfront/actions/runs/50570886622) passed F0 and recovery but observed a frozen transformation on reinforcement. The test now waits for the squad landing or a final outcome before sending another command. All reward and equipment assertions remain in force.

## Other active work

[Preparation](modules/campaign.md) and F0 remain independent. Keep [Breakwater](modules/breakwater.md), [field logistics](modules/army.md), [shared runtime](modules/runtime.md), [Title](modules/opening.md) and [voice approvals](modules/voice-lab.md) intact. See the previous revision and the owning modules for prior evidence.
