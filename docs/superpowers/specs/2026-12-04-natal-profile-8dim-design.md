# Design Spec: Act 2 本命基本盘 · 8 维全量个人能量画像（V4.2）

## Intent & Why
Act 2（「生命之火」）currently showcases the 4D aurora silk visual, a poetic temperament readout, and 5 elemental percentage bars, while all rich natal computations (BaZi Four Pillars, 4-layer WuXing quantification, planetary resonances, climate balance, ZiWei 12 palaces, Western Big Three & houses, and Personal Kua) sit hidden inside the collapsed expert drawer. Users want an immediate, human-readable **personal natal baseline ("本命基本盘")** right inside Act 2 that translates those raw details into 8 concrete life-energy dimensions without needing to decode raw charts.

## Chosen Approach (Approved by User: 8 维全量 + 方案 A)
- **Top Compact Identity Strip（「本命核心档案」）**: 1-glance synthesis of BaZi Day Master & Pattern, Climate/Strength, ZiWei Ming/Shen Major Stars & Bureau, Western Sun/Moon/ASC, Birth Trigram, and Personal Kua.
- **8-Dimension Panoramic Energy Card Grid（方案 A）**: All 8 dimensions visible simultaneously on desktop (2 columns) and mobile (1 column) with deterministic `42–96` energy score bars, vivid 4–8 char style archetypes, 1–2 sentence core readouts, and compact East-West classical anchor pills. Clicking any card expands its tailored `发挥方式` and `注意盲区` (`[行动参考]`).
- **Why other approaches were dropped**: Radar-only (Option B) hides 7 of 8 dimensions behind clicks; text-only flow (Option C) loses instant comparative energy scanning across the 8 dimensions.

## The 8 Dimensions & Multi-Discipline Formula Basis
All scoring and prose generation live strictly in Layer-3 `src/engine/natalProfileEngine.ts` (zero astronomy/calendar formulas in React UI, zero edits to Gate-1 frozen files):
1. **财富能量 (`wealth`)**: BaZi 正财/偏财 & wealth element carrying capacity × ZiWei 财帛宫 & SiHua × Western Venus/Jupiter & 2nd/8th houses.
2. **身体能量 (`vitality`)**: BaZi Day Master root, Twelve Life Stage, climate & WuXing balance × ZiWei 疾厄宫 × Western Sun/Mars & 6th house. (Strictly stamina & rhythm awareness — zero medical diagnosis.)
3. **情感能量 (`emotion`)**: BaZi Day Branch (夫妻宫) & pillar harmony × ZiWei 夫妻/福德宫 × Western Moon/Venus & 5th/7th houses.
4. **逻辑思维 (`logic`)**: BaZi 印星/食伤/官杀 structure × ZiWei 命/福德 & 昌曲/化科 × Western Mercury dignity & 3rd/9th houses.
5. **核心天赋 (`talent`)**: BaZi Month-Branch Pattern & peak WuXing × ZiWei 命宫/身宫主星 × Top #1 planetary resonance profile.
6. **事业格局 (`career`)**: BaZi 官杀/月柱格局 × ZiWei 官禄宫 & 化权/化科 × Western Saturn/Mars/Sun & 10th/1st houses.
7. **贵人社交 (`social`)**: BaZi 比劫/年柱/地支合局 × ZiWei 交友/迁移宫 & 辅弼 × Western ASC/Jupiter/Venus & 7th/11th houses.
8. **抗压回血 (`resilience`)**: BaZi `balanceNeed` harmony & favorable recovery element × ZiWei 福德宫 × Western Saturn/Moon recharge style & 4th/12th houses.

## Non-Goals & Redlines
- Zero fatalism (`注定大富/必生重病/必离婚/克亲/大凶`), zero medical or investment advice, zero superstition.
- Strict `balanceNeed` adherence (never suggest `补木/增加木/缺木` for hot-dry charts such as Hangzhou 1978).
- Strict 3-layer visual tags (`[符号隐喻]` for natal tendencies, `[行动参考]` for leverage & blindspot cues).
- Mobile-first (`375px` & `390px` zero horizontal overflow, >= 44px expand tap targets).
