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

const CAMERA_PRESETS: Record<
  SolarSystemCameraPreset,
  { label: string; pos: [number, number, number] }
> = {
  panorama45: { label: '45° 太阳系全景', pos: [0, 7.6, 11.4] },
  top_polar: { label: '极轴顶视', pos: [0, 14.8, 0.9] },
  ecliptic_side: { label: '黄道倾角侧视', pos: [0.5, 2.3, 13.6] },
};

const CARDINAL_SOLAR_TERMS = [
  { deg: 0, label: '春分 · 0°' },
  { deg: 90, label: '夏至 · 90°' },
  { deg: 180, label: '秋分 · 180°' },
  { deg: 270, label: '冬至 · 270°' },
] as const;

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
  const minR = 1.35;
  const maxR = 5.45;
  const norm = Math.log1p(Math.max(0, distanceAu) * 2.2) / Math.log1p(34 * 2.2);
  return minR + norm * (maxR - minR);
}

/**
 * True heliocentric ecliptic-of-date 3D position with gentle vertical inclination clarity.
 * Counter-clockwise prograde orbit viewed from Ecliptic North (+Y).
 */
function heliocentricPosition3D(
  lonDeg: number,
  latDeg: number,
  distanceAu: number,
): THREE.Vector3 {
  const r = auToRadius3D(distanceAu);
  const lonRad = (lonDeg * Math.PI) / 180;
  const clampedLat = Math.max(-24, Math.min(24, latDeg * 1.45));
  const latRad = (clampedLat * Math.PI) / 180;
  const rCos = r * Math.cos(latRad);
  return new THREE.Vector3(rCos * Math.cos(lonRad), r * Math.sin(latRad), -rCos * Math.sin(lonRad));
}

function createGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(255, 249, 224, 1)');
    g.addColorStop(0.28, 'rgba(244, 198, 108, 0.85)');
    g.addColorStop(0.62, 'rgba(218, 146, 62, 0.25)');
    g.addColorStop(1, 'rgba(218, 146, 62, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createTextSprite(
  text: string,
  color: string,
  fontSizePx = 26,
  bgColor = 'rgba(11, 14, 21, 0.78)',
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 256;
  canvas.height = 72;

  if (ctx) {
    ctx.font = `600 ${fontSizePx}px "Noto Serif SC", "PingFang SC", sans-serif`;
    const metrics = ctx.measureText(text);
    const boxW = Math.min(248, Math.max(72, Math.ceil(metrics.width + 32)));
    const boxH = Math.min(64, fontSizePx + 18);
    const bx = (canvas.width - boxW) / 2;
    const by = (canvas.height - boxH) / 2;

    ctx.fillStyle = bgColor;
    ctx.strokeStyle = 'rgba(209, 174, 112, 0.42)';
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
  sprite.scale.set(1.22, 0.35, 1);
  return sprite;
}

function buildStarfield(): THREE.Points {
  const count = 340;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
    const r = 24 + (i % 9) * 1.5;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geom,
    new THREE.PointsMaterial({ color: 0xe3d8bf, size: 0.085, transparent: true, opacity: 0.48 }),
  );
}

interface DynamicSolarNode {
  mesh: THREE.Mesh;
  label: THREE.Sprite;
  selectionRing: THREE.Mesh;
  orbitLine: THREE.Line;
}

function buildOrbitRing(radius: number, colorHex: number, dashed: boolean): THREE.Line {
  const pts: THREE.Vector3[] = [];
  for (let deg = 0; deg <= 360; deg += 4) {
    const rad = (deg * Math.PI) / 180;
    pts.push(new THREE.Vector3(Math.cos(rad) * radius, 0, -Math.sin(rad) * radius));
  }
  const geom = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = dashed
    ? new THREE.LineDashedMaterial({
        color: colorHex,
        dashSize: 0.2,
        gapSize: 0.16,
        transparent: true,
        opacity: 0.36,
      })
    : new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.28,
      });
  const line = new THREE.Line(geom, mat);
  if (dashed) {
    line.computeLineDistances();
  }
  return line;
}

