import React, { useEffect, useState } from 'react';
import type {
  BirthInput,
  Gender,
  PhysicalAstroPayload,
  ZiHourSect,
} from '../../../types/cosmos.schema';
import {
  BIRTH_PRESETS,
  formatSignedMinutes,
  type BirthPreset,
} from '../../ui/cosmosClient';
import './BirthInputForm.css';

interface BirthInputFormProps {
  value: BirthInput;
  activePresetId: string | null;
  layer1: PhysicalAstroPayload | null;
  errorMessage: string | null;
  onApply: (nextInput: BirthInput, presetId: string | null) => void;
}

export const BirthInputForm: React.FC<BirthInputFormProps> = ({
  value,
  activePresetId,
  layer1,
  errorMessage,
  onApply,
}) => {
  const [draft, setDraft] = useState<BirthInput>(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const activePreset = BIRTH_PRESETS.find((p) => p.id === activePresetId) ?? null;

  const updateNumberField = (
    key: 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'latitude' | 'longitude',
    raw: string,
  ) => {
    const num = Number(raw);
    if (!Number.isFinite(num)) return;
    setDraft((prev) => ({ ...prev, [key]: num }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: BirthInput = {
      ...draft,
      second: draft.second ?? 0,
      ianaTimezoneOverride: draft.ianaTimezoneOverride?.trim()
        ? draft.ianaTimezoneOverride.trim()
        : undefined,
    };
    onApply(cleaned, null);
  };

  const handleSelectPreset = (preset: BirthPreset) => {
    const next: BirthInput = { ...preset.input };
    setDraft(next);
    onApply(next, preset.id);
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
        <h3 className="obs-panel-title">
          <span>时空坐标录入台</span>
          <span className="layer-badge layer-badge-1">Layer 1 · 物理实证层入口</span>
        </h3>
        <span className="pill-tag">所有星历与节气严守 UTC · 真太阳时仅隔离用于八字排盘</span>
      </div>

      <div className="obs-panel-body birth-form-wrap">
        {/* Quick Boundary & Typical Case Presets */}
        <div className="preset-section">
          <div className="preset-header">
            <span className="preset-label">快捷验证档案（覆盖夏令时、极端经度、南半球、极圈与反缺啥补啥边界）</span>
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

        {/* Main Input Form */}
        <form onSubmit={handleSubmit} className="birth-form-wrap">
          <div className="birth-fields-grid">
            <div className="obs-field field-col-2">
              <label htmlFor="birth-year">
                <span>公历年</span>
                <span className="unit-hint">YYYY</span>
              </label>
              <input
                id="birth-year"
                type="number"
                className="obs-input"
                min={1900}
                max={2100}
                value={draft.year}
                onChange={(e) => updateNumberField('year', e.target.value)}
              />
            </div>

            <div className="obs-field field-col-2">
              <label htmlFor="birth-month">
                <span>月</span>
                <span className="unit-hint">1–12</span>
              </label>
              <input
                id="birth-month"
                type="number"
                className="obs-input"
                min={1}
                max={12}
                value={draft.month}
                onChange={(e) => updateNumberField('month', e.target.value)}
              />
            </div>

            <div className="obs-field field-col-2">
              <label htmlFor="birth-day">
                <span>日</span>
                <span className="unit-hint">1–31</span>
              </label>
              <input
                id="birth-day"
                type="number"
                className="obs-input"
                min={1}
                max={31}
                value={draft.day}
                onChange={(e) => updateNumberField('day', e.target.value)}
              />
            </div>

            <div className="obs-field field-col-2">
              <label htmlFor="birth-hour">
                <span>民用时</span>
                <span className="unit-hint">0–23</span>
              </label>
              <input
                id="birth-hour"
                type="number"
                className="obs-input"
                min={0}
                max={23}
                value={draft.hour}
                onChange={(e) => updateNumberField('hour', e.target.value)}
              />
            </div>

            <div className="obs-field field-col-2">
              <label htmlFor="birth-minute">
                <span>分</span>
                <span className="unit-hint">0–59</span>
              </label>
              <input
                id="birth-minute"
                type="number"
                className="obs-input"
                min={0}
                max={59}
                value={draft.minute}
                onChange={(e) => updateNumberField('minute', e.target.value)}
              />
            </div>

            <div className="obs-field field-col-2">
              <label htmlFor="birth-second">
                <span>秒</span>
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

            <div className="obs-field field-col-3">
              <label htmlFor="birth-location">
                <span>出生地点标签</span>
                <span className="unit-hint">显示用</span>
              </label>
              <input
                id="birth-location"
                type="text"
                className="obs-input text-mode"
                value={draft.locationName ?? ''}
                placeholder="例如：中国 · 北京"
                onChange={(e) => setDraft((prev) => ({ ...prev, locationName: e.target.value }))}
              />
            </div>

            <div className="obs-field field-col-3">
              <label htmlFor="birth-lat">
                <span>地理纬度 (Lat)</span>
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

            <div className="obs-field field-col-3">
              <label htmlFor="birth-lon">
                <span>地理经度 (Lon)</span>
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

            <div className="obs-field field-col-3">
              <label htmlFor="birth-tz">
                <span>IANA 时区覆盖（可选）</span>
                <span className="unit-hint">留空自动反查</span>
              </label>
              <input
                id="birth-tz"
                type="text"
                className="obs-input"
                value={draft.ianaTimezoneOverride ?? ''}
                placeholder="自动 (geo-tz / tz-lookup)"
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    ianaTimezoneOverride: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="birth-options-row">
            <div className="birth-toggles-cluster">
              {/* Gender */}
              <div className="option-block">
                <span className="option-label">性别（决定大运顺逆）</span>
                <div className="seg-group" role="radiogroup" aria-label="性别">
                  <button
                    type="button"
                    className={`seg-btn ${draft.gender === 'male' ? 'active' : ''}`}
                    onClick={() => handleGenderChange('male')}
                  >
                    男 · 乾造
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${draft.gender === 'female' ? 'active' : ''}`}
                    onClick={() => handleGenderChange('female')}
                  >
                    女 · 坤造
                  </button>
                </div>
              </div>

              {/* Zi Hour Sect */}
              <div className="option-block">
                <span className="option-label">早晚子时流派（23:00–24:00 真太阳时）</span>
                <div className="seg-group" role="radiogroup" aria-label="早晚子时流派">
                  <button
                    type="button"
                    className={`seg-btn ${(draft.ziHourSect ?? 2) === 2 ? 'active' : ''}`}
                    onClick={() => handleZiSectChange(2)}
                  >
                    流派 2 · setSect(2)
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${draft.ziHourSect === 1 ? 'active' : ''}`}
                    onClick={() => handleZiSectChange(1)}
                  >
                    流派 1 · setSect(1)
                  </button>
                </div>
                <span className="option-subnote">
                  {(draft.ziHourSect ?? 2) === 2
                    ? '晚子时（23:00–23:59）日柱保持当日不变，仅时柱用次日子时干支。'
                    : '晚子时（23:00–23:59）日柱直接进位至次日干支。'}
                </span>
              </div>

              {/* DST Fold Preference */}
              <div className="option-block">
                <span className="option-label">DST 夏令时折返偏好（重复时刻）</span>
                <div className="seg-group" role="radiogroup" aria-label="夏令时折返偏好">
                  <button
                    type="button"
                    className={`seg-btn ${(draft.ambiguousTimePreference ?? 'earlier') === 'earlier' ? 'active' : ''}`}
                    onClick={() => handleAmbiguousChange('earlier')}
                  >
                    earlier · 首次发生
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${draft.ambiguousTimePreference === 'later' ? 'active' : ''}`}
                    onClick={() => handleAmbiguousChange('later')}
                  >
                    later · 二次折返
                  </button>
                </div>
              </div>
            </div>

            <div className="birth-submit-actions">
              <button type="submit" className="obs-btn">
                重算时空快照
              </button>
            </div>
          </div>
        </form>

        {/* Graceful Error Notice (e.g., Spring-Forward Non-Existent DST Gap) */}
        {errorMessage && (
          <div className="obs-notice obs-notice-amber" role="alert">
            <span className="pill-tag pill-amber">历法校验提示</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Layer 1 Physical Time Evidence Telemetry Strip */}
        {time && horizon && (
          <div className="evidence-strip" aria-label="Layer 1 物理时间实证条">
            <div className="evidence-strip-header">
              <div className="evidence-strip-title">
                <span className="layer-badge layer-badge-1">Layer 1 · 物理实证层</span>
                <span>历史时区、夏令时、UTC 历元与真太阳时实证条</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {time.isDst ? (
                  <span className="dst-active-pill">
                    历史夏令时已生效 · 偏移 {time.dstOffsetMinutes >= 0 ? '+' : ''}
                    {time.dstOffsetMinutes}m（{time.dstOffsetMinutes > 0 ? '已自动扣除' : '负夏令时已还原'}）
                  </span>
                ) : (
                  <span className="dst-inactive-pill">无夏令时偏移（标准时）</span>
                )}
                {horizon.isPolarCircle && (
                  <span className="pill-tag pill-cobalt">极圈高纬（|lat| ≥ 66.5°）· 启用整宫制稳定口径</span>
                )}
              </div>
            </div>

            <div className="evidence-metrics-grid">
              <div className="evidence-cell">
                <div className="evidence-cell-label">
                  <span>IANA 历史时区</span>
                  <span className="mono">STD {time.standardOffsetMinutes / 60 >= 0 ? '+' : ''}{(time.standardOffsetMinutes / 60).toFixed(1)}h</span>
                </div>
                <div className="evidence-cell-value" title={time.ianaTimezone}>
                  {time.ianaTimezone}
                </div>
                <div className="evidence-cell-sub" title={time.civilLocalIso}>
                  民用: {time.civilLocalIso}
                </div>
              </div>

              <div className="evidence-cell">
                <div className="evidence-cell-label">
                  <span>UTC 绝对历元</span>
                  <span className="mono">星历唯一锚点</span>
                </div>
                <div className="evidence-cell-value" title={time.utcIso}>
                  {time.utcIso}
                </div>
                <div className="evidence-cell-sub">
                  严守 UTC：天体坐标与交节时刻不使用真太阳时
                </div>
              </div>

              <div className="evidence-cell">
                <div className="evidence-cell-label">
                  <span>儒略日 (JD · UTC)</span>
                  <span className="mono">VSOP87</span>
                </div>
                <div className="evidence-cell-value">{time.julianDate.toFixed(6)}</div>
                <div className="evidence-cell-sub">
                  地心视黄道（含光行差与章动）
                </div>
              </div>

              <div className="evidence-cell tst-cell">
                <div className="evidence-cell-label">
                  <span>真太阳时 (TST)</span>
                  <span className="tst-scope-badge">仅供八字</span>
                </div>
                <div className="evidence-cell-value">{time.trueSolarTime.isoLocalLike.replace('T', ' ')}</div>
                <div className="evidence-cell-sub">
                  较民用时 {formatSignedMinutes(time.trueSolarTime.deltaFromCivilMinutes)} · 均时差 EoT{' '}
                  {formatSignedMinutes(time.trueSolarTime.equationOfTimeMinutes)}
                </div>
              </div>

              <div className="evidence-cell">
                <div className="evidence-cell-label">
                  <span>观测站与半球</span>
                  <span className="mono">{horizon.hemisphere === 'southern' ? '南半球' : '北半球'}</span>
                </div>
                <div className="evidence-cell-value">
                  {Math.abs(layer1.input.latitude).toFixed(4)}°{layer1.input.latitude >= 0 ? 'N' : 'S'},{' '}
                  {Math.abs(layer1.input.longitude).toFixed(4)}°{layer1.input.longitude >= 0 ? 'E' : 'W'}
                </div>
                <div className="evidence-cell-sub">
                  海平面几何无折射地平 · usageScope: {time.trueSolarTime.usageScope}
                </div>
              </div>
            </div>

            <div className="evidence-horizon-bar">
              <span>
                本地恒星时 LST: <strong>{horizon.lstDeg.toFixed(2)}°</strong>
              </span>
              <span>
                上升点 ASC: <strong>{horizon.ascendantLonDeg.toFixed(2)}°</strong>
              </span>
              <span>
                天顶 MC: <strong>{horizon.midheavenLonDeg.toFixed(2)}°</strong>
              </span>
              <span>
                下降点 DSC: <strong>{horizon.descendantLonDeg.toFixed(2)}°</strong>
              </span>
              <span>
                天底 IC: <strong>{horizon.imumCoeliLonDeg.toFixed(2)}°</strong>
              </span>
              <span>
                汉代基准岁差漂移: <strong>+{layer1.lunarAux.precessionSinceHanRefDeg.toFixed(2)}°</strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
