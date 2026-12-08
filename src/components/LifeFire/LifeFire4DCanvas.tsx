import React, { useEffect, useRef, useState } from 'react';
import type { LifeFireSignatureV3, WuXing } from '../../../types/cosmos.schema';

interface LifeFire4DCanvasProps {
  signature: LifeFireSignatureV3;
  /** V5.1: Minimalist mode hides technical topological fingerprint & aspect-count HUD */
  minimal?: boolean;
}

const WX_RGB: Record<WuXing, readonly [number, number, number]> = {
  wood: [92, 214, 158],
  fire: [246, 134, 92],
  earth: [234, 192, 108],
  metal: [230, 237, 248],
  water: [98, 178, 245],
};

const WX_KEYS: readonly WuXing[] = ['wood', 'fire', 'earth', 'metal', 'water'] as const;
const BAGUA_GLYPHS = ['☰', '☱', '☲', '☳', '☴', '☵', '☶', '☷'] as const;

interface QuantaParticle {
  idx: number;
  t: number;
  speed: number;
  arcBias: number;
  size: number;
}

interface AmbientDust {
  v4: readonly [number, number, number, number];
  elKey: WuXing;
  size: number;
  twinklePhase: number;
}

interface ProjectedPt {
  x: number;
  y: number;
  depth: number;
}

export interface LabelBox2D {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LabelBounds2D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Deterministic 2D AABB collision-avoidance solver for the 7-planet labels on the 4D LifeFire canvas.
 * Prevents Sun/Moon conjunctions (or tight planetary stelliums) from colliding on mobile or desktop viewports.
 */
export function resolveLabelPositions2D(
  items: readonly LabelBox2D[],
  bounds: LabelBounds2D,
): LabelBox2D[] {
  const placed = items.map((item) => ({ ...item }));
  const padX = 5;
  const padY = 4;

  for (let iter = 0; iter < 18; iter += 1) {
    let moved = false;
    for (let i = 0; i < placed.length; i += 1) {
      const a = placed[i]!;
      for (let j = i + 1; j < placed.length; j += 1) {
        const b = placed[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const needX = (a.width + b.width) / 2 + padX;
        const needY = (a.height + b.height) / 2 + padY;
        const overlapX = needX - Math.abs(dx);
        const overlapY = needY - Math.abs(dy);
        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          // Prefer vertical separation for near-coincident points so labels stack crisply
          if (overlapY <= overlapX * 1.35) {
            const signY = dy === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dy);
            const push = overlapY * 0.54;
            a.y -= signY * push;
            b.y += signY * push;
          } else {
            const signX = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx);
            const push = overlapX * 0.54;
            a.x -= signX * push;
            b.x += signX * push;
          }
        }
      }
    }

    for (const p of placed) {
      const halfW = p.width / 2;
      const halfH = p.height / 2;
      p.x = Math.max(bounds.minX + halfW, Math.min(bounds.maxX - halfW, p.x));
      p.y = Math.max(bounds.minY + halfH, Math.min(bounds.maxY - halfH, p.y));
    }

    if (!moved) break;
  }

  return placed;
}

const QUANTA: readonly QuantaParticle[] = Array.from({ length: 120 }, (_, i) => ({
  idx: i,
  t: (i * 0.173) % 1,
  speed: 0.15 + (i % 6) * 0.038,
  arcBias: ((i % 7) - 3) * 0.095,
  size: 0.85 + (i % 3) * 0.45,
}));

const AMBIENT_DUST: readonly AmbientDust[] = Array.from({ length: 190 }, (_, i) => {
  const a = i * 2.39996;
  const b = (((i * 73) % 100) / 100) * Math.PI;
  const r = 0.78 + (((i * 31) % 100) / 100) * 0.96;
  return {
    v4: [
      Math.sin(b) * Math.cos(a) * r,
      Math.cos(b) * r,
      Math.sin(b) * Math.sin(a) * r,
      Math.cos(a * 1.7) * 0.72,
    ],
    elKey: WX_KEYS[i % 5]!,
    size: 0.45 + (i % 4) * 0.34,
    twinklePhase: i * 1.17,
  };
});

