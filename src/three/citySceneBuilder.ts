import * as THREE from 'three';
import type {
  CityHeatmapMarker,
  CityHeatmapResponse,
  CityZoneColor,
  CityZoneHeatmap,
} from '../types/civic';

export interface ZoneOverlayHandle {
  areaId: string;
  zoneData: CityZoneHeatmap;
  fillMesh: THREE.Mesh;
  fillMat: THREE.MeshBasicMaterial;
  borderMat: THREE.MeshBasicMaterial;
  borderGroup: THREE.Group;
  phase: number;
}

export type TerrainAltitudeMode = 'CLAMP_TO_GROUND' | 'RELATIVE_TO_GROUND' | 'ABSOLUTE';

export interface IssueMarkerHandle {
  group: THREE.Group;
  beaconMesh: THREE.Group;
  ringMesh: THREE.Mesh;
  labelSprite: THREE.Sprite;
  marker: CityHeatmapMarker;
  worldX: number;
  worldZ: number;
  baseY: number;
  altitudeMode: TerrainAltitudeMode;
  elevationMeters: number;
  isExtruded: boolean;
  phase: number;
}

export interface VehicleHandle {
  group: THREE.Group;
  axis: 'x' | 'z';
  direction: 1 | -1;
  speed: number;
  minBound: number;
  maxBound: number;
}

export interface CivicCityAssets {
  cityGroup: THREE.Group;
  zoneHandles: ZoneOverlayHandle[];
  markerHandles: IssueMarkerHandle[];
  vehicleHandles: VehicleHandle[];
  zoneInteractiveMeshes: THREE.Mesh[];
  markerInteractiveMeshes: THREE.Mesh[];
  updateZones: (zones: CityZoneHeatmap[], showHeatmap: boolean, highlightedAreaId: string | null) => void;
  updateMarkers: (markers: CityHeatmapMarker[], zones: CityZoneHeatmap[]) => void;
  setTerrainPinsVisible: (visible: boolean) => void;
  dispose: () => void;
}

export function getZoneColorHex(zone: CityZoneColor): string {
  if (zone === 'RED') return '#ef4444';
  if (zone === 'YELLOW') return '#f59e0b';
  return '#10b981';
}

export function getMarkerAltitudeMeta(marker: CityHeatmapMarker): {
  altitudeMode: TerrainAltitudeMode;
  elevationMeters: number;
  sceneHeight: number;
  isExtruded: boolean;
} {
  const isResolved = marker.status === 'Closed' || marker.status === 'Resolved';
  if (isResolved) {
    return {
      altitudeMode: 'CLAMP_TO_GROUND',
      elevationMeters: 18,
      sceneHeight: 4.6,
      isExtruded: true,
    };
  }
  if (marker.priority_score >= 70) {
    return {
      altitudeMode: 'RELATIVE_TO_GROUND',
      elevationMeters: Math.round(48 + (marker.priority_score - 70) * 1.1),
      sceneHeight: 9.8 + (marker.priority_score - 70) * 0.05,
      isExtruded: true,
    };
  }
  return {
    altitudeMode: 'RELATIVE_TO_GROUND',
    elevationMeters: Math.round(28 + marker.priority_score * 0.25),
    sceneHeight: 8.8,
    isExtruded: true,
  };
}

