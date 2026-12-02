import { describe, expect, it } from 'vitest';
import {
  calculateEquationOfTimeMinutes,
  calculateTrueSolarTime,
  resolveBirthTime,
} from '../src/engine/time';
import type { BirthInput } from '../types/cosmos.schema';
import golden from './goldenCases.json';

const { equationOfTimeMaxErrorMinutes, trueSolarTimeMaxErrorSeconds } = golden.precisionStandards;

function atCivilTime(ianaTimezoneOverride: string, wall: string, latitude: number, longitude: number): BirthInput {
  const fields = new Date(`${wall}Z`);
  return {
    ianaTimezoneOverride, latitude, longitude, gender: 'female',
    year: fields.getUTCFullYear(), month: fields.getUTCMonth() + 1, day: fields.getUTCDate(),
    hour: fields.getUTCHours(), minute: fields.getUTCMinutes(), second: fields.getUTCSeconds(),
  };
}

describe('Historical civil time and apparent solar time', () => {
  it.each(golden.cases)('$id resolves civil/UTC time, DST and apparent solar time', ({ input, expectedTime }) => {
    const result = resolveBirthTime(input as BirthInput);
    const solar = result.trueSolarTime;
    const utcMs = Date.parse(expectedTime.utcIso);

    expect(expectedTime.acceptedIanaTimezones).toContain(result.ianaTimezone);
    expect(result.utcIso).toMatch(/Z$/);
    expect(Date.parse(result.utcIso)).toBe(utcMs);
    expect(result.civilLocalIso.replace(/\.\d{3}(?=[+-])/, '')).toBe(expectedTime.civilLocalIso);
    expect(result.julianDate).toBeCloseTo(expectedTime.julianDate, 6);
    expect(result).toMatchObject({
      civilWallClockIso: expectedTime.civilLocalIso.slice(0, 19),
      standardOffsetMinutes: expectedTime.standardOffsetMinutes,
      actualOffsetMinutes: expectedTime.actualOffsetMinutes,
      dstOffsetMinutes: expectedTime.dstOffsetMinutes,
      standardOffsetSeconds: expectedTime.standardOffsetMinutes * 60,
      actualOffsetSeconds: expectedTime.actualOffsetMinutes * 60,
      dstOffsetSeconds: expectedTime.dstOffsetMinutes * 60,
      isDst: expectedTime.isDst,
    });

    expect(solar.usageScope).toBe('bazi_only');
    expect(solar.isoLocalLike).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    expect(solar.meanSolarOffsetFromUtcMinutes).toBeCloseTo(expectedTime.meanSolarOffsetFromUtcMinutes, 6);
    expect(Math.abs(solar.equationOfTimeMinutes - expectedTime.equationOfTimeMinutes))
      .toBeLessThan(equationOfTimeMaxErrorMinutes);
    expect(Math.abs(solar.deltaFromCivilMinutes - expectedTime.deltaFromCivilMinutes))
      .toBeLessThan(equationOfTimeMaxErrorMinutes);
    expect(solar.deltaFromCivilMinutes).toBeCloseTo(
      solar.meanSolarOffsetFromUtcMinutes + solar.equationOfTimeMinutes - result.actualOffsetMinutes, 5,
    );

    const wallMs = Date.parse(`${solar.isoLocalLike}Z`);
    expect(Math.abs(wallMs - Date.parse(`${expectedTime.trueSolarTime.isoLocalLike}Z`)) / 1000)
      .toBeLessThan(trueSolarTimeMaxErrorSeconds);
    expect(Math.abs(wallMs - (utcMs + (solar.meanSolarOffsetFromUtcMinutes + solar.equationOfTimeMinutes) * 60_000)))
      .toBeLessThanOrEqual(1000);
    const wall = new Date(wallMs);
    expect(solar).toMatchObject({
      year: wall.getUTCFullYear(), month: wall.getUTCMonth() + 1, day: wall.getUTCDate(),
      hour: wall.getUTCHours(), minute: wall.getUTCMinutes(), second: wall.getUTCSeconds(),
    });
  });

  it.each(golden.chinaDstSummerOffsets)('Beijing summer $year uses the historical IANA offset', (expected) => {
    const time = resolveBirthTime({
      year: expected.year, month: 7, day: 15, hour: 12, minute: 0,
      latitude: 39.9042, longitude: 116.4074, gender: 'female',
    });
    expect(time).toMatchObject({
      ianaTimezone: 'Asia/Shanghai',
      standardOffsetMinutes: 480,
      actualOffsetMinutes: expected.actualOffsetMinutes,
      dstOffsetMinutes: expected.dstOffsetMinutes,
      isDst: expected.dstOffsetMinutes !== 0,
    });
    expect(Date.parse(time.utcIso)).toBe(Date.parse(expected.utcIso));
  });

  it('applies DST to national-clock Urumqi births and preserves the UTC+6 option', () => {
    const beijing = resolveBirthTime(golden.cases.find(({ id }) => id.startsWith('GC-01-'))!.input as BirthInput);
    const national = resolveBirthTime(golden.cases.find(({ id }) => id.startsWith('GC-02-'))!.input as BirthInput);
    const local = resolveBirthTime(golden.cases.find(({ id }) => id === 'urumqi-local-time-1988')!.input as BirthInput);

    expect(Date.parse(national.utcIso)).toBe(Date.parse(beijing.utcIso));
    expect(national.dstOffsetMinutes).toBe(60);
    expect(national.trueSolarTime.deltaFromCivilMinutes).toBeLessThan(-190);
    expect(national.trueSolarTime.meanSolarOffsetFromUtcMinutes - beijing.trueSolarTime.meanSolarOffsetFromUtcMinutes)
      .toBeCloseTo((87.6168 - 116.4074) * 4, 6);
    expect(local.dstOffsetMinutes).toBe(0);
    expect(Date.parse(local.utcIso) - Date.parse(national.utcIso)).toBe(3 * 3600_000);
  });

  it.each(golden.timeUtilityChecks)('computes the signed equation of time at $utcIso', (expected) => {
    const eot = calculateEquationOfTimeMinutes(new Date(expected.utcIso));
    expect(Math.sign(eot)).toBe(Math.sign(expected.equationOfTimeMinutes));
    expect(Math.abs(eot - expected.equationOfTimeMinutes)).toBeLessThan(equationOfTimeMaxErrorMinutes);
  });

  it('computes the same solar clock from the same UTC instant and longitude under two civil offsets', () => {
    const date = new Date('2024-11-03T04:00:00.000Z');
    const atStandard = calculateTrueSolarTime(date, 120, '2024-11-03T12:00:00+08:00', 480);
    const atDst = calculateTrueSolarTime(date, 120, '2024-11-03T13:00:00+09:00', 540);
    expect(atStandard.meanSolarOffsetFromUtcMinutes).toBe(480);
    expect(atStandard.equationOfTimeMinutes).toBeGreaterThan(15.5);
    expect(atStandard.usageScope).toBe('bazi_only');
    expect(atDst.usageScope).toBe('bazi_only');
    expect(atStandard.isoLocalLike).toBe(atDst.isoLocalLike);
    expect(atStandard.deltaFromCivilMinutes - atDst.deltaFromCivilMinutes).toBeCloseTo(60, 6);
  });
});

