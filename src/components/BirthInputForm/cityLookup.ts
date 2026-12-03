import type { BirthInput, CityCatalogEntry } from '../../../types/cosmos.schema';
import { resolveCityByName, searchCities } from '../../data/cities';

export interface BirthLocationResolution {
  matchedCity: CityCatalogEntry | null;
  nextInput: BirthInput;
  matchHint: string | null;
}

export function formatCoordPair(latitude: number, longitude: number): string {
  const latDir = latitude >= 0 ? 'N' : 'S';
  const lonDir = longitude >= 0 ? 'E' : 'W';
  return `${Math.abs(latitude).toFixed(2)}°${latDir}, ${Math.abs(longitude).toFixed(2)}°${lonDir}`;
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
  const place =
    city.countryCn === '中国' && city.provinceCn && !city.provinceCn.startsWith(city.nameCn)
      ? `${city.provinceCn} · ${city.nameCn}市`
      : city.provinceCn
        ? `${city.countryCn} · ${city.nameCn}`
        : `${city.countryCn} · ${city.nameCn}`;
  return `已匹配：${place}（${formatCoordPair(city.latitude, city.longitude)}）`;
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

export function queryCitySuggestions(query: string, limit = 8): CityCatalogEntry[] {
  return searchCities(query, limit);
}