function buildBronzeZodiacFrame(scene: THREE.Scene): void {
  const outerR = 6.08;
  const innerR = 5.72;
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xc9a66b,
    metalness: 0.72,
    roughness: 0.34,
  });
  const bronzeSubtle = new THREE.MeshStandardMaterial({
    color: 0x87714c,
    metalness: 0.58,
    roughness: 0.45,
  });

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(outerR, 0.042, 14, 140), bronzeMat);
  ringOuter.rotation.x = Math.PI / 2;
  scene.add(ringOuter);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(innerR, 0.018, 12, 140), bronzeSubtle);
  ringInner.rotation.x = Math.PI / 2;
  scene.add(ringInner);

  // Subtle Equinox/Solstice axes
  const axisMat = new THREE.LineBasicMaterial({
    color: 0x72a1c9,
    transparent: true,
    opacity: 0.22,
  });
  const eqGeom = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-outerR, 0, 0),
    new THREE.Vector3(outerR, 0, 0),
  ]);
  const solGeom = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, -outerR),
    new THREE.Vector3(0, 0, outerR),
  ]);
  scene.add(new THREE.Line(eqGeom, axisMat));
  scene.add(new THREE.Line(solGeom, axisMat));

  // 12 Zodiac divisions & glyphs around outer bronze ring
  const tickMat = new THREE.LineBasicMaterial({ color: 0xc9a66b, transparent: true, opacity: 0.45 });
  for (let i = 0; i < 12; i += 1) {
    const rad = (i * 30 * Math.PI) / 180;
    const p1 = new THREE.Vector3(Math.cos(rad) * innerR, 0, -Math.sin(rad) * innerR);
    const p2 = new THREE.Vector3(Math.cos(rad) * outerR, 0, -Math.sin(rad) * outerR);
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, p2]), tickMat));

    const sector = KNOWLEDGE_DICT.zodiacSectors[i]!;
    const midRad = ((i * 30 + 15) * Math.PI) / 180;
    const glyph = ZODIAC_GLYPHS[sector.zodiacId as keyof typeof ZODIAC_GLYPHS];
    const zSp = createTextSprite(`${glyph} ${sector.zodiacCn.slice(0, 2)}`, '#d9c59d', 22);
    zSp.position.set(Math.cos(midRad) * 6.38, 0.14, -Math.sin(midRad) * 6.38);
    zSp.scale.set(0.95, 0.28, 1);
    scene.add(zSp);
  }

  for (const term of CARDINAL_SOLAR_TERMS) {
    const rad = (term.deg * Math.PI) / 180;
    const sp = createTextSprite(term.label, '#f0d49b', 24, 'rgba(13, 17, 25, 0.86)');
    sp.position.set(Math.cos(rad) * 6.85, 0.45, -Math.sin(rad) * 6.85);
    sp.scale.set(1.22, 0.34, 1);
    scene.add(sp);
  }
}

function disposeSceneResources(scene: THREE.Scene): void {
  const disposedMats = new Set<THREE.Material>();
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!disposedMats.has(m)) {
          m.dispose();
          disposedMats.add(m);
        }
      }
    }
    if (obj instanceof THREE.Sprite) {
      obj.material.map?.dispose();
      obj.material.dispose();
    }
  });
}

