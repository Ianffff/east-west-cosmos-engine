import {
  AstroTime,
  Body,
  EquatorFromVector,
  GeoVector,
  RotateVector,
  Rotation_EQJ_EQD,
  SiderealTime,
} from 'astronomy-engine';
import { find } from 'geo-tz/all';
import { DateTime, IANAZone } from 'luxon';
import type { BirthInput, TimeResolution, TrueSolarTime } from '../../types/cosmos.schema';

const MILLIS_PER_MINUTE = 60_000;
const MILLIS_PER_DAY = 86_400_000;
const UNIX_EPOCH_JULIAN_DATE = 2_440_587.5;

function wrapHoursSigned(hours: number): number {
  return ((((hours + 12) % 24) + 24) % 24) - 12;
}

/**
 * Computes the astronomical Equation of Time in minutes at a UTC instant.
 * Positive values mean the apparent Sun is ahead of the mean Sun.
 */
export function calculateEquationOfTimeMinutes(dateUtc: Date): number {
  if (!(dateUtc instanceof Date) || Number.isNaN(dateUtc.getTime())) {
    throw new RangeError('dateUtc must be a valid Date instance');
  }

  const time = new AstroTime(dateUtc);
  const sunOfDate = RotateVector(Rotation_EQJ_EQD(time), GeoVector(Body.Sun, time, true));
  const apparentRaHours = EquatorFromVector(sunOfDate).ra;
  const apparentHourAngleHours = SiderealTime(time) - apparentRaHours;

  const utcHours =
    dateUtc.getUTCHours() +
    dateUtc.getUTCMinutes() / 60 +
    (dateUtc.getUTCSeconds() + dateUtc.getUTCMilliseconds() / 1000) / 3600;
  const meanHourAngleHours = utcHours - 12;

  return wrapHoursSigned(apparentHourAngleHours - meanHourAngleHours) * 60;
}

/**
 * Computes Apparent True Solar Time directly from UTC + geographic longitude + Equation of Time.
 * Completely independent of political time zone offsets and Daylight Saving Time rules.
 */
export function calculateTrueSolarTime(
  utcDate: Date,
  longitudeDeg: number,
  _civilLocalIso: string,
  actualOffsetMinutes: number,
): TrueSolarTime {
  if (!(utcDate instanceof Date) || Number.isNaN(utcDate.getTime())) {
    throw new RangeError('utcDate must be a valid Date instance');
  }
  if (!Number.isFinite(longitudeDeg) || Math.abs(longitudeDeg) > 180) {
    throw new RangeError('longitudeDeg must be within [-180, 180]');
  }
  if (!Number.isFinite(actualOffsetMinutes)) {
    throw new RangeError('actualOffsetMinutes must be a finite number');
  }

  const meanSolarOffsetFromUtcMinutes = longitudeDeg * 4;
  const equationOfTimeMinutes = calculateEquationOfTimeMinutes(utcDate);
  const apparentOffsetMinutes = meanSolarOffsetFromUtcMinutes + equationOfTimeMinutes;
  const meanSolarMillis = utcDate.getTime() + meanSolarOffsetFromUtcMinutes * MILLIS_PER_MINUTE;
  const apparentMillis = meanSolarMillis + equationOfTimeMinutes * MILLIS_PER_MINUTE;
  const wallClock = DateTime.fromMillis(Math.floor(apparentMillis / 1000) * 1000, { zone: 'utc' });

  return {
    year: wallClock.year,
    month: wallClock.month,
    day: wallClock.day,
    hour: wallClock.hour,
    minute: wallClock.minute,
    second: wallClock.second,
    isoLocalLike: wallClock.toISO({ includeOffset: false, suppressMilliseconds: true })!,
    meanSolarOffsetFromUtcMinutes,
    equationOfTimeMinutes,
    deltaFromCivilMinutes: apparentOffsetMinutes - actualOffsetMinutes,
    usageScope: 'bazi_only',
  };
}

