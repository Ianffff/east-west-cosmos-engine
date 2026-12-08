import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { NatalBasicProfilePanel } from '../src/components/LifeFire/NatalBasicProfilePanel';
import { BalanceNeedPanel } from '../src/components/ResonanceRadar/BalanceNeedPanel';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';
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
    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2027,
      transitMode: 'reference_year',
    });
    const model = buildSharePosterModel(bundle, { shareUrl: 'https://qkxq.famli.cn/' });

    expect(model.traitTags).toBeDefined();
    expect(model.traitTags!.length).toBe(3);
    expect(model.peakWindowStatusLabel).toMatch(/顺风机会期|减速避坑期/);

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
