import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  BirthEphemerisSnapshot,
  EastWestWheelAlignment,
  SolarSystemBodyId,
} from '../../../types/cosmos.schema';
import {
  BODY_DISPLAY_META,
  KNOWLEDGE_DICT,
  ZODIAC_GLYPHS,
} from '../../ui/cosmosClient';

export type SolarSystemCameraPreset = 'panorama45' | 'top_polar' | 'ecliptic_side';

export interface SolarSystem3DCanvasProps {
  ephemeris: BirthEphemerisSnapshot;
  wheelAlignment: EastWestWheelAlignment;
  selectedBody: SolarSystemBodyId | null;
  onSelectBody: (body: SolarSystemBodyId) => void;
  /** V5.1: Minimalist visual easter egg hides camera preset control strip */
  compact?: boolean;
}

const ORBIT_PLANETS: readonly Exclude<SolarSystemBodyId, 'Sun' | 'Moon'>[] = [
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

/**
 * NASA JPL J2000 Heliocentric Ecliptic Orbital Elements for authentic 3D inclined orbits.
 * Ensures every planet (notably Pluto at 17.14° inclination & e=0.249) rides directly on its tilted orbit.
 */
const ORBIT_ELEMENTS: Record<
  Exclude<SolarSystemBodyId, 'Sun' | 'Moon'>,
  { incDeg: number; nodeDeg: number; aAu: number; ecc: number; periLonDeg: number }
> = {
  Mercury: { incDeg: 7.005, nodeDeg: 48.331, aAu: 0.387, ecc: 0.2056, periLonDeg: 77.456 },
  Venus: { incDeg: 3.395, nodeDeg: 76.68, aAu: 0.723, ecc: 0.0068, periLonDeg: 131.533 },
  Earth: { incDeg: 0.0, nodeDeg: 0.0, aAu: 1.0, ecc: 0.0167, periLonDeg: 102.947 },
  Mars: { incDeg: 1.85, nodeDeg: 49.558, aAu: 1.524, ecc: 0.0934, periLonDeg: 336.041 },
  Jupiter: { incDeg: 1.303, nodeDeg: 100.464, aAu: 5.204, ecc: 0.0489, periLonDeg: 14.754 },
  Saturn: { incDeg: 2.489, nodeDeg: 113.665, aAu: 9.583, ecc: 0.0565, periLonDeg: 92.432 },
  Uranus: { incDeg: 0.773, nodeDeg: 74.006, aAu: 19.218, ecc: 0.0472, periLonDeg: 170.964 },
  Neptune: { incDeg: 1.77, nodeDeg: 131.784, aAu: 30.11, ecc: 0.0086, periLonDeg: 44.971 },
  Pluto: { incDeg: 17.142, nodeDeg: 110.299, aAu: 39.482, ecc: 0.2488, periLonDeg: 224.067 },
};

const CAMERA_PRESETS: Record<
  SolarSystemCameraPreset,
  { label: string; pos: [number, number, number] }
> = {
  panorama45: { label: '45° 太阳系全景', pos: [0, 7.6, 11.8] },
  top_polar: { label: '极轴顶视', pos: [0, 15.2, 0.9] },
  ecliptic_side: { label: '黄道倾角侧视', pos: [0.6, 2.4, 14.2] },
};

/**
 * Scales 3D camera distance smoothly for narrow mobile viewports so the full bronze
 * armillary outer ring and Pluto's 17° inclined label never clip horizontally on 390–430px screens.
 */
export function getResponsiveCameraPos(
  preset: SolarSystemCameraPreset,
  width: number,
  height: number,
): [number, number, number] {
  const [x, y, z] = CAMERA_PRESETS[preset].pos;
  const aspect = width / Math.max(1, height);
  // Three.js PerspectiveCamera uses vertical FOV; narrow portrait/square canvases shrink horizontal FOV.
  // Scale distance inversely with aspect so the entire outer bronze ring & Pluto label stay unclipped on 390–430px screens.
  const baseFactor = aspect < 1.55 ? 1.62 / Math.max(0.78, aspect) : 1.0;
  const mobileFloor = width < 560 ? (preset === 'panorama45' ? 1.72 : 1.58) : 1.0;
  const scale = Math.min(1.9, Math.max(1.0, baseFactor, mobileFloor));
  return [x * scale, y * scale, z * scale];
}

const CARDINAL_SOLAR_TERMS = [
  { deg: 0, label: '春分 · 0°' },
  { deg: 90, label: '夏至 · 90°' },
  { deg: 180, label: '秋分 · 180°' },
  { deg: 270, label: '冬至 · 270°' },
] as const;

const BAGUA_OUTER_ITEMS = [
  { glyph: '☳', name: '震', deg: 0 },
  { glyph: '☴', name: '巽', deg: 45 },
  { glyph: '☲', name: '离', deg: 90 },
  { glyph: '☷', name: '坤', deg: 135 },
  { glyph: '☱', name: '兑', deg: 180 },
  { glyph: '☰', name: '乾', deg: 225 },
  { glyph: '☵', name: '坎', deg: 270 },
  { glyph: '☶', name: '艮', deg: 315 },
] as const;

const OBLIQUITY_RAD = (23.44 * Math.PI) / 180;

let cachedSolarWebGLSupport: boolean | null = null;

function canInitializeWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (cachedSolarWebGLSupport !== null) {
    return cachedSolarWebGLSupport;
  }
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    cachedSolarWebGLSupport = Boolean(gl);
    return cachedSolarWebGLSupport;
  } catch {
    cachedSolarWebGLSupport = false;
    return false;
  }
}

function auToRadius3D(distanceAu: number): number {
  const minR = 1.32;
  const maxR = 5.48;
  const norm = Math.log1p(Math.max(0, distanceAu) * 2.05) / Math.log1p(49.5 * 2.05);
  return minR + norm * (maxR - minR);
}

