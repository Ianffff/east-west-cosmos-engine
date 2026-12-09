# 「乾坤星穹」V5.2「一生波段（0–85 岁全景波形与任意年份钻取）」设计与工程规范

- **日期**：2026-12-09
- **范围**：V5.2 阶段二完整落地（同源共享内核 + 86 年宏观测算引擎 + 宏观/微观双向防穿帮校准 + 极简/专业双轨交互波形 UI + 2190 极端年份边界放宽）
- **核心约束**：不破坏 V5.0/V5.1 既有引擎逻辑与 675 项回归测试；保持 `build.sourcemap: false` 与第三方 MIT 署名完整；仅提交本地与打包 EdgeOne ZIP，待三方交叉复验后再推送上线。

---

## 1. 产品定位与双模式信息架构

在第三幕（`#act-3`「今年关键期 / 时空流转」）顶部新增 **「一生波段（0–85 岁全景波形）」** 模块，与下方微观「年度关键期（5 窗口）」形成 **宏观 86 年 ↔ 微观 1 年** 的双向联动：

1. **极简模式（默认面向普通朋友）**：
   - 展示纯净 0–85 岁平滑渐变波形（纵轴不标 `0/100` 绝对数字刻度，底部横轴标示周岁与公元年份）。
   - 自动高亮 **2–3 个「黄金上升大波段」**（青瓷玉 `#58b99e`）与 **1–2 个「重要转折校准期」**（暖琥珀 `#de9652`），并在横轴以可点选快捷胶囊呈现。
   - 若用户当前年份落于 `[birthYear, birthYear + 85]`，在当前周岁处渲染发光锚点与「你现在在这里」标签；若已超出 85 岁（如 `1900` 生年）或尚未出生（如 `2090` 生年），隐藏当前锚点并自动聚焦关键参考年（35 岁或出生首年）。
   - 选中任意年份 `Y` 后，波形下方浮现该年大白话年评卡（带三态标签 `🟢 顺风上升期` / `🟡 破局攻坚期` / `🟠 蓄力校准期`、一句白话总评、年龄段适龄语境建议，零术数黑话、零「死」字、零宿命恐吓词），同时自动联动下方微观 5 窗口切换至 `Y` 年，并提供一键 **「↺ 回到今年」** 恢复按钮。

2. **专业模式（面向命理与占星深度用户）**：
   - 在同一 0–85 岁波形基础上叠加：
     - 顶部 **8–9 步十年八字大运干支色带**（按喜忌着青瓷/鎏金/暖琥珀色，带起止周岁与干支）及交脱运垂直虚线；
     - 下沿 **紫微十年大限宫干色轨**；
     - 关键转折年份的 **精确事件图钉**（`岁运并临`、`天克地冲`、`天合地合`、`三刑`、`三合/三会`、`双禄交流`、`双忌叠冲`、`禄忌交战`、`土星回归`、`木星回归`、`天王对分`、`三王星精合四轴`）；
     - 选中年份详评卡同时展示三维分解得分（主骨八字 60% / 辅骨紫微 25% / 天文长周期 15%）、大运/流年/大限干支与精确事件明细。

---

## 2. 引擎架构与性能设计（目标 `15–30ms`，硬限 `< 100ms`）

### 2.1 共享同源核心：`src/engine/easternPeriodCore.ts`
从 `rhythmV3Engine.ts` 抽取并复用的零漂移共享原语：
- `STEM_ELEMENT` / `BRANCH_ELEMENT` / `STEMS` / `BRANCHES`
- `climateAffinity(balance: BalanceNeedProfile, element: WuXing): number`
- `computeDaXianPalaceQuality(ziweiChart: ZiWeiChartV35, activeDaXian: ZiWeiDaXianCycle | null, daxianSiHua?: ZiWeiSiHuaHit[]): number`
- `getAnnualGanZhiForBaziYear(baziYear: number): { stem: string; branch: string; ganZhi: string }`
- 经典干支关系表（天干五合、天干相克、地支六冲、地支六合、三合局、三会方局、完整三刑）。

