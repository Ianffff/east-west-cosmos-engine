import { describe, expect, it } from 'vitest';
import { computeBaZiAndQuantification } from '../src/engine/bazi';
import { computeBirthEphemeris } from '../src/engine/ephemeris';
import { computeEastWestWheelAlignment, computeMetaphysicsFusionPayload } from '../src/engine/fusionRules';
import type { BirthInput, ClassicalSevenBodyId, PhysicalAstroPayload, ZodiacSignId } from '../types/cosmos.schema';
import golden from './goldenCases.json';

const signs = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const satisfies readonly ZodiacSignId[];
const westernElements = ['fire', 'earth', 'air', 'water'] as const;
const outerPlanets = ['Uranus', 'Neptune', 'Pluto'] as const;
const referenceUtc = '2025-07-15T12:00:00.000Z';

function physicalFor(prefix: string): PhysicalAstroPayload {
  const input = golden.cases.find(({ id }) => id.startsWith(prefix))!.input as BirthInput;
  const snapshot = computeBirthEphemeris(input);
  return {
    ...snapshot,
    transits: { range: { startUtc: snapshot.time.utcIso, endUtc: snapshot.time.utcIso }, retrogrades: [], ingresses: [], aspects: [] },
  };
}

function wheelAtSunLongitude(physical: PhysicalAstroPayload, longitude: number) {
  const atLongitude = {
    ...physical,
    geocentric: {
      ...physical.geocentric, Sun: { ...physical.geocentric.Sun, apparentEclipticLongitudeDeg: longitude },
    },
  };
  return computeEastWestWheelAlignment(atLongitude, computeBaZiAndQuantification(atLongitude, referenceUtc).bazi);
}

