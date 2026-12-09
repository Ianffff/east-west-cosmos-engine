import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { LifeFireSection } from '../src/components/LifeFire/LifeFireSection';
import { NatalBasicProfilePanel } from '../src/components/LifeFire/NatalBasicProfilePanel';
import { BalanceNeedPanel } from '../src/components/ResonanceRadar/BalanceNeedPanel';
import { RhythmTimelineSection } from '../src/components/Timeline/RhythmTimelineSection';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';
import {
  buildPlainWindowClosings,
  buildPlainWindowFocusHint,
  buildPlainWindowVerdict,
  classifyPlainWindowStance,
  stripOccultActionText,
  toPlainNatalCardCopy,
} from '../src/ui/plainLanguage';
import { buildSharePosterModel } from '../src/ui/sharePoster';
import type { BirthInput } from '../types/cosmos.schema';

const ROOT = path.resolve(__dirname, '..');
const REF_2027 = '2026-12-08T00:00:00.000Z';

const BEIJING_1988 = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
const HANGZHOU_1978 = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!;

const CASE_1998_FOLLOW: BirthInput = {
  year: 1998,
  month: 6,
  day: 15,
  hour: 11,
  minute: 30,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'female',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_1978_FOUR_WU: BirthInput = {
  year: 1978,
  month: 6,
  day: 13,
  hour: 11,
  minute: 30,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'male',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

describe('Phase 2 (V5.1): Default Minimalist Plain-Language Mode + Pro Mode Switch', () => {
  it('A.1–A.5 & C.1–C.8: defaults <App /> to Minimalist Plain-Language Mode free of academic tags, occult prefixes, death wording & misleading scores', () => {
    const html = renderToStaticMarkup(createElement(App));
    const visibleText = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

    // C.1–C.3: Plain-language header, 3-act nav & form labels
    expect(visibleText).toContain('你的出生星空与年度指南');
    expect(visibleText).toContain('填生日');
    expect(visibleText).toContain('我是谁');
    expect(visibleText).toContain('今年关键期');
    expect(visibleText).toContain('输入你的出生信息');
    expect(visibleText).toContain('生成我的专属画像');

    // A.1: Zero academic tier tags or reading-guide strip in default minimalist view
    expect(visibleText).not.toContain('[物理观测]');
    expect(visibleText).not.toContain('[符号隐喻]');
    expect(visibleText).not.toContain('[行动参考]');
    expect(visibleText).not.toContain('物理观测入口');
    expect(visibleText).not.toContain('阅读层次说明');

    // A.2: Act 3 plain-language action titles & zero occult/palace/flying-star prefixes
    expect(visibleText).toContain('建议做');
    expect(visibleText).toContain('避坑提醒');
    expect(visibleText).not.toMatch(
      /落实本命第|借流月紫微|化禄入|化忌入|巽宫·|艮宫·|乾宫·|坤宫·|五黄宜静|盛夏炎燥底色/,
    );

    // A.3: Simplified birth form hides duplicate coords, DaYun direction jargon & ancient Shichen names
    expect(visibleText).not.toContain('（大运顺逆）');
    expect(visibleText).not.toMatch(/39\.90°N/);
    expect(visibleText).not.toMatch(/未时|早子/);

    // A.4: Zero 死 wording and zero /100 score display on Act 3 window cards; uses clear green/amber stance pills
    expect(visibleText).not.toMatch(/长生死位|当令·死|十二长生「死」/);
    expect(visibleText).not.toContain('/100');
    expect(visibleText).toMatch(/顺风机会期|减速避坑期/);

    // A.5: No technical preview subtitles leaked on collapsed drawers
    expect(visibleText).not.toContain('晚子时流派与夏令时折返');
    expect(visibleText).not.toContain('流月十二长生');
    expect(visibleText).not.toContain('多脉共识度');

    // C.4 & C.5: Plain LifeFire subtitle & portrait without engineering/metaphysics jargon
    expect(visibleText).toContain('你的专属能量图腾');
    expect(visibleText).not.toContain('唯一拓扑指纹');
    expect(visibleText).not.toMatch(/流通\s*\d+%/);
    expect(visibleText).not.toContain('四维极光流形');
    expect(visibleText).not.toMatch(/辛金|土气独厚|昼生土星/);

    // C.6: Inverted core traits card grid — 3 front-facing cards (2 strengths + 1 blindspot) showing advice directly without clicking
    const frontCards = html.match(/<article class="simple-trait-card[^"]*"/g) ?? [];
    expect(frontCards).toHaveLength(3);
    expect(visibleText).toContain('王牌天赋');
    expect(visibleText).toContain('最需留意的盲区');
    expect(visibleText).toContain('怎么发挥');
    expect(visibleText).toContain('注意盲区');
    expect(visibleText).toContain('展开查看全部 8 项特质画像');

    // B.1–B.3: Pro Observatory consoles hidden by default
    expect(visibleText).not.toContain('3D 太阳系日心全景');
    expect(visibleText).not.toContain('±180天');
    expect(visibleText).not.toContain('查看全部星体精确星历');
    expect(visibleText).not.toContain('星盘三巨头');
    expect(visibleText).not.toContain('紫微本命');
    expect(visibleText).not.toContain('出生首年');
    expect(visibleText).not.toContain('自由探测任意一天');
    expect(visibleText).not.toContain('五脉典籍原盘');
    expect(visibleText).not.toContain('展开完整十年大运');
    expect(visibleText).not.toContain('跨文化历法科普注脚');
  });

  it('D.1–D.4: orders Minimalist 3-screen flow before Light 3D Easter Egg, includes prominent Pro switches & keeps default text lean', () => {
    const simpleHtml = renderToStaticMarkup(createElement(App));
    const proHtml = renderToStaticMarkup(createElement(App, { initialViewMode: 'pro' }));

    // Light 3D Solar System Easter Egg sits AFTER Act 3 in Minimalist Mode
    const act2Idx = simpleHtml.indexOf('id="act-2"');
    const act3Idx = simpleHtml.indexOf('id="act-3"');
    const easterEggIdx = simpleHtml.indexOf('id="solar-3d-easter-egg"');
    expect(act2Idx).toBeGreaterThan(-1);
    expect(act3Idx).toBeGreaterThan(act2Idx);
    expect(easterEggIdx).toBeGreaterThan(act3Idx);

    const simpleText = simpleHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const proText = proHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

    expect(simpleText).toContain('看看你出生那一刻，太阳系行星长什么样');
    expect(simpleText).toMatch(/太阳落在.+座/);
    expect(simpleText).toContain('切换到专业模式');
    expect(simpleText).toContain('生成我的专属分享海报');

    // Significant text slimming compared to Pro Mode
    expect(simpleText.length).toBeLessThan(proText.length * 0.6);
  });

  it('A.6: purifies 9:16 Share Poster model & canvas from codes/jargon and sanitizes download filename', async () => {
    // 2026 full-year peak for BEIJING_1988 (辛金 / 杀印相生) is 🟠 减速避坑期; 2027 rolling peak is 🟡 破局攻坚期 (verified below & in P1-4)
    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2027,
      focusedCalendarYear: 2026,
    });
    const model = buildSharePosterModel(bundle, { shareUrl: 'https://qkxq.famli.cn/' });

    expect(model.traitTags).toBeDefined();
    expect(model.traitTags!.length).toBe(3);
    expect(model.peakWindowStatusLabel).toMatch(/顺风机会期|减速避坑期/);

    const bundle2027 = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2027,
      transitMode: 'reference_year',
    });
    const model2027 = buildSharePosterModel(bundle2027, { shareUrl: 'https://qkxq.famli.cn/' });
    const peak2027 =
      bundle2027.rhythmV3.windows.find((w) => w.isAnnualPeak) ?? bundle2027.rhythmV3.windows[0]!;
    expect(model2027.peakWindowStatusLabel).toBe(classifyPlainWindowStance(peak2027).badge);

    const visiblePosterCopy = [
      model.title,
      model.temperamentTag,
      ...(model.traitTags ?? []),
      model.poeticSummary,
      ...model.topStrengths.map((s) => `${s.titleCn} ${s.styleArchetype}`),
      model.peakWindowLabel,
      model.peakWindowHeadline,
      model.peakWindowStatusLabel ?? '',
      model.peakFocusText ?? '',
    ].join(' | ');

    expect(visiblePosterCopy).not.toMatch(
      /唯一拓扑指纹|4D-K\(|流通\s*\d+%|辛金|杀印相生|多脉共识度/,
    );

    const posterSrc = fs.readFileSync(path.join(ROOT, 'src/ui/sharePoster.ts'), 'utf8');
    expect(posterSrc).not.toContain('唯一拓扑指纹 ${model.fingerprintCode}');

    // Filename sanitization strips `:`, `/`, parens, middle dots
    const posterMod = (await import('../src/ui/sharePoster')) as {
      sanitizePosterFilename?: (raw: string) => string;
    };
    expect(typeof posterMod.sanitizePosterFilename).toBe('function');
    const cleanName = posterMod.sanitizePosterFilename!('4D-K(2:2)·H4·土63/木16·112127');
    expect(cleanName).not.toMatch(/[:/\\()·\s]/);
    expect(cleanName.endsWith('.png')).toBe(true);
  });

  it('B.2 Expert Round-2 Guard: hides confusing 炎燥/宜降温 regular climate subtitle for Special Patterns (从势格 & 炎上专旺格) while keeping regular hot-dry charts intact', () => {
    for (const specialInput of [CASE_1998_FOLLOW, CASE_1978_FOUR_WU]) {
      const b = computeCosmosClientBundle(specialInput, {
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
      });
      const panelHtml = renderToStaticMarkup(
        createElement(BalanceNeedPanel, {
          balanceNeed: b.snapshot.layer2.balanceNeed,
          quantification: b.snapshot.layer2.quantification,
        }),
      );
      expect(panelHtml).not.toContain('炎燥（盛夏火炎土燥 · 宜润泽降温）');
      expect(panelHtml).toContain('特殊格局');

      const natalProHtml = renderToStaticMarkup(
        createElement(NatalBasicProfilePanel, {
          profile: b.natalProfileV4,
          balanceNeed: b.snapshot.layer2.balanceNeed,
          viewMode: 'pro',
        }),
      );
      expect(natalProHtml).not.toContain('盛夏炎燥');
    }

    // Regular Hangzhou 1978 hot-dry chart (16:00, with 申 branch) STILL displays regular 炎燥 climate guidance
    const hz = computeCosmosClientBundle(HANGZHOU_1978.input, {
      referenceUtcIso: REF_2027,
      transitMode: 'reference_year',
    });
    const hzPanelHtml = renderToStaticMarkup(
      createElement(BalanceNeedPanel, {
        balanceNeed: hz.snapshot.layer2.balanceNeed,
        quantification: hz.snapshot.layer2.quantification,
      }),
    );
    expect(hzPanelHtml).toContain('炎燥');
  });

  it('Pro Mode (<App initialViewMode="pro" />) preserves 100% of full Observatory panels, V5.0 features & switch-back button', () => {
    const proHtml = renderToStaticMarkup(createElement(App, { initialViewMode: 'pro' }));
    const proText = proHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

    // 3D Solar System is inside Act 1 (before Act 2) in Pro Mode
    const solarIdx = proHtml.indexOf('id="solar-3d-stage"');
    const act2Idx = proHtml.indexOf('id="act-2"');
    expect(solarIdx).toBeGreaterThan(-1);
    expect(act2Idx).toBeGreaterThan(solarIdx);

    expect(proText).toContain('[物理观测]');
    expect(proText).toContain('[符号隐喻]');
    expect(proText).toContain('[行动参考]');
    expect(proText).toContain('3D 太阳系日心全景');
    expect(proText).toContain('±180天');
    expect(proText).toContain('八字格局');
    expect(proText).toContain('紫微本命');
    expect(proText).toContain('出生首年');
    expect(proText).toContain('自由探测任意一天');
    expect(proText).toContain('展开完整十年大运');
    expect(proText).toContain('深度参考：跨文化历法科普注脚');
    expect(proText).toMatch(/切回极简版|极简版/);
  });
});

