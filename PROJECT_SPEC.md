# 个人宇宙全息时空引擎（East-West Cosmos Engine）— PROJECT_SPEC (SSOT v2.0.0)

> **单一事实来源（SSOT）**：本文档、`CONSTRAINTS.md` 与 [`types/cosmos.schema.ts`](types/cosmos.schema.ts) 共同构成项目最高技术规范，由 **Agent 1（总控架构师）** 维护。未经 Agent 1 审批的 RFC，禁止任何 Agent 私自增改 Schema 字段或放宽门控标准。
> **v1.0.x 归档**：Gate 0 / Gate 1 / Gate 2 / Gate 3 全部 `PASS`（463/463 自动化测试 + 96/96 实机零重叠零裁切画面）。
> **v2.0.0 升级基线（基于老板实机体验反馈）**：严格冻结 V1 底层物理与数术计算精度及 463 条回归红线（见 `CONSTRAINTS.md`），围绕「**后台极度严谨精密，前台极简秒懂；去工程术语、增 3D 空间交互、以中西合参收束于人的思考**」推进 7 项产品升级 + 1 处大运展示索引错位 Bug 修复（全流程严格遵循 `TDD`、`frontend-design`、`constraint-driven-development`、`code-review-and-quality`、`verification-before-completion`）。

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
| **Agent 6 · 独立审计与验证官** | `tests/goldenCases.json`、`tests/*.spec.ts`、`docs/internal/AUDIT_REPORT.md`（一票否决权） | Orca Worker（`codex` / 跨模块独立审计） | 第一阶段 |
| **Agent 4 · 宇宙视觉与交互工程师** | 三幕剧页面、`src/components/Compass/*`、`ResonanceRadar/*`、`Timeline/*` | Orca Worker（`antigravity`） | 第二阶段（Gate 1 PASS 后） |
| **Agent 5 · 宇宙观内容与交叉引擎专家** | `src/engine/advisorMatrix.ts`、`src/prompts/cosmology.md` | Orca Worker（待 Gate 1 PASS 后派发） | 第二阶段（Gate 1 PASS 后） |

---

## 3. 核心坐标系、单位与数值契约

1. **时间规范**：
   - 所有星历、逆行、换座、相位时刻统一使用 **ISO 8601 UTC**（例如 `2026-03-20T14:46:00.000Z`）。
   - **真太阳时（`trueSolarTime`）严格仅用于八字排盘（日柱与时柱判断）**；星历、太阳黄经、节气交接严禁使用真太阳时。
   - **真太阳时定义**：以 UTC 时刻为锚点，地方平太阳时 = `UTC + longitudeDeg * 4 分钟`（完全独立于政治时区与夏令时），真太阳时 = 地方平太阳时 + 均时差（Equation of Time，正值表示真太阳快于平太阳）。
   - **历史夏令时（DST）、负 DST 与秒级历史偏移无损序列化（G1-R02）**：通过 `geo-tz` 反查出生地 IANA 时区，严格依据带符号 `SAVE` 的 IANA 历史规则解析民用时间（覆盖中国 1986–1991 正向夏令时、`Australia/Lord_Howe` 半小时夏令时，以及 `Europe/Dublin`、`Africa/Casablanca` 等**负夏令时 `dstOffsetMinutes = -60`**，严禁以英文区名或最小偏移猜测标准时差）。对于 1900 年上海（`+08:05:43`）、1972 年蒙罗维亚（`-00:44:30`）等非整分钟历史 LMT 偏移，`civilLocalIso` **严禁截断秒位**：整分钟偏移按 RFC 3339 输出 `YYYY-MM-DDTHH:mm:ss±HH:mm`，含秒位偏移必须完整输出 ISO 8601 扩展偏移 `YYYY-MM-DDTHH:mm:ss±HH:mm:ss`，并在 `TimeResolution` 同步提供精确整数秒字段 `actualOffsetSeconds`、`standardOffsetSeconds`、`dstOffsetSeconds` 与 `civilWallClockIso`，确保由 `civilLocalIso` 还原的绝对 UTC 与 `utcIso` 零秒漂移。
   - **DST 折返与跳时策略**：不存在的跳时空档（spring-forward gap，如北京 `1991-04-14 02:30`）必须显式报错拒绝；重复民用时刻（fall-back fold，如北京 `1991-09-15 01:30`）默认取较早发生的 UTC（`ambiguousTimePreference = 'earlier'`），并支持通过 `BirthInput.ambiguousTimePreference = 'later'` 显式切换至第二次发生。
