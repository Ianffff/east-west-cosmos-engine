import type { BirthInput, CityCatalogEntry } from '../../../types/cosmos.schema';
import { resolveCityByName, searchCities } from '../../data/cities';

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
      return `${city.provinceCn} · ${city.nameCn}市`;
    }
    return `中国 · ${city.nameCn}`;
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
