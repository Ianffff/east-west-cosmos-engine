import historicalEpochs from '../data/historicalEpochs.json';
import type {
  HistoricalBenchmarkItem,
  HistoricalThreeCultureComparison,
  MetaphysicsFusionPayload,
  OuterPlanetId,
  PhysicalAstroPayload,
  WesternElement,
  ZodiacSignId,
} from '../../types/cosmos.schema';

interface SanyuanEpochDictEntry {
  eraTitle: string;
  periodLabel: string;
  classicalCitation: string;
  historicalBenchmarks: HistoricalBenchmarkItem[];
  contemporaryObservation: string;
}

interface JupiterSaturnEpochDictEntry {
  eraTitle: string;
  periodLabel: string;
  classicalCitation: string;
  historicalBenchmarks: HistoricalBenchmarkItem[];
  contemporaryObservation: string;
}

interface OuterPlanetDictEntry {
  bodyCn: string;
  nonWuXingNote: string;
  zodiacParallels: Record<ZodiacSignId, string>;
}

const SANYUAN_DICT = historicalEpochs.sanyuanJiuyun as Record<string, SanyuanEpochDictEntry>;
const JUPITER_SATURN_DICT = historicalEpochs.jupiterSaturnEras as Record<
  WesternElement,
  JupiterSaturnEpochDictEntry
>;
const OUTER_BODIES_DICT = historicalEpochs.outerPlanets.bodies as Record<
  OuterPlanetId,
  OuterPlanetDictEntry
>;

const WESTERN_ELEMENT_LABEL: Record<WesternElement, string> = {
  air: '风象',
  earth: '土象',
  fire: '火象',
  water: '水象',
};

/**
 * Builds the V2 three-culture historical & classical epoch comparison strictly from
 * Layer 1 & Layer 2 payloads and `src/data/historicalEpochs.json`.
 *
 * Redlines enforced:
 * - Zero raw code jargon (`wuXingAssigned`, `setSect`, `PhysicalAstroPayload`, etc.)
 * - Zero pseudo-equivalence between Eastern WuXing and Western 4 elements
 * - Zero fatalism, medical, or financial advice
 */