2. **角度、参考架与方位规范**：
   - 所有黄经（Ecliptic Longitude）、方位角（Azimuth）、恒星时（LST）均归一化至 **`[0, 360)`**。
   - 方位角采用现代天文/地理标准：`0° = 正北，90° = 正东，180° = 正南，270° = 正西`。
   - 跨 `360° / 0°` 边界求角差/角速度必须使用模运算：`((lon2 - lon1 + 540) % 360) - 180`。
   - **地心坐标**：基于**当历元地心回归视黄道（Apparent Tropical Ecliptic of Date，含光行差与章动）**（`GeoVector(..., true)` 旋转至 ECT）。
   - **日心轨道坐标**：球坐标与笛卡尔坐标 `(xAu, yAu, zAu)` 统一采用**当历元真黄道（True Ecliptic of Date）**参考架，太阳原点固定为 `(0, 0, 0)`。
   - **地平坐标口径**：采用出生地海平面观察者（elevation = 0m）与**几何无折射地平**（`refraction = 'none'`），`isAboveHorizon` 以天体中心几何高度 `>= 0°` 判定（仅供星盘地平线划分，不等同于含大气折射与视半径的目视出没时刻）。
3. **东西方黄道同源锚点与交节月令边界（严防 G1-03 / G1-04 伪重合）**：
   - 四个二分二至物理锚点 100% 重合：
     - `0°`：春分 / 卯正 / 震卦（正东） / 白羊座 0°
     - `90°`：夏至 / 午正 / 离卦（正南） / 巨蟹座 0°
     - `180°`：秋分 / 酉正 / 兑卦（正西） / 天秤座 0°
     - `270°`：冬至 / 子正 / 坎卦（正北） / 摩羯座 0°
   - **黄道 30° 扇区 vs 十二地支交节月令与秒级唯一权威（G1-03 / G1-R03）**：西方回归黄道星座按**中气起算**（如白羊 `0°–30°` 为春分至谷雨），东方子平月令按**十二节切换**（如卯月为惊蛰 `345°` 至清明 `15°`，辰月为清明 `15°` 至立夏 `45°`）。因此**严禁将整段 30° 星座等同于单一地支月**；`sunAlignment.earthlyBranch` 与 `sunAlignment.seasonalWuXing` 必须按活跃交节月令输出。在精确十二节交节前后秒级临界窗口（`sunLon` 距最近 15° 交节边界 `<= 0.02°`，约 ±30 分钟内），若 `astronomy-engine` 太阳黄经与 `lunar-javascript` 八字月柱因 ~2–15 秒跨历法差异出现分歧，**以 `bazi.pillars.month.branch` 作为 Layer 2 活跃交节月令的唯一权威**，同步对齐 `sunAlignment.earthlyBranch`、`seasonalWuXing` 与临界 `solarTermCn`，并在 `dimensionComplementNote` 中透明注明秒级交节边界对齐，严禁同一快照同时报告两个互相矛盾的活跃月令。
   - **热带与南半球方位边界**：南半球罗盘南北翻转属于**传统符号布局惯例**；在南北回归线之间（`|latitude| <= 23.4367°`，如达尔文 `-12.46°`）正午太阳方位随太阳赤纬在正北与正南之间切换，严禁对所有南半球坐标做“正午太阳恒在正北”的普遍物理断言。
   - **四季土月与木土大合口径**：四季土月（辰未戌丑）采用按交节生效的余气平滑权重（土旺衰系数收敛为 `1.25` 并保留当季余气，防止土占比虚高）；木土大合时代切换以地心视黄经精确 `0°` 合相为物理锚点（如 `2020-12-21T18:20Z`）。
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
  - `resolveUtcInstant(utcDateOrIso: Date | string, latitude: number, longitude: number, ianaTimezoneOverride?: string): TimeResolution`（SSOT v1.1.1 新增：直接按明确 UTC 瞬间查内嵌 IANA 2026f 规则输出无歧义民用时间、JD、DST 与真太阳时，供时间滑块与参考场消费，彻底消除折返往返误差与前端自算 JD）
  - `calculateEquationOfTimeMinutes(dateUtc: Date): number`
  - `calculateTrueSolarTime(utcDate: Date, longitudeDeg: number, civilLocalIso: string, actualOffsetMinutes: number): TrueSolarTime`
  - **地理时区反查统一源（G2-03）**：Node 与浏览器统一采用纯 JS `@photostructure/tz-lookup`（零 `fs` 依赖、100% 同源同果），并保留 `ianaTimezoneOverride` 显式覆盖。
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
- `tests/goldenCases.json`（52 组极端边界黄金测试用例，含权威基准真值与溯源依据）
- `tests/time.spec.ts`、`tests/ephemeris.spec.ts`、`tests/transits.spec.ts`、`tests/bazi.spec.ts`、`tests/fusionRules.spec.ts`、`tests/redlines.spec.ts`
- `docs/internal/AUDIT_REPORT.md`（Gate 1 裁决：**`PASS`**，383/383 测试全绿，87,201 IANA + 147 独立星历 + 732 秒级交节样本全通过；Gate 2 & 3 红队审计待执行）

