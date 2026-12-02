import React, { useState } from 'react';
import type {
  BaZiChart,
  FiveElementQuantification,
  WuXing,
} from '../../../types/cosmos.schema';
import { WUXING_META, WUXING_ORDER } from '../../ui/cosmosClient';

interface WuXingPentagramRadarProps {
  quantification: FiveElementQuantification;
  currentFieldPercentages: Record<WuXing, number> | null;
  currentTimeline: BaZiChart['currentTimeline'];
}

const CX = 220;
const CY = 225;
const R_MAX = 142;

/**
 * Pentagram vertex angles (clockwise):
 *   0: wood  (Top-Left  -162° / East-Spring)  -> generates fire
 *   1: fire  (Top       -90°  / South-Summer) -> generates earth
 *   2: earth (Top-Right -18°  / Late-Summer)  -> generates metal
 *   3: metal (Bot-Right +54°  / West-Autumn)  -> generates water
 *   4: water (Bot-Left  +126° / North-Winter) -> generates wood
 *
 * Outer pentagon edges = 相生 (Generating cycle)
 * Inner star chords (step +2) = 相克 (Controlling cycle)
 */
const VERTEX_ANGLES_DEG: Record<WuXing, number> = {
  wood: -162,
  fire: -90,
  earth: -18,
  metal: 54,
  water: 126,
};

const GENERATING_EDGES: ReadonlyArray<[WuXing, WuXing]> = [
  ['wood', 'fire'],
  ['fire', 'earth'],
  ['earth', 'metal'],
  ['metal', 'water'],
  ['water', 'wood'],
];

const CONTROLLING_EDGES: ReadonlyArray<[WuXing, WuXing]> = [
  ['wood', 'earth'],
  ['earth', 'water'],
  ['water', 'fire'],
  ['fire', 'metal'],
  ['metal', 'wood'],
];

function vertexXY(el: WuXing, radius: number): { x: number; y: number } {
  const rad = (VERTEX_ANGLES_DEG[el] * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(rad),
    y: CY + radius * Math.sin(rad),
  };
}

function pctToRadius(pct: number, maxScalePct: number): number {
  const clamped = Math.max(0, Math.min(maxScalePct, pct));
  return 16 + (clamped / maxScalePct) * (R_MAX - 16);
}

