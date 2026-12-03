import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  BirthEphemerisSnapshot,
  ClassicalSevenBodyId,
  EastWestWheelAlignment,
  GeocentricBodyId,
  OuterPlanetId,
  SolarSystemBodyId,
} from '../../../types/cosmos.schema';
import {
  BODY_DISPLAY_META,
  CLASSICAL_SEVEN_ORDER,
  KNOWLEDGE_DICT,
  ZODIAC_GLYPHS,
} from '../../ui/cosmosClient';
import './Compass.css';

export type Armillary3DCameraPreset = 'perspective45' | 'top_down' | 'horizon';

export interface Armillary3DCanvasProps {
  ephemeris: BirthEphemerisSnapshot;
  wheelAlignment: EastWestWheelAlignment;
  showLocalSpace: boolean;
  selectedBody: SolarSystemBodyId | null;
  onSelectBody: (body: SolarSystemBodyId) => void;
}

const OUTER_PLANETS: readonly OuterPlanetId[] = ['Uranus', 'Neptune', 'Pluto'];
const ALL_3D_BODIES: readonly GeocentricBodyId[] = [...CLASSICAL_SEVEN_ORDER, ...OUTER_PLANETS];
const SCHEMATIC_ECLIPTIC_TILT_RAD = (23.44 * Math.PI) / 180;
const LOCAL_SPACE_DOME_RADIUS = 4.45;

const BAGUA_RING_ITEMS = [
  { name: '震', trigram: '☳', lon: 0 },
  { name: '巽', trigram: '☴', lon: 45 },
  { name: '离', trigram: '☲', lon: 90 },
  { name: '坤', trigram: '☷', lon: 135 },
  { name: '兑', trigram: '☱', lon: 180 },
  { name: '乾', trigram: '☰', lon: 225 },
  { name: '坎', trigram: '☵', lon: 270 },
  { name: '艮', trigram: '☶', lon: 315 },
] as const;

const CAMERA_PRESETS: Record<
  Armillary3DCameraPreset,
  { label: string; pos: [number, number, number] }
> = {
  perspective45: { label: '45° 浑天透视', pos: [0, 6.2, 8.6] },
  top_down: { label: '顶视星图', pos: [0, 11.4, 0.85] },
  horizon: { label: '地平视角', pos: [0.4, 1.8, 10.2] },
};

// Module-level cache avoids creating/destroying a throwaway probe WebGL context on every mount (V2-10)
let cachedWebGLSupport: boolean | null = null;

function canInitializeWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (cachedWebGLSupport !== null) {
    return cachedWebGLSupport;
  }
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    cachedWebGLSupport = Boolean(gl);
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