### Agent 5 交付模块（第二阶段 · Layer 3 宇宙观与交叉评分引擎）
- `src/engine/advisorMatrix.ts`
  - `computePersonalCosmology(layer1: PhysicalAstroPayload, layer2: MetaphysicsFusionPayload, referenceUtcIso?: string): PersonalCosmologyPayload`
- `src/engine/snapshot.ts`
  - `buildCosmosSnapshot(input: BirthInput, range?: TransitQueryRange, referenceUtcIso?: string): CosmosSnapshot`（纯函数组装 Layer 1 + Layer 2 + Layer 3）
- `src/prompts/cosmology.md`
  - 结构化个人宇宙能量报告 Prompt 与反宿命论生成模板
- **强制红线**：所有面向用户的结论条目必须附带 `tag: '[物理观测]' | '[符号隐喻]' | '[行动参考]'`；严禁宿命论恐吓词（必破财/克亲/诸事不宜等）、严禁无视 `balanceNeed` 推荐补缺（火炎土燥极缺木严禁建议补木）、严禁伪造物理因果、严禁医疗诊断与具体金融投资建议。

### Agent 4 交付模块（第二阶段 · 三幕剧体验与五层浑天八卦罗盘）
- 前端入口：`index.html`、`src/main.tsx`、`src/App.tsx`、`src/styles/*`
- 核心组件（严禁在前端编写任何天文或八字推算公式，100% 消费 `CosmosSnapshot` 与 Layer 1/2/3 导出接口）：
  - `src/components/BirthInputForm/*`（第一幕输入：公历出生时间、预置全球/极端边界城市及自定义经纬度、性别、早晚子时流派、可选夏令时折返偏好）
  - `src/components/Compass/*`（太阳系日心视角 + 五层同心浑天八卦罗盘：60fps Canvas/SVG、时间滑块实时重算/拖动、Local Space 方位射线、北半球默认上南离/天顶与南半球符号翻转提示）
  - `src/components/ResonanceRadar/*`（第二幕：五芒星五行相生相克双层雷达图 + 五大行星共振倍率条 + 独立调候喜忌面板）
  - `src/components/Timeline/*`（第三幕：东方大运流年流月 + 西方换座/庙旺落陷/水逆及 ±3 天停滞警示带/本命触发相位双轨时间轴）
  - `src/components/CosmologyPanel/*`（Layer 3 个人宇宙观建议卡片与跨文化科普注脚，清晰标注 `[物理观测]` / `[符号隐喻]` / `[行动参考]` 来源标签，绝不使用恐怖红警）

