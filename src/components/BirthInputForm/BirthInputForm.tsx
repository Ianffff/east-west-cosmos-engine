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
  formatSignedMinutes,
  type BirthPreset,
} from '../../ui/cosmosClient';
import {
  HOUR_SHICHEN_OPTIONS,
  INITIAL_SUGGESTION_INDEX,
  applyCityToBirthInput,
  findCityById,
  formatCityDisplayName,
  formatCityMatchHint,
  formatCoordPair,
  getCityRegionGroups,
  getDaysInMonth,
  prepareBirthInputForSubmit,
  queryCitySuggestions,
  regionKeyOfCity,
  resolveBirthLocationInput,
  resolveLocationEnterAction,
  stepSuggestionIndex,
} from './cityLookup';
import './BirthInputForm.css';

const YEAR_OPTIONS: readonly number[] = Array.from({ length: 201 }, (_, i) => 1900 + i);
const MONTH_OPTIONS: readonly number[] = Array.from({ length: 12 }, (_, i) => i + 1);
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
}

function coordsDifferFromCity(input: BirthInput, city: CityCatalogEntry | null): boolean {
  if (!city) return false;
  const latDiff = Math.abs(input.latitude - city.latitude) > 1e-4;
  const lonDiff = Math.abs(input.longitude - city.longitude) > 1e-4;
  const tzDiff =
    Boolean(input.ianaTimezoneOverride?.trim()) &&
    input.ianaTimezoneOverride?.trim() !== city.ianaTimezone;
  return latDiff || lonDiff || tzDiff;
}

