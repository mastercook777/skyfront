# Skyfront 配音手册

[制作流程与脚本](voice-lab-production.md) · [Voice Lab](https://mastercook777.github.io/skyfront/voice-lab/) · [七幕定稿及交接](../briefs/campaign-pv-voice-handoff.md) · [首关验收](lifeline-cues.md) · [历次试音记录](../history/voice-lab-2026-12-21.md)

## Ash 的两套配音角色

剧情中只有一个 Ash。**逐句判断，说这句话时，他已经知道后来的结局吗？** 画面出现回忆、角色说到过去、声音很低、没有无线电效果，都不足以切换声线。剧本写明说话视角，配音表给出对应的独立 ID。角色名、头像、章节、机体和通用的 `pilot` 分类都不能决定参考音。

| 说话视角 | 配音角色与声线 | 表演参考与边界 |
|---|---|---|
| 当时亲历 · scene | `young_ash` · R06-B | 关卡、出击、战斗、作战室和常规剧情默认用他。首关 01 保护司机、05 安抚机组、08 报平安分别提供不同语气。冷静有把握的王牌也会害怕、悲伤或沉默。 |
| 多年后回望 · recollection | `mature_ash` · B2 | 用于序章及后续明确由多年后的 Ash 讲述的回忆。R6 B 向往，R9 温情，R21 尾句有力量，R23 收敛。回忆少年时的兴奋也由成熟 Ash 来演。 |

**同一镜头可以换人。** [第七幕](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R23-ASH-MORNING) 的 “I still remember that morning.” 用成熟 Ash。Rose 呼叫后，“Copy that, Rose.” 已经回到当时，用年轻 Ash。即使后来重放这段通讯，也沿用原声。未来篇章若有成年 Ash 在当下行动，单独试戏，不能按 Part II 批量替换。

**共用血缘，分开取材。** B2 的固定配方保留 R06-B 的 68% 权重与 P04-R1 B 三条样本合成方向的 32% 权重，混合归一化后的说话人向量。这个配方让人听出同一个人的年龄变化。年轻版只取原始 R06-B。两套表演干声、提示缓存、试音和验收记录按配音 ID 分开。不得把 B2 成品反喂给年轻版，也不得拿年轻版或早期试读代替 B2 的表演参考。新通过的成品只在明确挑选后加入[参考清单](../../tools/voice-lab/ash-profiles.json)。

## 返工时先辨认问题

| 听感和证据 | 下次怎样处理 |
|---|---|
| **听成另一个人**。第四幕 R12 两版都保留了 B2 参数，却换了新生成的表演参考，两版均被退回。 | 先停整幕生成。回到同一配音角色的已验收干声。R13 用首幕 B 的参考，只试末三句，与 R10 结尾连听。通过后 R14 原样留下这段再补前文。不要把新生成的试读逐轮当母本。 |
| **声音对，情绪错**。第一幕开口过满，后来 “high enough, far enough” 又太平。 | 开头平静，回忆到 “believed” 才露出温度。R6 B 在 “far” 多停留一点，到 “world” 收回来。先改变呼吸、重音、元音长度，保留年龄感。 |
| **像在读资料**。第二幕 R8 把 “Ore and fuel” 一段从 12.27 秒缩到 10.37 秒，机械感仍在。 | R9 恢复原停顿目标，换成亲历者在想机器怎样改变了自己的生活。导演先写一句“他想起了什么”。按一口气能说完的意思录，字幕换行不切断主谓或同一个念头。 |
| **跨幕情绪没变**。第三幕 R10 的平静适合理解各方愿景，延续到第四幕 R11 就显得无动于衷。 | 先看核爆和前后画面。让他逐渐意识到一步步走向战争的代价，把最沉的一句留给最后。保持声线，允许情绪转折。 |
| **句子赶，后期修出电子感**。第五幕 “War” 要下沉，后三句要从温情走到惋惜，“Now” 后停顿又太长。 | 将句内表演、句间留白、底噪分开处理。R18 自然重录连续三句，R19 B 只局部压低 “Now” **前**的杂音。保留 “And I… I…” 的犹豫。全片落点交给剪辑，别靠变调或拉伸补演技。 |
| **结尾没力或接不上**。R21 保住第六幕前段，只补最后一个完整意思。第七幕 R22 的成熟旁白用早期同文试读，听来偏移。 | R23 用 R21 通过的尾句带入新段，只补成熟 Ash，保留 R22 Rose 和年轻 Ash。两次自动相似度都超过 0.99，但对照组不同，不能按分数判定谁更像。邻接的同角色定稿比同文旧试读更适合作为起点。 |

## 每批怎样验收

1. **写清场景。** 留下前一句、画面事件、说给谁听、此刻知道什么、到句尾发生了什么变化。先录最容易跑偏的一小段。选角用同句同响度对照，修表演每轮只改一个主要变量。
2. **干声先行。** 顺序听“已过的前句 → 新句 → 已过的后句”，再听整段。检查年龄、口音、专名、尾音、呼吸与静音。转写、音高、时长和相似度用于排查异常。声线通过、表演通过和整场通过分别记录。
3. **放回场景。** 关卡听完整对答与战斗遮蔽，检查打断、过期、重试和字幕。PV 分轨放置干声、无线电、音乐和音效。干听就不自然的回配音，干听成立但撞镜头的调入点、句间空白、镜长或字幕。已处理无线电不再滤波。
4. **保留通过的部分。** 记录台词 ID、配音 ID、声线配方、表演参考、模型版本、种子、试听结论、干声与处理版哈希。连听混音只供审听。只补未过的最小完整语意段。不要用新批次号覆盖旧批次中已通过的角色。

## Canonical Rose voice lock · v0.5.389
Formal Rose is **P02-R2/op.hq.critical.original.b3**, the fixed voice master at `tools/voice-lab/references/p02/op.hq.critical.original.b3.wav` (SHA-256 `c93d69a8a90c66462c323026cdac6154d69f6837ad52dca25995be228f479202`). For every future Rose pickup use this exact master speaker embedding; use accepted P02-R7 performances as delivery guides, never the archived R04-B / P01 Operator master. A shared character name does not imply the same voice. On 2026-12-18 producer accepted `op.rally.r8a` and `op.charge.r8a` in P02-R8-LAST-STAND; B variants remain unapproved. The exact radio MP3s are copied to `public/last-stand/`, with take IDs and SHA-256 in `src/last-stand-radio.ts`, cache-versioned production URL, and no regeneration. Old P01-R381 remains historical audition only. Existing live event timing and both-frame sharing are unchanged.

## BASTION · production radio · v0.5.371

The P03-R9 approved set supplies Rose launch R7, ready R5, takedowns A R9 / B R8 / C1 R7, down R5a and victory / defeat R7. The first pair belongs to the flight deck. The remaining six MP3s live under public/comms/vf02 with the unmodified approved 05 helmet portrait (SHA-256 3be324abe7c41757e9ff5b7ff4fd23454cf3207c0659d8e6f8d89fc6725f8062). The two off-duty samples stay in the audition archive. The live cue bank reuses Rose only, keeps pilot playback isolated across switches and uses 40 ms exposures for the five mouth poses. Reports follow the same Rose-first timing and draw rules as VF-01. No voice generation or lab replacement.

## Vanguard results · v0.5.355

`game.html?resultReview=1` opens marked sample data with manual playback. The Hub and direct matches now use this report with automatic playback. The old match preview link also works. Victory and defeat schedule Rose then Ash with a 180 ms gap measured from the decoded clip end. Only timed draws play Rose’s timeout line. The five tracks in `src/result-voice.ts` use P02-R7 radio takes and 40 ms exposures on the shared audio clock. Hub and direct radio preloading share decoded result buffers. Historical voice comparison routes retain their own cues.
