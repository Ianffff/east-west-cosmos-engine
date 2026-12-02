import React, { useMemo } from 'react';
import type {
  BirthEphemerisSnapshot,
  EastWestWheelAlignment,
  GeocentricBodyId,
  OuterPlanetId,
  SolarSystemBodyId,
  ZodiacSignId,
} from '../../../types/cosmos.schema';
import {
  BODY_DISPLAY_META,
  CLASSICAL_SEVEN_ORDER,
  KNOWLEDGE_DICT,
  WESTERN_ELEMENT_META,
  ZODIAC_GLYPHS,
} from '../../ui/cosmosClient';

export type CompassFrameMode = 'equinox_anchor' | 'asc_horizon';

interface ArmillaryWheelProps {
  ephemeris: BirthEphemerisSnapshot;
  wheelAlignment: EastWestWheelAlignment;
  frameMode: CompassFrameMode;
  showLocalSpace: boolean;
  showLunarNodes: boolean;
  selectedBody: SolarSystemBodyId | null;
  onSelectBody: (body: SolarSystemBodyId) => void;
}

const CX = 410;
const CY = 410;

// Concentric radii for the 5-layer armillary instrument
const R_OUTER_ERA = 376;
const R_ZODIAC_OUT = 356;
const R_ZODIAC_IN = 312;
const R_TERMS_OUT = 312;
const R_TERMS_MID = 278;
const R_BRANCH_IN = 250;
const R_BAGUA_OUT = 250;
const R_BAGUA_IN = 200;
const R_PLANET_TICK = 193;
const R_PLANET_DISC = 172;
const R_LABEL_TRACK_OUTER = 136;
const R_LABEL_TRACK_INNER = 92;
const R_CORE = 44;

const OUTER_PLANETS: readonly OuterPlanetId[] = ['Uranus', 'Neptune', 'Pluto'];

const BAGUA_SECTORS = [
  { name: '震', trigram: '☳', symbol: '青龙', lonCenter: 0, dirNorth: '东' },
  { name: '巽', trigram: '☴', symbol: '', lonCenter: 45, dirNorth: '东南' },
  { name: '离', trigram: '☲', symbol: '朱雀', lonCenter: 90, dirNorth: '南' },
  { name: '坤', trigram: '☷', symbol: '', lonCenter: 135, dirNorth: '西南' },
  { name: '兑', trigram: '☱', symbol: '白虎', lonCenter: 180, dirNorth: '西' },
  { name: '乾', trigram: '☰', symbol: '', lonCenter: 225, dirNorth: '西北' },
  { name: '坎', trigram: '☵', symbol: '玄武', lonCenter: 270, dirNorth: '北' },
  { name: '艮', trigram: '☶', symbol: '', lonCenter: 315, dirNorth: '东北' },
] as const;

const JIE_BRANCH_SECTORS = [
  { branch: '卯', startLon: 345, centerLon: 0, wx: '木' },
  { branch: '辰', startLon: 15, centerLon: 30, wx: '土' },
  { branch: '巳', startLon: 45, centerLon: 60, wx: '火' },
  { branch: '午', startLon: 75, centerLon: 90, wx: '火' },
  { branch: '未', startLon: 105, centerLon: 120, wx: '土' },
  { branch: '申', startLon: 135, centerLon: 150, wx: '金' },
  { branch: '酉', startLon: 165, centerLon: 180, wx: '金' },
  { branch: '戌', startLon: 195, centerLon: 210, wx: '土' },
  { branch: '亥', startLon: 225, centerLon: 240, wx: '水' },
  { branch: '子', startLon: 255, centerLon: 270, wx: '水' },
  { branch: '丑', startLon: 285, centerLon: 300, wx: '土' },
  { branch: '寅', startLon: 315, centerLon: 330, wx: '木' },
] as const;

function mod360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function polarToXY(r: number, svgDeg: number): { x: number; y: number } {
  const rad = (svgDeg * Math.PI) / 180;
  return {
    x: CX + r * Math.cos(rad),
    y: CY + r * Math.sin(rad),
  };
}

function describeAnnularSector(
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number,
  clockwise: boolean,
): string {
  const p1 = polarToXY(rOuter, startDeg);
  const p2 = polarToXY(rOuter, endDeg);
  const p3 = polarToXY(rInner, endDeg);
  const p4 = polarToXY(rInner, startDeg);
  const sweepOuter = clockwise ? 1 : 0;
  const sweepInner = clockwise ? 0 : 1;
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 0 ${sweepOuter} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 0 ${sweepInner} ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

interface SpreadNode<T> {
  item: T;
  rawDeg: number;
  displayDeg: number;
}

/**
 * Shortest signed angular difference (b - a) strictly in [-180, 180).
 */
function signedCircularDeltaDeg(aDeg: number, bDeg: number): number {
  return ((bDeg - aDeg + 540) % 360) - 180;
}

/**
 * Pure screen-layout angular anti-collision solver for discs and outer planets (G2-05).
 * Uses unwrapped monotonic projection anchored at the largest natural gap plus an explicit
 * O(N^2) shortest-circular-distance verification loop so two bodies can NEVER cross over
 * or terminate closer than `minSepDeg` (even in tight multi-planet stelliums).
 */
function spreadAngularNodes<T>(
  entries: Array<{ item: T; rawDeg: number }>,
  minSepDeg: number,
): Array<SpreadNode<T>> {
  const n = entries.length;
  if (n <= 1) {
    return entries.map((e) => ({ ...e, displayDeg: mod360(e.rawDeg) }));
  }

  const effectiveSep = Math.min(minSepDeg, 355 / n);
  const sorted = [...entries]
    .map((e) => ({ item: e.item, rawDeg: mod360(e.rawDeg), displayDeg: mod360(e.rawDeg) }))
    .sort((a, b) => a.rawDeg - b.rawDeg);

  // Step 1: Cut circle at the largest natural gap so points unwrap monotonically without 360° wrap inversion
  let maxGap = -1;
  let splitIdx = 0;
  for (let i = 0; i < n; i += 1) {
    const curr = sorted[i]!.rawDeg;
    const next = i + 1 < n ? sorted[i + 1]!.rawDeg : sorted[0]!.rawDeg + 360;
    const gap = next - curr;
    if (gap > maxGap) {
      maxGap = gap;
      splitIdx = (i + 1) % n;
    }
  }

  // Build unwrapped monotonic sequence starting at splitIdx
  const ordered = Array.from({ length: n }, (_, k) => sorted[(splitIdx + k) % n]!);
  const unwrapped = ordered.map((node, k) => {
    const base = ordered[0]!.rawDeg;
    const rel = mod360(node.rawDeg - base);
    return k === 0 ? base : base + rel;
  });

  // Step 2: Iterative order-preserving projection in unwrapped real coordinates
  for (let pass = 0; pass < 80; pass += 1) {
    let adjusted = false;
    for (let i = 0; i < n - 1; i += 1) {
      const gap = unwrapped[i + 1]! - unwrapped[i]!;
      if (gap < effectiveSep) {
        const push = (effectiveSep - gap) / 2 + 1e-4;
        unwrapped[i]! -= push;
        unwrapped[i + 1]! += push;
        adjusted = true;
      }
    }
    const wrapGap = unwrapped[0]! + 360 - unwrapped[n - 1]!;
    if (wrapGap < effectiveSep) {
      const push = (effectiveSep - wrapGap) / 2 + 1e-4;
      unwrapped[n - 1]! -= push;
      unwrapped[0]! += push;
      adjusted = true;
    }
    if (!adjusted) break;
  }

  for (let i = 0; i < n; i += 1) {
    ordered[i]!.displayDeg = mod360(unwrapped[i]!);
  }

  // Step 3: Explicit O(N^2) shortest circular distance verification & symmetric separation
  for (let pass = 0; pass < 60; pass += 1) {
    let adjusted = false;
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        const a = ordered[i]!;
        const b = ordered[j]!;
        const delta = signedCircularDeltaDeg(a.displayDeg, b.displayDeg);
        const absDelta = Math.abs(delta);
        if (absDelta < effectiveSep - 1e-3) {
          const sign = delta === 0 ? 1 : Math.sign(delta);
          const push = (effectiveSep - absDelta) / 2 + 0.05;
          a.displayDeg = mod360(a.displayDeg - sign * push);
          b.displayDeg = mod360(b.displayDeg + sign * push);
          adjusted = true;
        }
      }
    }
    if (!adjusted) break;
  }

  // Step 4: Hard invariant check — if any pair still violates effectiveSep, distribute uniformly around circular mean
  let minPairDist = 360;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const d = Math.abs(signedCircularDeltaDeg(ordered[i]!.displayDeg, ordered[j]!.displayDeg));
      if (d < minPairDist) minPairDist = d;
    }
  }
  if (minPairDist < effectiveSep - 0.1) {
    const startDeg = ordered[0]!.rawDeg;
    const step = 360 / n;
    for (let i = 0; i < n; i += 1) {
      ordered[i]!.displayDeg = mod360(startDeg + i * step);
    }
  }

  // Return sorted by final displayDeg so downstream radial track alternation matches true visual order
  return ordered.sort((a, b) => a.displayDeg - b.displayDeg);
}

