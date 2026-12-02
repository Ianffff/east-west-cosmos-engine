# 个人宇宙全息时空引擎（East-West Cosmos Engine）— PROJECT_SPEC (SSOT v1.0)

> **单一事实来源（SSOT）**：本文档与 [`types/cosmos.schema.ts`](types/cosmos.schema.ts) 共同构成项目最高技术规范，由 **Agent 1（总控架构师）** 维护。未经 Agent 1 审批的 RFC，禁止任何 Agent 私自增改 Schema 字段或放宽门控标准。

---

## 1. 三层不可动摇隔离架构

| 层级 | Schema 载体 | 知识性质与严谨边界 | 负责 Agent |
| :--- | :--- | :--- | :--- |
| **Layer 1 · 物理实证层** | `PhysicalAstroPayload` | 100% 现代天文学与历法物理事实（VSOP87/JPL、UTC、历史 DST、真太阳时、地平坐标、视黄经速度）。严禁夹带五行、吉凶或玄学字段 | Agent 2 |
| **Layer 2 · 双语符号层** | `MetaphysicsFusionPayload` | 东西方数千年文明时空编码（八字、四层五行量化、调候喜忌、节气/八卦/黄道同源刻度、整宫制、七政四余、庙旺落陷、三元九运/木土大合时代层） | Agent 3 |
| **Layer 3 · 个人宇宙观层** | `PersonalCosmologyPayload` | 启发式节奏建议与自我觉察提示（强制携带 `[物理观测]` / `[符号隐喻]` / `[行动参考]` 来源标签；严禁宿命论、恐吓、医疗或投资建议） | Agent 4 & 5 |

---

## 2. 多 Agent 团队配置与当前执行编制

| Agent | 职责模块 | 分配载体 | 启动阶段 |
| :--- | :--- | :--- | :--- |
| **Agent 1 · 总控架构师** | `PROJECT_SPEC.md`、`types/cosmos.schema.ts`、Gate 0–3 裁决 | 主控会话（Antigravity） | 全程 |
| **Agent 2 · 天文历法工程师** | `src/engine/time.ts`、`src/engine/ephemeris.ts`、`src/engine/transits.ts` | Orca Worker（`codex`） | 第一阶段 |
| **Agent 3 · 东方数术与映射工程师** | `src/engine/bazi.ts`、`src/engine/fusionRules.ts`、`src/data/knowledgeDict.json` | Orca Worker（`antigravity`） | 第一阶段 |
| **Agent 6 · 独立审计与验证官** | `tests/goldenCases.json`、`tests/*.spec.ts`、`AUDIT_REPORT.md`（一票否决权） | Orca Worker（`codex` / 跨模块独立审计） | 第一阶段 |
| **Agent 4 · 宇宙视觉与交互工程师** | 三幕剧页面、`src/components/Compass/*`、`ResonanceRadar/*`、`Timeline/*` | Orca Worker（`antigravity`） | 第二阶段（Gate 1 PASS 后） |
| **Agent 5 · 宇宙观内容与交叉引擎专家** | `src/engine/advisorMatrix.ts`、`src/prompts/cosmology.md` | Orca Worker（待 Gate 1 PASS 后派发） | 第二阶段（Gate 1 PASS 后） |

---

## 3. 核心坐标系、单位与数值契约

1. **时间规范**：
   - 所有星历、逆行、换座、相位时刻统一使用 **ISO 8601 UTC**（例如 `2026-03-20T14:46:00.000Z`）。
   - **真太阳时（`trueSolarTime`）严格仅用于八字排盘（时柱及跨日判断）**；星历、太阳黄经、节气交接严禁使用真太阳时。
   - **真太阳时定义**：以 UTC 时刻为锚点，地方平太阳时 = `UTC + longitudeDeg * 4 分钟`（完全独立于政治时区与夏令时），真太阳时 = 地方平太阳时 + 均时差（Equation of Time，正值表示真太阳快于平太阳）。
   - **历史夏令时（DST）**：通过 `geo-tz` 反查出生地 IANA 时区，再用 `luxon` 按历史规则解析本地民用时间并自动扣除历史夏令时（重点覆盖中国 1986–1991 年夏季夏令时及全球历史 DST）。
2. **角度与方位规范**：
   - 所有黄经（Ecliptic Longitude）、方位角（Azimuth）、恒星时（LST）均归一化至 **`[0, 360)`**。
   - 方位角采用现代天文/地理标准：`0° = 正北，90° = 正东，180° = 正南，270° = 正西`。
   - 跨 `360° / 0°` 边界求角差/角速度必须使用模运算：`((lon2 - lon1 + 540) % 360) - 180`。
   - 行星逆行与换座必须基于**地心回归黄道视经度**（`astronomy-engine` 的 `GeoVector(..., true)` -> `Ecliptic`），严禁使用日心坐标（`HelioVector`）。