describe('Tropical geometry and bilingual rule mappings', () => {
  it.each(golden.orientationAnchors)('uses the same $longitudeDeg° boundary for $name and $zodiacId', (anchor) => {
    const physical = physicalFor('GC-17-');
    const { longitudeDeg, zodiacId, westernElement, earthlyBranch, name, laterHeavenBagua } = anchor;
    // Evaluate the lookup exactly at its edge, independent of search rounding for the real solar crossing.
    const { sunAlignment } = wheelAtSunLongitude(physical, longitudeDeg);
    expect(sunAlignment).toMatchObject({
      sectorIndex: longitudeDeg / 30, zodiacId, westernElement, earthlyBranch, solarTermCn: name,
    });
    expect(sunAlignment.laterHeavenBagua).toMatch(new RegExp(`^${laterHeavenBagua}(卦)?$`));
    expect(sunAlignment.dimensionComplementNote.trim().length).toBeGreaterThan(0);
    const before = wheelAtSunLongitude(physical, (longitudeDeg + 359.9999) % 360).sunAlignment;
    expect(before.sectorIndex).toBe((longitudeDeg / 30 + 11) % 12);

    const afterCrossing = new Date(Date.parse(anchor.utcIso) + 90_000);
    const atCrossing = computeBirthEphemeris({
      ...physical.input,
      year: afterCrossing.getUTCFullYear(), month: afterCrossing.getUTCMonth() + 1, day: afterCrossing.getUTCDate(),
      hour: afterCrossing.getUTCHours(), minute: afterCrossing.getUTCMinutes(), second: afterCrossing.getUTCSeconds(),
      ianaTimezoneOverride: 'Etc/UTC',
    });
    const measured = atCrossing.geocentric.Sun.apparentEclipticLongitudeDeg;
    expect(Math.abs((measured - longitudeDeg + 540) % 360 - 180)).toBeLessThan(1 / 60);
    expect(wheelAtSunLongitude(physical, measured).sunAlignment.zodiacId).toBe(zodiacId);
  });

  it.each([
    ['GC-01-', false], ['GC-19-', true], ['GC-20-', false],
  ] as const)('%s maps twelve whole-sign houses and the hemisphere compass', (prefix, flip) => {
    const physical = physicalFor(prefix);
    const { wheelAlignment, layer, schemaVersion, bazi } = computeMetaphysicsFusionPayload(physical, referenceUtc);
    expect(layer).toBe('layer2_symbolic');
    expect(schemaVersion).toBe('1.0.0');
    expect(wheelAlignment).toEqual(computeEastWestWheelAlignment(physical, bazi));
    const { wholeSignHouses, compassOrientation } = wheelAlignment;
    expect(compassOrientation.isSouthernFlip).toBe(flip);
    expect(compassOrientation.topLabel).toMatch(flip ? /北|north/i : /南|south/i);
    expect(compassOrientation.bottomLabel).toMatch(flip ? /南|south/i : /北|north/i);
    expect(compassOrientation.leftLabel).toMatch(/东|east/i);
    expect(compassOrientation.rightLabel).toMatch(/西|west/i);
    expect(wholeSignHouses).toHaveLength(12);
    expect(new Set(wholeSignHouses.map((house) => house.earthlyBranch)).size).toBe(12);
    expect(new Set(wholeSignHouses.map((house) => house.easternPalaceName)).size).toBe(12);
    expect(wholeSignHouses[0]?.easternPalaceName).toMatch(/命宫/);
    const ascSector = Math.floor(physical.horizon.ascendantLonDeg / 30);
    for (const [index, house] of wholeSignHouses.entries()) {
      const sector = (ascSector + index) % 12;
      expect(house).toMatchObject({
        houseNumber: index + 1, zodiacId: signs[sector], westernElement: westernElements[sector % 4],
        startLonDeg: sector * 30,
      });
      expect(house.endLonDeg % 360).toBe(((sector + 1) * 30) % 360);
      for (const body of house.bodiesInHouse) {
        expect(Math.floor(physical.geocentric[body].apparentEclipticLongitudeDeg / 30), body).toBe(sector);
      }
    }
    expect(wholeSignHouses.flatMap((house) => house.bodiesInHouse).sort()).toEqual(Object.keys(physical.geocentric).sort());
  });

  it('classifies the seven governors by sign dignity and maps the four remainder sources', () => {
    const physical = physicalFor('GC-01-');
    // Ptolemy, Tetrabiblos I.17 and I.19: domiciles, exaltations and their opposite signs.
    const placements = {
      Sun: [5, 'Aries', 'exaltation', 'yang_luminary'],
      Moon: [95, 'Cancer', 'domicile', 'yin_luminary'],
      Mercury: [65, 'Gemini', 'domicile', 'water'],
      Venus: [5, 'Aries', 'detriment', 'metal'],
      Mars: [95, 'Cancer', 'fall', 'fire'],
      Jupiter: [155, 'Virgo', 'detriment', 'wood'],
      Saturn: [65, 'Gemini', 'peregrine', 'earth'],
    } as const;
    const mock = { ...physical, geocentric: { ...physical.geocentric } };
    for (const key of Object.keys(placements) as ClassicalSevenBodyId[]) {
      mock.geocentric[key] = { ...mock.geocentric[key], apparentEclipticLongitudeDeg: placements[key][0] };
    }
    const { sevenGovernorsAndFourRemainders: { qizheng, siyu } } = computeMetaphysicsFusionPayload(mock, referenceUtc).wheelAlignment;
    expect(qizheng.map(({ body }) => body).sort()).toEqual(Object.keys(placements).sort());
    for (const governor of qizheng) {
      const [longitude, zodiacId, dignity, wuXing] = placements[governor.body];
      expect(governor).toMatchObject({ zodiacId, dignity, wuXing, apparentLongitudeDeg: longitude });
      expect(governor.easternName.trim().length).toBeGreaterThan(0);
      expect(governor.dignityCn.trim().length).toBeGreaterThan(0);
      const ascSector = Math.floor(physical.horizon.ascendantLonDeg / 30);
      expect(governor.houseNumber).toBe((Math.floor(longitude / 30) - ascSector + 12) % 12 + 1);
    }
    expect(siyu.luohou).toMatchObject({ name: '罗睺', astronomicalBasis: 'Lunar North Node' });
    expect(siyu.jidu).toMatchObject({ name: '计都', astronomicalBasis: 'Lunar South Node' });
    const nodes = [
      [physical.lunarAux.meanNorthNodeLonDeg, physical.lunarAux.meanSouthNodeLonDeg],
      [physical.lunarAux.trueNorthNodeLonDeg, physical.lunarAux.trueSouthNodeLonDeg],
    ] as const;
    expect(nodes.some(([north, south]) =>
      Math.abs(north - siyu.luohou.longitudeDeg) < 1e-8 && Math.abs(south - siyu.jidu.longitudeDeg) < 1e-8,
    )).toBe(true);
    expect(siyu.yuebei).toMatchObject({
      name: '月孛', astronomicalBasis: 'Mean Lunar Apogee',
      zodiacId: signs[Math.floor(physical.lunarAux.lunarApogeeLonDeg / 30)],
    });
    expect(siyu.yuebei.longitudeDeg).toBeCloseTo(physical.lunarAux.lunarApogeeLonDeg, 8);
    expect(siyu.ziqi).toMatchObject({
      name: '紫炁', astronomicalBasis: 'Classical virtual 28-year cycle (non-physical marker)',
      note: expect.any(String),
    });
    expect(siyu.ziqi).not.toHaveProperty('longitudeDeg');
  });

  it.each([
    ['2003-07-15T12:00:00.000Z', 7, 1984, 'earth'], ['2004-07-15T12:00:00.000Z', 8, 2004, 'earth'],
    ['2023-07-15T12:00:00.000Z', 8, 2004, 'air'], ['2024-07-15T12:00:00.000Z', 9, 2024, 'air'],
  ] as const)('maps the two era systems independently at %s', (reference, period, start, westernElement) => {
    const birth = physicalFor('GC-01-');
    const { wheelAlignment: { macroEraContext }, bazi } = computeMetaphysicsFusionPayload(birth, reference);
    const year = Number(reference.slice(0, 4));
    expect(macroEraContext.sanyuanJiuyun.birthPeriodNumber).toBe(7);
    expect(macroEraContext.sanyuanJiuyun.currentPeriodNumber).toBe(period);
    expect(macroEraContext.sanyuanJiuyun.currentRangeYears[0]).toBe(start);
    expect(macroEraContext.sanyuanJiuyun.currentRangeYears[1]).toBeGreaterThanOrEqual(year);
    expect(bazi.currentTimeline.sanyuanJiuyun).toMatchObject({ birthYun: 7, currentYun: period });
    expect(macroEraContext.jupiterSaturnEra.element).toBe(westernElement);
    expect(macroEraContext.jupiterSaturnEra.rangeYears[0]).toBeLessThanOrEqual(year);
    expect(macroEraContext.jupiterSaturnEra.rangeYears[1]).toBeGreaterThanOrEqual(year);
    const outer = macroEraContext.outerPlanetsEraLayer;
    expect(outer.map(({ body }) => body).sort()).toEqual([...outerPlanets].sort());
    for (const planet of outer) {
      const expected = birth.geocentric[planet.body].apparentEclipticLongitudeDeg;
      expect(planet).toMatchObject({
        wuXingAssigned: false, zodiacId: signs[Math.floor(expected / 30)],
      });
      expect(planet.apparentLongitudeDeg).toBeCloseTo(expected, 8);
      expect(planet.eraNote.trim().length).toBeGreaterThan(0);
    }
  });
});
