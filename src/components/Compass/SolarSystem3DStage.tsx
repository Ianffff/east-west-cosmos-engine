import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CosmosSnapshot,
  GeocentricBodyId,
  SolarSystemBodyId,
} from '../../../types/cosmos.schema';
import {
  BODY_DISPLAY_META,
  CLASSICAL_SEVEN_ORDER,
  WESTERN_ELEMENT_META,
  WUXING_META,
  computeShiftedCompassState,
  formatUtcShort,
} from '../../ui/cosmosClient';
import { buildPlainBirthSkyCaption, type ViewMode } from '../../ui/plainLanguage';
import './SolarSystem3D.css';

// Strictly lazy-loaded so Three.js splits cleanly out of the initial main bundle.
// Pure 3D Heliocentric Solar System fused with outer bronze Celestial Armillary Frame.
const SolarSystem3DCanvas = React.lazy(() => import('./SolarSystem3DCanvas'));

export type SliderScale = 'hours' | 'days';

export interface ProSolarStageMemory {
  selectedBody: SolarSystemBodyId | null;
  offsetHours: number;
  sliderScale: SliderScale;
  snapshotStamp: string;
}

interface SolarSystem3DStageProps {
  snapshot: CosmosSnapshot;
  generationNonce?: number;
  /** V5.1 global view mode ('simple' renders pure visual easter egg; 'pro' renders full observatory) */
  viewMode?: ViewMode;
  /** Optional lifted Pro state so toggling Pro -> Simple -> Pro preserves selected planet & scrubber offset */
  proMemory?: ProSolarStageMemory | null;
  onProMemoryChange?: (next: ProSolarStageMemory) => void;
}

const OUTER_PLANET_IDS: readonly GeocentricBodyId[] = ['Uranus', 'Neptune', 'Pluto'];