### 2.2 86 年宏观测算引擎：`src/engine/lifelongCurveEngine.ts`
- **零重复排盘**：直接复用 `layer2.bazi`（含 10 步 `dayun.cycles`）、`layer2.balanceNeed`、`ziweiChart`（含 12 步 `daxianCycles`）及 `layer1.geocentric`，86 年内严禁调用 `computeBaZiAndQuantification`。
- **西洋 5 颗慢行星真实星历扫描**：仅针对 `Jupiter / Saturn / Uranus / Neptune / Pluto`，在 86 年跨度内每年取 4 个季度采样点（`02-15 / 05-15 / 08-15 / 11-15`，共 `86 × 4 × 5 = 1,720` 次 `getApparentGeocentricLongitudeDeg`），配合角距过零检测 + 8 步二分定位精确相位与容许度，杜绝伪正弦波。
- **三维加权与 S 型合成**：
  - 主骨八字 `baziRaw ∈ [-30, +30]`（大运 `× 15` + 流年 `× 10` + 年度拐点 `baziEventScore ∈ [-11, +9]`，含未起运童限 `× 0.45`、换运年过渡混合与骤变修正、特殊格局破格放大 `× 1.45` / 假从 `× 1.25`、`dialecticTension` 累积）；
  - 辅骨紫微 `ziweiRaw ∈ [-12.5, +12.5]`（大限基座 `computeDaXianPalaceQuality * 1.35` + 流年四化与大限四化入/冲命官财夫疾叠宫加减）；
  - 天文长周期 `astroRaw ∈ [-7.5, +7.5]`（土星回归/冲刑、木星回归/合拱日 MC、天王对分、三王星精确相位四轴与日月）；
  - S 型平滑合成：`score = Math.round(clamp(60 + 32 * Math.tanh((baziRaw + ziweiRaw + astroRaw) / 24), 28, 92))`；
  - 三态定性：`opportunity`（`score >= 66 && dialecticTension < 8 && !hasSevereBreakerHit`）、`caution`（`score <= 52 || (hasSevereBreakerHit && score < 58)`）、`breakthrough`（其余及高势能伴高张力/破格撞击）。
- **波段提取**：自动归并连续高分/低谷年生成 `2–3` 段 `goldenBands` 与 `1–2` 段 `turningBands`；对波动平稳盘启用相对百分位（Top 20% / Bottom 18%）兜底，保证任何命盘都有清晰可读的高光波段。

### 2.3 点击钻取与宏观/微观防穿帮校准
- 点击任意年份 `Y` 时，微观年度详评锚定：
  - `Y === birthYear`：自动走 `transitMode = 'birth_year'`（不落 `pre_birth`）；
  - `Y !== birthYear`：`startUtc = ${Y}-01-01T00:00:00.000Z`、`endUtc = ${Y}-12-31T23:59:59.000Z`、`referenceUtcIso = ${Y}-06-15T00:00:00.000Z`。
- `reconcileMacroYearWithMicroWindows(node, windows)`：
  - 宏观 `opportunity` 而微观 `nCau >= 4` 或 `(nOpp === 0 && nCau >= 3)` → 展示定性校准为 `breakthrough`（`score >= 60`）或 `caution`（`score < 60`），附同源口径说明；
  - 宏观 `caution` 而微观 `nOpp >= 3 && nCau === 0` → 抬升展示定性为 `breakthrough`，附说明。

---

## 3. 类型扩展与极端边界兼容
- `types/cosmos.schema.ts` 新增 `LifelongStance`、`LifelongMilestoneKind`、`LifelongMilestoneTag`、`LifelongYearNode`、`LifelongDaYunBand`、`LifelongDaXianBand`、`LifelongBandHighlight`、`LifelongCurvePayloadV52`、`LifelongReconciliationResult`（100% 向后兼容）。
- 出生输入仍守 `1900–2100`，观测/推演上限放宽至 `2199-12-31`（`RhythmTimelineSection.tsx` 日期框与 `cosmosClient.ts`），确保 `2090` 生年钻取 `2101–2175` 零报错。
- 适龄语境分级：`0–11 岁` 幼童照护、`12–16 岁` 学业成长、`>= 17 岁` 成人语境；极简全部文案经 `scrubTabooWordsForSimple` 清零「死」字与宿命禁用词。

---

## 4. TDD 验收矩阵（`tests/v52LifelongCurve.spec.ts`）
- **T1**：`1988-07-15 14:30` 北京男女镜像分化（86 年得分 Pearson `r < 0.35`）+ 土星回归（~28–30 / ~57–60 岁）与天王对分（~41–44 岁）精准命中；
- **T2**：`1998-06-15 11:30` 北京女（从势格）破格水金大运显著下挫（相对顺势峰值落差 `>= 18` 分）；
- **T3**：`1978-06-13 11:30` 北京男（炎上专旺格）遇水官杀大运形成明确低谷；
- **T4**：`1991-09-24 17:30` 北京女（假从财格）`辛丑` 大运进入高分黄金波段、逆势大运回落并带双轨转折标记；
- **T5**：任意过去/未来年钻取（含 `Y === birthYear` 自动 `birth_year`）与 `reconcileMacroYearWithMicroWindows` 宏观/微观零穿帮；
- **T6**：新生儿（`2026-12-07`）分龄语境零成人职场词、`1900` 超 85 岁隐去当前锚点默认聚焦 35 岁、`2090` 钻取 `2175` 零报错、86 年耗时 `< 100ms`、极简全链路零禁用词与零「死」字。
