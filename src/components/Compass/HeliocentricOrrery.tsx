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
  const minR = 54;
  const maxR = 342;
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
      const anchor: 'start' | 'end' = Math.cos(rad) >= -0.1 ? 'start' : 'end';
      const labelTitle = `${meta.glyph} ${meta.westernCn}${!meta.isOuterEraOnly && body !== 'Earth' ? `·${meta.easternName}` : ''}`;
      const labelSub = `${pos.longitudeDeg.toFixed(1)}° · ${pos.distanceAu.toFixed(2)}AU`;
      const estW = Math.max(labelTitle.length * 10, labelSub.length * 6.5) + 8;
      const lx = x + (anchor === 'start' ? 12 : -12);
      const ly = y;
      return {
        body,
        pos,
        r,
        rad,
        x,
        y,
        lx,
        ly,
        cxBox: anchor === 'start' ? lx + estW / 2 : lx - estW / 2,
        cyBox: ly + 4,
        hw: estW / 2,
        hh: 14,
        anchor,
      };
    });

    // Fixed static obstacles: AU labels (along vertical top axis) + 4 cardinal axis labels
    const staticObstacles = [
      ...AU_RINGS.map((au) => {
        const rr = auToRadius(au);
        return { cxBox: CX + 22, cyBox: CY - rr + 8, hw: 24, hh: 9 };
      }),
      { cxBox: CX + 388, cyBox: CY, hw: 58, hh: 12 },
      { cxBox: CX - 388, cyBox: CY, hw: 58, hh: 12 },
      { cxBox: CX, cyBox: CY - 392, hw: 54, hh: 12 },
      { cxBox: CX, cyBox: CY + 392, hw: 54, hh: 12 },
      { cxBox: CX, cyBox: CY + 12, hw: 58, hh: 26 },
    ];

    // 2D AABB relaxation so close heliocentric alignments and AU/axis labels never overlap
    for (let pass = 0; pass < 50; pass += 1) {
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
            const signY = dy === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dy);
            const push = oy * 0.55;
            a.ly -= signY * push;
            a.cyBox -= signY * push;
            b.ly += signY * push;
            b.cyBox += signY * push;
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
            const signY = dy === 0 ? 1 : Math.sign(dy);
            const push = oy + 1.2;
            a.ly += signY * push;
            a.cyBox += signY * push;
          }
        }
      }
      if (!moved) break;
    }

    return raw;
  }, [ephemeris.heliocentric]);

  const earthNode = nodes.find((n) => n.body === 'Earth');
  const moonPos = ephemeris.heliocentric.Moon;
  const sunGeoLon = ephemeris.geocentric.Sun.apparentEclipticLongitudeDeg;

  // Moon visual offset around Earth preserving geocentric Moon angle relative to Earth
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
      <circle cx={CX} cy={CY} r={374} fill="none" stroke="rgba(201,166,107,0.34)" strokeWidth="1.2" />
      <circle cx={CX} cy={CY} r={364} fill="none" stroke="rgba(236,229,213,0.1)" strokeWidth="0.8" />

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
        const x2 = CX + 374 * Math.cos(rad);
        const y2 = CY + 374 * Math.sin(rad);
        const tx =
          axis.deg === 0
            ? CX + 346
            : axis.deg === 180
              ? CX - 346
              : CX + 392 * Math.cos(rad);
        const ty =
          axis.deg === 0 || axis.deg === 180
            ? CY - 12
            : CY + 392 * Math.sin(rad);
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
              fontSize="10.5"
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
        const inner = deg % 30 === 0 ? 364 : 368;
        return (
          <line
            key={deg}
            x1={CX + inner * Math.cos(rad)}
            y1={CY + inner * Math.sin(rad)}
            x2={CX + 374 * Math.cos(rad)}
            y2={CY + 374 * Math.sin(rad)}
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
              x={CX + 5}
              y={CY - r + 11}
              fill="rgba(118, 113, 102, 0.82)"
              fontSize="9.5"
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
        <circle cx={CX} cy={CY} r={26} fill="url(#sunCoreGlow)" />
        <circle cx={CX} cy={CY} r={10} fill="#e8c37a" stroke="#fff4d6" strokeWidth="1.2" />
        <text
          x={CX}
          y={CY + 24}
          fill="#ece5d5"
          fontSize="10.5"
          fontFamily="var(--font-mono)"
          textAnchor="middle"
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
              y={node.ly - 2}
              fill={isSelected ? '#f5e8cc' : meta.color}
              fontSize="11"
              fontWeight={isSelected ? 600 : 500}
              fontFamily="var(--font-sans)"
              textAnchor={node.anchor}
            >
              {meta.glyph} {meta.westernCn}
              {!meta.isOuterEraOnly && node.body !== 'Earth' ? `·${meta.easternName}` : ''}
            </text>
            <text
              x={node.lx}
              y={node.ly + 11}
              fill="rgba(171,164,149,0.78)"
              fontSize="9.5"
              fontFamily="var(--font-mono)"
              textAnchor={node.anchor}
            >
              {node.pos.longitudeDeg.toFixed(1)}° · {node.pos.distanceAu.toFixed(2)}AU
            </text>
          </g>
        );
      })}

      {/* Top-Left Subtle Geocentric Sun Longitude Note (Zero Overlap with 270° Axis) */}
      <text
        x={18}
        y={22}
        fill="rgba(114, 161, 201, 0.85)"
        fontSize="10"
        fontFamily="var(--font-mono)"
        textAnchor="start"
      >
        对数径向缩放 · 地心视太阳黄经 {sunGeoLon.toFixed(2)}°
      </text>
    </svg>
  );
};