function createTextSprite(
  text: string,
  color: string,
  fontSizePx = 30,
  bgColor = 'rgba(13, 16, 22, 0.72)',
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const padX = 18;
  const padY = 10;
  canvas.width = 256;
  canvas.height = 76;

  if (ctx) {
    ctx.font = `600 ${fontSizePx}px "Noto Serif SC", "PingFang SC", sans-serif`;
    const metrics = ctx.measureText(text);
    const boxW = Math.min(248, Math.max(68, Math.ceil(metrics.width + padX * 2)));
    const boxH = Math.min(70, fontSizePx + padY * 2);
    const bx = (canvas.width - boxW) / 2;
    const by = (canvas.height - boxH) / 2;

    ctx.fillStyle = bgColor;
    ctx.strokeStyle = 'rgba(201, 166, 107, 0.45)';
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
  sprite.scale.set(1.38, 0.42, 1);
  return sprite;
}

/**
 * Schematic 3D placement onto the tilted ecliptic bronze ring strictly from engine-provided
 * geocentric ecliptic (lonDeg, latDeg). Distinct from the horizontal Local Space dome vectors.
 */
function eclipticLocalPosition(
  lonDeg: number,
  latDeg: number,
  radius: number,
  isSouthernFlip: boolean,
): THREE.Vector3 {
  const lonRad = ((isSouthernFlip ? -lonDeg : lonDeg) * Math.PI) / 180;
  const clampedLat = Math.max(-22, Math.min(22, latDeg));
  const latRad = (clampedLat * Math.PI) / 180;
  const rCos = radius * Math.cos(latRad);
  return new THREE.Vector3(
    -rCos * Math.cos(lonRad),
    radius * Math.sin(latRad) * 0.7,
    -rCos * Math.sin(lonRad),
  );
}

/**
 * True horizontal sky-dome vector strictly from engine-provided (azimuthDeg, altitudeDeg).
 */
function localSpaceVector(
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

interface DynamicBodyNodes {
  mesh: THREE.Mesh;
  label: THREE.Sprite;
  selectionRing: THREE.Mesh;
  radius: number;
}

interface LocalSpaceNode {
  rayPositions: Float32Array;
  rayAttr: THREE.BufferAttribute;
  rayMat: THREE.LineBasicMaterial;
  dropPositions: Float32Array;
  dropAttr: THREE.BufferAttribute;
  tipMarker: THREE.Mesh;
}

function buildStarfield(): THREE.Points {
  const starCount = 260;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const phi = Math.acos(1 - (2 * (i + 0.5)) / starCount);
    const r = 20 + (i % 7) * 1.3;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeom = new THREE.BufferGeometry();
  starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  return new THREE.Points(
    starGeom,
    new THREE.PointsMaterial({ color: 0xd9cfb8, size: 0.08, transparent: true, opacity: 0.45 }),
  );
}

function buildArmillaryRings(scene: THREE.Scene, isSouthernFlip: boolean): THREE.Group {
  const bronzePrimary = new THREE.MeshStandardMaterial({
    color: 0xc9a66b,
    metalness: 0.72,
    roughness: 0.34,
  });
  const bronzeMuted = new THREE.MeshStandardMaterial({
    color: 0x8b754e,
    metalness: 0.62,
    roughness: 0.46,
  });
  const slateSteel = new THREE.MeshStandardMaterial({
    color: 0x6c8ca8,
    metalness: 0.5,
    roughness: 0.45,
    transparent: true,
    opacity: 0.65,
  });

  // 1. Horizontal Reference Ring (Horizon plane, XZ)
  const horizonRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.55, 0.042, 16, 128),
    bronzePrimary,
  );
  horizonRing.rotation.x = Math.PI / 2;
  scene.add(horizonRing);

  const horizonInnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.36, 0.015, 12, 128),
    bronzeMuted,
  );
  horizonInnerRing.rotation.x = Math.PI / 2;
  scene.add(horizonInnerRing);

  // 2. Vertical Meridian & Equinox Brass Arches
  const meridianRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.65, 0.032, 16, 128),
    bronzeMuted,
  );
  meridianRing.rotation.y = Math.PI / 2;
  scene.add(meridianRing);

  scene.add(new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.018, 12, 128), slateSteel));

  const cardinalCoords: Array<[number, number, number, string]> = [
    [-5.15, 0.12, 0, '东 · 震'],
    [5.15, 0.12, 0, '西 · 兑'],
    [0, 0.12, -5.15, isSouthernFlip ? '北 · 坎' : '南 · 离'],
    [0, 0.12, 5.15, isSouthernFlip ? '南 · 离' : '北 · 坎'],
  ];
  for (const [cx, cy, cz, label] of cardinalCoords) {
    const sp = createTextSprite(label, '#e4c78d', 28, 'rgba(12, 15, 22, 0.85)');
    sp.position.set(cx, cy, cz);
    sp.scale.set(1.22, 0.36, 1);
    scene.add(sp);
  }

  // 3. Center Earth Observer Anchor
  const earthGroup = new THREE.Group();
  earthGroup.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0x3b7178,
        emissive: 0x163339,
        roughness: 0.42,
        metalness: 0.18,
      }),
    ),
  );
  earthGroup.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0x86c0b2,
        wireframe: true,
        transparent: true,
        opacity: 0.25,
      }),
    ),
  );
  scene.add(earthGroup);

  // 4. Schematic Tilted Ecliptic Group (23.44° obliquity)
  const eclipticGroup = new THREE.Group();
  eclipticGroup.rotation.x = SCHEMATIC_ECLIPTIC_TILT_RAD;
  scene.add(eclipticGroup);

  const zodiacRingOuter = new THREE.Mesh(
    new THREE.TorusGeometry(3.88, 0.048, 16, 128),
    bronzePrimary,
  );
  zodiacRingOuter.rotation.x = Math.PI / 2;
  eclipticGroup.add(zodiacRingOuter);

  const zodiacRingInner = new THREE.Mesh(
    new THREE.TorusGeometry(3.38, 0.022, 12, 128),
    bronzeMuted,
  );
  zodiacRingInner.rotation.x = Math.PI / 2;
  eclipticGroup.add(zodiacRingInner);

  const baguaRing = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.024, 12, 128), bronzeMuted);
  baguaRing.rotation.x = Math.PI / 2;
  eclipticGroup.add(baguaRing);

  const outerTrackPts: THREE.Vector3[] = [];
  for (let deg = 0; deg <= 360; deg += 4) {
    const rRad = (deg * Math.PI) / 180;
    outerTrackPts.push(new THREE.Vector3(Math.cos(rRad) * 4.22, 0, Math.sin(rRad) * 4.22));
  }
  const outerTrackLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(outerTrackPts),
    new THREE.LineDashedMaterial({
      color: 0x7fa4b0,
      dashSize: 0.18,
      gapSize: 0.14,
      transparent: true,
      opacity: 0.45,
    }),
  );
  outerTrackLine.computeLineDistances();
  eclipticGroup.add(outerTrackLine);

  const tickMat = new THREE.LineBasicMaterial({ color: 0xc9a66b, transparent: true, opacity: 0.45 });
  for (let i = 0; i < 12; i += 1) {
    const sector = KNOWLEDGE_DICT.zodiacSectors[i]!;
    const startPt = eclipticLocalPosition(i * 30, 0, 3.38, isSouthernFlip);
    const endPt = eclipticLocalPosition(i * 30, 0, 3.88, isSouthernFlip);
    eclipticGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([startPt, endPt]), tickMat));

    const midPt = eclipticLocalPosition(i * 30 + 15, 0, 3.63, isSouthernFlip);
    const glyph = ZODIAC_GLYPHS[sector.zodiacId as keyof typeof ZODIAC_GLYPHS];
    const zSprite = createTextSprite(
      `${glyph} ${sector.zodiacCn.slice(0, 2)}`,
      '#d7c39a',
      24,
      'rgba(16, 20, 28, 0.72)',
    );
    zSprite.position.set(midPt.x, 0.14, midPt.z);
    zSprite.scale.set(0.95, 0.29, 1);
    eclipticGroup.add(zSprite);
  }

  for (const item of BAGUA_RING_ITEMS) {
    const pt = eclipticLocalPosition(item.lon, 0, 2.1, isSouthernFlip);
    const bSprite = createTextSprite(
      `${item.trigram}${item.name}`,
      '#c9a66b',
      24,
      'rgba(14, 17, 23, 0.68)',
    );
    bSprite.position.set(pt.x, 0.08, pt.z);
    bSprite.scale.set(0.76, 0.24, 1);
    eclipticGroup.add(bSprite);
  }

  return eclipticGroup;
}

