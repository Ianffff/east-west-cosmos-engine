import { describe, expect, it } from 'vitest';
import {
  calculateEquationOfTimeMinutes,
  calculateTrueSolarTime,
  resolveBirthTime,
} from '../src/engine/time';
import type { BirthInput } from '../types/cosmos.schema';
import golden from './goldenCases.json';

const { equationOfTimeMaxErrorMinutes, trueSolarTimeMaxErrorSeconds } = golden.precisionStandards;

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
      standardOffsetMinutes: expectedTime.standardOffsetMinutes,
      actualOffsetMinutes: expectedTime.actualOffsetMinutes,
      dstOffsetMinutes: expectedTime.dstOffsetMinutes,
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