export function buildHistoricalThreeCultureComparison(
  physical: PhysicalAstroPayload,
  fusion: MetaphysicsFusionPayload,
): HistoricalThreeCultureComparison {
  const { sanyuanJiuyun, jupiterSaturnEra, outerPlanetsEraLayer } =
    fusion.wheelAlignment.macroEraContext;

  // 1. Eastern Sanyuan Jiuyun (20-year macro rhythm)
  const sanyuanKey = String(sanyuanJiuyun.currentPeriodNumber);
  const sanyuanMeta = SANYUAN_DICT[sanyuanKey] ?? SANYUAN_DICT['9']!;
  const birthPeriodBridge =
    sanyuanJiuyun.birthPeriodNumber === sanyuanJiuyun.currentPeriodNumber
      ? `您出生于本运「${sanyuanJiuyun.birthLabel}」，与当下二十年周期同频生长。`
      : `您的本命时空底色始于「${sanyuanJiuyun.birthLabel}」，如今行进至「${sanyuanJiuyun.currentLabel}」（${sanyuanJiuyun.currentRangeYears[0]}–${sanyuanJiuyun.currentRangeYears[1]}），正处于跨运迁移的观察窗口。`;

  const easternSanyuan: HistoricalThreeCultureComparison['easternSanyuan'] = {
    eraTitle: sanyuanMeta.eraTitle,
    periodLabel: `${sanyuanJiuyun.currentLabel}（${sanyuanJiuyun.currentRangeYears[0]}–${sanyuanJiuyun.currentRangeYears[1]}）`,
    rangeYears: [sanyuanJiuyun.currentRangeYears[0], sanyuanJiuyun.currentRangeYears[1]],
    classicalCitation: sanyuanMeta.classicalCitation,
    historicalBenchmarks: sanyuanMeta.historicalBenchmarks.map((item) => ({ ...item })),
    contemporaryObservation: `${birthPeriodBridge}${sanyuanMeta.contemporaryObservation}`,
  };

  // 2. Western Jupiter-Saturn Elemental Era (~200-year macro rhythm)
  const jsElement = jupiterSaturnEra.element;
  const jsMeta = JUPITER_SATURN_DICT[jsElement] ?? JUPITER_SATURN_DICT.air;
  const westernJupiterSaturn: HistoricalThreeCultureComparison['westernJupiterSaturn'] = {
    eraTitle: jsMeta.eraTitle,
    periodLabel: `${jupiterSaturnEra.label}（${jupiterSaturnEra.rangeYears[0]}–${jupiterSaturnEra.rangeYears[1]}）`,
    rangeYears: [jupiterSaturnEra.rangeYears[0], jupiterSaturnEra.rangeYears[1]],
    classicalCitation: jsMeta.classicalCitation,
    historicalBenchmarks: jsMeta.historicalBenchmarks.map((item) => ({ ...item })),
    contemporaryObservation: jsMeta.contemporaryObservation,
  };

  // 3. Modern Outer Planets Generational Layer (Uranus / Neptune / Pluto, outside WuXing)
  const placements: HistoricalThreeCultureComparison['modernOuterPlanets']['placements'] =
    outerPlanetsEraLayer.map((item) => {
      const bodyMeta = OUTER_BODIES_DICT[item.body];
      const exactLon = physical.geocentric[item.body].apparentEclipticLongitudeDeg;
      const baseParallel =
        bodyMeta.zodiacParallels[item.zodiacId] ??
        `${bodyMeta.bodyCn}行经${item.zodiacCn}的百年世代脉络，映照集体思潮与社会结构的长程演进。`;
      const parallel = `${baseParallel}（据近代天文回归黄经周期所作事后历史对照，非因果推断）`;

      return {
        body: item.body,
        bodyCn: bodyMeta.bodyCn,
        zodiacCn: item.zodiacCn,
        apparentLongitudeDeg: exactLon,
        historicalParallel: parallel,
        nonWuXingNote: bodyMeta.nonWuXingNote,
      };
    });

  const modernOuterPlanets: HistoricalThreeCultureComparison['modernOuterPlanets'] = {
    title: historicalEpochs.outerPlanets.title,
    summary: historicalEpochs.outerPlanets.summary,
    placements,
  };

  // 4. Cross-Culture Synthesis (resonance & difference across the 3 lenses)
  const jsElementCn = WESTERN_ELEMENT_LABEL[jsElement];
  const outerSignature = placements
    .map((p) => `${p.bodyCn}${p.zodiacCn}`)
    .join('、');

  const resonanceLine =
    sanyuanJiuyun.currentPeriodNumber === 9 && jsElement === 'air'
      ? '当下东方「下元九运离火运」（2024–2043）与西方「木土大合风象时代」（2020–2199）形成罕见的跨文明共振：离卦象光明、光电与心智明晰，风象重信息网络、思想连接与协同范式，二者共同指向从重资产扩张向算力、知识与精神辨识力跃迁的长期背景。'
      : `当下东方处于「${sanyuanJiuyun.currentLabel}」（${sanyuanJiuyun.currentRangeYears[0]}–${sanyuanJiuyun.currentRangeYears[1]}），西方木土大合则处于「${jsElementCn}时代」（${jupiterSaturnEra.rangeYears[0]}–${jupiterSaturnEra.rangeYears[1]}），两套周期分别从二十年人文气运与两百年元素象限给出互补坐标。`;

  const crossCultureSynthesis =
    `${resonanceLine}` +
    `同时需辨明三套文明刻度的差异：东方三元九运以固定二十年与《周易》卦象观察代际起承，西方大合论以可观测的木土二十年会合与约两百年象限迁移丈量文明转向（四元素与东方五行分属不同维度，绝不画等号），而本命盘中的现代远行星落座（${outerSignature}）仅作百年世代背景、不入传统五行。` +
    '把这三层宏观坐标当作理解时代浪潮的望远镜，能帮助我们看清自身所处的历史位置，并在变化中保持清醒节奏与自主选择。';

  return {
    easternSanyuan,
    westernJupiterSaturn,
    modernOuterPlanets,
    crossCultureSynthesis,
    tag: '[符号隐喻]',
  };
}