function rotate4D(
  v: readonly [number, number, number, number],
  axw: number,
  ayw: number,
  azw: number,
  axz: number,
  ayz: number,
): [number, number, number, number] {
  let x = v[0];
  let y = v[1];
  let z = v[2];
  let w = v[3];
  let c: number;
  let s: number;
  let t1: number;
  let t2: number;

  c = Math.cos(axw);
  s = Math.sin(axw);
  t1 = x * c - w * s;
  t2 = x * s + w * c;
  x = t1;
  w = t2;

  c = Math.cos(ayw);
  s = Math.sin(ayw);
  t1 = y * c - w * s;
  t2 = y * s + w * c;
  y = t1;
  w = t2;

  c = Math.cos(azw);
  s = Math.sin(azw);
  t1 = z * c - w * s;
  t2 = z * s + w * c;
  z = t1;
  w = t2;

  c = Math.cos(axz);
  s = Math.sin(axz);
  t1 = x * c - z * s;
  t2 = x * s + z * c;
  x = t1;
  z = t2;

  c = Math.cos(ayz);
  s = Math.sin(ayz);
  t1 = y * c - z * s;
  t2 = y * s + z * c;
  y = t1;
  z = t2;

  return [x, y, z, w];
}

function project4D(
  v4: readonly [number, number, number, number],
  cx: number,
  cy: number,
  scale: number,
): ProjectedPt {
  const wDist = 2.75;
  const wScale = 1 / Math.max(0.55, wDist - v4[3]);
  const x3 = v4[0] * wScale;
  const y3 = v4[1] * wScale;
  const z3 = v4[2] * wScale;

  const zDist = 3.15;
  const pScale = 1 / Math.max(0.55, zDist - z3);
  const sx = cx + x3 * pScale * scale;
  const sy = cy + y3 * pScale * scale;
  const depth = Math.max(0.08, Math.min(1.0, (wScale * pScale - 0.11) / 0.4));
  return { x: sx, y: sy, depth };
}

