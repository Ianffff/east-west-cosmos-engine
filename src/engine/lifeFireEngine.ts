import type {
  BaZiChart,
  ClassicalSevenBodyId,
  FivePlanetId,
  LifeFireAspectLinkV3,
  LifeFirePlanetNodeV3,
  LifeFireRibbonV3,
  LifeFireSignatureV3,
  MetaphysicsFusionPayload,
  PhysicalAstroPayload,
  WuXing,
} from '../../types/cosmos.schema';
import { composeLifeFireNarrative } from './lifeFireNarrativeDict';

const WUXING_KEYS: readonly WuXing[] = ['wood', 'fire', 'earth', 'metal', 'water'] as const;

const WUXING_CN: Record<WuXing, string> = {
  wood: '木',
  fire: '火',
  earth: '土',
  metal: '金',
  water: '水',
};

const GENERATES: Record<WuXing, WuXing> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

const CONTROLS: Record<WuXing, WuXing> = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

const SIX_HARMONIES = new Set<string>([
  '子丑', '丑子', '寅亥', '亥寅', '卯戌', '戌卯',
  '辰酉', '酉辰', '巳申', '申巳', '午未', '未午',
]);

const THREE_HARMONY_GROUPS: ReadonlyArray<readonly [string, string, string]> = [
  ['申', '子', '辰'],
  ['亥', '卯', '未'],
  ['寅', '午', '戌'],
  ['巳', '酉', '丑'],
];

const SIX_CLASHES = new Set<string>([
  '子午', '午子', '丑未', '未丑', '寅申', '申寅',
  '卯酉', '酉卯', '辰戌', '戌辰', '巳亥', '亥巳',
]);

const SIX_HARMS = new Set<string>([
  '子未', '未子', '丑午', '午丑', '寅巳', '巳寅',
  '卯辰', '辰卯', '申亥', '亥申', '酉戌', '戌酉',
]);

const PUNISHMENT_PAIRS = new Set<string>([
  '寅巳', '巳寅', '巳申', '申巳', '寅申', '申寅',
  '丑戌', '戌丑', '戌未', '未戌', '丑未', '未丑',
  '子卯', '卯子', '辰辰', '午午', '酉酉', '亥亥',
]);