function buildPlanetNodes(
  eclipticGroup: THREE.Group,
  ephemeris: BirthEphemerisSnapshot,
): { bodyNodes: Map<GeocentricBodyId, DynamicBodyNodes>; clickableMeshes: THREE.Object3D[] } {
  const bodyNodes = new Map<GeocentricBodyId, DynamicBodyNodes>();
  const clickableMeshes: THREE.Object3D[] = [];

  for (const body of ALL_3D_BODIES) {
    const meta = BODY_DISPLAY_META[body];
    const isOuter = meta.isOuterEraOnly;
    const orbitRadius = body === 'Sun' ? 2.86 : body === 'Moon' ? 2.66 : isOuter ? 4.22 : 3.04;
    const sphereRadius =
      body === 'Sun'
        ? 0.23
        : body === 'Jupiter'
          ? 0.17
          : body === 'Saturn'
            ? 0.15
            : isOuter
              ? 0.1
              : 0.135;

    const colorHex = new THREE.Color(meta.color);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: body === 'Sun' ? 0.72 : isOuter ? 0.18 : 0.34,
      roughness: 0.32,
      metalness: 0.15,
      transparent: isOuter,
      opacity: isOuter ? 0.72 : 1,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(sphereRadius, 24, 18), mat);
    mesh.userData = { bodyId: body };
    eclipticGroup.add(mesh);
    clickableMeshes.push(mesh);

    if (body === 'Saturn') {
      const saturnRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.27, 0.022, 10, 48),
        new THREE.MeshStandardMaterial({ color: 0xd9ba7c, roughness: 0.45, metalness: 0.3 }),
      );
      saturnRing.rotation.x = Math.PI / 2.6;
      mesh.add(saturnRing);
    }

    const selectionRing = new THREE.Mesh(
      new THREE.TorusGeometry(sphereRadius + 0.11, 0.018, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0xf1d18b }),
    );
    selectionRing.rotation.x = Math.PI / 2;
    selectionRing.visible = false;
    mesh.add(selectionRing);

    const state = ephemeris.geocentric[body];
    const labelText = `${meta.glyph} ${meta.westernCn}${state.isRetrograde ? ' Rx' : ''}`;
    const label = createTextSprite(
      labelText,
      isOuter ? '#9ab6c2' : '#f3ebd8',
      isOuter ? 22 : 25,
      isOuter ? 'rgba(13, 17, 24, 0.62)' : 'rgba(15, 19, 27, 0.82)',
    );
    label.scale.set(isOuter ? 0.96 : 1.14, isOuter ? 0.28 : 0.34, 1);
    eclipticGroup.add(label);

    bodyNodes.set(body, { mesh, label, selectionRing, radius: orbitRadius });
  }

  return { bodyNodes, clickableMeshes };
}

