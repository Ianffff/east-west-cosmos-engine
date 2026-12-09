/**
 * Shared Homologous Eastern Period Core (V5.2)
 *
 * Single source of truth consumed by BOTH `rhythmV3Engine.ts` (365-day micro rhythm)
 * and `lifelongCurveEngine.ts` (0–85 year macro waveform) so macro and micro layers
 * always evaluate WuXing balance affinity, DaXian palace quality, and GanZhi interactions
 * with identical classical weights and zero drift.
 */

import type {
  BalanceNeedProfile,
  WuXing,
  ZiWeiChartV35,
  ZiWeiDaXianCycle,
  ZiWeiSiHuaHit,
  ZiWeiStarBrightness,
} from '../../types/cosmos.schema';

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const BRANCHES = [
  '子',
  '丑',
  '寅',
  '卯',
  '辰',
  '巳',
  '午',
  '未',
  '申',
  '酉',
  '戌',
  '亥',
] as const;

export const STEM_ELEMENT: Readonly<Record<string, WuXing>> = {
  甲: 'wood',
  乙: 'wood',
  丙: 'fire',
  丁: 'fire',
  戊: 'earth',
  己: 'earth',
  庚: 'metal',
  辛: 'metal',
  壬: 'water',
  癸: 'water',
};

export const BRANCH_ELEMENT: Readonly<Record<string, WuXing>> = {
  子: 'water',
  丑: 'earth',
  寅: 'wood',
  卯: 'wood',
  辰: 'earth',
  巳: 'fire',
  午: 'fire',
  未: 'earth',
  申: 'metal',
  酉: 'metal',
  戌: 'earth',
  亥: 'water',
};

export const WUXING_CONTROLS: Readonly<Record<WuXing, WuXing>> = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

export const STEM_COMBINE_MAP: Readonly<Record<string, string>> = {
  甲: '己',
  己: '甲',
  乙: '庚',
  庚: '乙',
  丙: '辛',
  辛: '丙',
  丁: '壬',
  壬: '丁',
  戊: '癸',
  癸: '戊',
};

export const BRANCH_CLASH_MAP: Readonly<Record<string, string>> = {
  子: '午',
  午: '子',
  丑: '未',
  未: '丑',
  寅: '申',
  申: '寅',
  卯: '酉',
  酉: '卯',
  辰: '戌',
  戌: '辰',
  巳: '亥',
  亥: '巳',
};

export const BRANCH_HARMONY_MAP: Readonly<Record<string, string>> = {
  子: '丑',
  丑: '子',
  寅: '亥',
  亥: '寅',
  卯: '戌',
  戌: '卯',
  辰: '酉',
  酉: '辰',
  巳: '申',
  申: '巳',
  午: '未',
  未: '午',
};

/** Classical Three-Harmony (三合局) & Three-Meeting (三会方局) groups */
export const SANHE_GROUPS: ReadonlyArray<{
  branches: readonly [string, string, string];
  element: WuXing;
  label: string;
}> = [
  { branches: ['申', '子', '辰'], element: 'water', label: '申子辰三合水局' },
  { branches: ['亥', '卯', '未'], element: 'wood', label: '亥卯未三合木局' },
  { branches: ['寅', '午', '戌'], element: 'fire', label: '寅午戌三合火局' },
  { branches: ['巳', '酉', '丑'], element: 'metal', label: '巳酉丑三合金局' },
];

export const SANHUI_GROUPS: ReadonlyArray<{
  branches: readonly [string, string, string];
  element: WuXing;
  label: string;
}> = [
  { branches: ['寅', '卯', '辰'], element: 'wood', label: '寅卯辰三会木方' },
  { branches: ['巳', '午', '未'], element: 'fire', label: '巳午未三会火方' },
  { branches: ['申', '酉', '戌'], element: 'metal', label: '申酉戌三会金方' },
  { branches: ['亥', '子', '丑'], element: 'water', label: '亥子丑三会水方' },
];

/** Classical Complete Three-Punishments (寅巳申无恩之刑 / 丑戌未恃势之刑) */
export const FULL_SANXING_GROUPS: ReadonlyArray<{
  branches: readonly [string, string, string];
  label: string;
}> = [
  { branches: ['寅', '巳', '申'], label: '寅巳申三刑' },
  { branches: ['丑', '戌', '未'], label: '丑戌未三刑' },
];

/** Modern Zhongzhou / mainstream Ten-Stem SiHua table [化禄, 化权, 化科, 化忌] */
export const ZIWEI_SIHUA_TABLE: Readonly<
  Record<string, readonly [string, string, string, string]>
> = {
  甲: ['廉贞', '破军', '武曲', '太阳'],
  乙: ['天机', '天梁', '紫微', '太阴'],
  丙: ['天同', '天机', '文昌', '廉贞'],
  丁: ['太阴', '天同', '天机', '巨门'],
  戊: ['贪狼', '太阴', '右弼', '天机'],
  己: ['武曲', '贪狼', '天梁', '文曲'],
  庚: ['太阳', '武曲', '太阴', '天同'],
  辛: ['巨门', '太阳', '文曲', '文昌'],
  壬: ['天梁', '紫微', '左辅', '武曲'],
  癸: ['破军', '巨门', '太阴', '贪狼'],
};

