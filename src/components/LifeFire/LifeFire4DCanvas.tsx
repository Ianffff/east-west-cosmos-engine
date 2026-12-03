import React, { useEffect, useRef, useState } from 'react';
import type { LifeFireSignatureV3, WuXing } from '../../../types/cosmos.schema';

interface LifeFire4DCanvasProps {
  signature: LifeFireSignatureV3;
}

const WX_RGB: Record<WuXing, readonly [number, number, number]> = {
  wood: [89, 209, 150],
  fire: [244, 128, 86],
  earth: [230, 186, 100],
  metal: [228, 235, 245],
  water: [93, 170, 240],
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
}

const QUANTA: readonly QuantaParticle[] = Array.from({ length: 110 }, (_, i) => ({
  idx: i,
  t: (i * 0.173) % 1,
  speed: 0.18 + (i % 6) * 0.045,
  arcBias: ((i % 7) - 3) * 0.11,
  size: 1.0 + (i % 3) * 0.55,
}));

const AMBIENT_DUST: readonly AmbientDust[] = Array.from({ length: 140 }, (_, i) => {
  const a = i * 2.39996;
  const b = (((i * 73) % 100) / 100) * Math.PI;
  const r = 0.85 + (((i * 31) % 100) / 100) * 0.88;
  return {
    v4: [
      Math.sin(b) * Math.cos(a) * r,
      Math.cos(b) * r,
      Math.sin(b) * Math.sin(a) * r,
      Math.cos(a * 1.7) * 0.7,
    ],
    elKey: WX_KEYS[i % 5]!,
    size: 0.65 + (i % 3) * 0.42,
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
): { x: number; y: number; depth: number } {
  const wDist = 2.65;
  const wScale = 1 / Math.max(0.45, wDist - v4[3]);
  const x3 = v4[0] * wScale;
  const y3 = v4[1] * wScale;
  const z3 = v4[2] * wScale;

  const zDist = 3.1;
  const pScale = 1 / Math.max(0.5, zDist - z3);
  const sx = cx + x3 * pScale * scale;
  const sy = cy + y3 * pScale * scale;
  const depth = Math.max(0.08, Math.min(1.0, (wScale * pScale - 0.12) / 0.42));
  return { x: sx, y: sy, depth };
}

function rgba(rgb: readonly [number, number, number], alpha: number): string {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

export const LifeFire4DCanvas: React.FC<LifeFire4DCanvasProps> = ({ signature }) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [touchRotateEnabled, setTouchRotateEnabled] = useState<boolean>(false);

  const signatureRef = useRef<LifeFireSignatureV3>(signature);
  signatureRef.current = signature;

  const touchRotateRef = useRef<boolean>(touchRotateEnabled);
  touchRotateRef.current = touchRotateEnabled;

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
    let dragging = false;
    let lastPtr: { x: number; y: number } | null = null;
    let axw = 0.4;
    let ayw = 0.2;
    let azw = 0.1;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = frame.getBoundingClientRect();
      viewW = Math.max(260, Math.floor(rect.width));
      viewH = Math.max(300, Math.floor(rect.height));
      canvas.width = viewW * dpr;
      canvas.height = viewH * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(frame);

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !touchRotateRef.current) return;
      dragging = true;
      lastPtr = { x: e.clientX, y: e.clientY };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures on synthetic pointer events
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || !lastPtr) return;
      userYaw += (e.clientX - lastPtr.x) * 0.008;
      userPitch = Math.max(-1.25, Math.min(1.25, userPitch + (e.clientY - lastPtr.y) * 0.008));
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

    const renderFrame = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(renderFrame);

      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const t = now / 1000;
      const sig = signatureRef.current;

      axw += dt * sig.xwSpeed;
      ayw += dt * sig.ywSpeed;
      azw += dt * sig.zwSpeed;
      if (!dragging) {
        userYaw += dt * 0.14;
      }

      const cx = viewW / 2;
      const cy = viewH / 2;
      const scale = Math.min(viewW, viewH) * 1.72;

      ctx.clearRect(0, 0, viewW, viewH);

      // 1. Subtle dominant-element atmospheric glow
      const domRgb = WX_RGB[sig.dominantElement];
      const secRgb = WX_RGB[sig.secondaryElement];
      const auraR = Math.min(viewW, viewH) * 0.44;
      const bgG = ctx.createRadialGradient(cx, cy, 4, cx, cy, auraR);
      bgG.addColorStop(0, rgba(domRgb, 0.15));
      bgG.addColorStop(0.48, rgba(secRgb, 0.07));
      bgG.addColorStop(1, 'rgba(6,8,12,0)');
      ctx.fillStyle = bgG;
      ctx.fillRect(0, 0, viewW, viewH);

      // 2. Subtle outer Bagua celestial halo (zero cube wireframe)
      const baguaR = Math.min(viewW, viewH) * 0.43;
      ctx.save();
      ctx.strokeStyle = 'rgba(214, 178, 116, 0.12)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(cx, cy, baguaR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '11px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(214, 178, 116, 0.34)';
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + t * 0.02;
        ctx.fillText(
          BAGUA_GLYPHS[i]!,
          cx + Math.cos(a) * (baguaR + 12),
          cy + Math.sin(a) * (baguaR + 12),
        );
      }
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 3. Fine 4D ambient stardust
      for (let i = 0; i < AMBIENT_DUST.length; i += 1) {
        const sd = AMBIENT_DUST[i]!;
        const r4 = rotate4D(sd.v4, axw * 0.45, ayw * 0.45, azw * 0.45, userYaw, userPitch);
        const p = project4D(r4, cx, cy, scale);
        ctx.fillStyle = rgba(WX_RGB[sd.elKey], p.depth * 0.4);
        ctx.beginPath();
        ctx.arc(p.x, p.y, sd.size * (0.5 + p.depth * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Fine single-pass 4D aurora silk filaments (0.45-1.7px exact locked stroke weight)
      const SEG = 72;
      for (let r = 0; r < sig.ribbons.length; r += 1) {
        const rb = sig.ribbons[r]!;
        const rgb = WX_RGB[rb.element];
        const dir = rb.isCounter ? -1 : 1;

        const localAxw = axw * (0.95 + rb.shell * 0.18) * dir;
        const localAyw = ayw * (0.9 + rb.shell * 0.2);
        const localAzw = azw + rb.phase * 0.25;

        const cB = Math.cos(rb.cliffordBeta);
        const sB = Math.sin(rb.cliffordBeta);
        const baseR = (0.72 + rb.shell * 0.28) * sig.eccentricity;

        const pts: Array<{ x: number; y: number; depth: number }> = [];
        for (let s = 0; s <= SEG; s += 1) {
          const u = (s / SEG) * Math.PI * 2;
          const pAngle = u * sig.knotP + rb.lonAnchorRad * 0.35;
          const qAngle = rb.basePhi + u * sig.knotQ + t * 0.35 * dir;

          const pinch =
            1 +
            Math.sin(u * sig.lobeHarmonic + t * 1.35 * dir + rb.phase) * sig.pinchAmp +
            Math.cos(u * (sig.lobeHarmonic + 2) - t * 2.0 + rb.lonAnchorRad) *
              (sig.pinchAmp * 0.55 * sig.clashScore);

          const x = cB * Math.cos(pAngle) * baseR * pinch;
          const y = cB * Math.sin(pAngle) * baseR * pinch;
          const z = sB * Math.cos(qAngle) * baseR * pinch;
          const w = sB * Math.sin(qAngle) * baseR * pinch;

          const r4 = rotate4D([x, y, z, w], localAxw, localAyw, localAzw, userYaw, userPitch);
          pts.push(project4D(r4, cx, cy, scale));
        }

        for (let s = 0; s < SEG; s += 2) {
          const p0 = pts[s]!;
          const p1 = pts[s + 1]!;
          const p2 = pts[s + 2] ?? pts[0]!;
          const avgD = (p0.depth + p1.depth + p2.depth) / 3;
          const alpha = (0.055 + avgD * 0.29) * (0.72 + rb.weightNorm * 0.45);
          const lw = Math.min(1.7, (0.45 + avgD * 1.15) * (0.82 + rb.weightNorm * 0.2));

          ctx.strokeStyle = rgba(rgb, alpha);
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
          ctx.stroke();
        }
      }

      // 5. Breathing living-fire heart
      const pulse = 1 + Math.sin(t * 2.1) * 0.12;
      const coreR = Math.min(viewW, viewH) * 0.085 * pulse;
      const coreG = ctx.createRadialGradient(cx, cy, 1, cx, cy, coreR);
      coreG.addColorStop(0, 'rgba(255, 250, 236, 0.78)');
      coreG.addColorStop(0.35, rgba(domRgb, 0.35));
      coreG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();

      // 6. Real birth-moment 7 planets exchanging energy inside 4D space
      const pNodes = sig.planets4D.map((p, idx) => {
        const drift = t * (0.14 + idx * 0.015);
        const c = Math.cos(drift);
        const s = Math.sin(drift);
        const evolved: [number, number, number, number] = [
          p.v4[0] * c - p.v4[2] * s,
          p.v4[1],
          p.v4[0] * s + p.v4[2] * c,
          p.v4[3],
        ];
        const r4 = rotate4D(evolved, axw * 0.65, ayw * 0.65, azw * 0.65, userYaw, userPitch);
        return { ...p, ...project4D(r4, cx, cy, scale) };
      });

      sig.links.forEach((link, lIdx) => {
        const a = pNodes[link.fromIndex];
        const b = pNodes[link.toIndex];
        if (!a || !b) return;
        const rgbA = WX_RGB[a.element];
        const rgbB = WX_RGB[b.element];
        const avgD = (a.depth + b.depth) * 0.5;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const isTension = link.kind === 'tension';
        const pull = isTension ? 0.14 : 0.42;
        const jitter = isTension
          ? Math.sin(t * 5.2 + lIdx * 2.1) * 7
          : Math.sin(t * 1.4 + lIdx) * 4;
        const cpx = cx + (mx - cx) * pull + jitter;
        const cpy = cy + (my - cy) * pull - jitter;

        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, rgba(rgbA, (isTension ? 0.48 : 0.34) * avgD));
        grad.addColorStop(
          0.5,
          isTension ? rgba([255, 226, 175], 0.42 * avgD) : rgba(WX_RGB.earth, 0.26 * avgD),
        );
        grad.addColorStop(1, rgba(rgbB, (isTension ? 0.48 : 0.34) * avgD));

        ctx.strokeStyle = grad;
        ctx.lineWidth = (isTension ? 1.15 : 0.85) * (0.6 + avgD * 0.6);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
        ctx.stroke();

        if (isTension && avgD > 0.58) {
          const sx = 0.25 * a.x + 0.5 * cpx + 0.25 * b.x;
          const sy = 0.25 * a.y + 0.5 * cpy + 0.25 * b.y;
          const sr = 7 + Math.sin(t * 6 + lIdx) * 2.5;
          const sg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, sr);
          sg.addColorStop(0, 'rgba(255, 240, 200, 0.65)');
          sg.addColorStop(1, 'rgba(244, 128, 86, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      if (sig.links.length > 0) {
        for (let qi = 0; qi < QUANTA.length; qi += 1) {
          const q = QUANTA[qi]!;
          const link = sig.links[q.idx % sig.links.length]!;
          const a = pNodes[link.fromIndex];
          const b = pNodes[link.toIndex];
          if (!a || !b) continue;
          const isTension = link.kind === 'tension';
          const u = (q.t + t * q.speed * (isTension ? 1.45 : 0.88)) % 1;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const cpx = cx + (mx - cx) * (isTension ? 0.16 : 0.42) - dy * q.arcBias;
          const cpy = cy + (my - cy) * (isTension ? 0.16 : 0.42) + dx * q.arcBias;
          const inv = 1 - u;
          const px = inv * inv * a.x + 2 * inv * u * cpx + u * u * b.x;
          const py = inv * inv * a.y + 2 * inv * u * cpy + u * u * b.y;
          const rgb = u < 0.5 ? WX_RGB[a.element] : WX_RGB[b.element];
          const avgD = a.depth * inv + b.depth * u;

          ctx.fillStyle = rgba(rgb, 0.85 * avgD);
          ctx.beginPath();
          ctx.arc(px, py, q.size * (0.55 + avgD * 0.65), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const sortedNodes = [...pNodes].sort((a, b) => a.depth - b.depth);
      for (const p of sortedNodes) {
        const rgb = WX_RGB[p.element];
        const haloR = 12 + p.depth * 11;
        const hg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, haloR);
        hg.addColorStop(0, rgba(rgb, 0.92 * p.depth));
        hg.addColorStop(0.38, rgba(rgb, 0.34 * p.depth));
        hg.addColorStop(1, rgba(rgb, 0));
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fffaf0';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.0 + p.depth * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = `${Math.round(10 + p.depth * 2)}px "PingFang SC", sans-serif`;
        ctx.fillStyle = `rgba(243, 237, 224, ${(0.42 + p.depth * 0.54).toFixed(2)})`;
        ctx.textAlign = 'center';
        ctx.fillText(`${p.glyph} ${p.cn}`, p.x, p.y - (8 + p.depth * 5));
        ctx.restore();
      }

      ctx.restore();
    };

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
        style={{ touchAction: touchRotateEnabled ? 'none' : 'pan-y' }}
        role="img"
        aria-label={`生命之火四维极光游丝动态能量场 · ${signature.title}`}
      />

      <div className="lifefire-hud-tl">
        <span className="lifefire-fp-pill">✦ 唯一拓扑指纹 · {signature.fingerprintCode}</span>
        <span className="lifefire-aspect-note">
          星阵相位：{signature.aspectHarmonyCount} 和谐 · {signature.aspectTensionCount} 张力
        </span>
      </div>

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

      <div className="lifefire-hud-btm">
        桌面端直接拖拽旋转四维视角 · 每一团生命之火皆为宇宙唯一
      </div>
    </div>
  );
};