function rgba(rgb: readonly [number, number, number], alpha: number): string {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function mixRgb(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

/**
 * Traces a strictly C²-smooth closed Catmull-Rom cubic Bezier span across pts[startIdx..endIdx]
 * (modulo n), guaranteeing zero sharp corners or tangent kinks anywhere along the 4D aurora silk.
 */
function traceSmoothCubicSpan(
  ctx: CanvasRenderingContext2D,
  pts: readonly ProjectedPt[],
  startIdx: number,
  count: number,
): void {
  const n = pts.length;
  const pStart = pts[startIdx % n]!;
  ctx.beginPath();
  ctx.moveTo(pStart.x, pStart.y);

  for (let k = 0; k < count; k += 1) {
    const i0 = (startIdx + k - 1 + n) % n;
    const i1 = (startIdx + k) % n;
    const i2 = (startIdx + k + 1) % n;
    const i3 = (startIdx + k + 2) % n;

    const p0 = pts[i0]!;
    const p1 = pts[i1]!;
    const p2 = pts[i2]!;
    const p3 = pts[i3]!;

    // Uniform Catmull-Rom to Cubic Bezier control points (tension = 1/6 -> pure C¹/C² curve)
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
}

export const LifeFire4DCanvas: React.FC<LifeFire4DCanvasProps> = ({
  signature,
  minimal = false,
}) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [touchRotateEnabled, setTouchRotateEnabled] = useState<boolean>(false);

  const signatureRef = useRef<LifeFireSignatureV3>(signature);
  signatureRef.current = signature;

  const drawSnapshotRef = useRef<(() => void) | null>(null);

  const touchRotateRef = useRef<boolean>(touchRotateEnabled);
  touchRotateRef.current = touchRotateEnabled;

  // Always repaint at least one frame whenever birth signature changes (even offscreen),
  // so 9:16 Share Poster capture from the top Header always reflects the active user's live 4D flame.
  useEffect(() => {
    drawSnapshotRef.current?.();
  }, [signature]);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let viewW = 640;
    let viewH = 440;
    let isVisible = true;
    let userYaw = 0.35;
    let userPitch = 0.28;
    let yawVel = 0;
    let pitchVel = 0;
    let dragging = false;
    let lastPtr: { x: number; y: number } | null = null;
    let axw = 0.4;
    let ayw = 0.2;
    let azw = 0.1;

    let drawFrameImpl: ((now: number, dt: number) => void) | null = null;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const rect = frame.getBoundingClientRect();
      viewW = Math.max(260, Math.floor(rect.width));
      viewH = Math.max(300, Math.floor(rect.height));
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrameImpl?.(performance.now(), 0);
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(frame);

    const onPointerDown = (e: PointerEvent) => {
      if (!touchRotateRef.current) return;
      dragging = true;
      yawVel = 0;
      pitchVel = 0;
      lastPtr = { x: e.clientX, y: e.clientY };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures on synthetic pointer events
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || !lastPtr || !touchRotateRef.current) return;
      const dx = (e.clientX - lastPtr.x) * 0.0075;
      const dy = (e.clientY - lastPtr.y) * 0.0075;
      userYaw += dx;
      userPitch = Math.max(-1.25, Math.min(1.25, userPitch + dy));
      yawVel = dx * 0.6;
      pitchVel = dy * 0.6;
      lastPtr = { x: e.clientX, y: e.clientY };
    };

    const stopDrag = () => {
      dragging = false;
      lastPtr = null;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', stopDrag);
    canvas.addEventListener('pointercancel', stopDrag);

    let rafId = 0;
    let lastNow = performance.now();

    const drawFrame = (now: number, dt: number) => {
      const t = now / 1000;
      const sig = signatureRef.current;

      axw += dt * sig.xwSpeed * 0.92;
      ayw += dt * sig.ywSpeed * 0.92;
      azw += dt * sig.zwSpeed * 0.92;
      if (!dragging) {
        userYaw += dt * 0.13 + yawVel;
        userPitch = Math.max(-1.25, Math.min(1.25, userPitch + pitchVel));
        yawVel *= 0.93;
        pitchVel *= 0.93;
      }

      const cx = viewW / 2;
      const cy = viewH / 2;
      const minDim = Math.min(viewW, viewH);
      const scale = minDim * 2.18;

      ctx.clearRect(0, 0, viewW, viewH);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1. Multi-layered dominant & secondary WuXing atmospheric nebula glow
      const domRgb = WX_RGB[sig.dominantElement];
      const secRgb = WX_RGB[sig.secondaryElement];
      const auraR = minDim * 0.48;
      const bgG = ctx.createRadialGradient(cx, cy, 4, cx, cy, auraR);
      bgG.addColorStop(0, rgba(domRgb, 0.17));
      bgG.addColorStop(0.36, rgba(mixRgb(domRgb, secRgb, 0.5), 0.085));
      bgG.addColorStop(0.72, rgba(secRgb, 0.03));
      bgG.addColorStop(1, 'rgba(6,8,12,0)');
      ctx.fillStyle = bgG;
      ctx.fillRect(0, 0, viewW, viewH);

      // 2. Ultra-fine Astronomical Bagua Astrolabe Halo (zero cube wireframe)
      const baguaOuterR = minDim * 0.445;
      const baguaInnerR = minDim * 0.422;
      ctx.save();

      // Double hairline concentric astrolabe rings
      ctx.strokeStyle = 'rgba(218, 184, 122, 0.14)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(cx, cy, baguaOuterR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(218, 184, 122, 0.08)';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.arc(cx, cy, baguaInnerR, 0, Math.PI * 2);
      ctx.stroke();

      // 64 fine hairline radial degree ticks + 8 Bagua sector marks
      const slowRot = t * 0.016;
      for (let i = 0; i < 64; i += 1) {
        const a = (i / 64) * Math.PI * 2 + slowRot;
        const isMajor = i % 8 === 0;
        const r0 = isMajor ? baguaInnerR - 4 : baguaInnerR + 2;
        const r1 = baguaOuterR;
        ctx.strokeStyle = isMajor ? 'rgba(226, 194, 132, 0.26)' : 'rgba(214, 178, 116, 0.09)';
        ctx.lineWidth = isMajor ? 0.85 : 0.45;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }

      // Subtle orbiting luminous vernier arcs
      ctx.strokeStyle = rgba(domRgb, 0.28);
      ctx.lineWidth = 1.05;
      for (let k = 0; k < 2; k += 1) {
        const startA = t * 0.18 + k * Math.PI;
        ctx.beginPath();
        ctx.arc(cx, cy, baguaOuterR + 2.5, startA, startA + 0.55);
        ctx.stroke();
      }

      ctx.font = '11px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(226, 194, 134, 0.42)';
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + slowRot;
        ctx.fillText(
          BAGUA_GLYPHS[i]!,
          cx + Math.cos(a) * (baguaOuterR + 13),
          cy + Math.sin(a) * (baguaOuterR + 13),
        );
      }
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 3. Multi-depth twinkling 4D bokeh stardust
      for (let i = 0; i < AMBIENT_DUST.length; i += 1) {
        const sd = AMBIENT_DUST[i]!;
        const r4 = rotate4D(sd.v4, axw * 0.42, ayw * 0.42, azw * 0.42, userYaw, userPitch);
        const p = project4D(r4, cx, cy, scale);
        const twinkle = 0.58 + 0.42 * Math.sin(t * 2.1 + sd.twinklePhase);
        const dotR = sd.size * (0.45 + p.depth * 0.72);
        ctx.fillStyle = rgba(WX_RGB[sd.elKey], p.depth * 0.42 * twinkle);
        ctx.beginPath();
        ctx.arc(p.x, p.y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Ultra-fine C² Closed Catmull-Rom 4D Aurora Silk Filaments (ZERO sharp corners!)
      // 160 smooth samples grouped into 10 continuous cubic-Bezier optical arcs per ribbon
      const SEG = 160;
      const ARCS = 10;
      const ARC_LEN = SEG / ARCS; // 16 smooth cubic segments per continuous arc
      const starWhite: readonly [number, number, number] = [255, 248, 232];

      // Gentle smooth harmonic ceiling eliminates geometric cusps while preserving unique individuality
      const smoothPinch = Math.min(0.14, sig.pinchAmp * 0.62);
      const smoothSecondWave = Math.min(0.055, sig.pinchAmp * 0.28 * sig.clashScore);

      for (let r = 0; r < sig.ribbons.length; r += 1) {
        const rb = sig.ribbons[r]!;
        const baseRgb = WX_RGB[rb.element];
        const dir = rb.isCounter ? -1 : 1;

        const localAxw = axw * (0.94 + rb.shell * 0.16) * dir;
        const localAyw = ayw * (0.9 + rb.shell * 0.18);
        const localAzw = azw + rb.phase * 0.25;

        const cB = Math.cos(rb.cliffordBeta);
        const sB = Math.sin(rb.cliffordBeta);
        const baseR = (0.74 + rb.shell * 0.27) * sig.eccentricity;

        const pts: ProjectedPt[] = new Array(SEG);
        for (let s = 0; s < SEG; s += 1) {
          const u = (s / SEG) * Math.PI * 2;
          const pAngle = u * sig.knotP + rb.lonAnchorRad * 0.35;
          const qAngle = rb.basePhi + u * sig.knotQ + t * 0.32 * dir;

          const pinch =
            1 +
            Math.sin(u * sig.lobeHarmonic + t * 1.15 * dir + rb.phase) * smoothPinch +
            Math.cos(u * (sig.lobeHarmonic + 1) - t * 1.55 + rb.lonAnchorRad) * smoothSecondWave;

          const x = cB * Math.cos(pAngle) * baseR * pinch;
          const y = cB * Math.sin(pAngle) * baseR * pinch;
          const z = sB * Math.cos(qAngle) * baseR * pinch;
          const w = sB * Math.sin(qAngle) * baseR * pinch;

          const r4 = rotate4D([x, y, z, w], localAxw, localAyw, localAzw, userYaw, userPitch);
          pts[s] = project4D(r4, cx, cy, scale);
        }

        for (let a = 0; a < ARCS; a += 1) {
          const startIdx = a * ARC_LEN;
          const pStart = pts[startIdx]!;
          const pMid = pts[(startIdx + (ARC_LEN >> 1)) % SEG]!;
          const pEnd = pts[(startIdx + ARC_LEN) % SEG]!;
          const avgD = (pStart.depth + pMid.depth + pEnd.depth) / 3;

          const coreAlpha = (0.065 + avgD * 0.31) * (0.74 + rb.weightNorm * 0.44);
          const coreWidth = Math.min(1.38, (0.42 + avgD * 0.92) * (0.82 + rb.weightNorm * 0.2));
          // Color-temperature sheen: nearer 4D silk glints subtly warmer/brighter
          const sheenRgb = mixRgb(baseRgb, starWhite, Math.max(0, (avgD - 0.55) * 0.42));

          // Pass A: gossamer aurora bloom veil on foreground filaments
          if (avgD > 0.42) {
            traceSmoothCubicSpan(ctx, pts, startIdx, ARC_LEN);
            ctx.strokeStyle = rgba(baseRgb, coreAlpha * 0.24);
            ctx.lineWidth = Math.min(2.6, coreWidth * 2.15);
            ctx.stroke();
          }

          // Pass B: razor-fine continuous C² silk core
          const grad = ctx.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y);
          grad.addColorStop(0, rgba(baseRgb, coreAlpha * 0.84));
          grad.addColorStop(0.5, rgba(sheenRgb, coreAlpha * 1.08));
          grad.addColorStop(1, rgba(baseRgb, coreAlpha * 0.84));

          traceSmoothCubicSpan(ctx, pts, startIdx, ARC_LEN);
          ctx.strokeStyle = grad;
          ctx.lineWidth = coreWidth;
          ctx.stroke();
        }
      }

      // 5. Three-tier volumetric breathing Living-Fire Heart
      const pulse = 1 + Math.sin(t * 2.0) * 0.1;
      const outerCoreR = minDim * 0.125 * pulse;
      const coreOuterG = ctx.createRadialGradient(cx, cy, 1, cx, cy, outerCoreR);
      coreOuterG.addColorStop(0, 'rgba(255, 252, 240, 0.86)');
      coreOuterG.addColorStop(0.22, rgba(mixRgb(domRgb, starWhite, 0.4), 0.5));
      coreOuterG.addColorStop(0.55, rgba(domRgb, 0.18));
      coreOuterG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreOuterG;
      ctx.beginPath();
      ctx.arc(cx, cy, outerCoreR, 0, Math.PI * 2);
      ctx.fill();

      // 6. Real birth-moment 7 planets exchanging silky curved energy currents inside 4D space
      const pNodes = sig.planets4D.map((p, idx) => {
        const drift = t * (0.12 + idx * 0.014);
        const c = Math.cos(drift);
        const s = Math.sin(drift);
        const evolved: [number, number, number, number] = [
          p.v4[0] * c - p.v4[2] * s,
          p.v4[1],
          p.v4[0] * s + p.v4[2] * c,
          p.v4[3],
        ];
        const r4 = rotate4D(evolved, axw * 0.62, ayw * 0.62, azw * 0.62, userYaw, userPitch);
        return { ...p, ...project4D(r4, cx, cy, scale) };
      });

      const linkCurves: Array<{
        a: (typeof pNodes)[number];
        b: (typeof pNodes)[number];
        cp1x: number;
        cp1y: number;
        cp2x: number;
        cp2y: number;
        isTension: boolean;
      }> = [];

      sig.links.forEach((link, lIdx) => {
        const a = pNodes[link.fromIndex];
        const b = pNodes[link.toIndex];
        if (!a || !b) return;
        const rgbA = WX_RGB[a.element];
        const rgbB = WX_RGB[b.element];
        const avgD = (a.depth + b.depth) * 0.5;
        const isTension = link.kind === 'tension';

        // Smooth S-shaped Cubic Bezier energy bridge (never sharp V-angles)
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const nx = -dy * 0.16;
        const ny = dx * 0.16;
        const sway = Math.sin(t * (isTension ? 2.6 : 1.3) + lIdx * 1.7) * (isTension ? 10 : 7);
        const pull = isTension ? 0.24 : 0.42;

        const cp1x = a.x + (cx - a.x) * pull + nx * 0.55 + sway;
        const cp1y = a.y + (cy - a.y) * pull + ny * 0.55 - sway;
        const cp2x = b.x + (cx - b.x) * pull - nx * 0.55 - sway;
        const cp2y = b.y + (cy - b.y) * pull - ny * 0.55 + sway;

        linkCurves.push({ a, b, cp1x, cp1y, cp2x, cp2y, isTension });

        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, rgba(rgbA, (isTension ? 0.44 : 0.34) * avgD));
        grad.addColorStop(
          0.5,
          isTension ? rgba([255, 228, 180], 0.38 * avgD) : rgba(WX_RGB.earth, 0.26 * avgD),
        );
        grad.addColorStop(1, rgba(rgbB, (isTension ? 0.44 : 0.34) * avgD));

        ctx.strokeStyle = grad;
        ctx.lineWidth = (isTension ? 1.05 : 0.78) * (0.62 + avgD * 0.55);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, b.x, b.y);
        ctx.stroke();

        if (isTension && avgD > 0.56) {
          // Exact cubic Bezier midpoint at u = 0.5
          const sx = 0.125 * a.x + 0.375 * cp1x + 0.375 * cp2x + 0.125 * b.x;
          const sy = 0.125 * a.y + 0.375 * cp1y + 0.375 * cp2y + 0.125 * b.y;
          const sr = 6.5 + Math.sin(t * 4.5 + lIdx) * 2.2;
          const sg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, sr);
          sg.addColorStop(0, 'rgba(255, 242, 208, 0.62)');
          sg.addColorStop(1, 'rgba(244, 128, 86, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // 7. Tapered flowing light-comet quanta gliding smoothly along the cubic energy curves
      if (linkCurves.length > 0) {
        const evalCubic = (
          curve: (typeof linkCurves)[number],
          u: number,
        ): { x: number; y: number } => {
          const inv = 1 - u;
          const inv2 = inv * inv;
          const u2 = u * u;
          return {
            x:
              inv2 * inv * curve.a.x +
              3 * inv2 * u * curve.cp1x +
              3 * inv * u2 * curve.cp2x +
              u2 * u * curve.b.x,
            y:
              inv2 * inv * curve.a.y +
              3 * inv2 * u * curve.cp1y +
              3 * inv * u2 * curve.cp2y +
              u2 * u * curve.b.y,
          };
        };

        for (let qi = 0; qi < QUANTA.length; qi += 1) {
          const q = QUANTA[qi]!;
          const curve = linkCurves[q.idx % linkCurves.length]!;
          const u = (q.t + t * q.speed * (curve.isTension ? 1.32 : 0.85)) % 1;
          const tailU = Math.max(0, u - 0.038);
          const head = evalCubic(curve, u);
          const tail = evalCubic(curve, tailU);
          const rgb = u < 0.5 ? WX_RGB[curve.a.element] : WX_RGB[curve.b.element];
          const avgD = curve.a.depth * (1 - u) + curve.b.depth * u;

          const cg = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
          cg.addColorStop(0, rgba(rgb, 0));
          cg.addColorStop(1, rgba(mixRgb(rgb, starWhite, 0.35), 0.85 * avgD));

          ctx.strokeStyle = cg;
          ctx.lineWidth = q.size * (0.55 + avgD * 0.58);
          ctx.beginPath();
          ctx.moveTo(tail.x, tail.y);
          ctx.lineTo(head.x, head.y);
          ctx.stroke();

          ctx.fillStyle = rgba(starWhite, 0.82 * avgD);
          ctx.beginPath();
          ctx.arc(head.x, head.y, 0.75 + avgD * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 8. Luminous 7-Planet Nodes with Soft Multi-Stop Corona & Collision-Free Labels (P2-1)
      const sortedNodes = [...pNodes].sort((a, b) => a.depth - b.depth);
      const rawLabels: LabelBox2D[] = [];
      for (const p of sortedNodes) {
        const rgb = WX_RGB[p.element];
        const haloR = 13 + p.depth * 12;
        const hg = ctx.createRadialGradient(p.x, p.y, 0.8, p.x, p.y, haloR);
        hg.addColorStop(0, rgba(mixRgb(rgb, starWhite, 0.45), 0.94 * p.depth));
        hg.addColorStop(0.35, rgba(rgb, 0.34 * p.depth));
        hg.addColorStop(1, rgba(rgb, 0));
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fffcf4';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.9 + p.depth * 2.0, 0, Math.PI * 2);
        ctx.fill();

        const fontPx = Math.round(10 + p.depth * 2);
        const labelStr = `${p.glyph} ${p.cn}`;
        ctx.font = `${fontPx}px "PingFang SC", sans-serif`;
        const measuredW = Math.max(36, Math.ceil(ctx.measureText(labelStr).width) + 6);
        rawLabels.push({
          id: p.cn,
          x: p.x,
          y: p.y - (11 + p.depth * 5),
          width: measuredW,
          height: fontPx + 4,
        });
      }

      const resolvedLabels = resolveLabelPositions2D(rawLabels, {
        minX: 10,
        maxX: viewW - 10,
        minY: 48,
        maxY: viewH - 36,
      });

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < sortedNodes.length; i += 1) {
        const p = sortedNodes[i]!;
        const box = resolvedLabels[i]!;
        const fontPx = Math.round(10 + p.depth * 2);
        const dist = Math.hypot(box.x - p.x, box.y - p.y);
        if (dist > 22) {
          ctx.strokeStyle = `rgba(245, 240, 228, ${(0.18 + p.depth * 0.16).toFixed(2)})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(box.x, box.y + box.height * 0.35);
          ctx.stroke();
        }
        ctx.font = `${fontPx}px "PingFang SC", sans-serif`;
        ctx.fillStyle = `rgba(245, 240, 228, ${(0.5 + p.depth * 0.48).toFixed(2)})`;
        ctx.fillText(`${p.glyph} ${p.cn}`, box.x, box.y);
      }
      ctx.restore();

      ctx.restore();
      canvas.dataset.lifefireRendered = sig.fingerprintCode;
    };

    drawFrameImpl = drawFrame;
    drawSnapshotRef.current = () => drawFrame(performance.now(), 0);

    const renderFrame = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(renderFrame);
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      drawFrame(now, dt);
    };

    // Draw an immediate synchronous snapshot frame so top-of-page Poster export never sees a blank canvas
    drawFrame(performance.now(), 0);

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries[0]?.isIntersecting ?? true;
          isVisible = visible;
          if (visible && rafId === 0) {
            lastNow = performance.now();
            rafId = requestAnimationFrame(renderFrame);
          } else if (!visible && rafId !== 0) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { threshold: 0.05 },
      );
      intersectionObserver.observe(frame);
    }

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      drawSnapshotRef.current = null;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', stopDrag);
      canvas.removeEventListener('pointercancel', stopDrag);
    };
  }, []);

  return (
    <div
      ref={frameRef}
      className={`lifefire-stage-frame ${touchRotateEnabled ? 'touch-rotate-on' : ''}`}
      data-fingerprint={signature.fingerprintCode}
    >
      <canvas
        ref={canvasRef}
        className="lifefire-canvas"
        data-lifefire-canvas="true"
        aria-label={`四维生命之火极光曲线动态场：${signature.title}`}
      />

      {!minimal && (
        <div className="lifefire-hud-tl">
          <span
            className="lifefire-fp-pill mono"
            title={`唯一拓扑指纹 · ${signature.fingerprintCode}`}
          >
            <span className="lifefire-fp-label">✦ 唯一拓扑指纹</span>
            <span className="lifefire-fp-sep" aria-hidden="true">
              ·
            </span>
            <span className="lifefire-fp-code">{signature.fingerprintCode}</span>
          </span>
          <span className="lifefire-aspect-note">
            星阵相位：{signature.aspectHarmonyCount} 和谐 · {signature.aspectTensionCount} 张力
          </span>
        </div>
      )}

      <button
        type="button"
        className={`touch-lock-pill lifefire-touch-btn ${touchRotateEnabled ? 'unlocked' : ''}`}
        aria-pressed={touchRotateEnabled}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setTouchRotateEnabled((v) => !v);
        }}
      >
        {touchRotateEnabled ? '✓ 恢复页面滑动' : '🖐 开启拖拽旋转'}
      </button>

      <div className="lifefire-hud-btm" role="status" aria-live="polite">
        {minimal ? (
          touchRotateEnabled ? (
            <span>已开启旋转 · 拖动画面欣赏你的专属图腾</span>
          ) : (
            <span>点右上角可旋转视角 · 每一团星火都因你而独一无二</span>
          )
        ) : touchRotateEnabled ? (
          <>
            <span className="lifefire-hint-desktop">
              已开启拖拽旋转 · 拖动画面探索四维流形（再次点击右上角恢复页面滑动）
            </span>
            <span className="lifefire-hint-mobile">
              已开启拖拽 · 拖动旋转四维视角
            </span>
          </>
        ) : (
          <>
            <span className="lifefire-hint-desktop">
              点击右上角开启拖拽旋转四维视角 · 全曲线丝滑流形 · 每一团生命之火皆为宇宙唯一
            </span>
            <span className="lifefire-hint-mobile">
              点右上角开启拖拽旋转 · 每一团生命之火皆为唯一
            </span>
          </>
        )}
      </div>
    </div>
  );
};
