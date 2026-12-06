import type { BirthInput, CityCatalogEntry } from '../../../types/cosmos.schema';
import { CITY_CATALOG, resolveCityByName, searchCities } from '../../data/cities';

export interface CityRegionGroup {
  regionKey: string;
  label: string;
  isChina: boolean;
  cities: CityCatalogEntry[];
}

export function getDaysInMonth(year: number, month: number): number {
  const safeMonth = Math.max(1, Math.min(12, Math.floor(month)));
  return new Date(Date.UTC(year, safeMonth, 0)).getUTCDate();
}

export function applyBirthDateFieldChange(
  current: BirthInput,
  key: 'year' | 'month' | 'day' | 'hour' | 'minute',
  value: number,
): BirthInput {
  if (!Number.isFinite(value)) return current;
  const next: BirthInput = { ...current, [key]: Math.floor(value) };
  if (key === 'year' || key === 'month') {
    const maxDay = getDaysInMonth(next.year, next.month);
    if (next.day > maxDay) {
      next.day = maxDay;
    }
  }
  return next;
}

export function regionKeyOfCity(city: CityCatalogEntry): string {
  if (city.countryCn === '中国') {
    return city.provinceCn || '中国其他';
  }
  return `海外 · ${city.countryCn}`;
}

let cachedRegionGroups: CityRegionGroup[] | null = null;

export function getCityRegionGroups(): readonly CityRegionGroup[] {
  if (cachedRegionGroups) return cachedRegionGroups;
  const map = new Map<string, CityRegionGroup>();
  for (const city of CITY_CATALOG) {
    const key = regionKeyOfCity(city);
    let group = map.get(key);
    if (!group) {
      group = {
        regionKey: key,
        label: key,
        isChina: city.countryCn === '中国',
        cities: [],
      };
      map.set(key, group);
    }
    group.cities.push(city);
  }
  cachedRegionGroups = [...map.values()];
  return cachedRegionGroups;
}

export function findCityById(id: string): CityCatalogEntry | null {
  return CITY_CATALOG.find((c) => c.id === id) ?? null;
}

export const HOUR_SHICHEN_OPTIONS: ReadonlyArray<{ value: number; label: string }> = [
  { value: 0, label: '00时 · 早子' },
  { value: 1, label: '01时 · 丑时' },
  { value: 2, label: '02时 · 丑时' },
  { value: 3, label: '03时 · 寅时' },
  { value: 4, label: '04时 · 寅时' },
  { value: 5, label: '05时 · 卯时' },
  { value: 6, label: '06时 · 卯时' },
  { value: 7, label: '07时 · 辰时' },
  { value: 8, label: '08时 · 辰时' },
  { value: 9, label: '09时 · 巳时' },
  { value: 10, label: '10时 · 巳时' },
  { value: 11, label: '11时 · 午时' },
  { value: 12, label: '12时 · 午时' },
  { value: 13, label: '13时 · 未时' },
  { value: 14, label: '14时 · 未时' },
  { value: 15, label: '15时 · 申时' },
  { value: 16, label: '16时 · 申时' },
  { value: 17, label: '17时 · 酉时' },
  { value: 18, label: '18时 · 酉时' },
  { value: 19, label: '19时 · 戌时' },
  { value: 20, label: '20时 · 戌时' },
  { value: 21, label: '21时 · 亥时' },
  { value: 22, label: '22时 · 亥时' },
  { value: 23, label: '23时 · 晚子' },
];

export interface BirthLocationResolution {
  matchedCity: CityCatalogEntry | null;
  nextInput: BirthInput;
  matchHint: string | null;
}

export interface SubmitPreparationOptions {
  hasManualGeoOverride: boolean;
  locationTextDirty: boolean;
  /** V4.7.1: true only when user explicitly edited/confirmed lat/lon (timezone-only edit does NOT confirm coords) */
  hasManualCoordsConfirmed?: boolean;
  /** V4.7.1: exact trimmed locationName that the manual coordinates were confirmed for */
  manualCoordsBoundLocation?: string | null;
}

export interface SubmitPreparationResult {
  nextInput: BirthInput;
  matchedCity: CityCatalogEntry | null;
  unmatchedLocation: boolean;
}

export type SubmitLocationIssueKind =
  | 'none'
  | 'unmatched_city'
  | 'invalid_coords'
  | 'invalid_timezone';

export interface SubmitLocationValidationResult {
  canSubmit: boolean;
  issueKind: SubmitLocationIssueKind;
  blockReason: string | null;
  prepared: SubmitPreparationResult;
}