/**
 * True heliocentric ecliptic-of-date 3D position at authentic 1:1 orbital inclination.
 * Counter-clockwise prograde orbit viewed from Ecliptic North (+Y).
 */
function heliocentricPosition3D(
  lonDeg: number,
  latDeg: number,
  distanceAu: number,
): THREE.Vector3 {
  const r = auToRadius3D(distanceAu);
  const lonRad = (lonDeg * Math.PI) / 180;
  const clampedLat = Math.max(-21, Math.min(21, latDeg));
  const latRad = (clampedLat * Math.PI) / 180;
  const rCos = r * Math.cos(latRad);
  return new THREE.Vector3(rCos * Math.cos(lonRad), r * Math.sin(latRad), -rCos * Math.sin(lonRad));
}

function keplerOrbitAu(
  lonDeg: number,
  el: { aAu: number; ecc: number; periLonDeg: number },
): number {
  const nuRad = ((lonDeg - el.periLonDeg) * Math.PI) / 180;
  const p = el.aAu * (1 - el.ecc * el.ecc);
  return p / Math.max(0.2, 1 + el.ecc * Math.cos(nuRad));
}

function keplerOrbitLatDeg(
  lonDeg: number,
  el: { incDeg: number; nodeDeg: number },
): number {
  if (el.incDeg === 0) return 0;
  const incRad = (el.incDeg * Math.PI) / 180;
  const dLonRad = ((lonDeg - el.nodeDeg) * Math.PI) / 180;
  return (Math.atan(Math.tan(incRad) * Math.sin(dLonRad)) * 180) / Math.PI;
}

function computeTiltedOrbitPoints(
  body: Exclude<SolarSystemBodyId, 'Sun' | 'Moon'>,
  liveLonDeg: number,
  liveLatDeg: number,
  liveDistanceAu: number,
): THREE.Vector3[] {
  const el = ORBIT_ELEMENTS[body];
  const predR = auToRadius3D(keplerOrbitAu(liveLonDeg, el));
  const liveR = auToRadius3D(liveDistanceAu);
  const deltaR = liveR - predR;

  const predLat = keplerOrbitLatDeg(liveLonDeg, el);
  const deltaLat = Math.max(-2.5, Math.min(2.5, liveLatDeg - predLat));

  const pts: THREE.Vector3[] = [];
  for (let deg = 0; deg <= 360; deg += 3) {
    const baseR = auToRadius3D(keplerOrbitAu(deg, el)) + deltaR;
    const latDeg = Math.max(-21, Math.min(21, keplerOrbitLatDeg(deg, el) + deltaLat));
    const lonRad = (deg * Math.PI) / 180;
    const latRad = (latDeg * Math.PI) / 180;
    const rCos = baseR * Math.cos(latRad);
    pts.push(new THREE.Vector3(rCos * Math.cos(lonRad), baseR * Math.sin(latRad), -rCos * Math.sin(lonRad)));
  }
  return pts;
}

/**
 * Real-time 3D Procedural GLSL Solar Plasma Photosphere Shader.
 * Samples 3D object-space coordinates directly -> ZERO pole pinching, ZERO polka-dot texture artifacts!
 */
function createSolarPlasmaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vObjPos;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vObjPos = normalize(position);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vObjPos;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(
            mix(hash3(i + vec3(0.0, 0.0, 0.0)), hash3(i + vec3(1.0, 0.0, 0.0)), f.x),
            mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x),
            f.y
          ),
          mix(
            mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x),
            mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x),
            f.y
          ),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p = p * 2.07 + vec3(0.13, -0.17, 0.21);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 p = vObjPos * 3.4;
        float drift = uTime * 0.16;
        float n1 = fbm(p + vec3(drift, -drift * 0.6, drift * 0.4));
        float n2 = fbm(p * 1.9 + vec3(-drift * 0.7, n1 * 1.4, drift * 0.5));
        float plasma = clamp(n1 * 0.55 + n2 * 0.55, 0.0, 1.0);

        vec3 deepOrange = vec3(0.86, 0.34, 0.08);
        vec3 goldPlasma = vec3(0.99, 0.69, 0.24);
        vec3 brightCore = vec3(1.0, 0.96, 0.78);

        vec3 col = mix(deepOrange, goldPlasma, smoothstep(0.24, 0.64, plasma));
        col = mix(col, brightCore, smoothstep(0.62, 0.92, plasma));

        // Authentic solar limb darkening + incandescent corona rim
        float ndotv = clamp(dot(normalize(vNormalView), normalize(vViewDir)), 0.0, 1.0);
        float limb = pow(ndotv, 0.35);
        float coronaRim = pow(1.0 - ndotv, 2.6);
        col = col * (0.76 + 0.32 * limb) + vec3(1.0, 0.78, 0.36) * coronaRim * 0.55;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createGlowTexture(innerRgb = '255, 250, 224', midRgb = '246, 188, 92', outerRgb = '218, 126, 42'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(80, 80, 2, 80, 80, 80);
    g.addColorStop(0, `rgba(${innerRgb}, 1)`);
    g.addColorStop(0.24, `rgba(${midRgb}, 0.82)`);
    g.addColorStop(0.56, `rgba(${outerRgb}, 0.24)`);
    g.addColorStop(1, `rgba(${outerRgb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 160, 160);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Smooth 3D-harmonic seamless spherical value noise (pole-safe! evaluates on unit sphere (x,y,z)).
 */
function sphereNoise(nx: number, ny: number, nz: number, seed: number): number {
  const a = Math.sin(nx * 5.2 + ny * 3.1 + seed) * Math.cos(nz * 4.7 - ny * 2.8 + seed * 1.3);
  const b = Math.sin(nx * 11.4 - nz * 9.6 + seed * 2.1) * Math.cos(ny * 10.3 + nx * 6.5);
  const c = Math.sin((nx + ny + nz) * 18.0 + seed * 0.7) * 0.35;
  return 0.5 + 0.3 * a + 0.14 * b + 0.06 * c;
}

/**
 * High-resolution pole-safe seamless spherical CanvasTexture generator for every planet.
 * Evaluates in 3D sphere coordinates (nx, ny, nz) so there is ZERO seam and ZERO pole pinching!
 */
function createPlanetTexture(body: Exclude<SolarSystemBodyId, 'Sun'>): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(W, H);
    const data = img.data;

    for (let y = 0; y < H; y += 1) {
      const v = (y + 0.5) / H;
      const theta = v * Math.PI; // 0 = north pole, PI = south pole
      const sinT = Math.sin(theta);
      const ny = Math.cos(theta);
      const absLat = Math.abs(ny);

      for (let x = 0; x < W; x += 1) {
        const u = (x + 0.5) / W;
        const phi = u * Math.PI * 2;
        const nx = sinT * Math.cos(phi);
        const nz = sinT * Math.sin(phi);

        let r = 160;
        let g = 160;
        let b = 160;

        if (body === 'Earth') {
          const cont = sphereNoise(nx * 0.9, ny * 0.9, nz * 0.9, 1.4);
          const cloud = sphereNoise(nx * 1.6 + 0.4, ny * 1.5, nz * 1.6, 8.2);
          if (absLat > 0.87 + (cont - 0.5) * 0.08) {
            r = 224; g = 236; b = 244; // Polar ice
          } else if (cont > 0.54) {
            const arid = sphereNoise(nx * 1.8, ny * 1.8, nz * 1.8, 3.7);
            r = 72 + arid * 92;
            g = 128 + (1 - arid) * 32;
            b = 76 + arid * 16;
          } else {
            const depth = Math.max(0, Math.min(1, cont / 0.54));
            r = 18 + depth * 22;
            g = 64 + depth * 48;
            b = 118 + depth * 46;
          }
          if (cloud > 0.63) {
            const ca = Math.min(0.75, (cloud - 0.63) * 3.2);
            r = r * (1 - ca) + 242 * ca;
            g = g * (1 - ca) + 248 * ca;
            b = b * (1 - ca) + 255 * ca;
          }
        } else if (body === 'Jupiter') {
          const swirl = (sphereNoise(nx * 1.7, ny * 2.4, nz * 1.7, 2.2) - 0.5) * 0.14;
          const bandY = ny + swirl;
          const b1 = Math.sin(bandY * 18.0);
          const b2 = Math.cos(bandY * 9.5 + 0.6);
          const mix = 0.5 + 0.32 * b1 + 0.18 * b2;
          r = 168 + mix * 74;
          g = 118 + mix * 94;
          b = 84 + mix * 86;
          // Soft Great Red Spot
          const dSpot = Math.hypot((u - 0.62) * 3.2, (v - 0.62) * 5.8);
          if (dSpot < 0.36) {
            const sf = Math.cos((dSpot / 0.36) * Math.PI * 0.5);
            const s2 = sf * sf;
            r = r * (1 - s2 * 0.72) + 206 * s2 * 0.72;
            g = g * (1 - s2 * 0.72) + 92 * s2 * 0.72;
            b = b * (1 - s2 * 0.72) + 60 * s2 * 0.72;
          }
        } else if (body === 'Saturn') {
          const swirl = (sphereNoise(nx * 1.4, ny * 2.0, nz * 1.4, 4.1) - 0.5) * 0.06;
          const b1 = Math.sin((ny + swirl) * 14.0);
          const mix = 0.5 + 0.35 * b1;
          r = 192 + mix * 48;
          g = 166 + mix * 52;
          b = 114 + mix * 50;
        } else if (body === 'Mars') {
          const n = sphereNoise(nx * 1.4, ny * 1.4, nz * 1.4, 5.5);
          if (absLat > 0.91) {
            r = 236; g = 226; b = 216;
          } else {
            r = 148 + n * 76;
            g = 68 + n * 50;
            b = 42 + n * 28;
          }
        } else if (body === 'Venus') {
          const n = sphereNoise(nx * 1.3, ny * 2.1, nz * 1.3, 6.4);
          const band = 0.5 + 0.5 * Math.sin(ny * 8.0 + n * 3.2);
          r = 212 + band * 34;
          g = 186 + band * 40;
          b = 132 + band * 44;
        } else if (body === 'Mercury' || body === 'Moon') {
          const n = sphereNoise(nx * 2.3, ny * 2.3, nz * 2.3, body === 'Moon' ? 9.1 : 3.3);
          const fine = sphereNoise(nx * 4.5, ny * 4.5, nz * 4.5, 1.9);
          const shade = 0.45 + n * 0.38 + (fine - 0.5) * 0.22;
          if (body === 'Moon') {
            r = 152 + shade * 82;
            g = 158 + shade * 82;
            b = 168 + shade * 82;
          } else {
            r = 128 + shade * 76;
            g = 134 + shade * 74;
            b = 144 + shade * 72;
          }
        } else if (body === 'Uranus') {
          const band = 0.5 + 0.5 * Math.cos(ny * 5.0);
          r = 116 + band * 56;
          g = 202 + band * 34;
          b = 216 + band * 28;
        } else if (body === 'Neptune') {
          const n = sphereNoise(nx * 1.6, ny * 2.4, nz * 1.6, 7.7);
          const band = 0.5 + 0.5 * Math.sin(ny * 10.0 + n * 2.0);
          r = 44 + band * 42;
          g = 86 + band * 58;
          b = 176 + band * 56;
        } else {
          // Pluto: organic frozen nitrogen heart + dark tholin plains
          const n = sphereNoise(nx * 1.5, ny * 1.5, nz * 1.5, 2.8);
          const dHeart = Math.hypot((u - 0.5) * 3.4, (v - 0.52) * 3.2);
          const heart = dHeart < 0.45 ? Math.pow(Math.cos((dHeart / 0.45) * Math.PI * 0.5), 1.6) : 0;
          r = (118 + n * 62) * (1 - heart * 0.72) + 232 * heart * 0.72;
          g = (96 + n * 52) * (1 - heart * 0.72) + 220 * heart * 0.72;
          b = (82 + n * 44) * (1 - heart * 0.72) + 204 * heart * 0.72;
        }

        const idx = (y * W + x) * 4;
        data[idx] = Math.max(0, Math.min(255, Math.round(r)));
        data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSaturnRingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, 'rgba(196, 168, 118, 0)');
    g.addColorStop(0.14, 'rgba(218, 192, 138, 0.52)');
    g.addColorStop(0.45, 'rgba(240, 218, 166, 0.88)');
    g.addColorStop(0.62, 'rgba(194, 168, 120, 0.72)');
    g.addColorStop(0.68, 'rgba(20, 22, 30, 0.08)'); // Cassini division
    g.addColorStop(0.75, 'rgba(226, 200, 146, 0.68)');
    g.addColorStop(0.92, 'rgba(190, 164, 118, 0.35)');
    g.addColorStop(1, 'rgba(190, 164, 118, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTextSprite(
  text: string,
  color: string,
  fontSizePx = 24,
  bgColor = 'rgba(11, 14, 21, 0.78)',
  borderColor = 'rgba(209, 174, 112, 0.42)',
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 256;
  canvas.height = 72;

  if (ctx) {
    ctx.font = `600 ${fontSizePx}px "Noto Serif SC", "PingFang SC", sans-serif`;
    const metrics = ctx.measureText(text);
    const boxW = Math.min(248, Math.max(66, Math.ceil(metrics.width + 30)));
    const boxH = Math.min(64, fontSizePx + 18);
    const bx = (canvas.width - boxW) / 2;
    const by = (canvas.height - boxH) / 2;

    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.16, 0.32, 1);
  return sprite;
}

function buildStarfield(): THREE.Points {
  const count = 520;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color('#f7e6c4'),
    new THREE.Color('#dbe8ff'),
    new THREE.Color('#fff9ed'),
    new THREE.Color('#e8c896'),
  ];
  for (let i = 0; i < count; i += 1) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
    const r = 24 + (i % 13) * 1.45;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const col = palette[i % palette.length]!;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(
    geom,
    new THREE.PointsMaterial({
      size: 0.095,
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
    }),
  );
}

interface DynamicSolarNode {
  mesh: THREE.Mesh;
  label: THREE.Sprite;
  selectionHalo: THREE.Sprite;
  orbitLine: THREE.Line;
  orbitAttr: THREE.BufferAttribute;
  dropLine: THREE.Line;
  dropAttr: THREE.BufferAttribute;
  footRing: THREE.Mesh;
}

function buildUnifiedArmillaryFrame(scene: THREE.Scene): void {
  const outerR = 6.18;
  const innerR = 5.82;
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xcfa96c,
    metalness: 0.76,
    roughness: 0.3,
  });
  const bronzeSubtle = new THREE.MeshStandardMaterial({
    color: 0x8d754d,
    metalness: 0.6,
    roughness: 0.42,
  });
  const equatorMat = new THREE.MeshStandardMaterial({
    color: 0x6794ba,
    metalness: 0.55,
    roughness: 0.4,
    transparent: true,
    opacity: 0.42,
  });

  // 1. Primary Double Bronze Ecliptic Ring
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(outerR, 0.044, 14, 160), bronzeMat);
  ringOuter.rotation.x = Math.PI / 2;
  scene.add(ringOuter);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(innerR, 0.018, 12, 160), bronzeSubtle);
  ringInner.rotation.x = Math.PI / 2;
  scene.add(ringInner);

  // 2. Tilted 23.44° Celestial Equator Ring
  const celestialEquator = new THREE.Mesh(
    new THREE.TorusGeometry(outerR + 0.12, 0.016, 12, 160),
    equatorMat,
  );
  celestialEquator.rotation.x = Math.PI / 2 - OBLIQUITY_RAD;
  scene.add(celestialEquator);

  // 3. Subtle Equinox & Solstice axes
  const axisMat = new THREE.LineBasicMaterial({
    color: 0x72a1c9,
    transparent: true,
    opacity: 0.2,
  });
  scene.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-outerR, 0, 0),
        new THREE.Vector3(outerR, 0, 0),
      ]),
      axisMat,
    ),
  );
  scene.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, -outerR),
        new THREE.Vector3(0, 0, outerR),
      ]),
      axisMat,
    ),
  );

  // 4. Fine 72-step 5° / 15° Solar-Term & 30° Zodiac Graduation Ticks
  const majorTickMat = new THREE.LineBasicMaterial({ color: 0xd9b87a, transparent: true, opacity: 0.58 });
  const minorTickMat = new THREE.LineBasicMaterial({ color: 0x9b8257, transparent: true, opacity: 0.3 });
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isZodiac = deg % 30 === 0;
    const isTerm = deg % 15 === 0;
    const rIn = isZodiac ? innerR : isTerm ? innerR + 0.1 : innerR + 0.22;
    const p1 = new THREE.Vector3(Math.cos(rad) * rIn, 0, -Math.sin(rad) * rIn);
    const p2 = new THREE.Vector3(Math.cos(rad) * outerR, 0, -Math.sin(rad) * outerR);
    scene.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([p1, p2]),
        isZodiac ? majorTickMat : minorTickMat,
      ),
    );
  }

  // 5. 12 Zodiac Sign Badges (P2-1: larger crisp legibility on desktop & mobile)
  for (let i = 0; i < 12; i += 1) {
    const sector = KNOWLEDGE_DICT.zodiacSectors[i]!;
    const midRad = ((i * 30 + 15) * Math.PI) / 180;
    const glyph = ZODIAC_GLYPHS[sector.zodiacId as keyof typeof ZODIAC_GLYPHS];
    const zSp = createTextSprite(`${glyph} ${sector.zodiacCn.slice(0, 2)}`, '#e4d2ad', 27);
    zSp.position.set(Math.cos(midRad) * 6.56, 0.18, -Math.sin(midRad) * 6.56);
    zSp.scale.set(1.12, 0.32, 1);
    scene.add(zSp);
  }

  // 6. 4 Cardinal Equinox / Solstice Pillars
  for (const term of CARDINAL_SOLAR_TERMS) {
    const rad = (term.deg * Math.PI) / 180;
    const sp = createTextSprite(term.label, '#f7dfa8', 28, 'rgba(13, 17, 25, 0.9)');
    sp.position.set(Math.cos(rad) * 7.16, 0.52, -Math.sin(rad) * 7.16);
    sp.scale.set(1.34, 0.38, 1);
    scene.add(sp);
  }

  // 7. Cleanly Spaced Outer Later-Heaven Bagua Halo (well clear of Zodiac labels)
  for (const bg of BAGUA_OUTER_ITEMS) {
    const rad = (bg.deg * Math.PI) / 180;
    const sp = createTextSprite(
      `${bg.glyph} ${bg.name}`,
      '#cbb07c',
      24,
      'rgba(10, 13, 20, 0.64)',
      'rgba(184, 154, 102, 0.3)',
    );
    sp.position.set(Math.cos(rad) * 7.76, -0.54, -Math.sin(rad) * 7.76);
    sp.scale.set(0.9, 0.26, 1);
    scene.add(sp);
  }
}

function disposeSceneResources(scene: THREE.Scene): void {
  const disposedMats = new Set<THREE.Material>();
  const disposedTex = new Set<THREE.Texture>();
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!disposedMats.has(m)) {
          const mapMat = m as THREE.MeshStandardMaterial;
          if (mapMat.map && !disposedTex.has(mapMat.map)) {
            mapMat.map.dispose();
            disposedTex.add(mapMat.map);
          }
          m.dispose();
          disposedMats.add(m);
        }
      }
    }
    if (obj instanceof THREE.Sprite) {
      if (obj.material.map && !disposedTex.has(obj.material.map)) {
        obj.material.map.dispose();
        disposedTex.add(obj.material.map);
      }
      obj.material.dispose();
    }
  });
}

export const SolarSystem3DCanvas: React.FC<SolarSystem3DCanvasProps> = ({
  ephemeris,
  selectedBody,
  onSelectBody,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<SolarSystemCameraPreset>('panorama45');
  const [webglReady, setWebglReady] = useState<boolean>(() => canInitializeWebGL());
  const [touchRotateEnabled, setTouchRotateEnabled] = useState<boolean>(false);

  const cameraPresetRef = useRef<SolarSystemCameraPreset>(cameraPreset);
  cameraPresetRef.current = cameraPreset;
  const touchRotateRef = useRef<boolean>(touchRotateEnabled);
  touchRotateRef.current = touchRotateEnabled;
  const onSelectBodyRef = useRef(onSelectBody);
  onSelectBodyRef.current = onSelectBody;
  const ephemerisRef = useRef(ephemeris);
  ephemerisRef.current = ephemeris;

  const sceneRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    domElement: HTMLCanvasElement;
    targetCamPos: THREE.Vector3 | null;
    sunMaterial: THREE.ShaderMaterial;
    sunSelectionHalo: THREE.Sprite;
    moonSelectionHalo: THREE.Sprite;
    sunMesh: THREE.Mesh;
    sunGlow: THREE.Sprite;
    planetNodes: Map<Exclude<SolarSystemBodyId, 'Sun' | 'Moon'>, DynamicSolarNode>;
    moonMesh: THREE.Mesh;
    moonOrbit: THREE.Line;
    earthSunRayAttr: THREE.BufferAttribute;
    earthSunRayPositions: Float32Array;
  } | null>(null);

  // Sync mobile touch-action directly on WebGL <canvas>
  useEffect(() => {
    const st = sceneRef.current;
    if (!st) return;
    const isCoarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);
    const allowControls = !isCoarse || touchRotateEnabled;
    st.controls.enabled = allowControls;
    st.domElement.style.touchAction = allowControls ? 'none' : 'pan-y';
  }, [touchRotateEnabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !webglReady) return undefined;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      cachedSolarWebGLSupport = false;
      setWebglReady(false);
      return undefined;
    }

    const width = Math.max(280, container.clientWidth);
    const height = Math.max(320, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
    const initPos = getResponsiveCameraPos(cameraPresetRef.current, width, height);
    camera.position.set(initPos[0], initPos[1], initPos[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.068;
    controls.enablePan = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 34;
    controls.target.set(0, 0, 0);
    const isCoarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);
    const allowControls = !isCoarse || touchRotateRef.current;
    controls.enabled = allowControls;
    renderer.domElement.style.touchAction = allowControls ? 'none' : 'pan-y';
    controls.update();

    scene.add(new THREE.AmbientLight(0xdcd6c8, 0.65));
    const sunLight = new THREE.PointLight(0xffdfa0, 2.8, 42, 0.78);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight(0x7caad4, 0.55);
    rimLight.position.set(-9, 12, -9);
    scene.add(rimLight);

    scene.add(buildStarfield());
    buildUnifiedArmillaryFrame(scene);

    const clickableMeshes: THREE.Object3D[] = [];
    const selectGlowTex = createGlowTexture('255, 248, 220', '244, 212, 134', '214, 164, 72');

    // 1. Real-Time GLSL Fiery Solar Plasma Sun at Heliocentric Origin (0, 0, 0)
    const sunMaterial = createSolarPlasmaMaterial();
    const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(0.58, 48, 36), sunMaterial);
    sunMesh.userData = { bodyId: 'Sun' as SolarSystemBodyId };
    scene.add(sunMesh);
    clickableMeshes.push(sunMesh);

    const sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('255, 246, 206', '248, 174, 72', '214, 96, 28'),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    sunGlow.scale.set(2.95, 2.95, 1);
    scene.add(sunGlow);

    const sunSelectionHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: selectGlowTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    );
    sunSelectionHalo.scale.set(1.9, 1.9, 1);
    scene.add(sunSelectionHalo);

    // 2. Solar System Planets + True 3D Tilted Elliptical Orbits + Ecliptic Drop-Stems
    const planetNodes = new Map<Exclude<SolarSystemBodyId, 'Sun' | 'Moon'>, DynamicSolarNode>();
    for (const body of ORBIT_PLANETS) {
      const meta = BODY_DISPLAY_META[body];
      const helio = ephemerisRef.current.heliocentric[body];
      const isOuter = meta.isOuterEraOnly;
      const orbitColor =
        body === 'Pluto'
          ? 0xc49f74
          : isOuter
            ? 0x7ba0b8
            : body === 'Earth'
              ? 0x67b5a4
              : 0xc9a66b;

      const initPts = computeTiltedOrbitPoints(
        body,
        helio.longitudeDeg,
        helio.latitudeDeg,
        helio.distanceAu,
      );
      const orbitGeom = new THREE.BufferGeometry().setFromPoints(initPts);
      const orbitAttr = orbitGeom.getAttribute('position') as THREE.BufferAttribute;
      const orbitMat = isOuter
        ? new THREE.LineDashedMaterial({
            color: orbitColor,
            dashSize: 0.24,
            gapSize: 0.16,
            transparent: true,
            opacity: body === 'Pluto' ? 0.52 : 0.36,
          })
        : new THREE.LineBasicMaterial({
            color: orbitColor,
            transparent: true,
            opacity: body === 'Earth' ? 0.44 : 0.3,
          });
      const orbitLine = new THREE.Line(orbitGeom, orbitMat);
      if (isOuter) orbitLine.computeLineDistances();
      scene.add(orbitLine);

      // Vertical Ecliptic Drop-Stem + Foot Ring for inclined orbits (Pluto 17.1°, Mercury 7°, etc.)
      const dropPositions = new Float32Array(6);
      const dropGeom = new THREE.BufferGeometry();
      const dropAttr = new THREE.BufferAttribute(dropPositions, 3);
      dropGeom.setAttribute('position', dropAttr);
      const dropLine = new THREE.Line(
        dropGeom,
        new THREE.LineBasicMaterial({
          color: body === 'Pluto' ? 0xe0bd89 : 0x98b4cc,
          transparent: true,
          opacity: body === 'Pluto' ? 0.56 : 0.32,
        }),
      );
      scene.add(dropLine);

      const footRing = new THREE.Mesh(
        new THREE.RingGeometry(0.055, 0.085, 24),
        new THREE.MeshBasicMaterial({
          color: body === 'Pluto' ? 0xe0bd89 : 0x98b4cc,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        }),
      );
      footRing.rotation.x = -Math.PI / 2;
      scene.add(footRing);

      const sphereR =
        body === 'Jupiter'
          ? 0.28
          : body === 'Saturn'
            ? 0.235
            : body === 'Earth'
              ? 0.185
              : body === 'Pluto'
                ? 0.125
                : isOuter
                  ? 0.15
                  : 0.155;

      const planetTex = createPlanetTexture(body);
      const mat = new THREE.MeshStandardMaterial({
        map: planetTex,
        emissive: new THREE.Color(meta.color),
        emissiveIntensity: isOuter ? 0.1 : 0.12,
        roughness: body === 'Earth' ? 0.46 : 0.58,
        metalness: 0.08,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(sphereR, 36, 28), mat);
      mesh.userData = { bodyId: body };
      scene.add(mesh);
      clickableMeshes.push(mesh);

      if (body === 'Saturn') {
        const ringGeom = new THREE.RingGeometry(0.3, 0.54, 64);
        const posAttr = ringGeom.attributes.position as THREE.BufferAttribute;
        const uvAttr = ringGeom.attributes.uv as THREE.BufferAttribute;
        for (let vi = 0; vi < posAttr.count; vi += 1) {
          const vx = posAttr.getX(vi);
          const vy = posAttr.getY(vi);
          const rad = Math.hypot(vx, vy);
          uvAttr.setXY(vi, (rad - 0.3) / (0.54 - 0.3), 0.5);
        }
        const ring = new THREE.Mesh(
          ringGeom,
          new THREE.MeshBasicMaterial({
            map: createSaturnRingTexture(),
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        ring.rotation.x = Math.PI / 2.45;
        mesh.add(ring);
      }

      if (body === 'Uranus') {
        const uRing = new THREE.Mesh(
          new THREE.RingGeometry(0.2, 0.26, 40),
          new THREE.MeshBasicMaterial({
            color: 0xa2dce4,
            transparent: true,
            opacity: 0.38,
            side: THREE.DoubleSide,
          }),
        );
        uRing.rotation.z = Math.PI / 2.2;
        mesh.add(uRing);
      }

      // Soft luminous additive selection aura (so non-ringed planets never look like mini Saturns!)
      const selectionHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: selectGlowTex,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        }),
      );
      selectionHalo.scale.set(sphereR * 4.4, sphereR * 4.4, 1);
      selectionHalo.visible = false;
      mesh.add(selectionHalo);

      const labelText =
        body === 'Pluto' ? `${meta.glyph} ${meta.westernCn} · 17°倾角` : `${meta.glyph} ${meta.westernCn}`;
      const label = createTextSprite(
        labelText,
        isOuter ? '#c8d6e4' : '#f4ecdc',
        isOuter ? 20 : 23,
        isOuter ? 'rgba(11, 15, 22, 0.68)' : 'rgba(13, 17, 25, 0.84)',
      );
      label.scale.set(body === 'Pluto' ? 1.24 : isOuter ? 0.92 : 1.06, isOuter ? 0.27 : 0.3, 1);
      scene.add(label);

      planetNodes.set(body, {
        mesh,
        label,
        selectionHalo,
        orbitLine,
        orbitAttr,
        dropLine,
        dropAttr,
        footRing,
      });
    }

    // 3. Earth -> Moon Mini-Satellite + Subtle Sun-Earth Sightline
    const moonOrbitPts: THREE.Vector3[] = [];
    for (let deg = 0; deg <= 360; deg += 8) {
      const r = (deg * Math.PI) / 180;
      moonOrbitPts.push(new THREE.Vector3(Math.cos(r) * 0.44, 0, -Math.sin(r) * 0.44));
    }
    const moonOrbit = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(moonOrbitPts),
      new THREE.LineDashedMaterial({
        color: 0xdce4ee,
        dashSize: 0.09,
        gapSize: 0.08,
        transparent: true,
        opacity: 0.34,
      }),
    );
    moonOrbit.computeLineDistances();
    scene.add(moonOrbit);

    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 22, 18),
      new THREE.MeshStandardMaterial({ map: createPlanetTexture('Moon'), roughness: 0.78 }),
    );
    moonMesh.userData = { bodyId: 'Moon' as SolarSystemBodyId };
    scene.add(moonMesh);
    clickableMeshes.push(moonMesh);

    const moonSelectionHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: selectGlowTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
    );
    moonSelectionHalo.scale.set(0.36, 0.36, 1);
    moonSelectionHalo.visible = false;
    moonMesh.add(moonSelectionHalo);

    const earthSunRayPositions = new Float32Array(6);
    const earthSunGeom = new THREE.BufferGeometry();
    const earthSunRayAttr = new THREE.BufferAttribute(earthSunRayPositions, 3);
    earthSunGeom.setAttribute('position', earthSunRayAttr);
    scene.add(
      new THREE.Line(
        earthSunGeom,
        new THREE.LineBasicMaterial({ color: 0xe6c178, transparent: true, opacity: 0.32 }),
      ),
    );

    sceneRef.current = {
      camera,
      controls,
      domElement: renderer.domElement,
      targetCamPos: null,
      sunMaterial,
      sunSelectionHalo,
      moonSelectionHalo,
      sunMesh,
      sunGlow,
      planetNodes,
      moonMesh,
      moonOrbit,
      earthSunRayAttr,
      earthSunRayPositions,
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDown: { x: number; y: number } | null = null;

    const onPointerDown = (ev: PointerEvent) => {
      pointerDown = { x: ev.clientX, y: ev.clientY };
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (!pointerDown) return;
      const moved = Math.hypot(ev.clientX - pointerDown.x, ev.clientY - pointerDown.y);
      pointerDown = null;
      if (moved > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const bodyId = hits[0]!.object.userData.bodyId as SolarSystemBodyId | undefined;
        if (bodyId) {
          onSelectBodyRef.current(bodyId);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const cancelPresetLerp = () => {
      if (sceneRef.current) sceneRef.current.targetCamPos = null;
    };
    controls.addEventListener('start', cancelPresetLerp);

    let lastObservedWidth = width;
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            const w = Math.max(280, container.clientWidth);
            const h = Math.max(320, container.clientHeight);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
            if (Math.abs(w - lastObservedWidth) > 40) {
              lastObservedWidth = w;
              const nextPos = getResponsiveCameraPos(cameraPresetRef.current, w, h);
              camera.position.set(nextPos[0], nextPos[1], nextPos[2]);
              controls.update();
            }
          })
        : null;
    resizeObserver?.observe(container);

    let rafId = 0;
    let isVisible = true;
    const animate = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const st = sceneRef.current;
      if (st) {
        const t = performance.now() / 1000;
        st.sunMaterial.uniforms.uTime!.value = t;
        const pulse = 2.86 + Math.sin(t * 1.8) * 0.16;
        st.sunGlow.scale.set(pulse, pulse, 1);
        st.sunMesh.rotation.y += 0.0018;
        for (const [body, node] of st.planetNodes) {
          node.mesh.rotation.y += body === 'Earth' ? 0.0048 : 0.0024;
        }
        if (st.targetCamPos) {
          camera.position.lerp(st.targetCamPos, 0.09);
          if (camera.position.distanceTo(st.targetCamPos) < 0.06) {
            st.targetCamPos = null;
          }
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries[0]?.isIntersecting ?? true;
          isVisible = visible;
          if (visible && rafId === 0) {
            rafId = requestAnimationFrame(animate);
          } else if (!visible && rafId !== 0) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { threshold: 0.05 },
      );
      intersectionObserver.observe(container);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      controls.removeEventListener('start', cancelPresetLerp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      sceneRef.current = null;
    };
  }, [webglReady]);

  // Fast incremental updates when time-scrubber or selectedBody changes
  useEffect(() => {
    const st = sceneRef.current;
    if (!st) return;

    st.sunSelectionHalo.visible = selectedBody === 'Sun';
    st.moonSelectionHalo.visible = selectedBody === 'Moon';

    let earthPos = new THREE.Vector3(2.2, 0, 0);
    const saturnHelio = ephemeris.heliocentric.Saturn;
    const saturnPos = heliocentricPosition3D(
      saturnHelio.longitudeDeg,
      saturnHelio.latitudeDeg,
      saturnHelio.distanceAu,
    );
    for (const body of ORBIT_PLANETS) {
      const node = st.planetNodes.get(body);
      if (!node) continue;
      const helio = ephemeris.heliocentric[body];
      const pos = heliocentricPosition3D(helio.longitudeDeg, helio.latitudeDeg, helio.distanceAu);
      node.mesh.position.copy(pos);
      // P2-1: Keep Saturn label cleanly above its 0.54-radius tilted ring, and stagger nearby outer planet labels
      let labelOffsetY = body === 'Saturn' ? 0.72 : body === 'Jupiter' ? 0.54 : 0.44;
      if (body !== 'Saturn' && pos.distanceTo(saturnPos) < 1.85) {
        labelOffsetY = body === 'Uranus' || body === 'Neptune' ? -0.52 : 0.56;
      }
      node.label.position.set(pos.x, pos.y + labelOffsetY, pos.z);
      node.selectionHalo.visible = selectedBody === body;

      const pts = computeTiltedOrbitPoints(
        body,
        helio.longitudeDeg,
        helio.latitudeDeg,
        helio.distanceAu,
      );
      for (let i = 0; i < pts.length && i < node.orbitAttr.count; i += 1) {
        const pt = pts[i]!;
        node.orbitAttr.setXYZ(i, pt.x, pt.y, pt.z);
      }
      node.orbitAttr.needsUpdate = true;
      if (BODY_DISPLAY_META[body].isOuterEraOnly) {
        node.orbitLine.computeLineDistances();
      }

      const showDrop = Math.abs(helio.latitudeDeg) >= 1.2;
      node.dropLine.visible = showDrop;
      node.footRing.visible = showDrop;
      if (showDrop) {
        node.dropAttr.setXYZ(0, pos.x, pos.y, pos.z);
        node.dropAttr.setXYZ(1, pos.x, 0, pos.z);
        node.dropAttr.needsUpdate = true;
        node.footRing.position.set(pos.x, 0.008, pos.z);
      }

      if (body === 'Earth') {
        earthPos = pos.clone();
      }
    }

    st.moonOrbit.position.copy(earthPos);
    const moonLonRad = (ephemeris.geocentric.Moon.apparentEclipticLongitudeDeg * Math.PI) / 180;
    st.moonMesh.position.set(
      earthPos.x + Math.cos(moonLonRad) * 0.44,
      earthPos.y + 0.04,
      earthPos.z - Math.sin(moonLonRad) * 0.44,
    );

    st.earthSunRayPositions[0] = 0;
    st.earthSunRayPositions[1] = 0;
    st.earthSunRayPositions[2] = 0;
    st.earthSunRayPositions[3] = earthPos.x;
    st.earthSunRayPositions[4] = earthPos.y;
    st.earthSunRayPositions[5] = earthPos.z;
    st.earthSunRayAttr.needsUpdate = true;
  }, [ephemeris, selectedBody]);

  const handleSelectPreset = (preset: SolarSystemCameraPreset) => {
    setCameraPreset(preset);
    const st = sceneRef.current;
    if (!st) return;
    const w = containerRef.current?.clientWidth || 800;
    const h = containerRef.current?.clientHeight || 480;
    const [x, y, z] = getResponsiveCameraPos(preset, w, h);
    st.targetCamPos = new THREE.Vector3(x, y, z);
  };

  const fallbackBodies = useMemo(
    () =>
      (['Sun', ...ORBIT_PLANETS] as const).map((body) => ({
        body,
        meta: BODY_DISPLAY_META[body],
        helio: ephemeris.heliocentric[body],
      })),
    [ephemeris.heliocentric],
  );

  return (
    <div className={`solar-3d-shell ${compact ? 'solar-3d-shell-compact' : ''}`}>
      <div className="solar-3d-controls">
        {!compact && (
          <div className="seg-group" role="group" aria-label="3D 太阳系视角预设">
            {(Object.keys(CAMERA_PRESETS) as SolarSystemCameraPreset[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`seg-btn ${cameraPreset === key ? 'active' : ''}`}
                onClick={() => handleSelectPreset(key)}
              >
                {CAMERA_PRESETS[key].label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          className={`touch-lock-pill ${touchRotateEnabled ? 'unlocked' : ''}`}
          aria-pressed={touchRotateEnabled}
          onClick={() => setTouchRotateEnabled((v) => !v)}
        >
          {touchRotateEnabled ? '✓ 恢复页面滑动' : '🖐 开启拖拽旋转'}
        </button>
      </div>

      {webglReady ? (
        <div
          ref={containerRef}
          className={`solar-3d-viewport ${touchRotateEnabled ? 'touch-rotate-on' : ''}`}
          data-camera-preset={cameraPreset}
          role="img"
          aria-label="3D 太阳系日心全景星穹交互视口"
        />
      ) : (
        <div className="solar-3d-fallback" role="region" aria-label="3D 太阳系日心降级预览">
          <div className="solar-fallback-rings" aria-hidden="true">
            <div className="solar-fb-ring r3" />
            <div className="solar-fb-ring r2" />
            <div className="solar-fb-ring r1" />
            <div className="solar-fb-sun">☉ 太阳</div>
          </div>
          <p className="solar-fb-caption">
            当前环境未启用 WebGL，已切换为日心轨道精简预览（点击星体查看实时坐标）。
          </p>
          <div className="solar-fb-pills">
            {fallbackBodies.map(({ body, meta, helio }) => (
              <button
                key={body}
                type="button"
                className={`preset-chip ${selectedBody === body ? 'active' : ''}`}
                onClick={() => onSelectBody(body)}
              >
                <span style={{ color: meta.color }}>{meta.glyph}</span>
                <span>{meta.westernCn}</span>
                <span className="mono">{helio.longitudeDeg.toFixed(1)}°</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SolarSystem3DCanvas;
