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
  return physicalForInput(input);
}

function physicalForInput(input: BirthInput): PhysicalAstroPayload {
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

describe('G1-03 active solar month and G1-04 southern meridian', () => {
  it('keeps Aries fixed at Qingming while the active month changes from Mao wood to Chen earth', () => {
    const before = physicalFor('jie-qingming-before');
    const after = physicalFor('jie-qingming-after');
    const cases = [
      [before, '卯', 'wood', '春分'], [after, '辰', 'earth', '清明'],
    ] as const;
    expect(before.geocentric.Sun.apparentEclipticLongitudeDeg).toBeLessThan(15);
    expect(after.geocentric.Sun.apparentEclipticLongitudeDeg).toBeGreaterThan(15);
    for (const [physical, earthlyBranch, seasonalWuXing, solarTermCn] of cases) {
      const { bazi, wheelAlignment: { sunAlignment } } = computeMetaphysicsFusionPayload(physical, referenceUtc);
      expect(sunAlignment).toMatchObject({ zodiacId: 'Aries', westernElement: 'fire', earthlyBranch, seasonalWuXing, solarTermCn });
      expect(bazi.pillars.month.branch).toBe(earthlyBranch);
      expect(sunAlignment.dimensionComplementNote).toContain(`${earthlyBranch}月`);
    }
    expect(wheelAtSunLongitude(after, 15).sunAlignment).toMatchObject({
      zodiacId: 'Aries', earthlyBranch: '辰', seasonalWuXing: 'earth', solarTermCn: '清明',
    });
  });

  it.each([
    {
      jie: '立春', month: 2, day: 4, hour: 16, minute: 26, second: 57, utcIso: '2024-02-04T08:26:57.000Z',
      boundary: 315, modelSide: 1, zodiacId: 'Aquarius', earthlyBranch: '丑', seasonalWuXing: 'earth', solarTermCn: '大寒',
    },
    {
      jie: '清明', month: 4, day: 4, hour: 15, minute: 2, second: 16, utcIso: '2024-04-04T07:02:16.000Z',
      boundary: 15, modelSide: 1, zodiacId: 'Aries', earthlyBranch: '卯', seasonalWuXing: 'wood', solarTermCn: '春分',
    },
    {
      jie: '白露', month: 9, day: 7, hour: 11, minute: 11, second: 30, utcIso: '2024-09-07T03:11:30.000Z',
      boundary: 165, modelSide: -1, zodiacId: 'Virgo', earthlyBranch: '酉', seasonalWuXing: 'metal', solarTermCn: '白露',
    },
  ])('$jie uses the BaZi month and documents the difference between the solar and calendar sources', (fixture) => {
    const physical = physicalForInput({
      year: 2024, month: fixture.month, day: fixture.day, hour: fixture.hour, minute: fixture.minute, second: fixture.second,
      latitude: 31.2304, longitude: 121.4737, gender: 'female', ianaTimezoneOverride: 'Asia/Shanghai',
    });
    const { bazi, wheelAlignment: { sunAlignment } } = computeMetaphysicsFusionPayload(physical, referenceUtc);
    expect(physical.time.utcIso).toBe(fixture.utcIso);
    const longitudeDelta = physical.geocentric.Sun.apparentEclipticLongitudeDeg - fixture.boundary;
    expect(Math.abs(longitudeDelta)).toBeLessThan(0.02);
    expect(Math.sign(longitudeDelta)).toBe(fixture.modelSide);
    expect(bazi.pillars.month.branch).toBe(fixture.earthlyBranch);
    expect(sunAlignment).toMatchObject({
      zodiacId: fixture.zodiacId, earthlyBranch: fixture.earthlyBranch,
      seasonalWuXing: fixture.seasonalWuXing, solarTermCn: fixture.solarTermCn,
    });
    expect(sunAlignment.dimensionComplementNote).toContain(`「${fixture.jie}」精确交节`);
    expect(sunAlignment.dimensionComplementNote).toContain('八字月令');
  });

  // Sea-level Swiss Ephemeris DE441: topocentric apparent Sun and geometric horizon.
  it.each([
    {
      place: 'Darwin in December', latitude: -12.4634, longitude: 130.8456, month: 12, minute: 44, second: 43,
      zone: 'Australia/Darwin', utcIso: '2024-12-21T03:14:43.000Z', azimuth: 179.986672, altitude: 79.024791,
      tropic: true,
    },
    {
      place: 'Darwin in June', latitude: -12.4634, longitude: 130.8456, month: 6, minute: 48, second: 28,
      zone: 'Australia/Darwin', utcIso: '2024-06-21T03:18:28.000Z', azimuth: 359.99795, altitude: 54.097222,
      tropic: true,
    },
    {
      place: 'Sydney in December', latitude: -33.87, longitude: 151.2093, month: 12, minute: 53, second: 15,
      zone: 'Australia/Sydney', utcIso: '2024-12-21T01:53:15.000Z', azimuth: 359.993399, altitude: 79.567563,
      tropic: false,
    },
  ])('$place keeps the geometric noon bearing separate from the symbolic compass', (fixture) => {
    const physical = physicalForInput({
      year: 2024, day: 21, hour: 12, month: fixture.month, minute: fixture.minute, second: fixture.second,
      latitude: fixture.latitude, longitude: fixture.longitude, ianaTimezoneOverride: fixture.zone, gender: 'female',
    });
    expect(physical.time.utcIso).toBe(fixture.utcIso);
    const sun = physical.geocentric.Sun;
    expect(Math.abs((sun.azimuthDeg - fixture.azimuth + 540) % 360 - 180)).toBeLessThan(0.02);
    expect(Math.abs(sun.altitudeDeg - fixture.altitude)).toBeLessThan(0.02);

    const { bazi: { hemisphereWarning }, wheelAlignment: { compassOrientation } } =
      computeMetaphysicsFusionPayload(physical, referenceUtc);
    expect(hemisphereWarning).toMatchObject({ active: true, hemisphere: 'southern' });
    expect(hemisphereWarning!.message).toContain('计算太阳地平方位角');
    expect(hemisphereWarning!.message).not.toMatch(/实测|360\.00°/);
    if (fixture.azimuth > 359.995) expect(hemisphereWarning!.message).toContain('太阳地平方位角为 0.00°');
    expect(compassOrientation.isSouthernFlip).toBe(true);
    expect(compassOrientation.topLabel).toMatch(/正北.*符号/);
    expect(compassOrientation.bottomLabel).toMatch(/正南.*符号/);
    if (fixture.tropic) {
      expect(hemisphereWarning!.message).toMatch(/热带.*正午太阳方位随.*正北.*正南/);
      expect(compassOrientation.topLabel).toMatch(/热带.*随.*南北/);
    } else {
      expect(hemisphereWarning!.message).toMatch(/温寒带.*正午太阳.*正北/);
      expect(compassOrientation.topLabel).not.toMatch(/热带|正午太阳/);
    }
  });
});