export const SolarSystem3DCanvas: React.FC<SolarSystem3DCanvasProps> = ({
  ephemeris,
  selectedBody,
  onSelectBody,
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
    sunSelectionRing: THREE.Mesh;
    moonSelectionRing: THREE.Mesh;
    sunGlow: THREE.Sprite;
    planetNodes: Map<Exclude<SolarSystemBodyId, 'Sun' | 'Moon'>, DynamicSolarNode>;
    moonMesh: THREE.Mesh;
    moonOrbit: THREE.Line;
    earthSunRayAttr: THREE.BufferAttribute;
    earthSunRayPositions: Float32Array;
  } | null>(null);

  // Sync mobile touch-action directly on the WebGL <canvas> (OrbitControls overrides canvas.style.touchAction!)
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
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    const initPos = CAMERA_PRESETS[cameraPresetRef.current].pos;
    camera.position.set(initPos[0], initPos[1], initPos[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 5.5;
    controls.maxDistance = 22;
    controls.target.set(0, 0, 0);
    const isCoarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);
    const allowControls = !isCoarse || touchRotateRef.current;
    controls.enabled = allowControls;
    renderer.domElement.style.touchAction = allowControls ? 'none' : 'pan-y';
    controls.update();

    scene.add(new THREE.AmbientLight(0xd8d2c2, 0.58));
    const sunLight = new THREE.PointLight(0xffdf9e, 2.4, 32, 0.9);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight(0x6e9cc4, 0.55);
    rimLight.position.set(-8, 10, -8);
    scene.add(rimLight);

    scene.add(buildStarfield());
    buildBronzeZodiacFrame(scene);

    const clickableMeshes: THREE.Object3D[] = [];

    // 1. Radiant Sun at Heliocentric Origin (0, 0, 0)
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.54, 36, 28),
      new THREE.MeshBasicMaterial({ color: 0xf7d68d }),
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
    sunGlow.scale.set(2.55, 2.55, 1);
    scene.add(sunGlow);

    const sunSelectionRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.022, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0xf5d68a }),
    );
    sunSelectionRing.rotation.x = Math.PI / 2;
    scene.add(sunSelectionRing);

    // 2. Solar System Planets + Individual Tilted Orbits
    const planetNodes = new Map<Exclude<SolarSystemBodyId, 'Sun' | 'Moon'>, DynamicSolarNode>();
    for (const body of ORBIT_PLANETS) {
      const meta = BODY_DISPLAY_META[body];
      const helio = ephemerisRef.current.heliocentric[body];
      const orbitR = auToRadius3D(helio.distanceAu);
      const isOuter = meta.isOuterEraOnly;
      const orbitColor = isOuter ? 0x7ba0b8 : body === 'Earth' ? 0x67b5a4 : 0xc9a66b;
      const orbitLine = buildOrbitRing(orbitR, orbitColor, isOuter);
      scene.add(orbitLine);

      const sphereR =
        body === 'Jupiter'
          ? 0.28
          : body === 'Saturn'
            ? 0.24
            : body === 'Earth'
              ? 0.18
              : isOuter
                ? 0.14
                : 0.155;

      const colorObj = new THREE.Color(meta.color);
      const mat = new THREE.MeshStandardMaterial({
        color: colorObj,
        emissive: colorObj,
        emissiveIntensity: isOuter ? 0.2 : 0.34,
        roughness: 0.38,
        metalness: 0.18,
        transparent: isOuter,
        opacity: isOuter ? 0.78 : 1,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(sphereR, 24, 18), mat);
      mesh.userData = { bodyId: body };
      scene.add(mesh);
      clickableMeshes.push(mesh);

      if (body === 'Saturn') {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.42, 0.032, 10, 48),
          new THREE.MeshStandardMaterial({ color: 0xdec082, roughness: 0.42, metalness: 0.3 }),
        );
        ring.rotation.x = Math.PI / 2.55;
        mesh.add(ring);
      }

      const selectionRing = new THREE.Mesh(
        new THREE.TorusGeometry(sphereR + 0.12, 0.02, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xf4d68c }),
      );
      selectionRing.rotation.x = Math.PI / 2;
      selectionRing.visible = false;
      mesh.add(selectionRing);

      const labelText = `${meta.glyph} ${meta.westernCn}`;
      const label = createTextSprite(
        labelText,
        isOuter ? '#9ab6c6' : '#f4ecdc',
        isOuter ? 21 : 24,
        isOuter ? 'rgba(11, 15, 22, 0.62)' : 'rgba(13, 17, 25, 0.82)',
      );
      label.scale.set(isOuter ? 0.92 : 1.08, isOuter ? 0.27 : 0.31, 1);
      scene.add(label);

      planetNodes.set(body, { mesh, label, selectionRing, orbitLine });
    }

    // 3. Earth -> Moon mini-satellite + Sun-Earth sightline
    const moonOrbit = buildOrbitRing(0.42, 0xdce4ee, true);
    scene.add(moonOrbit);
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x8ea0b5, emissiveIntensity: 0.3 }),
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
      sunSelectionRing,
      moonSelectionRing,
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
      const bodyId = hits[0]?.object.userData?.bodyId as SolarSystemBodyId | undefined;
      if (bodyId) onSelectBodyRef.current(bodyId);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(260, Math.floor(entry.contentRect.width));
      const h = Math.max(300, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Truly stop/restart rAF when scrolled offscreen for mobile battery & thermal efficiency
    let rafId = 0;
    let isVisible = true;
    const startTs = performance.now();

    const animate = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const st = sceneRef.current;
      if (!st) return;

      const t = (now - startTs) / 1000;
      const glowPulse = 2.48 + Math.sin(t * 2.0) * 0.14;
      st.sunGlow.scale.set(glowPulse, glowPulse, 1);

      if (st.targetCamPos) {
        camera.position.lerp(st.targetCamPos, 0.09);
        if (camera.position.distanceTo(st.targetCamPos) < 0.06) {
          st.targetCamPos = null;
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
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      sceneRef.current = null;
    };
  }, [webglReady]);

  // Update heliocentric 3D coordinates when birth input or time scrubber shifts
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
      node.label.position.set(pos.x, pos.y + 0.42, pos.z);
      node.selectionRing.visible = selectedBody === body;
      if (body === 'Earth') earthPos = pos;
    }

    st.moonOrbit.position.copy(earthPos);
    const moonRad = (ephemeris.geocentric.Moon.apparentEclipticLongitudeDeg * Math.PI) / 180;
    st.moonMesh.position.set(
      earthPos.x + Math.cos(moonRad) * 0.42,
      earthPos.y + 0.04,
      earthPos.z - Math.sin(moonRad) * 0.42,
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
    cameraPresetRef.current = preset;
    const st = sceneRef.current;
    if (!st) return;
    const [x, y, z] = CAMERA_PRESETS[preset].pos;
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
    <div className="solar-3d-shell">
      <div className="solar-3d-controls">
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
          aria-label="3D 太阳系日心全景浑天仪交互视口"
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
