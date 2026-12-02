import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BirthInputForm } from '../src/components/BirthInputForm/BirthInputForm';
import { CosmosCompass } from '../src/components/Compass/CosmosCompass';
import { HeliocentricOrrery } from '../src/components/Compass/HeliocentricOrrery';
import { CosmologyPanel } from '../src/components/CosmologyPanel/CosmologyPanel';
import { ResonanceRadarSection } from '../src/components/ResonanceRadar/ResonanceRadarSection';
import { DualTrackTimeline } from '../src/components/Timeline/DualTrackTimeline';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { resolveBirthTime } from '../src/engine/time';
import { BIRTH_PRESETS, computeCosmosClientBundle, computeShiftedCompassState, computeShiftedEphemeris } from '../src/ui/cosmosClient';
import { find as browserFind } from '../src/ui/geoTzBrowser';
import type { BirthInput } from '../types/cosmos.schema';
import golden from './goldenCases.json';

const reference = '2025-03-01T00:00:00.000Z';
const shortRange = { startUtc: reference, endUtc: '2025-04-20T00:00:00.000Z' };
const nonfiniteAttribute = /(?:d|x|y|cx|cy|points|width|height)="[^"]*\b(?:NaN|Infinity|undefined)\b/;
const foldPreset = BIRTH_PRESETS.find(({ id }) => id === 'beijing-1991-dst-fold')!;
const historicalOffsets = [
  {
    zone: 'Asia/Shanghai', year: 1900, month: 1, day: 15, latitude: 31.2304, longitude: 121.4737,
    civil: '1900-01-15T12:00:00+08:05:43', utc: '1900-01-15T03:54:17.000Z',
  },
  {
    zone: 'Africa/Monrovia', year: 1972, month: 1, day: 6, latitude: 6.3005, longitude: -10.7969,
    civil: '1972-01-06T12:00:00-00:44:30', utc: '1972-01-06T12:44:30.000Z',
  },
];

function historicalInput({ zone, year, month, day, latitude, longitude }: (typeof historicalOffsets)[number]): BirthInput {
  return { year, month, day, hour: 12, minute: 0, latitude, longitude, gender: 'female', ianaTimezoneOverride: zone };
}