export function isValidIanaTimezone(ianaTimezone: string): boolean {
  const trimmed = ianaTimezone.trim();
  if (!trimmed) return true;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

export function formatCoordPair(latitude: number, longitude: number, decimals = 2): string {
  const latDir = latitude >= 0 ? 'N' : 'S';
  const lonDir = longitude >= 0 ? 'E' : 'W';
  return `${Math.abs(latitude).toFixed(decimals)}°${latDir}, ${Math.abs(longitude).toFixed(decimals)}°${lonDir}`;
}

export function formatCityDisplayName(city: CityCatalogEntry): string {
  if (city.countryCn === '中国') {
    if (city.provinceCn && !city.provinceCn.startsWith(city.nameCn)) {
      const hasAdminSuffix =
        /(?:盟|地区|林区|自治州|市|县)$/.test(city.nameCn) ||
        (city.nameCn.length >= 3 && city.nameCn.endsWith('州'));
      return `${city.provinceCn} · ${hasAdminSuffix ? city.nameCn : `${city.nameCn}市`}`;
    }
    return `中国 · ${city.nameCn}`;
  }
  if (city.countryCn === city.nameCn) {
    return city.nameCn;
  }
  return `${city.countryCn} · ${city.nameCn}`;
}

export function formatCityMatchHint(city: CityCatalogEntry): string {
  return `已匹配：${formatCityDisplayName(city)}（${formatCoordPair(city.latitude, city.longitude)}）`;
}

export function applyCityToBirthInput(
  current: BirthInput,
  city: CityCatalogEntry,
  customLabel?: string,
): BirthInput {
  return {
    ...current,
    locationName: customLabel?.trim() || formatCityDisplayName(city),
    latitude: city.latitude,
    longitude: city.longitude,
    ianaTimezoneOverride: city.ianaTimezone,
  };
}

export function resolveBirthLocationInput(
  current: BirthInput,
  rawQuery: string,
): BirthLocationResolution {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return {
      matchedCity: null,
      nextInput: { ...current, locationName: '' },
      matchHint: null,
    };
  }

  const matched = resolveCityByName(trimmed);
  if (!matched) {
    return {
      matchedCity: null,
      nextInput: { ...current, locationName: rawQuery },
      matchHint: null,
    };
  }

  return {
    matchedCity: matched,
    nextInput: applyCityToBirthInput(current, matched, trimmed),
    matchHint: formatCityMatchHint(matched),
  };
}

/**
 * Enforces explicit priority: manual coordinate / IANA calibration ALWAYS takes precedence
 * over automatic city name lookup on form submission (V2-01).
 */
export function prepareBirthInputForSubmit(
  draft: BirthInput,
  options: SubmitPreparationOptions,
): SubmitPreparationResult {
  const trimmedLocation = draft.locationName?.trim() ?? '';

  if (!options.hasManualGeoOverride && options.locationTextDirty && trimmedLocation) {
    const resolved = resolveBirthLocationInput(draft, trimmedLocation);
    if (resolved.matchedCity) {
      return {
        nextInput: {
          ...resolved.nextInput,
          second: resolved.nextInput.second ?? 0,
          ianaTimezoneOverride: resolved.nextInput.ianaTimezoneOverride?.trim() || undefined,
        },
        matchedCity: resolved.matchedCity,
        unmatchedLocation: false,
      };
    }
    return {
      nextInput: {
        ...draft,
        second: draft.second ?? 0,
        ianaTimezoneOverride: draft.ianaTimezoneOverride?.trim() || undefined,
      },
      matchedCity: null,
      unmatchedLocation: true,
    };
  }

  const matched =
    !options.hasManualGeoOverride && trimmedLocation
      ? resolveCityByName(trimmedLocation)
      : null;

  return {
    nextInput: {
      ...draft,
      second: draft.second ?? 0,
      ianaTimezoneOverride: draft.ianaTimezoneOverride?.trim() || undefined,
    },
    matchedCity: matched,
    unmatchedLocation: !options.hasManualGeoOverride && Boolean(trimmedLocation) && !matched,
  };
}

/**
 * Validates birth location before applying form submission (V4.7 P1-1):
 * - Blocks silently reusing stale/Beijing coordinates when the typed city does not match
 *   the offline catalog and the user has NOT explicitly provided manual coordinates/timezone.
 * - Validates manual coordinate ranges and optional IANA timezone override.
 */