const CASE_1985_MALE: BirthInput = {
  year: 1985,
  month: 10,
  day: 10,
  hour: 12,
  minute: 0,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'male',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_2026_NEWBORN: BirthInput = {
  year: 2026,
  month: 12,
  day: 7,
  hour: 16,
  minute: 30,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'female',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_1988_1435: BirthInput = {
  ...BEIJING_1988.input,
  hour: 14,
  minute: 35,
};

const CASE_2090_FUTURE: BirthInput = {
  year: 2090,
  month: 6,
  day: 15,
  hour: 10,
  minute: 0,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'male',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

describe('V5.1 Three-Party Audit Patch: 4 P1s + 5 P2s', () => {
  it('P1-1: balances window stance polarity across charts, aligns verdict with badge, and deduplicates closing notes', () => {
    const bundles = [
      BEIJING_1988.input,
      HANGZHOU_1978.input,
      CASE_1985_MALE,
      CASE_1998_FOLLOW,
      ...BIRTH_PRESETS.slice(0, 4).map((p) => p.input),
    ].map((inp) =>
      computeCosmosClientBundle(inp, {
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
      }),
    );

    let opportunityCount = 0;
    let nonCautionCount = 0;

    for (const b of bundles) {
      for (const win of b.rhythmV3.windows) {
        const stance = classifyPlainWindowStance(win);
        if (stance.key === 'opportunity') opportunityCount += 1;
        if (stance.key !== 'caution') nonCautionCount += 1;

        // If verdict contains 顺势起飞 and is neither stressed nor a caution/pressure headline, stance must be opportunity
        if (
          win.archetype === 'breakthrough' &&
          win.oneLineVerdict.includes('顺势起飞') &&
          !win.evidenceSummary.includes('承压') &&
          !CAUTION_HEADLINE_RE.test(`${win.hookTitle} ${win.headline}`) &&
          win.synthesisV35?.convergence?.primaryFocus?.state !== 'tension_calibration' &&
          win.synthesisV35?.convergence?.primaryFocus?.state !== 'dialectic_turning'
        ) {
          expect(stance.key).toBe('opportunity');
        }

        // Rendered Simple Mode card verdict must NEVER say 顺势起飞 under a 🟠 减速避坑期 badge
        if (stance.key === 'caution') {
          const html = renderToStaticMarkup(
            createElement(RhythmTimelineSection, {
              snapshot: b.snapshot,
              rhythm: { ...b.rhythmV3, windows: [win], defaultFocusDayIndex: 0 },
              referenceUtcIso: REF_2027,
              transitMode: 'reference_year',
              viewMode: 'simple',
              onChangeReferenceDate: () => {},
              onChangeTransitMode: () => {},
            }),
          );
          expect(html).not.toContain('顺势起飞');
        }
      }
    }

    expect(opportunityCount).toBeGreaterThan(0);
    expect(nonCautionCount).toBeGreaterThan(3);

    // Closing summaries across a chart's 5 windows must be deduplicated (never 4x identical copy)
    for (const b of bundles) {
      if (b.rhythmV3.windows.length >= 3) {
        const closings = buildPlainWindowClosings(b.rhythmV3.windows);
        const vals = Array.from(closings.values());
        expect(new Set(vals).size).toBe(vals.length);
      }
    }
  });

  it('P1-2: syncs special-pattern vitality guard (no 忌燥过载) to Minimalist Mode Spotlight and all 8 cards', () => {
    for (const specialInput of [CASE_1998_FOLLOW, CASE_1978_FOUR_WU]) {
      const b = computeCosmosClientBundle(specialInput, {
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
      });
      const simpleHtml = renderToStaticMarkup(
        createElement(NatalBasicProfilePanel, {
          profile: b.natalProfileV4,
          balanceNeed: b.snapshot.layer2.balanceNeed,
          viewMode: 'simple',
        }),
      );
      expect(simpleHtml).not.toContain('忌燥过载');
      expect(simpleHtml).not.toContain('高燃快转 · 忌燥');
    }
  });

  it('P1-3: uses child-nurturing copy for newborn Act 2 and syncs birth_year Act 3 title & nurturing domains in Minimalist Mode', () => {
    const newbornBundle = computeCosmosClientBundle(CASE_2026_NEWBORN, {
      referenceUtcIso: REF_2027,
      transitMode: 'reference_year',
    });

    const newbornAct2Html = renderToStaticMarkup(
      createElement(LifeFireSection, {
        snapshot: newbornBundle.snapshot,
        lifeFire: newbornBundle.lifeFireV3,
        natalProfile: newbornBundle.natalProfileV4,
        currentFieldPercentages: newbornBundle.currentFieldPercentages,
        referenceUtcIso: REF_2027,
        viewMode: 'simple',
      }),
    );
    const newbornAct2Text = newbornAct2Html.replace(/<[^>]*>/g, ' ');
    expect(newbornAct2Text).not.toMatch(
      /产品设计|咨询顾问|职场|涨薪|跳槽|老板|金融|创业|副业|择偶|伴侣|高客单|溢价|融资|晋升/,
    );

    // Also verify all 8 dimensions in nurturing mode stay free of adult career/finance jargon
    for (const dim of newbornBundle.natalProfileV4.dimensions) {
      const copy = toPlainNatalCardCopy(dim, newbornBundle.natalProfileV4, { isNurturing: true });
      const combined = `${copy.titleCn} ${copy.archetype} ${copy.summary} ${copy.leverage} ${copy.watch}`;
      expect(combined).not.toMatch(
        /产品设计|咨询顾问|职场|涨薪|跳槽|老板|金融|创业|副业|择偶|伴侣|高客单|溢价|晋升/,
      );
    }

    // Adult birth_year mode viewed in Simple Mode Act 3
    const birthYearBundle = computeCosmosClientBundle(
      { ...BEIJING_1988.input, hour: 16, minute: 30 },
      {
        referenceUtcIso: REF_2027,
        transitMode: 'birth_year',
      },
    );
    const birthYearAct3Html = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: birthYearBundle.snapshot,
        rhythm: birthYearBundle.rhythmV3,
        referenceUtcIso: REF_2027,
        transitMode: 'birth_year',
        viewMode: 'simple',
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );
    const birthYearAct3Text = birthYearAct3Html.replace(/<[^>]*>/g, ' ');
    expect(birthYearAct3Text).toContain('出生首年');
    expect(birthYearAct3Text).not.toContain('未来一年重点看哪几天');
    expect(birthYearAct3Text).not.toContain('工作与事业节奏');
    expect(birthYearAct3Text).not.toContain('财务与资源回报');
    for (const w of birthYearBundle.rhythmV3.windows) {
      const hint = buildPlainWindowFocusHint(w);
      if (hint) {
        expect(hint).not.toContain('工作与事业节奏');
        expect(hint).not.toContain('财务与资源回报');
      }
    }
  });

  it('P1-4 & P2-1: eliminates all BaZi/ZiWei wealth leaks, awkward grammar, archaic words & every single 死 character in Minimalist Mode', () => {
    const inputs = [
      BEIJING_1988.input,
      CASE_1988_1435,
      CASE_1985_MALE,
      HANGZHOU_1978.input,
      CASE_1998_FOLLOW,
      ...BIRTH_PRESETS.map((p) => p.input),
    ];

    for (const inp of inputs) {
      const b = computeCosmosClientBundle(inp, {
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
      });
      for (const dim of b.natalProfileV4.dimensions) {
        const plain = toPlainNatalCardCopy(dim, b.natalProfileV4);
        const all = `${plain.titleCn} ${plain.archetype} ${plain.summary} ${plain.leverage} ${plain.watch}`;
        expect(all).not.toMatch(
          /日主|透偏财|财旺入库|紫微财帛|紫微·|每笔偏财|你的对作息|更看重需要|深睡蓄液|靠作品变现\s*[·・]\s*作品变现|越压越稳\s*[·・]\s*越压越稳|死/,
        );
      }
      for (const win of b.rhythmV3.windows) {
        const allWin = [
          win.oneLineVerdict,
          ...win.doList,
          ...win.avoidList,
          ...win.energyList,
        ]
          .map(stripOccultActionText)
          .join(' ');
        expect(allWin).not.toContain('死');
        expect(allWin).not.toContain('深睡蓄液');
      }
    }

    // Default <App /> SSR visible text must have zero 死 character
    const appText = renderToStaticMarkup(createElement(App))
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ');
    expect(appText).not.toContain('死');
  });

  it('P2-2, P2-3, P2-4 & P2-5: updates index.html title, widens desktop selects, adds clickable pre-birth recovery actions & fixes dominant_one header', () => {
    // P2-2: index.html title & og:title
    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(indexHtml).toContain('<title>乾坤星穹 · 你的出生星空与年度指南</title>');
    expect(indexHtml).toContain('property="og:title" content="乾坤星穹 · 你的出生星空与年度指南"');

    // P2-3: desktop birth form select width generous enough for 1988年 / 15日 / 30分
    const formCss = fs.readFileSync(
      path.join(ROOT, 'src/components/BirthInputForm/BirthInputForm.css'),
      'utf8',
    );
    expect(formCss).toMatch(/minmax\(9\dpx|minmax\(4\d\dpx/);

    // P2-4a: pre-birth observation on 1988 chart (ref=1980) provides clickable recovery button
    const preBirth1988 = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: '1980-01-01T00:00:00.000Z',
      transitMode: 'reference_year',
    });
    const preBirthHtml = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: preBirth1988.snapshot,
        rhythm: preBirth1988.rhythmV3,
        referenceUtcIso: '1980-01-01T00:00:00.000Z',
        transitMode: 'reference_year',
        viewMode: 'simple',
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );
    expect(preBirthHtml).toMatch(/<button[^>]*>[^<]*切回今年[^<]*<\/button>/);

    // P2-4b: future birth year 2090 provides clickable birth-year recovery button
    const future2090 = computeCosmosClientBundle(CASE_2090_FUTURE, {
      referenceUtcIso: REF_2027,
      transitMode: 'reference_year',
    });
    const futureHtml = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: future2090.snapshot,
        rhythm: future2090.rhythmV3,
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
        viewMode: 'simple',
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );
    expect(futureHtml).toMatch(/<button[^>]*>[^<]*出生首年[^<]*<\/button>/);

    // P2-5: dominant_one (炎上专旺格) displays 极旺成势（顺旺泄秀为主）
    const fourWu = computeCosmosClientBundle(CASE_1978_FOUR_WU, {
      referenceUtcIso: REF_2027,
      transitMode: 'reference_year',
    });
    const panelHtml = renderToStaticMarkup(
      createElement(BalanceNeedPanel, {
        balanceNeed: fourWu.snapshot.layer2.balanceNeed,
        quantification: fourWu.snapshot.layer2.quantification,
      }),
    );
    expect(panelHtml).toContain('极旺成势（顺旺泄秀为主）');
    expect(panelHtml).not.toContain('极旺（忌再助长过亢）');
  });
});