/**
 * Pre-allocates reusable Local Space sky-dome vectors + horizon drop-lines + tip markers
 * so slider updates mutate vertex buffers in-place with zero geometry/material churn (V2-12).
 */
function buildLocalSpaceOverlay(scene: THREE.Scene): {
  group: THREE.Group;
  nodes: Map<ClassicalSevenBodyId, LocalSpaceNode>;
} {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const nodes = new Map<ClassicalSevenBodyId, LocalSpaceNode>();
  const dropMat = new THREE.LineBasicMaterial({
    color: 0x72a1c9,
    transparent: true,
    opacity: 0.32,
  });

  for (const body of CLASSICAL_SEVEN_ORDER) {
    const meta = BODY_DISPLAY_META[body];
    const color = new THREE.Color(meta.color);

    const rayPositions = new Float32Array(6);
    const rayGeom = new THREE.BufferGeometry();
    const rayAttr = new THREE.BufferAttribute(rayPositions, 3);
    rayGeom.setAttribute('position', rayAttr);
    const rayMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 });
    group.add(new THREE.Line(rayGeom, rayMat));

    const dropPositions = new Float32Array(6);
    const dropGeom = new THREE.BufferGeometry();
    const dropAttr = new THREE.BufferAttribute(dropPositions, 3);
    dropGeom.setAttribute('position', dropAttr);
    group.add(new THREE.Line(dropGeom, dropMat));

    const tipMarker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color }),
    );
    group.add(tipMarker);

    nodes.set(body, { rayPositions, rayAttr, rayMat, dropPositions, dropAttr, tipMarker });
  }

  return { group, nodes };
}

function disposeSceneResources(scene: THREE.Scene): void {
  const disposedMaterials = new Set<THREE.Material>();
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!disposedMaterials.has(m)) {
          m.dispose();
          disposedMaterials.add(m);
        }
      }
    }
    if (obj instanceof THREE.Sprite) {
      obj.material.map?.dispose();
      obj.material.dispose();
    }
  });
}