---

### V2.0 新增冻结模块与导出契约（严禁修改 V1 已认证 Layer 1/2 内核 `time.ts`/`ephemeris.ts`/`transits.ts`/`bazi.ts`/`fusionRules.ts`）

- **Agent 3（V2 知识、城市与单轴推演扩展 — TDD 先行）**：
  - `src/data/cities.ts`：导出 `CITY_CATALOG: readonly CityCatalogEntry[]`、`searchCities(query: string, limit?: number): CityCatalogEntry[]`、`resolveCityByName(name: string): CityCatalogEntry | null`（离线内置中国省市区县 + 全球主要城市，输入如「辽宁省沈阳市」「沈阳」「Shenyang」自动精准解析经纬度与 IANA 时区）。
  - `src/data/historicalEpochs.json` & `src/engine/historicalContext.ts`：导出 `buildHistoricalThreeCultureComparison(physical: PhysicalAstroPayload, fusion: MetaphysicsFusionPayload): HistoricalThreeCultureComparison`（回溯历史与中西典籍对照三元九运、木土大合时代与三王星世代，零代码术语外露、零伪重合）。
  - `src/engine/timelineProbe.ts`：导出 `evaluateTimelineProbe(snapshot: CosmosSnapshot, probeUtcIso: string): TimelineProbeResult`（针对单轴任意选定时刻输出正确大运 `cycles.find(c => c.index === currentDayunIndex)` + 干支流年流月 + 活跃西方逆行/停滞/换座/相位 + 融合本命八字与星象的「人/事/物」叠加影响与思考提问）。
  - `tests/v2Knowledge.spec.ts`（TDD 必须先写失败测试再实现）。

- **Agent 5（V2 中西合参压轴总结引擎 — TDD 先行）**：
  - 升级 `src/engine/advisorMatrix.ts`（完全兼容 V1 现有字段与 55 条回归），产出 `PersonalCosmologyPayload.synthesisV2: PersonalCosmologySynthesisV2`：
    - `natalEastWestEssence`（本命八字格局/调候喜忌 × 五星共振一句话底色）；
    - `featuredWindows`（未来 12 个月精选 3–5 个最高共振核心窗口，逐条融合东方大运流年流月 + 西方行运 + 人/事/物三维影响）；
    - `closingReflection`（整站压轴思想收束：引导用户理解自己是宇宙时空的一部分，随空间时间流转顺势调整与改变）。
  - 同步升级 `src/prompts/cosmology.md`；新增 TDD 测试 `tests/advisorMatrixV2.spec.ts`。

- **Agent 4（V2 全站极简降噪 + 3D 立体浑天仪 + 单轴时空探针 + 大运索引修复 — `frontend-design` + TDD）**：
  - 修复 `DualTrackTimeline` 大运索引错位 Bug（先写红测复现 `2026 丙午年` 错显 `庚午 2032–2041` 而非 `辛未 2022–2031`，再修复为 `cycles.find(c => c.index === currentDayunIndex)`）；
  - 出生录入台接入 `searchCities` / `resolveCityByName` 自动回填经纬度与时区；
  - 将 `setSect(1/2)`、DST 折返偏好、IANA 覆盖收入折叠的「高级历法校准」，全面清除界面外露的代码/工程词汇（`setSect`、`wuXingAssigned`、`PhysicalAstroPayload`、`SSOT`、`SCHEMA`、`SR`/`SD` 等）；
  - `src/components/Compass/Armillary3DCanvas.tsx`（`React.lazy` 动态按需加载 `three` + `OrbitControls`，实现可拖拽旋转/俯仰/缩放的 **3D 透视立体浑天仪**，与 2D 精密平面盘、太阳系日心视角三态无缝切换，含无 WebGL 优雅降级）；
  - 第三幕落地：历史与典籍三文明对照面板、可点选/拖动任意时间的**单轴动态时空探针**（含人/事/物叠加影响卡 + 术语白话注解/简化细节）、以及精炼有力的 **V2 个人宇宙观压轴总结面板**。

