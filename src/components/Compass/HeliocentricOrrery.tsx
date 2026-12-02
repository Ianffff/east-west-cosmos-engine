import React, { useMemo } from 'react';
import type {
  BirthEphemerisSnapshot,
  SolarSystemBodyId,
} from '../../../types/cosmos.schema';
import { BODY_DISPLAY_META } from '../../ui/cosmosClient';

interface HeliocentricOrreryProps {
  ephemeris: BirthEphemerisSnapshot;
  selectedBody: SolarSystemBodyId | null;
  onSelectBody: (body: SolarSystemBodyId) => void;
}

const CX = 410;
const CY = 410;
const VIEW_MIN_X = 16;
const VIEW_MAX_X = 804;
const VIEW_MIN_Y = 22;
const VIEW_MAX_Y = 798;

const ORBIT_BODIES: readonly SolarSystemBodyId[] = [
  'Mercury',
  'Venus',
  'Earth',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
];

const AU_RINGS = [0.4, 1, 1.5, 5.2, 9.5, 19.2, 30.1] as const;

/**
 * Compressed logarithmic visual radius solely for legible screen projection of
 * real `heliocentric[body].distanceAu` from 0.3 AU to 30+ AU (exact ecliptic
 * longitude angle `longitudeDeg` is preserved 1:1 from Schema).
 */
function auToRadius(au: number): number {
  const minR = 52;
  const maxR = 316;
  const norm = Math.log1p(Math.max(0, au) * 2.15) / Math.log1p(33 * 2.15);
  return minR + norm * (maxR - minR);
}

/**
 * Maps True Ecliptic of Date longitudeDeg (0° = Vernal Equinox to the right,
 * counter-clockwise prograde orbital motion viewed from ecliptic North Pole).
 */
function helioAngleRad(lonDeg: number): number {
  return (-lonDeg * Math.PI) / 180;
}

/**
 * Conservative SVG width estimate (in viewBox units) covering CJK, glyphs, and tabular monospace.
 */
function estimateOrreryTextWidth(text: string, fontSize: number): number {
  let units = 0;
  for (const ch of text) {
    units += /[\u4e00-\u9fff]/.test(ch) ? 1.1 : 0.72;
  }
  return units * fontSize;
}