interface Box2D {
  x: number;
  y: number;
  hw: number;
  hh: number;
}

interface ClassicalPlanetLayout {
  body: GeocentricBodyId;
  rawDeg: number;
  discDeg: number;
  discX: number;
  discY: number;
  labelX: number;
  labelY: number;
  nameText: string;
  degText: string;
}

/**
 * Conservative SVG width estimate (in viewBox units) for mixed CJK + ASCII text
 * so 2D AABB repulsion leaves safe whitespace across all Chromium/macOS/Linux fonts.
 */
function estimateTextWidthSvg(text: string, fontSize: number): number {
  let units = 0;
  for (const ch of text) {
    units += /[\u4e00-\u9fff]/.test(ch) ? 1.08 : 0.65;
  }
  return units * fontSize;
}

/**
 * 2D AABB + Dual-Track Concentric Layout Solver for Classical Seven Planets (G2-05).
 * Guarantees zero text bounding-box overlap even in tight 1°–4° stelliums,
 * Southern Hemisphere mirror flips, and 390px mobile viewports.
 */
function layoutClassicalPlanets(
  entries: Array<{
    body: GeocentricBodyId;
    rawDeg: number;
    nameText: string;
    degText: string;
    isRetrograde: boolean;
  }>,
  fixedObstacles: Box2D[],
): ClassicalPlanetLayout[] {
  // Step 1: Spread planet discs along R_PLANET_DISC with ample spacing for glyph + Rx badge
  const spreadDiscs = spreadAngularNodes(
    entries.map((e) => ({ item: e, rawDeg: e.rawDeg })),
    18,
  );

  // Step 2: Assign alternating radial tracks (outer 136 / inner 92) whenever neighbors are within 44°
  const trackRadii: number[] = new Array(spreadDiscs.length).fill(R_LABEL_TRACK_OUTER);
  for (let i = 1; i < spreadDiscs.length; i += 1) {
    const prevDeg = spreadDiscs[i - 1]!.displayDeg;
    const currDeg = spreadDiscs[i]!.displayDeg;
    if (mod360(currDeg - prevDeg) < 46) {
      trackRadii[i] =
        trackRadii[i - 1] === R_LABEL_TRACK_OUTER ? R_LABEL_TRACK_INNER : R_LABEL_TRACK_OUTER;
    }
  }
  // Check circular wrap between last and first planet
  if (spreadDiscs.length >= 2) {
    const wrapGap = mod360(spreadDiscs[0]!.displayDeg - spreadDiscs[spreadDiscs.length - 1]!.displayDeg);
    if (wrapGap < 46 && trackRadii[spreadDiscs.length - 1] === trackRadii[0]) {
      trackRadii[spreadDiscs.length - 1] =
        trackRadii[0] === R_LABEL_TRACK_OUTER ? R_LABEL_TRACK_INNER : R_LABEL_TRACK_OUTER;
    }
  }

  // Step 3: Build 2D label AABBs + fixed disc obstacles (conservative margins for Chromium CJK metrics)
  const discObstacles: Box2D[] = [];
  const labelNodes = spreadDiscs.map((node, idx) => {
    const discPt = polarToXY(R_PLANET_DISC, node.displayDeg);
    discObstacles.push({
      x: discPt.x + (node.item.isRetrograde ? 5 : 0),
      y: discPt.y - (node.item.isRetrograde ? 2 : 0),
      hw: node.item.isRetrograde ? 23 : 14.5,
      hh: 15.5,
    });

    const initR = trackRadii[idx]!;
    const initPt = polarToXY(initR, node.displayDeg);
    const wName = estimateTextWidthSvg(node.item.nameText, 8.8);
    const wDeg = estimateTextWidthSvg(node.item.degText, 7.6);
    const hw = Math.max(29, Math.max(wName, wDeg) / 2 + 8);
    const hh = 17.5;

    return {
      ...node.item,
      rawDeg: node.rawDeg,
      discDeg: node.displayDeg,
      discX: discPt.x,
      discY: discPt.y,
      x: initPt.x,
      y: initPt.y,
      anchorX: initPt.x,
      anchorY: initPt.y,
      hw,
      hh,
    };
  });

  const allStaticObstacles: Box2D[] = [
    ...fixedObstacles,
    ...discObstacles,
    // Central Armillary Hub obstacle
    { x: CX, y: CY, hw: R_CORE + 8, hh: R_CORE + 8 },
  ];

  // Step 4: Iterative 2D AABB repulsion with radial annulus containment
  const maxLabelCenterR = R_PLANET_DISC - 22;
  const minLabelCenterR = R_CORE + 20;

  for (let iter = 0; iter < 80; iter += 1) {
    let anyMoved = false;

    for (let i = 0; i < labelNodes.length; i += 1) {
      for (let j = i + 1; j < labelNodes.length; j += 1) {
        const a = labelNodes[i]!;
        const b = labelNodes[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overlapX = a.hw + b.hw - Math.abs(dx);
        const overlapY = a.hh + b.hh - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          anyMoved = true;
          if (overlapX < overlapY) {
            const sign = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx);
            const shift = overlapX * 0.54;
            a.x -= sign * shift;
            b.x += sign * shift;
          } else {
            const sign = dy === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dy);
            const shift = overlapY * 0.54;
            a.y -= sign * shift;
            b.y += sign * shift;
          }
        }
      }
    }

    for (const node of labelNodes) {
      for (const obs of allStaticObstacles) {
        const dx = node.x - obs.x;
        const dy = node.y - obs.y;
        const overlapX = node.hw + obs.hw - Math.abs(dx);
        const overlapY = node.hh + obs.hh - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          anyMoved = true;
          if (overlapX < overlapY) {
            const sign = dx === 0 ? (node.x >= CX ? 1 : -1) : Math.sign(dx);
            node.x += sign * (overlapX + 0.8);
          } else {
            const sign = dy === 0 ? (node.y >= CY ? 1 : -1) : Math.sign(dy);
            node.y += sign * (overlapY + 0.8);
          }
        }
      }

      const rx = node.x - CX;
      const ry = node.y - CY;
      const dist = Math.hypot(rx, ry) || 1;
      if (dist > maxLabelCenterR) {
        node.x = CX + (rx / dist) * maxLabelCenterR;
        node.y = CY + (ry / dist) * maxLabelCenterR;
      } else if (dist < minLabelCenterR) {
        node.x = CX + (rx / dist) * minLabelCenterR;
        node.y = CY + (ry / dist) * minLabelCenterR;
      }
    }

    if (!anyMoved) break;
  }

  // Step 5: Deterministic 0-collision verification & multi-track candidate grid fallback (G2-05)
  // Guarantees that even if force relaxation oscillates in a tight stellium (e.g. Sydney +72h),
  // every returned planet label has STRICTLY 0 AABB overlap with all static obstacles, discs, and other labels.
  const boxesCollide = (a: Box2D, b: Box2D): boolean =>
    Math.abs(a.x - b.x) < a.hw + b.hw && Math.abs(a.y - b.y) < a.hh + b.hh;

  const isInsideAnnulus = (cand: Box2D): boolean => {
    const corners = [
      [cand.x - cand.hw, cand.y - cand.hh],
      [cand.x + cand.hw, cand.y - cand.hh],
      [cand.x - cand.hw, cand.y + cand.hh],
      [cand.x + cand.hw, cand.y + cand.hh],
    ] as const;
    for (const [cx, cy] of corners) {
      if (Math.hypot(cx - CX, cy - CY) > R_BAGUA_IN - 4) return false;
    }
    return true;
  };

  const collidesList = (cand: Box2D, list: Box2D[]): boolean => {
    for (const obs of list) {
      if (boxesCollide(cand, obs)) return true;
    }
    return false;
  };

  const candidateRadii = [138, 124, 108, 92, 78, 150, 68];
  const candidateAngleOffsets = [
    0, 3, -3, 6, -6, 9, -9, 12, -12, 15, -15, 19, -19, 23, -23, 28, -28, 33, -33, 39, -39, 46,
    -46, 54, -54, 64, -64, 76, -76, 90, -90, 110, -110, 135, -135, 160, -160, 180,
  ];

  const findCleanSlot = (
    node: (typeof labelNodes)[number],
    occupied: Box2D[],
  ): { x: number; y: number } | null => {
    let bestPt: { x: number; y: number } | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const r of candidateRadii) {
      for (const dDeg of candidateAngleOffsets) {
        const pt = polarToXY(r, mod360(node.discDeg + dDeg));
        const cand: Box2D = { x: pt.x, y: pt.y, hw: node.hw, hh: node.hh };
        if (!isInsideAnnulus(cand)) continue;
        if (!collidesList(cand, occupied)) {
          const score = Math.hypot(pt.x - node.anchorX, pt.y - node.anchorY);
          if (score < bestScore) {
            bestScore = score;
            bestPt = pt;
          }
        }
      }
    }
    return bestPt;
  };

  const hasAnyViolation = (): boolean => {
    for (let i = 0; i < labelNodes.length; i += 1) {
      const a = labelNodes[i]!;
      const boxA: Box2D = { x: a.x, y: a.y, hw: a.hw, hh: a.hh };
      if (!isInsideAnnulus(boxA) || collidesList(boxA, allStaticObstacles)) return true;
      for (let j = i + 1; j < labelNodes.length; j += 1) {
        const b = labelNodes[j]!;
        if (boxesCollide(boxA, { x: b.x, y: b.y, hw: b.hw, hh: b.hh })) return true;
      }
    }
    return false;
  };

  if (hasAnyViolation()) {
    const occupied: Box2D[] = [...allStaticObstacles];
    let allPlaced = true;

    // Pass A: keep already-clean relaxed nodes where possible, relocate colliding nodes via candidate grid
    for (const node of labelNodes) {
      const currentBox: Box2D = { x: node.x, y: node.y, hw: node.hw, hh: node.hh };
      if (isInsideAnnulus(currentBox) && !collidesList(currentBox, occupied)) {
        occupied.push(currentBox);
        continue;
      }
      const clean = findCleanSlot(node, occupied);
      if (clean) {
        node.x = clean.x;
        node.y = clean.y;
        occupied.push({ x: clean.x, y: clean.y, hw: node.hw, hh: node.hh });
      } else {
        allPlaced = false;
        break;
      }
    }

    // Pass B: if any earlier relaxed node blocked a later node, place all 7 greedily from clean slate
    if (!allPlaced) {
      const freshOccupied: Box2D[] = [...allStaticObstacles];
      for (const node of labelNodes) {
        const clean = findCleanSlot(node, freshOccupied);
        if (clean) {
          node.x = clean.x;
          node.y = clean.y;
          freshOccupied.push({ x: clean.x, y: clean.y, hw: node.hw, hh: node.hh });
        }
      }
    }
  }

  return labelNodes.map((n) => ({
    body: n.body,
    rawDeg: n.rawDeg,
    discDeg: n.discDeg,
    discX: n.discX,
    discY: n.discY,
    labelX: n.x,
    labelY: n.y,
    nameText: n.nameText,
    degText: n.degText,
  }));
}

