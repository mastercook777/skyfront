# Campaign PV · 七幕英文正式配音交接（R23 lock）

2026-12-21 · **制作人全七幕验收通过 / 录音锁定 / 待 PV 声画合成**。第七幕成熟 Ash R23 已获制作人确认，R22 Rose、年轻 Ash 原样保留。本文件覆盖先前 R22 的“成熟 Ash 待修复”状态。无需重新生成任何角色录音。

## 正式母带选择

| 幕 | 验收版本 | Voice Lab 项目 | 原始表演时长 |
|---|---|---|---:|
| 1 · THE SKY | R6 B (B2-B) | `ash.r6.wonder` | 10.69 s |
| 2 · A WORLD CONNECTED | R9 | `ash.memory.act2` | 23.80 s |
| 3 · THREE VISIONS OF TOMORROW | R10 | `ash.visions.act3` | 25.53 s |
| 4 · THE FRACTURE | R14 | `ash.horizon.act4` | 17.95 s |
| 5 · THE AIRWAY WAR | R19 B | `ash.nowclean.b` | 23.28 s |
| 6 · OUR WINGS | R21 | `ash.everyone.act6` | 23.54 s |
| 7 · LIFELINE | R23 mature Ash + unchanged R22 Rose/young Ash | `pv.lifeline.narrator.r23` / `pv.lifeline.rose` / `pv.lifeline.youngash` | 6.05 s + 5.36 s + 2.67 s |

共 7 幕、9 条独立表演，原始表演时长合计约 138.87 秒（不是成片时长）。第七幕 R23 组合试听 15.26 秒；其间隔 0.82 s / 0.36 s 仅作表演参考，不作固定剪辑点。

## 取件与校验

- 机器可读交接：[campaign-pv-voice-handoff.json](campaign-pv-voice-handoff.json)。每条作品含角色、原始批次、台词、时长、首选干声/无线电、源文件路径、SHA-256 与 Git blob。
- 独立素材分支 `voice-lab-assets` 锁定提交 [`ba0c39bdafc2`](https://github.com/mastercook777/skyfront/tree/ba0c39bdafc2fe0ef9e4ae4b30a7198d1969b61c)。从该提交读取清单中的原始文件，勿从旧 Studio 预览提取音轨。
- 13 个交付/备用/试听文件已逐个读取原始文件字节并计算 SHA-256，全部与 Voice Lab 目录及生产清单吻合。9 条独立表演台词与 PV 英文母稿逐字匹配。
- [Voice Lab R23](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R23-ASH-MORNING)；留存所有历史版本作对照。

## PV 制作线执行

1. 以当前 PV Studio 的最新 175 秒画面候选为合成基础（B3 配乐候选、P10 Foley、现有画面结构）；生产线如已继续推进，保留更新画面，不回滚。正式游戏和原版对照不在本次录音交接中改动。
2. 第一至六幕采用锁定干声；第七幕成熟 Ash 用 R23 干声，Rose 和年轻 Ash 用 R22 已处理无线电版。三条分别放置，干声备用；不要对无线电版重复滤波或额外加静电杂音。
3. 剪辑端重新校准单句落点、镜头切换及中英字幕，允许移动/裁整句间停顿、调整画面留白与镜长；禁止机械拉伸、变调、重新合成或破坏句内演绎。第五幕 War 下沉、后三句自然节奏、Now 后短停顿保留；第六幕最后一句的力量与感情已通过，须完整保留尾音；第七幕保持成熟 Ash 回忆声线与年轻 Ash 的区分。
4. 旁白、无线电、音乐及 Foley 分轨，按可懂度混音；尊重第七幕无配乐的现有安排。不要把组合试听当作唯一母带；以三条独立角色录音配合镜头和对白重建结尾。
5. 先生成全七幕联排预览，检查台词是否截断、首尾是否有杂音、声线是否一致、对白是否清楚、配乐与 Foley 是否抢对白、中文字幕/英文字幕是否同步、六至七幕过渡与结束转第一关是否成立。交付现有独立 Studio 线上审片入口，保留原候选作对照，再由制作人整片验收。

**当前交付边界：** 本次是全部声音源文件锁定与工程交接，不表示 PV 已完成最终导入、字幕重排、混音或线上声画验收。下一步由 PV 制作线完成该闭环。
