# V2.0 独立验收报告

**当前发布裁决 `PASS`。Gate 2、Gate 3 通过，准予 V2.0 正式发布。** 签发基线 `78a1557` 的 561 项自动化测试全部通过。桌面和移动端均已复验冲突省市的回车、按钮提交与显式候选选择，V2-01 至 V2-09 全部核销。 [最终签发](#v20-最终签发)

## Wave 3 初审记录

**初审裁决 `BLOCKED`。** 审计基线为 `main` 的 `62f2090d8aa9e6a4cd19b34354e72ad40f2eaa20`，V1 对照为 `133a5df`。原有 542 项自动化测试全过，新增独立回归后共 **12 个套件、552 项，548 通过、4 失败**。实机另复现大运视图不同步、手动出生坐标及 IANA 覆盖被重置、移动术语浮层裁切。以下 `Required` 项关闭并复审前，Gate 2 和 Gate 3 暂缓签发。审计提交只包含报告和回归测试。 [V2 门控](PROJECT_SPEC.md#5-四阶段质量门控quality-gates) · [V1 签发](AUDIT_REPORT.md#gate-2-与-gate-3--正式发布签发) · [独立回归](tests/v2Audit.spec.ts)

## 1. 基线完整性与约束守卫

| 核验 | 实测 |
| --- | --- |
| `git diff 133a5df..HEAD --stat` | 审计前 34 文件，7,457 行新增、1,400 行删除。`time.ts`、`ephemeris.ts`、`transits.ts`、`bazi.ts`、`fusionRules.ts`、`knowledgeDict.json` 全部与 V1 逐字节相同。 |
| V1 测试和阈值 | 对照基线的 8 套件、463 测试文件及黄金数据无修改、删除或跳过。`CONSTRAINTS.md` 在 `a41cc91` 新建，该提交至审计基线无变化，例外表为空。 |
| 全 V2 增量地板 | `node scripts/floor-guard.mjs --base 133a5df` 退出 0，`floor-guard: clean`。逐文件 diff 未见新增压制、退出分支里的空 `catch`、测试删除或未完成占位。 |
| 生产依赖 | 锁文件运行时只新增 `three@0.187.0`，无生产传递依赖。`@types/three` 及其依赖为开发项。`npm audit --omit=dev` 退出 0，0 漏洞。`npm ci` 的全依赖汇总另列出 1 个 moderate、2 个 critical，生产审计范围见前句。 |
| 分包与大小 | 主 JS **1,144.26 kB / gzip 371.53 kB**，CSS **49.82 / 8.52 kB**，3D 异步 JS **569.10 / 141.99 kB**。首次加载 `index` JS/CSS，首次点选 3D 时才请求异步块。主 JS gzip 相较书面 V1 的 336.18 kB 增加 **35.35 kB（10.5%）**，Three.js 隔离成立，主包体积有增长。Vite 对两块超过 500 kB 给出警告。 |

对照采用相同的脚本和 Git 基线。V1 的 52 个黄金命盘、四柱与交节、时区秒级精度、五行隔离和反补缺回归均重新运行。 [质量契约](CONSTRAINTS.md) · [按需加载入口](src/components/Compass/CosmosCompass.tsx#L19-L20)

## 2. 五轴评审

| 审查轴 | 检查和结论 |
| --- | --- |
| 正确性 | 核对城市匹配优先级、经纬度与显式区覆盖，起运前、第一运、中间运及末运后，单轴立春、十二节、停滞边界与换座相位窗口，3D 半球翻转、相机、拾取与降级，历史口径及压轴三段内容。阻塞见 V2-01 至 V2-09。 |
| 可读性与简洁度 | 检查录入表单 678 行、3D 组件 728 行、罗盘容器 620 行、单轴 415 行、双轨 543 行、时间轴样式 858 行，以及历史 144 行、压轴引擎 563 行。场景构建、生命周期和交互写在同一大 effect，城市展示格式重复。见 V2-10、V2-11。 |
| 架构与文化边界 | `tests/redlines.spec.ts` 的 AST 遍历 `App.tsx` 和 `src/components`、`src/ui` 共 19 个 TS/TSX，含 `Armillary3DCanvas.tsx`、`SingleAxisTimeline.tsx`、`cityLookup.ts`。未见天文/历法库的直接或动态导入，也未见规则捕捉的前端 JD、星历结果或干支字段自算。`cosmology.md` 的三类来源示例和宿命、伪物理、补缺、医疗投资四类禁止表达通过回归。人工复核发现 3D 的固定坐标变换与地平射线用了两套空间基底，且标签仍有工程词和来源混放。 [AST 与提示词规则](tests/redlines.spec.ts#L178-L255) · [压轴提示词](src/prompts/cosmology.md) |
| 安全 | React 以文本渲染地点、自带字典和解读，未发现 `dangerouslySetInnerHTML`、输入进入 HTML/执行上下文、硬编码凭据或外部网络调用。3D 的 `innerHTML = ''` 仅清空容器。日期与经纬有 HTML 与冻结引擎校验，匹配准确性问题单列。资源日志仅见预览同源请求。 [清空容器](src/components/Compass/Armillary3DCanvas.tsx#L208-L215) · [出生时间验证](src/engine/time.ts#L216-L232) |
| 性能 | 单轴和 2D 两个滑块各推送 20 次变更，用 `MutationObserver` 量输入事件到界面读数更新。桌面 p95 分别 **4.5 ms、5.4 ms**，均 20/20 更新。这组数据覆盖交互提交，显示刷新率另属逐帧测量。3D 切出后绘制停止，重复切换未复现持续的资源增长。初始分包成立，3D 在时间变化时反复重建方位线。见 V2-12。 |

### Required · 发布阻塞

| 编号 / 责任 | 发现与复验条件 |
| --- | --- |
| **V2-01 · Agent 4 · 出生校准丢失** | 输入「辽宁省沈阳市」并应用，展开高级校准，填 `41.9, 123.5, Asia/Tokyo` 后再次生成。提交前读值正确，提交后变回 `41.8057, 123.4315, Asia/Shanghai`。`handleApplyForm` 对已匹配的城市名再次自动定位，覆盖用户的显式选择。未知地点「不存在新城」则沿用旧经纬度和区并以新名称生成快照，UI 未明确要求核对旧坐标。城市选择、用户坐标与时区覆盖须有清晰优先级，未知地点须明确提示当前坐标来源。 [校准变更与提交](src/components/BirthInputForm/BirthInputForm.tsx#L68-L110) · [表单提交](src/components/BirthInputForm/BirthInputForm.tsx#L137-L170) · [坐标覆盖](src/components/BirthInputForm/cityLookup.ts#L36-L75) |
| **V2-02 · Agent 3 · 矛盾行政区被自动接受** | 「吉林省长春市」正确。「辽宁省长春市」自动选吉林长春 `43.8171, 125.3235`，把错误的输入原文保留为快照地点。省份不一致的惩罚只作用于 `best < 100`，精确的城市名刚好绕开它。显式行政区冲突时须停止自动回填并允许用户确认候选。 [匹配评分](src/data/cities.ts#L681-L731) · [自动解析阈值](src/data/cities.ts#L770-L793) · [失败回归](tests/v2Audit.spec.ts#L17-L21) |
| **V2-03 · Agent 4 · 大运三处仍可不一致** | 北京 1988，观测起点 `1991-04-24`，展开完整年历。单轴拖到 `1991-04-26` 得第一运 **戊午 1991–2000**，标题仍写尚未起运，无高亮卡。观测起点直接置 `2095-07-01` 时，标题与探针同为 **己酉 2081–2090、100%**，列表只渲染 8 张，无当前高亮。须让标题、明细高亮、探针共享同一活跃历元和索引，并保证可见当前运，同时保留冻结引擎末运钳位。 [两个时间状态](src/components/Timeline/DualTrackTimeline.tsx#L67-L93) · [标题和前八运裁剪](src/components/Timeline/DualTrackTimeline.tsx#L227-L282) · [探针独立取值](src/components/Timeline/SingleAxisTimeline.tsx#L37-L66) |
| **V2-04 · Agent 3 · 单轴七日窗先舍入** | 换座及相位在距探针 `±7 天 + 1 毫秒` 时仍入选。先把天数舍到 0.01，再判 `> 7`，窗口每侧实际最多多约 432 秒。应按原始 UTC 时间差过滤，只舍入呈现值。 [两处判断](src/engine/timelineProbe.ts#L245-L286) · [双侧红测](tests/v2Audit.spec.ts#L67-L87) |
| **V2-05 · Agent 4 · 3D 星体与 Local Space 使用不同空间基底** | 3D 把地心黄经定位统一绕 X 轴固定倾斜 `23.44°`，同时把实测地平高度/方位画在独立水平架内，两者共享地心和空间画面。以北京 1988 的太阳为例，视黄经约 `112.95°`、黄纬近零，由该画法得到相对场景水平面的高度约 `21.5°`，同星 Local Space 射线和表格为 `66.4°`。画面无示意坐标提示，工具栏把固定角作为观测读数。须明确区分示意环和地平观测，或让坐标经引擎转换到同一参考架。3D 俯视后切换北京→悉尼，场景重建将相机恢复到初始透视，按钮仍显示「顶视星图」为选中。须以同一相机预设重建。 [投影和地平映射](src/components/Compass/Armillary3DCanvas.tsx#L110-L148) · [相机初始化](src/components/Compass/Armillary3DCanvas.tsx#L217-L220) · [固定倾斜](src/components/Compass/Armillary3DCanvas.tsx#L346-L349) · [方位与切换](src/components/Compass/Armillary3DCanvas.tsx#L598-L655) · [读数文案](src/components/Compass/CosmosCompass.tsx#L331-L340) |
| **V2-06 · Agent 4 · 移动浮层裁切及工程词** | `390 × 844` 点「当前十年大运」后，浮层的水平边界为 `[-46, 214] CSS px`，偏出左边 46 px，虽整页 `scrollWidth = 390`，文字仍被切。默认 `innerText` 的指定七个标识全部 0 命中，但另渲染 `Layer 1 · 物理坐标`、`Layer 2 · [符号隐喻]`、`Layer 2 · 双语符号层`、`Layer 2 · 四层量化模型`。须使浮层在视口可读，来源标签使用面向用户的文字。 [浮层定位](src/components/Timeline/Timeline.css#L59-L81) · [罗盘图例](src/components/Compass/CosmosCompass.tsx#L510-L516) · [四柱标签](src/components/ResonanceRadar/BaZiPillarsCard.tsx#L45) · [雷达标签](src/components/ResonanceRadar/WuXingPentagramRadar.tsx#L116) · [默认文案红测](tests/v2Audit.spec.ts#L31-L41) |
| **V2-07 · Agent 3 · 历史文案自相矛盾** | 风象卡指出 1980–1981 天秤合相，土象卡却称 1842–2000 连续落于土象。在冻结星历底层以地心视黄经差独立二分，求得 `1980-12-31T20:24:41Z`、`1981-03-04T19:47:10Z`、`1981-07-24T04:25:02Z` 三次同经，黄经分别 `189.49662°`、`188.10497°`、`184.93397°`，都在天秤。2020-12-21 同经在 `300.48669°`，现有典籍段落同句混用「精确 0° 会合」与「水瓶座 0°29′」，须明确 0° 指黄经差。历史对应的「提前预告」也须改为有出处和语义边界的事后对照。 [风象及土象原文](src/data/historicalEpochs.json#L186-L213) · [NASA 的 20 年周期与 2020 年观测说明](https://www.nasa.gov/blogs/watch-the-skies/2020/12/17/jupiter-saturn-great-conjunction-watch-best-view-since-middle-ages/) |
| **V2-08 · Agent 4 / Agent 5 · 压轴窗口与来源标注不完整** | 默认一年有五个窗，切换「出生后第一年」后，未来一年章节完全消失，只余第一和第三部分。引擎从历史预测包中过滤当前参考日期以后的事件，归零后 UI 隐藏整节。未来一年建议需要自己的时窗来源，或清楚说明该模式的可用范围。默认窗内 3 条核心陈述均标三种合法来源，独立渲染的东方/西方解读和每一格人事物建议未在对应条目上标来源。须为解释与行动各就近标明来源。 [共用时间包](src/ui/cosmosClient.ts#L565-L595) · [候选日期过滤](src/engine/advisorMatrix.ts#L439-L464) · [压轴节点开关](src/components/CosmologyPanel/CosmologyPanel.tsx#L97-L114) · [逐条来源](src/components/CosmologyPanel/CosmologyPanel.tsx#L137-L187) |
| **V2-09 · Agent 3 · 单轴物理观察与象征结论混放** | 「转逆停滞高波动带」随 `phaseLabel` 写入 `[物理观测]`，该信号来自固定 ±3 日窗口，无观测量定义“高波动”。北京样本在 `2027-02-11` 又把水星与干支叠加直接写成「沟通与理解容易出现时间差」。须将有明确 UTC 边界的停滞窗口留在观测，把文化解读写作隐喻，行动条目保持可选择和可检验。 [停滞状态](src/engine/timelineProbe.ts#L216-L239) · [观测叙述](src/engine/timelineProbe.ts#L337-L365) · [人际叙述](src/engine/timelineProbe.ts#L411-L419) |

### Optional / Nit

| 编号 / 责任 | 发现 |
| --- | --- |
| **V2-10 · Optional · Agent 4** | 3D 把视角、字纹理、所有环和行星、鼠标拾取、尺寸监听与清理置于单个约 400 行的 effect。`cardinalSprites` 写入场景引用后从未被读取。可以拆出场景构建和生命周期，去除只写状态，在平台可用时避免每次挂载再创建探测上下文。 [场景引用](src/components/Compass/Armillary3DCanvas.tsx#L173-L195) · [探测](src/components/Compass/Armillary3DCanvas.tsx#L48-L60) |
| **V2-11 · Nit · Agent 3 / Agent 4** | `ParsedQuery` 的 `rawNormalized` 和 `primaryTerm` 返回后无消费者。`formatCityMatchHint` 的两个分支给出相同文本。建议合用已提供的地点格式化方法。 [查询解析](src/data/cities.ts#L625-L642) · [地点格式](src/components/BirthInputForm/cityLookup.ts#L16-L34) |
| **V2-12 · Optional · Agent 4** | 时间值或选星每次变化，3D 重建最多 7 条方位线的几何和材质。改写已有线端点可减少渲染时分配。`CosmologyPanel` 在折叠状态仍排序所有原始窗，排序可跟随明细打开。 [方位线重建](src/components/Compass/Armillary3DCanvas.tsx#L618-L646) · [默认排序](src/components/CosmologyPanel/CosmologyPanel.tsx#L32-L39) |

在本次检视范围内未发现 `Critical` 级漏洞。标准为任一 `Required` 即阻断发布。

## 3. 变异实验与自动化实测

变异只在 `git archive HEAD` 导出的临时副本执行，每次运行三个原有 V2 套件后以原始文件还原。两个变异都存活，均退出 `0`，每次 **79/79** 通过。 [大运原测试](tests/v2Visual.spec.ts#L31-L62) · [城市原测试](tests/v2Knowledge.spec.ts#L107-L165)

| 变异 | 观察 |
| --- | --- |
| 大运标题 `c.index === currentDayunIndex` 改为 `c.index - 1 === currentDayunIndex` | 故意选择下一运。原 V2 测试使用默认关闭明细的 SSR，匹配到的是独立单轴内容，标题和 `.dayun-cycle-card.active` 的错误未被触发。本次在生产浏览器展开并检查三处。 |
| `resolveCityByName` 接受阈值 `>= 68` 改为 `>= 69` | 失去得分恰为 68 的别名子串解析。已有样本覆盖主要全称与别名，未覆盖该置信边缘。新套件独立覆盖更高风险的行政区冲突、空串、未知地名和直辖市区县。 |

环境为 Node `v24.15.0`、Vitest `3.2.7`、Vite `7.3.8`。下表记录原整合基线和审计新增 10 项后的结果。4 个红测是交给责任 Agent 的可执行复现。 [审计回归](tests/v2Audit.spec.ts)

| 命令 | 退出码 | 输出摘要 |
| --- | ---: | --- |
| `npm ci` | 0 | 安装 147 个包。 |
| `npm run typecheck` | 0 | 严格类型检查无错误。 |
| `node scripts/floor-guard.mjs --base 133a5df` | 0 | `floor-guard: clean`。 |
| `npx vitest run tests/redlines.spec.ts` | 0 | 1 套件，22/22。 |
| `npm test` · 原整合提交 | 0 | 11 套件，542/542，2.02 s。 |
| `npm test` · 新增审计回归后 | 1 | 12 套件，548 通过、4 失败，2.10 s。失败为省市冲突、默认工程词、换座和相位的双侧七日越界。 |
| `npm run build` · 独立执行 | 0 | 78 个模块，产物齐全，1.10 s。两块大小警告见上。 |
| `npm audit --omit=dev` | 0 | `found 0 vulnerabilities`。 |
| `npm run check:task` · 新增审计回归后 | 1 | typecheck、`check:floor` 通过。全量测试同为 548 通过、4 失败，`&&` 链在测试处停止。生产构建已单独运行并验证。 |

## 4. Orca Chromium 生产预览

在 Orca Chromium **156.0.8078.100** 运行 Vite 生产预览。桌面 `1440 × 1000`、移动触控模拟 `390 × 844`。使用浏览器 DOM 事件操作实际控件、读 `innerText` 和布局盒，并在真实 WebGL2 帧内取样。常规交互和独立 3D 重挂压力采集均 **0 条控制台错误**，资源日志只有本地预览资源。输入延迟指 DOM 提交，以当前设备和这组测试动作计。

| 诉求 | 桌面 `1440 × 1000` | 移动 `390 × 844` | 裁决 |
| --- | --- | --- | --- |
| 1. 自动经纬度 | 输入「辽宁省沈阳市」并生成，快照标题切换沈阳，实际校准值 `41.8057, 123.4315`、`Asia/Shanghai`。 | 同城回填一致。手动修改和未知地点复现 V2-01，冲突省市复现 V2-02。 | BLOCKED |
| 2. 极简与工程词 | 默认高级校准 `aria-expanded=false`，经纬、子时流派、折返、IANA 控件收起。指定七个标识在 DOM `innerText` 均为零。另有四条 `Layer 1/2` 工程标签。 | 折叠状态可打开。北京 1991 回拨两侧与杭州晚子时控件可操作。术语浮层越出左侧。 | BLOCKED · V2-06 |
| 3. 3D、二维、日心 | WebGL2 连接真实 canvas。操作俯视、45°、地平按钮，时间滑至 `1988-07-16 17:30Z`。切 2D 后 canvas 移除且记录 0 新绘制。2D/日心所有选测画面零重叠和裁切。 | 北京样本一次读取 `460,800` 像素中 `69,719` 非透明，`8,017` 个 RGB 值。Local Space 开关可切换，从画布点选使金星选中换为水星。北上南离、悉尼上北坎。模拟不可用 WebGL 进入 2.5D，七曜按钮可选且无 canvas。换半球后相机按钮和场景不一致。 | BLOCKED · V2-05 |
| 4. 历史与典籍 | 九运为离火，风象卡有阿布·马谢尔与开普勒，三王星有历史对照，独列五行归属边界。 | 三栏重排可读，三王星各有一条历史意象、坐标和时代说明，缺对应的引文或出处。早期口径存在冲突。 | BLOCKED · V2-07 |
| 5. 单轴与大运 | 沈阳 `2026-12-03 → 2027-02-11`，丙午/己亥 → 丁未/壬寅，信号由土星逆行加金星/水星换座切至水星停滞与相位。人、事、物三栏和反思题随时间更新。同锚点三处为乙卯 `2021–2030`。 | 北京起运前、第一运、中间运在同日一致，滑过 `1991-04-25` 后三处不同步，末运后缺高亮。自动化重现七日误差。 | BLOCKED · V2-03、V2-04、V2-09 |
| 6. 白话注解及个人宇宙观 | 默认三段，5 个精选窗口，标题和窗口逐段含八字/星象、行动三栏和 3 条自省问题。进入出生首年后精选段消失。 | 火炎土燥同样 3 段 5 窗，逐窗有三种合法标签，调候为水金、偏忌火木，无补木建议。人事物独立条目来源标注缺失，术语浮层有裁切。 | BLOCKED · V2-06、V2-08 |
| 7. 响应式 | 几何、控件切换及桌面滑块可用。 | 九预设循环 2D、Local Space、日心均 `clientWidth = scrollWidth = 390`，缩放 `1.0`。另操作 3D、单轴及压轴面板，选测按钮文字无横向溢出。术语浮层可出屏幕。 | BLOCKED · V2-06 |
| V1 零退化 | 2D/日心几何通过，折返开关从 `1991-09-14T16:30Z` 正确切到 `17:30Z`，杭州切换晚子时后四柱内容改变。 | 2D/日心几何和 390 宽度回归通过。V1 已认证的显式时区覆盖入口受 V2 自动城市重解析影响。 | BLOCKED · V2-01 |

### 画面边界复核

字体加载后逐幅比较罗盘或日心 SVG 内所有可见 `<text>` 的 `getBoundingClientRect()`。交宽和交高均 `> 0` 记为重叠，任一边越出 SVG 即为裁切。两种视口各测九个预设的初始画面、特罗姆瑟/悉尼/杭州晚子时的 `±72 h` 和北京 `+32 d`，每组均核对 2D、Local Space、日心。另测了北京 `+180 d` 的六画面，亦全过。北京 `+32 d` UTC 为 `1988-08-16T05:30:00Z`。全部 **102 幅**的 SVG 数值属性有限。 [V1 布局基线](AUDIT_REPORT.md#构建与生产界面)

| 画面 | 桌面样本数 | 移动样本数 | 桌面相交 / 裁切 | 移动相交 / 裁切 |
| --- | ---: | ---: | ---: | ---: |
| 2D 固定盘 | 17 | 17 | 0 / 0 | 0 / 0 |
| 2D Local Space | 17 | 17 | 0 / 0 | 0 / 0 |
| 日心 | 17 | 17 | 0 / 0 | 0 / 0 |

3D 独立压力样本完成 14 次 3D→2D 重挂。创建 28 个成功的上下文（每次探测和渲染各一），0 降级、0 `webglcontextlost`，控制台无报错。离开 3D 监听到的绘制增量为 0。源码取消 RAF，断开 `ResizeObserver`，卸载拾取和 OrbitControls 监听，释放场景几何、材质、纹理及 renderer。单次卸载后持有的测试上下文仍为可用，context 回收依赖浏览器，这组样本未测得 VRAM 字节或 GC 时刻。 [释放路径](src/components/Compass/Armillary3DCanvas.tsx#L544-L595)

**复审门槛。** Agent 3 修复 V2-02、04、07、09，Agent 4 修复 V2-01、03、05、06，并与 Agent 5 关闭 V2-08。复跑 552 项和 `npm run check:task`，将大运明细的变异纳入可执行验收。实机复验两种视口，重点核对显式坐标及 IANA 覆盖、起运与末运后的高亮、3D 同星方位与切换相机、移动浮层、两种时间窗口下的来源标签。 [验收规范](PROJECT_SPEC.md#5-四阶段质量门控quality-gates)

## V2.0 终审复验

**Gate 2 与 Gate 3 发布裁决 `BLOCKED`。** 复验基线为合入 `main` 后的 `9986ec34ab831ee3f9651e197cbf2827c881c67c`。八项原阻塞核销，V2-02 在定位库和生成按钮路径通过，直接按 Enter 仍会采纳预选的冲突候选。本次独立审计只改报告索引和大运回归断言。 [门控标准](CONSTRAINTS.md) · [复验回归](tests/v2Visual.spec.ts#L313-L352)

### 仍阻塞 · V2-02 · Required · Agent 4

1. 选择「北京 · 1988夏令时」，展开高级历法校准。确认纬度 `39.9042`、经度 `116.4074`，默认地理时区 `Asia/Shanghai`。
2. 在「出生地点」输入「辽宁省长春市」。界面显示未精确匹配、沿用北京坐标。下拉列表默认预选「长春 · 吉林省」。
3. 保持光标在输入框，直接按 Enter，期间未按方向键选择候选，也未点击候选。两种视口均把地点替换成「吉林省 · 长春市」，快照经纬改为 `43.8171, 125.3235`，未匹配提示消失。相同输入点击「生成星穹图谱」时，北京坐标和未匹配提示均保留。

精确解析已拒绝显式省市冲突。输入变化将候选索引设为 `0`，Enter 处理在精确解析返回空后直接提交该索引的模糊候选，绕过表单提交的地点保护。修复后须用实际键盘复测，保证冲突输入直接回车时保留原坐标和提示，仍可在用户明确选定有效候选后应用地点。 [省份检查](src/data/cities.ts#L765-L792) · [输入与键盘提交](src/components/BirthInputForm/BirthInputForm.tsx#L124-L171) · [候选默认高亮](src/components/BirthInputForm/BirthInputForm.tsx#L396-L412)

### 逐项核销记录

两种视口均运行 Vite 生产预览及 Orca Chromium `156.0.8078.100`。桌面 `1440 × 1000`，移动触控模拟 `390 × 844`。用浏览器 DOM 校验提交结果和来源文字，以真实键盘事件复现冲突提交。完整采集期间控制台 **0 error**，仅请求本地预览的资源。 [旧版复验项](#4-orca-chromium-生产预览)

| 项目 | 实测证据 | 判定 |
| --- | --- | --- |
| V2-01 · 出生手动校准 | 两种视口输入「辽宁省沈阳市」均得 `41.8057, 123.4315`、`Asia/Shanghai`。改为 `41.9, 123.5, Asia/Tokyo` 后提交，三个输入保留，实证区显示 `Asia/Tokyo` 与 `1988-07-15T14:30:00+09:00`。选回北京输入「不存在新城」，生成时保留北京坐标及未精确匹配提示。 [地点表单](src/components/BirthInputForm/BirthInputForm.tsx#L88-L145) | 核销 |
| V2-02 · 省市冲突 | `resolveCityByName` 的正反例通过。「辽宁省长春市」点击生成保留旧值与提示。输入框直接 Enter 可覆盖为吉林长春，详见上文。 [独立回归](tests/v2Audit.spec.ts#L16-L20) | **阻塞** |
| V2-03 · 大运同步 | 两种视口在 `1991-04-24` 都显示起运前，无高亮；单轴滑到 `1991-04-26`，探针、标题、唯一高亮卡同为「戊午 1991–2000」。观测起点设 `2095-07-01`，10 张卡中唯一高亮「己酉 2081–2090」，探针与标题一致，进度达 100%。中运乙卯与末运己酉均有展开态永久断言。 [共享探针结果](src/components/Timeline/DualTrackTimeline.tsx#L92-L111) · [完整大运卡](src/components/Timeline/DualTrackTimeline.tsx#L284-L302) | 核销 |
| V2-04 · 七日边界 | 换座、角距各测两侧的整 `7 天` 和 `7 天 + 1 ms`。整七日收录，超出 1 ms 排除。双方择近排序也使用原始 UTC 毫秒。 [原始毫秒过滤](src/engine/timelineProbe.ts#L245-L295) · [双侧断言](tests/v2Audit.spec.ts#L67-L87) | 核销 |
| V2-05 · 3D 坐标与相机 | 场景说明将倾斜黄道示意环与开启后才出现的实测地平矢量、菱形端点和垂线分别解释。北京选「顶视星图」后切悉尼，两种视口均重建 canvas 并保持顶视按钮，星点着色器的视图矩阵反算相机坐标均为 `[0, 11.4, 0.85]`。同一实测画面初次读帧非透明像素桌面 `55,619 / 420,716`、移动 `69,719 / 460,800`。方位文案由上南离切至上北坎，切出 3D 后采样到 0 次绘制。 [相机与清理](src/components/Compass/Armillary3DCanvas.tsx#L548-L660) · [真实方位与说明](src/components/Compass/Armillary3DCanvas.tsx#L679-L709) | 核销 |
| V2-06 · 移动术语和工程词 | `390 × 844` 打开「当前十年大运」，浮层四边约为 `x=[12, 272]`、`y=[307.86, 406.11]` CSS px，白话正文完整，`scrollWidth=390`。两种视口默认 `innerText` 中 7 个代码标识及 `Layer 1/2/3` 均 0 命中。 [浮层夹紧](src/components/Timeline/GlossaryTerm.tsx#L72-L89) · [可见文本断言](tests/v2Audit.spec.ts#L31-L41) | 核销 |
| V2-07 · 历史典籍 | 两种视口切换土象（参考 `1999-07-01`）与风象（参考 `2027-02-11`），两段均容纳 1980–1981 年的三次天秤同经，明确写出 2020 年黄经**差** `0°`、落点为水瓶座 `0°29′`。三王星列出发现或证实年份 `1781`、`1846`、`1930`，标为历史对照。 [历史字典](src/data/historicalEpochs.json#L186-L213) · [历史回归](tests/v2Knowledge.spec.ts#L173-L285) | 核销 |
| V2-08 · 精选窗口和来源 | 北京 1988 的「出生后第一年」和「观测日起未来一年」在两种视口分别显示 5 窗。逐窗两块东方/西方解释各有 `[符号隐喻]`，人事物三块各有 `[行动参考]`，核心三条各有对应来源标签。无事件的明确空态另由自动化覆盖。 [窗口选择测试](tests/advisorMatrixV2.spec.ts#L88-L173) · [相邻来源标签](src/components/CosmologyPanel/CosmologyPanel.tsx#L159-L231) | 核销 |
| V2-09 · 观测与象征 | 两种视口探测 `2027-02-11`，物理段写出逆行区间、停滞窗 UTC 边界、相位时刻和角距，无旧有「高波动」或人与事件判断。沟通节奏说明在 `[符号隐喻]`，可选核对与复述行动在 `[行动参考]`。 [观测分层](src/engine/timelineProbe.ts#L347-L388) · [符号与行动](src/engine/timelineProbe.ts#L415-L445) | 核销 |

V2-10、V2-11 与 V2-12 的可读性与分配成本调整也已复核。3D 场景拆出星野、环、行星与方位矢量构建，删除了只写的方位牌状态，并缓存 WebGL 探测结果。已有场景切两半球共新建两个渲染上下文，未额外请求探测上下文。城市展示复用格式化方法，查询不再返回未消费字段。方位线复用缓冲，压轴全量排序移到展开路径。 [3D 构建与探测](src/components/Compass/Armillary3DCanvas.tsx#L54-L75) · [地点格式](src/components/BirthInputForm/cityLookup.ts#L21-L39) · [压轴排序](src/components/CosmologyPanel/CosmologyPanel.tsx#L37-L48)

### 约束、全量检查与变异复测

`git diff 133a5df..HEAD --stat` 在复验基线为 38 文件，新增 8,322 行、删除 1,425 行。针对冻结五个引擎文件与 `knowledgeDict.json` 的 `git diff --exit-code` 返回 0。8 套 V1 测试及黄金样本均未改动，`CONSTRAINTS.md` 与 `a41cc91` 相同。

| 命令 | 退出码 | 实测 |
| --- | ---: | --- |
| `node scripts/floor-guard.mjs --base 133a5df` | 0 | `floor-guard: clean`。 |
| `npm run check:task` | 0 | 类型检查零错误，`check:floor` clean，12 套件 **560/560** 全过，78 模块生产构建通过。 |
| `npm audit --omit=dev` | 0 | `found 0 vulnerabilities`。 |
| V2-03 标题取下一运 · 隔离变异 | 1 | 复现初审偏一方向，展开态用例在「当前十年大运：乙卯」断言失败，11/12 通过。 |
| V2-03 只高亮上一运 · 隔离变异 | 1 | 合入后的原断言允许匹配跨到后续卡片，该变异原为 12/12。增加约束到单张高亮卡的断言后，变异在读到「丙辰」时失败，11/12 通过。 |
| 变异还原 · `tests/v2Visual.spec.ts` | 0 | 12/12 通过。生产变异从未写入审计 worktree。 |

Vite 对大块给出 500 kB 警告，主 JS `1,150.90 kB`（gzip `373.81 kB`），3D JS `572.57 kB`（gzip `143.50 kB`）。运行时首次加载只有主 JS/CSS，3D 模块仍在首次选中时单独请求。

### V1 画面复测

字体加载完成后，针对九个预设默认时刻以及冻结的七个滑块时刻，逐一比较 SVG 内全部可见 `<text>` 的边界盒。极圈、悉尼和杭州晚子时各覆盖 `±72 h`，北京 1988 覆盖 `+32 d`（`1988-08-16T05:30:00Z`）。桌面与移动各 48 幅，**96 幅均 0 重叠、0 裁切**，数值属性有限。移动样本 `clientWidth = scrollWidth = 390`，视口缩放 `1.0`。 [V1 复测时刻表](AUDIT_REPORT.md#g2-05-核销依据)

| 画面 | 桌面 / 移动各自样本 | 每种视口边界盒比较次数 |
| --- | ---: | ---: |
| 2D 固定盘 | 16 | 96,049 |
| 2D Local Space | 16 | 108,712 |
| 日心 | 16 | 7,440 |

**发布复审条件。** 关闭 V2-02 的 Enter 绕行。在桌面和移动分别复验按钮提交、直接回车、显式选择候选三个入口，并重跑 `npm run check:task`。现有 V1 核心冻结与大运回归继续有效。

## V2.0 最终签发

**Gate 2 `PASS`，Gate 3 `PASS`，准予 V2.0 正式发布。** 签发基线为 `main` 的 `78a1557338861671389a7e527b8005dad73e19a4`，含最后一项修复 `d03a31c`。本轮核销 V2-02 的键盘提交缺陷。其余八项沿用 [上一轮独立核销](#逐项核销记录)，对应实现未变。 [发布门控](PROJECT_SPEC.md#5-四阶段质量门控quality-gates)

### V2-02 · 实机核销

再次打开生产预览，以 Orca Chromium `156.0.8078.100` 分别运行桌面 `1440 × 1000` 和移动模拟 `390 × 844`。每个场景从北京 1988 预设开始，读取高级校准的精确经纬、候选选中状态和页面实证区，使用浏览器键盘事件或点击完成提交。

| 操作 | 桌面实测 | 移动实测 |
| --- | --- | --- |
| 输入「辽宁省长春市」，直接 Enter | 北京 `39.9042, 116.4074`，保留未精确匹配提示 | 北京 `39.9042, 116.4074`，保留未精确匹配提示 |
| 输入「辽宁省长春市」，点击「生成星穹图谱」 | 北京 `39.9042, 116.4074`，保留未精确匹配提示 | 北京 `39.9042, 116.4074`，保留未精确匹配提示 |
| 输入「辽宁省长春市」，按 `ArrowDown` 明确选中「长春 · 吉林省」后 Enter | 快照切到吉林长春 `43.8171, 125.3235`，显示匹配成功 | 快照切到吉林长春 `43.8171, 125.3235`，显示匹配成功 |
| 输入「辽宁省沈阳市」，直接 Enter | 快照切到辽宁沈阳 `41.8057, 123.4315`，显示匹配成功 | 快照切到辽宁沈阳 `41.8057, 123.4315`，显示匹配成功 |

输入冲突省市后，两种视口中模糊候选的 `aria-selected` 初始均为 `false`，按下方向键后才变为 `true`。八次提交均符合预期，控制台采集为空。移动四个提交场景均为 `clientWidth = scrollWidth = 390`，缩放 `1.0`。 [回车选择逻辑](src/components/BirthInputForm/cityLookup.ts#L137-L191) · [表单事件](src/components/BirthInputForm/BirthInputForm.tsx#L127-L183) · [自动化回归](tests/v2Visual.spec.ts#L411-L481)

### 签发检查

| 检查 | 退出码 | 实测 |
| --- | ---: | --- |
| `git diff 133a5df..HEAD --stat` | 0 | 签发基线 39 文件，新增 8,530 行、删除 1,425 行。单独针对五个冻结引擎文件和 `knowledgeDict.json` 逐一对比，六个文件与 V1 字节相同。八个 V1 测试套件、黄金样本和已建立的质量契约保持完整。 |
| `node scripts/floor-guard.mjs --base 133a5df` | 0 | `floor-guard: clean`。 |
| `npm run check:task` | 0 | 严格类型检查及内置 `check:floor` 通过，**12 套件、561/561**。签发基线测试用时 2.14 s。Vite 7.3.8 构建 78 个模块，用时 776 ms，并给出 500 kB 大块警告。 |
| `npm audit --omit=dev` | 0 | `found 0 vulnerabilities`。 |

上一轮桌面和移动共 96 幅 2D、Local Space 与日心视图的零重叠、零裁切证据继续适用于本轮签发。本轮生产变更仅涉及地点录入组件与解析辅助函数，罗盘渲染、时间轴和布局文件与上一轮相同。 [前轮画面复测](#v1-画面复测)
