import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  BirthInput,
  CityCatalogEntry,
  Gender,
  PhysicalAstroPayload,
  ZiHourSect,
} from '../../../types/cosmos.schema';
import {
  BIRTH_PRESETS,
  PUBLIC_DEMO_PRESETS,
  formatSignedMinutes,
  type BirthPreset,
} from '../../ui/cosmosClient';
import { formatProfileChipMeta, type SavedBirthProfile } from '../../ui/savedProfiles';
import { buildPlainTstHint, type ViewMode } from '../../ui/plainLanguage';
import {
  HOUR_SHICHEN_OPTIONS,
  INITIAL_SUGGESTION_INDEX,
  applyBirthDateFieldChange,
  applyCityToBirthInput,
  findCityById,
  formatCityDisplayName,
  formatCityMatchHint,
  formatCoordPair,
  getCityRegionGroups,
  getDaysInMonth,
  isValidIanaTimezone,
  queryCitySuggestions,
  regionKeyOfCity,
  resolveBirthLocationInput,
  resolveLocationEnterAction,
  stepSuggestionIndex,
  validateBirthLocationForSubmit,
} from './cityLookup';
import './BirthInputForm.css';

const YEAR_OPTIONS: readonly number[] = Array.from({ length: 201 }, (_, i) => 1900 + i);
const MONTH_OPTIONS: readonly number[] = Array.from({ length: 12 }, (_, i) => i + 1);
const HOUR_SIMPLE_OPTIONS: readonly { value: number; label: string }[] = Array.from(
  { length: 24 },
  (_, h) => ({ value: h, label: `${String(h).padStart(2, '0')}点` }),
);
const MINUTE_OPTIONS: readonly number[] = Array.from({ length: 60 }, (_, i) => i);

interface BirthInputFormProps {
  value: BirthInput;
  activePresetId: string | null;
  layer1: PhysicalAstroPayload | null;
  errorMessage: string | null;
  onApply: (nextInput: BirthInput, presetId: string | null) => void;
  /** Optional explicit user-submit callback for triggering downstream visual pulse / scroll feedback */
  onExplicitGenerate?: () => void;
  /** Optional short chart summary (e.g. BaZi four pillars) shown in generation confirmation toast */
  generatedSummary?: string;
  /** Locally saved birth profiles stored strictly in browser localStorage */
  savedProfiles?: SavedBirthProfile[];
  activeSavedProfileId?: string | null;
  onSelectSavedProfile?: (profile: SavedBirthProfile) => void;
  onSaveCurrentProfile?: (label: string, input: BirthInput) => void;
  onDeleteSavedProfile?: (id: string) => void;
  /** V5.1 global view mode ('simple' minimalist vs 'pro' observatory; standalone defaults to 'pro') */
  viewMode?: ViewMode;
}

function coordsDifferFromCity(input: BirthInput, city: CityCatalogEntry | null): boolean {
  if (!city) return false;
  const latDiff = Math.abs(input.latitude - city.latitude) > 1e-4;
  const lonDiff = Math.abs(input.longitude - city.longitude) > 1e-4;
  return latDiff || lonDiff;
}

