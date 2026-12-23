import * as THREE from 'three';
import type {
  CityHeatmapMarker,
  CityHeatmapResponse,
  CityZoneColor,
  CityZoneHeatmap,
} from '../types/civic';

export interface SunnyZoneHandle {
  areaId: string;
  zoneData: CityZoneHeatmap;
  fillMesh: THREE.Mesh;
  fillMat: THREE.MeshBasicMaterial;
  borderMat: THREE.MeshBasicMaterial;
  glowBorderMat: THREE.MeshBasicMaterial;
  phase: number;
}

export interface SunnyMarkerHandle {
  marker: CityHeatmapMarker;
  group: THREE.Group;
  pinHead: THREE.Group;
  labelSprite: THREE.Sprite;
  pulseRingInner: THREE.Mesh;
  pulseRingOuter: THREE.Mesh;
  worldX: number;
  worldZ: number;
  baseY: number;
  phase: number;
}

export interface SunnyVehicleHandle {
  group: THREE.Group;
  axis: 'x' | 'z';
  direction: 1 | -1;
  speed: number;
  minBound: number;
  maxBound: number;
  yFn?: (pos: number) => number;
}

export interface SunnyCloudHandle {
  group: THREE.Group;
  speed: number;
  minX: number;
  maxX: number;
}

export interface SunnyMetroHandle {
  group: THREE.Group;
  direction: 1 | -1;
  speed: number;
  minX: number;
  maxX: number;
  trackY: number;
}

export interface SunnyCityAssets {
  cityGroup: THREE.Group;
  zoneHandles: SunnyZoneHandle[];
  markerHandles: SunnyMarkerHandle[];
  vehicleHandles: SunnyVehicleHandle[];
  cloudHandles: SunnyCloudHandle[];
  metroHandles: SunnyMetroHandle[];
  zoneInteractiveMeshes: THREE.Mesh[];
  markerInteractiveMeshes: THREE.Mesh[];
  starMat: THREE.PointsMaterial;
  updateZones: (zones: CityZoneHeatmap[], showHeatmap: boolean, selectedAreaId: string | null) => void;
  updateMarkers: (markers: CityHeatmapMarker[], zones: CityZoneHeatmap[]) => void;
  setMarkersVisible: (visible: boolean) => void;
  setThemeMode: (mode: 'light' | 'dark') => void;
  getMarkerWorldAnchor: (markerId: string) => THREE.Vector3 | null;
  dispose: () => void;
}

export function getZoneColorHex(zone: CityZoneColor): string {
  if (zone === 'RED') return '#ef4444';
  if (zone === 'YELLOW') return '#f59e0b';
  return '#10b981';
}

export function getMarkerColorHex(marker: CityHeatmapMarker): string {
  if (marker.status === 'Closed' || marker.status === 'Resolved') return '#10b981';
  if (marker.status === 'Resolved - Awaiting Verification') return '#0ea5e9';
  if (marker.priority_score >= 70) return '#ef4444';
  return '#f59e0b';
}

export function getShortCategoryLabel(marker: CityHeatmapMarker): string {
  if (marker.status === 'Closed' || marker.status === 'Resolved') return 'Resolved';
  switch (marker.issue_type) {
    case 'pothole':
      return 'Potholes';
    case 'garbage':
    case 'illegal_dumping':
      return 'Garbage';
    case 'streetlight':
      return 'Streetlights';
    case 'incomplete_construction':
      return 'Work Site';
    default:
      return 'Road Issue';
  }
}