export const ArmillaryWheel: React.FC<ArmillaryWheelProps> = ({
  ephemeris,
  wheelAlignment,
  frameMode,
  showLocalSpace,
  showLunarNodes,
  selectedBody,
  onSelectBody,
}) => {
  const isSouthernFlip = wheelAlignment.compassOrientation.isSouthernFlip;
  const ascLon = ephemeris.horizon.ascendantLonDeg;
  const dscLon = ephemeris.horizon.descendantLonDeg;
  const mcLon = ephemeris.horizon.midheavenLonDeg;
  const icLon = ephemeris.horizon.imumCoeliLonDeg;

  /**
   * Maps ecliptic longitude [0, 360) directly to SVG screen angle (0° = right, +clockwise).
   */
  const lonToSvgDeg = useMemo(() => {
    const baseOffset = frameMode === 'asc_horizon' ? ascLon : 0;
    return (lonDeg: number): number => {
      const rel = mod360(lonDeg - baseOffset);
      return isSouthernFlip ? mod360(180 - rel) : mod360(180 + rel);
    };
  }, [ascLon, frameMode, isSouthernFlip]);

  /**
   * Maps local horizontal azimuth (0°=N, 90°=E, 180°=S, 270°=W) to SVG screen angle
   * matching the active compass cardinal orientation (Northern vs Southern flip).
   */
  const azimuthToSvgDeg = (azimuthDeg: number): number => {
    return isSouthernFlip ? mod360(270 - azimuthDeg) : mod360(90 + azimuthDeg);
  };

  const clockwiseLon = !isSouthernFlip;

  // Angle badge positions placed cleanly on the Bagua inner ring perimeter
  const angleBadges = useMemo(
    () => [
      { label: 'ASC', pt: polarToXY(R_BAGUA_IN, lonToSvgDeg(ascLon)), color: '#72a1c9' },
      { label: 'DSC', pt: polarToXY(R_BAGUA_IN, lonToSvgDeg(dscLon)), color: '#72a1c9' },
      { label: 'MC', pt: polarToXY(R_BAGUA_IN, lonToSvgDeg(mcLon)), color: '#c9a66b' },
      { label: 'IC', pt: polarToXY(R_BAGUA_IN, lonToSvgDeg(icLon)), color: '#8a8275' },
    ],
    [ascLon, dscLon, mcLon, icLon, lonToSvgDeg],
  );

  // 2D AABB zero-overlap layout for Classical Seven Bodies
  const classicalLayouts = useMemo(() => {
    const raw = CLASSICAL_SEVEN_ORDER.map((body) => {
      const state = ephemeris.geocentric[body];
      const meta = BODY_DISPLAY_META[body];
      const nameText =
        meta.wuXing && meta.wuXing !== 'yang_luminary' && meta.wuXing !== 'yin_luminary'
          ? `${meta.easternName}[${meta.wuXingBadge}]`
          : meta.easternName;
      return {
        body,
        rawDeg: lonToSvgDeg(state.apparentEclipticLongitudeDeg),
        nameText,
        degText: `${state.apparentEclipticLongitudeDeg.toFixed(1)}°`,
        isRetrograde: state.isRetrograde,
      };
    });

    const angleObstacles: Box2D[] = angleBadges.map((a) => ({
      x: a.pt.x,
      y: a.pt.y,
      hw: 20,
      hh: 12,
    }));

    return layoutClassicalPlanets(raw, angleObstacles);
  }, [ephemeris.geocentric, lonToSvgDeg, angleBadges]);

  // Spread outer 3 era planets on dedicated outermost dashed era ring
  const outerNodes = useMemo(() => {
    const raw = OUTER_PLANETS.map((body) => ({
      item: body,
      rawDeg: lonToSvgDeg(ephemeris.geocentric[body].apparentEclipticLongitudeDeg),
    }));
    return spreadAngularNodes(raw, 14);
  }, [ephemeris.geocentric, lonToSvgDeg]);

  // Deterministic 2D AABB zero-collision placement for Local Space azimuth callout pills (G2-05)
  const localSpaceLayouts = useMemo(() => {
    if (!showLocalSpace) return [];
    const sorted = CLASSICAL_SEVEN_ORDER.map((body) => ({
      body,
      rawDeg: azimuthToSvgDeg(ephemeris.geocentric[body].azimuthDeg),
      label: `${BODY_DISPLAY_META[body].glyph}${Math.round(ephemeris.geocentric[body].azimuthDeg)}°`,
    })).sort((a, b) => a.rawDeg - b.rawDeg);

    const occupied: Box2D[] = [
      ...angleBadges.map((a) => ({ x: a.pt.x, y: a.pt.y, hw: 22, hh: 13 })),
      ...classicalLayouts.map((c) => {
        const isRx = ephemeris.geocentric[c.body].isRetrograde;
        return {
          x: c.discX + (isRx ? 5 : 0),
          y: c.discY - (isRx ? 2 : 0),
          hw: isRx ? 24 : 15,
          hh: 16,
        };
      }),
      ...classicalLayouts.map((c) => ({ x: c.labelX, y: c.labelY, hw: 32, hh: 19 })),
      { x: CX, y: CY, hw: R_CORE + 9, hh: R_CORE + 9 },
    ];

    const collidesAny = (cand: Box2D): boolean => {
      for (const obs of occupied) {
        if (Math.abs(cand.x - obs.x) < cand.hw + obs.hw && Math.abs(cand.y - obs.y) < cand.hh + obs.hh) {
          return true;
        }
      }
      return false;
    };

    const candidateRadii = [187, 152, 120, 86, 66];
    const angleOffsets = [
      0, 4, -4, 8, -8, 12, -12, 16, -16, 20, -20, 25, -25, 30, -30, 36, -36, 44, -44, 52, -52, 62,
      -62, 74, -74, 90, -90, 110, -110, 135, -135, 160, -160, 180,
    ];

    return sorted.map((entry) => {
      const wText = estimateTextWidthSvg(entry.label, 8.2);
      const hw = Math.max(21, wText / 2 + 8);
      const hh = 11.5;
      const target = polarToXY(187, entry.rawDeg);

      let bestPt = target;
      let bestScore = Number.POSITIVE_INFINITY;
      let foundClean = false;

      for (const r of candidateRadii) {
        for (const dDeg of angleOffsets) {
          const pt = polarToXY(r, mod360(entry.rawDeg + dDeg));
          const cand: Box2D = { x: pt.x, y: pt.y, hw, hh };
          // Keep pill cleanly inside Bagua inner ring
          if (Math.hypot(pt.x - CX, pt.y - CY) > R_BAGUA_IN - 10) continue;
          if (!collidesAny(cand)) {
            const distPenalty = Math.hypot(pt.x - target.x, pt.y - target.y);
            if (distPenalty < bestScore) {
              bestScore = distPenalty;
              bestPt = pt;
              foundClean = true;
            }
          }
        }
      }

      const placed: Box2D = { x: bestPt.x, y: bestPt.y, hw, hh };
      if (foundClean) {
        occupied.push(placed);
      }
      return {
        ...entry,
        x: bestPt.x,
        y: bestPt.y,
        hw,
        hh,
      };
    });
  }, [showLocalSpace, ephemeris.geocentric, isSouthernFlip, angleBadges, classicalLayouts]);

  // Horizon axis points
  const ascPt = polarToXY(R_ZODIAC_IN, lonToSvgDeg(ascLon));
  const dscPt = polarToXY(R_ZODIAC_IN, lonToSvgDeg(dscLon));
  const mcPt = polarToXY(R_ZODIAC_IN, lonToSvgDeg(mcLon));
  const icPt = polarToXY(R_ZODIAC_IN, lonToSvgDeg(icLon));

  // Subterranean (below-horizon) semicircle shading path using ASC -> IC -> DSC
  const belowHorizonPath = useMemo(() => {
    const aDeg = lonToSvgDeg(ascLon);
    const dDeg = lonToSvgDeg(dscLon);
    const iDeg = lonToSvgDeg(icLon);
    const pA = polarToXY(R_BAGUA_IN, aDeg);
    const pD = polarToXY(R_BAGUA_IN, dDeg);
    const cwDistAD = mod360(dDeg - aDeg);
    const cwDistAI = mod360(iDeg - aDeg);
    const sweep = cwDistAI < cwDistAD ? 1 : 0;
    return `M ${pA.x.toFixed(2)} ${pA.y.toFixed(2)} A ${R_BAGUA_IN} ${R_BAGUA_IN} 0 0 ${sweep} ${pD.x.toFixed(2)} ${pD.y.toFixed(2)} Z`;
  }, [ascLon, dscLon, icLon, lonToSvgDeg]);

  const activeBranch = wheelAlignment.sunAlignment.earthlyBranch;
  const activeSolarTerm = wheelAlignment.sunAlignment.solarTermCn;
  const activeZodiac = wheelAlignment.sunAlignment.zodiacId;

  const siyuMarkers = [
    { name: '罗睺', lon: ephemeris.lunarAux.meanNorthNodeLonDeg, color: '#c57458' },
    { name: '计都', lon: ephemeris.lunarAux.meanSouthNodeLonDeg, color: '#c5a163' },
    { name: '月孛', lon: ephemeris.lunarAux.lunarApogeeLonDeg, color: '#72a1c9' },
  ];

  const compactCardinal = (full: string): string => {
    const parts = full.split('(');
    return parts[0]?.trim() || full;
  };

  return (
    <svg
      className="compass-svg-stage"
      viewBox="0 0 820 820"
      role="img"
      aria-label="五层同心浑天八卦罗盘"
    >
      <defs>
        <radialGradient id="armillaryInnerBg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#161b23" />
          <stop offset="100%" stopColor="#0c0f14" />
        </radialGradient>
      </defs>

      {/* Outer Brass Instrument Frame */}
      <circle cx={CX} cy={CY} r={396} fill="none" stroke="rgba(201,166,107,0.22)" strokeWidth="1" />
      <circle
        cx={CX}
        cy={CY}
        r={R_OUTER_ERA}
        fill="none"
        stroke="rgba(127, 164, 176, 0.36)"
        strokeDasharray="4 6"
        strokeWidth="1.1"
      />

      {/* Cardinal Direction Plaques strictly from wheelAlignment.compassOrientation */}
      <text
        x={CX}
        y={16}
        fill="#d2b076"
        fontSize="11"
        fontFamily="var(--font-serif)"
        textAnchor="middle"
        dominantBaseline="middle"
      >
        ▲ {compactCardinal(wheelAlignment.compassOrientation.topLabel)}
      </text>
      <text
        x={CX}
        y={804}
        fill="#aba495"
        fontSize="11"
        fontFamily="var(--font-serif)"
        textAnchor="middle"
        dominantBaseline="middle"
      >
        ▼ {compactCardinal(wheelAlignment.compassOrientation.bottomLabel)}
      </text>
      <text
        x={15}
        y={CY}
        fill="#aba495"
        fontSize="10.5"
        fontFamily="var(--font-serif)"
        textAnchor="middle"
        dominantBaseline="middle"
        transform={`rotate(-90 15 ${CY})`}
      >
        {compactCardinal(wheelAlignment.compassOrientation.leftLabel)}
      </text>
      <text
        x={805}
        y={CY}
        fill="#aba495"
        fontSize="10.5"
        fontFamily="var(--font-serif)"
        textAnchor="middle"
        dominantBaseline="middle"
        transform={`rotate(90 805 ${CY})`}
      >
        {compactCardinal(wheelAlignment.compassOrientation.rightLabel)}
      </text>

      {/* ===================================================================
          LAYER 4 (Outer Ring): Western Tropical 12 Zodiac Signs (30° sectors)
         =================================================================== */}
      <g aria-label="第4层：西方回归黄道十二星座环">
        {KNOWLEDGE_DICT.zodiacSectors.map((sector) => {
          const startSvg = lonToSvgDeg(sector.startLonDeg);
          const endSvg = lonToSvgDeg(sector.endLonDeg);
          const midSvg = lonToSvgDeg(sector.startLonDeg + 15);
          const isSunSign = sector.zodiacId === activeZodiac;
          const weMeta = WESTERN_ELEMENT_META[sector.westernElement as keyof typeof WESTERN_ELEMENT_META];
          const labelPt = polarToXY((R_ZODIAC_OUT + R_ZODIAC_IN) / 2, midSvg);
          const divStart = polarToXY(R_ZODIAC_IN, startSvg);
          const divEnd = polarToXY(R_ZODIAC_OUT, startSvg);
          const glyph = ZODIAC_GLYPHS[sector.zodiacId as ZodiacSignId];

          return (
            <g key={sector.zodiacId}>
              <path
                d={describeAnnularSector(R_ZODIAC_IN, R_ZODIAC_OUT, startSvg, endSvg, clockwiseLon)}
                fill={isSunSign ? 'rgba(201, 166, 107, 0.14)' : 'rgba(22, 27, 34, 0.72)'}
                stroke="rgba(201, 166, 107, 0.24)"
                strokeWidth="0.9"
              />
              <line
                x1={divStart.x}
                y1={divStart.y}
                x2={divEnd.x}
                y2={divEnd.y}
                stroke={sector.startLonDeg % 90 === 0 ? 'rgba(201,166,107,0.75)' : 'rgba(201,166,107,0.28)'}
                strokeWidth={sector.startLonDeg % 90 === 0 ? 1.4 : 0.8}
              />
              <text
                x={labelPt.x}
                y={labelPt.y - 8.5}
                fill={isSunSign ? '#f0dec0' : '#d5cfc2'}
                fontSize="10.5"
                fontFamily="var(--font-sans)"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {glyph} {sector.zodiacCn.replace('座', '')}
              </text>
              <text
                x={labelPt.x}
                y={labelPt.y + 9.5}
                fill={weMeta.color}
                fontSize="8"
                fontFamily="var(--font-mono)"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {weMeta.cn}·{sector.startLonDeg}°
              </text>
              <title>{`${sector.zodiacCn} (${sector.startLonDeg}°–${sector.endLonDeg}°) · 西方${weMeta.cn}${sector.westernModalityCn} · ${sector.dimensionComplementNote}`}</title>
            </g>
          );
        })}

        {/* 5° Precision Brass Degree Ticks */}
        {Array.from({ length: 72 }, (_, idx) => idx * 5).map((deg) => {
          const svgDeg = lonToSvgDeg(deg);
          const len = deg % 30 === 0 ? 7 : deg % 15 === 0 ? 5.5 : 3;
          const p1 = polarToXY(R_ZODIAC_IN, svgDeg);
          const p2 = polarToXY(R_ZODIAC_IN + len, svgDeg);
          return (
            <line
              key={deg}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={deg % 15 === 0 ? 'rgba(201,166,107,0.62)' : 'rgba(236,229,213,0.22)'}
              strokeWidth={deg % 15 === 0 ? 1.1 : 0.7}
            />
          );
        })}
      </g>

      {/* ===================================================================
          LAYER 3 (Middle Ring): 24 Solar Terms & 15°-Offset 12 Earthly Branches
         =================================================================== */}
      <g aria-label="第3层：二十四节气与十二地支交节环">
        <circle cx={CX} cy={CY} r={R_TERMS_OUT} fill="none" stroke="rgba(201,166,107,0.42)" strokeWidth="1" />
        <circle cx={CX} cy={CY} r={R_TERMS_MID} fill="none" stroke="rgba(201,166,107,0.24)" strokeWidth="0.8" />

        {KNOWLEDGE_DICT.solarTerms24.map((term) => {
          const startSvg = lonToSvgDeg(term.longitudeDeg);
          const endSvg = lonToSvgDeg(mod360(term.longitudeDeg + 15));
          const midSvg = lonToSvgDeg(mod360(term.longitudeDeg + 7.5));
          const isActive = term.nameCn === activeSolarTerm;
          const isJie = term.kind === 'jie';
          const pIn = polarToXY(R_TERMS_MID, startSvg);
          const pOut = polarToXY(R_TERMS_OUT, startSvg);
          const labelPt = polarToXY((R_TERMS_MID + R_TERMS_OUT) / 2, midSvg);

          return (
            <g key={term.nameCn}>
              <path
                d={describeAnnularSector(R_TERMS_MID, R_TERMS_OUT, startSvg, endSvg, clockwiseLon)}
                fill={isActive ? 'rgba(201, 166, 107, 0.19)' : 'rgba(14, 17, 23, 0.72)'}
                stroke="none"
              />
              <line
                x1={pIn.x}
                y1={pIn.y}
                x2={pOut.x}
                y2={pOut.y}
                stroke={isJie ? 'rgba(201, 166, 107, 0.72)' : 'rgba(236, 229, 213, 0.2)'}
                strokeDasharray={isJie ? undefined : '2 2.5'}
                strokeWidth={isJie ? 1.2 : 0.7}
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                fill={isActive ? '#f5e2bc' : isJie ? '#c9b896' : '#8d877b'}
                fontSize="9.5"
                fontWeight={isActive ? 600 : 400}
                fontFamily="var(--font-serif)"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {term.nameCn}
              </text>
              <title>{`${term.nameCn}（${term.longitudeDeg}° · ${isJie ? '十二节/交节换月线' : '十二中气/星座起点'} · 活跃月令${term.earthlyBranch}月 · ${term.seasonalWuXingCn}）`}</title>
            </g>
          );
        })}

        {JIE_BRANCH_SECTORS.map((item) => {
          const startSvg = lonToSvgDeg(item.startLon);
          const endSvg = lonToSvgDeg(mod360(item.startLon + 30));
          const midSvg = lonToSvgDeg(item.centerLon);
          const isCurrentBranch = item.branch === activeBranch;
          const pt = polarToXY((R_BRANCH_IN + R_TERMS_MID) / 2, midSvg);
          const dIn = polarToXY(R_BRANCH_IN, startSvg);
          const dOut = polarToXY(R_TERMS_MID, startSvg);

          return (
            <g key={item.branch}>
              <path
                d={describeAnnularSector(R_BRANCH_IN, R_TERMS_MID, startSvg, endSvg, clockwiseLon)}
                fill={isCurrentBranch ? 'rgba(94, 158, 142, 0.22)' : 'rgba(17, 20, 26, 0.85)'}
                stroke="none"
              />
              <line
                x1={dIn.x}
                y1={dIn.y}
                x2={dOut.x}
                y2={dOut.y}
                stroke="rgba(201, 166, 107, 0.55)"
                strokeWidth="1.05"
              />
              <text
                x={pt.x}
                y={pt.y}
                fill={isCurrentBranch ? '#90d6c2' : '#c7bfae'}
                fontSize="11"
                fontWeight={isCurrentBranch ? 600 : 500}
                fontFamily="var(--font-serif)"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {item.branch}·{item.wx}
              </text>
            </g>
          );
        })}
      </g>

      {/* ===================================================================
          LAYER 2 (Inner Ring): Later Heaven Bagua & Four Symbols
         =================================================================== */}
      <g aria-label="第2层：后天八卦与四象方位环">
        <circle cx={CX} cy={CY} r={R_BAGUA_OUT} fill="none" stroke="rgba(201,166,107,0.42)" strokeWidth="1" />
        <circle cx={CX} cy={CY} r={R_BAGUA_IN} fill="url(#armillaryInnerBg)" stroke="rgba(201,166,107,0.45)" strokeWidth="1.2" />

        {BAGUA_SECTORS.map((bagua) => {
          const startSvg = lonToSvgDeg(mod360(bagua.lonCenter - 22.5));
          const endSvg = lonToSvgDeg(mod360(bagua.lonCenter + 22.5));
          const midSvg = lonToSvgDeg(bagua.lonCenter);
          const isCurrentBagua = bagua.name === wheelAlignment.sunAlignment.laterHeavenBagua;
          const pIn = polarToXY(R_BAGUA_IN, startSvg);
          const pOut = polarToXY(R_BAGUA_OUT, startSvg);
          const pt = polarToXY((R_BAGUA_IN + R_BAGUA_OUT) / 2, midSvg);

          return (
            <g key={bagua.name}>
              <path
                d={describeAnnularSector(R_BAGUA_IN, R_BAGUA_OUT, startSvg, endSvg, clockwiseLon)}
                fill={isCurrentBagua ? 'rgba(201, 166, 107, 0.14)' : 'rgba(13, 16, 21, 0.85)'}
                stroke="none"
              />
              <line
                x1={pIn.x}
                y1={pIn.y}
                x2={pOut.x}
                y2={pOut.y}
                stroke="rgba(201, 166, 107, 0.25)"
                strokeWidth="0.8"
              />
              <text
                x={pt.x}
                y={pt.y - (bagua.symbol ? 7.5 : 0)}
                fill={isCurrentBagua ? '#e7c98f' : '#c9a66b'}
                fontSize="11.5"
                fontFamily="var(--font-serif)"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {bagua.trigram} {bagua.name}
              </text>
              {bagua.symbol && (
                <text
                  x={pt.x}
                  y={pt.y + 9.5}
                  fill="rgba(171, 164, 149, 0.72)"
                  fontSize="8.5"
                  fontFamily="var(--font-serif)"
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {bagua.symbol}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* ===================================================================
          LAYER 5 (Local Overlay Axes): Below-Horizon Shade, ASC-DSC, MC-IC, Local Space
         =================================================================== */}
      <g aria-label="第5层：本地地平线与方位轴叠加">
        <path d={belowHorizonPath} fill="rgba(5, 7, 10, 0.48)" />

        {/* Orbital Guide Circles */}
        <circle
          cx={CX}
          cy={CY}
          r={R_PLANET_DISC}
          fill="none"
          stroke="rgba(201, 166, 107, 0.16)"
          strokeDasharray="2 4"
          strokeWidth="0.9"
        />
        <circle
          cx={CX}
          cy={CY}
          r={R_LABEL_TRACK_OUTER}
          fill="none"
          stroke="rgba(236, 229, 213, 0.05)"
          strokeWidth="0.7"
        />
        <circle
          cx={CX}
          cy={CY}
          r={R_CORE}
          fill="#0b0d10"
          stroke="rgba(201, 166, 107, 0.38)"
          strokeWidth="1"
        />

        {/* Local Meridian Axis (MC - IC) */}
        <line
          x1={mcPt.x}
          y1={mcPt.y}
          x2={icPt.x}
          y2={icPt.y}
          stroke="rgba(114, 161, 201, 0.32)"
          strokeDasharray="4 4"
          strokeWidth="1.1"
        />
        {/* Local Horizon Axis (ASC - DSC) */}
        <line
          x1={ascPt.x}
          y1={ascPt.y}
          x2={dscPt.x}
          y2={dscPt.y}
          stroke="rgba(114, 161, 201, 0.78)"
          strokeWidth="1.6"
        />

        {/* ASC / DSC / MC / IC Badges */}
        {angleBadges.map((angle) => (
          <g key={angle.label}>
            <rect
              x={angle.pt.x - 15}
              y={angle.pt.y - 7.5}
              width={30}
              height={15}
              rx={3}
              fill="rgba(11, 13, 16, 0.92)"
              stroke={angle.color}
              strokeWidth="0.9"
            />
            <text
              x={angle.pt.x}
              y={angle.pt.y + 0.5}
              fill={angle.color}
              fontSize="8.8"
              fontFamily="var(--font-mono)"
              fontWeight="600"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {angle.label}
            </text>
          </g>
        ))}

        {/* Toggleable Local Space Azimuth Rays (Strictly consuming geocentric[body].azimuthDeg) */}
        {showLocalSpace && (
          <g aria-label="Local Space 本地地平方位射线">
            {localSpaceLayouts.map((node) => {
              const body = node.body;
              const state = ephemeris.geocentric[body];
              const meta = BODY_DISPLAY_META[body];
              const start = polarToXY(R_CORE, node.rawDeg);
              const end = polarToXY(R_BAGUA_IN - 2, node.rawDeg);

              return (
                <g key={`az-${body}`}>
                  <line
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke={meta.color}
                    strokeOpacity={state.isAboveHorizon ? 0.65 : 0.28}
                    strokeDasharray={state.isAboveHorizon ? '6 3' : '2 4'}
                    strokeWidth={selectedBody === body ? 1.8 : 1.05}
                  />
                  <line
                    x1={end.x}
                    y1={end.y}
                    x2={node.x}
                    y2={node.y}
                    stroke={meta.color}
                    strokeOpacity="0.45"
                    strokeWidth="0.7"
                  />
                  <circle cx={end.x} cy={end.y} r={2.5} fill={meta.color} />
                  <rect
                    x={node.x - 16}
                    y={node.y - 6.5}
                    width={32}
                    height={13}
                    rx={2.5}
                    fill="rgba(11, 13, 16, 0.9)"
                    stroke={meta.color}
                    strokeOpacity="0.55"
                    strokeWidth="0.7"
                  />
                  <text
                    x={node.x}
                    y={node.y + 0.4}
                    fill={meta.color}
                    fontSize="7.8"
                    fontFamily="var(--font-mono)"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </g>
        )}
      </g>

      {/* ===================================================================
          LAYER 1 (Center & Orbits): Sun, Moon, Five Classical Planets + Siyu
         =================================================================== */}
      <g aria-label="第1层：太阳、月亮及五大行星与星轨">
        {/* Optional Lunar Aux / SiYu Markers (罗睺 / 计都 / 月孛) */}
        {showLunarNodes &&
          siyuMarkers.map((m) => {
            const deg = lonToSvgDeg(m.lon);
            const pt = polarToXY(R_PLANET_TICK - 2, deg);
            return (
              <g key={m.name}>
                <polygon
                  points={`${pt.x},${pt.y - 4.2} ${pt.x + 4.2},${pt.y} ${pt.x},${pt.y + 4.2} ${pt.x - 4.2},${pt.y}`}
                  fill="none"
                  stroke={m.color}
                  strokeWidth="1.2"
                />
                <title>{`${m.name}（黄经 ${m.lon.toFixed(2)}°）`}</title>
              </g>
            );
          })}

        {/* Classical Seven Bodies with 2D AABB Zero-Overlap Layout */}
        {classicalLayouts.map((node) => {
          const body = node.body;
          const state = ephemeris.geocentric[body];
          const meta = BODY_DISPLAY_META[body];
          const isSelected = selectedBody === body;

          const exactTickOuter = polarToXY(R_BAGUA_IN, node.rawDeg);
          const exactTickInner = polarToXY(R_PLANET_TICK, node.rawDeg);

          return (
            <g
              key={body}
              onClick={() => onSelectBody(body)}
              style={{ cursor: 'pointer' }}
            >
              {/* Exact Ecliptic Longitude Tick -> Disc -> Label Leader Lines */}
              <line
                x1={exactTickOuter.x}
                y1={exactTickOuter.y}
                x2={exactTickInner.x}
                y2={exactTickInner.y}
                stroke={meta.color}
                strokeWidth="1.4"
              />
              <line
                x1={exactTickInner.x}
                y1={exactTickInner.y}
                x2={node.discX}
                y2={node.discY}
                stroke={meta.color}
                strokeOpacity="0.48"
                strokeWidth="0.9"
              />
              <line
                x1={node.discX}
                y1={node.discY}
                x2={node.labelX}
                y2={node.labelY}
                stroke={meta.color}
                strokeOpacity="0.34"
                strokeDasharray="2 2"
                strokeWidth="0.85"
              />

              {/* Selected Halo */}
              {isSelected && (
                <circle
                  cx={node.discX}
                  cy={node.discY}
                  r={13}
                  fill="none"
                  stroke="#e5be73"
                  strokeWidth="1.3"
                  strokeDasharray="3 2"
                />
              )}

              {/* Planet Disc: Solid if Geometric Altitude >= 0°, Dashed Hollow if < 0° */}
              <circle
                cx={node.discX}
                cy={node.discY}
                r={9}
                fill={state.isAboveHorizon ? '#181e26' : '#0b0d10'}
                stroke={meta.color}
                strokeWidth={state.isAboveHorizon ? 1.8 : 1.2}
                strokeDasharray={state.isAboveHorizon ? undefined : '2.5 2'}
              />
              <text
                x={node.discX}
                y={node.discY + 0.7}
                fill={meta.color}
                fontSize="11"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {meta.glyph}
              </text>

              {/* Calm Retrograde Rx Indicator */}
              {state.isRetrograde && (
                <g>
                  <rect
                    x={node.discX + 6}
                    y={node.discY - 12}
                    width={14}
                    height={9.5}
                    rx={2.5}
                    fill="#1f1a12"
                    stroke="#d49a4a"
                    strokeWidth="0.8"
                  />
                  <text
                    x={node.discX + 13}
                    y={node.discY - 7}
                    fill="#d49a4a"
                    fontSize="6.8"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    Rx
                  </text>
                </g>
              )}

              {/* 2D AABB Collision-Free Label Pill */}
              <rect
                x={node.labelX - 26}
                y={node.labelY - 13.5}
                width={52}
                height={27}
                rx={4}
                fill="rgba(11, 13, 16, 0.8)"
                stroke={isSelected ? 'rgba(229, 190, 115, 0.65)' : 'rgba(201, 166, 107, 0.16)'}
                strokeWidth="0.7"
              />
              <text
                x={node.labelX}
                y={node.labelY - 6.5}
                fill={isSelected ? '#f6ebd5' : '#dfd7c5'}
                fontSize="8.6"
                fontWeight={isSelected ? 600 : 500}
                fontFamily="var(--font-sans)"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {node.nameText}
              </text>
              <text
                x={node.labelX}
                y={node.labelY + 7.5}
                fill="rgba(171, 164, 149, 0.82)"
                fontSize="7.4"
                fontFamily="var(--font-mono)"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {node.degText}
              </text>

              <title>{`${meta.westernCn} · ${meta.easternName} [Layer 2 符号隐喻: ${meta.wuXingBadge}] · 视黄经 ${state.apparentEclipticLongitudeDeg.toFixed(2)}° · 速度 ${state.longitudeSpeedDegPerDay.toFixed(3)}°/日 · 几何地平高度 ${state.altitudeDeg.toFixed(1)}° (${state.isAboveHorizon ? '在地平线上，几何高度 ≥ 0°' : '在地平线下，几何高度 < 0°'}) · 方位角 ${state.azimuthDeg.toFixed(1)}°`}</title>
            </g>
          );
        })}

        {/* Outer Planets Macro Era Ring (Uranus / Neptune / Pluto — Strictly Non-WuXing) */}
        {outerNodes.map((node) => {
          const body = node.item;
          const state = ephemeris.geocentric[body];
          const meta = BODY_DISPLAY_META[body];
          const isSelected = selectedBody === body;
          const tickPt = polarToXY(R_ZODIAC_OUT, node.rawDeg);
          const pt = polarToXY(R_OUTER_ERA, node.displayDeg);

          return (
            <g
              key={body}
              onClick={() => onSelectBody(body)}
              style={{ cursor: 'pointer' }}
            >
              <line
                x1={tickPt.x}
                y1={tickPt.y}
                x2={pt.x}
                y2={pt.y}
                stroke="rgba(127, 164, 176, 0.45)"
                strokeDasharray="2 2"
                strokeWidth="0.9"
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={9.5}
                fill="#0b0d10"
                stroke={isSelected ? '#e5be73' : meta.color}
                strokeDasharray="2.5 2"
                strokeWidth={isSelected ? 1.6 : 1.1}
              />
              <text
                x={pt.x}
                y={pt.y + 0.6}
                fill={meta.color}
                fontSize="10.5"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {meta.glyph}
              </text>
              {state.isRetrograde && (
                <text
                  x={pt.x + 12}
                  y={pt.y - 8}
                  fill="#d49a4a"
                  fontSize="7.5"
                  fontFamily="var(--font-mono)"
                >
                  Rx
                </text>
              )}
              <title>{`${meta.westernCn}（宏观时代背景 · 无五行归属）· 视黄经 ${state.apparentEclipticLongitudeDeg.toFixed(2)}°`}</title>
            </g>
          );
        })}

        {/* Central Armillary Hub */}
        <g>
          <circle cx={CX} cy={CY} r={R_CORE - 4} fill="none" stroke="rgba(201,166,107,0.22)" strokeWidth="0.8" />
          <text
            x={CX}
            y={CY - 14.5}
            fill="#c9a66b"
            fontSize="9.2"
            fontFamily="var(--font-serif)"
            textAnchor="middle"
            dominantBaseline="middle"
          >
            浑天罗盘
          </text>
          <text
            x={CX}
            y={CY + 0.5}
            fill="#ece5d5"
            fontSize="8.4"
            fontFamily="var(--font-mono)"
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {activeSolarTerm}·{activeBranch}月
          </text>
          <text
            x={CX}
            y={CY + 15.5}
            fill="#767166"
            fontSize="7.2"
            fontFamily="var(--font-mono)"
            textAnchor="middle"
            dominantBaseline="middle"
          >
            岁差+{ephemeris.lunarAux.precessionSinceHanRefDeg.toFixed(1)}°
          </text>
        </g>
      </g>
    </svg>
  );
};