---

## 5. 四阶段质量门控（Quality Gates）

1. **Gate 0（契约与测试集冻结）**：`types/cosmos.schema.ts` 与 `PROJECT_SPEC.md` 经 Agent 2/3 确认无阻塞 RFC；Agent 6 独立交付 15–20 组可溯源黄金边界用例。
2. **Gate 1（双核硬核精度验收 — Agent 6 一票否决权，SSOT v1.0.2 物理自洽双门槛规范）**：
   - **星历引擎选型基准**：遵循纯前端/边缘节点零依赖毫秒级架构，Layer 1 冻结采用 `astronomy-engine@2.1.19`（VSOP87/JPL 截断模型，与 JPL DE441 / Swiss Ephemeris 2.10.03 存在固有约 1–20 角秒跨星历模型差；不引入百兆级原生/WASM DE441 数据文件）。
   - **地心回归视黄经（全 10 颗天体及全部独立事件根处，相对 Swiss Ephemeris 2.10.03 / JPL DE441）**：严格 **< 1 角分（0.0167°）**。
   - **行运事件时刻物理自洽双门槛（G1-01 / G1-R01 终审裁决）**：
     1. **固定模型数值求根精度（全五星所有换座、转逆/转顺、本命相位）**：相对 `astronomy-engine@2.1.19` 底层精确根严格 **< 1 分钟**（且实测应达到亚秒级）。
     2. **相对独立权威星历（Swiss Ephemeris 2.10.03 / JPL DE441）事件时刻门槛**（由 `Δt ≈ -Δλ / λ'` 推导，彻底消除“固定模型 <1 分钟”与“独立星历 <5 分钟”之间的数学无交集矛盾）：
        - **所有换座与本命相位（含慢速本命相位）**：必须同时满足 **(a)** 独立根处模型黄经残差 **`|Δλ_at_independent_root| < 1 角分（0.0167°）`**，且 **(b)** 事件时刻误差受 **0.5 角分（`0.008333°`）物理误差传播包络**约束：
          `|Δt_vs_DE441| <= min(60 分钟, max(5 分钟, (0.008333 / max(|λ'|, 0.05)) * 1440 分钟))`
          （例：快速事件 `|λ'| >= 2.4°/日` 严格 `<= 5 分钟`；金星 `|λ'| ≈ 0.61–0.66°/日` 上界约 `18.3–19.6 分钟`；土星慢速换座 `|λ'| ≈ 0.07°/日` 上界 `60 分钟`）。
        - **停滞点（Station，`λ' = 0`）**：满足独立根处黄经残差 `< 1 角分`，且内行星（水星/金星）停滞 `<= 10 分钟`、外行星（火/木/土）停滞 `<= 15 分钟`。
        - **透明披露**：`docs/internal/AUDIT_REPORT.md` 必须如实记录全部实测跨星历差值（包括 2026 金星与 2025 土星探针），严禁伪称 VSOP87 与 DE441 零差。
   - **真太阳时、历史 DST（含 1986–1991 中国正向 DST、半小时 DST、`Europe/Dublin` & `Africa/Casablanca` 负 DST、折返/跳时处理与历史秒级偏移 `civilLocalIso` 无损表示 G1-R02）、晚子时双流派及四柱八字排盘**：**100% 匹配基准**。
   - **四季土月平滑系数、“火炎土燥极缺木不误补木”反例、15° 交节月令与星座分离及秒级唯一权威（G1-03 / G1-R03）、热带与南半球方位文案准确性（G1-04）**：**100% 通过**。
   - **物理层零玄学污染、符号层零伪重合**：**100% 通过**。
3. **Gate 2（视觉层与解读层联调验收）**：罗盘五层刻度与坐标同步、60fps 无重叠、三层视觉严格隔离。
4. **Gate 3（红队审计与发布）**：Agent 6 签发最终 `docs/internal/AUDIT_REPORT.md` = `PASS`。
