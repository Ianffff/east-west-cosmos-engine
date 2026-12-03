import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  BirthEphemerisSnapshot,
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

export type Armillary3DCameraPreset = 'perspective45' | 'top_down' | 'horizon';

export interface Armillary3DCanvasProps {
  ephemeris: BirthEphemerisSnapshot;
  wheelAlignment: EastWestWheelAlignment;
  showLocalSpace: boolean;
  selectedBody: SolarSystemBodyId | null;
  onSelectBody: (body: SolarSystemBodyId) => void;
}

const OUTER_PLANETS: readonly OuterPlanetId[] = ['Uranus', 'Neptune', 'Pluto'];
const ECLIPTIC_TILT_RAD = (23.44 * Math.PI) / 180;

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

const CAMERA_PRESETS: Record<Armillary3DCameraPreset, { label: string; pos: [number, number, number] }> = {
  perspective45: { label: '45° 浑天透视', pos: [0, 6.2, 8.6] },
  top_down: { label: '顶视星图', pos: [0, 11.4, 0.85] },
  horizon: { label: '地平视角', pos: [0.4, 1.8, 10.2] },
};

function canInitializeWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    return Boolean(gl);
  } catch {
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
 * Pure screen-space 3D placement mapping from engine-provided ecliptic (lonDeg, latDeg)
 * onto the tilted Armillary ecliptic ring group.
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
 * Maps engine-provided horizontal (azimuthDeg, altitudeDeg) into Local Space 3D vector.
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
  saturnRing?: THREE.Mesh;
  radius: number;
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

  const isSouthernFlip = wheelAlignment.compassOrientation.isSouthernFlip;

  // Refs for live scene updates without recreating the WebGLRenderer
  const sceneStateRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    targetCamPos: THREE.Vector3 | null;
    bodyNodes: Map<GeocentricBodyId, DynamicBodyNodes>;
    localSpaceGroup: THREE.Group;
    cardinalSprites: THREE.Sprite[];
  } | null>(null);

  const onSelectBodyRef = useRef(onSelectBody);
  onSelectBodyRef.current = onSelectBody;

  const ephemerisRef = useRef(ephemeris);
  ephemerisRef.current = ephemeris;

  const isSouthernRef = useRef(isSouthernFlip);
  isSouthernRef.current = isSouthernFlip;

  // Build Three.js scene once on mount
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
    const initPos = CAMERA_PRESETS.perspective45.pos;
    camera.position.set(initPos[0], initPos[1], initPos[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 5.4;
    controls.maxDistance = 16.5;

    // Warm observatory & bronze rim lighting
    scene.add(new THREE.AmbientLight(0xd8d0be, 0.72));
    const keyLight = new THREE.DirectionalLight(0xf3d7a3, 1.35);
    keyLight.position.set(7, 10, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x6c9dc7, 0.65);
    rimLight.position.set(-8, -4, -7);
    scene.add(rimLight);

    // Subtle deep-space background stars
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
    const starMat = new THREE.PointsMaterial({
      color: 0xd9cfb8,
      size: 0.08,
      transparent: true,
      opacity: 0.45,
    });
    scene.add(new THREE.Points(starGeom, starMat));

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

    // 2. Vertical Meridian Brass Arch (gives iconic classical armillary silhouette)
    const meridianRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.65, 0.032, 16, 128),
      bronzeMuted,
    );
    meridianRing.rotation.y = Math.PI / 2;
    scene.add(meridianRing);

    const equinoxArch = new THREE.Mesh(
      new THREE.TorusGeometry(4.65, 0.018, 12, 128),
      slateSteel,
    );
    scene.add(equinoxArch);

    // Horizon cardinal plaques (updated when hemisphere changes)
    const cardinalSprites: THREE.Sprite[] = [];
    const cardinalCoords: Array<[number, number, number, string]> = [
      [-5.15, 0.12, 0, '东 · 震'],
      [5.15, 0.12, 0, '西 · 兑'],
      [0, 0.12, -5.15, isSouthernRef.current ? '北 · 坎' : '南 · 离'],
      [0, 0.12, 5.15, isSouthernRef.current ? '南 · 离' : '北 · 坎'],
    ];
    for (const [cx, cy, cz, label] of cardinalCoords) {
      const sp = createTextSprite(label, '#e4c78d', 28, 'rgba(12, 15, 22, 0.85)');
      sp.position.set(cx, cy, cz);
      sp.scale.set(1.22, 0.36, 1);
      scene.add(sp);
      cardinalSprites.push(sp);
    }

    // 3. Center Earth Observer Anchor
    const earthGroup = new THREE.Group();
    const earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0x3b7178,
        emissive: 0x163339,
        roughness: 0.42,
        metalness: 0.18,
      }),
    );
    earthGroup.add(earthMesh);
    const earthWire = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0x86c0b2,
        wireframe: true,
        transparent: true,
        opacity: 0.25,
      }),
    );
    earthGroup.add(earthWire);
    scene.add(earthGroup);

    // 4. Tilted Ecliptic Group (23.44° obliquity — Zodiac + 24 Solar Terms + Bagua + Planets)
    const eclipticGroup = new THREE.Group();
    eclipticGroup.rotation.x = ECLIPTIC_TILT_RAD;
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

    // Bagua & 24 Solar Terms inner bronze ring
    const baguaRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.38, 0.024, 12, 128),
      bronzeMuted,
    );
    baguaRing.rotation.x = Math.PI / 2;
    eclipticGroup.add(baguaRing);

    // Outer Era Dashed Track for Uranus / Neptune / Pluto
    const outerTrackPts: THREE.Vector3[] = [];
    for (let deg = 0; deg <= 360; deg += 4) {
      const rRad = (deg * Math.PI) / 180;
      outerTrackPts.push(new THREE.Vector3(Math.cos(rRad) * 4.22, 0, Math.sin(rRad) * 4.22));
    }
    const outerTrackGeom = new THREE.BufferGeometry().setFromPoints(outerTrackPts);
    const outerTrackLine = new THREE.Line(
      outerTrackGeom,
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

    // 12 Zodiac Sector Spokes & Glyph Sprites
    const tickMat = new THREE.LineBasicMaterial({
      color: 0xc9a66b,
      transparent: true,
      opacity: 0.45,
    });
    for (let i = 0; i < 12; i += 1) {
      const sector = KNOWLEDGE_DICT.zodiacSectors[i]!;
      const startPt = eclipticLocalPosition(i * 30, 0, 3.38, isSouthernRef.current);
      const endPt = eclipticLocalPosition(i * 30, 0, 3.88, isSouthernRef.current);
      const spokeGeom = new THREE.BufferGeometry().setFromPoints([startPt, endPt]);
      eclipticGroup.add(new THREE.Line(spokeGeom, tickMat));

      const midPt = eclipticLocalPosition(i * 30 + 15, 0, 3.63, isSouthernRef.current);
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

    // 8 Bagua inner ring plaques
    for (const item of BAGUA_RING_ITEMS) {
      const pt = eclipticLocalPosition(item.lon, 0, 2.1, isSouthernRef.current);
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

    // 5. Planets (Classical Seven + Outer Three)
    const bodyNodes = new Map<GeocentricBodyId, DynamicBodyNodes>();
    const clickableMeshes: THREE.Object3D[] = [];

    const allBodies: readonly GeocentricBodyId[] = [...CLASSICAL_SEVEN_ORDER, ...OUTER_PLANETS];
    for (const body of allBodies) {
      const meta = BODY_DISPLAY_META[body];
      const isOuter = meta.isOuterEraOnly;
      const orbitRadius = body === 'Sun' ? 2.86 : body === 'Moon' ? 2.66 : isOuter ? 4.22 : 3.04;
      const sphereRadius =
        body === 'Sun' ? 0.23 : body === 'Jupiter' ? 0.17 : body === 'Saturn' ? 0.15 : isOuter ? 0.1 : 0.135;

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

      let saturnRing: THREE.Mesh | undefined;
      if (body === 'Saturn') {
        saturnRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.27, 0.022, 10, 48),
          new THREE.MeshStandardMaterial({
            color: 0xd9ba7c,
            roughness: 0.45,
            metalness: 0.3,
          }),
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

      const state = ephemerisRef.current.geocentric[body];
      const labelText = `${meta.glyph} ${meta.westernCn}${state.isRetrograde ? ' Rx' : ''}`;
      const label = createTextSprite(
        labelText,
        isOuter ? '#9ab6c2' : '#f3ebd8',
        isOuter ? 22 : 25,
        isOuter ? 'rgba(13, 17, 24, 0.62)' : 'rgba(15, 19, 27, 0.82)',
      );
      label.scale.set(isOuter ? 0.96 : 1.14, isOuter ? 0.28 : 0.34, 1);
      eclipticGroup.add(label);

      bodyNodes.set(body, {
        mesh,
        label,
        selectionRing,
        saturnRing,
        radius: orbitRadius,
      });
    }

    // 6. Optional 3D Local Space Azimuth Rays Group
    const localSpaceGroup = new THREE.Group();
    scene.add(localSpaceGroup);

    sceneStateRef.current = {
      camera,
      controls,
      targetCamPos: null,
      bodyNodes,
      localSpaceGroup,
      cardinalSprites,
    };

    // Raycaster for interactive planet selection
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

    // Responsive ResizeObserver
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

    // Smooth render loop
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const st = sceneStateRef.current;
      if (st?.targetCamPos) {
        camera.position.lerp(st.targetCamPos, 0.09);
        if (camera.position.distanceTo(st.targetCamPos) < 0.06) {
          st.targetCamPos = null;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
        if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
      sceneStateRef.current = null;
    };
  }, [webglReady, isSouthernFlip]);

  // Synchronize planet positions, selection highlight, and Local Space rays with slider/ephemeris changes
  useEffect(() => {
    const st = sceneStateRef.current;
    if (!st) return;

    const allBodies: readonly GeocentricBodyId[] = [...CLASSICAL_SEVEN_ORDER, ...OUTER_PLANETS];
    for (const body of allBodies) {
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

    // Rebuild 3D Local Space rays cleanly when enabled
    while (st.localSpaceGroup.children.length > 0) {
      const child = st.localSpaceGroup.children[0]!;
      st.localSpaceGroup.remove(child);
      if (child instanceof THREE.Line) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }

    if (showLocalSpace) {
      const origin = new THREE.Vector3(0, 0, 0);
      for (const body of CLASSICAL_SEVEN_ORDER) {
        const geo = ephemeris.geocentric[body];
        const meta = BODY_DISPLAY_META[body];
        const target = localSpaceVector(geo.azimuthDeg, geo.altitudeDeg, 4.45, isSouthernFlip);
        const geom = new THREE.BufferGeometry().setFromPoints([origin, target]);
        const line = new THREE.Line(
          geom,
          new THREE.LineBasicMaterial({
            color: new THREE.Color(meta.color),
            transparent: true,
            opacity: selectedBody === body ? 0.92 : 0.45,
          }),
        );
        st.localSpaceGroup.add(line);
      }
    }
  }, [ephemeris, isSouthernFlip, selectedBody, showLocalSpace]);

  // Smooth camera preset transition
  const handleSelectCameraPreset = (preset: Armillary3DCameraPreset) => {
    setCameraPreset(preset);
    const st = sceneStateRef.current;
    if (!st) return;
    const [x, y, z] = CAMERA_PRESETS[preset].pos;
    st.targetCamPos = new THREE.Vector3(x, y, z);
  };

  // Fallback list for non-WebGL / headless environments (never throws!)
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

        <span className="armillary-3d-hint">
          拖拽旋转 360° · 滚轮缩放 · 点击星体聚焦观测
        </span>
      </div>

      {webglReady ? (
        <div
          ref={containerRef}
          className="armillary-3d-viewport"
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