export const Armillary3DCanvas: React.FC<Armillary3DCanvasProps> = ({
  ephemeris,
  wheelAlignment,
  showLocalSpace,
  selectedBody,
  onSelectBody,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<Armillary3DCameraPreset>('perspective45');
  const [webglReady, setWebglReady] = useState<boolean>(() => canInitializeWebGL());
  const [touchRotateEnabled, setTouchRotateEnabled] = useState<boolean>(false);

  const isSouthernFlip = wheelAlignment.compassOrientation.isSouthernFlip;

  const sceneStateRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    domElement: HTMLCanvasElement;
    targetCamPos: THREE.Vector3 | null;
    bodyNodes: Map<GeocentricBodyId, DynamicBodyNodes>;
    localSpaceGroup: THREE.Group;
    localSpaceNodes: Map<ClassicalSevenBodyId, LocalSpaceNode>;
  } | null>(null);

  const touchRotateRef = useRef<boolean>(touchRotateEnabled);
  touchRotateRef.current = touchRotateEnabled;

  useEffect(() => {
    const st = sceneStateRef.current;
    if (!st) return;
    const isCoarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);
    const allowControls = !isCoarse || touchRotateEnabled;
    st.controls.enabled = allowControls;
    st.domElement.style.touchAction = allowControls ? 'none' : 'pan-y';
  }, [touchRotateEnabled]);

  const cameraPresetRef = useRef<Armillary3DCameraPreset>(cameraPreset);
  cameraPresetRef.current = cameraPreset;

  const onSelectBodyRef = useRef(onSelectBody);
  onSelectBodyRef.current = onSelectBody;

  const ephemerisRef = useRef(ephemeris);
  ephemerisRef.current = ephemeris;

  // Build Three.js scene cleanly and preserve active cameraPreset across hemisphere rebuilds (V2-05)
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
      cachedWebGLSupport = false;
      setWebglReady(false);
      return undefined;
    }

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(360, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const activeCamPos = CAMERA_PRESETS[cameraPresetRef.current].pos;
    camera.position.set(activeCamPos[0], activeCamPos[1], activeCamPos[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 5.4;
    controls.maxDistance = 16.5;
    controls.target.set(0, 0, 0);
    const isCoarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);
    const allowControls = !isCoarse || touchRotateRef.current;
    controls.enabled = allowControls;
    renderer.domElement.style.touchAction = allowControls ? 'none' : 'pan-y';
    controls.update();

    scene.add(new THREE.AmbientLight(0xd8d0be, 0.72));
    const keyLight = new THREE.DirectionalLight(0xf3d7a3, 1.35);
    keyLight.position.set(7, 10, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x6c9dc7, 0.65);
    rimLight.position.set(-8, -4, -7);
    scene.add(rimLight);

    scene.add(buildStarfield());
    const eclipticGroup = buildArmillaryRings(scene, isSouthernFlip);
    const { bodyNodes, clickableMeshes } = buildPlanetNodes(eclipticGroup, ephemerisRef.current);
    const { group: localSpaceGroup, nodes: localSpaceNodes } = buildLocalSpaceOverlay(scene);

    sceneStateRef.current = {
      camera,
      controls,
      domElement: renderer.domElement,
      targetCamPos: null,
      bodyNodes,
      localSpaceGroup,
      localSpaceNodes,
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerUp = (ev: PointerEvent) => {
      if (!pointerDownPos) return;
      const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (moved > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const firstBody = hits[0]?.object.userData?.bodyId as SolarSystemBodyId | undefined;
      if (firstBody) {
        onSelectBodyRef.current(firstBody);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(260, Math.floor(entry.contentRect.width));
      const h = Math.max(320, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let isVisible = true;
    const animate = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const st = sceneStateRef.current;
      if (!st) return;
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
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      sceneStateRef.current = null;
    };
  }, [webglReady, isSouthernFlip]);

  // Synchronize planet positions and in-place Local Space vertex buffers without reallocations
  useEffect(() => {
    const st = sceneStateRef.current;
    if (!st) return;

    for (const body of ALL_3D_BODIES) {
      const node = st.bodyNodes.get(body);
      if (!node) continue;
      const geo = ephemeris.geocentric[body];
      const pos = eclipticLocalPosition(
        geo.apparentEclipticLongitudeDeg,
        geo.apparentEclipticLatitudeDeg,
        node.radius,
        isSouthernFlip,
      );
      node.mesh.position.copy(pos);
      node.label.position.set(pos.x, pos.y + 0.36, pos.z);
      node.selectionRing.visible = selectedBody === body;
    }

    st.localSpaceGroup.visible = showLocalSpace;
    if (showLocalSpace) {
      for (const body of CLASSICAL_SEVEN_ORDER) {
        const lsNode = st.localSpaceNodes.get(body);
        if (!lsNode) continue;
        const geo = ephemeris.geocentric[body];
        const tip = localSpaceVector(
          geo.azimuthDeg,
          geo.altitudeDeg,
          LOCAL_SPACE_DOME_RADIUS,
          isSouthernFlip,
        );

        // Ray from Earth origin (0,0,0) to true horizontal sky-dome vector
        lsNode.rayPositions[0] = 0;
        lsNode.rayPositions[1] = 0;
        lsNode.rayPositions[2] = 0;
        lsNode.rayPositions[3] = tip.x;
        lsNode.rayPositions[4] = tip.y;
        lsNode.rayPositions[5] = tip.z;
        lsNode.rayAttr.needsUpdate = true;
        lsNode.rayMat.opacity = selectedBody === body ? 0.95 : 0.48;

        // Vertical drop-line from dome tip down to horizon plane (y = 0)
        lsNode.dropPositions[0] = tip.x;
        lsNode.dropPositions[1] = tip.y;
        lsNode.dropPositions[2] = tip.z;
        lsNode.dropPositions[3] = tip.x;
        lsNode.dropPositions[4] = 0;
        lsNode.dropPositions[5] = tip.z;
        lsNode.dropAttr.needsUpdate = true;

        lsNode.tipMarker.position.copy(tip);
        const s = selectedBody === body ? 1.45 : 1.0;
        lsNode.tipMarker.scale.set(s, s, s);
      }
    }
  }, [ephemeris, isSouthernFlip, selectedBody, showLocalSpace]);

  const handleSelectCameraPreset = (preset: Armillary3DCameraPreset) => {
    setCameraPreset(preset);
    cameraPresetRef.current = preset;
    const st = sceneStateRef.current;
    if (!st) return;
    const [x, y, z] = CAMERA_PRESETS[preset].pos;
    st.targetCamPos = new THREE.Vector3(x, y, z);
  };

  const fallbackBodies = useMemo(
    () =>
      CLASSICAL_SEVEN_ORDER.map((body) => ({
        body,
        meta: BODY_DISPLAY_META[body],
        state: ephemeris.geocentric[body],
      })),
    [ephemeris.geocentric],
  );

  return (
    <div className="armillary-3d-shell">
      <div className="armillary-3d-controls">
        <div className="seg-group" role="group" aria-label="3D 观测视角预设">
          {(Object.keys(CAMERA_PRESETS) as Armillary3DCameraPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`seg-btn ${cameraPreset === key ? 'active' : ''}`}
              onClick={() => handleSelectCameraPreset(key)}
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

      <div className="armillary-3d-basis-note" role="note">
        坐标系说明：倾斜青铜黄道环为地心视黄经立体示意（倾角 23.44°）；开启「空间方位射线」后，菱形端点的独立矢量与垂线同步投射引擎实测的本地真实地平方位角与高度角。
      </div>

      {webglReady ? (
        <div
          ref={containerRef}
          className={`armillary-3d-viewport ${touchRotateEnabled ? 'touch-rotate-on' : ''}`}
          style={{ touchAction: touchRotateEnabled ? 'none' : 'pan-y' }}
          data-camera-preset={cameraPreset}
          role="img"
          aria-label="3D 透视立体浑天仪交互视口"
        />
      ) : (
        <div className="armillary-3d-fallback" role="region" aria-label="2.5D 透视浑天仪降级预览">
          <div className="armillary-fallback-rings" aria-hidden="true">
            <div className="fallback-ring ring-outer" />
            <div className="fallback-ring ring-ecliptic" />
            <div className="fallback-ring ring-inner" />
            <div className="fallback-core">地心</div>
          </div>
          <p className="armillary-fallback-caption">
            当前浏览环境暂未启用 WebGL 硬件加速，已自动切换为 2.5D 空间透视预览。
          </p>
          <div className="armillary-fallback-pills">
            {fallbackBodies.map(({ body, meta, state }) => (
              <button
                key={body}
                type="button"
                className={`preset-chip ${selectedBody === body ? 'active' : ''}`}
                onClick={() => onSelectBody(body)}
              >
                <span style={{ color: meta.color }}>{meta.glyph}</span>
                <span>{meta.westernCn}</span>
                <span className="mono">{state.apparentEclipticLongitudeDeg.toFixed(1)}°</span>
                {state.isRetrograde && <span className="rx-badge">Rx</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Armillary3DCanvas;
