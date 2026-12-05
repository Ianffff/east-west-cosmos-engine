import type { BirthInput } from '../../types/cosmos.schema';

export const SAVED_PROFILES_STORAGE_KEY = 'cosmos_engine_saved_profiles_v1';
export const MAX_SAVED_PROFILES = 20;

export interface SavedBirthProfile {
  id: string;
  label: string;
  input: BirthInput;
  savedAtIso: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function getBrowserLocalStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function shortCityName(locationName?: string): string {
  const raw = (locationName ?? '').trim();
  if (!raw) return '自定义坐标';
  const parts = raw.split('·').map((s) => s.trim()).filter(Boolean);
  const last = parts[parts.length - 1] ?? raw;
  return last.replace(/市$/, '');
}

export function formatProfileChipMeta(input: BirthInput): string {
  const genderCn = input.gender === 'male' ? '男' : '女';
  return `${input.year}.${pad2(input.month)}.${pad2(input.day)} · ${shortCityName(input.locationName)} · ${genderCn}`;
}

function buildBirthSignature(input: BirthInput): string {
  return [
    input.year,
    input.month,
    input.day,
    input.hour,
    input.minute,
    input.second ?? 0,
    input.gender,
    input.ziHourSect ?? 2,
    input.latitude.toFixed(3),
    input.longitude.toFixed(3),
  ].join('|');
}

function isValidBirthInput(raw: unknown): raw is BirthInput {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.year === 'number' &&
    Number.isFinite(obj.year) &&
    typeof obj.month === 'number' &&
    Number.isFinite(obj.month) &&
    typeof obj.day === 'number' &&
    Number.isFinite(obj.day) &&
    typeof obj.hour === 'number' &&
    Number.isFinite(obj.hour) &&
    typeof obj.minute === 'number' &&
    Number.isFinite(obj.minute) &&
    typeof obj.latitude === 'number' &&
    Number.isFinite(obj.latitude) &&
    typeof obj.longitude === 'number' &&
    Number.isFinite(obj.longitude) &&
    (obj.gender === 'male' || obj.gender === 'female')
  );
}

function persistProfiles(
  profiles: SavedBirthProfile[],
  storage: StorageLike | null,
): void {
  if (!storage) return;
  try {
    storage.setItem(SAVED_PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Gracefully ignore Safari private browsing or quota errors
  }
}

export function loadSavedProfiles(storage: StorageLike | null): SavedBirthProfile[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SAVED_PROFILES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid: SavedBirthProfile[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as SavedBirthProfile).id === 'string' &&
        typeof (item as SavedBirthProfile).label === 'string' &&
        isValidBirthInput((item as SavedBirthProfile).input)
      ) {
        valid.push({
          id: (item as SavedBirthProfile).id,
          label: (item as SavedBirthProfile).label.trim().slice(0, 24) || '未命名档案',
          input: { ...(item as SavedBirthProfile).input },
          savedAtIso:
            typeof (item as SavedBirthProfile).savedAtIso === 'string'
              ? (item as SavedBirthProfile).savedAtIso
              : new Date().toISOString(),
        });
      }
      if (valid.length >= MAX_SAVED_PROFILES) break;
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveBirthProfile(
  existing: SavedBirthProfile[],
  rawLabel: string,
  input: BirthInput,
  storage: StorageLike | null,
): SavedBirthProfile[] {
  const cleanLabel = rawLabel.trim().slice(0, 24) || formatProfileChipMeta(input);
  const sig = buildBirthSignature(input);
  const nowIso = new Date().toISOString();

  const matched = existing.find(
    (p) => buildBirthSignature(p.input) === sig || p.label === cleanLabel,
  );
  const entry: SavedBirthProfile = {
    id: matched?.id ?? `prof-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    label: cleanLabel,
    input: { ...input },
    savedAtIso: nowIso,
  };

  const rest = existing.filter(
    (p) => p.id !== entry.id && buildBirthSignature(p.input) !== sig && p.label !== cleanLabel,
  );
  const next = [entry, ...rest].slice(0, MAX_SAVED_PROFILES);
  persistProfiles(next, storage);
  return next;
}

export function deleteBirthProfile(
  existing: SavedBirthProfile[],
  id: string,
  storage: StorageLike | null,
): SavedBirthProfile[] {
  const next = existing.filter((p) => p.id !== id);
  persistProfiles(next, storage);
  return next;
}