describe('G1-02 signed IANA SAVE and civil-time transitions', () => {
  // Independent IANA 2026f TZif values from zic and Python zoneinfo. Keep both the
  // standard and negative-SAVE seasons, because equal wall offsets can have different meanings.
  it.each([
    ['Europe/Dublin', '1990-01-15', '1990-01-15T12:00:00.000Z', 53.3498, -6.26, 60, 0, '+00:00'],
    ['Europe/Dublin', '1990-07-15', '1990-07-15T11:00:00.000Z', 53.3498, -6.26, 60, 60, '+01:00'],
    ['Africa/Casablanca', '2024-03-20', '2024-03-20T12:00:00.000Z', 33.5731, -7.5898, 60, 0, '+00:00'],
    ['Africa/Casablanca', '2024-07-15', '2024-07-15T11:00:00.000Z', 33.5731, -7.5898, 60, 60, '+01:00'],
    ['Australia/Lord_Howe', '2024-01-15', '2024-01-15T01:00:00.000Z', -31.55, 159.08, 630, 660, '+11:00'],
  ] as const)('%s on %s uses the signed IANA SAVE', (zone, date, utcIso, lat, lon, standard, actual, offset) => {
    const civil = `${date}T12:00:00`;
    expect(resolveBirthTime(atCivilTime(zone, civil, lat, lon))).toMatchObject({
      ianaTimezone: zone, utcIso, civilLocalIso: `${civil}${offset}`, civilWallClockIso: civil,
      standardOffsetMinutes: standard, actualOffsetMinutes: actual, dstOffsetMinutes: actual - standard,
      standardOffsetSeconds: standard * 60, actualOffsetSeconds: actual * 60, dstOffsetSeconds: (actual - standard) * 60,
      isDst: actual !== standard,
    });
  });

  it.each([
    {
      zone: 'Asia/Shanghai', lat: 39.9042, lon: 116.4074, wall: '1991-09-15T01:30:00',
      earlier: ['1991-09-14T16:30:00.000Z', '+09:00', 540, 480],
      later: ['1991-09-14T17:30:00.000Z', '+08:00', 480, 480],
    },
    {
      zone: 'America/New_York', lat: 40.7128, lon: -74.006, wall: '1986-10-26T01:30:00',
      earlier: ['1986-10-26T05:30:00.000Z', '-04:00', -240, -300],
      later: ['1986-10-26T06:30:00.000Z', '-05:00', -300, -300],
    },
    {
      zone: 'Australia/Lord_Howe', lat: -31.55, lon: 159.08, wall: '2024-04-07T01:45:00',
      earlier: ['2024-04-06T14:45:00.000Z', '+11:00', 660, 630],
      later: ['2024-04-06T15:15:00.000Z', '+10:30', 630, 630],
    },
    {
      zone: 'Africa/Casablanca', lat: 33.5731, lon: -7.5898, wall: '2026-09-20T01:30:00',
      earlier: ['2026-09-20T00:30:00.000Z', '+01:00', 60, 60],
      later: ['2026-09-20T01:30:00.000Z', '+00:00', 0, 0],
    },
  ] as const)('$zone $wall folds deterministically with both offsets', (fixture) => {
    const input = atCivilTime(fixture.zone, fixture.wall, fixture.lat, fixture.lon);
    expect(resolveBirthTime(input)).toEqual(resolveBirthTime({ ...input, ambiguousTimePreference: 'earlier' }));
    for (const ambiguousTimePreference of ['earlier', 'later'] as const) {
      const [utcIso, offset, actual, standard] = fixture[ambiguousTimePreference];
      expect(resolveBirthTime({ ...input, ambiguousTimePreference })).toMatchObject({
        utcIso, civilLocalIso: `${fixture.wall}${offset}`,
        standardOffsetMinutes: standard, actualOffsetMinutes: actual, dstOffsetMinutes: actual - standard,
        isDst: actual !== standard,
      });
    }
  });

  it.each([
    ['Asia/Shanghai', 39.9042, 116.4074, '1991-04-14', '1991-04-13T17:59:59.000Z', '1991-04-13T18:00:00.000Z'],
    ['America/New_York', 40.7128, -74.006, '1986-04-27', '1986-04-27T06:59:59.000Z', '1986-04-27T07:00:00.000Z'],
  ] as const)('%s rejects a spring gap and resolves the adjacent valid seconds', (zone, lat, lon, date, before, after) => {
    const invalid = atCivilTime(zone, `${date}T02:30:00`, lat, lon);
    for (const ambiguousTimePreference of [undefined, 'earlier', 'later'] as const) {
      expect(() => resolveBirthTime({ ...invalid, ambiguousTimePreference })).toThrow(/nonexistent/i);
    }
    expect(resolveBirthTime(atCivilTime(zone, `${date}T01:59:59`, lat, lon)).utcIso).toBe(before);
    expect(resolveBirthTime(atCivilTime(zone, `${date}T03:00:00`, lat, lon)).utcIso).toBe(after);
  });

  it.each([
    {
      zone: 'Africa/Monrovia', lat: 6.3005, lon: -10.7969, wall: '1972-01-06T12:00:00',
      utcIso: '1972-01-06T12:44:30.000Z', offsetSeconds: -2670,
    },
    {
      zone: 'Asia/Shanghai', lat: 31.2304, lon: 121.4737, wall: '1900-01-15T12:00:00',
      utcIso: '1900-01-15T03:54:17.000Z', offsetSeconds: 29143,
    },
  ])('$zone $wall retains historical offset seconds in civilLocalIso', (fixture) => {
    const result = resolveBirthTime(atCivilTime(fixture.zone, fixture.wall, fixture.lat, fixture.lon));
    expect(result).toMatchObject({
      utcIso: fixture.utcIso, civilWallClockIso: fixture.wall,
      actualOffsetMinutes: fixture.offsetSeconds / 60, standardOffsetMinutes: fixture.offsetSeconds / 60, dstOffsetMinutes: 0,
      actualOffsetSeconds: fixture.offsetSeconds, standardOffsetSeconds: fixture.offsetSeconds, dstOffsetSeconds: 0,
    });
    expect(result.civilLocalIso.startsWith(fixture.wall)).toBe(true);
    const suffix = /^([+-])(\d{2}):(\d{2}):(\d{2})$/.exec(result.civilLocalIso.slice(fixture.wall.length));
    expect(suffix, result.civilLocalIso).not.toBeNull();
    const [, sign, hours, minutes, seconds] = suffix!;
    const offsetInText = (sign === '-' ? -1 : 1) * (Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds));
    expect(offsetInText, result.civilLocalIso).toBe(fixture.offsetSeconds);
    expect(Date.parse(`${result.civilWallClockIso}Z`) - offsetInText * 1000).toBe(Date.parse(result.utcIso));
  });
});
