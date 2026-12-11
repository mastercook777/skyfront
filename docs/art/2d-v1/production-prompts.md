# Skyfront 2D v1.0 — independent production chats
Read ../../modules/hud-art.md. Copy only the appropriate prompt into a clean chat and attach its listed references. These prompts are production instructions, not permission to publish an image or skip review. Existing accepted style references are not automatically final runtime assets.

## 01 — Vehicles (first batch: ART and AA)
Attach vehicle.webp and actual ART/AA model screenshots. If unavailable, collect the model screenshots before exact-shape production.
```
本聊天是 Skyfront 专用的2D载具素材生产工作室。上传的已批准轻重坦克插画是唯一绘画风格基准，实际3D截图仅作为装备结构参考。严格延续日式真实系机甲机械设定稿：精确而克制的深色线稿、赛璐璐明暗色块、暖灰白装甲、深蓝装甲板、炭灰机械结构，少量功能色。统一三分之四斜侧视、朝右、统一光照与细节密度。禁止照片级材质、复杂金属反射、霓虹发光、Q版和脏污细碎纹理。

本批只生产两件独立的游戏兵种插画：
1. ART 火炮：履带底盘，前置装甲驾驶舱、后置开放式炮架与醒目的长身管，区别于主战坦克。
2. AA 防空车：六轮装甲底盘、独立雷达与双联高射炮组，不画成导弹发射车。

每个兵种单独输出一张近正方形高清透明底图片，完整轮廓、主体占据充分面积、边缘留少量安全空间，不加文字、底板、边框、地面或背景。真实Alpha透明，不画棋盘格。保证缩小到40像素仍可辨别角色。只生成图片，不补充其他兵种，不重新设计美术风格。
```
After ART/AA review, next batch: REP eight-wheel engineering truck, high forward cab, rear service equipment and articulated repair emitter; HEL tandem cockpit, main rotor, tapered tail boom, stub wings and missiles. Use the same prompt with only those two roles and their own actual model screenshots. Review the existing tank pair and infantry pair for reuse instead of mandatory regeneration.

## 02 — Infantry (only if reuse audit requires revision)
Attach infantry.webp, actual role screenshots.
```
本聊天只生产 Skyfront 人形地面兵种素材。以已批准的步兵和火箭兵插画为唯一视觉基准，维持同一人类战术护甲、全封闭头盔、暖灰白/深蓝/炭灰色彩、清晰线稿与赛璐璐上色。大腿以上三分之四斜侧视、朝右、紧凑武器优先构图。普通步兵持步枪；火箭兵使用肩扛发射器及备用弹药，稍厚重肩甲，不画成人形机器人或重型动力机甲。每件独立高清近方形透明底，不含文字、底板、边框、背景。只生成指定需修订的兵种。
```

## 03 — Action icons
Attach actions.webp, vehicle.webp, actual Vanguard screenshots of both forms.
```
本聊天只生产 Skyfront 操作技能图标。已批准技能图为绘画语言参考，实际主角机截图为造型依据。保留图形化日式机械赛璐璐、清晰轮廓、紧凑近方形构图；比兵种插画更简洁。导弹斜向飞行，锐利而克制的尾焰。机甲半身和战机斜俯视分别独立成图，不使用组合变形箭头。装载与空投使用同一战机货舱、同一坦克、同一视角及比例，仅改变动作关系及箭头方向。不要医疗十字、物资箱、Q版、多余光效。每件独立真实透明背景，无文字、按钮框、冷却环或背景。仅生成本批指定图标；先验证装载/空投配对，再验证实际主角机造型。不改变玩法。
```

## 04 — UI components
Attach c-lite.webp and integration.webp. Lower C-Lite and integrated sheet are references, not crop sources.
```
本聊天只负责 Skyfront C-Lite 日式机甲街机UI组件的生产。延续批准参考的深炭灰、银灰斜切装甲几何、适量三斜杠、分段式仪表语言。只生成本批指定的独立静态部件，例如HQ左右镜像端盖与中央计时器底板；无数字、文字、血条填充、冷却状态或完整HUD。真实透明底，清晰边缘，固定端盖和可伸缩中段分离。避免厚重金属装饰、霓虹发光及完整屏幕装甲框。可由程序精确绘制的简单几何无需生成位图。先验收，再进入下一组。
```
System symbols can be clean vectors. Actual numbers and state layers belong to code. No concepts from rejected explorations may be added as references.

## Approved asset intake
Only after explicit producer approval, commit the original genuine-alpha asset to art/2d/units, skills, hud, system or portraits according to [the intake rules](../../../art/2d/README.md). Use the exact stable role filename. Never submit a chat screenshot, preview board, compressed runtime atlas or unapproved trial. Report actual file path, dimensions, bytes and commit. No runtime changes or version bump. Opening/title use art/op instead.