const CASE_1998_1112_MALE: BirthInput = {
  year: 1998,
  month: 11,
  day: 12,
  hour: 20,
  minute: 30,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'male',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_1988_MALE: BirthInput = {
  ...BEIJING_1988.input,
  gender: 'male',
};

const CAUTION_HEADLINE_RE = /承压|暗礁|警惕|减负|砍掉冗余|先做减法|防过载|检修|校准|边界/;

describe('V5.1 Final Polish: Stance-Headline Coherence, Zero Opening/Closing Duplication & Micro-Polishes', () => {
  it('Final-1: never pairs 🟢 顺风机会期 or 顺势起飞 with caution/pressure headlines while preserving genuine positive opportunity windows', () => {
    const targetInputs = [CASE_1985_MALE, CASE_1998_1112_MALE, CASE_1988_MALE, BEIJING_1988.input];
    let genuineOpportunityCount = 0;

    for (const inp of targetInputs) {
      const b = computeCosmosClientBundle(inp, {
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
      });
      for (const win of b.rhythmV3.windows) {
        const stance = classifyPlainWindowStance(win);
        const verdict = buildPlainWindowVerdict(win, stance);
        const heading = `${win.hookTitle} ${win.headline}`;

        if (CAUTION_HEADLINE_RE.test(heading)) {
          expect(stance.key).not.toBe('opportunity');
          expect(stance.badge).not.toContain('顺风机会期');
          expect(verdict).not.toContain('顺势起飞');
          expect(verdict).not.toContain('趁阻力最小');
        }
        if (stance.key === 'opportunity') {
          genuineOpportunityCount += 1;
        }
      }
    }

    // Genuine positive windows (e.g. 1998-11-12 格局打开 / 1985-10-10 & 1988 男 瓶颈松动) remain 🟢 顺风机会期
    expect(genuineOpportunityCount).toBeGreaterThanOrEqual(3);
  });

  it('Final-2: eliminates verbatim opening-verdict vs bottom closing-summary duplication on every single card', () => {
    const targetInputs = [CASE_1985_MALE, CASE_1998_1112_MALE, CASE_1988_MALE, BEIJING_1988.input];
    for (const inp of targetInputs) {
      const b = computeCosmosClientBundle(inp, {
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
      });
      const closings = buildPlainWindowClosings(b.rhythmV3.windows);
      for (const win of b.rhythmV3.windows) {
        const stance = classifyPlainWindowStance(win);
        const verdict = buildPlainWindowVerdict(win, stance);
        const closing = closings.get(win.id) ?? '';
        expect(closing).not.toBe(verdict);
        expect(closing.length).toBeGreaterThan(8);
        expect(verdict.includes(closing)).toBe(false);
        expect(closing.includes(verdict)).toBe(false);
      }
    }
  });

  it('Bonus Micro-Polishes: uses <1yr infant-tailored cues for newborns and avoids mixing 暂无特别波动时段 into pre-birth empty state', () => {
    const newbornBundle = computeCosmosClientBundle(CASE_2026_NEWBORN, {
      referenceUtcIso: REF_2027,
      transitMode: 'reference_year',
    });
    const infantAllCopy = newbornBundle.natalProfileV4.dimensions
      .map((d) => toPlainNatalCardCopy(d, newbornBundle.natalProfileV4, { isNurturing: true, isUnderOne: true }))
      .map((c) => `${c.summary} ${c.leverage} ${c.watch}`)
      .join(' ');
    expect(infantAllCopy).toMatch(/黑白卡注视|听觉安抚|轻柔抚触/);
    expect(infantAllCopy).not.toMatch(/涂鸦|角色扮演|收拾玩具/);

    const preBirth1988 = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: '1980-01-01T00:00:00.000Z',
      transitMode: 'reference_year',
    });
    const preBirthHtml = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: preBirth1988.snapshot,
        rhythm: preBirth1988.rhythmV3,
        referenceUtcIso: '1980-01-01T00:00:00.000Z',
        transitMode: 'reference_year',
        viewMode: 'simple',
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );
    expect(preBirthHtml).toContain('当前观测年份早于出生日期');
    expect(preBirthHtml).not.toContain('暂无特别波动时段');
  });

  it('V5.2 Poster & Adult Act 2 Regression: never flips yellow breakthrough to orange on poster and keeps adult Act 2 intact', () => {
    const b2052 = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2027,
      focusedCalendarYear: 2052,
    });
    const peak = b2052.rhythmV3.windows.find((w) => w.isAnnualPeak) ?? b2052.rhythmV3.windows[0]!;
    const stance = classifyPlainWindowStance(peak);
    const poster = buildSharePosterModel(b2052, { shareUrl: 'https://qkxq.famli.cn/' });
    expect(poster.peakWindowStatusLabel).toBe(stance.badge);
    expect(poster.peakWindowLabel).toContain('2052');
    expect(poster.peakWindowLabel).not.toContain('今年');
  });
});