function resolveStandardOffsetMinutes(civil: DateTime): number {
  const offset = civil.offset;
  const zoneName = civil.offsetNameLong ?? '';
  const isDaylightName = /\b(?:Daylight|Summer)\b/.test(zoneName);
  const isStandardName = /\b(?:Standard|Mean) Time\b/.test(zoneName);
  if (isStandardName && !civil.isInDST) {
    return offset;
  }

  // Luxon resolves the actual offset from ICU. Intl exposes no separate standard
  // offset, so infer it from local time names and surrounding seasonal offsets.
  let earlierOffset: number | undefined;
  let laterOffset: number | undefined;

  for (let days = 7; days <= 371; days += 7) {
    const earlier = civil.minus({ days });
    const later = civil.plus({ days });

    for (const candidate of [earlier, later]) {
      const change = offset - candidate.offset;
      if (
        change > 0 &&
        isDaylightName &&
        /\b(?:Standard|Mean) Time\b/.test(candidate.offsetNameLong ?? '')
      ) {
        return candidate.offset;
      }
    }

    if (earlierOffset === undefined && earlier.isValid && earlier.offset !== offset) {
      earlierOffset = earlier.offset;
    }
    if (laterOffset === undefined && later.isValid && later.offset !== offset) {
      laterOffset = later.offset;
    }
    if (!isDaylightName && earlierOffset !== undefined && laterOffset !== undefined) {
      break;
    }
  }

  if (earlierOffset === laterOffset && earlierOffset !== undefined && offset > earlierOffset) {
    return earlierOffset;
  }

  return offset;
}

/**
 * Resolves birthplace coordinates and civil wall-clock input into historical IANA time zone,
 * exact UTC timestamp, Julian Date (UTC), historical DST breakdown, and Apparent True Solar Time.
 */
export function resolveBirthTime(input: BirthInput): TimeResolution {
  const { latitude, longitude } = input;
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180
  ) {
    throw new RangeError('Birthplace coordinates must be within ±90° latitude and ±180° longitude');
  }

  const resolvedZone = input.ianaTimezoneOverride ?? find(latitude, longitude)[0];
  if (!resolvedZone || !IANAZone.isValidZone(resolvedZone) || /^[+-]/.test(resolvedZone)) {
    throw new RangeError(`Invalid IANA time zone: ${resolvedZone}`);
  }

  const { year, month, day, hour, minute, second = 0 } = input;
  const fields = { year, month, day, hour, minute, second };
  if (!Object.values(fields).every(Number.isInteger)) {
    throw new RangeError('Birth civil time components must be integers');
  }

  const local = DateTime.fromObject(fields, { zone: resolvedZone, locale: 'en-US' });
  if (
    !local.isValid ||
    local.year !== year ||
    local.month !== month ||
    local.day !== day ||
    local.hour !== hour ||
    local.minute !== minute ||
    local.second !== second
  ) {
    throw new RangeError(`Invalid or nonexistent birth civil time in ${resolvedZone}`);
  }

  // For ambiguous fall-back wall-clock times, deterministically select the earlier occurrence.
  const civil = local.getPossibleOffsets().reduce((earlier, option) =>
    option.toMillis() < earlier.toMillis() ? option : earlier,
  );
  const utcDate = civil.toJSDate();
  const civilLocalIso = civil.toISO({ suppressMilliseconds: true })!;
  const actualOffsetMinutes = civil.offset;
  const standardOffsetMinutes = resolveStandardOffsetMinutes(civil);
  const dstOffsetMinutes = actualOffsetMinutes - standardOffsetMinutes;

  return {
    ianaTimezone: resolvedZone,
    civilLocalIso,
    utcIso: utcDate.toISOString(),
    julianDate: UNIX_EPOCH_JULIAN_DATE + utcDate.getTime() / MILLIS_PER_DAY,
    standardOffsetMinutes,
    actualOffsetMinutes,
    isDst: dstOffsetMinutes !== 0,
    dstOffsetMinutes,
    trueSolarTime: calculateTrueSolarTime(utcDate, longitude, civilLocalIso, actualOffsetMinutes),
  };
}