const SEVEN_PLANETS: ReadonlyArray<{
  body: ClassicalSevenBodyId;
  cn: string;
  glyph: string;
  element: WuXing;
}> = [
  { body: 'Sun', cn: '太阳', glyph: '☉', element: 'fire' },
  { body: 'Moon', cn: '月亮', glyph: '☽', element: 'water' },
  { body: 'Mercury', cn: '水星', glyph: '☿', element: 'water' },
  { body: 'Venus', cn: '金星', glyph: '♀', element: 'metal' },
  { body: 'Mars', cn: '火星', glyph: '♂', element: 'fire' },
  { body: 'Jupiter', cn: '木星', glyph: '♃', element: 'wood' },
  { body: 'Saturn', cn: '土星', glyph: '♄', element: 'earth' },
];

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function angularSeparationDeg(aDeg: number, bDeg: number): number {
  const diff = Math.abs(aDeg - bDeg) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function scoreBaZiFlowAndClash(bazi: BaZiChart): {
  flowRaw: number;
  clashRaw: number;
  generatingHits: number;
  clashHits: number;
} {
  const pillars = [
    bazi.pillars.year,
    bazi.pillars.month,
    bazi.pillars.day,
    bazi.pillars.hour,
  ];
  const branches = pillars.map((p) => p.branch);
  const stems = pillars.map((p) => p.stemElement);

  let flowPoints = 0;
  let clashPoints = 0;
  let generatingHits = 0;
  let clashHits = 0;

  // 1. Within-pillar stem <-> branch generating / controlling flow
  for (const pillar of pillars) {
    if (
      GENERATES[pillar.stemElement] === pillar.branchElement ||
      GENERATES[pillar.branchElement] === pillar.stemElement
    ) {
      flowPoints += 1.0;
      generatingHits += 1;
    } else if (pillar.stemElement === pillar.branchElement) {
      flowPoints += 0.65;
    } else if (
      CONTROLS[pillar.stemElement] === pillar.branchElement ||
      CONTROLS[pillar.branchElement] === pillar.stemElement
    ) {
      clashPoints += 0.7;
    }
  }

  // 2. Adjacent stem-to-stem generating chain vs controlling tension
  for (let i = 0; i < stems.length - 1; i += 1) {
    const a = stems[i]!;
    const b = stems[i + 1]!;
    if (GENERATES[a] === b || GENERATES[b] === a) {
      flowPoints += 1.15;
      generatingHits += 1;
    } else if (CONTROLS[a] === b || CONTROLS[b] === a) {
      clashPoints += 0.85;
      clashHits += 1;
    }
  }

  // 3. Pairwise Earthly Branch harmonies vs six-clashes, punishments, six-harms
  for (let i = 0; i < branches.length; i += 1) {
    for (let j = i + 1; j < branches.length; j += 1) {
      const pair = `${branches[i]}${branches[j]}`;
      const adjacencyBoost = j - i === 1 ? 1.2 : 0.85;
      if (SIX_HARMONIES.has(pair)) {
        flowPoints += 1.2 * adjacencyBoost;
        generatingHits += 1;
      }
      if (SIX_CLASHES.has(pair)) {
        clashPoints += 1.7 * adjacencyBoost;
        clashHits += 1;
      }
      if (PUNISHMENT_PAIRS.has(pair)) {
        clashPoints += 1.25 * adjacencyBoost;
        clashHits += 1;
      }
      if (SIX_HARMS.has(pair)) {
        clashPoints += 0.75 * adjacencyBoost;
      }
    }
  }

  // 4. Three-Harmony branch resonance bonus
  const branchSet = new Set(branches);
  for (const group of THREE_HARMONY_GROUPS) {
    const matched = group.filter((b) => branchSet.has(b)).length;
    if (matched === 3) {
      flowPoints += 2.2;
      generatingHits += 2;
    } else if (matched === 2) {
      flowPoints += 0.9;
      generatingHits += 1;
    }
  }

  return {
    flowRaw: clamp01(flowPoints / 8.5),
    clashRaw: clamp01(clashPoints / 7.2),
    generatingHits,
    clashHits,
  };
}

function buildPlanetaryAspects(
  lons: readonly number[],
  flowBias: boolean,
): {
  links: LifeFireAspectLinkV3[];
  harmonyCount: number;
  tensionCount: number;
} {
  const links: LifeFireAspectLinkV3[] = [];
  let harmonyCount = 0;
  let tensionCount = 0;

  for (let i = 0; i < lons.length; i += 1) {
    for (let j = i + 1; j < lons.length; j += 1) {
      const sep = angularSeparationDeg(lons[i]!, lons[j]!);
      const fromBody = SEVEN_PLANETS[i]!.body;
      const toBody = SEVEN_PLANETS[j]!.body;

      if (sep <= 8) {
        links.push({
          fromIndex: i,
          toIndex: j,
          fromBody,
          toBody,
          kind: 'harmony',
          aspectDeg: 0,
          exactSepDeg: roundTo(sep, 2),
        });
        harmonyCount += 1;
      } else if (Math.abs(sep - 60) <= 6) {
        links.push({
          fromIndex: i,
          toIndex: j,
          fromBody,
          toBody,
          kind: 'harmony',
          aspectDeg: 60,
          exactSepDeg: roundTo(sep, 2),
        });
        harmonyCount += 1;
      } else if (Math.abs(sep - 120) <= 8) {
        links.push({
          fromIndex: i,
          toIndex: j,
          fromBody,
          toBody,
          kind: 'harmony',
          aspectDeg: 120,
          exactSepDeg: roundTo(sep, 2),
        });
        harmonyCount += 1;
      } else if (Math.abs(sep - 90) <= 8) {
        links.push({
          fromIndex: i,
          toIndex: j,
          fromBody,
          toBody,
          kind: 'tension',
          aspectDeg: 90,
          exactSepDeg: roundTo(sep, 2),
        });
        tensionCount += 1;
      } else if (Math.abs(sep - 180) <= 8) {
        links.push({
          fromIndex: i,
          toIndex: j,
          fromBody,
          toBody,
          kind: 'tension',
          aspectDeg: 180,
          exactSepDeg: roundTo(sep, 2),
        });
        tensionCount += 1;
      }
    }
  }

  // Ensure visual planetary dialogue even for charts with wide-orb placements
  if (links.length < 4) {
    const existingKeys = new Set(links.map((l) => `${l.fromIndex}-${l.toIndex}`));
    for (let i = 0; i < SEVEN_PLANETS.length && links.length < 6; i += 1) {
      const next = (i + 1) % SEVEN_PLANETS.length;
      const a = Math.min(i, next);
      const b = Math.max(i, next);
      const key = `${a}-${b}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);
      const sep = angularSeparationDeg(lons[a]!, lons[b]!);
      const kind: 'harmony' | 'tension' = flowBias ? 'harmony' : 'tension';
      links.push({
        fromIndex: a,
        toIndex: b,
        fromBody: SEVEN_PLANETS[a]!.body,
        toBody: SEVEN_PLANETS[b]!.body,
        kind,
        aspectDeg: flowBias ? 120 : 90,
        exactSepDeg: roundTo(sep, 2),
      });
    }
  }

  return { links, harmonyCount, tensionCount };
}

function allocateRibbons(
  weights: Record<WuXing, number>,
  dominant: WuXing,
  planetLons: readonly number[],
  flowScore: number,
  clashScore: number,
  lonHash: number,
): LifeFireRibbonV3[] {
  const TOTAL = 30;
  const nonZero = WUXING_KEYS.filter((k) => weights[k] > 0.01);
  const pool: WuXing[] = [];

  if (nonZero.length === 0) {
    for (let i = 0; i < TOTAL; i += 1) pool.push(dominant);
  } else {
    const counts: Record<WuXing, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    let assigned = 0;
    for (const key of nonZero) {
      const count = Math.max(2, Math.round((weights[key] / 100) * TOTAL));
      counts[key] = count;
      assigned += count;
    }

    // Rebalance strictly to 30 while preserving zero-element absence (e.g. 0% wood -> 0 wood ribbons)
    const sortedActive = [...nonZero].sort((a, b) => weights[b] - weights[a]);
    let guard = 0;
    while (assigned > TOTAL && guard < 100) {
      for (const key of sortedActive) {
        if (assigned <= TOTAL) break;
        if (counts[key] > 2) {
          counts[key] -= 1;
          assigned -= 1;
        }
      }
      guard += 1;
    }
    while (assigned < TOTAL) {
      counts[dominant] += 1;
      assigned += 1;
    }

    // Interleave ribbons across active elements so colors weave gracefully in 4D
    const remaining = { ...counts };
    while (pool.length < TOTAL) {
      let progressed = false;
      for (const key of sortedActive) {
        if (remaining[key] > 0 && pool.length < TOTAL) {
          pool.push(key);
          remaining[key] -= 1;
          progressed = true;
        }
      }
      if (!progressed) break;
    }
  }

  const counterSplit = clashScore > 0.55 ? 0.5 : clashScore > 0.32 ? 0.28 : 0.0;

  return pool.map((element, r) => {
    const frac = r / TOTAL;
    const lonDeg = planetLons[r % planetLons.length] ?? 0;
    const lonAnchorRad = (lonDeg * Math.PI) / 180;
    const basePhi = frac * Math.PI * 2 + lonAnchorRad;
    const shell = (r % 5) / 4;
    const cliffordBeta = 0.36 + ((r * 0.6180339887) % 1) * (0.62 + flowScore * 0.22);
    const isCounter = r / TOTAL < counterSplit && r % 2 === 1;
    const weightNorm = Math.max(0.35, Math.min(1.6, weights[element] / 22));

    return {
      id: r,
      element,
      basePhi: roundTo(basePhi, 5),
      shell: roundTo(shell, 4),
      cliffordBeta: roundTo(cliffordBeta, 5),
      isCounter,
      lonAnchorRad: roundTo(lonAnchorRad, 5),
      phase: roundTo(frac * Math.PI * 4 + (lonHash % (Math.PI * 2)), 5),
      weightNorm: roundTo(weightNorm, 4),
    };
  });
}

function resolveDominantClassicalPlanet(
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
  links: readonly LifeFireAspectLinkV3[],
  isDayChart: boolean,
): ClassicalSevenBodyId {
  const qizhengMap = new Map(
    layer2.wheelAlignment.sevenGovernorsAndFourRemainders.qizheng.map((entry) => [
      entry.body,
      entry,
    ]),
  );
  const aspectCounts = new Map<ClassicalSevenBodyId, number>();
  for (const link of links) {
    aspectCounts.set(link.fromBody, (aspectCounts.get(link.fromBody) ?? 0) + 1);
    aspectCounts.set(link.toBody, (aspectCounts.get(link.toBody) ?? 0) + 1);
  }

  let bestBody: ClassicalSevenBodyId = 'Sun';
  let bestScore = -Infinity;

  for (const meta of SEVEN_PLANETS) {
    const body = meta.body;
    const qz = qizhengMap.get(body);
    let score = 0;

    if (body === 'Sun' || body === 'Moon') {
      const sectBonus =
        (isDayChart && body === 'Sun') || (!isDayChart && body === 'Moon') ? 0.18 : 0;
      const horizonBonus = layer1.geocentric[body].isAboveHorizon ? 0.06 : 0;
      score = 1.06 + sectBonus + horizonBonus;
    } else {
      const rp = layer2.resonanceProfiles[body as FivePlanetId];
      score = rp ? rp.resonanceWeight : 1.0;
    }

    if (qz) {
      if (qz.dignity === 'domicile') score += 0.36;
      else if (qz.dignity === 'exaltation') score += 0.3;
      else if (qz.dignity === 'detriment') score -= 0.08;
      else if (qz.dignity === 'fall') score -= 0.12;

      if (qz.houseNumber === 1 || qz.houseNumber === 4 || qz.houseNumber === 7 || qz.houseNumber === 10) {
        score += 0.22;
      } else if (qz.houseNumber === 2 || qz.houseNumber === 5 || qz.houseNumber === 8 || qz.houseNumber === 11) {
        score += 0.08;
      }
    }

    score += (aspectCounts.get(body) ?? 0) * 0.09;

    if (score > bestScore) {
      bestScore = score;
      bestBody = body;
    }
  }

  return bestBody;
}

/**
 * Deterministically compiles a unique per-person 4D fine aurora silk signature
 * strictly from certified Layer 1 geocentric longitudes and Layer 2 BaZi/WuXing models.
 */
export function computeLifeFireSignature(
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
): LifeFireSignatureV3 {
  const { bazi, quantification, balanceNeed } = layer2;
  const weights: Record<WuXing, number> = {
    wood: roundTo(quantification.normalizedPercentages.wood, 1),
    fire: roundTo(quantification.normalizedPercentages.fire, 1),
    earth: roundTo(quantification.normalizedPercentages.earth, 1),
    metal: roundTo(quantification.normalizedPercentages.metal, 1),
    water: roundTo(quantification.normalizedPercentages.water, 1),
  };

  const planetLons = SEVEN_PLANETS.map(
    (p) => layer1.geocentric[p.body].apparentEclipticLongitudeDeg,
  );
  const { flowRaw, clashRaw } = scoreBaZiFlowAndClash(bazi);
  const { links, harmonyCount, tensionCount } = buildPlanetaryAspects(
    planetLons,
    flowRaw >= clashRaw,
  );

  const aspectTotal = Math.max(1, harmonyCount + tensionCount);
  const harmonyRatio = harmonyCount / aspectTotal;
  const tensionRatio = tensionCount / aspectTotal;

  // Blend BaZi structural flow/clash (70%) with natal 7-planet aspect texture (30%)
  const flowScore = roundTo(clamp01(0.12 + flowRaw * 0.68 + harmonyRatio * 0.2), 3);
  const clashScore = roundTo(clamp01(0.08 + clashRaw * 0.68 + tensionRatio * 0.24), 3);

  const sortedElements = [...WUXING_KEYS].sort(
    (a, b) => weights[b] - weights[a] || a.localeCompare(b),
  );
  const dominantElement = sortedElements[0]!;
  const secondaryElement = sortedElements[1]!;

  // Deterministic individual geometric hash from all 7 real longitudes + 4 BaZi pillars
  const pillarSeed = `${bazi.pillars.year.ganZhi}${bazi.pillars.month.ganZhi}${bazi.pillars.day.ganZhi}${bazi.pillars.hour.ganZhi}`;
  let pillarHash = 0;
  for (let i = 0; i < pillarSeed.length; i += 1) {
    pillarHash = (pillarHash * 31 + pillarSeed.charCodeAt(i)) % 9973;
  }
  const lonHash =
    planetLons.reduce((acc, lon, idx) => acc + lon * (idx + 1.37), 0) + pillarHash * 0.13;

  const knotP = 1 + (Math.floor(lonHash / 73) % 3);
  const knotQ =
    clashScore > 0.52
      ? 2 + (Math.floor(lonHash / 41) % 3)
      : 1 + (Math.floor(lonHash / 53) % 2);
  const lobeHarmonic =
    2 + Math.round(clashScore * 4) + (Math.floor((planetLons[0] ?? 0) / 90) % 2);
  const pinchAmp = roundTo(0.06 + clashScore * 0.22 + tensionRatio * 0.08, 4);
  const eccentricity = roundTo(0.7 + (weights[dominantElement] / 100) * 0.36, 4);

  const xwSpeed = roundTo(0.34 + clashScore * 0.26, 4);
  const ywSpeed = roundTo(
    (flowScore >= clashScore ? 0.26 : -0.32) + (((lonHash % 10) - 5) * 0.011),
    4,
  );
  const zwSpeed = roundTo(0.2 + tensionRatio * 0.16, 4);

  const ribbons = allocateRibbons(
    weights,
    dominantElement,
    planetLons,
    flowScore,
    clashScore,
    lonHash,
  );

  const planets4D: LifeFirePlanetNodeV3[] = SEVEN_PLANETS.map((meta, idx) => {
    const lonDeg = planetLons[idx] ?? 0;
    const rad = (lonDeg * Math.PI) / 180;
    const latDeg = layer1.geocentric[meta.body].apparentEclipticLatitudeDeg;
    const latRad = Math.max(-0.45, Math.min(0.45, (latDeg * Math.PI) / 180)) + (idx - 3) * 0.14;
    const wCoord = Math.cos(rad * 1.5 + idx * 0.8) * 0.55;
    const rad3 = 0.92 + (idx % 3) * 0.07;

    return {
      body: meta.body,
      cn: meta.cn,
      glyph: meta.glyph,
      element: meta.element,
      lonDeg: roundTo(lonDeg, 2),
      v4: [
        roundTo(Math.cos(rad) * Math.cos(latRad) * rad3, 4),
        roundTo(Math.sin(rad) * Math.cos(latRad) * rad3, 4),
        roundTo(Math.sin(latRad) * rad3, 4),
        roundTo(wCoord, 4),
      ],
    };
  });

  const sunLonCode = Math.floor(planetLons[0] ?? 0)
    .toString()
    .padStart(3, '0');
  const moonLonCode = Math.floor(planetLons[1] ?? 0)
    .toString()
    .padStart(3, '0');
  const fingerprintCode = `4D-K(${knotP}:${knotQ})·H${lobeHarmonic}·${WUXING_CN[dominantElement]}${Math.round(weights[dominantElement])}/${WUXING_CN[secondaryElement]}${Math.round(weights[secondaryElement])}·${sunLonCode}${moonLonCode}`;

  const baziPillarsLabel = `${bazi.pillars.year.ganZhi} · ${bazi.pillars.month.ganZhi} · ${bazi.pillars.day.ganZhi} · ${bazi.pillars.hour.ganZhi}`;
  const isHotDryAntiWood =
    balanceNeed.seasonalClimate === 'hot_dry' && balanceNeed.antiNaiveDeficiencyTriggered;
  const isDayChart = layer1.geocentric.Sun.isAboveHorizon;
  const dominantPlanet = resolveDominantClassicalPlanet(layer1, layer2, links, isDayChart);

  const { title, temperamentTag, poeticDescription } = composeLifeFireNarrative({
    dayMasterStem: bazi.dayMaster.stem,
    dominant: dominantElement,
    secondary: secondaryElement,
    weights,
    flowScore,
    clashScore,
    harmonyCount,
    tensionCount,
    dominantPlanet,
    isDayChart,
    seasonalClimate: balanceNeed.seasonalClimate,
    isHotDryAntiWood,
  });

  return {
    fingerprintCode,
    title,
    baziPillarsLabel,
    temperamentTag,
    poeticDescription,
    tag: '[符号隐喻]',
    flowScore,
    clashScore,
    dominantElement,
    secondaryElement,
    weights,
    knotP,
    knotQ,
    lobeHarmonic,
    pinchAmp,
    eccentricity,
    xwSpeed,
    ywSpeed,
    zwSpeed,
    ribbons,
    planets4D,
    links,
    aspectHarmonyCount: harmonyCount,
    aspectTensionCount: tensionCount,
  };
}
