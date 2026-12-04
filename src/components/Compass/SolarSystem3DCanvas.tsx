import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  BirthEphemerisSnapshot,
  ClassicalSevenBodyId,
  EastWestWheelAlignment,
  SolarSystemBodyId,
} from '../../../types/cosmos.schema';
import {
  BODY_DISPLAY_META,
  CLASSICAL_SEVEN_ORDER,
  KNOWLEDGE_DICT,
  ZODIAC_GLYPHS,
} from '../../ui/cosmosClient';

export type SolarSystemCameraPreset =
  | 'panorama45'
  | 'earth_sky'
  | 'top_polar'
  | 'ecliptic_side';

export interface SolarSystem3DCanvasProps {
  ephemeris: BirthEphemerisSnapshot;
  wheelAlignment: EastWestWheelAlignment;
  selectedBody: SolarSystemBodyId | null;
  onSelectBody: (body: SolarSystemBodyId) => void;
  cameraMode?: SolarSystemCameraPreset;
  onChangeCameraMode?: (mode: SolarSystemCameraPreset) => void;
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
 * Eliminates flat-plane mismatch (notably Pluto's 17.14° inclination & 0.249 eccentricity).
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
  earth_sky: { label: '⊕ 3D 地球出生天穹', pos: [0, 1.4, 2.4] },
  top_polar: { label: '极轴顶视', pos: [0, 15.2, 0.9] },
  ecliptic_side: { label: '黄道倾角侧视', pos: [0.6, 2.4, 14.2] },
};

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
const EARTH_DOME_RADIUS = 1.62;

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
  // Accommodates Pluto's full eccentric aphelion (~49.3 AU) cleanly inside the 5.82 bronze Zodiac ring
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

/**
 * Computes 121 points along a planet's true 3D tilted elliptical orbit,
 * calibrated smoothly against live ephemeris so the planet sphere sits
 * with zero visual gap directly on its own orbit line.
 */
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
 * Local horizontal sky-dome vector strictly from engine-provided (azimuthDeg, altitudeDeg).
 */
function localSkyDomeVector(
  azimuthDeg: number,
  altitudeDeg: number,
  radius: number,
  isSouthernFlip: boolean,
): THREE.Vector3 {
  const azRad = (azimuthDeg * Math.PI) / 180;
  const altRad = (altitudeDeg * Math.PI) / 180;
  const horiz = radius * Math.cos(altRad);
  const northSign = isSouthernFlip ? -1 : 1;
  return new THREE.Vector3(
    -horiz * Math.sin(azRad),
    radius * Math.sin(altRad),
    northSign * horiz * Math.cos(azRad),
  );
}

function createGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(80, 80, 2, 80, 80, 80);
    g.addColorStop(0, 'rgba(255, 252, 232, 1)');
    g.addColorStop(0.22, 'rgba(250, 206, 118, 0.88)');
    g.addColorStop(0.55, 'rgba(222, 148, 62, 0.28)');
    g.addColorStop(1, 'rgba(222, 148, 62, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 160, 160);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural offscreen planet textures for crisp astronomical richness with zero external assets.
 */
function createPlanetTexture(body: SolarSystemBodyId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (body === 'Sun') {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#ffd884');
      g.addColorStop(0.5, '#fff3c4');
      g.addColorStop(1, '#f4b459');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 95; i += 1) {
        const x = (i * 53) % 256;
        const y = (i * 29) % 128;
        const r = 4 + (i % 9);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 210, 0.34)' : 'rgba(224, 134, 42, 0.28)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (body === 'Earth') {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#c8e0ec');
      g.addColorStop(0.14, '#245d8a');
      g.addColorStop(0.5, '#1d4f7c');
      g.addColorStop(0.86, '#245d8a');
      g.addColorStop(1, '#d2e4ee');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      // Stylized continents
      ctx.fillStyle = 'rgba(86, 152, 112, 0.85)';
      const blobs = [
        [52, 46, 26, 15],
        [90, 74, 18, 22],
        [154, 48, 34, 18],
        [178, 72, 20, 14],
        [218, 86, 16, 11],
      ] as const;
      for (const [bx, by, rx, ry] of blobs) {
        ctx.beginPath();
        ctx.ellipse(bx, by, rx, ry, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle cloud wisps
      ctx.fillStyle = 'rgba(244, 250, 255, 0.36)';
      for (let i = 0; i < 16; i += 1) {
        ctx.beginPath();
        ctx.ellipse((i * 39) % 256, 22 + ((i * 19) % 84), 22, 4.5, 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (body === 'Jupiter') {
      const bands = ['#c8a882', '#e8d5b8', '#b87c52', '#ecdcc2', '#a86944', '#dec6a4', '#b8865e'];
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, (i / bands.length) * 128, 256, 128 / bands.length + 2);
      });
      // Great Red Spot
      ctx.fillStyle = 'rgba(196, 86, 56, 0.82)';
      ctx.beginPath();
      ctx.ellipse(158, 78, 16, 8.5, -0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (body === 'Saturn') {
      const bands = ['#cfb582', '#e8d4a2', '#bfa06a', '#ebd9ad', '#c8a972', '#dfc690'];
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, (i / bands.length) * 128, 256, 128 / bands.length + 2);
      });
    } else if (body === 'Mars') {
      ctx.fillStyle = '#c46542';
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = 'rgba(138, 56, 32, 0.55)';
      for (let i = 0; i < 18; i += 1) {
        ctx.beginPath();
        ctx.ellipse((i * 43) % 256, 24 + ((i * 23) % 80), 18, 9, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(246, 236, 224, 0.72)';
      ctx.fillRect(0, 0, 256, 9);
      ctx.fillRect(0, 120, 256, 8);
    } else if (body === 'Venus') {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#e5cf9c');
      g.addColorStop(0.5, '#f2e4c2');
      g.addColorStop(1, '#cfb37c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = 'rgba(255, 246, 220, 0.28)';
      for (let i = 0; i < 9; i += 1) {
        ctx.fillRect(0, i * 14, 256, 5);
      }
    } else if (body === 'Uranus') {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#a8e4ea');
      g.addColorStop(0.5, '#7bc8d4');
      g.addColorStop(1, '#5ca8b8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
    } else if (body === 'Neptune') {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#4f7ed4');
      g.addColorStop(0.5, '#345eb8');
      g.addColorStop(1, '#264796');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = 'rgba(130, 178, 255, 0.25)';
      ctx.fillRect(0, 38, 256, 8);
      ctx.fillRect(0, 74, 256, 6);
    } else if (body === 'Pluto') {
      ctx.fillStyle = '#9c8672';
      ctx.fillRect(0, 0, 256, 128);
      // Tombaugh Regio pale ice heart
      ctx.fillStyle = 'rgba(232, 222, 206, 0.72)';
      ctx.beginPath();
      ctx.ellipse(128, 66, 26, 20, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(110, 78, 58, 0.5)';
      ctx.beginPath();
      ctx.ellipse(72, 74, 28, 16, 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Mercury / Moon cratered silver
      ctx.fillStyle = body === 'Moon' ? '#cfd8e4' : '#9aa8b8';
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = 'rgba(72, 82, 96, 0.35)';
      for (let i = 0; i < 28; i += 1) {
        ctx.beginPath();
        ctx.arc((i * 37) % 256, (i * 23) % 128, 4 + (i % 7), 0, Math.PI * 2);
        ctx.fill();
      }
    }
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
  sprite.scale.set(1.18, 0.33, 1);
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
  selectionRing: THREE.Mesh;
  orbitLine: THREE.Line;
  orbitAttr: THREE.BufferAttribute;
  dropLine: THREE.Line;
  dropAttr: THREE.BufferAttribute;
  footRing: THREE.Mesh;
}

interface EarthSkyBodyBeacon {
  body: ClassicalSevenBodyId;
  beacon: THREE.Mesh;
  label: THREE.Sprite;
  rayLine: THREE.Line;
  rayAttr: THREE.BufferAttribute;
  rayMat: THREE.LineBasicMaterial;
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
    opacity: 0.46,
  });

  // 1. Primary Double Bronze Ecliptic Ring
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(outerR, 0.044, 14, 160), bronzeMat);
  ringOuter.rotation.x = Math.PI / 2;
  scene.add(ringOuter);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(innerR, 0.018, 12, 160), bronzeSubtle);
  ringInner.rotation.x = Math.PI / 2;
  scene.add(ringInner);

  // 2. Tilted 23.44° Celestial Equator Ring (pierces Ecliptic at 春分 0° & 秋分 180°)
  const celestialEquator = new THREE.Mesh(
    new THREE.TorusGeometry(outerR + 0.12, 0.016, 12, 160),
    equatorMat,
  );
  celestialEquator.rotation.x = Math.PI / 2 - OBLIQUITY_RAD;
  scene.add(celestialEquator);

  // 3. Subtle Equinox & Solstice crosshair axes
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

  // 5. 12 Zodiac Sign Badges
  for (let i = 0; i < 12; i += 1) {
    const sector = KNOWLEDGE_DICT.zodiacSectors[i]!;
    const midRad = ((i * 30 + 15) * Math.PI) / 180;
    const glyph = ZODIAC_GLYPHS[sector.zodiacId as keyof typeof ZODIAC_GLYPHS];
    const zSp = createTextSprite(`${glyph} ${sector.zodiacCn.slice(0, 2)}`, '#d9c59d', 21);
    zSp.position.set(Math.cos(midRad) * 6.52, 0.14, -Math.sin(midRad) * 6.52);
    zSp.scale.set(0.92, 0.27, 1);
    scene.add(zSp);
  }

  // 6. 4 Cardinal Equinox / Solstice Pillars
  for (const term of CARDINAL_SOLAR_TERMS) {
    const rad = (term.deg * Math.PI) / 180;
    const sp = createTextSprite(term.label, '#f3d89c', 23, 'rgba(13, 17, 25, 0.88)');
    sp.position.set(Math.cos(rad) * 7.02, 0.44, -Math.sin(rad) * 7.02);
    sp.scale.set(1.18, 0.33, 1);
    scene.add(sp);
  }

  // 7. Subtle Outer Later-Heaven Bagua Directional Halo
  for (const bg of BAGUA_OUTER_ITEMS) {
    const rad = (bg.deg * Math.PI) / 180;
    const sp = createTextSprite(
      `${bg.glyph} ${bg.name}`,
      '#b89a66',
      19,
      'rgba(10, 13, 20, 0.56)',
      'rgba(184, 154, 102, 0.24)',
    );
    sp.position.set(Math.cos(rad) * 7.42, -0.34, -Math.sin(rad) * 7.42);
    sp.scale.set(0.76, 0.22, 1);
    scene.add(sp);
  }
}

function buildEarthLocalSkyDome(isSouthernFlip: boolean): {
  root: THREE.Group;
  detailGroup: THREE.Group;
  beacons: EarthSkyBodyBeacon[];
} {
  const root = new THREE.Group();
  const detailGroup = new THREE.Group();
  root.add(detailGroup);

  // Subtle always-visible jade birth-origin halo around Earth even in wide solar-system panorama
  const miniHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.27, 0.012, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0x64bfa8, transparent: true, opacity: 0.6 }),
  );
  miniHalo.rotation.x = Math.PI / 2;
  root.add(miniHalo);

  // Full Local Birth Horizon Sky Dome (blooms open seamlessly when camera dives to Earth!)
  const horizonRing = new THREE.Mesh(
    new THREE.TorusGeometry(EARTH_DOME_RADIUS, 0.018, 12, 96),
    new THREE.MeshStandardMaterial({
      color: 0xd4b274,
      metalness: 0.72,
      roughness: 0.32,
      transparent: true,
      opacity: 0.85,
    }),
  );
  horizonRing.rotation.x = Math.PI / 2;
  detailGroup.add(horizonRing);

  const horizonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(EARTH_DOME_RADIUS, 64),
    new THREE.MeshBasicMaterial({
      color: 0x162231,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  horizonDisc.rotation.x = -Math.PI / 2;
  detailGroup.add(horizonDisc);

  // Meridian Arch (Zenith <-> Nadir) & Prime Vertical Arch
  const archMat = new THREE.MeshBasicMaterial({
    color: 0x79a7cc,
    transparent: true,
    opacity: 0.34,
  });
  const meridian = new THREE.Mesh(new THREE.TorusGeometry(EARTH_DOME_RADIUS, 0.008, 8, 96), archMat);
  meridian.rotation.y = Math.PI / 2;
  detailGroup.add(meridian);

  const primeVertical = new THREE.Mesh(
    new THREE.TorusGeometry(EARTH_DOME_RADIUS, 0.007, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0xc9a66b, transparent: true, opacity: 0.24 }),
  );
  detailGroup.add(primeVertical);

  // Cardinal Direction Badges (Honoring Southern Hemisphere flip)
  const northZ = isSouthernFlip ? -EARTH_DOME_RADIUS - 0.16 : EARTH_DOME_RADIUS + 0.16;
  const southZ = -northZ;
  const cardinals: Array<{ label: string; pos: [number, number, number]; color: string }> = [
    { label: '东 · ASC', pos: [-EARTH_DOME_RADIUS - 0.2, 0.06, 0], color: '#f3d494' },
    { label: '西 · DSC', pos: [EARTH_DOME_RADIUS + 0.2, 0.06, 0], color: '#c4b89e' },
    { label: isSouthernFlip ? '北 · 中天侧' : '南 · 中天侧', pos: [0, 0.06, southZ], color: '#79c2ae' },
    { label: isSouthernFlip ? '南 · 极轴侧' : '北 · 极轴侧', pos: [0, 0.06, northZ], color: '#8db4d8' },
    { label: '天顶 · MC', pos: [0, EARTH_DOME_RADIUS + 0.14, 0], color: '#f0d290' },
  ];
  for (const c of cardinals) {
    const sp = createTextSprite(
      c.label,
      c.color,
      20,
      'rgba(10, 14, 22, 0.84)',
      'rgba(212, 178, 116, 0.42)',
    );
    sp.position.set(c.pos[0], c.pos[1], c.pos[2]);
    sp.scale.set(0.68, 0.2, 1);
    detailGroup.add(sp);
  }

  // 7 Classical Planets projected onto Earth's Local Birth Sky Dome
  const beacons: EarthSkyBodyBeacon[] = CLASSICAL_SEVEN_ORDER.map((body) => {
    const meta = BODY_DISPLAY_META[body];
    const col = new THREE.Color(meta.color);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(body === 'Sun' ? 0.075 : 0.056, 16, 12),
      new THREE.MeshBasicMaterial({ color: col }),
    );
    beacon.userData = { bodyId: body };
    detailGroup.add(beacon);

    const label = createTextSprite(
      `${meta.glyph}${meta.westernCn}`,
      '#f4ecdc',
      20,
      'rgba(11, 15, 22, 0.84)',
      'rgba(212, 178, 116, 0.45)',
    );
    label.scale.set(0.58, 0.18, 1);
    detailGroup.add(label);

    const rayPositions = new Float32Array(6);
    const rayGeom = new THREE.BufferGeometry();
    const rayAttr = new THREE.BufferAttribute(rayPositions, 3);
    rayGeom.setAttribute('position', rayAttr);
    const rayMat = new THREE.LineBasicMaterial({
      color: 0xe6c178,
      transparent: true,
      opacity: 0.65,
    });
    const rayLine = new THREE.Line(rayGeom, rayMat);
    detailGroup.add(rayLine);

    return { body, beacon, label, rayLine, rayAttr, rayMat };
  });

  detailGroup.visible = false;
  return { root, detailGroup, beacons };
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
  wheelAlignment,
  selectedBody,
  onSelectBody,
  cameraMode,
  onChangeCameraMode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [internalPreset, setInternalPreset] = useState<SolarSystemCameraPreset>('panorama45');
  const activePreset = cameraMode ?? internalPreset;
  const [webglReady, setWebglReady] = useState<boolean>(() => canInitializeWebGL());
  const [touchRotateEnabled, setTouchRotateEnabled] = useState<boolean>(false);

  const activePresetRef = useRef<SolarSystemCameraPreset>(activePreset);
  activePresetRef.current = activePreset;
  const touchRotateRef = useRef<boolean>(touchRotateEnabled);
  touchRotateRef.current = touchRotateEnabled;
  const onSelectBodyRef = useRef(onSelectBody);
  onSelectBodyRef.current = onSelectBody;
  const onChangeCameraModeRef = useRef(onChangeCameraMode);
  onChangeCameraModeRef.current = onChangeCameraMode;
  const ephemerisRef = useRef(ephemeris);
  ephemerisRef.current = ephemeris;
  const isSouthernFlip = wheelAlignment.compassOrientation.isSouthernFlip;

  const sceneRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    domElement: HTMLCanvasElement;
    targetCamPos: THREE.Vector3 | null;
    targetLookAt: THREE.Vector3;
    earthDiveMix: number;
    sunSelectionRing: THREE.Mesh;
    moonSelectionRing: THREE.Mesh;
    sunMesh: THREE.Mesh;
    sunGlow: THREE.Sprite;
    planetNodes: Map<Exclude<SolarSystemBodyId, 'Sun' | 'Moon'>, DynamicSolarNode>;
    moonMesh: THREE.Mesh;
    moonOrbit: THREE.Line;
    earthSunRayAttr: THREE.BufferAttribute;
    earthSunRayPositions: Float32Array;
    earthDomeRoot: THREE.Group;
    earthDomeDetail: THREE.Group;
    earthSkyBeacons: EarthSkyBodyBeacon[];
  } | null>(null);

  const setPresetUnified = (next: SolarSystemCameraPreset) => {
    if (cameraMode === undefined) {
      setInternalPreset(next);
    }
    onChangeCameraModeRef.current?.(next);
  };

  // Sync mobile touch-action directly on WebGL <canvas> (OrbitControls overrides canvas.style.touchAction!)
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

  // Smooth camera transition whenever cameraMode / activePreset changes
  useEffect(() => {
    const st = sceneRef.current;
    if (!st) return;
    if (activePreset === 'earth_sky') {
      const earthNode = st.planetNodes.get('Earth');
      const ePos = earthNode ? earthNode.mesh.position.clone() : new THREE.Vector3(2.2, 0, 0);
      st.targetLookAt.copy(ePos);
      st.targetCamPos = ePos.clone().add(new THREE.Vector3(0.28, 1.32, 2.38));
      st.controls.minDistance = 1.45;
      st.controls.maxDistance = 8.5;
    } else {
      const [x, y, z] = CAMERA_PRESETS[activePreset].pos;
      st.targetLookAt.set(0, 0, 0);
      st.targetCamPos = new THREE.Vector3(x, y, z);
      st.controls.minDistance = 5.2;
      st.controls.maxDistance = 23;
    }
  }, [activePreset]);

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
    renderer.toneMappingExposure = 1.16;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
    const initPos = CAMERA_PRESETS.panorama45.pos;
    camera.position.set(initPos[0], initPos[1], initPos[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.068;
    controls.enablePan = false;
    controls.minDistance = 5.2;
    controls.maxDistance = 23;
    controls.target.set(0, 0, 0);
    const isCoarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);
    const allowControls = !isCoarse || touchRotateRef.current;
    controls.enabled = allowControls;
    renderer.domElement.style.touchAction = allowControls ? 'none' : 'pan-y';
    controls.update();

    scene.add(new THREE.AmbientLight(0xdcd6c8, 0.68));
    const sunLight = new THREE.PointLight(0xffe1a4, 2.5, 38, 0.85);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight(0x7caad4, 0.58);
    rimLight.position.set(-9, 12, -9);
    scene.add(rimLight);

    scene.add(buildStarfield());
    buildUnifiedArmillaryFrame(scene);

    const clickableMeshes: THREE.Object3D[] = [];

    // 1. Textured Radiant Sun at Heliocentric Origin (0, 0, 0)
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 40, 32),
      new THREE.MeshBasicMaterial({ map: createPlanetTexture('Sun') }),
    );
    sunMesh.userData = { bodyId: 'Sun' as SolarSystemBodyId };
    scene.add(sunMesh);
    clickableMeshes.push(sunMesh);