export function validateBirthLocationForSubmit(
  draft: BirthInput,
  options: SubmitPreparationOptions,
): SubmitLocationValidationResult {
  const prepared = prepareBirthInputForSubmit(draft, options);
  const trimmedLocation = prepared.nextInput.locationName?.trim() ?? '';
  const catalogMatch = trimmedLocation ? resolveCityByName(trimmedLocation) : null;

  const hasConfirmedCoords =
    options.hasManualCoordsConfirmed !== undefined
      ? options.hasManualCoordsConfirmed
      : options.hasManualGeoOverride;
  const boundLocation = options.manualCoordsBoundLocation;
  const coordsBoundToCurrentName =
    boundLocation === undefined
      ? hasConfirmedCoords
      : hasConfirmedCoords &&
        boundLocation !== null &&
        boundLocation.trim() === trimmedLocation;

  if (Boolean(trimmedLocation) && !catalogMatch && !coordsBoundToCurrentName) {
    const isRenameMismatch =
      typeof boundLocation === 'string' &&
      boundLocation.trim().length > 0 &&
      boundLocation.trim() !== trimmedLocation;
    return {
      canSubmit: false,
      issueKind: 'unmatched_city',
      blockReason: isRenameMismatch
        ? `地名已变更为「${trimmedLocation}」（原手填经纬度仅确认用于「${boundLocation.trim()}」），已阻止继续沿用旧坐标（${formatCoordPair(draft.latitude, draft.longitude)}）。请从候选列表选择匹配城市，或在下方「高级历法校准」重新填写该地经纬度。`
        : `未在离线城市库中匹配到「${trimmedLocation}」，已阻止沿用当前旧坐标（${formatCoordPair(draft.latitude, draft.longitude)}）生成错误地名图谱（仅修改时区不能替代经纬度校准）。请从候选列表选择匹配城市，或展开下方「高级历法校准」手动填写该地经纬度。`,
      prepared: {
        ...prepared,
        matchedCity: null,
        unmatchedLocation: true,
      },
    };
  }

  if (prepared.unmatchedLocation) {
    return {
      canSubmit: false,
      issueKind: 'unmatched_city',
      blockReason: `未在离线城市库中匹配到「${trimmedLocation}」，已阻止沿用当前旧坐标（${formatCoordPair(draft.latitude, draft.longitude)}）生成错误地名图谱。请从候选列表选择匹配城市，或展开下方「高级历法校准」手动填写该地经纬度与时区。`,
      prepared,
    };
  }

  const { latitude, longitude, ianaTimezoneOverride } = prepared.nextInput;
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return {
      canSubmit: false,
      issueKind: 'invalid_coords',
      blockReason:
        '手动填写的地理经纬度无效或超出范围（纬度需在 -90° ~ 90°、经度需在 -180° ~ 180°），请核对后再生成。',
      prepared,
    };
  }

  if (ianaTimezoneOverride && !isValidIanaTimezone(ianaTimezoneOverride)) {
    return {
      canSubmit: false,
      issueKind: 'invalid_timezone',
      blockReason: `手动填写的时区「${ianaTimezoneOverride}」不是有效的 IANA 时区标识（例如 Europe/London、Asia/Shanghai），请修正或留空按经纬度自动解析。`,
      prepared,
    };
  }

  const normalizedLocation =
    options.hasManualGeoOverride && !trimmedLocation
      ? `自定义坐标（${formatCoordPair(latitude, longitude)}）`
      : prepared.nextInput.locationName;

  return {
    canSubmit: true,
    issueKind: 'none',
    blockReason: null,
    prepared: {
      ...prepared,
      nextInput: {
        ...prepared.nextInput,
        locationName: normalizedLocation,
      },
    },
  };
}

export function queryCitySuggestions(query: string, limit = 8): CityCatalogEntry[] {
  return searchCities(query, limit);
}

/** Default highlight index: -1 means no suggestion is pre-selected until user navigates with Arrow keys. */
export const INITIAL_SUGGESTION_INDEX = -1;

export function stepSuggestionIndex(
  current: number,
  direction: 'down' | 'up',
  count: number,
): number {
  if (count <= 0) return INITIAL_SUGGESTION_INDEX;
  if (direction === 'down') {
    return current < 0 ? 0 : (current + 1) % count;
  }
  return current <= 0 ? count - 1 : current - 1;
}

export type LocationEnterAction =
  | { kind: 'select_suggestion'; city: CityCatalogEntry }
  | { kind: 'resolve_exact'; city: CityCatalogEntry }
  | { kind: 'submit_form' };

/**
 * Decides what pressing Enter in the birthplace input should do (V2-02):
 * 1. If the user explicitly highlighted a dropdown item via Arrow keys (`highlightedIndex >= 0`),
 *    apply that explicitly chosen city.
 * 2. Otherwise (direct Enter with `highlightedIndex === -1`), NEVER auto-pick fuzzy `suggestions[0]`:
 *    only auto-resolve when `resolveCityByName` returns a validated match (and no manual override is active);
 *    conflicting province-city strings (e.g. "辽宁省长春市") or unknown names fall through to `submit_form`,
 *    preserving existing coordinates and the unmatched-location notice.
 */
export function resolveLocationEnterAction(params: {
  draft: BirthInput;
  suggestions: readonly CityCatalogEntry[];
  highlightedIndex: number;
  showSuggestions: boolean;
  hasManualGeoOverride: boolean;
}): LocationEnterAction {
  const { draft, suggestions, highlightedIndex, showSuggestions, hasManualGeoOverride } = params;

  if (showSuggestions && highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
    const chosen = suggestions[highlightedIndex];
    if (chosen) {
      return { kind: 'select_suggestion', city: chosen };
    }
  }

  if (!hasManualGeoOverride) {
    const exactResolution = resolveBirthLocationInput(draft, draft.locationName ?? '');
    if (exactResolution.matchedCity) {
      return { kind: 'resolve_exact', city: exactResolution.matchedCity };
    }
  }

  return { kind: 'submit_form' };
}