export const SolarSystem3DStage: React.FC<SolarSystem3DStageProps> = ({
  snapshot,
  generationNonce = 0,
  viewMode = 'pro',
  proMemory = null,
  onProMemoryChange,
}) => {
  const isSimple = viewMode === 'simple';
  const snapshotStamp = `${snapshot.layer1.time.utcIso}|${snapshot.layer1.input.latitude}|${snapshot.layer1.input.longitude}`;
  const validMemory = proMemory && proMemory.snapshotStamp === snapshotStamp ? proMemory : null;
  const [sliderScale, setSliderScale] = useState<SliderScale>(validMemory?.sliderScale ?? 'days');
  const [offsetHours, setOffsetHours] = useState<number>(validMemory?.offsetHours ?? 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedBody, setSelectedBody] = useState<SolarSystemBodyId | null>(
    validMemory ? validMemory.selectedBody : 'Sun',
  );
  const [showFullTable, setShowFullTable] = useState<boolean>(false);
  const [justUpdatedPulse, setJustUpdatedPulse] = useState<boolean>(false);
  const stageRootRef = useRef<HTMLDivElement | null>(null);
  const prevStampRef = useRef<string>(snapshotStamp);

  useEffect(() => {
    if (isSimple || generationNonce <= 0 || typeof window === 'undefined') return undefined;
    setJustUpdatedPulse(true);
    const scrollTimer = window.setTimeout(() => {
      const el = stageRootRef.current;
      if (!el) return;
      const topOffset = window.innerWidth <= 768 ? 60 : 16;
      const rect = el.getBoundingClientRect();
      const targetTop = Math.max(0, Math.round(rect.top + window.scrollY - topOffset));
      if (typeof window.scrollTo === 'function') {
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
      } else if (typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 40);
    const clearPulseTimer = window.setTimeout(() => {
      setJustUpdatedPulse(false);
    }, 2400);
    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearPulseTimer);
    };
  }, [generationNonce]);

  useEffect(() => {
    if (prevStampRef.current !== snapshotStamp) {
      prevStampRef.current = snapshotStamp;
      setOffsetHours(0);
      setIsPlaying(false);
    }
  }, [snapshotStamp]);

  useEffect(() => {
    if (!isSimple && onProMemoryChange) {
      onProMemoryChange({ selectedBody, offsetHours, sliderScale, snapshotStamp });
    }
  }, [isSimple, selectedBody, offsetHours, sliderScale, snapshotStamp, onProMemoryChange]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dtSec = (now - lastTs) / 1000;
      // Throttle playback recalculation to ~20fps so mobile main thread stays cool & responsive
      if (dtSec < 0.05) return;
      const clampedDt = Math.min(dtSec, 0.12);
      lastTs = now;
      const stepPerSec = sliderScale === 'hours' ? 8 : 24 * 14;
      const maxRange = sliderScale === 'hours' ? 72 : 24 * 180;
      setOffsetHours((prev) => {
        const next = prev + stepPerSec * clampedDt;
        return next > maxRange ? -maxRange : next;
      });
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, sliderScale]);

  const { ephemeris: activeEphemeris, wheelAlignment: activeWheel } = useMemo(
    () => computeShiftedCompassState(snapshot, offsetHours),
    [snapshot, offsetHours],
  );

  const { sunAlignment, macroEraContext } = activeWheel;

  const sliderMin = sliderScale === 'hours' ? -72 : -180;
  const sliderMax = sliderScale === 'hours' ? 72 : 180;
  const sliderValue = sliderScale === 'hours' ? offsetHours : offsetHours / 24;
  const clampedSliderValue = Math.max(sliderMin, Math.min(sliderMax, sliderValue));
  const sliderRangePct = (((clampedSliderValue - sliderMin) / (sliderMax - sliderMin)) * 100).toFixed(1);

  const formatOffsetLabel = (): string => {
    if (Math.abs(offsetHours) < 0.01) return '出生瞬间 (T + 0)';
    const sign = offsetHours > 0 ? '+' : '-';
    const absH = Math.abs(offsetHours);
    if (absH < 48) return `T ${sign}${absH.toFixed(1)} 小时`;
    const days = Math.floor(absH / 24);
    const remH = Math.round(absH % 24);
    return `T ${sign}${days} 天 ${remH} 小时`;
  };

  const selectedGeo =
    selectedBody && selectedBody !== 'Earth' ? activeEphemeris.geocentric[selectedBody] : null;
  const selectedHelio = selectedBody ? activeEphemeris.heliocentric[selectedBody] : null;
  const selectedQizheng =
    selectedBody && selectedBody !== 'Earth'
      ? activeWheel.sevenGovernorsAndFourRemainders.qizheng.find((q) => q.body === selectedBody) ??
        null
      : null;
  const selectedOuter =
    selectedBody && selectedBody !== 'Earth'
      ? macroEraContext.outerPlanetsEraLayer.find((op) => op.body === selectedBody) ?? null
      : null;

  if (isSimple) {
    const plainSkyCaption = buildPlainBirthSkyCaption(snapshot);
    return (
      <section
        id="solar-3d-easter-egg"
        className="simple-easter-egg-card"
        aria-label="出生时刻太阳系行星视觉彩蛋"
      >
        <div className="simple-easter-head">
          <h3 className="serif simple-easter-title">
            🌌 看看你出生那一刻，太阳系行星长什么样
          </h3>
          <p className="simple-easter-caption">{plainSkyCaption}</p>
        </div>

        <Suspense
          fallback={
            <div className="solar-3d-loading" role="status">
              正在点亮你的出生星空…
            </div>
          }
        >
          <SolarSystem3DCanvas
            ephemeris={activeEphemeris}
            wheelAlignment={activeWheel}
            selectedBody={selectedBody}
            onSelectBody={setSelectedBody}
            compact
          />
        </Suspense>
      </section>
    );
  }

  return (
    <div
      id="solar-3d-stage"
      ref={stageRootRef}
      className={`obs-panel obs-panel-bronze solar-stage-root ${justUpdatedPulse ? 'solar-just-generated' : ''}`}
      data-perspective="heliocentric3d"
    >
      <div className="obs-panel-header solar-stage-header">
        <div className="solar-stage-heading">
          <div className="solar-stage-title-row">
            <h3 className="obs-panel-title">
              <span>3D 太阳系星穹仪</span>
              <span className="layer-badge layer-badge-1">[物理观测]</span>
              <span className="layer-badge layer-badge-2">[符号隐喻]</span>
            </h3>
            <div className="solar-updated-slot" aria-live="polite">
              <span
                className={`solar-updated-pill ${justUpdatedPulse ? 'is-visible' : ''}`}
                role="status"
                aria-hidden={!justUpdatedPulse}
              >
                ✦ 星穹已重绘
              </span>
            </div>
          </div>
          {/* Compact 1-line macro era tag strictly anchored to the 3D instrument's displayed epoch */}
          <div className="era-inline-tag">
            <span>推演时刻时代坐标：{macroEraContext.sanyuanJiuyun.currentLabel} · {macroEraContext.jupiterSaturnEra.label}</span>
            {macroEraContext.sanyuanJiuyun.currentPeriodNumber !== 9 && (
              <span className="era-present-ref">当下现实大元运：下元九运（离火运 · 2024–2043）</span>
            )}
          </div>
        </div>
      </div>

      <div className="obs-panel-body solar-stage-body">
        {/* Pure 3D Heliocentric Solar System + Outer Celestial Armillary Shell */}
        <div className="solar-canvas-panel">
          <div className="solar-stage-meta-bar">
            <span>
              <strong>3D 太阳系日心全景：</strong>以炽热太阳为原点，八大行星及矮行星冥王星按真实倾角轨道运行（冥王星 17.1° 倾角配黄纬垂线），外圈套置 23.44° 天赤道、黄道十二宫、二分二至与后天八卦刻度
            </span>
          </div>

          <Suspense
            fallback={
              <div className="solar-3d-loading" role="status">
                正在初始化 3D 太阳系星穹引擎…
              </div>
            }
          >
            <SolarSystem3DCanvas
              ephemeris={activeEphemeris}
              wheelAlignment={activeWheel}
              selectedBody={selectedBody}
              onSelectBody={setSelectedBody}
            />
          </Suspense>

          {/* Compact Real-Time Scrubber */}
          <div className="solar-scrubber-bar">
            <div className="solar-scrubber-top">
              <div className="solar-scrubber-readout mono">
                <span>{formatUtcShort(activeEphemeris.time.utcIso)}</span>
                <span className="solar-offset-pill">{formatOffsetLabel()}</span>
              </div>
              <div className="solar-scrubber-actions">
                <div className="seg-group" aria-label="推演时间跨度">
                  <button
                    type="button"
                    className={`seg-btn ${sliderScale === 'days' ? 'active' : ''}`}
                    onClick={() => setSliderScale('days')}
                  >
                    ±180天
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${sliderScale === 'hours' ? 'active' : ''}`}
                    onClick={() => {
                      setSliderScale('hours');
                      setOffsetHours((h) => Math.max(-72, Math.min(72, h)));
                    }}
                  >
                    ±72时
                  </button>
                </div>
                <button
                  type="button"
                  className="obs-btn obs-btn-ghost"
                  onClick={() => setIsPlaying((p) => !p)}
                >
                  {isPlaying ? '⏸ 暂停' : '▶ 演进'}
                </button>
                <button
                  type="button"
                  className="obs-btn"
                  onClick={() => {
                    setIsPlaying(false);
                    setOffsetHours(0);
                  }}
                >
                  ↺ 归零
                </button>
              </div>
            </div>

            <div className="solar-scrubber-slider">
              <span className="mono">{sliderMin}{sliderScale === 'hours' ? 'h' : 'd'}</span>
              <input
                type="range"
                className="obs-range"
                aria-label="太阳系时空推演滑块"
                min={sliderMin}
                max={sliderMax}
                step={sliderScale === 'hours' ? 0.5 : 1}
                value={clampedSliderValue}
                style={{ '--range-pct': `${sliderRangePct}%` } as React.CSSProperties}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setOffsetHours(sliderScale === 'hours' ? v : v * 24);
                }}
              />
              <span className="mono">+{sliderMax}{sliderScale === 'hours' ? 'h' : 'd'}</span>
            </div>
          </div>
        </div>

        {/* Single Focused Selected-Body Card */}
        <div className="solar-focus-card">
          <div className="solar-focus-top">
            <div className="solar-focus-identity">
              <span
                className="solar-focus-glyph"
                style={{ color: selectedBody ? BODY_DISPLAY_META[selectedBody].color : '#e8c37a' }}
              >
                {selectedBody ? BODY_DISPLAY_META[selectedBody].glyph : '☉'}
              </span>
              <div>
                <h4 className="serif solar-focus-name">
                  {selectedBody ? BODY_DISPLAY_META[selectedBody].westernCn : '太阳'}
                  {selectedQizheng &&
                  selectedBody &&
                  selectedQizheng.easternName !== BODY_DISPLAY_META[selectedBody].westernCn
                    ? ` · ${selectedQizheng.easternName}`
                    : ''}
                </h4>
                <span className="solar-focus-sub">
                  {Math.abs(offsetHours) < 0.01 ? '出生节气' : '当前推演节气'}：{sunAlignment.solarTermCn}（{sunAlignment.earthlyBranch}月 · {sunAlignment.laterHeavenBagua}卦） · 太阳落{sunAlignment.zodiacCn}（{WESTERN_ELEMENT_META[sunAlignment.westernElement].cn}）
                </span>
              </div>
            </div>

            <div className="solar-body-quick-pills" aria-label="快速聚焦星体">
              {(
                [
                  'Sun',
                  'Earth',
                  'Moon',
                  'Mercury',
                  'Venus',
                  'Mars',
                  'Jupiter',
                  'Saturn',
                  'Uranus',
                  'Neptune',
                  'Pluto',
                ] as const
              ).map((body) => {
                  const m = BODY_DISPLAY_META[body];
                  return (
                    <button
                      key={body}
                      type="button"
                      className={`body-quick-chip ${selectedBody === body ? 'active' : ''}`}
                      onClick={() => setSelectedBody(body)}
                    >
                      <span style={{ color: m.color }}>{m.glyph}</span>
                      <span>{m.westernCn}</span>
                    </button>
                  );
                },
              )}
            </div>
          </div>

          <div className="solar-focus-split">
            <div className="solar-focus-col">
              <div className="solar-col-head">
                <span>天文实测坐标</span>
                <span className="source-tag-pill source-tag-physical">[物理观测]</span>
              </div>
              <div className="solar-metrics-grid mono">
                {selectedHelio && (
                  <div>日心黄经：{selectedHelio.longitudeDeg.toFixed(2)}°</div>
                )}
                {selectedHelio && (
                  <div>
                    日心黄纬：{selectedHelio.latitudeDeg >= 0 ? '+' : ''}
                    {selectedHelio.latitudeDeg.toFixed(2)}°
                    {selectedBody === 'Pluto' ? '（17.1°高倾角轨道）' : ''}
                  </div>
                )}
                {selectedHelio && (
                  <div>日心距离：{selectedHelio.distanceAu.toFixed(3)} AU</div>
                )}
                {selectedGeo && (
                  <div>地心视黄经：{selectedGeo.apparentEclipticLongitudeDeg.toFixed(2)}°</div>
                )}
                {selectedGeo && (
                  <div>
                    地平状态：{selectedGeo.isAboveHorizon ? '地平线上' : '地平线下'}（高度{' '}
                    {selectedGeo.altitudeDeg.toFixed(1)}°）
                  </div>
                )}
              </div>
            </div>

            <div className="solar-focus-col">
              <div className="solar-col-head">
                <span>双语星宫与时令符号</span>
                <span className="source-tag-pill source-tag-symbolic">[符号隐喻]</span>
              </div>
              {selectedQizheng ? (
                <div className="solar-symbol-pills">
                  <span className="pill-tag pill-bronze">东方古名：{selectedQizheng.easternName}</span>
                  <span className="pill-tag pill-bronze">
                    传统五行：{BODY_DISPLAY_META[selectedBody!].wuXingBadge}
                  </span>
                  <span className="pill-tag">
                    {selectedQizheng.zodiacCn} · 第 {selectedQizheng.houseNumber} 宫
                  </span>
                  <span className="pill-tag pill-celadon">古典状态：{selectedQizheng.dignityCn}</span>
                </div>
              ) : selectedOuter ? (
                <div className="solar-symbol-pills">
                  <span className="pill-tag pill-cobalt">百年时代背景 · 无五行归属</span>
                  <span className="pill-tag">落座：{selectedOuter.zodiacCn}</span>
                </div>
              ) : (
                <div className="solar-symbol-pills">
                  <span className="pill-tag pill-celadon">地球 · 本地出生天穹观测原点（不归入七政五行）</span>
                  <span className="pill-tag">
                    当令五行：{WUXING_META[sunAlignment.seasonalWuXing].cn}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Collapsible Full Ephemeris Drawer */}
        <div className="solar-ephemeris-drawer">
          <button
            type="button"
            className="details-drawer-toggle"
            aria-expanded={showFullTable}
            onClick={() => setShowFullTable((v) => !v)}
          >
            {showFullTable
              ? '▾ 收起全部星体精确星历表'
              : '▸ 查看全部星体精确星历（七政五星 + 三王星时代坐标）'}
          </button>

          {showFullTable && (
            <div className="table-scroll-wrap solar-full-table-wrap">
              <table className="ephemeris-table">
                <thead>
                  <tr>
                    <th>天体</th>
                    <th>东方古名 · [符号隐喻]</th>
                    <th>日心黄经 / 黄纬 / 距离</th>
                    <th>地心视黄经</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {[...CLASSICAL_SEVEN_ORDER, ...OUTER_PLANET_IDS].map((body) => {
                    const meta = BODY_DISPLAY_META[body];
                    const geo = activeEphemeris.geocentric[body];
                    const helio = activeEphemeris.heliocentric[body];
                    return (
                      <tr
                        key={body}
                        className={selectedBody === body ? 'selected' : ''}
                        onClick={() => setSelectedBody(body)}
                      >
                        <td>
                          <span style={{ color: meta.color }}>{meta.glyph}</span> {meta.westernCn}
                        </td>
                        <td>
                          {meta.isOuterEraOnly
                            ? '时代背景（无五行）'
                            : `${meta.easternName} [${meta.wuXingBadge}]`}
                        </td>
                        <td className="mono">
                          {helio.longitudeDeg.toFixed(2)}° / {helio.latitudeDeg >= 0 ? '+' : ''}
                          {helio.latitudeDeg.toFixed(1)}° · {helio.distanceAu.toFixed(2)} AU
                        </td>
                        <td className="mono">{geo.apparentEclipticLongitudeDeg.toFixed(2)}°</td>
                        <td>
                          {geo.isRetrograde ? '视逆行 (Rx)' : '顺行'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