describe('Browser-facing snapshot integration', () => {
  it.each(BIRTH_PRESETS)('$id renders each act and both compass projections from the real engine', (preset) => {
    const bundle = computeCosmosClientBundle(preset.input, { referenceUtcIso: reference });
    const { layer1, layer2, layer3 } = bundle.snapshot;
    const markup = renderToStaticMarkup(createElement(Fragment, null,
      createElement(BirthInputForm, {
        value: preset.input, activePresetId: preset.id, layer1, errorMessage: null, onApply: () => {},
      }),
      createElement(CosmosCompass, { snapshot: bundle.snapshot }),
      createElement(HeliocentricOrrery, { ephemeris: layer1, selectedBody: 'Sun', onSelectBody: () => {} }),
      createElement(ResonanceRadarSection, { snapshot: bundle.snapshot, currentFieldPercentages: bundle.currentFieldPercentages }),
      createElement(DualTrackTimeline, {
        snapshot: bundle.snapshot, referenceUtcIso: bundle.referenceUtcIso, transitMode: bundle.transitMode,
        onChangeReferenceDate: () => {}, onChangeTransitMode: () => {},
      }),
      createElement(CosmologyPanel, { layer3 }),
    ));
    expect(layer3?.summaryStatements.length).toBeGreaterThan(0);
    expect(markup).toContain(layer1.time.utcIso);
    expect(markup).toContain('五层同心浑天八卦罗盘');
    expect(markup).toContain('太阳系上帝视角日心坐标星轨图');
    expect(markup).toContain('五大行星共振权重');
    expect(markup).toContain('调候与平衡需求面板');
    expect(markup).toContain('swimlane-station-band');
    expect(markup).toContain('个人宇宙观节奏建议面板');
    for (const tag of ['[物理观测]', '[符号隐喻]', '[行动参考]']) expect(markup).toContain(tag);
    expect(markup).not.toMatch(nonfiniteAttribute);
    expect(markup).not.toMatch(/必破财|克亲|血光|灾厄|诸事不宜|注定失败|大凶|倒计时/);

    const { compassOrientation, wholeSignHouses } = layer2.wheelAlignment;
    const southern = preset.input.latitude < 0;
    expect(compassOrientation.isSouthernFlip).toBe(southern);
    expect(compassOrientation.topLabel).toContain(southern ? '正北 · 坎卦 · 天顶' : '正南 · 离卦 · 天顶');
    expect(compassOrientation.bottomLabel).toContain(southern ? '正南 · 离卦 · 天底' : '正北 · 坎卦 · 天底');
    expect(compassOrientation.leftLabel).toMatch(/正东.*震卦.*ASC/);
    expect(compassOrientation.rightLabel).toMatch(/正西.*兑卦.*DSC/);
    expect(markup).toContain(compassOrientation.topLabel);
    expect(Number.isFinite(layer1.horizon.ascendantLonDeg)).toBe(true);
    expect(Number.isFinite(layer1.horizon.midheavenLonDeg)).toBe(true);
    expect(wholeSignHouses.map(({ houseNumber }) => houseNumber)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    expect(wholeSignHouses.every(({ startLonDeg, endLonDeg }) => Number.isFinite(startLonDeg) && Number.isFinite(endLonDeg))).toBe(true);
    if (preset.id === 'darwin-2000-tropical') expect(markup).toMatch(/热带正午太阳方位随赤纬在南北间切换/);
    if (preset.id === 'hangzhou-1978-fire-dry') {
      expect(markup).toMatch(/水润燥、金泄燥土/);
      expect(markup).not.toMatch(/>木<\/strong><span[^>]*>喜<\/span>/);
      for (const element of ['水', '金']) expect(markup).toMatch(new RegExp(`>${element}</strong><span[^>]*>喜</span>`));
    }
  });

  it.each([
    ['jie-qingming-before', '卯月 · 春分（木）', '卯·木'],
    ['jie-qingming-after', '辰月 · 清明（土）', '辰·土'],
  ] as const)('%s keeps Aries and renders the correct active Jie month on a fresh snapshot', (id, month, branch) => {
    const { input } = golden.cases.find((item) => item.id === id)!;
    const snapshot = buildCosmosSnapshot(input as BirthInput, shortRange, reference);
    const markup = renderToStaticMarkup(createElement(CosmosCompass, { snapshot }));
    expect(markup).toContain('太阳落座：白羊座 (火象)');
    expect(markup).toContain(`活跃交节月令：${month}`);
    expect(markup).toContain(`>${branch}</text>`);
  });

  it('switches the active Jie month and bagua when the slider advances across Qingming within Aries', () => {
    const { input } = golden.cases.find(({ id }) => id === 'jie-qingming-before')!;
    const snapshot = buildCosmosSnapshot(input as BirthInput, shortRange, reference);
    expect(snapshot.layer1.geocentric.Sun.apparentEclipticLongitudeDeg).toBeCloseTo(14.9966, 4);
    expect(snapshot.layer2.wheelAlignment.sunAlignment).toMatchObject({
      zodiacId: 'Aries', earthlyBranch: '卯', seasonalWuXing: 'wood', solarTermCn: '春分', laterHeavenBagua: '震',
    });
    const { ephemeris, wheelAlignment } = computeShiftedCompassState(snapshot, 0.5);
    expect(ephemeris.time.utcIso).toBe('2024-04-04T07:27:18.000Z');
    expect(ephemeris.geocentric.Sun.apparentEclipticLongitudeDeg).toBeCloseTo(15.0171, 4);
    expect(wheelAlignment.sunAlignment).toMatchObject({
      zodiacId: 'Aries', earthlyBranch: '辰', seasonalWuXing: 'earth', solarTermCn: '清明', laterHeavenBagua: '巽',
    });
  });

  it('updates the zodiac sector when the Beijing 1988 slider advances by 32 days', () => {
    const { input } = BIRTH_PRESETS.find(({ id }) => id === 'beijing-1988-dst')!;
    const snapshot = buildCosmosSnapshot(input, shortRange, reference);
    expect(snapshot.layer2.wheelAlignment.sunAlignment.zodiacId).toBe('Cancer');
    const { ephemeris, wheelAlignment } = computeShiftedCompassState(snapshot, 32 * 24);
    expect(ephemeris.time.utcIso).toBe('1988-08-16T05:30:00.000Z');
    expect(ephemeris.geocentric.Sun.apparentEclipticLongitudeDeg).toBeCloseTo(143.5668, 4);
    expect(wheelAlignment.sunAlignment.zodiacId).toBe('Leo');
    const { startLonDeg, endLonDeg } = wheelAlignment.wholeSignHouses[0]!;
    expect(ephemeris.horizon.ascendantLonDeg).toBeGreaterThanOrEqual(startLonDeg);
    expect(ephemeris.horizon.ascendantLonDeg).toBeLessThan(endLonDeg || 360);
  });

  it('identifies traditional element badges as symbolic wherever they appear in the coordinate panel', () => {
    const { input } = BIRTH_PRESETS[0]!;
    const snapshot = buildCosmosSnapshot(input, shortRange, reference);
    const markup = renderToStaticMarkup(createElement(CosmosCompass, { snapshot }));
    const coordinateCard = markup.match(/七政五星实时坐标[\s\S]*?<\/table>/)?.[0] ?? '';
    expect(coordinateCard).toContain('Layer 1');
    if (/>\[(?:木|火|土|金|水)\]</.test(coordinateCard)) {
      expect(coordinateCard).toMatch(/Layer 2|\[符号隐喻\]/);
    }
  });

  it.each([
    { name: 'Karamay during 1988 DST', year: 1988, month: 7, day: 15, hour: 14, minute: 30, latitude: 45.59, longitude: 84.86 },
    { name: 'Ciudad Juárez in 2024', year: 2024, month: 1, day: 15, hour: 12, minute: 0, latitude: 31.6904, longitude: -106.4245 },
  ])('resolves the same civil instant on Node and in the browser for $name', ({ name, ...civil }) => {
    const input: BirthInput = { ...civil, locationName: name, gender: 'female' };
    const nodeTime = resolveBirthTime(input);
    const browser = resolveBirthTime({ ...input, ianaTimezoneOverride: browserFind(input.latitude, input.longitude)[0] });
    expect(browser, `${nodeTime.ianaTimezone} on Node vs ${browser.ianaTimezone} in the browser`).toMatchObject({
      utcIso: nodeTime.utcIso, actualOffsetSeconds: nodeTime.actualOffsetSeconds, dstOffsetSeconds: nodeTime.dstOffsetSeconds,
    });
  });

  it('keeps the shifted UTC, civil time, DST and apparent solar time on the same side of a fold', () => {
    const original = buildCosmosSnapshot(foldPreset.input, shortRange, reference).layer1;
    const later = resolveBirthTime({ ...foldPreset.input, ambiguousTimePreference: 'later' });
    const shifted = computeShiftedEphemeris(original, 1);
    expect(shifted.time).toEqual(later);
  });

  it('uses the fixture’s exact later UTC instant for the reference radar during a DST fold', () => {
    const laterInput = { ...foldPreset.input, ambiguousTimePreference: 'later' } as const;
    const later = resolveBirthTime(laterInput);
    const bundle = computeCosmosClientBundle(laterInput, { referenceUtcIso: later.utcIso });
    expect(bundle.snapshot.layer1.time.utcIso).toBe(later.utcIso);
    expect(bundle.currentFieldPercentages).toEqual(bundle.snapshot.layer2.quantification.normalizedPercentages);
  });

  it.each(historicalOffsets)('$zone slider keeps valid civil fields with a seconds-level UTC offset', (fixture) => {
    const atNoon = historicalInput(fixture);
    const original = buildCosmosSnapshot({ ...atNoon, hour: 11, minute: 30 }, shortRange, reference);
    const { ephemeris } = computeShiftedCompassState(original, 0.5);
    expect(ephemeris.time).toMatchObject({ utcIso: fixture.utc, civilLocalIso: fixture.civil });
    expect(ephemeris.input).toMatchObject({
      year: atNoon.year, month: atNoon.month, day: atNoon.day, hour: 12, minute: 0, second: 0,
    });
  });

  it.each(historicalOffsets)('$zone reference radar accepts a seconds-level UTC offset', (fixture) => {
    const bundle = computeCosmosClientBundle(historicalInput(fixture), { referenceUtcIso: fixture.utc });
    expect(bundle.snapshot.layer1.time.civilLocalIso).toBe(fixture.civil);
    expect(bundle.currentFieldPercentages).toEqual(bundle.snapshot.layer2.quantification.normalizedPercentages);
  });
});
