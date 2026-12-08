# 「乾坤星穹」阶段一设计方案：核心命理与预测引擎精度全面升级（V5.0 内核）

日期：2026-12-08  
范围：5 项 P0 硬错误根治 + 5 大高 ROI 核心抓手（P1 + 关键 P2）+ 最小必要 UI 字段对接（不做阶段二极简重构）  
前置条件：已获老板授权解锁 `src/engine/` 核心引擎层；严格保持 `CONSTRAINTS.md` 既有门禁（零删除既有 `expect` 断言、`floor-guard` 洁净、`redlines.spec.ts` 全绿、52 组黄金用例 `bazi.spec.ts` / `ephemeris.spec.ts` / `transits.spec.ts` 100% 通过）。

---

## 一、架构与类型契约扩展（`types/cosmos.schema.ts`，100% 向后兼容）

1. **Layer 1（`PhysicalAstroPayload` 严格零玄学词）**
   - `NatalAspectTarget` 扩展为 `ClassicalSevenBodyId | 'ASC' | 'MC'`（在 `transits.ts` 计算五星对本命中天 MC 的精确相位）。
   - 新增 `OuterNatalAspectTarget = ClassicalSevenBodyId | 'ASC' | 'MC' | 'DSC' | 'IC'` 与 `OuterTransitAspectEvent`，并在 `TransitBundle` 上以增量可选字段挂载 `outerAspects?: OuterTransitAspectEvent[]`（覆盖天王/海王/冥王星对四轴与七政的精确 0°/90°/120°/180° 相位，步长 5 天 + 二分收敛 `< 1 min`）。
2. **Layer 2（`BalanceNeedProfile` & `BaZiChart`）**
   - 新增 `BaZiSpecialPatternType = 'regular' | 'follow_wealth' | 'follow_power' | 'follow_output' | 'follow_momentum' | 'dominant_one' | 'transform_qi'`。
   - `BalanceNeedProfile` 增量字段：
     - `specialPattern?: { type: BaZiSpecialPatternType; labelCn: string; isQuasiFollow: boolean; confidenceNote: string; dominantElements: WuXing[] }`
     - `rejectedScarceElements?: WuXing[]`（占比偏低且 `scores[el] <= 0`、绝不在 `favorableElements` 中的五行，彻底杜绝 P0-2 穿帮）
     - `tiaoHouReference?: { dayMasterStem: string; monthBranch: string; primaryGods: WuXing[]; noteCn: string }`
     - `earthHumidity?: 'wet' | 'dry' | 'mixed'`
   - `BaZiChart.dayun` 增量字段：`startAgeHours?: number`（对接 `ecUtc8.getYun(genderCode, 2)` 精确到时分）。
   - `BirthInput` 可选实验字段：`southernHemisphereClimateMirror?: boolean`（默认 `false`，兼容所有既有样本）。
3. **Layer 3 / V3.5 / V4（紫微与流转）**
   - `ZiWeiPalaceV35` 增量字段：`borrowedMajorStars?: string[]`、`isBorrowedEmptyPalace?: boolean`、`majorStarBrightness?: Record<string, ZiWeiStarBrightness>`、`auspiciousStars?: string[]`、`maleficStars?: string[]`。
   - `ZiWeiChartV35` 增量字段：`sihuaSchool?: 'quanshu' | 'zhongzhou'`、`isClockwiseDaXian?: boolean`、`daxianCycles?: ZiWeiDaXianCycle[]`、`lateZiAdvanced?: boolean`、`lunarYearGanZhi?: string`。
   - `ZiWeiTransitOverlayV35` 增量字段：`activeDaXian?: ZiWeiDaXianCycle | null`、`daxianSiHua?: ZiWeiSiHuaHit[]`、`stackedResonances?: ZiWeiStackedResonance[]`、`ziweiLunarYearGanZhi?: string`。
   - `RhythmWindowV3` 增量字段：`outerTriggerPlanet?: OuterPlanetId`、`easternDriverSummary?: string`、`polarityReconciled?: boolean`。

---

## 二、5 项 P0 根治设计