export function getPinSubtext(marker: CityHeatmapMarker): string {
  if (marker.status === 'Closed' || marker.status === 'Resolved') return 'Healthy · Closed';
  if (marker.status === 'Resolved - Awaiting Verification') return 'Awaiting Check';
  if (marker.priority_score >= 70) return 'High Severity';
  return `P${marker.priority_score} · ${marker.status}`;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createDaytimeAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c8d6be';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle urban lawn/courtyard patches
  const rand = seededRand(42);
  for (let i = 0; i < 420; i += 1) {
    const x = rand() * 512;
    const y = rand() * 512;
    const sz = 10 + rand() * 26;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(134, 179, 122, 0.25)' : 'rgba(226, 224, 212, 0.35)';
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 512; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createSunnyFacadeTexture(
  baseHex: string,
  windowHex: string,
  balconyHex: string,
  rows: number,
  cols: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 512);

  const padX = 14;
  const padY = 16;
  const cw = (256 - padX * 2) / cols;
  const ch = (512 - padY * 2) / rows;

  for (let r = 0; r < rows; r += 1) {
    ctx.fillStyle = balconyHex;
    ctx.fillRect(0, padY + r * ch - 2, 256, 4);
    for (let col = 0; col < cols; col += 1) {
      const bright = (r * 7 + col * 11) % 5 !== 0;
      ctx.fillStyle = bright ? windowHex : '#64748b';
      ctx.globalAlpha = bright ? 0.88 : 0.72;
      ctx.fillRect(padX + col * cw + 3, padY + r * ch + 5, cw - 6, ch - 11);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createNightWindowEmissiveTexture(
  rows: number,
  cols: number,
  warmHex: string,
  coolHex: string,
  seed: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 256, 512);

  const rand = seededRand(seed);
  const padX = 14;
  const padY = 16;
  const cw = (256 - padX * 2) / cols;
  const ch = (512 - padY * 2) / rows;

  for (let r = 0; r < rows; r += 1) {
    for (let col = 0; col < cols; col += 1) {
      const litRoll = rand();
      // Keep ~38% of windows realistically lit so buildings stay dark & crisp
      if (litRoll < 0.62) continue;
      ctx.fillStyle = litRoll > 0.89 ? coolHex : warmHex;
      ctx.globalAlpha = 0.42 + rand() * 0.42;
      ctx.fillRect(padX + col * cw + 3, padY + r * ch + 5, cw - 6, ch - 11);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createPinGlyphTexture(
  issueType: CityHeatmapMarker['issue_type'],
  isResolved: boolean
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isResolved) {
    ctx.beginPath();
    ctx.moveTo(36, 66);
    ctx.lineTo(56, 86);
    ctx.lineTo(94, 44);
    ctx.stroke();
  } else if (issueType === 'pothole') {
    ctx.beginPath();
    ctx.moveTo(64, 28);
    ctx.lineTo(98, 90);
    ctx.lineTo(30, 90);
    ctx.closePath();
    ctx.stroke();
    ctx.fillRect(60, 48, 8, 22);
    ctx.beginPath();
    ctx.arc(64, 80, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (issueType === 'garbage' || issueType === 'illegal_dumping') {
    ctx.strokeRect(42, 46, 44, 48);
    ctx.beginPath();
    ctx.moveTo(34, 46);
    ctx.lineTo(94, 46);
    ctx.moveTo(54, 34);
    ctx.lineTo(74, 34);
    ctx.stroke();
  } else if (issueType === 'streetlight') {
    ctx.beginPath();
    ctx.arc(64, 52, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(53, 80);
    ctx.lineTo(75, 80);
    ctx.moveTo(57, 92);
    ctx.lineTo(71, 92);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(64, 28);
    ctx.lineTo(94, 64);
    ctx.lineTo(64, 98);
    ctx.lineTo(34, 64);
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCalloutBadgeTexture(
  title: string,
  subtitle: string,
  colorHex: string,
  isResolved: boolean
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 108;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 360, 108);

  const r = 18;
  const x = 6;
  const y = 8;
  const w = 348;
  const h = 90;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = 'rgba(11, 22, 42, 0.93)';
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = colorHex;
  ctx.stroke();

  // Icon badge square
  ctx.fillStyle = colorHex;
  ctx.beginPath();
  ctx.roundRect(22, 26, 48, 52, 12);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isResolved ? '✓' : '!', 46, 53);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 27px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(title, 84, 41);

  ctx.fillStyle = isResolved ? '#6ee7b7' : colorHex === '#ef4444' ? '#fda4af' : '#fcd34d';
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, 84, 71);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSkyDome(): { mesh: THREE.Mesh; mat: THREE.ShaderMaterial } {
  const skyGeo = new THREE.SphereGeometry(255, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color('#1e72d8') },
      midColor: { value: new THREE.Color('#64b5f6') },
      horizonColor: { value: new THREE.Color('#dff2ff') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t1 = smoothstep(0.0, 0.22, max(h, 0.0));
        float t2 = smoothstep(0.14, 0.68, max(h, 0.0));
        vec3 col = mix(horizonColor, midColor, t1);
        col = mix(col, topColor, t2);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(skyGeo, mat), mat };
}

export function buildBengaluruSunnyCity(
  snapshot: CityHeatmapResponse,
  options: { maxAnisotropy: number; showHeatmap: boolean }
): SunnyCityAssets {
  const staticGeos: THREE.BufferGeometry[] = [];
  const staticMats: THREE.Material[] = [];
  const staticTexs: THREE.Texture[] = [];

  let dynGeos: THREE.BufferGeometry[] = [];
  let dynMats: THREE.Material[] = [];
  let dynTexs: THREE.Texture[] = [];

  const gS = <T extends THREE.BufferGeometry>(g: T): T => {
    staticGeos.push(g);
    return g;
  };
  const mS = <T extends THREE.Material>(m: T): T => {
    staticMats.push(m);
    return m;
  };
  const tS = <T extends THREE.Texture>(t: T): T => {
    staticTexs.push(t);
    return t;
  };

  const gD = <T extends THREE.BufferGeometry>(g: T): T => {
    dynGeos.push(g);
    return g;
  };
  const mD = <T extends THREE.Material>(m: T): T => {
    dynMats.push(m);
    return m;
  };
  const tD = <T extends THREE.Texture>(t: T): T => {
    dynTexs.push(t);
    return t;
  };

  const cityGroup = new THREE.Group();

  // 1. Crystal-Clear Sky Dome (No Clouds) + Clear Night Stars & Moon
  const skyDome = createSkyDome();
  gS(skyDome.mesh.geometry);
  mS(skyDome.mat);
  cityGroup.add(skyDome.mesh);

  const cloudHandles: SunnyCloudHandle[] = [];
  const rand = seededRand(2026);

  // Clear-sky night stars (hidden in day mode, sparkling in night mode)
  const starCount = 900;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(0.14 + rand() * 0.86);
    const radius = 215 + rand() * 24;
    starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = radius * Math.cos(phi);
    starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = gS(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = mS(
    new THREE.PointsMaterial({
      color: '#f8fafc',
      size: 1.5,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      fog: false,
      depthWrite: false,
    })
  );
  const starField = new THREE.Points(starGeo, starMat);
  starField.visible = false;
  cityGroup.add(starField);

  // Glowing clear-night moon & soft halo
  const moonGroup = new THREE.Group();
  const moonDisc = new THREE.Mesh(
    gS(new THREE.SphereGeometry(5.2, 20, 16)),
    mS(new THREE.MeshBasicMaterial({ color: '#fef9c3', fog: false }))
  );
  const moonHalo = new THREE.Mesh(
    gS(new THREE.CircleGeometry(13.5, 28)),
    mS(
      new THREE.MeshBasicMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.16,
        fog: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    )
  );
  moonHalo.lookAt(0, 0, 0);
  moonGroup.add(moonDisc, moonHalo);
  moonGroup.position.set(-82, 74, -120);
  moonGroup.visible = false;
  cityGroup.add(moonGroup);

  // Night lighting groups & dynamic material references
  const nightLightsGroup = new THREE.Group();
  nightLightsGroup.visible = false;
  cityGroup.add(nightLightsGroup);

  const vehicleHeadlightMeshes: THREE.Mesh[] = [];
  const vehicleBeamMeshes: THREE.Mesh[] = [];
  const nightPointLights: THREE.PointLight[] = [];

  // 2. Expansive Sunlit Terrain
  const groundTex = tS(createDaytimeAsphaltTexture(options.maxAnisotropy));
  const groundMat = mS(
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92, metalness: 0.02 })
  );
  const ground = new THREE.Mesh(gS(new THREE.PlaneGeometry(340, 300)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  cityGroup.add(ground);

  // Decorative Bengaluru lake on east side
  const lakeMat = mS(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      roughness: 0.14,
      metalness: 0.55,
      emissive: '#0ea5e9',
      emissiveIntensity: 0,
    })
  );
  const lake = new THREE.Mesh(gS(new THREE.CircleGeometry(14.5, 28)), lakeMat);
  lake.rotation.x = -Math.PI / 2;
  lake.scale.set(1.2, 0.85, 1);
  lake.position.set(56, 0.03, -24);
  cityGroup.add(lake);

  // 3. Sunny Multi-Lane Roads, White Markings, Dividers, Crosswalks & Sidewalks
  const roadMat = mS(
    new THREE.MeshStandardMaterial({
      color: '#3f4756',
      roughness: 0.86,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const stripeMat = mS(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  const dividerMat = mS(
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.72 })
  );
  const sidewalkMat = mS(
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.84, metalness: 0.02 })
  );
  const parkMat = mS(
    new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.88, metalness: 0.02 })
  );
  const parkDarkMat = mS(
    new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.9, metalness: 0.02 })
  );

  // East-West Roads (Z = -34, -1, +31)
  [-34, -1, 31].forEach((rz, idx) => {
    const rw = idx === 1 ? 8.2 : 5.8;
    const road = new THREE.Mesh(gS(new THREE.PlaneGeometry(176, rw)), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.04, rz);
    road.receiveShadow = true;
    cityGroup.add(road);

    // Center median on main avenue
    if (idx === 1) {
      const median = new THREE.Mesh(gS(new THREE.BoxGeometry(164, 0.14, 0.35)), dividerMat);
      median.position.set(0, 0.08, rz);
      cityGroup.add(median);
    }

    for (let sx = -76; sx <= 76; sx += 5.2) {
      const dash = new THREE.Mesh(gS(new THREE.PlaneGeometry(2.4, 0.18)), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      if (idx === 1) {
        const dash2 = dash.clone();
        dash.position.set(sx, 0.055, rz - 2.0);
        dash2.position.set(sx, 0.055, rz + 2.0);
        cityGroup.add(dash, dash2);
      } else {
        dash.position.set(sx, 0.055, rz);
        cityGroup.add(dash);
      }
    }
  });

  // North-South Avenues (X = -42, -13, +13, +42)
  [-42, -13, 13, 42].forEach((rx, idx) => {
    const rw = idx === 1 || idx === 2 ? 6.4 : 5.0;
    const road = new THREE.Mesh(gS(new THREE.PlaneGeometry(rw, 132)), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(rx, 0.045, -1);
    road.receiveShadow = true;
    cityGroup.add(road);

    for (let sz = -58; sz <= 56; sz += 5.2) {
      const dash = new THREE.Mesh(gS(new THREE.PlaneGeometry(0.18, 2.3)), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(rx, 0.06, sz);
      cityGroup.add(dash);
    }
  });

  // Pedestrian Crosswalks at main intersections
  [-13, 13].forEach((ix) => {
    [-5.8, 3.8].forEach((cz) => {
      for (let s = -2.4; s <= 2.4; s += 0.96) {
        const st = new THREE.Mesh(gS(new THREE.PlaneGeometry(0.45, 1.45)), stripeMat);
        st.rotation.x = -Math.PI / 2;
        st.position.set(ix + s, 0.065, cz);
        cityGroup.add(st);
      }
    });
  });

  // Raised District Footpaths for all 6 real neighborhoods
  snapshot.zones.forEach((zone) => {
    const [cx, cz] = zone.grid_center;
    const [zw, zd] = zone.grid_size;
    const pad = new THREE.Mesh(
      gS(new THREE.BoxGeometry(zw - 5.2, 0.16, zd - 4.4)),
      sidewalkMat
    );
    pad.position.set(cx, 0.08, cz);
    pad.receiveShadow = true;
    cityGroup.add(pad);
  });

  // 4. Elevated Highway Flyover along East Avenue (X = +13)
  const flyoverConcreteMat = mS(
    new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.78, metalness: 0.06 })
  );
  const flyoverY = (z: number) => {
    const absZ = Math.abs(z - 12);
    if (absZ >= 34) return 0.06;
    const t = Math.cos((absZ / 34) * (Math.PI / 2));
    return 0.06 + t * t * 3.8;
  };
  for (let z = -22; z <= 44; z += 4) {
    const y0 = flyoverY(z);
    const y1 = flyoverY(z + 4);
    const midY = (y0 + y1) / 2;
    const slope = Math.atan2(y1 - y0, 4);
    const seg = new THREE.Mesh(gS(new THREE.BoxGeometry(4.4, 0.45, 4.15)), flyoverConcreteMat);
    seg.position.set(13, midY + 0.2, z + 2);
    seg.rotation.x = -slope;
    seg.castShadow = true;
    seg.receiveShadow = true;
    cityGroup.add(seg);

    if (midY > 1.0 && Math.abs(z % 8) < 1) {
      const pier = new THREE.Mesh(
        gS(new THREE.CylinderGeometry(0.45, 0.55, midY, 10)),
        flyoverConcreteMat
      );
      pier.position.set(13, midY / 2, z + 2);
      pier.castShadow = true;
      cityGroup.add(pier);
    }
  }

  // 5. Elevated Bengaluru-Style Namma Metro Viaduct + 2 Stations + White & Purple Train!
  const metroTrackY = 6.9;
  const metroZ = 5.4;
  const viaductMat = mS(
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7, metalness: 0.08 })
  );
  const metroDeck = new THREE.Mesh(gS(new THREE.BoxGeometry(178, 0.68, 3.3)), viaductMat);
  metroDeck.position.set(0, metroTrackY, metroZ);
  metroDeck.castShadow = true;
  metroDeck.receiveShadow = true;
  cityGroup.add(metroDeck);

  // Side parapet walls along viaduct
  [-1.58, 1.58].forEach((dz) => {
    const wall = new THREE.Mesh(gS(new THREE.BoxGeometry(178, 0.72, 0.16)), dividerMat);
    wall.position.set(0, metroTrackY + 0.58, metroZ + dz);
    cityGroup.add(wall);
  });

  // Sculpted Y-head concrete pillars
  for (let px = -72; px <= 72; px += 14) {
    const col = new THREE.Mesh(
      gS(new THREE.CylinderGeometry(0.55, 0.72, metroTrackY - 0.5, 10)),
      viaductMat
    );
    col.position.set(px, (metroTrackY - 0.5) / 2, metroZ);
    col.castShadow = true;
    cityGroup.add(col);

    const cap = new THREE.Mesh(gS(new THREE.BoxGeometry(1.8, 0.7, 3.6)), viaductMat);
    cap.position.set(px, metroTrackY - 0.55, metroZ);
    cityGroup.add(cap);
  }

  // 2 Modern Elevated Namma Metro Stations (with glowing night strip lights!)
  const stationRoofMat = mS(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      roughness: 0.25,
      metalness: 0.55,
      transparent: true,
      opacity: 0.85,
      emissive: '#38bdf8',
      emissiveIntensity: 0,
    })
  );
  const metroPurpleMat = mS(
    new THREE.MeshStandardMaterial({
      color: '#7e22ce',
      roughness: 0.28,
      metalness: 0.35,
      emissive: '#a855f7',
      emissiveIntensity: 0,
    })
  );
  const stationStripMat = mS(
    new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.95 })
  );
  [-26, 26].forEach((sx) => {
    const canopy = new THREE.Mesh(gS(new THREE.BoxGeometry(12.5, 0.28, 5.4)), stationRoofMat);
    canopy.position.set(sx, metroTrackY + 3.0, metroZ);
    canopy.castShadow = true;
    cityGroup.add(canopy);

    const trim = new THREE.Mesh(gS(new THREE.BoxGeometry(12.8, 0.32, 0.22)), metroPurpleMat);
    trim.position.set(sx, metroTrackY + 2.8, metroZ + 2.7);
    cityGroup.add(trim);

    // Night platform light strips
    const strip = new THREE.Mesh(gS(new THREE.BoxGeometry(11.4, 0.12, 0.26)), stationStripMat);
    strip.position.set(sx, metroTrackY + 2.72, metroZ + 1.4);
    const stripB = strip.clone();
    stripB.position.set(sx, metroTrackY + 2.72, metroZ - 1.4);
    nightLightsGroup.add(strip, stripB);

    [-5.2, 5.2].forEach((dx) => {
      [-2.1, 2.1].forEach((dz) => {
        const post = new THREE.Mesh(gS(new THREE.CylinderGeometry(0.14, 0.14, 2.9, 8)), viaductMat);
        post.position.set(sx + dx, metroTrackY + 1.5, metroZ + dz);
        cityGroup.add(post);
      });
    });
  });

  // Animated 4-car White & Purple Bengaluru Namma Metro Train (with lit night windows & beams!)
  const metroHandles: SunnyMetroHandle[] = [];
  const trainWhiteMat = mS(
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.24, metalness: 0.22 })
  );
  const trainGlassMat = mS(
    new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.12,
      metalness: 0.78,
      emissive: '#fef08a',
      emissiveIntensity: 0,
    })
  );
  const trainHeadMat = mS(new THREE.MeshBasicMaterial({ color: '#fef9c3' }));
  const trainTailMat = mS(new THREE.MeshBasicMaterial({ color: '#ef4444' }));
  const trainBeamMat = mS(
    new THREE.MeshBasicMaterial({
      color: '#fef9c3',
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );

  const createMetroTrain = (startX: number, direction: 1 | -1, zOffset: number, speed: number) => {
    const train = new THREE.Group();
    for (let c = 0; c < 4; c += 1) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(gS(new THREE.BoxGeometry(4.4, 1.55, 1.25)), trainWhiteMat);
      body.position.y = 0.85;
      body.castShadow = true;
      car.add(body);

      const purpleStripe = new THREE.Mesh(gS(new THREE.BoxGeometry(4.44, 0.34, 1.28)), metroPurpleMat);
      purpleStripe.position.y = 0.56;
      car.add(purpleStripe);

      const winBand = new THREE.Mesh(gS(new THREE.BoxGeometry(3.8, 0.48, 1.28)), trainGlassMat);
      winBand.position.y = 1.08;
      car.add(winBand);

      const acPod = new THREE.Mesh(gS(new THREE.BoxGeometry(1.6, 0.18, 0.8)), dividerMat);
      acPod.position.y = 1.7;
      car.add(acPod);

      car.position.x = (c - 1.5) * 4.7;
      train.add(car);
    }
    const frontX = direction === 1 ? 9.3 : -9.3;
    const backX = -frontX;
    const headLight = new THREE.Mesh(gS(new THREE.BoxGeometry(0.16, 0.26, 0.9)), trainHeadMat);
    headLight.position.set(frontX, 0.62, 0);
    train.add(headLight);

    const tailLight = new THREE.Mesh(gS(new THREE.BoxGeometry(0.14, 0.22, 0.78)), trainTailMat);
    tailLight.position.set(backX, 0.62, 0);
    tailLight.visible = false;
    vehicleHeadlightMeshes.push(tailLight);
    train.add(tailLight);

    const beam = new THREE.Mesh(gS(new THREE.PlaneGeometry(6.5, 2.2)), trainBeamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(frontX + direction * 3.2, 0.18, 0);
    beam.visible = false;
    vehicleBeamMeshes.push(beam);
    train.add(beam);

    train.position.set(startX, metroTrackY + 0.36, metroZ + zOffset);
    cityGroup.add(train);
    metroHandles.push({ group: train, direction, speed, minX: -96, maxX: 96, trackY: metroTrackY + 0.36 });
  };

  createMetroTrain(-28, 1, -0.78, 10.5);
  createMetroTrain(44, -1, 0.78, 9.8);

  // 6. Colorful Realistic Indian Buildings (Hero Landmarks + 220+ Instanced Skyline Buildings with Night Glow!)
  const facadeBlueGlass = tS(createSunnyFacadeTexture('#3b82f6', '#dbeafe', '#93c5fd', 12, 6, options.maxAnisotropy));
  const facadeCream = tS(createSunnyFacadeTexture('#f8f1e1', '#38bdf8', '#d6ccc2', 8, 5, options.maxAnisotropy));
  const facadePeach = tS(createSunnyFacadeTexture('#f7d9c4', '#475569', '#e6c2a8', 7, 5, options.maxAnisotropy));
  const facadeYellow = tS(createSunnyFacadeTexture('#fef3c7', '#0284c7', '#e7d5a8', 6, 4, options.maxAnisotropy));
  const facadeTeal = tS(createSunnyFacadeTexture('#cbd5e1', '#0ea5e9', '#94a3b8', 10, 6, options.maxAnisotropy));

  const emBlueGlass = tS(createNightWindowEmissiveTexture(12, 6, '#bae6fd', '#fde68a', 101, options.maxAnisotropy));
  const emCream = tS(createNightWindowEmissiveTexture(8, 5, '#fde68a', '#fcd34d', 202, options.maxAnisotropy));
  const emPeach = tS(createNightWindowEmissiveTexture(7, 5, '#fed7aa', '#fde68a', 303, options.maxAnisotropy));
  const emYellow = tS(createNightWindowEmissiveTexture(6, 4, '#fef08a', '#ffffff', 404, options.maxAnisotropy));
  const emTeal = tS(createNightWindowEmissiveTexture(10, 6, '#7dd3fc', '#fef08a', 505, options.maxAnisotropy));
  const emSkyline = tS(createNightWindowEmissiveTexture(8, 4, '#fde68a', '#bae6fd', 606, options.maxAnisotropy));

  const matGlass = mS(
    new THREE.MeshStandardMaterial({
      map: facadeBlueGlass,
      roughness: 0.22,
      metalness: 0.58,
      emissive: '#ffffff',
      emissiveMap: emBlueGlass,
      emissiveIntensity: 0,
    })
  );
  const matCream = mS(
    new THREE.MeshStandardMaterial({
      map: facadeCream,
      roughness: 0.72,
      metalness: 0.06,
      emissive: '#ffffff',
      emissiveMap: emCream,
      emissiveIntensity: 0,
    })
  );
  const matPeach = mS(
    new THREE.MeshStandardMaterial({
      map: facadePeach,
      roughness: 0.75,
      metalness: 0.05,
      emissive: '#ffffff',
      emissiveMap: emPeach,
      emissiveIntensity: 0,
    })
  );
  const matYellow = mS(
    new THREE.MeshStandardMaterial({
      map: facadeYellow,
      roughness: 0.74,
      metalness: 0.04,
      emissive: '#ffffff',
      emissiveMap: emYellow,
      emissiveIntensity: 0,
    })
  );
  const matOffice = mS(
    new THREE.MeshStandardMaterial({
      map: facadeTeal,
      roughness: 0.36,
      metalness: 0.42,
      emissive: '#ffffff',
      emissiveMap: emTeal,
      emissiveIntensity: 0,
    })
  );
  const heroFacadeMats = [matGlass, matCream, matPeach, matYellow, matOffice];
  const roofTerracotta = mS(
    new THREE.MeshStandardMaterial({
      color: '#c2410c',
      roughness: 0.68,
      emissive: '#f59e0b',
      emissiveIntensity: 0,
    })
  );
  const roofLight = mS(new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.72 }));

  const addHeroTower = (x: number, z: number, w: number, d: number, h: number, mat: THREE.Material) => {
    const g = new THREE.Group();
    const podium = new THREE.Mesh(gS(new THREE.BoxGeometry(w + 0.8, 1.1, d + 0.8)), roofLight);
    podium.position.y = 0.55;
    podium.castShadow = true;
    podium.receiveShadow = true;
    g.add(podium);

    const body = new THREE.Mesh(gS(new THREE.BoxGeometry(w, h, d)), mat);
    body.position.y = 1.1 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const crown = new THREE.Mesh(gS(new THREE.BoxGeometry(w * 0.72, 1.6, d * 0.72)), matGlass);
    crown.position.y = 1.1 + h + 0.8;
    crown.castShadow = true;
    g.add(crown);

    const tank = new THREE.Mesh(gS(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 10)), roofLight);
    tank.position.set(w * 0.18, 1.1 + h + 2.05, d * 0.15);
    g.add(tank);

    g.position.set(x, 0.14, z);
    cityGroup.add(g);
  };

  // Hero towers across the 6 neighborhoods
  addHeroTower(-32, -23, 5.2, 4.4, 13.5, matGlass);
  addHeroTower(-20, -23, 4.8, 4.2, 10.8, matOffice);
  addHeroTower(-32, -12, 4.6, 4.2, 8.8, matCream);
  addHeroTower(-5.8, -23, 4.6, 4.2, 8.2, matPeach);
  addHeroTower(5.8, -23, 4.8, 4.2, 10.5, matGlass);
  addHeroTower(-5.8, -12, 4.4, 4.0, 6.4, matYellow);
  addHeroTower(5.8, -12, 4.4, 4.0, 7.2, matCream);
  addHeroTower(32, -23, 5.2, 4.6, 12.2, matGlass);
  addHeroTower(20, -23, 4.8, 4.2, 8.6, matPeach);
  addHeroTower(32, -12, 4.6, 4.2, 7.8, matYellow);
  addHeroTower(-32, 21, 5.2, 4.6, 14.2, matGlass);
  addHeroTower(-20, 21, 4.8, 4.2, 11.4, matOffice);
  addHeroTower(-32, 10, 4.6, 4.0, 9.4, matCream);
  addHeroTower(32, 21, 5.4, 4.8, 13.6, matGlass);
  addHeroTower(20, 21, 4.8, 4.2, 10.2, matOffice);
  addHeroTower(32, 10, 4.6, 4.2, 7.8, matPeach);

  // Vidhana Soudha–inspired Grand Civic Hall landmark in Jayanagar/Central!
  const hall = new THREE.Group();
  const hallPlinth = new THREE.Mesh(gS(new THREE.BoxGeometry(8.2, 0.7, 6.4)), roofLight);
  hallPlinth.position.y = 0.35;
  hall.add(hallPlinth);
  const hallCore = new THREE.Mesh(gS(new THREE.BoxGeometry(7.0, 3.0, 5.0)), matCream);
  hallCore.position.y = 2.2;
  hallCore.castShadow = true;
  hall.add(hallCore);
  const hallDomeBase = new THREE.Mesh(gS(new THREE.CylinderGeometry(1.4, 1.8, 1.1, 16)), roofLight);
  hallDomeBase.position.y = 4.25;
  hall.add(hallDomeBase);
  const hallDome = new THREE.Mesh(
    gS(new THREE.SphereGeometry(1.38, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    roofTerracotta
  );
  hallDome.position.y = 4.75;
  hall.add(hallDome);
  hall.position.set(-20.4, 0.14, 11.8);
  cityGroup.add(hall);

  // Jayanagar Lush Green Park & Fountain Plaza
  const centralPark = new THREE.Mesh(gS(new THREE.BoxGeometry(15.2, 0.12, 14.0)), parkMat);
  centralPark.position.set(0, 0.18, 17);
  centralPark.receiveShadow = true;
  cityGroup.add(centralPark);

  const fountainRing = new THREE.Mesh(gS(new THREE.CylinderGeometry(2.1, 2.4, 0.38, 22)), roofLight);
  fountainRing.position.set(0, 0.38, 17);
  cityGroup.add(fountainRing);
  const fountainWater = new THREE.Mesh(gS(new THREE.CylinderGeometry(1.75, 1.75, 0.16, 22)), lakeMat);
  fountainWater.position.set(0, 0.52, 17);
  cityGroup.add(fountainWater);

  // Koramangala Corner Park
  const koraPark = new THREE.Mesh(gS(new THREE.BoxGeometry(8.5, 0.1, 7.6)), parkDarkMat);
  koraPark.position.set(20.6, 0.18, -12.5);
  cityGroup.add(koraPark);

  // 210+ Instanced Colorful Indian Apartment & Commercial Skyline Buildings!
  const bPositions: Array<{ x: number; z: number; w: number; d: number; h: number; color: string }> = [];
  const buildingPalette = [
    '#f8fafc', // crisp white
    '#fef3c7', // pastel yellow
    '#f8e5d0', // warm cream
    '#fed7aa', // Indian peach
    '#e0f2fe', // sky tint
    '#cbd5e1', // modern concrete grey
    '#bae6fd', // light glass blue
    '#60a5fa', // office tower blue
  ];

  const isOnRoad = (x: number, z: number) =>
    Math.abs(z + 1) < 5.6 ||
    Math.abs(z + 34) < 4.3 ||
    Math.abs(z - 31) < 4.3 ||
    Math.abs(x + 13) < 4.8 ||
    Math.abs(x - 13) < 4.8 ||
    Math.abs(x + 42) < 4.0 ||
    Math.abs(x - 42) < 4.0 ||
    Math.abs(z - metroZ) < 4.0 ||
    (Math.abs(x) < 11 && Math.abs(z - 17) < 10) ||
    Math.hypot(x - 56, z + 24) < 17;

  const isNearHero = (x: number, z: number) =>
    Math.abs(x) < 38 && z > -28 && z < 26;

  for (let gx = -94; gx <= 94; gx += 6.2) {
    for (let gz = -76; gz <= 64; gz += 6.2) {
      if (isNearHero(gx, gz) || isOnRoad(gx, gz)) continue;
      if (rand() < 0.22) continue;
      const dist = Math.hypot(gx, gz);
      const h = dist < 56 ? 4.2 + rand() * 14.5 : 3.2 + rand() * 9.5;
      bPositions.push({
        x: gx + (rand() - 0.5) * 1.6,
        z: gz + (rand() - 0.5) * 1.6,
        w: 3.1 + rand() * 2.1,
        d: 3.0 + rand() * 2.0,
        h,
        color: buildingPalette[Math.floor(rand() * buildingPalette.length)],
      });
    }
  }

  const instBGeo = gS(new THREE.BoxGeometry(1, 1, 1));
  const instBMat = mS(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.52,
      metalness: 0.16,
      emissive: '#ffdca0',
      emissiveMap: emSkyline,
      emissiveIntensity: 0,
    })
  );
  const instBuildings = new THREE.InstancedMesh(instBGeo, instBMat, bPositions.length);
  instBuildings.castShadow = true;
  instBuildings.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  bPositions.forEach((b, i) => {
    dummy.position.set(b.x, b.h / 2, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    instBuildings.setMatrixAt(i, dummy.matrix);
    colorTmp.set(b.color);
    instBuildings.setColorAt(i, colorTmp);
  });
  instBuildings.instanceMatrix.needsUpdate = true;
  if (instBuildings.instanceColor) instBuildings.instanceColor.needsUpdate = true;
  instBuildings.computeBoundingSphere();
  cityGroup.add(instBuildings);

  // 7. 150+ Lush Green Trees (InstancedMesh)
  const treeCoords: Array<[number, number]> = [
    [-5.5, 13], [5.5, 13], [-5.5, 21], [5.5, 21], [-2.8, 22], [3.0, 12],
    [18.2, -14], [22.8, -11], [23.2, -14.2], [-16.2, 10], [-16.2, 14],
    [-8.8, -6.5], [8.8, -6.5], [-8.8, 3.6], [8.8, 3.6],
  ];
  for (let i = 0; i < 145; i += 1) {
    const tx = -88 + rand() * 176;
    const tz = -70 + rand() * 126;
    if (isOnRoad(tx, tz)) continue;
    treeCoords.push([tx, tz]);
  }
  const trunkInst = new THREE.InstancedMesh(
    gS(new THREE.CylinderGeometry(0.14, 0.22, 1.35, 6)),
    mS(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.92 })),
    treeCoords.length
  );
  const canopyInst = new THREE.InstancedMesh(
    gS(new THREE.DodecahedronGeometry(1.15, 0)),
    mS(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, metalness: 0.02 })),
    treeCoords.length
  );
  canopyInst.castShadow = true;
  const treeGreens = ['#15803d', '#16a34a', '#22c55e', '#4d7c0f', '#166534'];
  treeCoords.forEach(([tx, tz], i) => {
    const s = 0.85 + (i % 7) * 0.06;
    dummy.position.set(tx, 0.68 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = i * 0.9;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 1.75 * s, tz);
    dummy.scale.set(s * 1.1, s * 0.95, s * 1.05);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(i, dummy.matrix);
    colorTmp.set(treeGreens[i % treeGreens.length]);
    canopyInst.setColorAt(i, colorTmp);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  cityGroup.add(trunkInst, canopyInst);

  // 8. Continuously Moving Traffic (White Cars, Yellow Taxis, Red Cars, Blue Cars, Buses, Vans!)
  const vehicleHandles: SunnyVehicleHandle[] = [];
  const wheelMat = mS(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 }));
  const cabGlassMat = mS(new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.14, metalness: 0.72 }));

  const spawnVehicle = (
    kind: 'car' | 'bus' | 'van',
    colorHex: string,
    axis: 'x' | 'z',
    lane: number,
    startPos: number,
    direction: 1 | -1,
    speed: number,
    yFn?: (pos: number) => number
  ) => {
    const g = new THREE.Group();
    const bMat = mS(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.35 }));
    const len = kind === 'bus' ? 4.4 : kind === 'van' ? 2.9 : 2.1;
    const hgt = kind === 'bus' ? 1.18 : kind === 'van' ? 0.98 : 0.46;
    const wid = kind === 'bus' ? 1.38 : 1.12;

    const body = new THREE.Mesh(gS(new THREE.BoxGeometry(wid, hgt, len)), bMat);
    body.position.y = hgt / 2 + 0.18;
    body.castShadow = true;
    g.add(body);

    if (kind === 'car') {
      const roof = new THREE.Mesh(gS(new THREE.BoxGeometry(0.92, 0.38, 1.08)), cabGlassMat);
      roof.position.set(0, 0.82, -0.1);
      g.add(roof);
    } else {
      const winStrip = new THREE.Mesh(gS(new THREE.BoxGeometry(wid + 0.03, 0.36, len - 0.5)), cabGlassMat);
      winStrip.position.set(0, hgt * 0.76 + 0.12, 0);
      g.add(winStrip);
    }

    const wGeo = gS(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 8));
    wGeo.rotateZ(Math.PI / 2);
    const wz = len * 0.32;
    [[-wid / 2, 0.2, wz], [wid / 2, 0.2, wz], [-wid / 2, 0.2, -wz], [wid / 2, 0.2, -wz]].forEach(
      ([wx, wy, wzz]) => {
        const w = new THREE.Mesh(wGeo, wheelMat);
        w.position.set(wx, wy, wzz);
        g.add(w);
      }
    );

    const frontZ = len / 2 + 0.04;
    const backZ = -len / 2 - 0.04;
    [-wid * 0.32, wid * 0.32].forEach((lx) => {
      const hl = new THREE.Mesh(
        gS(new THREE.BoxGeometry(0.18, 0.14, 0.08)),
        mS(new THREE.MeshBasicMaterial({ color: '#fef9c3' }))
      );
      hl.position.set(lx, 0.38, frontZ);
      hl.visible = false;
      vehicleHeadlightMeshes.push(hl);
      g.add(hl);

      const tl = new THREE.Mesh(
        gS(new THREE.BoxGeometry(0.18, 0.12, 0.08)),
        mS(new THREE.MeshBasicMaterial({ color: '#ef4444' }))
      );
      tl.position.set(lx, 0.38, backZ);
      tl.visible = false;
      vehicleHeadlightMeshes.push(tl);
      g.add(tl);
    });

    const beamMesh = new THREE.Mesh(
      gS(new THREE.PlaneGeometry(wid * 1.35, 3.2)),
      mS(
        new THREE.MeshBasicMaterial({
          color: '#fef9c3',
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        })
      )
    );
    beamMesh.rotation.x = -Math.PI / 2;
    beamMesh.position.set(0, 0.14, frontZ + 1.6);
    beamMesh.visible = false;
    vehicleBeamMeshes.push(beamMesh);
    g.add(beamMesh);

    if (axis === 'x') {
      g.rotation.y = direction === 1 ? Math.PI / 2 : -Math.PI / 2;
      g.position.set(startPos, yFn ? yFn(startPos) : 0.05, lane);
    } else {
      g.rotation.y = direction === 1 ? 0 : Math.PI;
      g.position.set(lane, yFn ? yFn(startPos) : 0.05, startPos);
    }
    cityGroup.add(g);
    vehicleHandles.push({
      group: g,
      axis,
      direction,
      speed,
      minBound: axis === 'x' ? -78 : -58,
      maxBound: axis === 'x' ? 78 : 56,
      yFn,
    });
  };

  // East-West main avenue traffic
  spawnVehicle('bus', '#0284c7', 'x', -3.1, -55, 1, 7.6);
  spawnVehicle('car', '#facc15', 'x', -3.1, -18, 1, 9.8); // Yellow taxi
  spawnVehicle('car', '#f8fafc', 'x', -3.1, 14, 1, 10.6); // White car
  spawnVehicle('van', '#f1f5f9', 'x', -3.1, 46, 1, 8.4);  // Delivery van
  spawnVehicle('car', '#ef4444', 'x', 1.1, 62, -1, 10.4); // Red car
  spawnVehicle('bus', '#10b981', 'x', 1.1, 24, -1, 7.2);  // Green city bus
  spawnVehicle('car', '#2563eb', 'x', 1.1, -12, -1, 10.2);// Blue car
  spawnVehicle('car', '#facc15', 'x', 1.1, -48, -1, 9.5); // Yellow taxi

  // Outer East-West roads
  spawnVehicle('car', '#f8fafc', 'x', -35.2, -36, 1, 9.0);
  spawnVehicle('car', '#ef4444', 'x', -32.8, 30, -1, 8.8);
  spawnVehicle('van', '#f8fafc', 'x', 29.8, -28, 1, 8.2);
  spawnVehicle('car', '#3b82f6', 'x', 32.2, 42, -1, 9.2);

  // North-South avenues + Flyover traffic!
  spawnVehicle('car', '#f8fafc', 'z', -14.2, -40, 1, 8.6);
  spawnVehicle('car', '#facc15', 'z', -11.8, 22, -1, 9.0);
  spawnVehicle('car', '#ef4444', 'z', 11.8, -10, 1, 9.4, flyoverY);
  spawnVehicle('bus', '#0ea5e9', 'z', 14.2, 26, -1, 7.4, flyoverY);
  spawnVehicle('car', '#facc15', 'z', 11.8, -42, 1, 10.1, flyoverY);
  spawnVehicle('van', '#ffffff', 'z', 40.8, 12, 1, 8.0);
  spawnVehicle('car', '#3b82f6', 'z', -43.2, -18, -1, 8.5);

  // 8b. Street Lights along Main Avenues, Flyover & Central Park (ON at night!)
  const lampCoords: Array<[number, number, number]> = [];
  for (let x = -54; x <= 54; x += 12) {
    lampCoords.push([x, 0, -5.6]);
    lampCoords.push([x, 0, 3.6]);
  }
  for (let z = -42; z <= 42; z += 14) {
    lampCoords.push([-16.8, 0, z]);
    lampCoords.push([16.8, 0, z]);
    if (z >= -18 && z <= 38) {
      lampCoords.push([10.9, flyoverY(z), z]);
      lampCoords.push([15.1, flyoverY(z), z]);
    }
  }
  // Park plaza perimeter lamps
  [
    [-7.2, 0, 10.5], [7.2, 0, 10.5], [-7.2, 0, 23.5], [7.2, 0, 23.5],
    [0, 0, 10.5], [0, 0, 23.5],
  ].forEach(([lx, ly, lz]) => lampCoords.push([lx, ly, lz]));

  const lampPoleInst = new THREE.InstancedMesh(
    gS(new THREE.CylinderGeometry(0.08, 0.12, 4.1, 6)),
    mS(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.6, metalness: 0.5 })),
    lampCoords.length
  );
  const lampBulbMat = mS(new THREE.MeshBasicMaterial({ color: '#e2e8f0' }));
  const lampBulbInst = new THREE.InstancedMesh(
    gS(new THREE.SphereGeometry(0.32, 8, 6)),
    lampBulbMat,
    lampCoords.length
  );
  const lampPoolMat = mS(
    new THREE.MeshBasicMaterial({
      color: '#fde68a',
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const lampPoolInst = new THREE.InstancedMesh(
    gS(new THREE.CircleGeometry(2.8, 16)),
    lampPoolMat,
    lampCoords.length
  );

  lampCoords.forEach(([lx, ly, lz], i) => {
    dummy.position.set(lx, ly + 2.05, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, ly + 4.15, lz);
    dummy.updateMatrix();
    lampBulbInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, ly + 0.12, lz);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    lampPoolInst.setMatrixAt(i, dummy.matrix);
  });
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  lampPoolInst.instanceMatrix.needsUpdate = true;
  cityGroup.add(lampPoleInst, lampBulbInst);
  nightLightsGroup.add(lampPoolInst);

  // Subtle balanced accent PointLights turned ON at night (no washout!)
  const pointLightDefs: Array<[string, number, number, number, number, number]> = [
    ['#fde68a', 0, 10, -1, 40, 10],      // Main central avenue
    ['#fde68a', -26, 11, 5.4, 34, 9],    // West Metro station
    ['#38bdf8', 26, 11, 5.4, 34, 9],     // East Metro station
    ['#f59e0b', -20.4, 8, 11.8, 28, 8],  // Civic hall gentle uplight
    ['#38bdf8', 0, 5, 17, 26, 7],        // Central park fountain glow
    ['#fde68a', 13, 9, 12, 36, 9],       // Elevated highway flyover
  ];
  pointLightDefs.forEach(([hex, x, y, z, dist, intensity]) => {
    const pl = new THREE.PointLight(hex, 0, dist, 1.6);
    pl.position.set(x, y, z);
    pl.userData = { nightIntensity: intensity };
    cityGroup.add(pl);
    nightPointLights.push(pl);
  });

  // 9. Real-Data Red / Yellow / Green Glowing Zone Overlays
  const zoneHandles: SunnyZoneHandle[] = [];
  const zoneInteractiveMeshes: THREE.Mesh[] = [];

  snapshot.zones.forEach((z, idx) => {
    const [cx, cz] = z.grid_center;
    const [zw, zd] = z.grid_size;
    const padW = zw - 4.4;
    const padD = zd - 3.6;
    const hex = getZoneColorHex(z.zone);

    const fillMat = mS(
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: options.showHeatmap ? 0.22 : 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      })
    );
    const fillMesh = new THREE.Mesh(gS(new THREE.PlaneGeometry(padW, padD)), fillMat);
    fillMesh.rotation.x = -Math.PI / 2;
    fillMesh.position.set(cx, 0.21, cz);
    fillMesh.renderOrder = 2;
    fillMesh.userData = { areaId: z.area_id };
    cityGroup.add(fillMesh);
    zoneInteractiveMeshes.push(fillMesh);

    const borderMat = mS(
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: options.showHeatmap ? 0.94 : 0.14,
        depthWrite: false,
      })
    );
    const glowBorderMat = mS(
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: options.showHeatmap ? 0.36 : 0,
        depthWrite: false,
      })
    );
    const bGroup = new THREE.Group();
    const t = 0.42;
    [
      [padW, 0.12, t, 0, 0, -padD / 2],
      [padW, 0.12, t, 0, 0, padD / 2],
      [t, 0.12, padD, -padW / 2, 0, 0],
      [t, 0.12, padD, padW / 2, 0, 0],
    ].forEach(([bw, bh, bd, bx, by, bz]) => {
      const bar = new THREE.Mesh(gS(new THREE.BoxGeometry(bw, bh, bd)), borderMat);
      bar.position.set(bx, by, bz);
      bGroup.add(bar);
      const glow = new THREE.Mesh(gS(new THREE.BoxGeometry(bw + 0.7, bh * 0.6, bd + 0.7)), glowBorderMat);
      glow.position.set(bx, by - 0.02, bz);
      bGroup.add(glow);
    });
    bGroup.position.set(cx, 0.28, cz);
    cityGroup.add(bGroup);

    zoneHandles.push({
      areaId: z.area_id,
      zoneData: z,
      fillMesh,
      fillMat,
      borderMat,
      glowBorderMat,
      phase: idx * 1.15,
    });
  });

  // 10. Floating 3D Teardrop Issue Pins & Callout Badges (Real Data!)
  const markersLayer = new THREE.Group();
  cityGroup.add(markersLayer);
  const markerHandles: SunnyMarkerHandle[] = [];
  const markerInteractiveMeshes: THREE.Mesh[] = [];

  const pinShape = new THREE.Shape();
  pinShape.moveTo(0, -1.5);
  pinShape.bezierCurveTo(0.35, -0.9, 1.15, -0.2, 1.15, 0.62);
  pinShape.absarc(0, 0.62, 1.15, 0, Math.PI, false);
  pinShape.bezierCurveTo(-1.15, -0.2, -0.35, -0.9, 0, -1.5);

  const disposeMarkers = () => {
    while (markersLayer.children.length > 0) markersLayer.remove(markersLayer.children[0]);
    markerHandles.length = 0;
    markerInteractiveMeshes.length = 0;
    dynGeos.forEach((g) => g.dispose());
    dynMats.forEach((m) => m.dispose());
    dynTexs.forEach((t) => t.dispose());
    dynGeos = [];
    dynMats = [];
    dynTexs = [];
  };

  const buildMarkers = (markers: CityHeatmapMarker[], zones: CityZoneHeatmap[]) => {
    disposeMarkers();
    const zoneMap = new Map(zones.map((z) => [z.area_id, z]));
    const perZoneCount = new Map<string, number>();

    markers.forEach((marker, idx) => {
      const parent = zoneMap.get(marker.area_id);
      const cx = parent ? parent.grid_center[0] : 0;
      const cz = parent ? parent.grid_center[1] : 0;
      const inZone = perZoneCount.get(marker.area_id) ?? 0;
      perZoneCount.set(marker.area_id, inZone + 1);

      const spreadX = inZone === 0 ? 0 : inZone % 2 === 1 ? 3.8 : -3.8;
      const spreadZ = inZone === 0 ? 0 : 2.0;
      const wx = cx + marker.local_offset[0] + spreadX;
      const wz = cz + marker.local_offset[1] + spreadZ;

      const isResolved = marker.status === 'Closed' || marker.status === 'Resolved';
      const hex = getMarkerColorHex(marker);
      const baseY = (isResolved ? 5.2 : marker.priority_score >= 70 ? 10.6 : 9.4) + inZone * 3.1;

      const mGroup = new THREE.Group();
      mGroup.position.set(wx, 0.22, wz);

      // Pulsing Ground Anchor Rings
      const innerRing = new THREE.Mesh(
        gD(new THREE.RingGeometry(0.95, 1.45, 28)),
        mD(
          new THREE.MeshBasicMaterial({
            color: hex,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.08;
      mGroup.add(innerRing);

      const outerRing = new THREE.Mesh(
        gD(new THREE.RingGeometry(1.75, 2.02, 28)),
        mD(
          new THREE.MeshBasicMaterial({
            color: hex,
            transparent: true,
            opacity: 0.45,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.05;
      mGroup.add(outerRing);

      // Vertical Anchor Stem
      const stemH = Math.max(1.8, baseY - 1.3);
      const stem = new THREE.Mesh(
        gD(new THREE.CylinderGeometry(0.08, 0.13, stemH, 10)),
        mD(
          new THREE.MeshStandardMaterial({
            color: '#ffffff',
            emissive: hex,
            emissiveIntensity: 0.35,
            roughness: 0.3,
          })
        )
      );
      stem.position.y = stemH / 2;
      mGroup.add(stem);

      // Beveled 3D Teardrop Head
      const pinHead = new THREE.Group();
      pinHead.position.y = baseY;
      const pinGeo = gD(
        new THREE.ExtrudeGeometry(pinShape, {
          depth: 0.42,
          bevelEnabled: true,
          bevelThickness: 0.1,
          bevelSize: 0.09,
          bevelSegments: 3,
          curveSegments: 16,
        })
      );
      pinGeo.center();
      const pinMesh = new THREE.Mesh(
        pinGeo,
        mD(
          new THREE.MeshStandardMaterial({
            color: hex,
            emissive: hex,
            emissiveIntensity: 0.32,
            roughness: 0.2,
            metalness: 0.22,
          })
        )
      );
      pinMesh.castShadow = true;
      pinMesh.userData = { markerId: marker.id };
      pinHead.add(pinMesh);
      markerInteractiveMeshes.push(pinMesh);

      const glyphTex = tD(createPinGlyphTexture(marker.issue_type, isResolved));
      const glyphMat = mD(new THREE.MeshBasicMaterial({ map: glyphTex, transparent: true }));
      const glyphGeo = gD(new THREE.CircleGeometry(0.75, 24));
      const gf = new THREE.Mesh(glyphGeo, glyphMat);
      gf.position.set(0, 0.24, 0.33);
      const gb = new THREE.Mesh(glyphGeo, glyphMat);
      gb.rotation.y = Math.PI;
      gb.position.set(0, 0.24, -0.33);
      pinHead.add(gf, gb);
      mGroup.add(pinHead);

      // Floating Dark Glass Callout Sprite
      const badgeTex = tD(
        createCalloutBadgeTexture(
          getShortCategoryLabel(marker),
          getPinSubtext(marker),
          hex,
          isResolved
        )
      );
      const labelSprite = new THREE.Sprite(
        mD(new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthTest: false }))
      );
      labelSprite.position.set(0, baseY + 2.45, 0);
      labelSprite.scale.set(6.4, 1.92, 1);
      labelSprite.renderOrder = 6;
      labelSprite.userData = { markerId: marker.id };
      mGroup.add(labelSprite);

      // Generous invisible click cylinder
      const hitMesh = new THREE.Mesh(
        gD(new THREE.CylinderGeometry(1.75, 1.75, baseY + 3.0, 8)),
        mD(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
      );
      hitMesh.position.y = (baseY + 2.4) / 2;
      hitMesh.userData = { markerId: marker.id };
      mGroup.add(hitMesh);
      markerInteractiveMeshes.push(hitMesh);

      markersLayer.add(mGroup);
      markerHandles.push({
        marker,
        group: mGroup,
        pinHead,
        labelSprite,
        pulseRingInner: innerRing,
        pulseRingOuter: outerRing,
        worldX: wx,
        worldZ: wz,
        baseY,
        phase: idx * 0.85,
      });
    });
  };

  buildMarkers(snapshot.markers, snapshot.zones);

  const setThemeMode = (mode: 'light' | 'dark') => {
    const isDark = mode === 'dark';

    // Sky dome gradient: Crystal clear blue sunny day vs clear deep starry night
    if (isDark) {
      skyDome.mat.uniforms.topColor.value.set('#020714');
      skyDome.mat.uniforms.midColor.value.set('#0a1c3f');
      skyDome.mat.uniforms.horizonColor.value.set('#1a396b');
    } else {
      skyDome.mat.uniforms.topColor.value.set('#1e72d8');
      skyDome.mat.uniforms.midColor.value.set('#64b5f6');
      skyDome.mat.uniforms.horizonColor.value.set('#dff2ff');
    }

    // Stars, moon, night light pools, headlights & taillights
    starField.visible = isDark;
    moonGroup.visible = isDark;
    nightLightsGroup.visible = isDark;
    vehicleHeadlightMeshes.forEach((m) => {
      m.visible = isDark;
    });
    vehicleBeamMeshes.forEach((m) => {
      m.visible = isDark;
    });

    // Streetlamp bulbs
    lampBulbMat.color.set(isDark ? '#fde68a' : '#cbd5e1');

    // Darker twilight building shells with balanced, crisp lit windows!
    heroFacadeMats.forEach((mat) => {
      mat.color.set(isDark ? '#4a5568' : '#ffffff');
      mat.emissiveIntensity = isDark ? 0.78 : 0;
    });
    instBMat.color.set(isDark ? '#3a4659' : '#ffffff');
    instBMat.emissiveIntensity = isDark ? 0.56 : 0;

    // Balanced ground, roads, rooftops, viaduct, flyover, parks & landmarks
    groundMat.color.set(isDark ? '#1e2736' : '#e6ece3');
    roadMat.color.set(isDark ? '#18202c' : '#3a4252');
    sidewalkMat.color.set(isDark ? '#2c3749' : '#d8e0e8');
    dividerMat.color.set(isDark ? '#3b4a63' : '#c0cbd6');
    viaductMat.color.set(isDark ? '#475569' : '#dbe3ec');
    flyoverConcreteMat.color.set(isDark ? '#475569' : '#d8dee6');
    roofLight.color.set(isDark ? '#475569' : '#f1f5f9');
    parkMat.color.set(isDark ? '#134e2a' : '#3aa863');
    parkDarkMat.color.set(isDark ? '#0f3f22' : '#2a8c50');
    lakeMat.color.set(isDark ? '#0a2540' : '#2b9cd8');
    lakeMat.emissiveIntensity = isDark ? 0.18 : 0;
    roofTerracotta.emissiveIntensity = isDark ? 0.28 : 0;
    stationRoofMat.emissiveIntensity = isDark ? 0.24 : 0;
    metroPurpleMat.emissiveIntensity = isDark ? 0.22 : 0;
    trainGlassMat.emissiveIntensity = isDark ? 0.72 : 0;

    // Strategic real PointLights
    nightPointLights.forEach((pl) => {
      pl.intensity = isDark ? (pl.userData.nightIntensity as number) : 0;
    });
  };

  return {
    cityGroup,
    zoneHandles,
    markerHandles,
    vehicleHandles,
    cloudHandles,
    metroHandles,
    zoneInteractiveMeshes,
    markerInteractiveMeshes,
    starMat,
    updateZones: (zones, showHeatmap, selectedAreaId) => {
      const zMap = new Map(zones.map((z) => [z.area_id, z]));
      zoneHandles.forEach((zh) => {
        const next = zMap.get(zh.areaId);
        if (!next) return;
        zh.zoneData = next;
        const hex = getZoneColorHex(next.zone);
        zh.fillMat.color.set(hex);
        zh.borderMat.color.set(hex);
        zh.glowBorderMat.color.set(hex);
        const sel = selectedAreaId === zh.areaId;
        zh.fillMat.opacity = !showHeatmap ? 0 : sel ? 0.34 : 0.22;
        zh.borderMat.opacity = !showHeatmap ? (sel ? 0.85 : 0.14) : sel ? 1.0 : 0.9;
        zh.glowBorderMat.opacity = !showHeatmap ? 0 : sel ? 0.56 : 0.34;
      });
    },
    updateMarkers: buildMarkers,
    setMarkersVisible: (visible) => {
      markersLayer.visible = visible;
    },
    setThemeMode,
    getMarkerWorldAnchor: (markerId) => {
      const found = markerHandles.find((m) => m.marker.id === markerId);
      if (!found) return null;
      return new THREE.Vector3(found.worldX, found.pinHead.position.y + 1.2, found.worldZ);
    },
    dispose: () => {
      disposeMarkers();
      staticGeos.forEach((g) => g.dispose());
      staticMats.forEach((m) => m.dispose());
      staticTexs.forEach((t) => t.dispose());
    },
  };
}