export const HeliocentricOrrery: React.FC<HeliocentricOrreryProps> = ({
  ephemeris,
  selectedBody,
  onSelectBody,
}) => {
  const nodes = useMemo(() => {
    const raw = ORBIT_BODIES.map((body) => {
      const pos = ephemeris.heliocentric[body];
      const meta = BODY_DISPLAY_META[body];
      const r = auToRadius(pos.distanceAu);
      const rad = helioAngleRad(pos.longitudeDeg);
      const x = CX + r * Math.cos(rad);
      const y = CY + r * Math.sin(rad);

      const labelTitle = `${meta.glyph} ${meta.westernCn}${!meta.isOuterEraOnly && body !== 'Earth' ? `·${meta.easternName}` : ''}`;
      const labelSub = `${pos.longitudeDeg.toFixed(1)}° · ${pos.distanceAu.toFixed(2)}AU`;
      const estW =
        Math.max(
          estimateOrreryTextWidth(labelTitle, 10.2),
          estimateOrreryTextWidth(labelSub, 8.6),
        ) + 14;

      // Smart anchor flip: never let outer-ring labels extend beyond SVG left/right borders (G2-05)
      let anchor: 'start' | 'end' = Math.cos(rad) >= -0.1 ? 'start' : 'end';
      if (anchor === 'start' && x + 12 + estW > VIEW_MAX_X) {
        anchor = 'end';
      } else if (anchor === 'end' && x - 12 - estW < VIEW_MIN_X) {
        anchor = 'start';
      }

      const hw = estW / 2;
      const hh = 16.5;
      const initCx = anchor === 'start' ? x + 12 + hw : x - 12 - hw;
      const cxBox = Math.max(VIEW_MIN_X + hw, Math.min(VIEW_MAX_X - hw, initCx));
      const cyBox = Math.max(VIEW_MIN_Y + hh, Math.min(VIEW_MAX_Y - hh, y));

      return {
        body,
        pos,
        r,
        rad,
        x,
        y,
        labelTitle,
        labelSub,
        cxBox,
        cyBox,
        hw,
        hh,
        anchor,
      };
    });

    // Fixed static obstacles: AU labels, 4 cardinal axis labels, Sun origin label, top-left note, planet discs
    const staticObstacles = [
      ...AU_RINGS.map((au) => {
        const rr = auToRadius(au);
        return { cxBox: CX + 24, cyBox: CY - rr + 7, hw: 30, hh: 12 };
      }),
      { cxBox: CX + 332, cyBox: CY - 13, hw: 48, hh: 12 }, // 0° 春分
      { cxBox: CX - 332, cyBox: CY - 13, hw: 48, hh: 12 }, // 180° 秋分
      { cxBox: CX, cyBox: CY - 390, hw: 48, hh: 12 }, // 90° 夏至
      { cxBox: CX, cyBox: CY + 390, hw: 48, hh: 12 }, // 270° 冬至
      { cxBox: CX, cyBox: CY + 12, hw: 64, hh: 30 }, // Sun origin + label
      { cxBox: 165, cyBox: 22, hw: 160, hh: 14 }, // Top-left note
      ...raw.map((n) => ({ cxBox: n.x, cyBox: n.y, hw: 12, hh: 12 })), // Planet discs
    ];

    // 2D AABB relaxation with strict SVG viewport clamping on every pass
    for (let pass = 0; pass < 120; pass += 1) {
      let moved = false;
      for (let i = 0; i < raw.length; i += 1) {
        for (let j = i + 1; j < raw.length; j += 1) {
          const a = raw[i]!;
          const b = raw[j]!;
          const dx = b.cxBox - a.cxBox;
          const dy = b.cyBox - a.cyBox;
          const ox = a.hw + b.hw - Math.abs(dx);
          const oy = a.hh + b.hh - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            moved = true;
            if (oy <= ox * 1.4) {
              const signY = dy === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dy);
              const push = oy * 0.56 + 0.4;
              a.cyBox -= signY * push;
              b.cyBox += signY * push;
            } else {
              const signX = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx);
              const push = ox * 0.56 + 0.4;
              a.cxBox -= signX * push;
              b.cxBox += signX * push;
            }
          }
        }

        const a = raw[i]!;
        for (const obs of staticObstacles) {
          const dx = a.cxBox - obs.cxBox;
          const dy = a.cyBox - obs.cyBox;
          const ox = a.hw + obs.hw - Math.abs(dx);
          const oy = a.hh + obs.hh - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            moved = true;
            if (ox < oy * 1.6) {
              const signX = dx === 0 ? (a.cxBox <= obs.cxBox ? -1 : 1) : Math.sign(dx);
              a.cxBox += signX * (ox + 1.5);
            } else {
              const signY = dy === 0 ? (a.cyBox >= CY ? 1 : -1) : Math.sign(dy);
              a.cyBox += signY * (oy + 1.5);
            }
          }
        }

        // Strict SVG boundary clamp (zero edge clipping at any viewport width)
        a.cxBox = Math.max(VIEW_MIN_X + a.hw, Math.min(VIEW_MAX_X - a.hw, a.cxBox));
        a.cyBox = Math.max(VIEW_MIN_Y + a.hh, Math.min(VIEW_MAX_Y - a.hh, a.cyBox));
      }
      if (!moved) break;
    }

    return raw.map((item) => ({
      ...item,
      lx: item.cxBox,
      ly: item.cyBox,
    }));
  }, [ephemeris.heliocentric]);

  const earthNode = nodes.find((n) => n.body === 'Earth');
  const moonPos = ephemeris.heliocentric.Moon;
  const sunGeoLon = ephemeris.geocentric.Sun.apparentEclipticLongitudeDeg;

  const moonRad = helioAngleRad(ephemeris.geocentric.Moon.apparentEclipticLongitudeDeg);
  const moonX = earthNode ? earthNode.x + 17 * Math.cos(moonRad) : CX;
  const moonY = earthNode ? earthNode.y + 17 * Math.sin(moonRad) : CY;

  return (
    <svg
      className="compass-svg-stage"
      viewBox="0 0 820 820"
      role="img"
      aria-label="太阳系上帝视角日心坐标星轨图"
    >
      <defs>
        <radialGradient id="sunCoreGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f3d48c" stopOpacity="1" />
          <stop offset="52%" stopColor="#d4a656" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#c9a66b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer Ecliptic Reference Frame */}
      <circle cx={CX} cy={CY} r={368} fill="none" stroke="rgba(201,166,107,0.34)" strokeWidth="1.2" />
      <circle cx={CX} cy={CY} r={358} fill="none" stroke="rgba(236,229,213,0.1)" strokeWidth="0.8" />

      {/* Ecliptic 0° / 90° / 180° / 270° Vernal Equinox Coordinate Axes */}
      {[
        { deg: 0, label: '0° 春分 (♈)' },
        { deg: 90, label: '90° 夏至' },
        { deg: 180, label: '180° 秋分' },
        { deg: 270, label: '270° 冬至' },
      ].map((axis) => {
        const rad = helioAngleRad(axis.deg);
        const x1 = CX + 34 * Math.cos(rad);
        const y1 = CY + 34 * Math.sin(rad);
        const x2 = CX + 368 * Math.cos(rad);
        const y2 = CY + 368 * Math.sin(rad);
        const tx =
          axis.deg === 0
            ? CX + 332
            : axis.deg === 180
              ? CX - 332
              : CX + 390 * Math.cos(rad);
        const ty =
          axis.deg === 0 || axis.deg === 180
            ? CY - 13
            : CY + 390 * Math.sin(rad);
        return (
          <g key={axis.deg}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="rgba(114, 161, 201, 0.22)"
              strokeDasharray="3 5"
              strokeWidth="1"
            />
            <text
              x={tx}
              y={ty}
              fill="rgba(171, 164, 149, 0.85)"
              fontSize="10"
              fontFamily="var(--font-mono)"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {axis.label}
            </text>
          </g>
        );
      })}

      {/* Degree Ticks Every 15° */}
      {Array.from({ length: 24 }, (_, idx) => idx * 15).map((deg) => {
        const rad = helioAngleRad(deg);
        const inner = deg % 30 === 0 ? 358 : 362;
        return (
          <line
            key={deg}
            x1={CX + inner * Math.cos(rad)}
            y1={CY + inner * Math.sin(rad)}
            x2={CX + 368 * Math.cos(rad)}
            y2={CY + 368 * Math.sin(rad)}
            stroke={deg % 90 === 0 ? 'rgba(201,166,107,0.65)' : 'rgba(236,229,213,0.22)'}
            strokeWidth={deg % 90 === 0 ? 1.4 : 0.8}
          />
        );
      })}

      {/* Logarithmic AU Reference Rings */}
      {AU_RINGS.map((au) => {
        const r = auToRadius(au);
        const isOuter = au > 12;
        return (
          <g key={au}>
            <circle
              cx={CX}
              cy={CY}
              r={r}
              fill="none"
              stroke={isOuter ? 'rgba(130, 154, 178, 0.22)' : 'rgba(201, 166, 107, 0.16)'}
              strokeDasharray={isOuter ? '4 5' : 'none'}
              strokeWidth="0.9"
            />
            <text
              x={CX + 6}
              y={CY - r + 10}
              fill="rgba(118, 113, 102, 0.82)"
              fontSize="9"
              fontFamily="var(--font-mono)"
            >
              {au} AU
            </text>
          </g>
        );
      })}

      {/* Earth -> Sun Geocentric Line of Sight */}
      {earthNode && (
        <line
          x1={earthNode.x}
          y1={earthNode.y}
          x2={CX}
          y2={CY}
          stroke="rgba(229, 190, 115, 0.34)"
          strokeDasharray="2 3"
          strokeWidth="1.1"
        />
      )}

      {/* Sun at Heliocentric Origin (0, 0, 0) */}
      <g onClick={() => onSelectBody('Sun')} style={{ cursor: 'pointer' }}>
        <circle cx={CX} cy={CY} r={24} fill="url(#sunCoreGlow)" />
        <circle cx={CX} cy={CY} r={9.5} fill="#e8c37a" stroke="#fff4d6" strokeWidth="1.2" />
        <text
          x={CX}
          y={CY + 24}
          fill="#ece5d5"
          fontSize="10"
          fontFamily="var(--font-mono)"
          textAnchor="middle"
          dominantBaseline="middle"
        >
          ☉ 太阳原点 (0,0,0)
        </text>
      </g>

      {/* Moon Satellite Indicator Around Earth */}
      {earthNode && (
        <g onClick={() => onSelectBody('Moon')} style={{ cursor: 'pointer' }}>
          <circle
            cx={earthNode.x}
            cy={earthNode.y}
            r={17}
            fill="none"
            stroke="rgba(220,226,234,0.28)"
            strokeDasharray="2 2"
            strokeWidth="0.9"
          />
          <circle cx={moonX} cy={moonY} r={3.2} fill="#dce2ea" />
          <title>{`月球（日心距离 ${moonPos.distanceAu.toFixed(4)} AU · 黄经 ${moonPos.longitudeDeg.toFixed(2)}°）`}</title>
        </g>
      )}

      {/* Solar System Planets (Heliocentric True Ecliptic of Date) */}
      {nodes.map((node) => {
        const meta = BODY_DISPLAY_META[node.body];
        const isSelected = selectedBody === node.body;
        const dotR = node.body === 'Jupiter' ? 7 : node.body === 'Saturn' ? 6.5 : node.body === 'Earth' ? 5.5 : 4.8;

        return (
          <g
            key={node.body}
            onClick={() => onSelectBody(node.body)}
            style={{ cursor: 'pointer' }}
          >
            {/* Subtle Leader Line Connecting Planet Disc to Clamped 2D Label */}
            <line
              x1={node.x}
              y1={node.y}
              x2={node.lx}
              y2={node.ly}
              stroke={meta.color}
              strokeOpacity="0.32"
              strokeDasharray="2 2"
              strokeWidth="0.8"
            />
            {isSelected && (
              <circle
                cx={node.x}
                cy={node.y}
                r={dotR + 6}
                fill="none"
                stroke="#e5be73"
                strokeWidth="1.4"
                strokeDasharray="3 2"
              />
            )}
            {node.body === 'Saturn' && (
              <ellipse
                cx={node.x}
                cy={node.y}
                rx={12}
                ry={4.5}
                transform={`rotate(-22 ${node.x} ${node.y})`}
                fill="none"
                stroke="rgba(207,169,104,0.75)"
                strokeWidth="1.2"
              />
            )}
            <circle
              cx={node.x}
              cy={node.y}
              r={dotR}
              fill={meta.isOuterEraOnly ? '#0d1015' : meta.color}
              stroke={meta.color}
              strokeWidth={meta.isOuterEraOnly ? 1.8 : 1.1}
              strokeDasharray={meta.isOuterEraOnly ? '2 1.5' : undefined}
            />
            <text
              x={node.lx}
              y={node.ly - 6.8}
              fill={isSelected ? '#f5e8cc' : meta.color}
              fontSize="10"
              fontWeight={isSelected ? 600 : 500}
              fontFamily="var(--font-sans)"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {node.labelTitle}
            </text>
            <text
              x={node.lx}
              y={node.ly + 7.2}
              fill="rgba(171,164,149,0.82)"
              fontSize="8.4"
              fontFamily="var(--font-mono)"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {node.labelSub}
            </text>
          </g>
        );
      })}

      {/* Top-Left Subtle Geocentric Sun Longitude Note */}
      <text
        x={18}
        y={22}
        fill="rgba(114, 161, 201, 0.85)"
        fontSize="9.8"
        fontFamily="var(--font-mono)"
        textAnchor="start"
        dominantBaseline="middle"
      >
        对数径向缩放 · 地心视太阳黄经 {sunGeoLon.toFixed(2)}°
      </text>
    </svg>
  );
};
