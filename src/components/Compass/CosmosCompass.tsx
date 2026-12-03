import React, { Suspense, useEffect, useMemo, useState } from 'react';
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
import { ArmillaryWheel, type CompassFrameMode } from './ArmillaryWheel';
import { HeliocentricOrrery } from './HeliocentricOrrery';
import './Compass.css';

// Strictly lazy-loaded so `three` + `OrbitControls` split into an independent async chunk
const Armillary3DCanvas = React.lazy(() => import('./Armillary3DCanvas'));

type PerspectiveMode = 'armillary' | 'armillary3d' | 'heliocentric';
type SliderScale = 'hours' | 'days';

interface CosmosCompassProps {
  snapshot: CosmosSnapshot;
}

const OUTER_PLANET_IDS: readonly GeocentricBodyId[] = ['Uranus', 'Neptune', 'Pluto'];

export const CosmosCompass: React.FC<CosmosCompassProps> = ({ snapshot }) => {
  const [perspective, setPerspective] = useState<PerspectiveMode>('armillary');
  const [frameMode, setFrameMode] = useState<CompassFrameMode>('equinox_anchor');
  const [showLocalSpace, setShowLocalSpace] = useState<boolean>(false);
  const [showLunarNodes, setShowLunarNodes] = useState<boolean>(true);
  const [sliderScale, setSliderScale] = useState<SliderScale>('hours');
  const [offsetHours, setOffsetHours] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedBody, setSelectedBody] = useState<SolarSystemBodyId | null>('Sun');

  // Reset time slider when birth snapshot changes
  useEffect(() => {
    setOffsetHours(0);
    setIsPlaying(false);
  }, [snapshot.layer1.time.utcIso, snapshot.layer1.input.latitude, snapshot.layer1.input.longitude]);

  // Smooth 60fps animation loop when Play is active
  useEffect(() => {
    if (!isPlaying) return undefined;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min((now - lastTs) / 1000, 0.1);
      lastTs = now;
      const stepPerSec = sliderScale === 'hours' ? 8 : 24 * 12;
      const maxRange = sliderScale === 'hours' ? 72 : 24 * 180;

      setOffsetHours((prev) => {
        const next = prev + stepPerSec * dtSec;
        return next > maxRange ? -maxRange : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, sliderScale]);

  // Synchronized Layer 1 ephemeris + Layer 2 symbolic wheel alignment for the active slider epoch
  const { ephemeris: activeEphemeris, wheelAlignment: activeWheelAlignment } = useMemo(() => {
    return computeShiftedCompassState(snapshot, offsetHours);
  }, [snapshot, offsetHours]);

  const { sunAlignment, compassOrientation } = activeWheelAlignment;

  const sliderMin = sliderScale === 'hours' ? -72 : -180;
  const sliderMax = sliderScale === 'hours' ? 72 : 180;
  const sliderValue = sliderScale === 'hours' ? offsetHours : offsetHours / 24;

  const handleSliderChange = (rawVal: number) => {
    setOffsetHours(sliderScale === 'hours' ? rawVal : rawVal * 24);
  };

  const formatOffsetLabel = (): string => {
    if (Math.abs(offsetHours) < 0.01) return '出生现场 (T + 0)';
    const sign = offsetHours > 0 ? '+' : '-';
    const absH = Math.abs(offsetHours);
    if (absH < 48) {
      return `T ${sign}${absH.toFixed(1)} 小时`;
    }
    const days = Math.floor(absH / 24);
    const remH = Math.round(absH % 24);
    return `T ${sign}${days} 天 ${remH} 小时`;
  };

  const selectedGeoState =
    selectedBody && selectedBody !== 'Earth'
      ? activeEphemeris.geocentric[selectedBody]
      : null;
  const selectedHelioState = selectedBody
    ? activeEphemeris.heliocentric[selectedBody]
    : null;
  const selectedQizheng =
    selectedBody && selectedBody !== 'Earth'
      ? activeWheelAlignment.sevenGovernorsAndFourRemainders.qizheng.find(
          (q) => q.body === selectedBody,
        ) ?? null
      : null;
  const selectedOuterEra =
    selectedBody && selectedBody !== 'Earth'
      ? activeWheelAlignment.macroEraContext.outerPlanetsEraLayer.find(
          (op) => op.body === selectedBody,
        ) ?? null
      : null;

  return (
    <div className="obs-panel obs-panel-bronze">
      <div className="obs-panel-header">
        <h3 className="obs-panel-title">
          <span>浑天星穹观测仪</span>
          <span className="layer-badge layer-badge-1">[物理观测]</span>
          <span className="layer-badge layer-badge-2">[符号隐喻]</span>
        </h3>

        <div className="compass-toolbar-group">
          <div className="seg-group" role="tablist" aria-label="浑天仪投影视角切换">
            <button
              type="button"
              role="tab"
              aria-selected={perspective === 'armillary'}
              className={`seg-btn ${perspective === 'armillary' ? 'active' : ''}`}
              onClick={() => setPerspective('armillary')}
            >
              2D 精密浑天盘
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={perspective === 'armillary3d'}
              className={`seg-btn seg-btn-3d ${perspective === 'armillary3d' ? 'active' : ''}`}
              onClick={() => setPerspective('armillary3d')}
            >
              <span>3D 立体浑天仪</span>
              <span className="badge-3d-highlight">空间交互</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={perspective === 'heliocentric'}
              className={`seg-btn ${perspective === 'heliocentric' ? 'active' : ''}`}
              onClick={() => setPerspective('heliocentric')}
            >
              太阳系日心视角
            </button>
          </div>
        </div>
      </div>

      <div className="obs-panel-body compass-panel-body">
        {/* Projection-Specific Overlay Switches */}
        {(perspective === 'armillary' || perspective === 'armillary3d') && (
          <div className="compass-toolbar">
            {perspective === 'armillary' ? (
              <div className="compass-toolbar-group">
                <div className="seg-group" aria-label="罗盘基准系">
                  <button
                    type="button"
                    className={`seg-btn ${frameMode === 'equinox_anchor' ? 'active' : ''}`}
                    onClick={() => setFrameMode('equinox_anchor')}
                  >
                    二分二至同源固定盘
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${frameMode === 'asc_horizon' ? 'active' : ''}`}
                    onClick={() => setFrameMode('asc_horizon')}
                  >
                    上升点水平命盘
                  </button>
                </div>
              </div>
            ) : (
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                地心黄经立体示意环（倾角 23.44°）· 空间方位射线按本地真实地平高度与方位角独立投射
              </span>
            )}

            <div className="compass-toolbar-group">
              <button
                type="button"
                className={`compass-toggle-btn ${showLocalSpace ? 'active' : ''}`}
                onClick={() => setShowLocalSpace((v) => !v)}
              >
                <span>◎ 空间方位射线</span>
              </button>
              {perspective === 'armillary' && (
                <button
                  type="button"
                  className={`compass-toggle-btn ${showLunarNodes ? 'active' : ''}`}
                  onClick={() => setShowLunarNodes((v) => !v)}
                >
                  <span>◇ 四余交点（罗睺/计都/月孛）</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Real-Time Time Scrubber Slider */}
        <div className="time-slider-bar">
          <div className="time-slider-top">
            <div className="time-slider-readout">
              <span className="layer-badge layer-badge-1">时空推演滑块</span>
              <span>UTC {formatUtcShort(activeEphemeris.time.utcIso, true)}</span>
              <span className="time-offset-pill">{formatOffsetLabel()}</span>
            </div>

            <div className="compass-toolbar-group">
              <div className="seg-group" aria-label="时间刻度粒度">
                <button
                  type="button"
                  className={`seg-btn ${sliderScale === 'hours' ? 'active' : ''}`}
                  onClick={() => {
                    setSliderScale('hours');
                    setOffsetHours((h) => Math.max(-72, Math.min(72, h)));
                  }}
                >
                  ±72 小时（周日视运动）
                </button>
                <button
                  type="button"
                  className={`seg-btn ${sliderScale === 'days' ? 'active' : ''}`}
                  onClick={() => setSliderScale('days')}
                >
                  ±180 天（轨道与顺逆）
                </button>
              </div>

              <button
                type="button"
                className="obs-btn obs-btn-ghost"
                onClick={() => setIsPlaying((p) => !p)}
              >
                {isPlaying ? '⏸ 暂停演进' : '▶ 动态演进'}
              </button>

              <button
                type="button"
                className="obs-btn"
                onClick={() => {
                  setIsPlaying(false);
                  setOffsetHours(0);
                }}
              >
                ↺ 回到出生瞬间
              </button>
            </div>
          </div>

          <div className="time-slider-controls">
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {sliderMin}
              {sliderScale === 'hours' ? 'h' : 'd'}
            </span>
            <input
              type="range"
              className="obs-range"
              aria-label="相对出生时刻的时间推演滑块"
              min={sliderMin}
              max={sliderMax}
              step={sliderScale === 'hours' ? 0.5 : 1}
              value={Math.max(sliderMin, Math.min(sliderMax, sliderValue))}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
            />
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              +{sliderMax}
              {sliderScale === 'hours' ? 'h' : 'd'}
            </span>
          </div>
        </div>

        {/* Main Split: Compass / 3D Armillary / Orrery Stage + Telemetry Inspector */}
        <div className="compass-stage-grid">
          <div className={`compass-canvas-box ${perspective === 'armillary3d' ? 'stage-3d' : ''}`}>
            {perspective === 'armillary' ? (
              <>
                <div
                  className={`compass-orientation-banner ${compassOrientation.isSouthernFlip ? 'southern' : ''}`}
                >
                  <span>
                    <strong>方位布局：</strong>
                    {compassOrientation.topLabel}
                  </span>
                  <span className="mono">
                    上升点 {activeEphemeris.horizon.ascendantLonDeg.toFixed(1)}° · 天顶{' '}
                    {activeEphemeris.horizon.midheavenLonDeg.toFixed(1)}°
                  </span>
                </div>

                <ArmillaryWheel
                  ephemeris={activeEphemeris}
                  wheelAlignment={activeWheelAlignment}
                  frameMode={frameMode}
                  showLocalSpace={showLocalSpace}
                  showLunarNodes={showLunarNodes}
                  selectedBody={selectedBody}
                  onSelectBody={setSelectedBody}
                />

                <div className="compass-legend-row">
                  <span className="compass-legend-item">
                    <span className="legend-dot" style={{ background: '#e5be73' }} />
                    实心圈：地平线上
                  </span>
                  <span className="compass-legend-item">
                    <span className="legend-ring" style={{ borderStyle: 'dashed' }} />
                    虚线圈：地平线下
                  </span>
                  <span className="compass-legend-item">
                    <span className="rx-badge">Rx</span>
                    视逆行（非负面警报）
                  </span>
                  <span className="compass-legend-item">
                    实线刻度 = 十二节换月 · 虚线 = 十二中气星座起点
                  </span>
                </div>
              </>
            ) : perspective === 'armillary3d' ? (
              <>
                <div
                  className={`compass-orientation-banner ${compassOrientation.isSouthernFlip ? 'southern' : ''}`}
                >
                  <span>
                    <strong>立体浑天仪：</strong>
                    {compassOrientation.topLabel}
                  </span>
                  <span className="mono">
                    太阳实测高度 {activeEphemeris.geocentric.Sun.altitudeDeg.toFixed(1)}° · 方位{' '}
                    {activeEphemeris.geocentric.Sun.azimuthDeg.toFixed(1)}° · 上升点{' '}
                    {activeEphemeris.horizon.ascendantLonDeg.toFixed(1)}°
                  </span>
                </div>

                <Suspense
                  fallback={
                    <div className="armillary-3d-loading" role="status">
                      正在加载 3D 浑天仪空间引擎…
                    </div>
                  }
                >
                  <Armillary3DCanvas
                    ephemeris={activeEphemeris}
                    wheelAlignment={activeWheelAlignment}
                    showLocalSpace={showLocalSpace}
                    selectedBody={selectedBody}
                    onSelectBody={setSelectedBody}
                  />
                </Suspense>

                <div className="compass-legend-row">
                  <span className="compass-legend-item">
                    <span className="legend-dot" style={{ background: '#c9a66b' }} />
                    水平青铜环：观测地平基准
                  </span>
                  <span className="compass-legend-item">
                    <span className="legend-dot" style={{ background: '#e5be73' }} />
                    倾斜黄道环：太阳与五星视轨
                  </span>
                  <span className="compass-legend-item">
                    <span className="legend-ring" style={{ borderColor: '#7fa4b0', borderStyle: 'dashed' }} />
                    外圈虚线：三王星时代背景（无五行归属）
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="compass-orientation-banner">
                  <span>
                    <strong>日心参考架：</strong>以太阳为原点的当历元真黄道平面
                  </span>
                  <span className="mono">儒略日 {activeEphemeris.time.julianDate.toFixed(4)}</span>
                </div>

                <HeliocentricOrrery
                  ephemeris={activeEphemeris}
                  selectedBody={selectedBody}
                  onSelectBody={setSelectedBody}
                />

                <div className="compass-legend-row">
                  <span className="compass-legend-item">
                    <span className="legend-dot" style={{ background: '#73b38e' }} />
                    内圈肉眼五星：参与东方七政五行映射
                  </span>
                  <span className="compass-legend-item">
                    <span className="legend-ring" style={{ borderColor: '#7fa4b0', borderStyle: 'dashed' }} />
                    外圈虚线（天/海/冥）：百年时代背景 · 无五行归属
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Right Side Telemetry & Bilingual Dimension Inspector */}
          <div className="compass-inspector">
            {/* Sun East-West Alignment Card (Synchronized with active slider epoch) */}
            <div className="inspector-card bronze">
              <div className="inspector-card-title">
                <span>二分二至同源刻度 · 维度互补</span>
                <span className="layer-badge layer-badge-2">[符号隐喻]</span>
              </div>
              <div className="sun-alignment-pills">
                <span className="pill-tag pill-bronze">
                  太阳落座：{sunAlignment.zodiacCn} ({WESTERN_ELEMENT_META[sunAlignment.westernElement].cn})
                </span>
                <span className="pill-tag pill-celadon">
                  活跃交节月令：{sunAlignment.earthlyBranch}月 · {sunAlignment.solarTermCn}（
                  {WUXING_META[sunAlignment.seasonalWuXing].cn}）
                </span>
                <span className="pill-tag">后天八卦：{sunAlignment.laterHeavenBagua}卦</span>
              </div>
              <p className="sun-complement-note">{sunAlignment.dimensionComplementNote}</p>
            </div>

            {/* Selected Body High-Precision Readout — Strictly Separated Layer 1 vs Layer 2 */}
            {selectedBody && (
              <div className="inspector-card">
                <div className="inspector-card-title">
                  <span>
                    {BODY_DISPLAY_META[selectedBody].glyph} {BODY_DISPLAY_META[selectedBody].westernCn}
                  </span>
                  <span className="layer-badge layer-badge-1">[物理观测]</span>
                </div>

                {selectedGeoState && (
                  <div className="selected-metrics-grid mono">
                    <div>视黄经: {selectedGeoState.apparentEclipticLongitudeDeg.toFixed(4)}°</div>
                    <div>
                      黄经速度: {selectedGeoState.longitudeSpeedDegPerDay >= 0 ? '+' : ''}
                      {selectedGeoState.longitudeSpeedDegPerDay.toFixed(4)}°/日
                    </div>
                    <div>地平高度: {selectedGeoState.altitudeDeg.toFixed(2)}°</div>
                    <div>本地方位: {selectedGeoState.azimuthDeg.toFixed(2)}°</div>
                    <div>
                      地平状态:{' '}
                      <span
                        className={
                          selectedGeoState.isAboveHorizon
                            ? 'horizon-state-above'
                            : 'horizon-state-below'
                        }
                      >
                        {selectedGeoState.isAboveHorizon ? '地平线上' : '地平线下'}
                      </span>
                    </div>
                    <div>
                      视运动:{' '}
                      {selectedGeoState.isStationary
                        ? '停滞转向临界'
                        : selectedGeoState.isRetrograde
                          ? '视逆行 (Rx)'
                          : '顺行'}
                    </div>
                  </div>
                )}

                {selectedHelioState && (
                  <div className="selected-helio-line mono">
                    日心坐标: 黄经 {selectedHelioState.longitudeDeg.toFixed(3)}° · 距离{' '}
                    {selectedHelioState.distanceAu.toFixed(4)} 天文单位
                  </div>
                )}

                <div className="selected-symbolic-subblock">
                  <div className="inspector-card-title">
                    <span style={{ fontSize: 12 }}>双语符号与星宫归属</span>
                    <span className="layer-badge layer-badge-2">[符号隐喻]</span>
                  </div>
                  {selectedQizheng ? (
                    <div className="sun-alignment-pills">
                      <span className="pill-tag pill-bronze">
                        东方古名：{selectedQizheng.easternName}
                      </span>
                      <span className="pill-tag pill-bronze">
                        传统五行：[{BODY_DISPLAY_META[selectedBody].wuXingBadge}]
                      </span>
                      <span className="pill-tag">
                        落座：{selectedQizheng.zodiacCn} · 第 {selectedQizheng.houseNumber} 宫
                      </span>
                      <span className="pill-tag pill-celadon">
                        古典状态：{selectedQizheng.dignityCn}
                      </span>
                    </div>
                  ) : selectedOuterEra ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div className="sun-alignment-pills">
                        <span className="pill-tag pill-cobalt">宏观时代背景 · 无五行归属</span>
                        <span className="pill-tag">落座：{selectedOuterEra.zodiacCn}</span>
                      </div>
                      <p className="sun-complement-note">{selectedOuterEra.eraNote}</p>
                    </div>
                  ) : (
                    <span className="sun-complement-note">
                      地球为地心观测原点，不归入七政五行或占星庙旺体系。
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Classical Seven Ephemeris Table — Visible source labels + semantic boundary attribute */}
            <div className="inspector-card">
              <div className="inspector-card-title">
                <span>七政五星实时坐标（点击聚焦）</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  <span className="layer-badge layer-badge-1">[物理观测] · 天文坐标</span>
                  <span className="layer-badge layer-badge-2">[符号隐喻] · 传统五行</span>
                </div>
              </div>
              <div className="table-scroll-wrap">
                <table className="ephemeris-table" data-coordinate-layer="Layer 1">
                  <thead>
                    <tr>
                      <th>天体</th>
                      <th>东方古名 · [符号隐喻]</th>
                      <th>视黄经</th>
                      <th>高度 / 方位</th>
                      <th>地平状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CLASSICAL_SEVEN_ORDER.map((body) => {
                      const st = activeEphemeris.geocentric[body];
                      const meta = BODY_DISPLAY_META[body];
                      return (
                        <tr
                          key={body}
                          className={selectedBody === body ? 'selected' : ''}
                          onClick={() => setSelectedBody(body)}
                        >
                          <td>
                            <span className="body-name-cell">
                              <span style={{ color: meta.color }}>{meta.glyph}</span>
                              <span>{meta.westernCn}</span>
                            </span>
                          </td>
                          <td>
                            <span style={{ color: 'var(--layer2-color)', whiteSpace: 'nowrap' }}>
                              {meta.easternName}{' '}
                              <span className="mono" style={{ fontSize: 10 }}>
                                [{meta.wuXingBadge}]
                              </span>
                            </span>
                          </td>
                          <td className="mono">{st.apparentEclipticLongitudeDeg.toFixed(2)}°</td>
                          <td className="mono">
                            {st.altitudeDeg >= 0 ? '+' : ''}
                            {st.altitudeDeg.toFixed(0)}° / {st.azimuthDeg.toFixed(0)}°
                          </td>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <span
                                className={
                                  st.isAboveHorizon ? 'horizon-state-above' : 'horizon-state-below'
                                }
                              >
                                {st.isAboveHorizon ? '地平线上' : '地平线下'}
                              </span>
                              {st.isRetrograde && <span className="rx-badge">Rx</span>}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Outer Planets Era Backdrop Table (Redline 2: Strictly Non-WuXing) */}
            <div className="inspector-card">
              <div className="inspector-card-title">
                <span>三王星 · 宏观时代背景</span>
                <span className="pill-tag pill-cobalt">仅作世代参考 · 无五行归属</span>
              </div>
              <div className="table-scroll-wrap">
                <table className="ephemeris-table">
                  <tbody>
                    {OUTER_PLANET_IDS.map((body) => {
                      const st = activeEphemeris.geocentric[body];
                      const meta = BODY_DISPLAY_META[body];
                      return (
                        <tr
                          key={body}
                          className={selectedBody === body ? 'selected' : ''}
                          onClick={() => setSelectedBody(body)}
                        >
                          <td>
                            <span className="body-name-cell">
                              <span style={{ color: meta.color }}>{meta.glyph}</span>
                              <span>{meta.westernCn}</span>
                            </span>
                          </td>
                          <td className="mono">{st.apparentEclipticLongitudeDeg.toFixed(2)}°</td>
                          <td style={{ fontSize: 11 }}>
                            {st.isRetrograde ? <span className="rx-badge">Rx</span> : '顺行'}
                          </td>
                          <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>百年世代层</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