export const BirthInputForm: React.FC<BirthInputFormProps> = ({
  value,
  activePresetId,
  layer1,
  errorMessage,
  onApply,
  onExplicitGenerate,
  generatedSummary,
}) => {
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
  const [locationTextDirty, setLocationTextDirty] = useState<boolean>(false);
  const [cityInputMode, setCityInputMode] = useState<'picker' | 'search'>('picker');
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [showPresets, setShowPresets] = useState<boolean>(false);
  const [submitPhase, setSubmitPhase] = useState<'idle' | 'calibrating' | 'done'>('idle');
  const [toastNonce, setToastNonce] = useState<number>(0);
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const [toastHeadline, setToastHeadline] = useState<string>('');
  const locationWrapRef = useRef<HTMLDivElement | null>(null);
  const feedbackTimersRef = useRef<number[]>([]);

  const clearFeedbackTimers = () => {
    for (const id of feedbackTimersRef.current) {
      window.clearTimeout(id);
    }
    feedbackTimersRef.current = [];
  };

  useEffect(() => clearFeedbackTimers, []);

  const hasPendingChanges =
    draft.year !== value.year ||
    draft.month !== value.month ||
    draft.day !== value.day ||
    draft.hour !== value.hour ||
    draft.minute !== value.minute ||
    draft.gender !== value.gender ||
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
    }, 2800);
    const tHideToast = window.setTimeout(() => {
      setToastVisible(false);
    }, 4000);
    feedbackTimersRef.current = [tDone, tResetBtn, tHideToast];
  };

  useEffect(() => {
    setDraft(value);
    const initial = resolveBirthLocationInput(value, value.locationName ?? '');
    const manualOverride = coordsDifferFromCity(value, initial.matchedCity);
    setHasManualGeoOverride(manualOverride);
    setMatchedCity(manualOverride ? null : initial.matchedCity);
    setLocationTextDirty(false);
  }, [value]);

  const activePreset = BIRTH_PRESETS.find((p) => p.id === activePresetId) ?? null;

  const suggestions = useMemo(
    () => queryCitySuggestions(draft.locationName ?? '', 8),
    [draft.locationName],
  );

  // Detect special boundary times so we can gently notify without forcing jargon on every user
  const isLateZiHour = draft.hour === 23;
  const isDstFoldCase =
    activePresetId === 'beijing-1991-dst-fold' || Boolean(draft.ambiguousTimePreference === 'later');
  const needsCalendarAttention = isLateZiHour || isDstFoldCase;

  const trimmedLocation = draft.locationName?.trim() ?? '';
  const isUnmatchedLocation =
    !hasManualGeoOverride && Boolean(trimmedLocation) && matchedCity === null;
  const effectiveTzLabel =
    draft.ianaTimezoneOverride?.trim() || layer1?.time.ianaTimezone || '按坐标自动反查';

  const regionGroups = useMemo(() => getCityRegionGroups(), []);
  const chinaRegions = useMemo(() => regionGroups.filter((g) => g.isChina), [regionGroups]);
  const overseasRegions = useMemo(() => regionGroups.filter((g) => !g.isChina), [regionGroups]);

  const activeRegionKey = useMemo(() => {
    if (matchedCity) return regionKeyOfCity(matchedCity);
    return regionGroups[0]?.regionKey ?? '北京市';
  }, [matchedCity, regionGroups]);

  const activeRegionCities = useMemo(() => {
    return regionGroups.find((g) => g.regionKey === activeRegionKey)?.cities ?? regionGroups[0]?.cities ?? [];
  }, [regionGroups, activeRegionKey]);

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
    setDraft((prev) => {
      const next = { ...prev, [key]: num };
      if (key === 'year' || key === 'month') {
        const maxDay = getDaysInMonth(next.year, next.month);
        if (next.day > maxDay) next.day = maxDay;
      }
      return next;
    });
  };

  const handleRegionSelectChange = (nextRegionKey: string) => {
    const group = regionGroups.find((g) => g.regionKey === nextRegionKey);
    const firstCity = group?.cities[0];
    if (firstCity) {
      commitCitySelection(firstCity);
    }
  };

  const handleCitySelectChange = (cityId: string) => {
    const found = findCityById(cityId);
    if (found) {
      commitCitySelection(found);
    }
  };

  const updateNumberField = (
    key: 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'latitude' | 'longitude',
    raw: string,
  ) => {
    const num = Number(raw);
    if (!Number.isFinite(num)) return;
    if (key === 'latitude' || key === 'longitude') {
      setMatchedCity(null);
      setHasManualGeoOverride(true);
    }
    setDraft((prev) => ({ ...prev, [key]: num }));
  };

  const handleTimezoneOverrideChange = (rawTz: string) => {
    setMatchedCity(null);
    setHasManualGeoOverride(true);
    setDraft((prev) => ({ ...prev, ianaTimezoneOverride: rawTz }));
  };

  const commitCitySelection = (city: CityCatalogEntry, customLabel?: string) => {
    const next = applyCityToBirthInput(draft, city, customLabel);
    setDraft(next);
    setMatchedCity(city);
    setHasManualGeoOverride(false);
    setLocationTextDirty(false);
    setShowSuggestions(false);
    setActiveSuggestionIdx(INITIAL_SUGGESTION_INDEX);
    onApply(next, null);
  };

  const handleLocationChange = (rawText: string) => {
    setDraft((prev) => ({ ...prev, locationName: rawText }));
    setLocationTextDirty(true);
    if (!hasManualGeoOverride) {
      const probe = resolveBirthLocationInput(draft, rawText);
      setMatchedCity(probe.matchedCity);
    }
    setShowSuggestions(true);
    setActiveSuggestionIdx(INITIAL_SUGGESTION_INDEX);
  };

  const handleApplyForm = () => {
    const prepared = prepareBirthInputForSubmit(draft, {
      hasManualGeoOverride,
      locationTextDirty,
    });
    setDraft(prepared.nextInput);
    if (!hasManualGeoOverride) {
      setMatchedCity(prepared.matchedCity);
    }
    setLocationTextDirty(false);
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
        draft,
        suggestions,
        highlightedIndex: activeSuggestionIdx,
        showSuggestions,
        hasManualGeoOverride,
      });
      if (action.kind === 'select_suggestion') {
        commitCitySelection(action.city);
        return;
      }
      if (action.kind === 'resolve_exact') {
        commitCitySelection(action.city, draft.locationName);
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
    window.setTimeout(() => {
      if (
        locationWrapRef.current &&
        locationWrapRef.current.contains(document.activeElement)
      ) {
        return;
      }
      setShowSuggestions(false);
      if (hasManualGeoOverride || !locationTextDirty) {
        return;
      }
      const resolution = resolveBirthLocationInput(draft, draft.locationName ?? '');
      if (resolution.matchedCity) {
        const coordsChanged =
          Math.abs(resolution.nextInput.latitude - draft.latitude) > 1e-4 ||
          Math.abs(resolution.nextInput.longitude - draft.longitude) > 1e-4 ||
          resolution.nextInput.ianaTimezoneOverride !== draft.ianaTimezoneOverride;
        setMatchedCity(resolution.matchedCity);
        setDraft(resolution.nextInput);
        setLocationTextDirty(false);
        if (coordsChanged) {
          onApply(resolution.nextInput, null);
        }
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
    const next: BirthInput = { ...preset.input };
    setDraft(next);
    setHasManualGeoOverride(false);
    setLocationTextDirty(false);
    setMatchedCity(resolveBirthLocationInput(next, next.locationName ?? '').matchedCity);
    setShowSuggestions(false);
    setActiveSuggestionIdx(INITIAL_SUGGESTION_INDEX);
    onApply(next, preset.id);
    onExplicitGenerate?.();
    triggerGenerationFeedback(next);
  };

  const handleGenderChange = (gender: Gender) => {
    const next = { ...draft, gender };
    setDraft(next);
    onApply(next, activePresetId);
  };

  const handleZiSectChange = (ziHourSect: ZiHourSect) => {
    const next = { ...draft, ziHourSect };
    setDraft(next);
    onApply(next, activePresetId);
  };

  const handleAmbiguousChange = (ambiguousTimePreference: 'earlier' | 'later') => {
    const next = { ...draft, ambiguousTimePreference };
    setDraft(next);
    onApply(next, activePresetId);
  };

  const time = layer1?.time;
  const horizon = layer1?.horizon;

  return (
    <div className="obs-panel obs-panel-bronze">
      <div className="obs-panel-header">
        <div className="obs-panel-title">
          <span>出生时空录入</span>
          <span className="layer-badge layer-badge-1">物理观测入口</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            className={`obs-btn obs-btn-ghost ${showPresets ? 'active-ghost' : ''}`}
            onClick={() => setShowPresets((v) => !v)}
            aria-expanded={showPresets}
          >
            {showPresets
              ? '收起体验档案'
              : `切换典型案例${activePreset ? ` · ${activePreset.label.split(' · ')[0]}` : ''}`}
          </button>
        </div>
      </div>

      <div className="obs-panel-body birth-form-wrap">
        {/* Optional Preset Strip */}
        {showPresets && (
          <div className="preset-section">
            <div className="preset-header">
              <span className="preset-label">经典边界案例（快速体验夏令时、跨时辰、南半球与北极圈）</span>
              {activePreset && <span className="preset-desc-hint">{activePreset.description}</span>}
            </div>
            <div className="preset-grid" role="group" aria-label="预设时空案例">
              {BIRTH_PRESETS.map((preset) => (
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
                  <span>时辰</span>
                </label>
                <select
                  id="birth-hour"
                  className="obs-select"
                  value={draft.hour}
                  onChange={(e) => updateDateSelectField('hour', e.target.value)}
                >
                  {HOUR_SHICHEN_OPTIONS.map((opt) => (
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

            {/* Birthplace Picker (Default Pure 2-Dropdown Region + City Selection, Optional Keyword Search) */}
            <div className="obs-field city-search-field" ref={locationWrapRef}>
              <label htmlFor="birth-location">
                <span>出生地点</span>
                <span className="city-label-right">
                  <span className="coord-inline-badge mono">
                    {formatCoordPair(draft.latitude, draft.longitude)}
                  </span>
                  <button
                    type="button"
                    className="city-mode-switch-btn"
                    onClick={() =>
                      setCityInputMode((m) => (m === 'picker' ? 'search' : 'picker'))
                    }
                  >
                    {cityInputMode === 'picker' ? '搜索' : '下拉选'}
                  </button>
                </span>
              </label>

              {cityInputMode === 'picker' ? (
                <div className="city-picker-duo">
                  <select
                    id="birth-region"
                    aria-label="出生省份或国家地区"
                    className="obs-select"
                    value={activeRegionKey}
                    onChange={(e) => handleRegionSelectChange(e.target.value)}
                  >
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
                    className="obs-select"
                    value={matchedCity?.id ?? activeRegionCities[0]?.id ?? ''}
                    onChange={(e) => handleCitySelectChange(e.target.value)}
                  >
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
                    aria-controls="city-suggestions-list"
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

              {hasManualGeoOverride ? (
                <span className="city-match-hint manual" role="status">
                  已优先采用手动校准坐标（{formatCoordPair(draft.latitude, draft.longitude, 4)}
                  {draft.ianaTimezoneOverride?.trim() ? ` · ${draft.ianaTimezoneOverride.trim()}` : ''}），提交时不会被城市检索覆盖
                </span>
              ) : matchedCity ? (
                <span className="city-match-hint">{formatCityMatchHint(matchedCity)}</span>
              ) : isUnmatchedLocation ? (
                <div className="city-unmatched-notice" role="status">
                  <span>
                    未在离线城市库中精确匹配到该地点，当前仍使用坐标{' '}
                    <strong className="mono">{formatCoordPair(draft.latitude, draft.longitude, 4)}</strong>
                    （时区 <strong className="mono">{effectiveTzLabel}</strong>
                    ）；请从候选列表选择，或在下方「高级历法校准」核对经纬度与时区。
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
              <div className="obs-field">
                <span className="field-caption">性别（大运顺逆）</span>
                <div className="seg-group" role="radiogroup" aria-label="性别">
                  <button
                    type="button"
                    className={`seg-btn ${draft.gender === 'male' ? 'active' : ''}`}
                    onClick={() => handleGenderChange('male')}
                  >
                    男
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${draft.gender === 'female' ? 'active' : ''}`}
                    onClick={() => handleGenderChange('female')}
                  >
                    女
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className={`obs-btn birth-apply-btn ${submitPhase === 'calibrating' ? 'is-calibrating' : ''} ${submitPhase === 'done' ? 'is-done' : ''} ${hasPendingChanges && submitPhase === 'idle' ? 'has-pending' : ''}`}
                aria-busy={submitPhase === 'calibrating'}
              >
                {submitPhase === 'calibrating' ? (
                  <>
                    <span className="birth-btn-spinner" aria-hidden="true">✦</span>
                    <span>正在校准星穹…</span>
                  </>
                ) : submitPhase === 'done' ? (
                  <>
                    <span aria-hidden="true">✓</span>
                    <span>星穹图谱已更新</span>
                  </>
                ) : (
                  <span>生成星穹图谱</span>
                )}
              </button>
            </div>
          </div>

          {/* Unmistakable Inline Confirmation Banner Right After Clicking Generate */}
          {toastVisible && !errorMessage && (
            <div key={toastNonce} className="birth-generated-banner" role="status" aria-live="polite">
              <div className="birth-gen-banner-main">
                <span className="birth-gen-badge">✦ 星穹图谱已生成</span>
                <span className="birth-gen-summary">
                  {toastHeadline}
                  {generatedSummary ? ` · ${generatedSummary}` : ''}
                </span>
              </div>
              <a
                href="#solar-3d-stage"
                className="birth-gen-jump"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById('solar-3d-stage')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                查看 3D 星穹 ↓
              </a>
            </div>
          )}

          {/* Contextual Gentle Notice for Late Zi Hour / DST Fold */}
          {needsCalendarAttention && !showAdvanced && (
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
                  ? '▾ 收起高级历法校准'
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
                      id="birth-lat"
                      type="number"
                      step="0.0001"
                      min={-90}
                      max={90}
                      className="obs-input"
                      value={draft.latitude}
                      onChange={(e) => updateNumberField('latitude', e.target.value)}
                    />
                  </div>

                  <div className="obs-field">
                    <label htmlFor="birth-lon">
                      <span>地理经度</span>
                      <span className="unit-hint">-180° ~ +180°</span>
                    </label>
                    <input
                      id="birth-lon"
                      type="number"
                      step="0.0001"
                      min={-180}
                      max={180}
                      className="obs-input"
                      value={draft.longitude}
                      onChange={(e) => updateNumberField('longitude', e.target.value)}
                    />
                  </div>

                  <div className="obs-field">
                    <label htmlFor="birth-second">
                      <span>出生秒位</span>
                      <span className="unit-hint">0–59</span>
                    </label>
                    <input
                      id="birth-second"
                      type="number"
                      className="obs-input"
                      min={0}
                      max={59}
                      value={draft.second ?? 0}
                      onChange={(e) => updateNumberField('second', e.target.value)}
                    />
                  </div>

                  <div className="obs-field">
                    <label htmlFor="birth-tz">
                      <span>时区手动覆盖</span>
                      <span className="unit-hint">留空自动匹配</span>
                    </label>
                    <input
                      id="birth-tz"
                      type="text"
                      className="obs-input"
                      value={draft.ianaTimezoneOverride ?? ''}
                      placeholder="例如 Asia/Shanghai"
                      onChange={(e) => handleTimezoneOverrideChange(e.target.value)}
                    />
                  </div>
                </div>

                <div className="advanced-options-row">
                  <div className="option-block">
                    <span className="option-label">早晚子时习惯（仅影响 23:00–24:00 出生）</span>
                    <div className="seg-group" role="radiogroup" aria-label="早晚子时流派">
                      <button
                        type="button"
                        className={`seg-btn ${(draft.ziHourSect ?? 2) === 2 ? 'active' : ''}`}
                        onClick={() => handleZiSectChange(2)}
                      >
                        日柱不换日（传统主流）
                      </button>
                      <button
                        type="button"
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
                        className={`seg-btn ${(draft.ambiguousTimePreference ?? 'earlier') === 'earlier' ? 'active' : ''}`}
                        onClick={() => handleAmbiguousChange('earlier')}
                      >
                        首次发生（回拨前）
                      </button>
                      <button
                        type="button"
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
                </div>
              </div>
            )}
          </div>
        </form>

        {/* Graceful Error Notice */}
        {errorMessage && (
          <div className="obs-notice obs-notice-amber" role="alert">
            <span className="pill-tag pill-amber">历法校验提示</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Physical Time Telemetry Strip */}
        {time && horizon && (
          <div className="evidence-strip" aria-label="出生时刻天文校准实证">
            <div className="evidence-strip-header">
              <div className="evidence-strip-title">
                <span className="layer-badge layer-badge-1">[物理观测]</span>
                <span>
                  {draft.locationName?.trim() ||
                    (matchedCity ? formatCityDisplayName(matchedCity) : '出生观测点')}{' '}
                  · 时间与地平校准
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
            <strong>{errorMessage ? '星穹参数需核对' : '星穹图谱已重新推演'}</strong>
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
