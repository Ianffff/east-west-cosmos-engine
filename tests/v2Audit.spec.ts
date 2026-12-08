import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { resolveCityByName, searchCities } from '../src/data/cities';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { evaluateTimelineProbe } from '../src/engine/timelineProbe';
import { BIRTH_PRESETS } from '../src/ui/cosmosClient';

const beijing = BIRTH_PRESETS.find((preset) => preset.id === 'beijing-1988-dst')!.input;
const referenceUtcIso = '2025-03-15T00:00:00.000Z';
const snapshot = buildCosmosSnapshot(beijing, {
  startUtc: '2025-02-20T00:00:00.000Z',
  endUtc: '2025-04-20T00:00:00.000Z',
}, referenceUtcIso);

describe('V2 independent city audit', () => {
  it('requires an explicit province to agree with a city before auto-filling coordinates', () => {
    expect(resolveCityByName('吉林省长春市')?.provinceCn).toBe('吉林省');
    expect(resolveCityByName('辽宁省长春市')).toBeNull();
  });

  it('offers suggestions for an empty search without auto-filling an empty or unknown location', () => {
    expect(searchCities('', 3)).toHaveLength(3);
    expect(resolveCityByName('  ')).toBeNull();
    expect(resolveCityByName('不存在新城')).toBeNull();
    expect(resolveCityByName('上海市浦东新区')?.nameCn).toBe('上海');
  });
});

it('uses public source labels instead of internal layer and payload names in the default interface', () => {
  const markup = renderToStaticMarkup(createElement(App, { initialViewMode: 'pro' }));
  const visibleText = markup.replace(/<[^>]*>/g, ' ');

  expect(visibleText).toContain('[物理观测]');
  expect(visibleText).toContain('[符号隐喻]');
  expect(visibleText).toContain('[行动参考]');
  expect(visibleText.match(
    /\b(?:Layer\s+[123]|setSect|wuXingAssigned|PhysicalAstroPayload|MetaphysicsFusionPayload|PersonalCosmologyPayload|SSOT\s+V1|SCHEMA\s+V1)\b/gi,
  )).toBeNull();
});

describe('V2 independent probe audit', () => {
  it.each([
    ['1991-04-24T00:00:00.000Z', null],
    ['1991-04-26T00:00:00.000Z', '戊午'],
    ['2026-12-03T00:00:00.000Z', '乙卯'],
    ['2095-07-01T00:00:00.000Z', '己酉'],
  ])('uses the expected ten-year cycle on %s', (utcIso, expected) => {
    const { eastern } = evaluateTimelineProbe(snapshot, utcIso);
    expect(eastern.activeDayun?.ganZhi ?? null).toBe(expected);
  });

  it('enters and leaves the Mercury station band at the exact published endpoints', () => {
    const mercury = snapshot.layer1.transits.retrogrades.find((window) => window.planet === 'Mercury')!;
    const start = Date.parse(mercury.retrogradeStationWindowStartUtc);
    const end = Date.parse(mercury.directStationWindowEndUtc);

    const stationAt = (milliseconds: number) => evaluateTimelineProbe(
      snapshot,
      new Date(milliseconds).toISOString(),
    ).western.activeRetrogrades.find((window) => window.planet === 'Mercury');

    expect(stationAt(start - 1)).toBeUndefined();
    expect(stationAt(start)?.isInStationBand).toBe(true);
    expect(stationAt(end)?.isInStationBand).toBe(true);
    expect(stationAt(end + 1)).toBeUndefined();
  });

  it.each([
    ['ingress', snapshot.layer1.transits.ingresses[0]!.utcIso],
    ['aspect', snapshot.layer1.transits.aspects[0]!.exactUtcIso],
  ] as const)('applies the seven-day %s cutoff before display rounding', (kind, eventIso) => {
    const eventMs = Date.parse(eventIso);
    const oneWeekMs = 7 * 24 * 60 * 60 * 1000;

    const isListed = (distanceMs: number) => {
      const { western } = evaluateTimelineProbe(snapshot, new Date(eventMs + distanceMs).toISOString());
      return kind === 'ingress'
        ? western.nearbyIngresses.some(({ event }) => event.utcIso === eventIso)
        : western.nearbyAspects.some(({ event }) => event.exactUtcIso === eventIso);
    };

    expect(isListed(-oneWeekMs)).toBe(true);
    expect(isListed(oneWeekMs)).toBe(true);
    expect([isListed(-oneWeekMs - 1), isListed(oneWeekMs + 1)]).toEqual([false, false]);
  });
});
