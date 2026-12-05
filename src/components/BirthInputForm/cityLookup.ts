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
}

export interface SubmitPreparationResult {
  nextInput: BirthInput;
  matchedCity: CityCatalogEntry | null;
  unmatchedLocation: boolean;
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