    const sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture(),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    sunGlow.scale.set(2.75, 2.75, 1);
    scene.add(sunGlow);

    const sunSelectionRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.02, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0xf5d68a }),
    );
    sunSelectionRing.rotation.x = Math.PI / 2;
    scene.add(sunSelectionRing);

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
        emissiveIntensity: isOuter ? 0.14 : 0.18,
        roughness: body === 'Earth' ? 0.42 : 0.5,
        metalness: 0.12,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(sphereR, 32, 24), mat);
      mesh.userData = { bodyId: body };
      scene.add(mesh);
      clickableMeshes.push(mesh);

      if (body === 'Saturn') {
        const ringGeom = new THREE.RingGeometry(0.3, 0.54, 64);
        // Remap radial UVs so linear Cassini texture wraps smoothly from inner to outer edge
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

      const selectionRing = new THREE.Mesh(
        new THREE.TorusGeometry(sphereR + 0.11, 0.018, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xf4d68c }),
      );
      selectionRing.rotation.x = Math.PI / 2;
      selectionRing.visible = false;
      mesh.add(selectionRing);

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
        selectionRing,
        orbitLine,
        orbitAttr,
        dropLine,
        dropAttr,
        footRing,
      });
    }

    // 3. Earth -> Moon Mini-Satellite + Unified 3D Local Birth Sky Dome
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
        opacity: 0.36,
      }),
    );
    moonOrbit.computeLineDistances();
    scene.add(moonOrbit);

    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 20, 16),
      new THREE.MeshStandardMaterial({ map: createPlanetTexture('Moon'), roughness: 0.72 }),
    );
    moonMesh.userData = { bodyId: 'Moon' as SolarSystemBodyId };
    scene.add(moonMesh);
    clickableMeshes.push(moonMesh);

    const moonSelectionRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.015, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xf4d68c }),
    );
    moonSelectionRing.rotation.x = Math.PI / 2;
    moonSelectionRing.visible = false;
    moonMesh.add(moonSelectionRing);

    const earthSkyDome = buildEarthLocalSkyDome(isSouthernFlip);
    scene.add(earthSkyDome.root);
    for (const b of earthSkyDome.beacons) {
      clickableMeshes.push(b.beacon);
    }

    const earthSunRayPositions = new Float32Array(6);
    const earthSunGeom = new THREE.BufferGeometry();
    const earthSunRayAttr = new THREE.BufferAttribute(earthSunRayPositions, 3);
    earthSunGeom.setAttribute('position', earthSunRayAttr);
    scene.add(
      new THREE.Line(
        earthSunGeom,
        new THREE.LineBasicMaterial({ color: 0xe6c178, transparent: true, opacity: 0.34 }),
      ),
    );

    sceneRef.current = {
      camera,
      controls,
      domElement: renderer.domElement,
      targetCamPos: null,
      targetLookAt: new THREE.Vector3(0, 0, 0),
      earthDiveMix: activePresetRef.current === 'earth_sky' ? 1 : 0,
      sunSelectionRing,
      moonSelectionRing,
      sunMesh,
      sunGlow,
      planetNodes,
      moonMesh,
      moonOrbit,
      earthSunRayAttr,
      earthSunRayPositions,
      earthDomeRoot: earthSkyDome.root,
      earthDomeDetail: earthSkyDome.detailGroup,
      earthSkyBeacons: earthSkyDome.beacons,
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDown: { x: number; y: number } | null = null;
    let lastEarthTapMs = 0;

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
          // Double-click / double-tap Earth seamlessly dives into (or exits) Earth's local birth sky dome!
          if (bodyId === 'Earth') {
            const now = performance.now();
            if (now - lastEarthTapMs < 420) {
              const nextMode: SolarSystemCameraPreset =
                activePresetRef.current === 'earth_sky' ? 'panorama45' : 'earth_sky';
              setPresetUnified(nextMode);
            }
            lastEarthTapMs = now;
          }
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const cancelPresetLerp = () => {
      if (sceneRef.current) sceneRef.current.targetCamPos = null;
    };
    controls.addEventListener('start', cancelPresetLerp);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            const w = Math.max(280, container.clientWidth);
            const h = Math.max(320, container.clientHeight);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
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
        const pulse = 2.68 + Math.sin(t * 1.9) * 0.14;
        st.sunGlow.scale.set(pulse, pulse, 1);
        st.sunMesh.rotation.y += 0.0022;
        for (const [body, node] of st.planetNodes) {
          node.mesh.rotation.y += body === 'Earth' ? 0.005 : 0.0028;
        }

        // Seamless Earth Birth Sky Dome scale & camera interpolation (1.A Unified Stage)
        const targetMix = activePresetRef.current === 'earth_sky' ? 1 : 0;
        st.earthDiveMix += (targetMix - st.earthDiveMix) * 0.08;
        const showDetail = st.earthDiveMix > 0.08;
        st.earthDomeDetail.visible = showDetail;
        if (showDetail) {
          const s = 0.25 + st.earthDiveMix * 0.75;
          st.earthDomeDetail.scale.set(s, s, s);
        }

        const earthNode = st.planetNodes.get('Earth');
        if (activePresetRef.current === 'earth_sky' && earthNode) {
          st.targetLookAt.copy(earthNode.mesh.position);
        }
        st.controls.target.lerp(st.targetLookAt, 0.09);

        if (st.targetCamPos) {
          camera.position.lerp(st.targetCamPos, 0.085);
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
  }, [webglReady, isSouthernFlip]);

  // Fast incremental updates when time-scrubber or selectedBody changes (zero scene rebuild)
  useEffect(() => {
    const st = sceneRef.current;
    if (!st) return;

    st.sunSelectionRing.visible = selectedBody === 'Sun';
    st.moonSelectionRing.visible = selectedBody === 'Moon';

    let earthPos = new THREE.Vector3(2.2, 0, 0);
    for (const body of ORBIT_PLANETS) {
      const node = st.planetNodes.get(body);
      if (!node) continue;
      const helio = ephemeris.heliocentric[body];
      const pos = heliocentricPosition3D(helio.longitudeDeg, helio.latitudeDeg, helio.distanceAu);
      node.mesh.position.copy(pos);
      node.label.position.set(pos.x, pos.y + 0.44, pos.z);
      node.selectionRing.visible = selectedBody === body;

      // Update live tilted 3D orbit curve so planet sphere stays dead-center on its orbit at every epoch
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

      // Vertical Ecliptic Drop-Stem for inclined planets (Pluto, Mercury, etc.)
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

    // Moon orbit & Earth-Sun sightline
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

    // Position Unified Local Birth Sky Dome right at Earth & update 7 real-altitude beacons
    st.earthDomeRoot.position.copy(earthPos);
    for (const item of st.earthSkyBeacons) {
      const geo = ephemeris.geocentric[item.body];
      const vec = localSkyDomeVector(
        geo.azimuthDeg,
        geo.altitudeDeg,
        EARTH_DOME_RADIUS * 0.94,
        isSouthernFlip,
      );
      item.beacon.position.copy(vec);
      item.label.position.set(vec.x, vec.y + 0.16, vec.z);
      item.rayAttr.setXYZ(0, 0, 0, 0);
      item.rayAttr.setXYZ(1, vec.x, vec.y, vec.z);
      item.rayAttr.needsUpdate = true;
      item.rayMat.color.setHex(geo.isAboveHorizon ? 0xe8c47a : 0x5c7f9e);
      item.rayMat.opacity = geo.isAboveHorizon ? 0.72 : 0.34;
    }
  }, [ephemeris, selectedBody, isSouthernFlip]);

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
    <div className="solar-3d-shell">
      <div className="solar-3d-controls">
        <div className="seg-group" role="group" aria-label="合一 3D 星穹视角预设">
          {(Object.keys(CAMERA_PRESETS) as SolarSystemCameraPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`seg-btn ${activePreset === key ? 'active' : ''}`}
              onClick={() => setPresetUnified(key)}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
        </div>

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
          data-camera-preset={activePreset}
          role="img"
          aria-label="合一 3D 乾坤星穹太阳系与地球出生天穹交互视口"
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
