import React, { useMemo, useRef, useState } from 'react';
import type {
  LifelongAgeStage,
  LifelongCurvePayloadV52,
  LifelongReconciliationResult,
  LifelongStance,
  LifelongYearNode,
} from '../../../types/cosmos.schema';
import type { ViewMode } from '../../ui/plainLanguage';
import './LifelongCurve.css';

export interface LifelongCurvePanelProps {
  curve: LifelongCurvePayloadV52;
  /** Currently focused calendar year (null = default focus year) */
  focusedCalendarYear: number | null;
  /** Macro/micro reconciliation result for the currently focused year */
  reconciliation: LifelongReconciliationResult | null;
  viewMode: ViewMode;
  onSelectYear: (calendarYear: number) => void;
  onResetToToday: () => void;
}

const PRO_SVG_WIDTH = 880;
const SIMPLE_SVG_WIDTH = 640;
const SCORE_MIN = 24;
const SCORE_MAX = 96;

function stanceMeta(
  stance: LifelongStance,
  ageStage: LifelongAgeStage,
  isSimple: boolean,
): { badge: string; toneClass: string } {
  if (isSimple && ageStage === 'child_nurturing') {
    if (stance === 'opportunity') return { badge: '🟢 舒展成长期', toneClass: 'is-opportunity' };
    if (stance === 'caution') return { badge: '🟠 温和蓄力期', toneClass: 'is-caution' };
    return { badge: '🟡 成长过渡期', toneClass: 'is-breakthrough' };
  }
  if (stance === 'opportunity') {
    return { badge: '🟢 顺风上升期', toneClass: 'is-opportunity' };
  }
  if (stance === 'caution') {
    return { badge: '🟠 蓄力校准期', toneClass: 'is-caution' };
  }
  return { badge: '🟡 破局攻坚期', toneClass: 'is-breakthrough' };
}

function buildSmoothCurvePath(pts: ReadonlyArray<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
  let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function formatSigned(v: number): string {
  return v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1);
}

function formatPalaceShort(name: string): string {
  return name.endsWith('宫') ? name : `${name}宫`;
}