export const ZIWEI_BRIGHTNESS_SCORE: Readonly<Record<ZiWeiStarBrightness, number>> = {
  庙: 2.0,
  旺: 1.4,
  得: 0.7,
  利: 0.3,
  平: 0,
  不: -0.6,
  陷: -1.2,
};

/**
 * O(1) sexagenary stem-branch lookup for any BaZi year (e.g. 1984 -> 甲子, 2175 -> 乙亥).
 */
export function getAnnualGanZhiForBaziYear(baziYear: number): {
  stem: string;
  branch: string;
  ganZhi: string;
} {
  const sIdx = (((baziYear - 4) % 10) + 10) % 10;
  const bIdx = (((baziYear - 4) % 12) + 12) % 12;
  const stem = STEMS[sIdx]!;
  const branch = BRANCHES[bIdx]!;
  return { stem, branch, ganZhi: `${stem}${branch}` };
}

/**
 * Signed balance affinity in [-1, +1] for an element against a chart's BalanceNeedProfile.
 * Shared verbatim between rhythmV3Engine (micro) and lifelongCurveEngine (macro).
 */
export function climateAffinity(balance: BalanceNeedProfile, element: WuXing): number {
  const pref =
    Number(balance.favorableElements.includes(element)) -
    Number(balance.unfavorableElements.includes(element));
  return 0.8 * balance.scores[element] + 0.2 * pref;
}

/**
 * Computes combined pillar affinity (0.40 * stem + 0.60 * branch) in [-1, +1].
 */
export function computePillarAffinity(
  balance: BalanceNeedProfile,
  stem: string,
  branch: string,
): number {
  const sEl = STEM_ELEMENT[stem];
  const bEl = BRANCH_ELEMENT[branch];
  const sScore = sEl ? climateAffinity(balance, sEl) : 0;
  const bScore = bEl ? climateAffinity(balance, bEl) : 0;
  return 0.4 * sScore + 0.6 * bScore;
}

/**
 * True when two heavenly stems mutually clash/control each other (天干相克, e.g. 甲庚 / 丙壬 / 戊甲).
 */
export function isStemClash(stemA: string, stemB: string): boolean {
  const elA = STEM_ELEMENT[stemA];
  const elB = STEM_ELEMENT[stemB];
  if (!elA || !elB) return false;
  return WUXING_CONTROLS[elA] === elB || WUXING_CONTROLS[elB] === elA;
}

/**
 * True when two pillars form TianKeDiChong (天克地冲: stems mutually control + branches 6-clash).
 */
export function isTianKeDiChong(
  a: { stem: string; branch: string },
  b: { stem: string; branch: string },
): boolean {
  return isStemClash(a.stem, b.stem) && BRANCH_CLASH_MAP[a.branch] === b.branch;
}

/**
 * True when two pillars form TianHeDiHe (天合地合: stems 5-combine + branches 6-combine).
 */
export function isTianHeDiHe(
  a: { stem: string; branch: string },
  b: { stem: string; branch: string },
): boolean {
  return STEM_COMBINE_MAP[a.stem] === b.stem && BRANCH_HARMONY_MAP[a.branch] === b.branch;
}

/**
 * Classically grounded ZiWei DaXian palace quality score in [-4.5, +4.5]
 * combining active DaXian palace star brightness (70% weight if borrowed empty palace),
 * auspicious vs malefic star net balance, and DaXian SiHua core-palace resonance.
 */
export function computeDaXianPalaceQuality(
  ziweiChart: ZiWeiChartV35,
  activeDaXian: ZiWeiDaXianCycle | null | undefined,
  daxianSiHuaOverride?: ZiWeiSiHuaHit[],
): number {
  if (!activeDaXian) return 0;
  const palace = ziweiChart.palaces.find((p) => p.branch === activeDaXian.branch);
  if (!palace) return 0;

  let starScore = 0;
  if (palace.majorStars.length > 0) {
    const scores = palace.majorStars.map(
      (s) => ZIWEI_BRIGHTNESS_SCORE[palace.majorStarBrightness?.[s] ?? '平'] ?? 0,
    );
    starScore = scores.reduce((a, b) => a + b, 0) / scores.length;
  } else if (palace.isBorrowedEmptyPalace && (palace.borrowedMajorStars?.length ?? 0) > 0) {
    const oppIdx = (ziweiChart.palaces.indexOf(palace) + 6) % 12;
    const opp = ziweiChart.palaces[oppIdx];
    const scores = (palace.borrowedMajorStars ?? []).map(
      (s) => ZIWEI_BRIGHTNESS_SCORE[opp?.majorStarBrightness?.[s] ?? '平'] ?? 0,
    );
    starScore = (scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length)) * 0.7;
  }

  const auspBonus = Math.min(2.6, (palace.auspiciousStars?.length ?? 0) * 0.7);
  const malPenalty = Math.min(3.0, (palace.maleficStars?.length ?? 0) * 0.8);
  const corePalaces = new Set(['命宫', '官禄', '财帛', '夫妻']);
  const siHuaList = daxianSiHuaOverride ?? activeDaXian.siHua ?? [];
  let siHuaNet = 0;
  for (const h of siHuaList) {
    if (!corePalaces.has(h.natalPalace)) continue;
    if (h.type === '化禄' || h.type === '化权') siHuaNet += 0.75;
    else if (h.type === '化忌') siHuaNet -= 1.0;
  }

  return Math.max(-4.5, Math.min(4.5, starScore + auspBonus - malPenalty + siHuaNet));
}