### P0-1 特殊格局前置分流引擎（`src/engine/bazi.ts`）
- **`supportRatio` 修正**：剔除日干自身基础分，结合四支通根系数（本气 1.0 / 中气 0.45 / 余气 0.20 × 柱位贴近度 × 逢冲减半）与“印多为病（如厚土埋金）”折扣，得出真实生扶比。
- **从格 / 假从格**：`supportRatio < 0.16` 且地支无日主本气根、无强印贴身生扶时进入从格分支；按财/官杀/食伤中主导力量细分从财 / 从杀 / 从儿 / 从势，反转喜忌为顺旺势取喜（且跳过常规炎燥/寒湿的强制扶抑覆盖）；若存在透干比劫或遥支中余气微根，标记 `isQuasiFollow: true` 并输出双轨置信度提示。
  - `1998-06-15 11:30` 北京 女（`戊寅 戊午 癸巳 戊午`）→ 真从势/从财官格，喜火土（兼木），忌水金。
  - `1991-09-24 17:30` 北京 女（`辛未 丁酉 丁酉 己酉`）→ 假从财格（双轨置信度提示），主轨喜金土，忌木火。
- **专旺格**：`supportRatio > 0.78` 且地支成三会/三合或同气 ≥ 3 支、无透干强官杀逆克时进入专旺格，喜比印食伤泄秀，大忌官杀犯旺。
- **化气格**：日干与月/时干五合且月令助化、无强克破化且日主无强本气根时进入化气分支。

### P0-2 逻辑护栏文案防穿帮（`src/engine/bazi.ts` + `BalanceNeedPanel.tsx`）
- `bazi.ts` 显式输出 `rejectedScarceElements`（严格过滤 `!favorableElements.includes(el) && scores[el] <= 0`）。
- `antiNaiveDeficiencyTriggered = rejectedScarceElements.length > 0`。
- `BalanceNeedPanel.tsx` 仅针对 `rejectedScarceElements[0]` 渲染护栏文案，并按实际气候/格局动态说明原因，永不出现“拒绝 X、转而推荐包含 X”的自相矛盾。

### P0-3 紫微斗数东八区定朔 + 独立晚子时进次日（`src/engine/ziweiEngine.ts`）
- 基于 `time.utcIso` 折算东八区（UTC+8）获取农历年月日、闰月与正月初一换岁年干支；时辰取当地真太阳时 `time.trueSolarTime.hour`。
- 紫微晚子时（23:00–23:59）独立进次日，且通过日期对比防跨时区重复进位：`advanceLateZi = tst.hour >= 23 && compareYmd(utc8Date, tstDate) <= 0`。
  - `2024-02-09 23:30` 伦敦 男（UTC+8 已为 `2024-02-10 07:30`）→ **农历甲辰年正月初一 子时**（绝不误排腊月三十，也绝不重复进位到初二）。
  - `1995-05-20 23:25` 北京（即便八字 `ziHourSect=2`）→ **农历乙亥年四月廿二 子时**。

### P0-4 东西方双引擎联合驱动年度曲线与 5 大窗口（`src/engine/rhythmV3Engine.ts`）
- **清除伪正弦噪声**：删除 `Math.sin(d * 0.06) * 3.5 + Math.cos(d * 0.13) * 2`，改为基于当月节气区间内「八字大运×流年×流月喜忌与刑冲合害」+「紫微大限×流年×流月四化叠宫」的真实东方日基线（节气边界平滑过渡）。
- **双引擎候选与评分**：候选窗口合并西方五星行运（含 MC）+ 三王星精确行运 + 东方高能岁运冲合/叠宫节点；所有候选评分纳入当刻大运喜忌、八字互动与紫微叠宫强度。
- **仲裁后定性**：先运行完整五脉合参，再由五脉仲裁极性（`catalytic_flow` / `tension_calibration` / `dialectic_turning`）与东方岁运基调联合决定窗口最终 `archetype`、标题与建议，严禁西方单一触发星提前锁死。
- 同生辰男女命（`1988-07-15 14:30` 北京 女 `乙卯` 运 vs 男 `癸亥` 运，紫微大限顺逆相反）在 2027 年的每日曲线、5 大窗口日期/分数/标题/定性将产生清晰且有命理依据的差异。