function createTerrainPinBadgeTexture(
  categoryLabel: string,
  priorityScore: number,
  elevationMeters: number,
  colorHex: string,
  altitudeMode: TerrainAltitudeMode
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rounded dark navy callout pill with priority border
  const r = 20;
  const x = 6;
  const y = 8;
  const w = 348;
  const h = 92;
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

  ctx.fillStyle = 'rgba(9, 19, 38, 0.95)';
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = colorHex;
  ctx.stroke();

  // Left accent dot
  ctx.beginPath();
  ctx.arc(38, 54, 11.5, 0, Math.PI * 2);
  ctx.fillStyle = colorHex;
  ctx.fill();

  // Title line
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(categoryLabel.toUpperCase(), 64, 41);

  // Sub-line: elevation + altitude mode + priority
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 21px ui-monospace, monospace';
  const modeShort = altitudeMode === 'CLAMP_TO_GROUND' ? 'GROUND' : `${elevationMeters}m AGL`;
  ctx.fillText(`P${priorityScore} • ${modeShort}`, 64, 73);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPinGlyphTexture(issueType: CityHeatmapMarker['issue_type'], isResolved: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isResolved) {
    ctx.beginPath();
    ctx.moveTo(38, 66);
    ctx.lineTo(56, 84);
    ctx.lineTo(92, 46);
    ctx.stroke();
  } else if (issueType === 'pothole') {
    // Warning triangle
    ctx.beginPath();
    ctx.moveTo(64, 30);
    ctx.lineTo(98, 90);
    ctx.lineTo(30, 90);
    ctx.closePath();
    ctx.stroke();
    ctx.fillRect(60, 50, 8, 22);
    ctx.beginPath();
    ctx.arc(64, 81, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (issueType === 'garbage' || issueType === 'illegal_dumping') {
    ctx.strokeRect(42, 44, 44, 50);
    ctx.beginPath();
    ctx.moveTo(36, 44);
    ctx.lineTo(92, 44);
    ctx.moveTo(54, 34);
    ctx.lineTo(74, 34);
    ctx.stroke();
  } else if (issueType === 'streetlight') {
    // Bulb / spark
    ctx.beginPath();
    ctx.arc(64, 52, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(54, 78);
    ctx.lineTo(74, 78);
    ctx.moveTo(58, 90);
    ctx.lineTo(70, 90);
    ctx.stroke();
  } else {
    // Diamond pin glyph
    ctx.beginPath();
    ctx.moveTo(64, 30);
    ctx.lineTo(94, 64);
    ctx.lineTo(64, 98);
    ctx.lineTo(34, 64);
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getShortIssueLabel(issueType: CityHeatmapMarker['issue_type'], isResolved: boolean): string {
  if (isResolved) return 'Resolved';
  switch (issueType) {
    case 'pothole':
      return 'Pothole';
    case 'garbage':
    case 'illegal_dumping':
      return 'Garbage';
    case 'streetlight':
      return 'Streetlight';
    case 'incomplete_construction':
      return 'Work Site';
    default:
      return 'Road Issue';
  }
}

function createCityAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#162032';
  ctx.fillRect(0, 0, 512, 512);

  // Fine asphalt speckle
  for (let i = 0; i < 3200; i += 1) {
    const x = (i * 89) % 512;
    const y = (i * 149) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle paved grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createFacadeTexture(
  baseColor: string,
  windowCool: string,
  windowWarm: string,
  rows: number,
  cols: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  const padX = 14;
  const padY = 16;
  const cellW = (256 - padX * 2) / cols;
  const cellH = (512 - padY * 2) / rows;

  for (let r = 0; r < rows; r += 1) {
    // Structural spandrel line
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillRect(0, padY + r * cellH - 2, 256, 3);

    for (let c = 0; c < cols; c += 1) {
      const seed = (r * 13 + c * 7) % 11;
      const isLit = seed !== 2 && seed !== 8;
      const isWarm = seed === 0 || seed === 5;
      ctx.fillStyle = !isLit ? '#0f172a' : isWarm ? windowWarm : windowCool;
      ctx.globalAlpha = isLit ? 0.88 : 0.92;
      ctx.fillRect(
        padX + c * cellW + 3,
        padY + r * cellH + 4,
        cellW - 6,
        cellH - 9
      );
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function buildCivicCityScene(
  snapshot: CityHeatmapResponse,
  options: { maxAnisotropy: number; showHeatmap: boolean }
): CivicCityAssets {
  const staticGeos: THREE.BufferGeometry[] = [];
  const staticMats: THREE.Material[] = [];
  const staticTexs: THREE.Texture[] = [];

  let dynamicGeos: THREE.BufferGeometry[] = [];
  let dynamicMats: THREE.Material[] = [];

  const trackStaticGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    staticGeos.push(g);
    return g;
  };
  const trackStaticMat = <T extends THREE.Material>(m: T): T => {
    staticMats.push(m);
    return m;
  };
  const trackStaticTex = <T extends THREE.Texture>(t: T): T => {
    staticTexs.push(t);
    return t;
  };

  const trackDynGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    dynamicGeos.push(g);
    return g;
  };
  const trackDynMat = <T extends THREE.Material>(m: T): T => {
    dynamicMats.push(m);
    return m;
  };

  const cityGroup = new THREE.Group();

  // 1. Base City Terrain & Outer Horizon Skirt
  const asphaltTex = trackStaticTex(createCityAsphaltTexture(options.maxAnisotropy));
  const groundMat = trackStaticMat(
    new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.9,
      metalness: 0.06,
    })
  );
  const ground = new THREE.Mesh(trackStaticGeo(new THREE.PlaneGeometry(140, 110)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  cityGroup.add(ground);

  const skirtMat = trackStaticMat(
    new THREE.MeshStandardMaterial({
      color: '#0b1424',
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  const skirt = new THREE.Mesh(trackStaticGeo(new THREE.RingGeometry(64, 210, 48)), skirtMat);
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.y = -0.05;
  cityGroup.add(skirt);

  // Subtle topographic terrain contour rings around the city valley
  [58, 72, 88, 108].forEach((radius, idx) => {
    const contourMat = trackStaticMat(
      new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? '#38bdf8' : '#1e3a8a',
        transparent: true,
        opacity: idx === 0 ? 0.22 : 0.12,
        depthWrite: false,
      })
    );
    const contourRing = new THREE.Mesh(
      trackStaticGeo(new THREE.RingGeometry(radius, radius + 0.35, 96)),
      contourMat
    );
    contourRing.rotation.x = -Math.PI / 2;
    contourRing.position.y = -0.02 + idx * 0.04;
    cityGroup.add(contourRing);
  });

  // 2. Main Avenues, Roads, Crosswalks & Sidewalk Curbs
  const roadMat = trackStaticMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.85,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const laneStripeMat = trackStaticMat(
    new THREE.MeshBasicMaterial({
      color: '#e2e8f0',
      transparent: true,
      opacity: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  const crosswalkMat = trackStaticMat(
    new THREE.MeshBasicMaterial({
      color: '#f8fafc',
      transparent: true,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  const medianMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.78 })
  );
  const footpathMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#2b394f', roughness: 0.82, metalness: 0.05 })
  );
  const parkGrassMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.88, metalness: 0.02 })
  );

  // Main East-West Boulevard (Z = -1) + North & South Outer Ring Roads
  [-33, -1, 31].forEach((rz, idx) => {
    const roadW = idx === 1 ? 7.2 : 5.4;
    const road = new THREE.Mesh(trackStaticGeo(new THREE.PlaneGeometry(108, roadW)), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.02, rz);
    road.receiveShadow = true;
    cityGroup.add(road);

    for (let sx = -48; sx <= 48; sx += 4.5) {
      const dash = new THREE.Mesh(trackStaticGeo(new THREE.PlaneGeometry(2.1, 0.2)), laneStripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(sx, 0.032, rz);
      cityGroup.add(dash);
    }
  });

  // Main North-South Avenues (X = -12.5, +12.5) + Outer West/East Avenues (-41.5, +41.5)
  [-41.5, -12.5, 12.5, 41.5].forEach((rx, idx) => {
    const roadW = idx === 1 || idx === 2 ? 6.2 : 4.8;
    const road = new THREE.Mesh(trackStaticGeo(new THREE.PlaneGeometry(roadW, 74)), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(rx, 0.024, -1);
    road.receiveShadow = true;
    cityGroup.add(road);

    for (let sz = -32; sz <= 30; sz += 4.5) {
      const dash = new THREE.Mesh(trackStaticGeo(new THREE.PlaneGeometry(0.2, 2.1)), laneStripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(rx, 0.035, sz);
      cityGroup.add(dash);
    }
  });

  // Pedestrian Crosswalks at main boulevard intersections
  [-12.5, 12.5].forEach((ix) => {
    [-5.2, 3.2].forEach((cz) => {
      for (let s = -2.2; s <= 2.2; s += 0.88) {
        const stripe = new THREE.Mesh(
          trackStaticGeo(new THREE.PlaneGeometry(0.45, 1.4)),
          crosswalkMat
        );
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(ix + s, 0.04, cz);
        cityGroup.add(stripe);
      }
    });
    [-16.4, -8.6].forEach((cx) => {
      for (let s = -2.2; s <= 2.2; s += 0.88) {
        const stripe = new THREE.Mesh(
          trackStaticGeo(new THREE.PlaneGeometry(1.4, 0.45)),
          crosswalkMat
        );
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(cx + (ix > 0 ? 25 : 0), 0.04, -1 + s);
        cityGroup.add(stripe);
      }
    });
  });

  // 3. Shared Architectural Materials
  const stoneMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.68, metalness: 0.16 })
  );
  const concreteMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.76, metalness: 0.12 })
  );
  const warmPlasterMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.78, metalness: 0.04 })
  );
  const terracottaRoofMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.65, metalness: 0.08 })
  );
  const slateRoofMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7, metalness: 0.18 })
  );
  const glassCurtainMat = trackStaticMat(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0c4a6e',
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.78,
    })
  );
  const accentMintMat = trackStaticMat(
    new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#065f46',
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.55,
    })
  );

  const commercialTex = trackStaticTex(
    createFacadeTexture('#1b283f', '#7dd3fc', '#fde68a', 14, 6, options.maxAnisotropy)
  );
  const apartmentTex = trackStaticTex(
    createFacadeTexture('#2b3648', '#bae6fd', '#fed7aa', 9, 5, options.maxAnisotropy)
  );
  const techTex = trackStaticTex(
    createFacadeTexture('#16263d', '#67e8f9', '#bbf7d0', 12, 6, options.maxAnisotropy)
  );

  const commercialMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ map: commercialTex, roughness: 0.38, metalness: 0.32 })
  );
  const apartmentMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ map: apartmentTex, roughness: 0.58, metalness: 0.14 })
  );
  const techMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ map: techTex, roughness: 0.34, metalness: 0.36 })
  );

  const addCommercialTower = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    useTech: boolean
  ) => {
    const g = new THREE.Group();
    const podium = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(w + 0.9, 1.0, d + 0.9)),
      stoneMat
    );
    podium.position.y = 0.5;
    podium.castShadow = true;
    podium.receiveShadow = true;
    g.add(podium);

    const shaft = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(w, h, d)),
      useTech ? techMat : commercialMat
    );
    shaft.position.y = 1.0 + h / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    const upper = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(w * 0.72, 2.1, d * 0.72)),
      glassCurtainMat
    );
    upper.position.y = 1.0 + h + 1.05;
    upper.castShadow = true;
    g.add(upper);

    const cap = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(w * 0.78, 0.32, d * 0.78)),
      slateRoofMat
    );
    cap.position.y = 1.0 + h + 2.26;
    g.add(cap);

    const mast = new THREE.Mesh(
      trackStaticGeo(new THREE.CylinderGeometry(0.06, 0.1, 2.0, 8)),
      accentMintMat
    );
    mast.position.y = 1.0 + h + 3.4;
    g.add(mast);

    g.position.set(x, 0.14, z);
    cityGroup.add(g);
  };

  const addApartmentBlock = (x: number, z: number, w: number, d: number, h: number) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(w + 0.5, 0.65, d + 0.5)),
      concreteMat
    );
    base.position.y = 0.325;
    base.receiveShadow = true;
    base.castShadow = true;
    g.add(base);

    const body = new THREE.Mesh(trackStaticGeo(new THREE.BoxGeometry(w, h, d)), apartmentMat);
    body.position.y = 0.65 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Mid-height balcony ledge
    const ledge = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(w + 0.28, 0.2, d + 0.28)),
      stoneMat
    );
    ledge.position.y = 0.65 + h * 0.55;
    g.add(ledge);

    const roofTrim = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(w + 0.3, 0.3, d + 0.3)),
      slateRoofMat
    );
    roofTrim.position.y = 0.65 + h + 0.15;
    g.add(roofTrim);

    const solar = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(w * 0.44, 0.45, d * 0.44)),
      glassCurtainMat
    );
    solar.position.y = 0.65 + h + 0.52;
    g.add(solar);

    g.position.set(x, 0.14, z);
    cityGroup.add(g);
  };

  const addResidentialHouse = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(trackStaticGeo(new THREE.BoxGeometry(3.4, 0.35, 3.0)), stoneMat);
    plinth.position.y = 0.175;
    plinth.receiveShadow = true;
    g.add(plinth);

    const walls = new THREE.Mesh(trackStaticGeo(new THREE.BoxGeometry(3.0, 2.0, 2.6)), warmPlasterMat);
    walls.position.y = 1.35;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    const roof = new THREE.Mesh(
      trackStaticGeo(new THREE.ConeGeometry(2.35, 1.35, 4)),
      terracottaRoofMat
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.0;
    roof.castShadow = true;
    g.add(roof);

    const porch = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(1.1, 1.1, 0.4)),
      glassCurtainMat
    );
    porch.position.set(0, 0.9, 1.42);
    g.add(porch);

    g.rotation.y = rotY;
    g.position.set(x, 0.14, z);
    cityGroup.add(g);
  };

  // 4. Raised District Sidewalks + Architectural Landmarks across all 6 Districts
  snapshot.zones.forEach((zone) => {
    const [cx, cz] = zone.grid_center;
    const [zw, zd] = zone.grid_size;
    const padW = zw - 5.2;
    const padD = zd - 4.4;

    const footpath = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(padW, 0.14, padD)),
      footpathMat
    );
    footpath.position.set(cx, 0.07, cz);
    footpath.receiveShadow = true;
    cityGroup.add(footpath);
  });

  // AREA001 Electronic City [-26, -18] -> Tech towers + apartment edge
  addCommercialTower(-32, -23, 5.2, 4.6, 12.6, true);
  addCommercialTower(-20, -23, 4.8, 4.4, 10.4, true);
  addCommercialTower(-32, -12, 4.8, 4.2, 9.2, false);
  addApartmentBlock(-20, -12, 4.6, 4.2, 6.2);

  // AREA002 Indiranagar [0, -18] -> Mixed apartments + boutique commercial
  addApartmentBlock(-5.8, -23, 4.8, 4.2, 7.6);
  addCommercialTower(5.8, -23, 4.6, 4.2, 9.8, false);
  addApartmentBlock(-5.8, -12, 4.4, 4.0, 5.8);
  addApartmentBlock(5.8, -12, 4.4, 4.0, 6.4);

  // AREA003 Koramangala [26, -18] -> Startups, apartments & neighborhood park corner
  addCommercialTower(32, -23, 5.0, 4.4, 10.8, true);
  addApartmentBlock(20, -23, 4.8, 4.2, 7.2);
  addApartmentBlock(32, -12, 4.6, 4.2, 6.6);
  // Koramangala mini-park lawn
  const koraPark = new THREE.Mesh(
    trackStaticGeo(new THREE.BoxGeometry(7.2, 0.08, 6.4)),
    parkGrassMat
  );
  koraPark.position.set(20.5, 0.16, -12);
  koraPark.receiveShadow = true;
  cityGroup.add(koraPark);

  // AREA004 MG Road Central [-26, 16] -> Municipal Civic Hall + Commercial Skyline
  addCommercialTower(-32, 21, 5.2, 4.6, 13.4, false);
  addCommercialTower(-20, 21, 4.8, 4.4, 10.8, false);
  addCommercialTower(-32, 10, 4.8, 4.2, 9.6, true);

  // Municipal Civic Hall inside MG Road Central corner [-20, 10]
  const civicHall = new THREE.Group();
  const hallPlinth = new THREE.Mesh(
    trackStaticGeo(new THREE.BoxGeometry(6.8, 0.5, 5.8)),
    stoneMat
  );
  hallPlinth.position.y = 0.25;
  civicHall.add(hallPlinth);
  const hallCore = new THREE.Mesh(
    trackStaticGeo(new THREE.BoxGeometry(5.6, 3.2, 4.6)),
    warmPlasterMat
  );
  hallCore.position.y = 2.1;
  hallCore.castShadow = true;
  civicHall.add(hallCore);
  const hallAtrium = new THREE.Mesh(
    trackStaticGeo(new THREE.BoxGeometry(4.0, 1.5, 3.4)),
    glassCurtainMat
  );
  hallAtrium.position.y = 4.45;
  civicHall.add(hallAtrium);
  const hallDome = new THREE.Mesh(
    trackStaticGeo(new THREE.CylinderGeometry(1.1, 1.6, 1.0, 16)),
    accentMintMat
  );
  hallDome.position.y = 5.7;
  civicHall.add(hallDome);
  civicHall.position.set(-20.2, 0.14, 10.5);
  cityGroup.add(civicHall);

  // AREA005 Jayanagar [0, 16] -> Green Park + Residential Houses (Low-Density Green District)
  const jayanagarPark = new THREE.Mesh(
    trackStaticGeo(new THREE.BoxGeometry(10.5, 0.08, 8.8)),
    parkGrassMat
  );
  jayanagarPark.position.set(0, 0.16, 16);
  jayanagarPark.receiveShadow = true;
  cityGroup.add(jayanagarPark);

  // Park central fountain plaza
  const fountainBase = new THREE.Mesh(
    trackStaticGeo(new THREE.CylinderGeometry(1.6, 1.9, 0.35, 18)),
    stoneMat
  );
  fountainBase.position.set(0, 0.34, 16);
  cityGroup.add(fountainBase);
  const fountainWater = new THREE.Mesh(
    trackStaticGeo(new THREE.CylinderGeometry(1.3, 1.3, 0.12, 18)),
    glassCurtainMat
  );
  fountainWater.position.set(0, 0.48, 16);
  cityGroup.add(fountainWater);

  addResidentialHouse(-6.5, 10.5, 0);
  addResidentialHouse(6.5, 10.5, 0);
  addResidentialHouse(-6.5, 22.0, Math.PI);
  addResidentialHouse(6.5, 22.0, Math.PI);

  // AREA006 Whitefield Tech Hub [26, 16] -> IT Campuses + Development Block
  addCommercialTower(32, 21, 5.4, 4.8, 12.2, true);
  addCommercialTower(20, 21, 5.0, 4.4, 9.8, true);
  addApartmentBlock(32, 10, 4.8, 4.2, 6.8);
  addResidentialHouse(20.5, 10.2, Math.PI / 2);

  // 5. InstancedMesh Park & Boulevard Trees (computeBoundingSphere + color variation)
  const treeCoords: Array<[number, number]> = [
    [-3.8, 13.5],
    [3.8, 13.5],
    [-3.8, 18.5],
    [3.8, 18.5],
    [-1.2, 20.5],
    [1.6, 11.8],
    [18.2, -13.5],
    [22.4, -10.5],
    [22.8, -13.8],
    [-16.2, 9.2],
    [-16.2, 12.2],
    [-9.2, -5.0],
    [9.2, -5.0],
    [-9.2, 3.2],
    [9.2, 3.2],
    [-36.5, -5.0],
    [36.5, 3.2],
  ];

  const trunkMat = trackStaticMat(new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.9 }));
  const foliageMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0.02 })
  );

  const trunkGeo = trackStaticGeo(new THREE.CylinderGeometry(0.14, 0.2, 1.3, 7));
  const canopyGeo = trackStaticGeo(new THREE.ConeGeometry(0.95, 2.2, 8));

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, foliageMat, treeCoords.length);
  trunkInst.castShadow = true;
  canopyInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const foliagePalette = [
    new THREE.Color('#15803d'),
    new THREE.Color('#16a34a'),
    new THREE.Color('#166534'),
    new THREE.Color('#22c55e'),
  ];

  treeCoords.forEach(([tx, tz], idx) => {
    const scale = 0.88 + ((idx * 17) % 10) * 0.026; // ±15% variation
    dummy.position.set(tx, 0.14 + 0.65 * scale, tz);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.y = idx * 0.7;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 0.14 + 1.85 * scale, tz);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(idx, dummy.matrix);
    canopyInst.setColorAt(idx, foliagePalette[idx % foliagePalette.length]);
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  cityGroup.add(trunkInst);
  cityGroup.add(canopyInst);

  // 6. Streetlights & 4-Way Intersection Traffic Signals
  const poleMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.35, metalness: 0.75 })
  );
  const lampBulbMat = trackStaticMat(
    new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: '#38bdf8',
      emissiveIntensity: 1.3,
      roughness: 0.2,
    })
  );
  const signalHousingMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5, metalness: 0.4 })
  );
  const sigRedMat = trackStaticMat(
    new THREE.MeshBasicMaterial({ color: '#ef4444' })
  );
  const sigYellowMat = trackStaticMat(
    new THREE.MeshBasicMaterial({ color: '#f59e0b' })
  );
  const sigGreenMat = trackStaticMat(
    new THREE.MeshBasicMaterial({ color: '#10b981' })
  );

  const streetlightCoords: Array<[number, number, number]> = [
    [-26, -5.2, 0],
    [0, -5.2, 0],
    [26, -5.2, 0],
    [-26, 3.2, Math.PI],
    [0, 3.2, Math.PI],
    [26, 3.2, Math.PI],
    [-16.2, -18, Math.PI / 2],
    [16.2, 16, -Math.PI / 2],
  ];

  streetlightCoords.forEach(([lx, lz, rotY]) => {
    const lamp = new THREE.Group();
    const base = new THREE.Mesh(trackStaticGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.3, 8)), poleMat);
    base.position.y = 0.15;
    lamp.add(base);

    const post = new THREE.Mesh(trackStaticGeo(new THREE.CylinderGeometry(0.07, 0.09, 3.4, 8)), poleMat);
    post.position.y = 1.85;
    lamp.add(post);

    const arm = new THREE.Mesh(trackStaticGeo(new THREE.BoxGeometry(0.1, 0.09, 0.85)), poleMat);
    arm.position.set(0, 3.55, 0.38);
    lamp.add(arm);

    const bulb = new THREE.Mesh(trackStaticGeo(new THREE.SphereGeometry(0.16, 8, 8)), lampBulbMat);
    bulb.position.set(0, 3.46, 0.72);
    lamp.add(bulb);

    lamp.rotation.y = rotY;
    lamp.position.set(lx, 0.14, lz);
    cityGroup.add(lamp);
  });

  // 2 Traffic Signal Gantries at primary avenue intersections
  [
    [-9.2, -4.6],
    [15.8, 2.6],
  ].forEach(([tx, tz]) => {
    const sig = new THREE.Group();
    const post = new THREE.Mesh(trackStaticGeo(new THREE.CylinderGeometry(0.1, 0.14, 3.8, 8)), poleMat);
    post.position.y = 1.9;
    sig.add(post);

    const box = new THREE.Mesh(trackStaticGeo(new THREE.BoxGeometry(0.42, 1.05, 0.42)), signalHousingMat);
    box.position.y = 3.5;
    sig.add(box);

    const rLens = new THREE.Mesh(trackStaticGeo(new THREE.SphereGeometry(0.11, 8, 8)), sigRedMat);
    rLens.position.set(0, 3.78, 0.2);
    sig.add(rLens);

    const yLens = new THREE.Mesh(trackStaticGeo(new THREE.SphereGeometry(0.11, 8, 8)), sigYellowMat);
    yLens.position.set(0, 3.5, 0.2);
    sig.add(yLens);

    const gLens = new THREE.Mesh(trackStaticGeo(new THREE.SphereGeometry(0.11, 8, 8)), sigGreenMat);
    gLens.position.set(0, 3.22, 0.2);
    sig.add(gLens);

    sig.position.set(tx, 0.14, tz);
    cityGroup.add(sig);
  });

  // 7. Animated Composite Vehicles along Avenues
  const vehicleHandles: VehicleHandle[] = [];
  const wheelMat = trackStaticMat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 }));
  const cabGlassMat = trackStaticMat(
    new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.2, metalness: 0.7 })
  );
  const headlightMat = trackStaticMat(new THREE.MeshBasicMaterial({ color: '#fef08a' }));
  const carColors = ['#38bdf8', '#f8fafc', '#fbbf24', '#34d399', '#f87171', '#a78bfa'];

  const spawnVehicle = (
    axis: 'x' | 'z',
    laneOffset: number,
    startPos: number,
    direction: 1 | -1,
    speed: number,
    colorIdx: number
  ) => {
    const car = new THREE.Group();
    const bodyMat = trackStaticMat(
      new THREE.MeshStandardMaterial({
        color: carColors[colorIdx % carColors.length],
        roughness: 0.35,
        metalness: 0.45,
      })
    );

    const chassis = new THREE.Mesh(trackStaticGeo(new THREE.BoxGeometry(1.15, 0.45, 2.2)), bodyMat);
    chassis.position.y = 0.38;
    chassis.castShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(trackStaticGeo(new THREE.BoxGeometry(0.95, 0.38, 1.15)), cabGlassMat);
    cabin.position.set(0, 0.75, -0.1);
    car.add(cabin);

    const wheelGeo = trackStaticGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 10));
    wheelGeo.rotateZ(Math.PI / 2);
    [
      [-0.58, 0.22, 0.65],
      [0.58, 0.22, 0.65],
      [-0.58, 0.22, -0.65],
      [0.58, 0.22, -0.65],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      car.add(w);
    });

    const headL = new THREE.Mesh(trackStaticGeo(new THREE.BoxGeometry(0.22, 0.12, 0.08)), headlightMat);
    headL.position.set(-0.36, 0.38, 1.12);
    car.add(headL);
    const headR = new THREE.Mesh(trackStaticGeo(new THREE.BoxGeometry(0.22, 0.12, 0.08)), headlightMat);
    headR.position.set(0.36, 0.38, 1.12);
    car.add(headR);

    if (axis === 'x') {
      car.rotation.y = direction === 1 ? Math.PI / 2 : -Math.PI / 2;
      car.position.set(startPos, 0.02, laneOffset);
    } else {
      car.rotation.y = direction === 1 ? 0 : Math.PI;
      car.position.set(laneOffset, 0.02, startPos);
    }

    cityGroup.add(car);
    vehicleHandles.push({
      group: car,
      axis,
      direction,
      speed,
      minBound: axis === 'x' ? -46 : -33,
      maxBound: axis === 'x' ? 46 : 31,
    });
  };

  spawnVehicle('x', -2.3, -34, 1, 6.2, 0);
  spawnVehicle('x', -2.3, 8, 1, 6.2, 2);
  spawnVehicle('x', 0.4, 30, -1, 5.8, 1);
  spawnVehicle('x', 0.4, -14, -1, 5.8, 3);
  spawnVehicle('z', -13.8, -22, 1, 5.2, 4);
  spawnVehicle('z', -11.2, 20, -1, 5.4, 5);
  spawnVehicle('z', 11.2, -10, 1, 5.5, 0);
  spawnVehicle('z', 13.8, 22, -1, 5.0, 2);

  // 8. Glowing Translucent Heatmap Zone Overlays (Never opaque over buildings)
  const zoneHandles: ZoneOverlayHandle[] = [];
  const zoneInteractiveMeshes: THREE.Mesh[] = [];

  snapshot.zones.forEach((z, idx) => {
    const [cx, cz] = z.grid_center;
    const [zw, zd] = z.grid_size;
    const padW = zw - 4.4;
    const padD = zd - 3.6;
    const colorHex = getZoneColorHex(z.zone);

    const fillMat = trackStaticMat(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: options.showHeatmap ? 0.24 : 0.0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      })
    );
    const fillMesh = new THREE.Mesh(trackStaticGeo(new THREE.PlaneGeometry(padW, padD)), fillMat);
    fillMesh.rotation.x = -Math.PI / 2;
    fillMesh.position.set(cx, 0.168, cz);
    fillMesh.renderOrder = 2;
    fillMesh.userData = { areaId: z.area_id };
    cityGroup.add(fillMesh);
    zoneInteractiveMeshes.push(fillMesh);

    const borderMat = trackStaticMat(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: options.showHeatmap ? 0.85 : 0.18,
        depthWrite: false,
      })
    );
    const borderGroup = new THREE.Group();
    const thickness = 0.34;

    const topBar = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(padW, 0.08, thickness)),
      borderMat
    );
    topBar.position.set(0, 0, -padD / 2);
    const bottomBar = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(padW, 0.08, thickness)),
      borderMat
    );
    bottomBar.position.set(0, 0, padD / 2);
    const leftBar = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(thickness, 0.08, padD)),
      borderMat
    );
    leftBar.position.set(-padW / 2, 0, 0);
    const rightBar = new THREE.Mesh(
      trackStaticGeo(new THREE.BoxGeometry(thickness, 0.08, padD)),
      borderMat
    );
    rightBar.position.set(padW / 2, 0, 0);

    borderGroup.add(topBar, bottomBar, leftBar, rightBar);
    borderGroup.position.set(cx, 0.2, cz);
    cityGroup.add(borderGroup);

    zoneHandles.push({
      areaId: z.area_id,
      zoneData: z,
      fillMesh,
      fillMat,
      borderMat,
      borderGroup,
      phase: idx * 1.15,
    });
  });

  // 9. Terrain-Anchored Extruded 3D Issue Markers (inspired by Google Maps 3D SDK AltitudeMode & isExtruded markers)
  const markersLayer = new THREE.Group();
  cityGroup.add(markersLayer);
  const markerHandles: IssueMarkerHandle[] = [];
  const markerInteractiveMeshes: THREE.Mesh[] = [];
  let dynamicTexs: THREE.Texture[] = [];

  const trackDynTex = <T extends THREE.Texture>(t: T): T => {
    dynamicTexs.push(t);
    return t;
  };

  // Shared extruded teardrop map-pin profile geometry
  const createPinShape = () => {
    const s = new THREE.Shape();
    s.moveTo(0, -1.35);
    s.bezierCurveTo(0.28, -0.82, 1.05, -0.22, 1.05, 0.55);
    s.absarc(0, 0.55, 1.05, 0, Math.PI, false);
    s.bezierCurveTo(-1.05, -0.22, -0.28, -0.82, 0, -1.35);
    return s;
  };

  const disposeMarkerResources = () => {
    while (markersLayer.children.length > 0) {
      markersLayer.remove(markersLayer.children[0]);
    }
    markerHandles.length = 0;
    markerInteractiveMeshes.length = 0;
    dynamicGeos.forEach((g) => g.dispose());
    dynamicMats.forEach((m) => m.dispose());
    dynamicTexs.forEach((t) => t.dispose());
    dynamicGeos = [];
    dynamicMats = [];
    dynamicTexs = [];
  };

  const buildMarkers = (markers: CityHeatmapMarker[], zones: CityZoneHeatmap[]) => {
    disposeMarkerResources();

    const zoneMap = new Map(zones.map((z) => [z.area_id, z]));
    const zoneMarkerIndex = new Map<string, number>();
    const pinShape = createPinShape();

    markers.forEach((marker, idx) => {
      const parentZone = zoneMap.get(marker.area_id);
      const centerX = parentZone ? parentZone.grid_center[0] : 0;
      const centerZ = parentZone ? parentZone.grid_center[1] : 0;
      const inZoneIdx = zoneMarkerIndex.get(marker.area_id) ?? 0;
      zoneMarkerIndex.set(marker.area_id, inZoneIdx + 1);

      const spreadX = inZoneIdx === 0 ? 0 : (inZoneIdx % 2 === 1 ? 3.2 : -3.2);
      const spreadZ = inZoneIdx === 0 ? 0 : 1.4;
      const worldX = centerX + marker.local_offset[0] + spreadX;
      const worldZ = centerZ + marker.local_offset[1] + spreadZ;

      const isResolved = marker.status === 'Closed' || marker.status === 'Resolved';
      const markerColor = isResolved
        ? '#10b981'
        : marker.priority_score >= 70
          ? '#ef4444'
          : '#f59e0b';

      const altMeta = getMarkerAltitudeMeta(marker);
      const baseY = altMeta.sceneHeight + inZoneIdx * 3.1; // Clear vertical separation inside same district

      const mGroup = new THREE.Group();
      mGroup.position.set(worldX, 0.16, worldZ);

      // CLAMP_TO_GROUND anchor disc & pulsing terrain footprint ring
      const anchorDisc = new THREE.Mesh(
        trackDynGeo(new THREE.CylinderGeometry(0.55, 0.72, 0.14, 20)),
        trackDynMat(
          new THREE.MeshStandardMaterial({
            color: '#0f172a',
            roughness: 0.4,
            metalness: 0.6,
          })
        )
      );
      anchorDisc.position.y = 0.07;
      mGroup.add(anchorDisc);

      const ringMat = trackDynMat(
        new THREE.MeshBasicMaterial({
          color: markerColor,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const ringMesh = new THREE.Mesh(
        trackDynGeo(new THREE.RingGeometry(0.9, 1.48, 28)),
        ringMat
      );
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.06;
      ringMesh.renderOrder = 3;
      mGroup.add(ringMesh);

      const outerTerrainRing = new THREE.Mesh(
        trackDynGeo(new THREE.RingGeometry(1.75, 1.92, 28)),
        trackDynMat(
          new THREE.MeshBasicMaterial({
            color: markerColor,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
      outerTerrainRing.rotation.x = -Math.PI / 2;
      outerTerrainRing.position.y = 0.04;
      mGroup.add(outerTerrainRing);

      const accentMat = trackDynMat(
        new THREE.MeshStandardMaterial({
          color: markerColor,
          emissive: markerColor,
          emissiveIntensity: isResolved ? 0.55 : 0.9,
          roughness: 0.22,
          metalness: 0.35,
        })
      );

      // Street-level category cue model anchored on terrain
      if (marker.issue_type === 'pothole') {
        const crater = new THREE.Mesh(
          trackDynGeo(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 16)),
          trackDynMat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.95 }))
        );
        crater.position.y = 0.09;
        mGroup.add(crater);

        const cone = new THREE.Mesh(
          trackDynGeo(new THREE.ConeGeometry(0.28, 0.85, 10)),
          accentMat
        );
        cone.position.set(0.56, 0.45, 0.36);
        mGroup.add(cone);
      } else if (marker.issue_type === 'garbage' || marker.issue_type === 'illegal_dumping') {
        const bin = new THREE.Mesh(
          trackDynGeo(new THREE.BoxGeometry(0.85, 0.68, 0.68)),
          trackDynMat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 }))
        );
        bin.position.y = 0.34;
        mGroup.add(bin);
      } else if (marker.issue_type === 'streetlight') {
        const bentPost = new THREE.Mesh(
          trackDynGeo(new THREE.CylinderGeometry(0.06, 0.09, 1.75, 8)),
          accentMat
        );
        bentPost.rotation.z = 0.24;
        bentPost.position.y = 0.88;
        mGroup.add(bentPost);
      }

      // Extruded vertical altitude stem (mirrors Maps 3D isExtruded = true)
      const stemMat = trackDynMat(
        new THREE.MeshStandardMaterial({
          color: '#e2e8f0',
          emissive: markerColor,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.85,
          roughness: 0.25,
          metalness: 0.6,
        })
      );
      const stemHeight = Math.max(1.2, baseY - 1.0);
      const stem = new THREE.Mesh(
        trackDynGeo(new THREE.CylinderGeometry(0.07, 0.11, stemHeight, 10)),
        stemMat
      );
      stem.position.y = stemHeight / 2 + 0.1;
      mGroup.add(stem);

      // Terrain-anchored extruded teardrop 3D pin head group
      const pinHeadGroup = new THREE.Group();
      pinHeadGroup.position.y = baseY;

      const extrudedPinGeo = trackDynGeo(
        new THREE.ExtrudeGeometry(pinShape, {
          depth: 0.36,
          bevelEnabled: true,
          bevelThickness: 0.09,
          bevelSize: 0.08,
          bevelSegments: 3,
          curveSegments: 16,
        })
      );
      extrudedPinGeo.center();

      const pinMesh = new THREE.Mesh(extrudedPinGeo, accentMat);
      pinMesh.castShadow = true;
      pinMesh.userData = { markerId: marker.id };
      pinHeadGroup.add(pinMesh);
      markerInteractiveMeshes.push(pinMesh);

      // Crisp dual-sided icon medallion recessed inside pin head
      const glyphTex = trackDynTex(createPinGlyphTexture(marker.issue_type, isResolved));
      const glyphMat = trackDynMat(
        new THREE.MeshBasicMaterial({
          map: glyphTex,
          transparent: true,
          depthWrite: true,
        })
      );
      const glyphGeo = trackDynGeo(new THREE.CircleGeometry(0.68, 24));
      const glyphFront = new THREE.Mesh(glyphGeo, glyphMat);
      glyphFront.position.set(0, 0.22, 0.28);
      glyphFront.userData = { markerId: marker.id };
      pinHeadGroup.add(glyphFront);

      const glyphBack = new THREE.Mesh(glyphGeo, glyphMat);
      glyphBack.rotation.y = Math.PI;
      glyphBack.position.set(0, 0.22, -0.28);
      glyphBack.userData = { markerId: marker.id };
      pinHeadGroup.add(glyphBack);

      mGroup.add(pinHeadGroup);

      // Floating camera-facing terrain callout billboard badge (priority + elevation AGL)
      const shortLabel = getShortIssueLabel(marker.issue_type, isResolved);
      const badgeTex = trackDynTex(
        createTerrainPinBadgeTexture(
          shortLabel,
          marker.priority_score,
          altMeta.elevationMeters,
          markerColor,
          altMeta.altitudeMode
        )
      );
      const spriteMat = trackDynMat(
        new THREE.SpriteMaterial({
          map: badgeTex,
          transparent: true,
          depthTest: false,
        })
      );
      const labelSprite = new THREE.Sprite(spriteMat);
      labelSprite.position.set(0, baseY + 2.18, 0);
      labelSprite.scale.set(6.2, 1.93, 1);
      labelSprite.renderOrder = 6;
      labelSprite.userData = { markerId: marker.id };
      mGroup.add(labelSprite);

      // Invisible generous hit-target around pin & stem for effortless clicking
      const hitMat = trackDynMat(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      const hitTarget = new THREE.Mesh(
        trackDynGeo(new THREE.CylinderGeometry(1.45, 1.45, baseY + 2.4, 8)),
        hitMat
      );
      hitTarget.position.y = (baseY + 2.0) / 2;
      hitTarget.userData = { markerId: marker.id };
      mGroup.add(hitTarget);
      markerInteractiveMeshes.push(hitTarget);

      markersLayer.add(mGroup);
      markerHandles.push({
        group: mGroup,
        beaconMesh: pinHeadGroup,
        ringMesh,
        labelSprite,
        marker,
        worldX,
        worldZ,
        baseY,
        altitudeMode: altMeta.altitudeMode,
        elevationMeters: altMeta.elevationMeters,
        isExtruded: altMeta.isExtruded,
        phase: idx * 0.85,
      });
    });
  };

  buildMarkers(snapshot.markers, snapshot.zones);

  const setTerrainPinsVisible = (visible: boolean) => {
    markersLayer.visible = visible;
  };

  const updateZones = (
    zones: CityZoneHeatmap[],
    showHeatmap: boolean,
    highlightedAreaId: string | null
  ) => {
    const map = new Map(zones.map((z) => [z.area_id, z]));
    zoneHandles.forEach((zh) => {
      const next = map.get(zh.areaId);
      if (!next) return;
      zh.zoneData = next;
      const hex = getZoneColorHex(next.zone);
      zh.fillMat.color.set(hex);
      zh.borderMat.color.set(hex);
      const isSelected = highlightedAreaId === zh.areaId;
      zh.fillMat.opacity = !showHeatmap ? 0 : isSelected ? 0.34 : 0.22;
      zh.borderMat.opacity = !showHeatmap ? (isSelected ? 0.75 : 0.14) : isSelected ? 0.98 : 0.78;
    });
  };

  return {
    cityGroup,
    zoneHandles,
    markerHandles,
    vehicleHandles,
    zoneInteractiveMeshes,
    markerInteractiveMeshes,
    updateZones,
    updateMarkers: buildMarkers,
    setTerrainPinsVisible,
    dispose: () => {
      disposeMarkerResources();
      staticGeos.forEach((g) => g.dispose());
      staticMats.forEach((m) => m.dispose());
      staticTexs.forEach((t) => t.dispose());
    },
  };
}