export const BirthInputForm: React.FC<BirthInputFormProps> = ({
  value,
  activePresetId,
  layer1,
  errorMessage,
  onApply,
  onExplicitGenerate,
  generatedSummary,
  savedProfiles = [],
  activeSavedProfileId = null,
  onSelectSavedProfile,
  onSaveCurrentProfile,
  onDeleteSavedProfile,
  viewMode = 'pro',
}) => {
  const isSimple = viewMode === 'simple';
  const [draft, setDraft] = useState<BirthInput>(value);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState<number>(INITIAL_SUGGESTION_INDEX);
  const [matchedCity, setMatchedCity] = useState<CityCatalogEntry | null>(() => {
    const res = resolveBirthLocationInput(value, value.locationName ?? '');
    return coordsDifferFromCity(value, res.matchedCity) ? null : res.matchedCity;
  });
  const [hasManualGeoOverride, setHasManualGeoOverride] = useState<boolean>(() => {
    const res = resolveBirthLocationInput(value, value.locationName ?? '');
    return coordsDifferFromCity(value, res.matchedCity);
  });
  const [manualCoordsBoundLocation, setManualCoordsBoundLocation] = useState<string | null>(() => {
    const res = resolveBirthLocationInput(value, value.locationName ?? '');
    return coordsDifferFromCity(value, res.matchedCity) ? (value.locationName?.trim() ?? '') : null;
  });
  const [hasExplicitTzOverride, setHasExplicitTzOverride] = useState<boolean>(() => {
    const res = resolveBirthLocationInput(value, value.locationName ?? '');
    return Boolean(
      value.ianaTimezoneOverride?.trim() &&
        (!res.matchedCity || value.ianaTimezoneOverride.trim() !== res.matchedCity.ianaTimezone),
    );
  });
  const [locationTextDirty, setLocationTextDirty] = useState<boolean>(false);
  const [locationBlockError, setLocationBlockError] = useState<string | null>(null);
  const [cityInputMode, setCityInputMode] = useState<'picker' | 'search'>('picker');
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [showPresets, setShowPresets] = useState<boolean>(false);
  const [showSavedProfiles, setShowSavedProfiles] = useState<boolean>(false);
  const [profileNickname, setProfileNickname] = useState<string>('');
  const [profileSavedFlash, setProfileSavedFlash] = useState<boolean>(false);
  const [submitPhase, setSubmitPhase] = useState<'idle' | 'calibrating' | 'done'>('idle');
  const [coordDraftText, setCoordDraftText] = useState<{
    latitude: string;
    longitude: string;
    second: string;
  }>(() => ({
    latitude: String(value.latitude),
    longitude: String(value.longitude),
    second: String(value.second ?? 0),
  }));
  const [toastNonce, setToastNonce] = useState<number>(0);
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const [toastHeadline, setToastHeadline] = useState<string>('');
  const locationWrapRef = useRef<HTMLDivElement | null>(null);
  const latInputRef = useRef<HTMLInputElement | null>(null);
  const lonInputRef = useRef<HTMLInputElement | null>(null);
  const tzInputRef = useRef<HTMLInputElement | null>(null);
  const feedbackTimersRef = useRef<number[]>([]);
  const blurTimerRef = useRef<number | null>(null);
  const draftRef = useRef<BirthInput>(draft);
  const coordDraftTextRef = useRef(coordDraftText);
  const hasManualGeoOverrideRef = useRef<boolean>(hasManualGeoOverride);
  const manualCoordsBoundLocationRef = useRef<string | null>(manualCoordsBoundLocation);
  const hasExplicitTzOverrideRef = useRef<boolean>(hasExplicitTzOverride);
  const locationTextDirtyRef = useRef<boolean>(locationTextDirty);
  const lastConfirmedManualGeoRef = useRef<{
    locationName: string;
    latitude: number;
    longitude: number;
    ianaTimezoneOverride?: string;
  } | null>(null);

  draftRef.current = draft;
  coordDraftTextRef.current = coordDraftText;
  hasManualGeoOverrideRef.current = hasManualGeoOverride;
  manualCoordsBoundLocationRef.current = manualCoordsBoundLocation;
  hasExplicitTzOverrideRef.current = hasExplicitTzOverride;
  locationTextDirtyRef.current = locationTextDirty;

  const clearBlurTimer = () => {
    if (blurTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
  };

  const clearFeedbackTimers = () => {
    for (const id of feedbackTimersRef.current) {
      window.clearTimeout(id);
    }
    feedbackTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearFeedbackTimers();
      clearBlurTimer();
    };
  }, []);

  // Immediately clear any green confirmation feedback if submission produced a validation error (fixes C3)
  useEffect(() => {
    if (errorMessage) {
      clearFeedbackTimers();
      setSubmitPhase('idle');
      setToastVisible(false);
    }
  }, [errorMessage]);

  const hasPendingChanges =
    draft.year !== value.year ||
    draft.month !== value.month ||
    draft.day !== value.day ||
    draft.hour !== value.hour ||
    draft.minute !== value.minute ||
    (draft.second ?? 0) !== (value.second ?? 0) ||
    draft.gender !== value.gender ||
    (draft.ziHourSect ?? 2) !== (value.ziHourSect ?? 2) ||
    (draft.ambiguousTimePreference ?? 'earlier') !== (value.ambiguousTimePreference ?? 'earlier') ||
    Boolean(draft.southernHemisphereClimateMirror) !== Boolean(value.southernHemisphereClimateMirror) ||
    (draft.ianaTimezoneOverride ?? '').trim() !== (value.ianaTimezoneOverride ?? '').trim() ||
    (draft.locationName ?? '').trim() !== (value.locationName ?? '').trim() ||
    Math.abs(draft.latitude - value.latitude) > 1e-4 ||
    Math.abs(draft.longitude - value.longitude) > 1e-4;

  const triggerGenerationFeedback = (submittedInput: BirthInput) => {
    if (typeof window === 'undefined') return;
    clearFeedbackTimers();
    const pad2 = (n: number) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
    const dateStamp = `${submittedInput.year}-${pad2(submittedInput.month)}-${pad2(submittedInput.day)} ${pad2(submittedInput.hour)}:${pad2(submittedInput.minute)}`;
    const placeStamp = submittedInput.locationName?.trim() || formatCoordPair(submittedInput.latitude, submittedInput.longitude);
    const genderStamp = submittedInput.gender === 'male' ? '男' : '女';

    setSubmitPhase('calibrating');
    setToastHeadline(`${dateStamp} · ${placeStamp} · ${genderStamp}`);
    setToastNonce((n) => n + 1);
    setToastVisible(true);

    const tDone = window.setTimeout(() => {
      setSubmitPhase('done');
    }, 260);
    const tResetBtn = window.setTimeout(() => {
      setSubmitPhase('idle');
    }, 3200);
    const tHideToast = window.setTimeout(() => {
      setToastVisible(false);
    }, 5500);
    feedbackTimersRef.current = [tDone, tResetBtn, tHideToast];
  };

  useEffect(() => {
    setDraft(value);
    setCoordDraftText({
      latitude: String(value.latitude),
      longitude: String(value.longitude),
      second: String(value.second ?? 0),
    });
    const initial = resolveBirthLocationInput(value, value.locationName ?? '');
    const trimmedValLoc = value.locationName?.trim() ?? '';
    const confirmedManual = lastConfirmedManualGeoRef.current;
    const matchesConfirmedManual = Boolean(
      confirmedManual &&
        confirmedManual.locationName === trimmedValLoc &&
        Math.abs(value.latitude - confirmedManual.latitude) < 1e-4 &&
        Math.abs(value.longitude - confirmedManual.longitude) < 1e-4,
    );
    const manualOverride =
      coordsDifferFromCity(value, initial.matchedCity) ||
      (initial.matchedCity === null && matchesConfirmedManual);
    setHasManualGeoOverride(manualOverride);
    setManualCoordsBoundLocation(manualOverride ? trimmedValLoc : null);
    setHasExplicitTzOverride(
      Boolean(
        value.ianaTimezoneOverride?.trim() &&
          (!initial.matchedCity || value.ianaTimezoneOverride.trim() !== initial.matchedCity.ianaTimezone),
      ),
    );
    setMatchedCity(manualOverride ? null : initial.matchedCity);
    setLocationTextDirty(false);
    setLocationBlockError(null);
  }, [value]);

  const activePreset =
    PUBLIC_DEMO_PRESETS.find((p) => p.id === activePresetId) ??
    BIRTH_PRESETS.find((p) => p.id === activePresetId) ??
    null;

  const parsedLatLive =
    coordDraftText.latitude.trim() === '' ? Number.NaN : Number(coordDraftText.latitude.trim());
  const parsedLonLive =
    coordDraftText.longitude.trim() === '' ? Number.NaN : Number(coordDraftText.longitude.trim());
  const latOutOfRange =
    !Number.isFinite(parsedLatLive) || parsedLatLive < -90 || parsedLatLive > 90;
  const lonOutOfRange =
    !Number.isFinite(parsedLonLive) || parsedLonLive < -180 || parsedLonLive > 180;
  const tzInvalidLive = Boolean(
    draft.ianaTimezoneOverride?.trim() && !isValidIanaTimezone(draft.ianaTimezoneOverride),
  );
  const hasInvalidManualCoord = latOutOfRange || lonOutOfRange;
  const coordFieldError = {
    latitude: latOutOfRange ? '纬度须在 -90° ~ +90° 之间，请修正有效数值' : null,
    longitude: lonOutOfRange ? '经度须在 -180° ~ +180° 之间，请修正有效数值' : null,
    timezone: tzInvalidLive ? '请输入有效的 IANA 时区（如 Europe/London）或留空自动匹配' : null,
  };

  const suggestions = useMemo(
    () => queryCitySuggestions(draft.locationName ?? '', 8),
    [draft.locationName],
  );

  // Detect special boundary times so we can gently notify without forcing jargon on every user
  const isLateZiHour = draft.hour === 23;
  const isDstFoldCase = Boolean(
    draft.ambiguousTimePreference === 'later' ||
      (activePresetId === 'beijing-1991-dst-fold' && !hasPendingChanges),
  );
  const needsCalendarAttention = isLateZiHour || isDstFoldCase;

  const trimmedLocation = draft.locationName?.trim() ?? '';
  const isUnmatchedLocation =
    !hasManualGeoOverride && Boolean(trimmedLocation) && matchedCity === null;
  const effectiveTzLabel =
    draft.ianaTimezoneOverride?.trim() || layer1?.time.ianaTimezone || '按坐标自动反查';

  const regionGroups = useMemo(() => getCityRegionGroups(), []);
  const chinaRegions = useMemo(() => regionGroups.filter((g) => g.isChina), [regionGroups]);
  const overseasRegions = useMemo(() => regionGroups.filter((g) => !g.isChina), [regionGroups]);

  const isCustomPickerState = hasManualGeoOverride || matchedCity === null;
  const activeRegionKey = useMemo(() => {
    if (matchedCity && !hasManualGeoOverride) return regionKeyOfCity(matchedCity);
    return '';
  }, [matchedCity, hasManualGeoOverride]);

  const activeRegionCities = useMemo(() => {
    if (!activeRegionKey) return [];
    return regionGroups.find((g) => g.regionKey === activeRegionKey)?.cities ?? [];
  }, [regionGroups, activeRegionKey]);

  const isSingleCityRegion = !isCustomPickerState && activeRegionCities.length === 1;

  const dayOptions = useMemo(() => {
    const count = getDaysInMonth(draft.year, draft.month);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [draft.year, draft.month]);

  const updateDateSelectField = (
    key: 'year' | 'month' | 'day' | 'hour' | 'minute',
    raw: string,
  ) => {
    const num = Number(raw);
    if (!Number.isFinite(num)) return;
    setDraft((prev) => applyBirthDateFieldChange(prev, key, num));
  };

  const handleRegionSelectChange = (nextRegionKey: string) => {
    if (!nextRegionKey) return;
    const group = regionGroups.find((g) => g.regionKey === nextRegionKey);
    const firstCity = group?.cities[0];
    if (firstCity) {
      commitCitySelection(firstCity);
    }
  };

  const handleCitySelectChange = (cityId: string) => {
    if (!cityId) return;
    const found = findCityById(cityId);
    if (found) {
      commitCitySelection(found);
    }
  };

  const updateNumberField = (
    key: 'second' | 'latitude' | 'longitude',
    raw: string,
  ) => {
    setCoordDraftText((prev) => ({ ...prev, [key]: raw }));
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
      return;
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return;
    if (key === 'latitude' || key === 'longitude') {
      const boundName = draftRef.current.locationName?.trim() ?? '';
      setMatchedCity(null);
      setHasManualGeoOverride(true);
      setManualCoordsBoundLocation(boundName);
      setLocationBlockError(null);
      setDraft((prev) => ({
        ...prev,
        [key]: num,
        // Drop stale city-derived timezone (e.g. Asia/Shanghai) when user enters manual coordinates
        // unless the user explicitly specified a custom IANA timezone override.
        ianaTimezoneOverride: hasExplicitTzOverrideRef.current
          ? prev.ianaTimezoneOverride
          : undefined,
      }));
      return;
    }
    setDraft((prev) => ({ ...prev, [key]: num }));
  };

  const syncCoordTextOnBlur = (key: 'second' | 'latitude' | 'longitude') => {
    setCoordDraftText((prev) => ({
      ...prev,
      [key]: String(key === 'second' ? (draftRef.current.second ?? 0) : draftRef.current[key]),
    }));
  };

  const handleTimezoneOverrideChange = (rawTz: string) => {
    // V4.7.1: Editing timezone alone NEVER confirms manual latitude/longitude for an unmatched city!
    setHasExplicitTzOverride(Boolean(rawTz.trim()));
    setLocationBlockError(null);
    setDraft((prev) => ({ ...prev, ianaTimezoneOverride: rawTz }));
  };

  const commitCitySelection = (city: CityCatalogEntry, customLabel?: string) => {
    clearBlurTimer();
    const next = applyCityToBirthInput(draftRef.current, city, customLabel);
    setDraft(next);
    setCoordDraftText((prev) => ({
      ...prev,
      latitude: String(next.latitude),
      longitude: String(next.longitude),
    }));
    setMatchedCity(city);
    setHasManualGeoOverride(false);
    setManualCoordsBoundLocation(null);
    setHasExplicitTzOverride(false);
    lastConfirmedManualGeoRef.current = null;
    setLocationTextDirty(false);
    setLocationBlockError(null);
    setShowSuggestions(false);
    setActiveSuggestionIdx(INITIAL_SUGGESTION_INDEX);
  };

  const handleToggleCityInputMode = () => {
    clearBlurTimer();
    if (cityInputMode === 'search' && locationTextDirtyRef.current && !hasManualGeoOverrideRef.current) {
      const resolution = resolveBirthLocationInput(
        draftRef.current,
        draftRef.current.locationName ?? '',
      );
      if (resolution.matchedCity) {
        setDraft(resolution.nextInput);
        setCoordDraftText((prev) => ({
          ...prev,
          latitude: String(resolution.nextInput.latitude),
          longitude: String(resolution.nextInput.longitude),
        }));
        setMatchedCity(resolution.matchedCity);
        setLocationTextDirty(false);
        setLocationBlockError(null);
      } else {
        setMatchedCity(null);
      }
      setShowSuggestions(false);
    }
    setCityInputMode((m) => (m === 'picker' ? 'search' : 'picker'));
  };

  const handleLocationChange = (rawText: string) => {
    const trimmed = rawText.trim();
    setDraft((prev) => ({ ...prev, locationName: rawText }));
    setLocationTextDirty(true);
    const boundMatches =
      manualCoordsBoundLocationRef.current !== null &&
      manualCoordsBoundLocationRef.current === trimmed;
    const probe = resolveBirthLocationInput(draftRef.current, rawText);
    if (boundMatches) {
      setHasManualGeoOverride(true);
      setMatchedCity(null);
      setLocationBlockError(null);
    } else if (probe.matchedCity) {
      setHasManualGeoOverride(false);
      setManualCoordsBoundLocation(null);
      setHasExplicitTzOverride(false);
      setMatchedCity(probe.matchedCity);
      setLocationBlockError(null);
      // P2-7: Immediately sync both coordinate badges & advanced coord inputs while still editing
      const matchedLat = probe.matchedCity.latitude;
      const matchedLon = probe.matchedCity.longitude;
      const matchedTz = probe.matchedCity.ianaTimezone;
      setDraft((prev) => ({
        ...prev,
        locationName: rawText,
        latitude: matchedLat,
        longitude: matchedLon,
        ianaTimezoneOverride: matchedTz,
      }));
      setCoordDraftText((prev) => ({
        ...prev,
        latitude: String(matchedLat),
        longitude: String(matchedLon),
      }));
    } else {
      // V4.7.1: Renaming to a different unmatched place invalidates previously confirmed manual coordinates & timezone!
      setHasManualGeoOverride(false);
      setHasExplicitTzOverride(false);
      setMatchedCity(null);
    }
    setShowSuggestions(true);
    setActiveSuggestionIdx(INITIAL_SUGGESTION_INDEX);
  };

  const validateCurrentDraftForAction = () => {
    const rawLat = coordDraftTextRef.current.latitude.trim();
    const rawLon = coordDraftTextRef.current.longitude.trim();
    const parsedLat = rawLat === '' ? Number.NaN : Number(rawLat);
    const parsedLon = rawLon === '' ? Number.NaN : Number(rawLon);
    const coordsConfirmed =
      hasManualGeoOverrideRef.current && manualCoordsBoundLocationRef.current !== null;
    const candidateDraft: BirthInput = coordsConfirmed
      ? {
          ...draftRef.current,
          latitude: parsedLat,
          longitude: parsedLon,
        }
      : draftRef.current;

    return validateBirthLocationForSubmit(candidateDraft, {
      hasManualGeoOverride: hasManualGeoOverrideRef.current,
      hasManualCoordsConfirmed: coordsConfirmed,
      manualCoordsBoundLocation: manualCoordsBoundLocationRef.current,
      locationTextDirty: locationTextDirtyRef.current,
    });
  };

  const focusInvalidFieldIfNeeded = (issueKind: string) => {
    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      let target: HTMLInputElement | null = null;
      if (issueKind === 'invalid_coords') {
        const rawLat = coordDraftTextRef.current.latitude.trim();
        const latNum = rawLat === '' ? Number.NaN : Number(rawLat);
        const isLatBad = !Number.isFinite(latNum) || latNum < -90 || latNum > 90;
        target = isLatBad ? latInputRef.current : lonInputRef.current;
      } else if (issueKind === 'invalid_timezone') {
        target = tzInputRef.current;
      }
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.focus();
      }
    });
  };

  const handleApplyForm = () => {
    clearBlurTimer();
    const validation = validateCurrentDraftForAction();
    if (!validation.canSubmit) {
      clearFeedbackTimers();
      setSubmitPhase('idle');
      setToastVisible(false);
      setShowSuggestions(false);
      setShowAdvanced(true);
      setLocationBlockError(validation.blockReason);
      focusInvalidFieldIfNeeded(validation.issueKind);
      return;
    }

    const { prepared } = validation;
    setLocationBlockError(null);
    if (hasManualGeoOverrideRef.current && manualCoordsBoundLocationRef.current !== null) {
      lastConfirmedManualGeoRef.current = {
        locationName: prepared.nextInput.locationName?.trim() ?? '',
        latitude: prepared.nextInput.latitude,
        longitude: prepared.nextInput.longitude,
        ianaTimezoneOverride: prepared.nextInput.ianaTimezoneOverride,
      };
    } else {
      lastConfirmedManualGeoRef.current = null;
    }
    setDraft(prepared.nextInput);
    setCoordDraftText({
      latitude: String(prepared.nextInput.latitude),
      longitude: String(prepared.nextInput.longitude),
      second: String(prepared.nextInput.second ?? 0),
    });
    if (!hasManualGeoOverrideRef.current) {
      setMatchedCity(prepared.matchedCity);
    }
    setLocationTextDirty(false);
    setShowSuggestions(false);
    onApply(prepared.nextInput, null);
    onExplicitGenerate?.();
    triggerGenerationFeedback(prepared.nextInput);
  };

  const handleLocationKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && suggestions.length > 0) {
      e.preventDefault();
      setShowSuggestions(true);
      setActiveSuggestionIdx((idx) => stepSuggestionIndex(idx, 'down', suggestions.length));
    } else if (e.key === 'ArrowUp' && suggestions.length > 0) {
      e.preventDefault();
      setShowSuggestions(true);
      setActiveSuggestionIdx((idx) => stepSuggestionIndex(idx, 'up', suggestions.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const action = resolveLocationEnterAction({
        draft: draftRef.current,
        suggestions,
        highlightedIndex: activeSuggestionIdx,
        showSuggestions,
        hasManualGeoOverride: hasManualGeoOverrideRef.current,
      });
      if (action.kind === 'select_suggestion') {
        commitCitySelection(action.city);
        return;
      }
      if (action.kind === 'resolve_exact') {
        commitCitySelection(action.city, draftRef.current.locationName);
        return;
      }
      setShowSuggestions(false);
      setActiveSuggestionIdx(INITIAL_SUGGESTION_INDEX);
      handleApplyForm();
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setActiveSuggestionIdx(INITIAL_SUGGESTION_INDEX);
    }
  };

  const handleLocationBlur = () => {
    clearBlurTimer();
    if (typeof window === 'undefined') return;
    blurTimerRef.current = window.setTimeout(() => {
      blurTimerRef.current = null;
      if (
        locationWrapRef.current &&
        locationWrapRef.current.contains(document.activeElement)
      ) {
        return;
      }
      setShowSuggestions(false);
      if (hasManualGeoOverrideRef.current || !locationTextDirtyRef.current) {
        return;
      }
      const latestDraft = draftRef.current;
      const resolution = resolveBirthLocationInput(latestDraft, latestDraft.locationName ?? '');
      if (resolution.matchedCity) {
        setMatchedCity(resolution.matchedCity);
        setDraft(resolution.nextInput);
        setCoordDraftText((prev) => ({
          ...prev,
          latitude: String(resolution.nextInput.latitude),
          longitude: String(resolution.nextInput.longitude),
        }));
        setLocationTextDirty(false);
      } else {
        setMatchedCity(null);
      }
    }, 120);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleApplyForm();
  };

  const handleSelectPreset = (preset: BirthPreset) => {
    clearBlurTimer();
    const next: BirthInput = { ...preset.input };
    setDraft(next);
    setCoordDraftText({
      latitude: String(next.latitude),
      longitude: String(next.longitude),
      second: String(next.second ?? 0),
    });
    setHasManualGeoOverride(false);
    setManualCoordsBoundLocation(null);
    setHasExplicitTzOverride(false);
    lastConfirmedManualGeoRef.current = null;
    setLocationTextDirty(false);
    setLocationBlockError(null);
    setMatchedCity(resolveBirthLocationInput(next, next.locationName ?? '').matchedCity);
    setShowSuggestions(false);
    setActiveSuggestionIdx(INITIAL_SUGGESTION_INDEX);
    onApply(next, preset.id);
    onExplicitGenerate?.();
    triggerGenerationFeedback(next);
  };

  const handleGenderChange = (gender: Gender) => {
    setDraft((prev) => ({ ...prev, gender }));
  };

  const handleZiSectChange = (ziHourSect: ZiHourSect) => {
    setDraft((prev) => ({ ...prev, ziHourSect }));
  };

  const handleAmbiguousChange = (ambiguousTimePreference: 'earlier' | 'later') => {
    setDraft((prev) => ({ ...prev, ambiguousTimePreference }));
  };

  const handleSaveProfileClick = () => {
    if (!onSaveCurrentProfile) return;
    const validation = validateCurrentDraftForAction();
    if (!validation.canSubmit) {
      setShowAdvanced(true);
      setLocationBlockError(validation.blockReason);
      focusInvalidFieldIfNeeded(validation.issueKind);
      return;
    }
    setLocationBlockError(null);
    onSaveCurrentProfile(profileNickname, validation.prepared.nextInput);
    setProfileNickname('');
    setProfileSavedFlash(true);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => setProfileSavedFlash(false), 2000);
    }
  };

  const handleLoadSavedProfile = (profile: SavedBirthProfile) => {
    clearBlurTimer();
    const next: BirthInput = { ...profile.input };
    setDraft(next);
    setCoordDraftText({
      latitude: String(next.latitude),
      longitude: String(next.longitude),
      second: String(next.second ?? 0),
    });
    const res = resolveBirthLocationInput(next, next.locationName ?? '');
    const manual = coordsDifferFromCity(next, res.matchedCity);
    const savedTrimmedLoc = next.locationName?.trim() ?? '';
    setHasManualGeoOverride(manual || res.matchedCity === null);
    setManualCoordsBoundLocation(manual || res.matchedCity === null ? savedTrimmedLoc : null);
    if (manual || res.matchedCity === null) {
      lastConfirmedManualGeoRef.current = {
        locationName: savedTrimmedLoc,
        latitude: next.latitude,
        longitude: next.longitude,
        ianaTimezoneOverride: next.ianaTimezoneOverride,
      };
    } else {
      lastConfirmedManualGeoRef.current = null;
    }
    setHasExplicitTzOverride(
      Boolean(
        next.ianaTimezoneOverride?.trim() &&
          (!res.matchedCity || next.ianaTimezoneOverride.trim() !== res.matchedCity.ianaTimezone),
      ),
    );
    setMatchedCity(manual ? null : res.matchedCity);
    setLocationTextDirty(false);
    setLocationBlockError(null);
    setShowSuggestions(false);
    onSelectSavedProfile?.(profile);
    triggerGenerationFeedback(next);
  };

  const time = layer1?.time;
  const horizon = layer1?.horizon;
  const simpleTstHint = isSimple ? buildPlainTstHint(layer1) : null;

  return (
    <div className={`obs-panel obs-panel-bronze ${isSimple ? 'birth-form-simple' : ''}`}>
      <div className="obs-panel-header">
        <div className="obs-panel-title">
          <span>{isSimple ? '输入你的出生信息' : '出生时空录入'}</span>
          {!isSimple && <span className="layer-badge layer-badge-1">物理观测入口</span>}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            className={`obs-btn obs-btn-ghost ${showSavedProfiles ? 'active-ghost' : ''}`}
            onClick={() => {
              setShowSavedProfiles((v) => !v);
              setShowPresets(false);
            }}
            aria-expanded={showSavedProfiles}
          >
            {showSavedProfiles
              ? '收起我的档案'
              : `我的档案${savedProfiles.length > 0 ? ` (${savedProfiles.length})` : ''}`}
          </button>
          <button
            type="button"
            className={`obs-btn obs-btn-ghost ${showPresets ? 'active-ghost' : ''}`}
            onClick={() => {
              setShowPresets((v) => !v);
              setShowSavedProfiles(false);
            }}
            aria-expanded={showPresets}
          >
            {showPresets
              ? '收起示例'
              : isSimple
                ? '看看示例'
                : `切换典型案例${activePreset ? ` · ${activePreset.label.split(' · ')[0]}` : ''}`}
          </button>
        </div>
      </div>

      <div className="obs-panel-body birth-form-wrap">
        {/* Prominent Demo Mode Hint (Disappears once user submits their own custom birth input or saved profile) */}
        {activePreset && (
          <div className="birth-demo-banner" role="status">
            <span className="pill-tag pill-bronze">当前为示例</span>
            <span>
              {isSimple
                ? '当前展示为示例案例，请输入你的出生信息并点击「生成我的专属画像」。'
                : `当前展示为示例案例（${activePreset.label}），请输入你的生辰与城市并点击「生成星穹图谱」。`}
            </span>
          </div>
        )}

        {/* Compact 1-Tap Local Saved Profiles Quick Switcher (Shows automatically once user saves >= 1 profile) */}
        {savedProfiles.length > 0 && !showSavedProfiles && (
          <div className="saved-profiles-quickbar" aria-label="本机已保存生辰档案快捷切换">
            <span className="saved-quick-label">本机档案</span>
            <div className="saved-quick-pills">
              {savedProfiles.map((prof) => (
                <button
                  key={prof.id}
                  type="button"
                  className={`saved-quick-pill ${activeSavedProfileId === prof.id ? 'active' : ''}`}
                  onClick={() => handleLoadSavedProfile(prof)}
                  title={formatProfileChipMeta(prof.input)}
                >
                  <strong>{prof.label}</strong>
                  <span className="mono">{formatProfileChipMeta(prof.input)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Collapsible Local Saved Profiles Manager (100% browser localStorage, zero server upload) */}
        {showSavedProfiles && (
          <div className="saved-profiles-drawer">
            <div className="saved-drawer-head">
              <span className="preset-label">我的常用生辰档案（仅存于本机浏览器 · 绝不上传）</span>
              <span className="saved-drawer-count mono">{savedProfiles.length} / 20</span>
            </div>

            <div className="saved-add-row">
              <div className="saved-quick-tags" role="group" aria-label="快捷昵称标签">
                {(['我自己', '伴侣', '家人', '朋友'] as const).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`saved-tag-btn ${profileNickname === tag ? 'active' : ''}`}
                    onClick={() => setProfileNickname(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              <div className="saved-input-action">
                <input
                  type="text"
                  maxLength={24}
                  className="obs-input saved-nick-input"
                  value={profileNickname}
                  placeholder="起个昵称（留空自动按生日命名）"
                  onChange={(e) => setProfileNickname(e.target.value)}
                />
                <button
                  type="button"
                  className={`obs-btn saved-save-btn ${profileSavedFlash ? 'is-saved' : ''}`}
                  onClick={handleSaveProfileClick}
                >
                  {profileSavedFlash ? '✓ 已存至本机' : '★ 保存当前生辰'}
                </button>
              </div>
            </div>

            {savedProfiles.length > 0 ? (
              <div className="saved-cards-list">
                {savedProfiles.map((prof) => (
                  <div
                    key={prof.id}
                    className={`saved-profile-chip ${activeSavedProfileId === prof.id ? 'active' : ''}`}
                  >
                    <button
                      type="button"
                      className="saved-profile-load"
                      onClick={() => handleLoadSavedProfile(prof)}
                    >
                      <strong>{prof.label}</strong>
                      <span className="mono">{formatProfileChipMeta(prof.input)}</span>
                    </button>
                    {onDeleteSavedProfile && (
                      <button
                        type="button"
                        className="saved-profile-del"
                        aria-label={`删除档案 ${prof.label}`}
                        onClick={() => onDeleteSavedProfile(prof.id)}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="saved-empty-hint">
                还没有保存过档案：选好生辰与城市后点上方「保存当前生辰」，下次切换自己、伴侣或家人只需点一下。
              </p>
            )}
          </div>
        )}
        {/* Optional Friendly C-End Demo Strip (Technical QA cases tucked inside Advanced Calibration) */}
        {showPresets && (
          <div className="preset-section">
            <div className="preset-header">
              <span className="preset-label">体验示例（一键预览不同地域与季节的星穹图谱）</span>
              {activePreset && <span className="preset-desc-hint">{activePreset.description}</span>}
            </div>
            <div className="preset-grid" role="group" aria-label="预设时空体验示例">
              {PUBLIC_DEMO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-chip ${activePresetId === preset.id ? 'active' : ''}`}
                  onClick={() => handleSelectPreset(preset)}
                  title={preset.description}
                >
                  <span>{preset.label}</span>
                  <span className="preset-chip-badge">{preset.badge}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Primary Minimalist Birth Input Form */}
        <form onSubmit={handleSubmit} className="birth-form-wrap">
          <div className="birth-primary-grid">
            {/* Date & Clock Time (Pure Native Wheel Pickers — Zero Manual Typing on Mobile) */}
            <div className="birth-datetime-group">
              <div className="obs-field">
                <label htmlFor="birth-year">
                  <span>公历年</span>
                </label>
                <select
                  id="birth-year"
                  className="obs-select"
                  value={draft.year}
                  onChange={(e) => updateDateSelectField('year', e.target.value)}
                >
                  {YEAR_OPTIONS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}年
                    </option>
                  ))}
                </select>
              </div>

              <div className="obs-field">
                <label htmlFor="birth-month">
                  <span>月</span>
                </label>
                <select
                  id="birth-month"
                  className="obs-select"
                  value={draft.month}
                  onChange={(e) => updateDateSelectField('month', e.target.value)}
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}月
                    </option>
                  ))}
                </select>
              </div>

              <div className="obs-field">
                <label htmlFor="birth-day">
                  <span>日</span>
                </label>
                <select
                  id="birth-day"
                  className="obs-select"
                  value={Math.min(draft.day, dayOptions.length)}
                  onChange={(e) => updateDateSelectField('day', e.target.value)}
                >
                  {dayOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}日
                    </option>
                  ))}
                </select>
              </div>

              <div className="obs-field">
                <label htmlFor="birth-hour">
                  <span>{isSimple ? '时' : '时辰'}</span>
                </label>
                <select
                  id="birth-hour"
                  className="obs-select"
                  value={draft.hour}
                  onChange={(e) => updateDateSelectField('hour', e.target.value)}
                >
                  {(isSimple ? HOUR_SIMPLE_OPTIONS : HOUR_SHICHEN_OPTIONS).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="obs-field">
                <label htmlFor="birth-minute">
                  <span>分</span>
                </label>
                <select
                  id="birth-minute"
                  className="obs-select"
                  value={draft.minute}
                  onChange={(e) => updateDateSelectField('minute', e.target.value)}
                >
                  {MINUTE_OPTIONS.map((mm) => (
                    <option key={mm} value={mm}>
                      {String(mm).padStart(2, '0')}分
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Birthplace Picker (Single Select for Municipalities, 2-Dropdown for Provinces, Prominent Search Entry) */}
            <div className="obs-field city-search-field" ref={locationWrapRef}>
              <div className="field-label-row">
                <label htmlFor={cityInputMode === 'picker' && isSingleCityRegion ? 'birth-region' : 'birth-location'}>
                  出生地点
                </label>
                <span className="city-label-right">
                  {!isSimple && (
                    <span className="coord-inline-badge mono">
                      {formatCoordPair(draft.latitude, draft.longitude)}
                    </span>
                  )}
                  <button
                    type="button"
                    className={`city-mode-switch-btn ${cityInputMode === 'picker' ? 'prominent-search' : ''}`}
                    onClick={handleToggleCityInputMode}
                  >
                    {cityInputMode === 'picker' ? '🔍 搜索城市' : '返回省市下拉'}
                  </button>
                </span>
              </div>

              {cityInputMode === 'picker' ? (
                <div className={`city-picker-duo ${isSingleCityRegion ? 'is-single-city' : ''}`}>
                  <select
                    id="birth-region"
                    aria-label={isSingleCityRegion ? '出生直辖市或地区' : '出生省份或国家地区'}
                    className="obs-select"
                    value={activeRegionKey}
                    onChange={(e) => handleRegionSelectChange(e.target.value)}
                  >
                    {isCustomPickerState && (
                      <option value="">自定义坐标 / 手动输入</option>
                    )}
                    <optgroup label="中国省份与直辖市">
                      {chinaRegions.map((g) => (
                        <option key={g.regionKey} value={g.regionKey}>
                          {g.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="海外与全球城市">
                      {overseasRegions.map((g) => (
                        <option key={g.regionKey} value={g.regionKey}>
                          {g.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  <select
                    id="birth-location"
                    aria-label="出生城市"
                    aria-hidden={isSingleCityRegion || undefined}
                    hidden={isSingleCityRegion}
                    tabIndex={isSingleCityRegion ? -1 : undefined}
                    className={`obs-select ${isSingleCityRegion ? 'city-single-hidden-select' : ''}`}
                    value={
                      isCustomPickerState
                        ? ''
                        : (matchedCity?.id ?? activeRegionCities[0]?.id ?? '')
                    }
                    onChange={(e) => handleCitySelectChange(e.target.value)}
                  >
                    {isCustomPickerState && (
                      <option value="">自定义坐标 / 手动输入</option>
                    )}
                    {activeRegionCities.map((city) => (
                      <option key={city.id} value={city.id}>
                        {city.nameCn}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="city-combobox-wrap">
                  <input
                    id="birth-location"
                    type="text"
                    role="combobox"
                    aria-expanded={showSuggestions && suggestions.length > 0}
                    aria-autocomplete="list"
                    aria-controls={
                      showSuggestions && suggestions.length > 0
                        ? 'city-suggestions-list'
                        : undefined
                    }
                    autoComplete="off"
                    className="obs-input text-mode"
                    value={draft.locationName ?? ''}
                    placeholder="输入城市名，如：辽宁省沈阳市、上海、悉尼"
                    onFocus={() => {
                      setShowSuggestions(true);
                      setActiveSuggestionIdx(INITIAL_SUGGESTION_INDEX);
                    }}
                    onBlur={handleLocationBlur}
                    onKeyDown={handleLocationKeyDown}
                    onChange={(e) => handleLocationChange(e.target.value)}
                  />

                  {showSuggestions && suggestions.length > 0 && (
                    <ul
                      id="city-suggestions-list"
                      className="city-suggestions-dropdown"
                      role="listbox"
                      aria-label="匹配城市候选"
                    >
                      {suggestions.map((city, idx) => (
                        <li
                          key={city.id}
                          role="option"
                          aria-selected={idx === activeSuggestionIdx}
                          className={`city-suggestion-item ${idx === activeSuggestionIdx ? 'active' : ''}`}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            commitCitySelection(city);
                          }}
                        >
                          <div className="city-suggestion-main">
                            <strong>{city.nameCn}</strong>
                            <span className="city-suggestion-region">
                              {city.provinceCn ? `${city.provinceCn} · ` : ''}
                              {city.countryCn}
                            </span>
                          </div>
                          <span className="city-suggestion-coords mono">
                            {formatCoordPair(city.latitude, city.longitude)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {hasInvalidManualCoord ? (
                <span className="city-match-hint is-error" role="alert">
                  手动经纬度超出有效范围（纬度 -90° ~ +90°、经度 -180° ~ +180°），请在下方校准栏修正后再生成
                </span>
              ) : hasManualGeoOverride && !hasInvalidManualCoord ? (
                <span className="city-match-hint manual" role="status">
                  已优先采用手动校准坐标（{formatCoordPair(draft.latitude, draft.longitude, 4)}
                  {draft.ianaTimezoneOverride?.trim() ? ` · ${draft.ianaTimezoneOverride.trim()}` : ''}），提交时不会被城市检索覆盖
                </span>
              ) : matchedCity ? (
                !isSimple && <span className="city-match-hint">{formatCityMatchHint(matchedCity)}</span>
              ) : isUnmatchedLocation ? (
                <div className="city-unmatched-notice" role="status">
                  <span>
                    未在离线城市库中精确匹配到该地点，为避免误用旧坐标（
                    <strong className="mono">{formatCoordPair(draft.latitude, draft.longitude, 4)}</strong>
                    ，时区 <strong className="mono">{effectiveTzLabel}</strong>
                    ），需先从候选列表选择城市，或在下方「高级历法校准」手动填写经纬度与时区后方可生成。
                  </span>
                  {!showAdvanced && (
                    <button
                      type="button"
                      className="inline-link-btn"
                      onClick={() => setShowAdvanced(true)}
                    >
                      展开核对经纬度
                    </button>
                  )}
                </div>
              ) : (
                <span className="city-match-hint muted">
                  支持省市全称、简称或拼音检索；也可展开下方校准手动填写经纬度
                </span>
              )}
            </div>

            {/* Gender + Primary Submit */}
            <div className="birth-gender-submit">
              <div className="obs-field birth-gender-field">
                <span className="field-caption">{isSimple ? '性别' : '性别（大运顺逆）'}</span>
                <div className="seg-group" role="radiogroup" aria-label="性别">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={draft.gender === 'male'}
                    className={`seg-btn ${draft.gender === 'male' ? 'active' : ''}`}
                    onClick={() => handleGenderChange('male')}
                  >
                    男
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={draft.gender === 'female'}
                    className={`seg-btn ${draft.gender === 'female' ? 'active' : ''}`}
                    onClick={() => handleGenderChange('female')}
                  >
                    女
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className={`obs-btn birth-apply-btn ${submitPhase === 'calibrating' && !errorMessage ? 'is-calibrating' : ''} ${submitPhase === 'done' && !errorMessage ? 'is-done' : ''} ${hasPendingChanges && submitPhase === 'idle' ? 'has-pending' : ''}`}
                aria-busy={submitPhase === 'calibrating' && !errorMessage}
              >
                {submitPhase === 'calibrating' && !errorMessage ? (
                  <>
                    <span className="birth-btn-spinner" aria-hidden="true">✦</span>
                    <span>{isSimple ? '正在生成画像…' : '正在校准星穹…'}</span>
                  </>
                ) : submitPhase === 'done' && !errorMessage ? (
                  <>
                    <span aria-hidden="true">✓</span>
                    <span>{isSimple ? '专属画像已更新' : '星穹图谱已更新'}</span>
                  </>
                ) : (
                  <span>{isSimple ? '生成我的专属画像' : '生成星穹图谱'}</span>
                )}
              </button>
            </div>
          </div>

          {/* Contextual Gentle Notice for Late Zi Hour / DST Fold */}
          {!isSimple && needsCalendarAttention && !showAdvanced && (
            <div className="calendar-attention-bar" role="status">
              <span>
                {isLateZiHour
                  ? '提示：您输入的出生时刻位于 23:00–24:00 晚子时区间，不同传统流派对日柱是否换日有不同习惯。'
                  : '提示：当前出生时刻恰逢夏令时回拨的重复时段，可按实际发生顺序切换校准。'}
              </span>
              <button
                type="button"
                className="inline-link-btn"
                onClick={() => setShowAdvanced(true)}
              >
                展开高级历法校准
              </button>
            </div>
          )}

          {/* Collapsible Advanced Calendar Calibration Drawer (Hidden by default) */}
          <div className="advanced-drawer-wrap">
            <button
              type="button"
              className={`advanced-toggle-btn ${needsCalendarAttention || isUnmatchedLocation ? 'highlight' : ''}`}
              onClick={() => setShowAdvanced((v) => !v)}
              aria-expanded={showAdvanced}
            >
              <span>
                {showAdvanced
                  ? isSimple
                    ? '▾ 收起位置与时间微调'
                    : '▾ 收起高级历法校准'
                  : isSimple
                    ? '▸ 找不到城市？手动微调位置或时间'
                    : '▸ 高级历法校准（经纬度微调、晚子时流派与夏令时折返）'}
              </span>
              {(needsCalendarAttention || isUnmatchedLocation) && !showAdvanced && (
                <span className="pill-tag pill-amber">建议核对</span>
              )}
            </button>

            {showAdvanced && (
              <div className="advanced-drawer-body">
                <div className="advanced-coords-grid">
                  <div className="obs-field">
                    <label htmlFor="birth-lat">
                      <span>地理纬度</span>
                      <span className="unit-hint">-90° ~ +90°</span>
                    </label>
                    <input
                      ref={latInputRef}
                      id="birth-lat"
                      type="text"
                      inputMode="decimal"
                      aria-invalid={Boolean(coordFieldError.latitude)}
                      className={`obs-input ${coordFieldError.latitude ? 'is-invalid' : ''}`}
                      value={coordDraftText.latitude}
                      onChange={(e) => updateNumberField('latitude', e.target.value)}
                      onBlur={() => syncCoordTextOnBlur('latitude')}
                    />
                    {coordFieldError.latitude && (
                      <span className="field-inline-error" role="alert">
                        {coordFieldError.latitude}
                      </span>
                    )}
                  </div>

                  <div className="obs-field">
                    <label htmlFor="birth-lon">
                      <span>地理经度</span>
                      <span className="unit-hint">-180° ~ +180°</span>
                    </label>
                    <input
                      ref={lonInputRef}
                      id="birth-lon"
                      type="text"
                      inputMode="decimal"
                      aria-invalid={Boolean(coordFieldError.longitude)}
                      className={`obs-input ${coordFieldError.longitude ? 'is-invalid' : ''}`}
                      value={coordDraftText.longitude}
                      onChange={(e) => updateNumberField('longitude', e.target.value)}
                      onBlur={() => syncCoordTextOnBlur('longitude')}
                    />
                    {coordFieldError.longitude && (
                      <span className="field-inline-error" role="alert">
                        {coordFieldError.longitude}
                      </span>
                    )}
                  </div>

                  <div className="obs-field">
                    <label htmlFor="birth-second">
                      <span>出生秒位</span>
                      <span className="unit-hint">0–59</span>
                    </label>
                    <input
                      id="birth-second"
                      type="text"
                      inputMode="numeric"
                      className="obs-input"
                      value={coordDraftText.second}
                      onChange={(e) => updateNumberField('second', e.target.value)}
                      onBlur={() => syncCoordTextOnBlur('second')}
                    />
                  </div>

                  <div className="obs-field">
                    <label htmlFor="birth-tz">
                      <span>时区手动覆盖</span>
                      <span className="unit-hint">留空自动匹配</span>
                    </label>
                    <input
                      ref={tzInputRef}
                      id="birth-tz"
                      type="text"
                      aria-invalid={Boolean(coordFieldError.timezone)}
                      className={`obs-input ${coordFieldError.timezone ? 'is-invalid' : ''}`}
                      value={draft.ianaTimezoneOverride ?? ''}
                      placeholder="例如 Asia/Shanghai"
                      onChange={(e) => handleTimezoneOverrideChange(e.target.value)}
                    />
                    {coordFieldError.timezone && (
                      <span className="field-inline-error" role="alert">
                        {coordFieldError.timezone}
                      </span>
                    )}
                  </div>
                </div>

                <div className="advanced-options-row">
                  <div className="option-block">
                    <span className="option-label">早晚子时习惯（仅影响 23:00–24:00 出生）</span>
                    <div className="seg-group" role="radiogroup" aria-label="早晚子时流派">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={(draft.ziHourSect ?? 2) === 2}
                        className={`seg-btn ${(draft.ziHourSect ?? 2) === 2 ? 'active' : ''}`}
                        onClick={() => handleZiSectChange(2)}
                      >
                        日柱不换日（传统主流）
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={draft.ziHourSect === 1}
                        className={`seg-btn ${draft.ziHourSect === 1 ? 'active' : ''}`}
                        onClick={() => handleZiSectChange(1)}
                      >
                        23 点起换次日柱
                      </button>
                    </div>
                    <span className="option-subnote">
                      {(draft.ziHourSect ?? 2) === 2
                        ? '23:00–23:59 日柱保持当天，仅时柱采用次日子时干支。'
                        : '23:00–23:59 日柱直接切换为次日干支。'}
                    </span>
                  </div>

                  <div className="option-block">
                    <span className="option-label">夏令时回拨重复时刻偏好</span>
                    <div className="seg-group" role="radiogroup" aria-label="夏令时折返偏好">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={(draft.ambiguousTimePreference ?? 'earlier') === 'earlier'}
                        className={`seg-btn ${(draft.ambiguousTimePreference ?? 'earlier') === 'earlier' ? 'active' : ''}`}
                        onClick={() => handleAmbiguousChange('earlier')}
                      >
                        首次发生（回拨前）
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={draft.ambiguousTimePreference === 'later'}
                        className={`seg-btn ${draft.ambiguousTimePreference === 'later' ? 'active' : ''}`}
                        onClick={() => handleAmbiguousChange('later')}
                      >
                        二次发生（回拨后）
                      </button>
                    </div>
                    <span className="option-subnote">
                      仅在历史夏令时结束回拨一小时的重叠时段生效，日常时刻无影响。
                    </span>
                  </div>

                  {draft.latitude < -23.4367 && (
                    <div className="option-block">
                      <span className="option-label">南半球季节气候镜像（实验性）</span>
                      <div className="seg-group" role="radiogroup" aria-label="南半球气候镜像开关">
                        <button
                          type="button"
                          role="radio"
                          aria-checked={!draft.southernHemisphereClimateMirror}
                          className={`seg-btn ${!draft.southernHemisphereClimateMirror ? 'active' : ''}`}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              southernHemisphereClimateMirror: false,
                            }))
                          }
                        >
                          默认（北半球原典月令）
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={Boolean(draft.southernHemisphereClimateMirror)}
                          className={`seg-btn ${draft.southernHemisphereClimateMirror ? 'active' : ''}`}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              southernHemisphereClimateMirror: true,
                            }))
                          }
                        >
                          实验开启（南半球气候对冲）
                        </button>
                      </div>
                      <span className="option-subnote">
                        仅对南回归线以南（纬度 &lt; -23.44°）生效，用于对比测试南半球冬夏倒置调候。
                      </span>
                    </div>
                  )}
                </div>

                {/* Technical Boundary Verification Cases (Moved out of C-end main preset bar) */}
                <details className="qa-presets-details">
                  <summary className="qa-presets-summary">
                    ▸ 历法精度验证案例（夏令时、西偏真太阳时、北极圈与晚子时 9 组边界基准）
                  </summary>
                  <div className="qa-presets-body">
                    <div className="preset-grid" role="group" aria-label="历法精度验证案例">
                      {BIRTH_PRESETS.map((preset) => (
                        <button
                          key={`qa-${preset.id}`}
                          type="button"
                          className={`preset-chip ${activePresetId === preset.id ? 'active' : ''}`}
                          onClick={() => handleSelectPreset(preset)}
                          title={preset.description}
                        >
                          <span>{preset.label}</span>
                          <span className="preset-chip-badge">{preset.badge}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </details>
              </div>
            )}
          </div>
        </form>

        {/* Location Guard / Graceful Error Notice */}
        {(locationBlockError || errorMessage) && (
          <div className="obs-notice obs-notice-amber" role="alert">
            <span className="pill-tag pill-amber">
              {locationBlockError ? '出生地点待确认' : '历法校验提示'}
            </span>
            <span>{locationBlockError ?? errorMessage}</span>
          </div>
        )}

        {/* Simple Mode: Gentle 1-line True Solar Time explanation ONLY when offset >= 15m or DST active */}
        {isSimple && simpleTstHint && (
          <p className="simple-tst-hint" role="note">
            {simpleTstHint}
          </p>
        )}

        {/* Pro Mode: Collapsed Physical Time Telemetry Summary (4 engineering cards tucked behind progressive disclosure) */}
        {!isSimple && time && horizon && (
          <details className="evidence-strip evidence-details" aria-label="出生时刻天文校准实证">
            <summary className="evidence-summary-bar">
              <div className="evidence-summary-main">
                <span className="layer-badge layer-badge-1">[物理观测]</span>
                <span className="evidence-summary-text">
                  已按 {layer1?.input.locationName?.trim() || '出生地'} 真太阳时（
                  {time.trueSolarTime.isoLocalLike.slice(11, 16)}）自动校准
                  {time.isDst
                    ? ` · ${time.dstOffsetMinutes > 0 ? `自动扣除 ${layer1.input.year} 夏令时` : `已还原 ${layer1.input.year} 夏令时偏移`}`
                    : ' · 标准时间'}
                  {horizon.isPolarCircle ? ' · 高纬极圈整宫制' : ''}
                </span>
              </div>
              <span className="evidence-summary-cta">
                <span>查看真太阳时与历法校准明细</span>
                <span className="evidence-summary-chevron" aria-hidden="true">
                  ▸
                </span>
              </span>
            </summary>

            <div className="evidence-details-body">
              <div className="evidence-strip-header">
                <div className="evidence-strip-title">
                  <span>
                    {layer1?.input.locationName?.trim() || '出生观测点'} · 时间与地平校准实证
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {time.isDst ? (
                    <span className="dst-active-pill">
                      历史夏令时已生效 · 偏移 {time.dstOffsetMinutes >= 0 ? '+' : ''}
                      {time.dstOffsetMinutes} 分钟（{time.dstOffsetMinutes > 0 ? '已自动扣除' : '已还原'}）
                    </span>
                  ) : (
                    <span className="dst-inactive-pill">标准时间（无夏令时偏移）</span>
                  )}
                  {horizon.isPolarCircle && (
                    <span className="pill-tag pill-cobalt">高纬极圈 · 采用整宫制稳定分宫</span>
                  )}
                </div>
              </div>

              <div className="evidence-metrics-grid">
                <div className="evidence-cell">
                  <div className="evidence-cell-label">
                    <span>当地时区与民用时</span>
                  </div>
                  <div className="evidence-cell-value" title={time.ianaTimezone}>
                    {time.ianaTimezone}
                  </div>
                  <div className="evidence-cell-sub" title={time.civilLocalIso}>
                    {time.civilLocalIso}
                  </div>
                </div>

                <div className="evidence-cell">
                  <div className="evidence-cell-label">
                    <span>世界协调时 (UTC)</span>
                  </div>
                  <div className="evidence-cell-value" title={time.utcIso}>
                    {time.utcIso}
                  </div>
                  <div className="evidence-cell-sub">星历坐标与节气交节统一锚点</div>
                </div>

                <div className="evidence-cell tst-cell">
                  <div className="evidence-cell-label">
                    <span>真太阳时</span>
                    <span className="tst-scope-badge">仅用于八字</span>
                  </div>
                  <div className="evidence-cell-value">
                    {time.trueSolarTime.isoLocalLike.replace('T', ' ')}
                  </div>
                  <div className="evidence-cell-sub">
                    较钟表时 {formatSignedMinutes(time.trueSolarTime.deltaFromCivilMinutes)} · 均时差{' '}
                    {formatSignedMinutes(time.trueSolarTime.equationOfTimeMinutes)}
                  </div>
                </div>

                <div className="evidence-cell">
                  <div className="evidence-cell-label">
                    <span>观测坐标</span>
                    <span>{horizon.hemisphere === 'southern' ? '南半球' : '北半球'}</span>
                  </div>
                  <div className="evidence-cell-value">
                    {formatCoordPair(layer1.input.latitude, layer1.input.longitude)}
                  </div>
                  <div className="evidence-cell-sub">
                    上升点 {horizon.ascendantLonDeg.toFixed(1)}° · 天顶 {horizon.midheavenLonDeg.toFixed(1)}°
                  </div>
                </div>
              </div>
            </div>
          </details>
        )}
      </div>
      {/* Floating Top-Center Observatory Confirmation Toast (Always Visible on Desktop & Phone) */}
      {toastVisible && (
        <div
          key={`toast-${toastNonce}`}
          className={`cosmos-generate-toast ${errorMessage ? 'is-error' : 'is-success'}`}
          role="status"
          aria-live="polite"
        >
          <span className="cosmos-toast-icon" aria-hidden="true">
            {errorMessage ? '⚠' : '✦'}
          </span>
          <div className="cosmos-toast-copy">
            <strong>{errorMessage ? '星穹参数需核对' : '已为你重塑专属出生星穹与年度节律'}</strong>
            <span>
              {errorMessage
                ? errorMessage
                : `${toastHeadline}${generatedSummary ? ` · ${generatedSummary}` : ''}`}
            </span>
          </div>
          <button
            type="button"
            className="cosmos-toast-close"
            aria-label="关闭提示"
            onClick={() => setToastVisible(false)}
          >
            ✕
          </button>
          <span className="cosmos-toast-progress" aria-hidden="true" />
        </div>
      )}
    </div>
  );
};