3. **东西方黄道同源锚点（100% 物理重合）**：
   - `0°`：春分 / 卯 / 震卦（正东） / 白羊座 0°
   - `90°`：夏至 / 午 / 离卦（正南） / 巨蟹座 0°
   - `180°`：秋分 / 酉 / 兑卦（正西） / 天秤座 0°
   - `270°`：冬至 / 子 / 坎卦（正北） / 摩羯座 0°
4. **必须严守的四条领域红线**：
   - **红线 1（刻度同源，元素互补）**：严禁把西方四元素（火土风水）与东方五行（木火土金水）画等号，例如白羊座不得写成木属性。
   - **红线 2（三王星不入五行）**：天王星、海王星、冥王星归入 `macroEraContext.outerPlanetsEraLayer`，严禁赋五行或计入八字占比。
   - **红线 3（星宿岁差漂移）**：不得将二十八星宿静态写死在节气环上，必须消费 Agent 2 提供的动态岁差偏移角。
   - **红线 4（破除“缺啥补啥”）**：`resonanceWeight`（敏感度权重）与 `balanceNeed`（调候与扶抑喜忌）必须完全拆离；盛夏午月火炎土燥极缺木之局，严禁推荐补木。

---

## 4. 模块导出契约（Gate 0 冻结）

为保证 Agent 2、Agent 3、Agent 6 无缝并行开发与测试，以下导出路径与签名在 Gate 0 即刻冻结（类型详见 `types/cosmos.schema.ts`）：

### Agent 2 交付模块
- `src/engine/time.ts`
  - `resolveBirthTime(input: BirthInput): TimeResolution`
  - `calculateEquationOfTimeMinutes(dateUtc: Date): number`
  - `calculateTrueSolarTime(utcDate: Date, longitudeDeg: number, civilLocalIso: string, actualOffsetMinutes: number): TrueSolarTime`
- `src/engine/ephemeris.ts`
  - `normalizeAngleDeg(deg: number): number`
  - `computeSignedLongitudeDeltaDeg(lon1Deg: number, lon2Deg: number): number`
  - `computeBirthEphemeris(input: BirthInput, time?: TimeResolution): BirthEphemerisSnapshot`
- `src/engine/transits.ts`
  - `computeTransits(natal: BirthEphemerisSnapshot, range: TransitQueryRange): TransitBundle`
  - `computePhysicalAstroPayload(input: BirthInput, range?: TransitQueryRange): PhysicalAstroPayload`

### Agent 3 交付模块
- `src/engine/bazi.ts`
  - `computeBaZiAndQuantification(physical: PhysicalAstroPayload, referenceUtcIso?: string): BaZiQuantificationResult`
- `src/engine/fusionRules.ts`
  - `computeEastWestWheelAlignment(physical: PhysicalAstroPayload, bazi: BaZiChart): EastWestWheelAlignment`
  - `computeMetaphysicsFusionPayload(physical: PhysicalAstroPayload, referenceUtcIso?: string): MetaphysicsFusionPayload`
- `src/data/knowledgeDict.json`
  - 结构化双语知识字典（节气/地支/后天八卦/回归黄道同源表、七政四余表、庙旺落陷表、三元九运与木土大合时代对照表、反伪重合说明）

### Agent 6 交付模块
- `tests/goldenCases.json`（至少 15–20 组极端边界黄金测试用例，含权威基准真值与溯源依据）
- `tests/time.spec.ts`、`tests/ephemeris.spec.ts`、`tests/transits.spec.ts`、`tests/bazi.spec.ts`、`tests/fusionRules.spec.ts`
- `AUDIT_REPORT.md`（Gate 1 裁决 `PASS` / `BLOCKED` + 实测 vs. 基准误差表 + 红线审查清单）

---

## 5. 四阶段质量门控（Quality Gates）

1. **Gate 0（契约与测试集冻结）**：`types/cosmos.schema.ts` 与 `PROJECT_SPEC.md` 经 Agent 2/3 确认无阻塞 RFC；Agent 6 独立交付 15–20 组可溯源黄金边界用例。
2. **Gate 1（双核硬核精度验收 — Agent 6 一票否决权）**：
   - 行星地心视黄经误差 **< 1 角分（0.0167°）**；
   - 水逆起止及行星进出星座时刻误差 **< 5 分钟**；
   - 真太阳时、历史 DST 扣除（含 1986–1991 中国夏令时）、晚子时双流派（`setSect(1)`/`setSect(2)`）及四柱八字排盘 **100% 匹配基准**；
   - 四季土月平滑系数与“火炎土燥极缺木不误补木”反例 100% 通过；
   - 物理层零玄学污染、符号层零伪重合。
3. **Gate 2（视觉层与解读层联调验收）**：罗盘五层刻度与坐标同步、60fps 无重叠、三层视觉严格隔离。
4. **Gate 3（红队审计与发布）**：Agent 6 签发最终 `AUDIT_REPORT.md` = `PASS`。
