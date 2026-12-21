# Campaign PV · 演出与资产生产规范

2026-12-20 · V0.1。范围为《我们曾共享的天空》。[导演母稿](../narrative/PV.md)拥有中文台词、镜号、画面与预排时间，[英文表演稿 V1.0](../narrative/PV-EN.md)提供英文旁白和无线电，[Codex 委托](../briefs/campaign-pv.md)定义执行与交付。[研发记录](https://mastercook777.github.io/skyfront/campaign-pv.html)与[逐镜 Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html)分开。适用 [Campaign](campaign.md)、[美术方向](art-direction.md)、[2D](hud-art.md)、[Voice Lab](voice-lab.md) 与 [资产登记](../../art/README.md)。

## P16

v0.6.0 正式战役由普通入口内部选用 187 秒 P16、R23 组合及 B3。第 28 镜经现役 3D 出击进入红桥河谷。Studio 和历史审阅入口保留各自的选择及存档边界。

2026-12-21 · 0.5.464 · [P16](https://mastercook777.github.io/skyfront/pv-review/p16/) · [Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&edition=p16) · [Lifeline](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&plates=1&lang=en&ash=r23&score=b3&edition=p16)。七幕 28 镜，187 秒。P16 沿用 P15 的换气和录音时间，P15 仍可逐镜对照。战役默认入口不变。

- 03 至 06 共用机外与舷窗的光线变化，以云层衔接铁路，补发动机与吊架间的定位件。
- 10 至 15 让地图在交接前归位，最后一条航迹在断航点停下。五行按固定字面逐行翻牌，第三行 B04 在 76.94 秒切换。78.5 秒再拉到与废墟同构的全景。海面增加分层降雨与雨点触水。
- 22 至 26 用面罩左侧的暖光接到舰队，调整栏杆前景、碰拳回弹和舰桥反应。保留原画发束。28 镜按年轻 Ash 的 R22 分句和闭唇音排五种口型。第二句收口后保持呼吸与座舱光，交给战役原有的 3D 出击。
- B3 沿用原选曲。减弱开场风声和 41、53 秒附近鸟鸣，保留首击前的留白与第七幕无线电。总线降低 2.3 dB，开关静音使用相同电平。字幕切换沿用正在播放的声音。
- 复查镜号 05、14、21、22、25、26、28，含直接跳转、手机横屏、播放中换字幕、原画与人声单次 503 恢复、自然交接和跳过。旧版制作记录按当时的版本理解。
- 横屏回归检查覆盖 11.30、50.19、62.56、64.81 秒。P16 字幕底色按播放时间渐变，换行与短停顿保持稳定，长停顿和关闭字幕时清除。用同帧开关字幕对比海面亮度，实机 Safari 仍待确认。
- 第 14、22 镜的候机厅先离屏绘制，检查机坪横带，异常全白时同一时刻重画一次，仍白则沿用上一帧。切走释放缓冲。桌面和手机横屏模拟已检查单帧与连续故障、恢复和字幕。全屏播放暂停逐帧刷新隐藏控件。已核对第三行翻牌期间左侧位置，实机浏览器局部跳动待确认。

## 实时回看

2026-12-21 · 0.5.460 · [历代回看](https://mastercook777.github.io/skyfront/campaign-pv.html#replay)。移除 17 份录屏，共 749,125,483 字节。后续只发布实时演出。下方历史记录中的成片链接已迁移，旧文件地址仅供浏览器跳转，无法下载。Git 提交历史保留。

- R1、R2、P11 至 P16 及 Ash 试听通过 Studio 参数回放。P13 至 P16 的连播视图与逐镜审阅共用时间轴、画面和分轨。
- 完整克隆运行 `npm run build` 或 `npm run dev`，由 `scripts/build-pv-history.mjs` 按提交提取 P1 至 P10 的演出代码。产物按需加载，共享现有美术和音频，素材修订后细节可与旧录屏不同。浅克隆缺少历史提交时仍可运行当前 Studio。
- 配乐试听室按 P4 的 175 秒画面回放，试听音轨独立计时，不叠加 Studio 音频。

## P15

2026-12-21 · 0.5.459 · [完整影片](https://mastercook777.github.io/skyfront/pv-review/p15/) · [Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&edition=p15) · [生命线联调](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&plates=1&lang=en&ash=r23&score=b3&edition=p15) · [剪辑与混音 3abff2d](https://github.com/mastercook777/skyfront/commit/3abff2d)。英文配音、双语审阅。七幕、28 镜、187 秒、4488 帧。原有入口与战役默认值不变。

| 镜头 | 时间与处理 |
|---|---|
| 17→18 | 加 1.50 秒。冲击仍在 96.51 秒到岸。让同一段低频尾声持续到黑场，99.50 秒转入纪年。 |
| 22→23 | 加 1.75 秒。保留落地、抬眼和自白的相对时点。风声和面罩左侧的光把视线带向 129.25 秒的航母。 |
| Rose · 25 | 去掉脱离原画的后发和鬓角笔画，取消脸前漂浮颗粒，逐帧检查转头和微笑。原 P12 的 137.50 秒对应 P15 的 147.75 秒。P11 至 P15 共用修复后的合成。 |
| 26→27 | 加 1.75 秒。锁盔照旧，160.39 秒开始回到舷窗。配乐先退，气流最后退，165.00 秒从深蓝转入地图。第七幕保留无线电和现场声。 |

采用 B3 的原有三首授权选段。音乐、环境和动作按整句话与画面落点调整，保留九条人声原速。P15 的 fx-04 将冲击的前 1.5 秒尾声接到第四幕后，fx-05 移除已经播过的部分，补回救援前的空白。air-05 在风声平稳处交叉延续 1.75 秒。Studio 和成片共用 director.ts 的推子曲线。AAC 成片综合响度 −17.6 LUFS，真峰值 −2.2 dBTP。旧版时间轴仍可对照。

## P14

2026-12-21 · 0.5.458 · [完整影片](https://mastercook777.github.io/skyfront/pv-review/p14/) · [逐镜审阅](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&edition=p14) · [生命线联调](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&plates=1&lang=en&ash=r23&score=b3&edition=p14) · [P13 对照](https://mastercook777.github.io/skyfront/pv-review/p13/)。成片 182 秒，1600×900，24 fps，4368 帧。审片链接需要 plates=1、ash=r23、edition=p14。保留 175 秒母稿与 165 秒旧剪辑，普通游戏和存档入口不变。

| 时间 | 画面与声音 |
|---|---|
| 00:00–01:15 | 沿用 P13 的天空、连通和愿景。地图上只留下争议航线。 |
| 01:15–01:38 | 先听航班翻牌，音乐延后 3 秒进入。制裁、封锁、军事行动各留一次反应。护航压入夜色后撤乐，94.4 秒闪光，96.51 秒冲击抵岸。 |
| 01:38–02:06 | 纪年、战名分两次出现。战名说完留约 1.35 秒，再提第一代机体。民用救援多留约 1.67 秒，113 秒转武器，落地后在空航站楼听到 Ash 的自白。 |
| 02:06–03:02 | 沿用 P13 的人物表演与段落内时间。157.14 秒回到舷窗，160 秒起只留现场和人声。影片收黑，游戏接正式 3D 弹射。 |

声音用原来的九条公开录音，R14 和 R19b 在静音区重排，不变速。第四、五幕的环境和动作轨由 P10 重新剪接，保留 250 ms 尾柄。第四幕补 1.34 秒候机厅和 1.66 秒封锁现场，第五幕补 4 秒冲击尾音后的空隙和工地声。B3 第四幕与第五幕分别从幕内第 3 和第 4 秒播放，避开冲击、日期及自白。沿用 [音乐署名](../audio-credits.md#campaign-pv-p13--film-and-playable-review)。

[剪辑 ac95e73](https://github.com/mastercook777/skyfront/commit/ac95e73) 已通过生产构建、153 项单测和 14 项浏览器回归。影片响度 −17.6 LUFS，真峰值 −2.2 dBTP。核对顺序为中英文台词、冲击与落地前后的无字幕区、舷窗回声、无线电、机库交接。新增逆向时钟和逐帧往返测试。成片用同一画面渲染和同一混音曲线离线输出，末尾画面及声音淡出仅用于影片。

## P13

2026-12-21 · 0.5.457 · [完整影片](https://mastercook777.github.io/skyfront/pv-review/p13/) · [逐镜审阅](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&edition=p13) · [生命线联调](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&plates=1&lang=en&ash=r23&score=b3&edition=p13) · [P12 对照](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3)。本版覆盖旧的 B3 试装范围说明，仅允许明确带有 plates=1、edition=p13、ash=r23 的 Studio 或生命线 PV 沙盒使用导演剪辑。主游戏默认入口、165 秒剪辑和其他审阅链接不变。

| 幕 | 演出和声音 |
|---|---|
| 天空 | 风先于第一句话，保留少年停顿与四发客机。英文长句按语义和宽度平衡两行。 |
| 连通 | 矿、制造、运输、孩子按旁白落点接力。压下航线、轮轨及港街尾音，在飞机飞越孩子后让出音乐。 |
| 愿景 | 阵营名后直接进入首都与港口。67.37 秒回全图，其他航线变暗，留下随后中断的那一条。 |
| 裂痕 | 从取消航班进到封锁和护航。夜色压入，保留闪光、无乐独白、93.51 秒延迟冲击。 |
| 战争 | 纪年先于战名。保留 106 秒同手硬切。落地先于 115.32 秒的自白，115.54 秒进废机场。碎玻璃退到气流之后。 |
| 羽翼 | 远行者号多留 0.75 秒。碰拳、键盘、停手、回望和锁盔保留动作落点。150.14 秒用原机左舷和机舱环境声回应开场，153 秒前收尽音乐。 |
| 生命线 | 车队停在红桥西侧。先听 Rose，再进驾驶舱，答话后出任务名。影片淡出，实时联调保留座舱末帧接正式 3D 弹射。 |

- 录音沿用锁定交接文件的九条首选音轨，保留原语速和音高，未再处理两路无线电。音乐沿用 B3 三首授权剪辑，独立调整每段电平与结尾收束。参见 [来源及署名](../audio-credits.md#campaign-pv--b3-studio--2026-12-21)。
- 母稿、事件顺序和 175 秒总时长不变。以 src/pv/director.ts 的剪点与推子曲线、edit.ts 的 directorCut、voice-edit.ts 的句间剪辑为准。完整影片取 Picture 的固定 24 帧时钟与英文字幕，主输出 48 kHz 双声道。Studio 可切中文、英文或关字幕，单独听对白、配乐、拟音或无配乐混音。
- 放映素材仍为审片分支的程序模型、原画与有限动画。片中不增加未经确认的口型或台词。单独影片不触发关卡与存档。发布不等于制作人对成片签收。
- 本地验证包含 sync-campaign-pv、构建、152 项相关单测及 12 项桌面与移动视口浏览器用例。回归集中于台词顺序、断点位置、原画失效、倒拖、语种、轨道隔离与旧联调。实机、手柄与最终艺术签收另计。

## 七幕正式配音锁定 · 2026-12-21

制作人已通过第七幕 R23 成熟 Ash，R22 Rose / 年轻 Ash 原样继承，至此七幕全部验收：R6 B / R9 / R10 / R14 / R19 B / R21 / R23 + R22 无线电对白。[正式交接](../briefs/campaign-pv-voice-handoff.md) · [机器可读源文件清单](../briefs/campaign-pv-voice-handoff.json)。锁定原始配音，后续在 PV 剪辑端调整句间停顿、镜头与字幕，不重新生成或变速变调；第七幕分角色导入，避免重复无线电处理。此状态覆盖下方 R22 部分通过的历史记录。P12 已接入七幕，等待制作人审片。

## P12 · 人物演出与七幕联排

[全片](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3) · [新剪法](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&shot=26) · [同音轨 P11](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&shot=26&acting=p11)。在 175 秒原画 Studio 显式选用 `ash=r23`。B3 仍为候选，保留无配乐、纯拟音、对白及逐轨试听。第七幕不铺 B3。原有语音入口、165 秒剪辑、P10 影片存档和游戏出击流程保持原样。

- 第 22 镜在废机场倒影消退时抬眼。第 24 镜先交代彼此的目光，再递拳、碰拳。第 25 镜保留敲键，视线先转，肩与后发梢稍迟收住。
- 第 26 镜在 140 秒持盔，141.91 秒切眼神，142.82 秒切到手套、队徽与深色面罩，143.84 秒落到座舱内的扣合，144.52 秒睁眼。145.46 秒按原时间切回机体。沿用现有原画，避开抬臂穿越脸部的离散姿势。第 28 镜的反光随答话收束，保持发射联锁，弹射仍留给正式 3D 出击。
- `src/pv/voice-edit.ts` 按原始录音采样率在解码后调整第五、六幕句间空白与双语字幕。第七幕从 153.44、162.06、169.54 秒分别引入回忆、Rose 和年轻 Ash。两条无线电使用已处理的版本。单测逐条比对交接清单中的 SHA-256。

## PV 试听交付

制作人已于 2026-12-21 授权后续 PV 试听版自动推送。核对曲目授权、署名与声画同步后，沿用独立审片入口推送至 main，验证 GitHub Pages 实际播放并交付直达链接，无需逐版确认。保留原版对照，正式游戏与 Studio 采用哪一版仍由制作人选定。

## 第七幕 R22 · 部分录音通过 · 2026-12-21

[Voice Lab R22](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R22-ASH-LIFELINE)。制作人确认 Rose 与年轻 Ash 通过，成熟 Ash 前三句声线漂移须重录。Rose 干声 SHA-256 `2f2470baa471751c2a4aa3d9b1edad629614cf6c2aa71c4e858f5642fc6d0fca`；年轻 Ash 干声 SHA-256 `ae1ae1c64df2f33915762f40d5606c731434b53218a392ae7004eae8219e2562`。R23 只补成熟 Ash，已通过两位的干声/无线电独立素材原样继承。

## 第六幕旁白 R21 · 声音验收通过 · 2026-12-21

[Voice Lab R21](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R21-ASH-EVERYONE) · [R20 原版](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R20-ASH-OUR-WINGS)。制作人确认 R21 正式采用：23.54 秒，前 14.75 秒沿用 R20 表演，结尾 8.79 秒原生补录。干声 `p04-r21-ash-everyone/ash.everyone.act6-clean.mp3`，SHA-256 `c0a87c34205f857efe36c1ecfa67dc6692dc3ceebd8889acb98ab30e75bef963`。无机械变速；R20 不变。待第七幕录音验收后交 PV 剪辑处理镜头、单句同步及最终混音。

## P11 连续运镜 · 0.5.449–451

[片头](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16&score=b3&shot=02) · [港街至内海](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16&score=b3&shot=08) · [断线与应答](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16&score=b3&shot=27)。175 秒原画版共用 Studio 与 Lifeline 渲染器。配音、配乐、拟音和操作接管未重剪。P10 影片保留作拟音对照，不含这次运镜。

- 利用 02 和 03 共用的晨空预绘机体，9 秒前散尽前景云，机鼻从画外进入，摄影机追平后抬至左翼，18 秒用同一层近云遮住内外景切换。
- 矿坑露出下层运输道，补轮架、车钩和车灯。发动机吊装到位后，在两侧安装座点焊。第 08、09 镜沿相同航向绕过机翼，43 秒前后机鼻、翼梢、尾锥使用相同投影。三地依次回到同一航路图。
- 保留救援和握枪的对位剪辑。塔台倒影向暖光过渡，碰拳至舰桥的一条字幕保持同一位置。赤桥警示从航线中心断开，红色反光延续至座舱。

## B3 配乐试装 · 0.5.448

[175 秒全片](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16&score=b3) · [队员初见](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16&score=b3&shot=23) · [独听](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16&score=b3&shot=04&listen=music) · [曲目授权](../audio-credits.md#campaign-pv--b3-studio--2026-12-21)

仅限原画 Studio 手动选择 B3，整片从零开始，按镜号也可直达。前六幕各一条纯音乐，从幕首对齐，幕尾有 100 ms 余量。15.80 秒渐入，152.98 秒收尽，第七幕不加载音乐。保留 P10 环境、动作和 Studio 已有的 R16 等试录。第二、三幕沿用交付电平，第四、五幕随 Ash 让位，独听不衰减。等全套旁白及无线电就位再定混音。默认 R4、165 秒、游戏、试听室历史片段均保持原样。

## 场景拟音 P10 · 0.5.446

[175 秒纯拟音影片](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p10&listen=foley) · [舷窗至矿车](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&shot=04&listen=foley) · [带 R16 试录，无配乐](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16&shot=01&listen=scene) · [登记](../../public/pv-review/p10/foley.json)

- 原 R2 从 17.64 秒引入列车。P5 沿用首幕尾部，保留了第 18 秒的轮轨敲击。P10 从原素材重排两轨。舷窗跨过 18 秒时仍是气流，列车只从 23 秒 16 帧（按 24 fps 计）进画开始。固定接缝与前后转向架的距离按 3D 场景计算。
- 06 吊装制动跟随发动机到位。港口到街面转向仰视，地图掠过地区时短暂听见当地环境。14 停航翻牌逐排停下，16 两架护航机分向掠过。17 闪光后保留延迟冲击。19 与 20 使用同一组液压声，接钢梁、锁握、开火、后坐和远处回声。空战后留出跑道的风。
- 24 碰拳在 132.47 秒。25 打字分三组共八次，转头后收声。26 队旗、衣袖、戴盔与机库灯排分开处理。27 车队停下才有断讯。28 座舱动作后不提前播放弹射声。沿用正式游戏的出击交接。
- 试映影片沿用 P9 的视频和字幕流，仅混环境与动作。Studio「无配乐」保留已选旁白及无线电通道。「拟音」只开环境与动作。保留原配乐对照和独立配音试录。等全套配音完成再合审配乐。

## 同一只手 P9 · 0.5.443

[救援和射击](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&shot=19) · [第五幕试录同看](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16&shot=19) · [舷窗](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&shot=04) · [连续观看](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p9)

- 保留 106 秒的掌心匹配剪辑。撤掉 107.33 秒反打。第 20 镜同侧后移，工程机右臂从屈肘到接近伸直，食指压下，109.58 秒开火。以右肩和腕轴解算肘位，枪口投影控制烟与光。后坐传到肩，留出回稳动作。
- 04 内提前绘制 05 航路机群。正常连播时，已解码的下一幕先接声再绘制，分轨沿用上一幕环境声的采样位置，交叠 13 毫秒。跳转、循环和未备齐的媒体沿用等待流程。保留前三幕录音、R4 占位配乐、P5 拟音和独立旁白试映入口。
- 影片按画面时钟以 30 fps 逐帧输出，共 5250 帧。字幕与画面共用秒数。浏览器预编译开场、空战与编队的材质。
- 26 至接管沿用 P8。旧版实时演出和 R16 旁白可与新 Studio 对照。

## 第五幕旁白 R19 · 声音验收通过 · 2026-12-21

[Voice Lab R19](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R19-ASH-NOW-CLEAN)。制作人确认声音通过，剩余单句时间问题在 PV 导入后调整。本批次 A/B 均为 23.28 秒；正式干声采用 B（回忆声线参考），A 保留为对照。原音轨与旧 R16 Studio 暂并存。

- 声音制作线结束第五幕：R18 三句原速连读，R19 仅将 Now 起音前 13.28–13.685 秒的非周期杂音局部衰减，保留发声及句间节奏。无音高、语速或整体时长改变。
- PV 剪辑线从 `voice-lab-assets` 的 `public/voice-lab/p04-r19-ash-now-clean/` 获取 B 干声 `ash.nowclean.b-clean.mp3`（SHA-256 `bcb02a565fbb520aeadb547c0763f5a924659e136ee5333fcb805673430af11d`），A 版仅供对照；按实际表演重新铺字幕、调整切镜与留白，不以拉伸音节硬卡旧时间轴。声画审核完成后再替换正式 PV。第四幕 R14 保持锁定。
- 下一幕为 072 部队及战友回忆（Our Wings）；先完成自然英文表演再锁画面。

## 第五幕旁白 R16 · 旧声画对照 · 2026-12-21

[31 秒片段](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&ash=r16&listen=scene) · [从核爆前试映](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16) · [从纪年开始](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r16&shot=18) · [干声与连听](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R16-ASH-RUNWAY)

- 制作人通过第四幕 R14。第五幕 R16 单独听审。P8 的 87.60–119.00 秒保留核爆、纪年、救援、握枪、空战和跑道。第五幕 95.14 秒起，干声 23.28 秒，中英字幕按英文实录定时。
- “They even saved lives” 落在张开的手上。106 秒切到握枪，106.23 秒说出 “Now”。空战后配乐退出，Ash 承认自己也是驾驶员之一。声画版保留 P8 的 R4 配乐和 P5 拟音，压低枪声和编队掠过的声音。仅在独立试映页开启，保留原版和配乐对照。

## 第四幕旁白 R14 · 已通过 · 2026-12-21

[28 秒片段](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&ash=r14&listen=scene) · [声画试映](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r14) · [从伴飞开始](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&ash=r14&shot=16) · [干声与连听](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R14-ASH-HORIZON)

- 第一幕记得想飞的心情，第二幕记得航路带来的繁荣，第三幕理解各方的信念。第四幕机场仍是晴天，Ash 已经知道这场争端会夺走什么。说到一次次军事行动时带出疲惫，把 “protection” 轻轻收住。
- 75.24 秒起录，88.20 秒接回确认过声线的 R13 末三句。91.40 秒的核爆闪光落在 “that night” 之后的停顿里。最后一句留给人声，93.19 秒录音结束，93.51 秒爆声抵岸。95 秒让出黑场，第五幕再回到纪年和驾驶员自己的选择，第六幕想起战友，第七幕交给当年的两个人。
- 看片片段从 67.20 秒到 95.50 秒，960 × 540，30 fps，AAC 立体声。按 P7 镜头时间重绘，使用同组旁白、环境、拟音和 R3／R4 配乐，片段首尾淡入淡出。结尾只保留纪年画面，省略第五幕待录的字幕。
- P7 原画路径下通过 `ash=r14` 独立试映，直接打开从 67.20 秒起。中英字幕跟随同一条英文录音。第四幕配乐和护航机声在人声下收低，90 秒后保留原有静场与爆声。默认混音、历史录屏、配乐对比和游戏入口不变。

## 飞行甲板 P8 · 0.5.442

[26 镜起联调](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&plates=1&lang=en&cut=handoff) · [全片联调](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&plates=1&lang=en) · [Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en) · [影片](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p8)

- 03、04、05、16 共用 stage.ts 的 air 四发客机。左舷外景、舷窗镜头共用连续的翼梁相位、蓝金涂装、吊架与发动机。CG01、liner 和 passenger 保留作历史对照。
- 19 到 20 从掌侧匹配翻腕，再切右肩反打。机身朝局部 +Z，持枪肩在局部 −X，左肩在 +X。核对右手、食指、枪托和枪口后坐。
- 26 机库队旗、肩章、头盔重复 072 翼羽。机体停在整备位。27 赤桥断线，西侧来援标记接近停车队尾。28 只到座舱应答和待命红光。175 秒母版和 Studio 到此结束。音乐占位，配音由独立制作线管理。
- 联调点击 Campaign，短版从 140 秒开始，使用独立标签页进度。上一镜末帧和机舱底噪覆盖场景切换。正式 Hub 的 installDeparture 从 1.65 秒开始，略去大厅界面退场，保留机库平移、升降、放行、变形、弹射、穿云。DepartureLink 把音乐与云层交给 Lifeline 实景俯冲。跳过 PV 直接进关。跳过甲板沿用正式跳过机制。
- 正式出击以 src/hangar-departure.ts、src/departure-board.ts 和 src/departure-link.ts 为准。src/sortie-launch.ts 的 renderLayeredLaunch 和旧 plane-layer、tunnel-painted 仅供旧独立演示等兼容路径使用。PV 禁止拿它们垫场或回退。验收须见真实 #hangar 的 mech 与 dep-board、#game 的 flight-deck 和 carried，不能只凭 arrival 或能操作来判断出击正确。

## 历史剪辑 P7 · 0.5.440

[连续看片](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p7) · [逐镜](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en) · [P6 对照](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p6) · [赤桥至关卡](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&plates=1&lang=en&cut=handoff)

七幕 28 镜共 175 秒。沿用前三幕 Ash 录音、14 条环境和动作分轨及占位配乐。P7 只在原画审阅路径启用新交接，普通战役、Hub 和历史剪辑的出发流程不变。

- 03–04 和 16 采用平行跟拍和稳定舷窗。整幅原画共享一个摄影机变换。新增双发护航机的机翼、双垂尾与尾喷结构，调整编队高度。
- 18–19 把 A.E. 按两个字母念，预留 95.12–97.68 秒。战争名称跨过黑场延至 100.98 秒。救援旁白止于 105.98 秒，握枪后再说 Now。正式收音后复核。钢梁沿掌面法线脱离，再由吊索拉高。
- 24–26 让队徽保留在头盔和肩甲。托架上使用屈膝、左右错步、滑行时的重心回收和制动时的俯身。脚底接触和肩臂表演仍需真机审阅。
- 27–28 当时误接了二维待发与出击。P8 已撤下此联调路径，旧片仅作对照。

## 七幕精修 P5 · 0.5.438

[英文 Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en) · [连续录屏](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p5) · [Lifeline](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&plates=1&lang=en) · [原画记录](https://mastercook777.github.io/skyfront/pv-review/p5/art.json) · [分轨记录](https://mastercook777.github.io/skyfront/pv-review/p5/foley.json)

- 01–04 黎明云海接四发客机，近侧发动机掠过时切机尾反打，以蓝金翼尖接舷窗。保留黑场起幅。
- 05–08 按前三幕已选英语对白保留航线、矿车、制造、港口与街道的分句切点。增加第二架飞机、厂房传动、海浪和近街声。
- 09–13 云层退到地图，光点沿航线行进。72.91 秒航线断开，接 14 镜翻牌；地图不划国界。
- 14–18 船笛与护航机压过来，90.5–93.5 秒保持原留白，爆点未移。
- 19–22 旧工程机加装肩托、护甲和枪械，双工作灯与单目贯穿持枪段。到 21 才让主角机落在机场，用尘幕遮切到候机厅，再看 Ash 面罩。
- 23–26 航母甲板与两翼护航进入回忆。碰拳、按键、戴盔锁扣和机库开门对到动作，保留停顿。
- 27–28 赤桥上方显示车队停在西侧。切入握推杆的手，再看驾驶员，交还 Lifeline。

七份图像来自本轮 ImageGen 独立制作，母版留在制作工作区，交付 WebP 与双哈希清单。音效以本地 MOSS 输出为源，使用 `tools/pv-audio/detail.py <原拟音目录> <P5 拟音目录>` 从无损分轨重建。复核时丢弃手套和锁扣尾部疑似人声片段。试听版只替换环境和动作层，保留 Ash 前三幕及 R4 临时配乐。后四幕录音、全片英文精对、配乐和主创审定待完成。

## 配乐试映 03 · 2026-12-21

[B3 管弦乐](https://mastercook777.github.io/skyfront/pv-review/listening/sky.html?mix=b3) · [B4 钢琴与弦乐](https://mastercook777.github.io/skyfront/pv-review/listening/sky.html) · [B5 电吉他与小提琴](https://mastercook777.github.io/skyfront/pv-review/listening/sky.html?mix=b5) · [原 B](https://mastercook777.github.io/skyfront/pv-review/listening/sky.html?mix=b)。B1、B2 均未通过。玩家此刻初识队员，跟着他们期待第一次出发。避免胜利收尾或提前暗示命运。默认从 110 秒进入 B4，鼓点跟着伸拳动作进场。用原 B 的 P4 画面、旁白、现场声及前两段配乐，比较 119.20–153.15 秒的替换段落。保留原 B 的响度。B3 已进入 Studio 试装，保留这里的 P4 对照。

## 配乐试映 02 · 2026-12-21

[从战场转入航母](https://mastercook777.github.io/skyfront/pv-review/listening/ending.html) · [B2](https://mastercook777.github.io/skyfront/pv-review/listening/ending.html?mix=b2) · [原 B](https://mastercook777.github.io/skyfront/pv-review/listening/ending.html?mix=b)。保留 B 分段与战争配乐。原片尾的凯旋感让故事提前收束。B1 重现航路主题，B2 以持续推进的节奏引向任务。默认从 110 秒开始，切换时维持片时。沿用 P4，前三幕有旁白。仅替换 119.20–153.15 秒的音乐，网页混音含短交叉淡化。试听响度与原 B 匹配。两版待听审，游戏和 Studio 保持原状。

## 配乐试映 01 · 2026-12-20

[原位切换](https://mastercook777.github.io/skyfront/pv-review/listening/) · [停航前](https://mastercook777.github.io/skyfront/pv-review/listening/?t=67) · [机场与小队](https://mastercook777.github.io/skyfront/pv-review/listening/?t=115)。P4 录屏原声静音，四版都用同一套前三幕旁白、环境和动作声，位置按录屏对齐。A 用同一曲的两个段落，B 按回忆、战争和队友换曲，C 只伴随两段回忆。无配乐版用作对照。切换随视频时钟，首次加载未完成时停在原位。手机布局和跳播可用浏览器检查。沿用审片响度，未作平台发行母带。曲名和改编信息见[声音登记](../audio-credits.md)。独立试听，无存档写入，未替换 Studio 与 Lifeline。

## 对白剪辑与动作 P4 · 0.5.436

[英文 Studio](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en) · [连续录屏](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p4) · [Lifeline 联调](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&plates=1&lang=en)

- 只在 175 秒的 `plates=1` 审阅剪辑启用。保留七幕边界与 28 个存档镜号。第 05 镜先拍交错航路，东方矿车、总装线、自由港和街头分别在 23.67、26.00、32.63、37.88 秒入画，约早于对应英文 4 帧。地图仍在 43 秒展开。时间由 `src/pv/edit.ts` 的第二幕英文录音标记推导。中文跟同一剪辑。
- 运输机采用分段机身、后掠机翼和四具短舱。第 19–20 镜保留手腕匹配，三指锁住握把，肩窝接住枪托，机体沿用 Vanguard 头胸。第 21–22 镜用同一层落地烟尘越过切点，机场保留第 14 镜机位，再从塔台切到面罩。第 24–26 镜调整光影、碰拳回弹、屏幕回应和戴盔景深，沿用已画好的表情和手部。
- `tools/pv-audio/spots.py` 用本地原轨重剪第二幕环境声与动作声，沿用已登记的干声。Studio 使用前三幕已选旁白。联调仍保留原有无旁白混音。第四幕试音在 Voice Lab 独立审听。R4 暂作占位，待英文全片定音后再复核句间停顿、镜头出入点与配乐。人物演出为有限动画，仍待审阅。

## 视点与动作 P3 · 管弦配乐 R4 · 0.5.432

[英文字幕连播](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en) · [录屏](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p3) · [仅配乐 75–153 秒](https://mastercook777.github.io/skyfront/pv-review/r4/score.mp3) · [旧版对比](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p2)

- 19–20 保留救援构图。伸掌末段转腕，食指与三根握持指分开，枪柄沿掌宽竖直进入机匣，瞄准后再压扳机。只用于 PV 近摄。
- 22 的审片改动保留 14 的原机位至 117.08 秒，随后用头盔里的同一座塔台把旁白接回 Ash。变更限于审片，导演母稿的整镜停留仍可对照。
- 24 从栏杆旁两人的视线切到 Ash 的过肩近景。取消两套循环笑脸，132.47 秒两拳相接，随后先后收回。25 沿用 Rose 打字与转头。26 从提盔切入戴盔的八个姿态。表演仍采用有限动画。分层处理参考 [Toren Atkinson 的制作示例](https://torenatkinson.com/2012/10/09/astonishing-x-planation-of-how-to-make-a-motion-comic/) 和 [Jonah Hex 制作访谈](https://www.awn.com/vfxworld/putting-jonah-hex-motion)，外部作品仅供研究。
- 175 秒审片带 plates=1 时默认 R4，保留 R3、R2 原位切换。仅变更 04、05、06 三段音乐，R4 加载失败时回退到 R3。75 秒起推进封锁，闪光前加速，106.48 秒恢复战争动机，116 秒前交还风声。119 秒起节拍从 120 BPM 逐步升至 150 BPM，152.38 秒收住。未替换对白、拟音或配音。上游试音仍在 Voice Lab。
- 新增五张 ImageGen 候选，衍生文件、尺寸和指纹见 public/pv-review/acting/art.json。旧 mate 和 laugh 仅供追溯。原件与提示词在独立工作区 output/pv-performance-src 和 output/pv-acting3-prompts.md。音源沿用 CC0 VSCO 2 CE 与本地合成打击乐。运行 tools/pv-audio/counterpoint.py 可从原采样库渲染，时间以秒为单位，事件写入 output/pv-score4/events.json，分轨与指纹位于 public/pv-review/r4。候选均未进入正式游戏资产库。

## 第三幕定音与第四幕试音 · 2026-12-20

[第三幕声画试映](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&shot=10) · [第三幕原声与第四幕短样](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R13-ASH-RETURN)

制作人通过第三幕 R10 全段。175 秒 Studio 保留 09 镜的地图过渡，10 镜 48.36 秒进入干声，73.89 秒落尾。两套画面共用原速录音，中英字幕随表演重排。Voice Lab 旧版第二、三幕连听保留试音时的间隔。第四幕 R11 从头到尾太平稳，留作对照。R12 两版声线均偏移，退回。R13 只复现 R11 试录中的另一条结尾，与 R10 原声直接对听。先确认还是同一个 Ash，再评估战争的沉重感能否逐句加深。第四幕配乐试听、165 秒对照、Title 联调与历史录屏保持原样。

## 第二幕定音与第三幕试音 · 2026-12-20

[第二幕回忆版](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&shot=05) · [第三幕与两幕连听](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R10-ASH-VISIONS)

制作人选用 R9 回忆版。175 秒 Studio 的两套画面都在 18.08 秒接入 23.80 秒干声，中英字幕跟随录音。第二幕人声开启时降低配乐与机械声，单听配乐或拟音时恢复原电平。第一幕结束不影响第二幕起声。第三幕三方愿景同等看待，留到 “Back then…” 才流露对战争的回望。165 秒对照、Title 联调与历史录屏保持原样。

## 角色与机械手演出候选 P2 · 0.5.428

[第六幕](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&shot=24&lang=en) · [救援与握枪](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&shot=19&lang=en) · [完整录屏](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p2) · [P1 对照录屏](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p1)

沿用七幕 28 镜、175 秒时间轴。带 `plates=1` 的 Studio 和 Lifeline 共用 P2，未经审定的演出仍与默认战役隔离。沿用 P1 拟音、配乐选择与现有旁白。没有新增台词和口型同步。

| 镜头 | 动作与复查点 |
|---|---|
| 19 → 20 | 100 秒起，救援臂分指抓梁、受力起重、吊索接走重物再松掌。106 秒保留掌心、腕轴和镜位切入冷色机械手。握把锁定后拉远，109.58 秒枪口闪光跟随炮管回退。近景结构只用于审片，装备比例与机身衔接待审。 |
| 镜 24 | 125 秒起，保留靠栏双人建立镜。Bastion 驾驶员抬眉眨眼，Ash 听完再笑，两人错开发笑和收势。 |
| 镜 25 | 133 秒起，重画 Rose 侧坐的完整手臂，按键特写后停手。136 秒通讯提示后，视线先动，闭眼转头再抬眼微笑。键盘段字幕移到画面上方。 |
| 镜 26 | 140 秒起，从 072 徽章拉开，Ash 低头、双手提盔、抬眼，随后保留原机库的通电演出。 |

`public/pv-review/acting/art.json` 登记 8 张 WebP 和原件指纹。以现有 CG13、驾驶员定妆和 Rose 舰桥参考为依据，ImageGen 生成两张空景、一张新的侧坐全景、四组各 6 张人物关键姿态和一组 4 张按键姿态。PNG 与提示词保留在独立工作区的 `output/pv-performance-src` 与 `output/pv-performance-prompts.md`。人物层单格约 512 像素，当前是有限动画审阅稿，仍需核对相邻姿态、头盔细节与动作节奏。镜内依赖按组预取，缺图整镜回退，下一镜可继续播放。

## 七幕原画与拟音候选 P1 · 0.5.426

[英文字幕连播](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en) · [拟音独听](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?plates=1&lang=en&listen=foley) · [Title 联调](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&plates=1&lang=en)。只有 175 秒剪辑带 plates=1 时载入，沿用第一幕 Studio 旁白和原配乐选择。Title 仍用原有字幕与混音约定。移除参数可看此前引擎重构。未定稿的 072 标记、驾驶员无盔造型、母舰、机体与城市设计均不反向写入设定或其他游戏场景。

| 镜号 | 合成与验收 |
|---|---|
| 04–08 | 舷窗边框固定，翼根微振，列车依高架轨面行驶，发动机由双柱托架上升至吊架，保留 07 原港口。08 街道仰摇叠加同型 3D 运输机。群众仍在原画层。 |
| 10–12 | 地图过渡至白色海滨议会与山地会场，12 回到 07 的同一港区。 |
| 14–19 | 保留机场前后配准。15 雨幕中露出远舰，17 在 91.4 秒闪光并映入窗户，93.51 秒爆声到达。19 救援底画叠加 20 的关节手、钢梁和碎屑，106 秒沿同一掌轴切换。 |
| 22–28 | 22 原机场，23 远行者号增加舰体、雷达与甲板细节。24 倚栏到笑容，25 终端到回望，26 持盔到举盔再切实机，28 扣带接座舱。角色使用独立关键姿态切镜，仍缺连续中间张和逐层表情。 |

[实录](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&archive=p1) · 演出提交 0407c91。Chrome 逐镜记录 01–28，播放器首帧 177 ms，4,909 帧，帧间隔中位数 35.5 ms，P95 为 36.1 ms，试映报告错误 0。实录为浏览器实时采集，含切幕等待，共 175.41 秒，1280×720 可变帧率，英文字幕烧录，AAC 48 kHz 立体声。保留原审阅响度 −22.5 LUFS，真峰值 −4.5 dBTP。手机尺寸为浏览器模拟，未验实体手机。缺图与缺音已分别注入故障验证。

P1 采用 ImageGen 独立绘制的 17 张原画，含四个额外姿态和 20–21 共用的战场背景，与 R2 三张合计覆盖 CG01–15。角色参考来自现有 pilot、pilot-helmet、operator-duty-c2、vf02/helmet。原始 PNG 保存在独立工作区 output/pv-plates-src，提示词在 output/pv-plates-prompts.md。公开派生件及其哈希在 public/pv-review/plates，源画按实际像素登记，尚未作为 1920×1080 带出血的分层母版签收。原画载入失败时整镜退回原合成，二连姿态不混用。拟音失效逐轨退回 R2。其他镜头保留现有 3D、地图、字版及黑场。

## 第四幕 · 本机配乐试验 · 0.5.424

[从停航开始独听](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lab=grounded&shot=14&score=ace-a&lang=en&plates=1&listen=music)，切到全混可听原拟音。试验页可选 R3、ACE A、ACE B，重听键回到第 14 镜。第 14–16 镜共 15 秒，75、80、85 秒切镜。90 秒收声由剪辑控制，模型未保证按目标 144 BPM 或逐镜落拍。两版均未定稿。

只有 175 秒 Studio 的 lab=grounded 开放切换。使用整条第四幕分轨，90 秒起保留音乐留白。其他幕复用 R3，普通入口、Lifeline、第一幕英文旁白及配乐整片下载不变。生成与导出记录见[声音登记](../audio-credits.md)。

## 第一幕 · 旁白试映 · 0.5.423

[英文字幕](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en) · [中文字幕](https://mastercook777.github.io/skyfront/campaign-pv-studio.html) · [旁白独听](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&listen=voice)

175 秒 Studio 以 R6 B 的完整干声为准。五句分别在 4.08、6.02、9.08、11.37、13.15 秒起，中文将高与远合为一句。14.77 秒录音结束，字幕留至 15.14 秒。03 镜运输机声在人声开启时降约 7.3 dB，风声保留。关闭人声或单听拟音可对照原始引擎声。第一幕保留无配乐设计。175 秒 Studio 切镜若遇首次绘制延迟，画面按实际间隔追上音轨，单帧最多前进一秒。后台仍暂停。165 秒原版、Title 联调及配乐下载不含旁白。

## 175 秒审阅剪辑 · 原画演出候选 · 0.5.421

[05 轮轨起奏](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&shot=05&listen=music) · [23 返航空母](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&shot=23) · [配乐独听](https://mastercook777.github.io/skyfront/pv-review/r3/score.mp3) · [175 秒混音](https://mastercook777.github.io/skyfront/pv-review/r3/preview.mp3)。

R3 暂作时间参考，暂停继续编曲。制作人希望有世界展开的规模感、战争转折和明确的节奏。外部候选只做方向听审，未引入任何外部曲目。用 score=r2 对照初稿。切换保留画面时间，音乐在解码完成后接入。手动跳转和暂停立即停声，单帧延迟不重启音乐。R2 实录只对应旧版。

175 秒是剪辑基准，07、08、11、12、13、18、28 镜分别延长 1、2、1、2、1、1、2 秒。中英文内容不变。英文逐句起止点相对于各幕，第一幕 Studio 已对齐选用的 B 版，末幕留出旁白退场及引擎接管的空间。用 cut=165 查看旧版镜头与试音效，两个版本复用镜号和联调档。R1 实录仍在历史记录中。

[07 自由港](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&shot=07)和[14 空港](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en&plates=1&shot=14)使用 Studio 专用参数 plates=1。CG04 配近景 3D 吊机支架、飞越的民航和水面高光，12 由地图切至同一港区。CG08 用透视对齐的五行航显逐行停航。22 用 CG12 锁定相同窗框和塔台，仅浮尘活动。保留原画滑动对照。三张 WebP 与 public/pv-review/r2/art.json 哈希核对后供按需加载。解码失败时该镜退回原剪辑。货轮和旅客仍在背景层，待拆分。未进入默认剪辑或 Lifeline。

[英文](https://mastercook777.github.io/skyfront/campaign-pv-studio.html?lang=en) · [中文](https://mastercook777.github.io/skyfront/campaign-pv-studio.html) · [Title 联调](https://mastercook777.github.io/skyfront/?preview=lifeline-pv&lang=en) · [文件登记](https://mastercook777.github.io/skyfront/campaign-pv-intake.json)。Studio 可加 `shot=03`，按全片秒数导入本地字幕数组，每条含 start、end、text、track（旁白 0、Rose 1、年轻 Ash 2）。音频使用从零点起的完整分轨，图片按本镜全幅透明层预览。还原或刷新丢弃试换。仅联调写入 skyfront.campaign.lifeline-pv.v1，工作台可单独重置。恢复使用 pv.version 和 pv.shot，beat 仅给旧图表。播放中失焦停画停声。

`scripts/sync-campaign-pv.mjs` 同时派生中英阅读数据与 src/pv/cut.json，edit.ts 为两种语言分别排句。片长随导演稿更改，中文按幕伸缩预排点，录音到位后按表演调整句点。不要给音频变速。registry.ts 记录构图、动作、出血、光位与替代路径。预构建末尾 pv-intake.mjs 按运行文件生成哈希，代码换行统一 LF。原画按 1920×1080 加出血送审。正式文件仍经 art/README.md 逐件签收。

- CG01–10、12 用引擎重构。城市和群众为程序景，港口、机场保留空间配准，近景材质与人群表演待原画。地图是示意，未定疆界留空。
- 19／20 的掌心原点、横握轴和关节共享 service.ts 的 hand，切点镜头 (-0.82,-1.24,6.77) 指向 (0.1,0.46,0)，垂直 43°。救援抬梁、军用握持均为近摄候选。AIR、SHIP、ESCORT、RESCUE 待设计签收。21 用现役变形，23 配 R7，26 保留 072 图形。
- CG13 暂用戴盔同伴与 Ash 的双人机库合成，CG14 采用两姿切换，CG15 用手绘盔层上移和已有座舱切镜。待补倚栏、无盔、笑容、转头、双手拿盔和扣盔的独立关键姿态。无新嘴形。
- R2 原创配乐和本地拟音按幕加载，详见 [声音记录](../audio-credits.md)。第一幕旁白已选定，后续六幕仍待录制与听审。英文第五幕及通讯仍需真人试读定长，日期与战名保留候选。

## 责任与节奏

制作人和创作组把关叙事、时代、英文表演稿、2D 原画、机械概念、旁白声线和音乐。Codex 负责原画技术处理、程序建模、地图、镜头、声音集成、Studio、性能与上线验收。内部先完成 03、07、09→10，交付仍为七幕连续候选。序幕独立于启动 OP，现有 OP 和 Replay OP 不变。下列优先级表示创作投入，非完成度。资产 ID 表示需求，不能据此宣称文件已获准或已经存在。

## 原画登记

| ID | 资产 | 优先级 | 分层与验收重点 |
|---|---|---|---|
| CG01 | 民航舷窗与云海 | A | 窗框、玻璃反光、机翼、远云。座位视线固定，保留第二时代复用所需的窗口遮罩。 |
| CG02 | 东方矿业基地 | B | 近景岩壁、轨道与列车、工业机甲、矿区和山影。轨距、机体与人员比例统一。 |
| CG03 | 西方航空工业工厂 | B | 前景梁架、机械臂、发动机、厂房、焊光。吊装点有承重关系。 |
| CG04 | 内海自由港全景 | S | 前吊机、中桥与船、城区、海面、天际。留横移余量和 12 的局部裁切空间。 |
| CG05 | 自由港街道仰视 | A | 行人、两侧建筑遮挡、天空通道。对照运输机实际航迹校验仰角。 |
| CG06 | 共同体首都 | A | 海滨天际、议会与前景人群。银蓝、白、秩序感，不挂 072 部队徽章。 |
| CG07 | 协约工业城市 | A | 山脉、工业街区、代表会场。石墨、沙色、赭红，保持庄重。 |
| CG08 | 停航的机场 | A | 窗框、旅客、屏幕空底、跑道、塔台。取消信息由程序排版。 |
| CG09 | 封锁中的外海 | A | 港口前缘、货轮、军舰远影、浪与云，控制雾中距离。 |
| CG10 | 内海夜间闪光 | S | 楼顶、窗户反射遮罩、海面、天际分离。闪光短而克制，留延迟声。 |
| CG11 | 民用机甲救援 | S | 先锁 20 的摄影机，按掌心、指节、握持轴配准 19 末帧。人群、钢梁、手部独立。 |
| CG12 | 战后的机场 | S | 复用 CG08 的透视、塔台和窗格锚点，损毁与残骸重新作画。 |
| CG13 | 机库里的朋友 | S | 两人各自独立，半身或完整姿态按场景设计，保留栏杆、头盔、整备班与背景机体。 |
| CG14 | Rose 在舰桥 | S | 灰粉舰桥制服、终端、舷窗、表情分层。转头需对应姿态，不能剪切或扭曲单张脸。 |
| CG15 | Ash 拿起头盔 | S | 核对头盔、服装、手部遮挡和徽章，拿起与戴上的姿势分开验收，28 可接现有获准座舱镜头。 |

## 技术资产登记

| ID | 项目 | 类型 | 生产要点 |
|---|---|---|---|
| SKY | 天空、云海与尾迹 | 复用扩展 | 继承已发布天空技术，保留空间纵深、曝光余量和太阳方向，03 与 16 共用摄影机记录。 |
| AIR | 民用运输机 | 新设计 | 原创大型民用机，先确定机身容积、机翼、发动机、货舱及起落架关系。保留后续护航与机场用途。 |
| SHIP | 远行者号 | 新设计 | 先定尺度与舰种，再核对机库、弹射轴、舰桥视野和 R7 编队比例。外观未定稿。 |
| RESCUE | 救援工业机甲 | 新概念 | 服务 CG11，先定工具手与承力结构，按需制作局部参考模型，不要求无用的完整可战斗机体。 |
| ESCORT | 伴飞机 | 待选型 | 必须适合当时年代，避免明显阵营归责，保留既有批准涂装。 |
| RIG | 军用机甲与 Vanguard | 复用核对 | 复用批准机体、变形、硬点、尾焰与动作。救援匹配镜前检查机械手在近摄下的可用程度。 |
| R7 | 量产僚机 | 复用 | 以现有模型和涂装做舰体尺度参照，错开巡航层级。 |
| FIELD | 战场布景 | 复用扩展 | 复用实际机体动作和战场效果，按镜头布置，避免直接录入对战 HUD。 |
| BAY | 机库特写 | 复用扩展 | 沿用机库空间逻辑，支承、接地、整备净空与灯光可解释。 |
| EMBLEM | 072 翼羽徽章 | 复用 | 沿用 src/faction-insignia.ts 与获准原画。番号独立，不能当国徽。 |
| MAP | 大陆、海峡与航线 | 新制作 | 地貌、疆域、港口、文字、航路、断线、推镜分层，使用统一坐标与可重播关键帧。 |
| REDSPAN | 红桥局部战术图 | 对接任务 | 按 lifeline-map.ts 与实际关卡核对西侧车队、桥塔、目标设施。用示意转场，避免锁死未确定的大陆坐标。 |
| COCKPIT | 戴盔及出击交接 | 复用核对 | 检查当前 LiveSortie 首帧和放行节奏，避免重复放行、任务标题与弹射。 |
| TYPE | 纪年与任务字版 | 新排版 | 文字独立可改、取自本地化表。年份、英文战名保留候选状态。 |
| SFX | 环境与转场声音 | 混音 | 声音桥覆盖风、引擎、港口、液压、海面远响与座舱。只用可分发素材，登记许可。 |

## 制作与审阅

1. 画面采用 16:9，建议以 1920×1080 为合成基准。按实际最大推镜和位移计算源画尺寸与出血，补齐前景遮挡后的区域。保留无字母版、独立透明层、场景合成预览、焦点、遮罩、前后关系和关键帧。运行时按设备预算导出 WebP 等派生件，明暗背景查白边、穿帮及裁切。运动依赖透视、实体结构与关节，避免整画平移冒充表演。
2. 先以 CG04／12 确定环境质感，CG13／14 确定人物表现。CG08 和 CG12 共用机位。机械组并行确认 AIR、SHIP、RESCUE。依照现有原创程序建模方式，保留正侧视、尺度对照和实际机位测试。概念稿、临时布局与批准源分开，禁止覆盖已有资产或把整板裁进游戏。
3. 地图参考 [战前政治图](../narrative/assets/world-map-prewar-v01.webp) 与 [WORLD](../narrative/WORLD.md)。浅浮雕地形、深蓝海洋、银蓝共同体、赭红协约、青绿自由港。未划定区域保持未定，不新增旗帜和既定边境。03→16、14→22、19→20 做成对叠图和连续播放核验。
4. 成熟 Ash 英文旁白选用 **B2 · 清朗内敛**，以复试第六、七幕原声作对照。第一幕沿用制作人偏好的 B2-B 开场，[第一幕三版对听](https://mastercook777.github.io/skyfront/voice-lab/?version=P04-R6-ASH-FLIGHT)。制作人选用 R6 B「轻声向往」。A 声线漂移，不用作参考。后续表演以 B 的五句干声为准，在 “far” 上稍作延展，保留成年 Ash 的音色。开场先收住情绪，让回忆慢慢浮现。保留完整语意单元的连续表演，停顿只调留白。跨句剪辑要检查声线、气息与情绪是否连续。首轮 B（B0）仅作节奏参考。成熟 Ash 要能听出这几年对气息、共鸣、咬字和句尾的改变，同时认得出原来的少年。首句 boy 后听到自然留白（约一秒），再接 I believed。先做英文试读再锁时间。多年后的 Ash 平静、怀念，对年轻时的信念保有温度。年轻 Ash 音色同源、呼吸明亮利落，Rose 专业清晰。制作端分角色和时代建 ID，片内旁白匿名。072 按 zero seven two、AF 逐字母读。旁白、无线电、配乐、环境声独立分轨，保留干声，试听整段交接。字幕随语言独立分句，静音可读。无批准录音时可用排版完整的字幕版审阅，明确待补录，不能以其他声线替代。
5. 对每项记录 ID、关联镜号、版本、来源与许可、基准图或声线、负责人、文件路径与哈希、尺寸或时长、接受状态、验收证据和已知问题。新图、声音和音乐按现有登记流程逐件审批。先看真实手机与 PC 画面，再做风格验收。记录候选与认可之间的差异。
6. 更新中文导演稿、英文表演稿或本表后在仓库根运行 `node scripts/sync-campaign-pv.mjs`，提交生成的阅读数据。执行 `node scripts/sync-campaign-pv.mjs --check` 核验镜号、时码和交叉引用。研发页变更日志只写真实动作，记录版本、入口、证据、遗留、下一步，区别于剧情母稿。