### P0-5 精确神煞查表（`src/engine/baziDynamicsEngine.ts` + `natalProfileEngine.ts` + `convergenceEngine.ts`）
- 抽取统一纯函数：
  - `resolveTaoHuaBranch(branch)`：`申子辰→酉`、`寅午戌→卯`、`巳酉丑→午`、`亥卯未→子`（以年支/日支查原局他支）。
  - `resolveYiMaBranch(branch)`：`申子辰→寅`、`寅午戌→申`、`巳酉丑→亥`、`亥卯未→巳`（以年支/日支查原局或流月）。
  - `resolveWealthTreasuryStatus(dmElement, pillars, quantification)`：按日主财星五行查对应正宗墓库（木财土→戌、火财金→丑、土财水→辰、金财木→未、水财火→戌），并区分 `no_treasury` / `empty_treasury`（有库无财）/ `sealed_treasury`（财旺入库）/ `opened_treasury`（逢冲开库）。

---

## 三、5 大核心抓手落地细节

1. **抓手 1（八字量化与调候精细化）**：
   - `bazi.ts` 补齐《穷通宝鉴》10×12 调候表、湿土（辰丑）vs 燥土（未戌）区分、天干五合（含邻柱/得令化气判断）、地支三会方局、多冲叠加（基于真实支数而非 `Set` 去重）与 `ecUtc8.getYun(genderCode, 2)` 精确起运；`natalProfileEngine.ts` 与 `baziDynamicsEngine.ts` 正名建禄格 / 阳刃格（月刃格）/ 月劫格。
2. **抓手 2（打破讨好型八维画像 + 男女分论）**：
   - 格局校验天干透出 + 月令/紧贴作用，禁止用藏干余气凑假格；
   - 八维评分放宽至 `[30, 95]` 区间并深度绑定 `balanceNeed` 喜忌（忌神重/破格/化忌/凶星硬相位下压分数，不再把化忌或凶星落宫当正向加分）；
   - 新增原局真实冲突诊断（伤官见官、枭神夺食、官杀混杂、阳刃逢冲、比劫夺财/财多身弱）+ 西方本命真实相位（日土刑、月冥/月土/月火硬相位、金火/金土硬相位，凶星合相计为张力）；
   - 情感与事业维度显式区分男命（财星/比劫克财）与女命（官杀/伤官见官/官杀混杂）。
3. **抓手 3（紫微核心骨架补全）**：
   - 补全天魁、天钺、禄存、天马、擎羊、陀罗、火星、铃星、地空、地劫 + 14 主星 12 宫庙旺平陷表；
   - 补全十年大限（阳男阴女顺、阴男阳女逆，按五行局起限）与大限四化，实现「本命 × 大限 × 流年」三层叠宫引动；
   - 空宫强制借对宫真实主星（70% 折减，保留 `majorStars` 总数 14 兼容既有测试，同时在 `borrowedMajorStars` 与 `mingMajorStars`/`shenMajorStars` 输出真实借星名）；
   - 标明通行《全书》四化流派，紫微流年按正月初一换岁与八字立春区分传参。
4. **抓手 4（占星外行星 + MC + 去假连线）**：
   - `transits.ts` 补齐 `MC` 与 `outerAspects`（天海冥精确相位）；
   - `lifeFireEngine.ts` 移除 `< 4` 条相位时伪造假连线的回退循环。
5. **抓手 5（五脉合参去伪同频 + 禄忌辩证）**：
   - 紫微收紧为高置信核心信号投票（叠宫引动 + 核心禄忌/命官财夫权科），不再单月 11 票铺地毯；
   - 玄空跨界票仅对命卦宫/中宫/高分旺宫或岁破五黄二黑煞宫触发，恢复 3 脉+ 同频稀缺性；
   - 修复 `bestByChannel` 吞票：每频道每领域同时追踪最强顺流与最强张力票，同宫「化禄+化忌」双票共存并正面输出 `dialectic_turning`（禄忌交战/吉凶参半）；
   - `baziDynamicsEngine.ts` 与 `convergenceEngine.ts` 全部干合/六合/三合/三会/七杀/劫财极性挂钩 `balanceNeed`，十神组合扫描四柱全干支，补齐 `寅巳申` / `丑戌未` 完整三刑校验。

---

## 四、TDD 黄金验证计划（先红后绿）

新增 `tests/v50CoreEngineUpgrade.spec.ts` 覆盖全部 5 项 P0 与 5 大核心抓手，确认首次运行 RED 失败后再逐模块实现转绿，最终跑通：
- `npm run check:task`（`tsc --noEmit` + `floor-guard` + 全部 27 套 Vitest + `vite build`）
- `npm audit --omit=dev`
- 生成并校验 EdgeOne Pages 发布包（含 SHA-256），不直接推送线上，先汇报验收证据等待确认。