function buildPolygonPoints(values: Record<WuXing, number>, maxScalePct: number): string {
  return WUXING_ORDER.map((el) => {
    const pt = vertexXY(el, pctToRadius(values[el], maxScalePct));
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');
}

function shortenSegment(
  a: { x: number; y: number },
  b: { x: number; y: number },
  trimStart: number,
  trimEnd: number,
) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return {
    x1: a.x + (dx / len) * trimStart,
    y1: a.y + (dy / len) * trimStart,
    x2: b.x - (dx / len) * trimEnd,
    y2: b.y - (dy / len) * trimEnd,
  };
}

export const WuXingPentagramRadar: React.FC<WuXingPentagramRadarProps> = ({
  quantification,
  currentFieldPercentages,
  currentTimeline,
}) => {
  const [showCurrentOverlay, setShowCurrentOverlay] = useState<boolean>(true);
  const [showControlStar, setShowControlStar] = useState<boolean>(true);

  const natalPct = quantification.normalizedPercentages;
  const maxVal = Math.max(
    45,
    ...WUXING_ORDER.map((el) => natalPct[el]),
    ...(currentFieldPercentages ? WUXING_ORDER.map((el) => currentFieldPercentages[el]) : []),
  );
  // Dynamic clean cap (e.g. 60% or 80% or 100%) so radar fills the instrument nicely
  const maxScalePct = maxVal <= 55 ? 60 : maxVal <= 75 ? 80 : 100;
  const scaleTicks = maxScalePct === 60 ? [20, 40, 60] : maxScalePct === 80 ? [20, 40, 60, 80] : [25, 50, 75, 100];

  const { layerBreakdown } = quantification;

  return (
    <div className="obs-panel">
      <div className="obs-panel-header">
        <h3 className="obs-panel-title">
          <span>五芒星五行相生相克双层雷达与四层量化明细</span>
          <span className="layer-badge layer-badge-2">Layer 2 · 四层量化模型</span>
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {currentFieldPercentages && (
            <button
              type="button"
              className={`compass-toggle-btn ${showCurrentOverlay ? 'active' : ''}`}
              onClick={() => setShowCurrentOverlay((v) => !v)}
            >
              叠加当前流年时空场（{currentTimeline.liunian.ganZhi}年 · {currentTimeline.liuyue.ganZhi}月）
            </button>
          )}
          <button
            type="button"
            className={`compass-toggle-btn ${showControlStar ? 'active' : ''}`}
            onClick={() => setShowControlStar((v) => !v)}
          >
            显示相克内星连线
          </button>
        </div>
      </div>

      <div className="obs-panel-body radar-split-grid">
        {/* Left: SVG Five-Element Pentagram Dual-Layer Radar */}
        <div className="radar-stage-box">
          <svg
            className="pentagram-svg"
            viewBox="0 0 440 440"
            role="img"
            aria-label="五芒星五行相生相克双层雷达图"
          >
            <defs>
              <marker
                id="arrowGen"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgba(201, 166, 107, 0.72)" />
              </marker>
              <marker
                id="arrowCtrl"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="4.8"
                markerHeight="4.8"
                orient="auto-start-reverse"
              >
                <path d="M 0 2 L 8 5 L 0 8 z" fill="rgba(168, 161, 147, 0.48)" />
              </marker>
            </defs>

            {/* Concentric Scale Rings */}
            {scaleTicks.map((tick) => {
              const r = pctToRadius(tick, maxScalePct);
              return (
                <g key={tick}>
                  <circle
                    cx={CX}
                    cy={CY}
                    r={r}
                    fill="none"
                    stroke={tick === 20 ? 'rgba(201,166,107,0.34)' : 'rgba(236,229,213,0.09)'}
                    strokeDasharray={tick === 20 ? '3 3' : undefined}
                    strokeWidth={tick === 20 ? 1 : 0.8}
                  />
                  <text
                    x={CX + 4}
                    y={CY - r + 10}
                    fill="rgba(171,164,149,0.68)"
                    fontSize="9"
                    fontFamily="var(--font-mono)"
                  >
                    {tick}%{tick === 20 ? ' (基准)' : ''}
                  </text>
                </g>
              );
            })}

            {/* Radial Spokes */}
            {WUXING_ORDER.map((el) => {
              const pt = vertexXY(el, R_MAX);
              return (
                <line
                  key={`spoke-${el}`}
                  x1={CX}
                  y1={CY}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="rgba(236,229,213,0.12)"
                  strokeWidth="0.9"
                />
              );
            })}

            {/* Outer Pentagon Generating Cycle (相生: 木->火->土->金->水->木) */}
            {GENERATING_EDGES.map(([from, to]) => {
              const a = vertexXY(from, R_MAX + 14);
              const b = vertexXY(to, R_MAX + 14);
              const seg = shortenSegment(a, b, 26, 26);
              return (
                <line
                  key={`gen-${from}-${to}`}
                  x1={seg.x1}
                  y1={seg.y1}
                  x2={seg.x2}
                  y2={seg.y2}
                  stroke="rgba(201, 166, 107, 0.45)"
                  strokeWidth="1.2"
                  markerEnd="url(#arrowGen)"
                />
              );
            })}

            {/* Inner Five-Pointed Star Controlling Cycle (相克: 木克土克水克火克金克木) */}
            {showControlStar &&
              CONTROLLING_EDGES.map(([from, to]) => {
                const a = vertexXY(from, R_MAX);
                const b = vertexXY(to, R_MAX);
                const seg = shortenSegment(a, b, 16, 18);
                return (
                  <line
                    key={`ctrl-${from}-${to}`}
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke="rgba(168, 161, 147, 0.25)"
                    strokeDasharray="3 4"
                    strokeWidth="0.95"
                    markerEnd="url(#arrowCtrl)"
                  />
                );
              })}

            {/* Overlay Polygon 2: Current Reference Temporal Field (流年/流月对照) */}
            {showCurrentOverlay && currentFieldPercentages && (
              <polygon
                points={buildPolygonPoints(currentFieldPercentages, maxScalePct)}
                fill="rgba(94, 158, 142, 0.14)"
                stroke="#64b39f"
                strokeWidth="1.6"
                strokeDasharray="5 3"
              />
            )}

            {/* Primary Polygon 1: Natal 4-Layer Quantification */}
            <polygon
              points={buildPolygonPoints(natalPct, maxScalePct)}
              fill="rgba(201, 166, 107, 0.22)"
              stroke="#d6b376"
              strokeWidth="2.1"
            />

            {/* Natal Data Points */}
            {WUXING_ORDER.map((el) => {
              const meta = WUXING_META[el];
              const pt = vertexXY(el, pctToRadius(natalPct[el], maxScalePct));
              const labelPt = vertexXY(el, R_MAX + 36);
              return (
                <g key={`vertex-${el}`}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={4.6}
                    fill={meta.color}
                    stroke="#0b0d10"
                    strokeWidth="1.4"
                  />
                  {/* Element Crest at Pentagram Vertex */}
                  <circle
                    cx={labelPt.x}
                    cy={labelPt.y - 4}
                    r={16}
                    fill="#11151c"
                    stroke={meta.color}
                    strokeWidth="1.3"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y - 3.5}
                    fill={meta.color}
                    fontSize="13.5"
                    fontWeight="600"
                    fontFamily="var(--font-serif)"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {meta.cn}
                  </text>
                  <text
                    x={labelPt.x}
                    y={labelPt.y + 19}
                    fill="#ece5d5"
                    fontSize="10.5"
                    fontFamily="var(--font-mono)"
                    textAnchor="middle"
                  >
                    {natalPct[el].toFixed(1)}%
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="radar-legend">
            <span className="radar-legend-swatch">
              <span className="swatch-line" style={{ background: '#d6b376' }} />
              本命四层量化占比
            </span>
            {showCurrentOverlay && currentFieldPercentages && (
              <span className="radar-legend-swatch">
                <span className="swatch-line" style={{ borderTop: '2px dashed #64b39f' }} />
                当前流年时空场（{currentTimeline.liunian.ganZhi}）
              </span>
            )}
            <span className="radar-legend-swatch">外五边形顺向：相生</span>
            <span className="radar-legend-swatch">内五角星虚线：相克</span>
          </div>
        </div>

        {/* Right: Transparent 4-Layer Calculation Breakdown Table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>
              四层五行量化演算追踪（100% 消费引擎中间层）
            </span>
            {layerBreakdown.isSeasonalEarthMonth ? (
              <span className="pill-tag pill-bronze">四季土月（辰未戌丑）· 已启用余气平滑权重 1.25×</span>
            ) : (
              <span className="pill-tag">非四季土月 · 标准月令旺衰</span>
            )}
          </div>

          <div
            className="mono"
            style={{
              fontSize: 11,
              color: 'var(--text-muted)',
              padding: '7px 10px',
              background: 'var(--bg-panel-recessed)',
              borderRadius: 'var(--radius-xs)',
              border: '1px solid var(--border-ink)',
            }}
          >
            第一层位置基础分（总计 100）：年干 8 · 年支 10 · 月干 12 · 月支 26 · 日干 10 · 日支 14 · 时干 10 · 时支 10
          </div>

          <div className="table-scroll-wrap">
            <table className="breakdown-table">
              <thead>
                <tr>
                  <th>五行</th>
                  <th>L2 藏干后</th>
                  <th>L3 月令旺衰后</th>
                  <th>L4 通根合冲后</th>
                  <th>归一化占比</th>
                  {currentFieldPercentages && <th>当前流年场</th>}
                </tr>
              </thead>
              <tbody>
                {WUXING_ORDER.map((el) => {
                  const meta = WUXING_META[el];
                  return (
                    <tr key={el}>
                      <td>
                        <strong style={{ color: meta.color }}>
                          {meta.cn}
                        </strong>{' '}
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{meta.en}</span>
                      </td>
                      <td className="mono">{layerBreakdown.afterHiddenStems[el].toFixed(2)}</td>
                      <td className="mono">{layerBreakdown.afterSeasonalStrength[el].toFixed(2)}</td>
                      <td className="mono">{layerBreakdown.afterRootAndBranchRelations[el].toFixed(2)}</td>
                      <td className="mono" style={{ color: 'var(--accent-bronze)', fontWeight: 600 }}>
                        {natalPct[el].toFixed(1)}%
                      </td>
                      {currentFieldPercentages && (
                        <td className="mono" style={{ color: '#74b5a4' }}>
                          {currentFieldPercentages[el].toFixed(1)}%
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 4 }}>
              生效修正因子（通根、合冲与四季余气日志）：
            </div>
            <div className="modifiers-list">
              {layerBreakdown.appliedModifiers.length > 0 ? (
                layerBreakdown.appliedModifiers.map((mod, idx) => (
                  <span key={`${mod}-${idx}`} className="pill-tag">
                    {mod}
                  </span>
                ))
              ) : (
                <span className="pill-tag">无额外合冲修正因子</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