export const LifelongCurvePanel: React.FC<LifelongCurvePanelProps> = ({
  curve,
  focusedCalendarYear,
  reconciliation,
  viewMode,
  onSelectYear,
  onResetToToday,
}) => {
  const isSimple = viewMode === 'simple';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef<boolean>(false);
  const [hoverAgeIndex, setHoverAgeIndex] = useState<number | null>(null);

  const selectedAgeIndex = useMemo(() => {
    if (focusedCalendarYear !== null) {
      const idx = curve.nodes.findIndex((n) => n.calendarYear === focusedCalendarYear);
      if (idx >= 0) return idx;
    }
    return curve.defaultFocusAgeIndex;
  }, [curve.nodes, curve.defaultFocusAgeIndex, focusedCalendarYear]);

  const selectedNode: LifelongYearNode =
    curve.nodes[selectedAgeIndex] ?? curve.nodes[curve.defaultFocusAgeIndex] ?? curve.nodes[0]!;
  const hoverNode = hoverAgeIndex !== null ? curve.nodes[hoverAgeIndex] ?? null : null;

  const isAtCurrentAge =
    curve.currentAgeIndex !== null && selectedNode.age === curve.currentAgeIndex;
  // P2-2: Always offer reset button after drilling away (even for future 2090 / early 1900 birth years where currentAgeIndex is null)
  const canResetFocus =
    focusedCalendarYear !== null || (curve.currentAgeIndex !== null && !isAtCurrentAge);
  const resetButtonLabel =
    curve.currentAgeIndex !== null ? '↺ 回到今年' : '↺ 回到默认视角';

  // P2-5: Tighter 600px viewBox in Simple Mode boosts mobile legibility (~1.5x larger curve & ticks);
  // 880px Pro Mode viewBox scrolls smoothly inside its own local horizontal container on narrow phones (0px page overflow).
  const svgWidth = isSimple ? SIMPLE_SVG_WIDTH : PRO_SVG_WIDTH;
  const plotLeft = isSimple ? 18 : 22;
  const plotRight = svgWidth - plotLeft;
  const plotSpan = plotRight - plotLeft;
  const svgHeight = isSimple ? 228 : 308;
  const plotTop = isSimple ? 42 : 70;
  const plotBottom = isSimple ? 188 : 224;
  const plotHeight = plotBottom - plotTop;

  const xForAge = (age: number): number => plotLeft + (age / 85) * plotSpan;
  const yForScore = (score: number): number => {
    const norm = (score - SCORE_MIN) / (SCORE_MAX - SCORE_MIN);
    return plotBottom - Math.max(0, Math.min(1, norm)) * plotHeight;
  };

  const points = useMemo(
    () =>
      curve.nodes.map((n) => ({
        x: xForAge(n.age),
        y: yForScore(n.score),
      })),
    [curve.nodes, plotLeft, plotSpan, plotTop, plotBottom],
  );

  const curvePath = useMemo(() => buildSmoothCurvePath(points), [points]);
  const areaPath = useMemo(() => {
    if (points.length === 0) return '';
    const first = points[0]!;
    const last = points[points.length - 1]!;
    return `${curvePath} L ${last.x.toFixed(1)} ${plotBottom} L ${first.x.toFixed(1)} ${plotBottom} Z`;
  }, [curvePath, points, plotBottom]);

  // Pro Mode major milestone pins along the curve (curated iconic macro landmarks)
  const proMilestonePins = useMemo(() => {
    if (isSimple) return [];
    const pinKinds = new Set([
      'saturn_return',
      'uranus_opposition',
      'suiyun_binglin',
      'tianke_dichong',
      'ziwei_double_lu',
      'ziwei_double_ji',
      'pattern_breaker',
    ]);
    return curve.nodes
      .filter((n) => n.milestones.some((m) => pinKinds.has(m.kind)))
      .map((n) => {
        const lead = n.milestones.find((m) => pinKinds.has(m.kind)) ?? n.milestones[0]!;
        return {
          age: n.age,
          year: n.calendarYear,
          x: xForAge(n.age),
          y: yForScore(n.score),
          polarity: lead.polarity,
          tooltip: `${n.calendarYear}年(${n.age}岁) ${lead.proLabel}`,
        };
      });
  }, [curve.nodes, isSimple, plotTop, plotBottom]);

  const mapClientXToAge = (clientX: number): number | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return null;
    const svgX = ((clientX - rect.left) / rect.width) * svgWidth;
    const ratio = (svgX - plotLeft) / plotSpan;
    return Math.max(0, Math.min(85, Math.round(ratio * 85)));
  };

  const handleScrollToYearDetail = () => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const target = document.getElementById('rhythm-year-detail');
    if (!target) return;
    const nav = document.querySelector<HTMLElement>('.act-nav');
    const navPos = nav ? window.getComputedStyle(nav).position : '';
    const navHeight =
      nav && (navPos === 'sticky' || navPos === 'fixed')
        ? Math.ceil(nav.getBoundingClientRect().height)
        : 0;
    const isNarrow = window.innerWidth <= 768;
    const safeTopOffset = isNarrow || navHeight > 0 ? Math.max(76, navHeight + 20) : 20;
    const targetTop = Math.max(
      0,
      Math.round(target.getBoundingClientRect().top + window.scrollY - safeTopOffset),
    );
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    } else if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    draggingRef.current = true;
    const age = mapClientXToAge(e.clientX);
    if (age !== null && curve.nodes[age]) {
      setHoverAgeIndex(age);
      onSelectYear(curve.nodes[age]!.calendarYear);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const age = mapClientXToAge(e.clientX);
    if (age === null) return;
    setHoverAgeIndex(age);
    if (draggingRef.current && curve.nodes[age]) {
      onSelectYear(curve.nodes[age]!.calendarYear);
    }
  };

  const handlePointerUpOrLeave = () => {
    draggingRef.current = false;
    setHoverAgeIndex(null);
  };

  const effectiveStance: LifelongStance =
    reconciliation && reconciliation.calendarYear === selectedNode.calendarYear
      ? reconciliation.reconciledStance
      : selectedNode.stance;
  const activeStanceUi = stanceMeta(effectiveStance, selectedNode.ageStage, isSimple);

  const selectedPt = points[selectedNode.age] ?? points[0]!;
  const currentPt =
    curve.currentAgeIndex !== null ? points[curve.currentAgeIndex] ?? null : null;
  const currentNode =
    curve.currentAgeIndex !== null ? curve.nodes[curve.currentAgeIndex] ?? null : null;

  const axisTicks = [0, 20, 40, 60, 85];

  return (
    <section
      className="obs-panel obs-panel-bronze lifelong-root"
      aria-label="一生波段全景曲线"
    >
      <div className="obs-panel-header lifelong-head">
        <div className="lifelong-head-copy">
          <div className="lifelong-kicker-row">
            <span className="lifelong-kicker">一生波段 · 0–85 岁全景</span>
            {!isSimple && (
              <span className="source-tag-pill source-tag-symbolic">[符号隐喻]</span>
            )}
          </div>
          <h3 className="serif lifelong-title">
            {isSimple ? '0–85 岁人生大势波段' : '一生波段 · 0–85 岁三轴宏观轨迹'}
          </h3>
          <p className="lifelong-sub">
            {isSimple
              ? '点选曲线上任意一年，或点下方黄金/转折胶囊，下方年度关键期会同步切换。'
              : '主骨八字大运流年 (60%) × 辅骨紫微大限四化 (25%) × 天文慢行星实测星历 (15%) · 点击任意年份钻取流年五脉详评'}
          </p>
        </div>

        <div className="lifelong-head-actions">
          {canResetFocus && (
            <button
              type="button"
              className="lifelong-reset-btn"
              onClick={onResetToToday}
            >
              {resetButtonLabel}
            </button>
          )}
        </div>
      </div>

      <div className="obs-panel-body lifelong-body">
        {/* Interactive Responsive SVG Stage */}
        <div className="lifelong-chart-stage">
          <div className="lifelong-chart-top-bar">
            <div className="lifelong-legend-row">
              <span className="lifelong-legend-item">
                <span className="lifelong-legend-swatch is-golden" />
                黄金上升段
              </span>
              <span className="lifelong-legend-item">
                <span className="lifelong-legend-swatch is-turning" />
                重要转折校准期
              </span>
              {currentNode && (
                <span className="lifelong-legend-item">
                  <span className="lifelong-legend-swatch is-now" />
                  你现在在这里（{currentNode.age}岁）
                </span>
              )}
            </div>
            {hoverNode && (
              <span className="lifelong-hover-readout mono">
                {hoverNode.calendarYear}年 · {hoverNode.age}岁
                {!isSimple && hoverNode.dayunGanZhi ? ` · ${hoverNode.dayunGanZhi}运` : ''}
              </span>
            )}
          </div>

          {!isSimple && (
            <div className="lifelong-pro-mobile-scroll-hint">
              ← 手机端可左右滑动波形，清晰查看完整八字大运与紫微大限轨 →
            </div>
          )}

          <div className={`lifelong-svg-wrap ${isSimple ? 'is-simple' : 'is-pro'}`}>
            <svg
              ref={svgRef}
              className={`lifelong-svg ${isSimple ? 'is-simple' : 'is-pro'}`}
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              role="img"
              aria-label="0至85岁人生波段全景图，支持点击或拖动选择年份"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUpOrLeave}
              onPointerCancel={handlePointerUpOrLeave}
              onPointerLeave={handlePointerUpOrLeave}
            >
              <defs>
                <linearGradient id="lifelongLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#9ab6c8" />
                  <stop offset="32%" stopColor="#d4af70" />
                  <stop offset="68%" stopColor="#58b99e" />
                  <stop offset="100%" stopColor="#e2be7d" />
                </linearGradient>
                <linearGradient id="lifelongAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(212, 175, 112, 0.28)" />
                  <stop offset="60%" stopColor="rgba(88, 185, 158, 0.08)" />
                  <stop offset="100%" stopColor="rgba(8, 10, 15, 0)" />
                </linearGradient>
              </defs>

              {/* Pro Mode Top Ribbon: 10-Year BaZi DaYun GanZhi Bands */}
              {!isSimple && (
                <g aria-label="八字大运色带">
                  <text x={plotLeft} y={13} className="lifelong-ribbon-caption">
                    八字大运
                  </text>
                  {curve.dayunBands.map((band) => {
                    const x1 = xForAge(band.startAge);
                    const x2 = xForAge(Math.min(85, band.endAge + 0.9));
                    const w = Math.max(12, x2 - x1 - 2);
                    const fill = band.isPatternBreaker
                      ? 'rgba(218, 108, 84, 0.24)'
                      : band.stance === 'opportunity'
                        ? 'rgba(88, 185, 158, 0.2)'
                        : band.stance === 'caution'
                          ? 'rgba(222, 150, 82, 0.18)'
                          : 'rgba(212, 175, 112, 0.14)';
                    const stroke = band.isPatternBreaker
                      ? 'rgba(226, 128, 96, 0.52)'
                      : band.stance === 'opportunity'
                        ? 'rgba(88, 185, 158, 0.45)'
                        : 'rgba(212, 175, 112, 0.28)';
                    return (
                      <g key={`dy-${band.index}`}>
                        <rect
                          x={x1}
                          y={19}
                          width={w}
                          height={28}
                          rx={5}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={0.9}
                        />
                        {w >= 26 && (
                          <>
                            <text
                              x={x1 + w / 2}
                              y={31}
                              textAnchor="middle"
                              className="lifelong-ribbon-text"
                            >
                              {band.ganZhi}
                            </text>
                            <text
                              x={x1 + w / 2}
                              y={42}
                              textAnchor="middle"
                              className="lifelong-ribbon-sub"
                            >
                              {band.startAge}岁
                            </text>
                          </>
                        )}
                        {/* DaYun transition vertical dashed line */}
                        {band.startAge > 0 && (
                          <line
                            x1={x1}
                            y1={49}
                            x2={x1}
                            y2={plotBottom}
                            stroke="rgba(212, 175, 112, 0.18)"
                            strokeDasharray="3 4"
                            strokeWidth={1}
                          />
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Subtle Horizontal Reference Guides (STRICTLY NO 0/100 Absolute Ticks!) */}
              {[0.22, 0.5, 0.78].map((frac) => {
                const y = plotTop + plotHeight * frac;
                return (
                  <line
                    key={`guide-${frac}`}
                    x1={plotLeft}
                    y1={y}
                    x2={plotRight}
                    y2={y}
                    stroke="rgba(255, 255, 255, 0.06)"
                    strokeDasharray="2 5"
                    strokeWidth={1}
                  />
                );
              })}

              {/* Golden Rising Bands Shading */}
              {curve.goldenBands.map((band) => {
                const x1 = xForAge(band.startAge);
                const x2 = xForAge(Math.min(85, band.endAge));
                return (
                  <rect
                    key={band.id}
                    x={x1 - 3}
                    y={plotTop}
                    width={Math.max(10, x2 - x1 + 6)}
                    height={plotHeight}
                    rx={6}
                    fill="rgba(88, 185, 158, 0.11)"
                  />
                );
              })}

              {/* Turning / Calibration Bands Shading */}
              {curve.turningBands.map((band) => {
                const x1 = xForAge(band.startAge);
                const x2 = xForAge(Math.min(85, band.endAge));
                return (
                  <rect
                    key={band.id}
                    x={x1 - 3}
                    y={plotTop}
                    width={Math.max(10, x2 - x1 + 6)}
                    height={plotHeight}
                    rx={6}
                    fill="rgba(222, 150, 82, 0.1)"
                  />
                );
              })}

              {/* Smooth Area Fill & Curve Stroke */}
              <path d={areaPath} fill="url(#lifelongAreaGrad)" />
              <path
                d={curvePath}
                fill="none"
                stroke="url(#lifelongLineGrad)"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Pro Mode Milestone Pins */}
              {!isSimple &&
                proMilestonePins.map((pin) => {
                  const fill =
                    pin.polarity === 'positive'
                      ? '#58b99e'
                      : pin.polarity === 'tension'
                        ? '#e28060'
                        : '#e8c164';
                  return (
                    <g key={`pin-${pin.age}`}>
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={3.5}
                        fill={fill}
                        stroke="#0b0f17"
                        strokeWidth={1.2}
                      >
                        <title>{pin.tooltip}</title>
                      </circle>
                    </g>
                  );
                })}

              {/* Hover Hairline */}
              {hoverNode && (
                <line
                  x1={xForAge(hoverNode.age)}
                  y1={plotTop}
                  x2={xForAge(hoverNode.age)}
                  y2={plotBottom}
                  stroke="rgba(240, 214, 152, 0.35)"
                  strokeWidth={1}
                />
              )}

              {/* Current Age Glowing Anchor ("你现在在这里") */}
              {currentPt && currentNode && (
                <g>
                  <line
                    x1={currentPt.x}
                    y1={plotTop - 4}
                    x2={currentPt.x}
                    y2={plotBottom}
                    stroke="rgba(240, 207, 133, 0.55)"
                    strokeDasharray="3 3"
                    strokeWidth={1.2}
                  />
                  <circle
                    cx={currentPt.x}
                    cy={currentPt.y}
                    r={7}
                    fill="rgba(240, 207, 133, 0.45)"
                    className="lifelong-now-halo"
                  />
                  <circle
                    cx={currentPt.x}
                    cy={currentPt.y}
                    r={5}
                    fill="#f4d484"
                    stroke="#0d111a"
                    strokeWidth={1.8}
                  />
                  <text
                    x={Math.max(76, Math.min(svgWidth - 76, currentPt.x))}
                    y={plotTop - 12}
                    textAnchor="middle"
                    className="lifelong-now-label"
                  >
                    你现在在这里
                  </text>
                </g>
              )}

              {/* Selected Focus Year Marker */}
              <g>
                <line
                  x1={selectedPt.x}
                  y1={plotTop}
                  x2={selectedPt.x}
                  y2={plotBottom}
                  stroke="rgba(255, 245, 222, 0.72)"
                  strokeWidth={1.4}
                />
                <circle
                  cx={selectedPt.x}
                  cy={selectedPt.y}
                  r={6.2}
                  fill="#0c1019"
                  stroke="#f8e3ae"
                  strokeWidth={2.4}
                />
              </g>

              {/* Age Axis Ticks */}
              {axisTicks.map((t) => {
                const x = xForAge(t);
                const calYear = curve.birthBaziYear + t;
                return (
                  <g key={`tick-${t}`}>
                    <line
                      x1={x}
                      y1={plotBottom}
                      x2={x}
                      y2={plotBottom + 4}
                      stroke="rgba(255, 255, 255, 0.18)"
                    />
                    <text
                      x={x}
                      y={plotBottom + 18}
                      textAnchor={t === 0 ? 'start' : t === 85 ? 'end' : 'middle'}
                      className="lifelong-axis-label"
                    >
                      {isSimple ? `${t}岁` : `${t}岁 (${calYear})`}
                    </text>
                  </g>
                );
              })}

              {/* Pro Mode Bottom Ribbon: 10-Year ZiWei DaXian Track */}
              {!isSimple && (
                <g aria-label="紫微十年大限轨">
                  <text x={plotLeft} y={plotBottom + 36} className="lifelong-ribbon-caption">
                    紫微大限轨
                  </text>
                  {curve.daxianBands.map((dx) => {
                    const x1 = xForAge(dx.startAge);
                    const x2 = xForAge(Math.min(85, dx.endAge + 0.9));
                    const w = Math.max(12, x2 - x1 - 2);
                    const fill =
                      dx.qualityScore >= 1.2
                        ? 'rgba(88, 185, 158, 0.16)'
                        : dx.qualityScore <= -1.0
                          ? 'rgba(222, 150, 82, 0.15)'
                          : 'rgba(130, 156, 206, 0.12)';
                    return (
                      <g key={`dx-${dx.index}`}>
                        <rect
                          x={x1}
                          y={plotBottom + 42}
                          width={w}
                          height={26}
                          rx={5}
                          fill={fill}
                          stroke="rgba(160, 180, 218, 0.24)"
                          strokeWidth={0.85}
                        />
                        {w >= 34 && (
                          <>
                            <text
                              x={x1 + w / 2}
                              y={plotBottom + 54}
                              textAnchor="middle"
                              className="lifelong-ribbon-text"
                            >
                              {formatPalaceShort(dx.natalPalaceName)}
                            </text>
                            <text
                              x={x1 + w / 2}
                              y={plotBottom + 64}
                              textAnchor="middle"
                              className="lifelong-ribbon-sub"
                            >
                              {dx.ganZhi}
                            </text>
                          </>
                        )}
                      </g>
                    );
                  })}
                </g>
              )}
            </svg>
          </div>

          {/* One-Handed Age Scrubber Bar */}
          <div className="lifelong-scrubber-bar">
            <button
              type="button"
              className="lifelong-step-btn"
              disabled={selectedNode.age <= 0}
              onClick={() => {
                const prev = curve.nodes[selectedNode.age - 1];
                if (prev) onSelectYear(prev.calendarYear);
              }}
              aria-label="查看上一年"
            >
              ← 上一年
            </button>
            <input
              type="range"
              className="lifelong-range-input"
              min={0}
              max={85}
              step={1}
              value={selectedNode.age}
              aria-label="拖动选择 0 至 85 岁任意年份"
              onChange={(e) => {
                const age = Number(e.target.value);
                const target = curve.nodes[age];
                if (target) onSelectYear(target.calendarYear);
              }}
            />
            <button
              type="button"
              className="lifelong-step-btn"
              disabled={selectedNode.age >= 85}
              onClick={() => {
                const next = curve.nodes[selectedNode.age + 1];
                if (next) onSelectYear(next.calendarYear);
              }}
              aria-label="查看下一年"
            >
              下一年 →
            </button>
          </div>
        </div>

        {/* Quick-Jump Golden & Turning Band Pills */}
        <div className="lifelong-bands-strip" role="group" aria-label="人生高光与转折波段快捷跳转">
          {curve.goldenBands.map((band) => {
            const active =
              selectedNode.age >= band.startAge && selectedNode.age <= band.endAge;
            return (
              <button
                key={band.id}
                type="button"
                className={`lifelong-band-pill is-golden ${active ? 'active' : ''}`}
                onClick={() => onSelectYear(band.peakYear)}
              >
                <span>🌟 {band.plainTitle}</span>
                <span className="lifelong-band-years mono">
                  {band.startYear}–{band.endYear}
                </span>
              </button>
            );
          })}
          {curve.turningBands.map((band) => {
            const active =
              selectedNode.age >= band.startAge && selectedNode.age <= band.endAge;
            return (
              <button
                key={band.id}
                type="button"
                className={`lifelong-band-pill is-turning ${active ? 'active' : ''}`}
                onClick={() => onSelectYear(band.peakYear)}
              >
                <span>🧭 {band.plainTitle}</span>
                <span className="lifelong-band-years mono">
                  {band.startYear}–{band.endYear}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Year Macro Readout Card (Synced with Micro Timeline Below) */}
        <article className={`lifelong-year-card ${activeStanceUi.toneClass}`}>
          <div className="lifelong-year-card-top">
            <div className="lifelong-year-meta">
              <span className="lifelong-year-badge mono">
                {selectedNode.calendarYear}年 · {selectedNode.age}岁
              </span>
              {isAtCurrentAge && <span className="lifelong-now-chip">当前年份</span>}
              <span className={`lifelong-stance-pill ${activeStanceUi.toneClass}`}>
                {activeStanceUi.badge}
              </span>
            </div>
            {!isSimple && (
              <span className="mono" style={{ fontSize: '12px', color: '#cfd7e6' }}>
                {selectedNode.dayunGanZhi ? `${selectedNode.dayunGanZhi}运` : '童限'} ×{' '}
                {selectedNode.liunianGanZhi}年
                {selectedNode.daxianPalaceName
                  ? ` · ${formatPalaceShort(selectedNode.daxianPalaceName)}`
                  : ''}
              </span>
            )}
          </div>

          <p className="lifelong-year-line">
            {isSimple ? selectedNode.plainOneLine : selectedNode.proOneLine}
          </p>

          {reconciliation?.wasAdjusted &&
            (isSimple
              ? reconciliation.reconciliationNotePlain
              : reconciliation.reconciliationNotePro) && (
              <p className="lifelong-reconcile-note">
                {isSimple
                  ? reconciliation.reconciliationNotePlain
                  : reconciliation.reconciliationNotePro}
              </p>
            )}

          {!isSimple && (
            <>
              <div className="lifelong-pro-metrics mono">
                <span className="lifelong-pro-metric-chip">
                  主骨八字 {formatSigned(selectedNode.baziRaw)}
                </span>
                <span className="lifelong-pro-metric-chip">
                  辅骨紫微 {formatSigned(selectedNode.ziweiRaw)}
                </span>
                <span className="lifelong-pro-metric-chip">
                  天文长周期 {formatSigned(selectedNode.astroRaw)}
                </span>
                <span className="lifelong-pro-metric-chip">
                  辩证张力 {selectedNode.dialecticTension.toFixed(1)}
                </span>
                <span className="lifelong-pro-metric-chip">
                  S型势能 {selectedNode.score}
                </span>
              </div>
              {selectedNode.milestones.length > 0 && (
                <div className="lifelong-pro-milestones">
                  {selectedNode.milestones.map((m, idx) => (
                    <span
                      key={`${m.kind}-${idx}`}
                      className={`lifelong-milestone-chip is-${m.polarity}`}
                      title={m.detailCn}
                    >
                      {m.proLabel}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}

          <div className="lifelong-drill-status">
            <span>
              {focusedCalendarYear !== null
                ? `已同步切换至 ${selectedNode.calendarYear} 年关键时段`
                : '点选曲线任意年份，即可回看过去或预览未来'}
            </span>
            <button
              type="button"
              className="lifelong-jump-detail-btn"
              onClick={handleScrollToYearDetail}
            >
              ↓ 查看 {selectedNode.calendarYear} 年详细节奏
            </button>
          </div>
        </article>
      </div>
    </section>
  );
};
