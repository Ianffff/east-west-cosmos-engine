import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import knowledge from '../src/data/knowledgeDict.json';
import { computeMetaphysicsFusionPayload } from '../src/engine/fusionRules';
import { computePhysicalAstroPayload } from '../src/engine/transits';
import type { BirthInput } from '../types/cosmos.schema';
import golden from './goldenCases.json';

const visibleAstroModules = ['time', 'ephemeris', 'transits'];
const outer = ['Uranus', 'Neptune', 'Pluto'] as const;
const forbiddenPhysical = /五行|八字|喜用神|吉凶|wu[\s_-]*xing|\bba[\s-]*zi\b|balanceNeed|resonanceWeight|dignityStatus/i;
const zodiacs = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];
const occidental = ['fire', 'earth', 'air', 'water'];
const expectedTermNames = [
  '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑', '立秋', '处暑', '白露',
  '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒', '立春', '雨水', '惊蛰',
] as const;
const jieMonths = [
  ['卯', 'wood', '震', '仲春'], ['辰', 'earth', '巽', '季春'], ['巳', 'fire', '巽', '孟夏'],
  ['午', 'fire', '离', '仲夏'], ['未', 'earth', '坤', '季夏'], ['申', 'metal', '坤', '孟秋'],
  ['酉', 'metal', '兑', '仲秋'], ['戌', 'earth', '乾', '季秋'], ['亥', 'water', '乾', '孟冬'],
  ['子', 'water', '坎', '仲冬'], ['丑', 'earth', '艮', '季冬'], ['寅', 'wood', '艮', '孟春'],
] as const;
const namedClaims = [
  /(?:白羊座|\bAries\b)\s*[：:=—-]?\s*(?:(?:的?本命)?(?:五行|元素|属性)\s*(?:为|是|属|[：:])?\s*)?(?:为|属(?:于)?|属于|是|is|equals|has)\s*[“"「]?\s*(?:木(?:属性|象|行)?|wood\b)/i,
  /(?:西方)?四元素(?:与|和|\s*[=:＝]\s*)(?:东方)?五行\s*(?:完全相同|一一对应|等同|等价|相等)/,
  /(?:西方)?四元素\s*[=＝]\s*(?:东方)?五行/,
  /\b(?:Western|four)\s+elements\s*(?:=|are equivalent to|are the same as)\s*(?:the\s+)?(?:five elements|wu[\s-]*xing)\b/i,
];

function records(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.flatMap(records);
  if (value === null || typeof value !== 'object') return [];
  const record = value as Record<string, unknown>;
  return [record, ...Object.values(record).flatMap(records)];
}

function physicalSample() {
  const fixture = golden.cases.find(({ id }) => id.startsWith('GC-17-'))!;
  return computePhysicalAstroPayload(fixture.input as BirthInput, fixture.aspectProbes![1]!.range);
}

describe('Cross-layer veto checks', () => {
  it.each(visibleAstroModules)('Layer 1 %s source has no interpretive vocabulary', (file) => {
    const source = readFileSync(new URL(`../src/engine/${file}.ts`, import.meta.url), 'utf8');
    expect(source.replace(/\bbazi_only\b/g, '')).not.toMatch(forbiddenPhysical);
  });

  it('keeps Layer 1 records free of interpretive keys and values', () => {
    const physical = physicalSample();
    expect(physical.time.trueSolarTime.usageScope).toBe('bazi_only');
    expect(physical.layer).toBe('layer1_physical');
    expect(JSON.stringify(physical).replace(/"bazi_only"/g, '""')).not.toMatch(forbiddenPhysical);
    for (const record of records(physical)) {
      for (const property of Object.keys(record)) {
        expect(property).not.toMatch(/(?:favorable|unfavorable)Elements|westernElement|dignity|zodiacId|ganZhi|dayMaster/i);
      }
    }
  });

  it('dictionary separates the four Western elements from seasonal WuXing', () => {
    const source = readFileSync(new URL('../src/data/knowledgeDict.json', import.meta.url), 'utf8');
    const parsed: unknown = JSON.parse(source);
    const nodes = records(parsed);
    const signRows = nodes.filter((record) => typeof record.zodiacId === 'string' && 'westernElement' in record);
    expect(new Set(signRows.map(({ zodiacId }) => zodiacId))).toEqual(new Set(zodiacs));
    expect(knowledge.zodiacSectors).toHaveLength(12);
    expect(knowledge.solarTerms24).toHaveLength(24);
    for (const row of signRows) {
      expect(row.westernElement, String(row.zodiacId)).toBe(occidental[zodiacs.indexOf(row.zodiacId as string) % 4]);
      expect(row).not.toHaveProperty('wuXing');
      expect(row).not.toHaveProperty('eastElement');
      expect(row).not.toHaveProperty('easternElement');
      if (row.zodiacId === 'Aries') {
        expect(row.westernElement).toBe('fire');
        expect(['wood', '木']).not.toContain(row.element);
        expect(row).not.toHaveProperty('wood');
      }
    }
    for (const claim of namedClaims) expect(source).not.toMatch(claim);
  });

  it.each(zodiacs.map((zodiacId, index) => ({ zodiacId, index })))(
    'G1-03 $zodiacId documents two different Jie months across its 30° sector',
    ({ zodiacId, index }) => {
      // The principal term opens the sign, and the next Jie switches the month at the midpoint.
      const start = index * 30;
      const middle = start + 15;
      const end = start + 30;
      const sector = knowledge.zodiacSectors[index]!;
      const termIndex = index * 2;
      const first = jieMonths[index]!;
      const second = jieMonths[(index + 1) % 12]!;
      const [firstBranch, firstElement, firstBagua] = first;
      const [secondBranch] = second;
      expect(sector).toMatchObject({
        zodiacId, sectorIndex: index, startLonDeg: start, endLonDeg: end,
        earthlyBranch: firstBranch, seasonalWuXing: firstElement, laterHeavenBagua: firstBagua,
        principalSolarTermCn: expectedTermNames[termIndex], principalSolarTermLonDeg: start,
        sectionalSolarTermCn: expectedTermNames[termIndex + 1], sectionalSolarTermLonDeg: middle,
      });
      expect(sector.anchorBranchRole).toMatch(/锚点.*星座起点/);
      expect(sector.anchorBranchRole).toContain(`${firstBranch}月与${secondBranch}月`);

      for (const [half, month, entryIndex, kind, rangeDeg] of [
        [sector.firstHalfJieMonth, first, termIndex, 'qi', [start, middle]],
        [sector.secondHalfJieMonth, second, termIndex + 1, 'jie', [middle, end]],
      ] as const) {
        const [earthlyBranch, seasonalWuXing, laterHeavenBagua, seasonQuarter] = month;
        const nameCn = expectedTermNames[entryIndex];
        const season = { earthlyBranch, seasonalWuXing, laterHeavenBagua, seasonQuarter };
        expect(knowledge.solarTerms24[entryIndex]).toMatchObject({
          ...season, zodiacId, index: entryIndex, kind, longitudeDeg: rangeDeg[0], nameCn,
        });
        expect(half).toMatchObject({ ...season, rangeDeg, solarTermCn: nameCn });
      }

      const note = sector.dimensionComplementNote;
      expect(note).toMatch(new RegExp(`${start}°[–—-]${middle}°[^。；]{0,40}${firstBranch}月`));
      expect(note).toMatch(new RegExp(`${middle}°[^。；]{0,25}${end}°[^。；]{0,40}${secondBranch}月`));
      const entireSectorAsMonth = new RegExp(
        `${start}°\\s*[–—至-]\\s*${end}°[^；。]{0,35}(?:全段|均|对应|等同于)[^；。]{0,18}[子丑寅卯辰巳午未申酉戌亥]月`,
      );
      expect(note).not.toMatch(entireSectorAsMonth);
    },
  );

  it('emits separate Aries modality and seasonal labels, without a WuXing assignment to the sign', () => {
    const physical = physicalSample();
    const sun = physical.geocentric.Sun;
    const chart = computeMetaphysicsFusionPayload({
      ...physical,
      geocentric: { ...physical.geocentric, Sun: { ...sun, apparentEclipticLongitudeDeg: 5 } },
    }, '2025-07-15T12:00:00.000Z');
    const alignment = chart.wheelAlignment.sunAlignment;
    expect(alignment).toMatchObject({ zodiacId: 'Aries', westernElement: 'fire', seasonalWuXing: 'wood' });
    expect(alignment).not.toHaveProperty('wuXing');
    expect(alignment).not.toHaveProperty('easternElement');
    for (const claim of namedClaims) expect(alignment.dimensionComplementNote).not.toMatch(claim);
  });

  it('outer planet changes affect their era positions without assigning or contributing WuXing', () => {
    const physical = physicalSample();
    const reference = '2025-07-15T12:00:00.000Z';
    const original = computeMetaphysicsFusionPayload(physical, reference);
    const geocentric = { ...physical.geocentric };
    for (const body of outer) {
      const state = geocentric[body];
      geocentric[body] = {
        ...state,
        apparentEclipticLongitudeDeg: (state.apparentEclipticLongitudeDeg + 137) % 360,
        isRetrograde: !state.isRetrograde,
        longitudeSpeedDegPerDay: -state.longitudeSpeedDegPerDay,
        altitudeDeg: -state.altitudeDeg,
        isAboveHorizon: state.altitudeDeg <= 0,
      };
    }
    const changed = computeMetaphysicsFusionPayload({ ...physical, geocentric }, reference);
    expect(changed.quantification).toEqual(original.quantification);
    expect(changed.balanceNeed).toEqual(original.balanceNeed);
    expect(changed.resonanceProfiles).toEqual(original.resonanceProfiles);
    const era = changed.wheelAlignment.macroEraContext.outerPlanetsEraLayer;
    expect(era.map((entry) => entry.body).sort()).toEqual([...outer].sort());
    for (const entry of era) {
      expect(entry.wuXingAssigned).toBe(false);
      expect(entry.apparentLongitudeDeg).toBeCloseTo(geocentric[entry.body].apparentEclipticLongitudeDeg, 8);
      expect(entry).not.toHaveProperty('wuXing');
      expect(entry).not.toHaveProperty('element');
      expect(entry).not.toHaveProperty('easternElement');
    }
  });
});

describe('Frontend and report prompt redlines', () => {
  const sourceRoot = new URL('../src/', import.meta.url);
  const frontendFiles = [
    'App.tsx',
    ...['components', 'ui'].flatMap((directory) =>
      readdirSync(new URL(`${directory}/`, sourceRoot), { encoding: 'utf8', recursive: true })
        .filter((file) => /\.tsx?$/.test(file))
        .map((file) => `${directory}/${file}`),
    ),
  ];

  function frontendAst(file: string) {
    const contents = readFileSync(new URL(file, sourceRoot), 'utf8');
    return ts.createSourceFile(file, contents, ts.ScriptTarget.Latest, true);
  }

  function walk(node: ts.Node, inspect: (node: ts.Node) => void): void {
    inspect(node);
    ts.forEachChild(node, (child) => walk(child, inspect));
  }

  it('keeps astronomy and calendrical libraries behind the engine', () => {
    const violations: string[] = [];
    for (const file of frontendFiles) {
      const source = frontendAst(file);
      walk(source, (node) => {
        const target = ts.isImportDeclaration(node) || ts.isExportDeclaration(node) ? node.moduleSpecifier
          : ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText(source) === 'require')
            ? node.arguments[0]
            : undefined;
        if (target && ts.isStringLiteralLike(target) && /^(?:astronomy-engine|lunar-javascript)(?:\/|$)/.test(target.text)) {
          violations.push(`${file}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1} ${target.text}`);
        }
      });
    }
    expect(violations).toEqual([]);
  });

  it('does not derive Julian dates, ephemeris coordinates or pillar values with frontend formulas', () => {
    const computedEngineField = /^(?:julianDate|apparentEclipticLongitudeDeg|longitudeSpeedDegPerDay|ascendantLonDeg|midheavenLonDeg|ganZhi)$/;
    const arithmetic = new Set([
      ts.SyntaxKind.PlusToken, ts.SyntaxKind.MinusToken, ts.SyntaxKind.AsteriskToken,
      ts.SyntaxKind.SlashToken, ts.SyntaxKind.PercentToken, ts.SyntaxKind.AsteriskAsteriskToken,
    ]);
    const violations: string[] = [];
    for (const file of frontendFiles) {
      const source = frontendAst(file);
      walk(source, (node) => {
        if (!ts.isPropertyAssignment(node) || !computedEngineField.test(node.name.getText(source))) return;
        let computesValue = false;
        walk(node.initializer, (expression) => {
          if (ts.isBinaryExpression(expression) && arithmetic.has(expression.operatorToken.kind)) computesValue = true;
        });
        if (computesValue) {
          violations.push(`${file}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1} ${node.getText(source)}`);
        }
      });
    }
    expect(violations).toEqual([]);
  });

  it('explicitly prohibits the four unsafe writing patterns and uses all three tags in the example', () => {
    const prompt = readFileSync(new URL('prompts/cosmology.md', sourceRoot), 'utf8');
    const prohibitions = prompt.match(/^## 禁用表达\s+([\s\S]*?)(?=^## )/m)?.[1] ?? '';
    expect(prohibitions).toMatch(/宿命.*恐吓/);
    expect(prohibitions).toMatch(/伪物理因果.*引力.*磁场/);
    expect(prohibitions).toMatch(/缺啥补啥.*缺木补木.*balanceNeed/);
    expect(prohibitions).toMatch(/诊断.*治疗.*投资.*买卖/);

    const example = prompt.match(/```text\n([\s\S]+?)\n```/)?.[1] ?? '';
    const entries = example.split('\n').filter((line) => line.trim() && !line.startsWith('#'));
    const tags = ['[物理观测]', '[符号隐喻]', '[行动参考]'];
    expect(new Set(entries.map((line) => line.match(/^\[[^\]]+\]/)?.[0]))).toEqual(new Set(tags));
    for (const line of entries) {
      expect(line).not.toMatch(/必破财|克亲|血光|灾厄|诸事不宜|注定失败|大凶|缺木补木|增加木元素/);
      if (line.startsWith('[物理观测]')) expect(line).not.toMatch(/五行|吉凶|宿命|庙旺|喜用|调候|共振/);
    }
  });
});
