import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Activity,
  AlertTriangle,
  ArrowUp,
  Box,
  Building2,
  Calendar,
  CheckCircle2,
  Crosshair,
  Eye,
  EyeOff,
  FileText,
  Flame,
  HeartPulse,
  Hourglass,
  Layers,
  MapPin,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Sun,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  CityHeatmapMarker,
  CityHeatmapResponse,
  CityZoneHeatmap,
  CivicReport,
  HeatmapCategoryFilter,
  HeatmapTimeFilter,
} from '../types/civic';
import {
  buildBengaluruSunnyCity,
  getMarkerColorHex,
  getShortCategoryLabel,
  getZoneColorHex,
  type SunnyCityAssets,
} from '../three/bengaluruSunnyScene';
import { buildCityHeatmapSnapshot } from '../lib/civicLogic';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ResilientImage } from './CivicBadges';

export interface CivicCity3DIntroProps {
  reports: CivicReport[];
  onSelectReport: (reportId: string) => void;
  onEnterHome: () => void;
}

type SidebarSection = 'overview' | 'heatmap' | 'issues';

interface CameraGoal {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  startPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  startTime: number;
  duration: number;
}

const CAMERA_PRESETS = {
  introStartPos: new THREE.Vector3(0, 62, 108),
  introStartTarget: new THREE.Vector3(0, 2, -2),
  hero3DPos: new THREE.Vector3(-4, 38, 66),
  hero3DTarget: new THREE.Vector3(0, 3, -2),
  topDown2DPos: new THREE.Vector3(0, 96, 6),
  topDown2DTarget: new THREE.Vector3(0, 0, -2),
};

const CATEGORY_OPTIONS: Array<{ id: HeatmapCategoryFilter; label: string }> = [
  { id: 'all', label: 'All Issues' },
  { id: 'pothole', label: 'Potholes' },
  { id: 'garbage', label: 'Garbage' },
  { id: 'streetlight', label: 'Broken Streetlights' },
  { id: 'road_damage', label: 'Road Damage' },
  { id: 'incomplete_construction', label: 'Incomplete Work' },
  { id: 'resolved', label: 'Resolved' },
];

const TIME_OPTIONS: Array<{ id: HeatmapTimeFilter; label: string }> = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '6m', label: 'Last 6 Months' },
  { id: 'all', label: 'All Time' },
];

const ISSUE_TYPE_LABELS: Record<CityHeatmapMarker['issue_type'], string> = {
  pothole: 'Pothole / Road Cavity',
  garbage: 'Garbage Accumulation',
  illegal_dumping: 'Illegal Dumping',
  streetlight: 'Broken Streetlight',
  road_damage: 'Road & Drainage Damage',
  incomplete_construction: 'Incomplete Construction',
};

function getSeverityLabel(priorityScore: number, status: string): string {
  if (status === 'Closed' || status === 'Resolved') return 'Resolved';
  if (status === 'Resolved - Awaiting Verification') return 'Awaiting Check';
  if (priorityScore >= 75) return 'High Severity';
  if (priorityScore >= 50) return 'Moderate';
  return 'Low Severity';
}

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen|subzero/i.test(renderer);
  } catch {
    return false;
  }
}

function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return reduced;
}

function useAnimatedNumber(target: number, duration = 680, disabled = false): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    if (disabled) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }
    const startVal = currentRef.current;
    const diff = target - startVal;
    if (diff === 0) return;

    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startVal + diff * eased);
      currentRef.current = next;
      setDisplay(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration, disabled]);

  return display;
}

export function CivicCity3DIntro({
  reports,
  onSelectReport,
  onEnterHome,
}: CivicCity3DIntroProps) {
  const { user } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();

  const mountRef = useRef<HTMLDivElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const assetsRef = useRef<SunnyCityAssets | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const hemiRef = useRef<THREE.HemisphereLight | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraGoalRef = useRef<CameraGoal | null>(null);
  const userInteractedRef = useRef(false);
  const introPlayedRef = useRef(false);
  const hoveredMarkerIdRef = useRef<string | null>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  const [webglError, setWebglError] = useState(false);
  const [isSoftwareGl, setIsSoftwareGl] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [loadingVeilVisible, setLoadingVeilVisible] = useState(true);
  const [hudRevealed, setHudRevealed] = useState(reducedMotion);
  const [syncErrorMsg, setSyncErrorMsg] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<HeatmapCategoryFilter>('all');
  const [timeFilter, setTimeFilter] = useState<HeatmapTimeFilter>('all');
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showMarkers, setShowMarkers] = useState(true);
  const [is3DView, setIs3DView] = useState(true);
  const [activeNav, setActiveNav] = useState<SidebarSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cameraDist, setCameraDist] = useState(76);

  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<CityHeatmapMarker | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Instant snapshot from loaded DB reports, then synced live with /api/city-heatmap
  const localFallbackSnapshot = useMemo(
    () => buildCityHeatmapSnapshot(reports, { categoryFilter, timeFilter }),
    [reports, categoryFilter, timeFilter]
  );
  const [snapshot, setSnapshot] = useState<CityHeatmapResponse>(localFallbackSnapshot);

  useEffect(() => {
    setSnapshot(localFallbackSnapshot);
    let cancelled = false;
    setIsSyncing(true);
    api
      .getCityHeatmap({ category: categoryFilter, timeRange: timeFilter })
      .then((res) => {
        if (!cancelled && res?.zones?.length) {
          setSnapshot(res);
          setSyncErrorMsg(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSyncErrorMsg('Showing cached data — retrying live sync automatically.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsSyncing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [categoryFilter, timeFilter, localFallbackSnapshot]);

  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const showHeatmapRef = useRef(showHeatmap);
  showHeatmapRef.current = showHeatmap;
  const showMarkersRef = useRef(showMarkers);
  showMarkersRef.current = showMarkers;
  const is3DViewRef = useRef(is3DView);
  is3DViewRef.current = is3DView;
  const selectedZoneIdRef = useRef(selectedZoneId);
  selectedZoneIdRef.current = selectedZoneId;
  const selectedMarkerRef = useRef(selectedMarker);
  selectedMarkerRef.current = selectedMarker;
  const onSelectReportRef = useRef(onSelectReport);
  onSelectReportRef.current = onSelectReport;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const animTotal = useAnimatedNumber(snapshot.summary.totalComplaints, 700, reducedMotion);
  const animPending = useAnimatedNumber(snapshot.summary.pendingComplaints, 700, reducedMotion);
  const animResolved = useAnimatedNumber(snapshot.summary.resolvedComplaints, 700, reducedMotion);
  const animRedZones = useAnimatedNumber(snapshot.summary.criticalZones, 550, reducedMotion);
  const animHealth = useAnimatedNumber(snapshot.summary.cityHealthScore, 750, reducedMotion);

  const selectedZone: CityZoneHeatmap | null = useMemo(
    () => snapshot.zones.find((z) => z.area_id === selectedZoneId) || null,
    [snapshot.zones, selectedZoneId]
  );

  const matchingZones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return snapshot.zones.filter((z) => z.area_name.toLowerCase().includes(q));
  }, [searchQuery, snapshot.zones]);

  const sortedMarkers = useMemo(
    () => [...snapshot.markers].sort((a, b) => b.priority_score - a.priority_score),
    [snapshot.markers]
  );

  const startCameraGlide = useCallback(
    (goalPos: THREE.Vector3, goalTarget: THREE.Vector3, duration = 1150) => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls) return;

      if (reducedMotionRef.current || duration <= 0) {
        camera.position.copy(goalPos);
        controls.target.copy(goalTarget);
        controls.update();
        cameraGoalRef.current = null;
        return;
      }

      cameraGoalRef.current = {
        pos: goalPos.clone(),
        target: goalTarget.clone(),
        startPos: camera.position.clone(),
        startTarget: controls.target.clone(),
        startTime: performance.now(),
        duration,
      };
    },
    []
  );

  const focusZone = useCallback(
    (zone: CityZoneHeatmap) => {
      userInteractedRef.current = true;
      if (controlsRef.current) controlsRef.current.autoRotate = false;
      setSelectedMarker(null);
      setSelectedZoneId(zone.area_id);
      const [cx, cz] = zone.grid_center;
      if (is3DViewRef.current) {
        startCameraGlide(
          new THREE.Vector3(cx + 14, 24, cz + 28),
          new THREE.Vector3(cx, 2, cz),
          1100
        );
      } else {
        startCameraGlide(
          new THREE.Vector3(cx, 54, cz + 4),
          new THREE.Vector3(cx, 0, cz),
          900
        );
      }
    },
    [startCameraGlide]
  );

  const focusMarker = useCallback(
    (marker: CityHeatmapMarker) => {
      userInteractedRef.current = true;
      if (controlsRef.current) controlsRef.current.autoRotate = false;
      setSelectedMarker(marker);
      setSelectedZoneId(marker.area_id);
      const handle = assetsRef.current?.markerHandles.find((m) => m.marker.id === marker.id);
      if (!handle) return;
      const { worldX, worldZ, baseY } = handle;
      if (is3DViewRef.current) {
        startCameraGlide(
          new THREE.Vector3(worldX + 12, Math.max(17, baseY + 8), worldZ + 22),
          new THREE.Vector3(worldX, Math.max(5.5, baseY * 0.72), worldZ),
          1050
        );
      } else {
        startCameraGlide(
          new THREE.Vector3(worldX, 46, worldZ + 3),
          new THREE.Vector3(worldX, 2, worldZ),
          850
        );
      }
    },
    [startCameraGlide]
  );

  const resetCityView = useCallback(() => {
    userInteractedRef.current = false;
    setSelectedMarker(null);
    setSelectedZoneId(null);
    if (controlsRef.current) {
      controlsRef.current.autoRotate = is3DViewRef.current && !reducedMotionRef.current;
    }
    if (is3DViewRef.current) {
      startCameraGlide(CAMERA_PRESETS.hero3DPos, CAMERA_PRESETS.hero3DTarget, 1150);
    } else {
      startCameraGlide(CAMERA_PRESETS.topDown2DPos, CAMERA_PRESETS.topDown2DTarget, 950);
    }
  }, [startCameraGlide]);

  const toggle3DView = useCallback(() => {
    userInteractedRef.current = true;
    setIs3DView((prev) => {
      const next = !prev;
      if (controlsRef.current) {
        controlsRef.current.autoRotate = next && !userInteractedRef.current && !reducedMotionRef.current;
        controlsRef.current.enableRotate = true;
      }
      if (next) {
        startCameraGlide(CAMERA_PRESETS.hero3DPos, CAMERA_PRESETS.hero3DTarget, 1000);
      } else {
        startCameraGlide(CAMERA_PRESETS.topDown2DPos, CAMERA_PRESETS.topDown2DTarget, 950);
      }
      return next;
    });
  }, [startCameraGlide]);

  const handleZoom = useCallback(
    (factor: number) => {
      userInteractedRef.current = true;
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls) return;
      controls.autoRotate = false;
      const offset = camera.position.clone().sub(controls.target);
      const currentDist = offset.length();
      const targetDist = Math.min(138, Math.max(16, currentDist * factor));
      offset.setLength(targetDist);
      startCameraGlide(controls.target.clone().add(offset), controls.target.clone(), 340);
    },
    [startCameraGlide]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matchingZones.length > 0) {
      focusZone(matchingZones[0]);
      setSearchQuery('');
    }
  };

  // Live update zones/markers without recreating the Three.js scene or resetting camera!
  useEffect(() => {
    const assets = assetsRef.current;
    if (!assets) return;
    assets.updateZones(snapshot.zones, showHeatmap, selectedZoneId);
  }, [snapshot.zones, showHeatmap, selectedZoneId]);

  useEffect(() => {
    const assets = assetsRef.current;
    if (!assets) return;
    assets.updateMarkers(snapshot.markers, snapshot.zones);
    assets.setMarkersVisible(showMarkers);
    if (selectedMarker && !snapshot.markers.some((m) => m.id === selectedMarker.id)) {
      setSelectedMarker(null);
    }
  }, [snapshot.markers, snapshot.zones, showMarkers, selectedMarker]);

  // Apply crystal-clear Day vs starry Night lighting LIVE without recreating the 3D scene!
  const applySceneLighting = useCallback((mode: 'light' | 'dark') => {
    const dark = mode === 'dark';
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const hemi = hemiRef.current;
    const sun = sunLightRef.current;
    const rim = rimLightRef.current;
    const assets = assetsRef.current;

    if (scene) {
      scene.background = new THREE.Color(dark ? '#050c1b' : '#9ed2f7');
      scene.fog = new THREE.FogExp2(dark ? 0x0a162c : 0xd1ebfc, dark ? 0.0012 : 0.0011);
      scene.environmentIntensity = dark ? 0.06 : 0.22;
    }
    if (renderer) {
      renderer.toneMappingExposure = dark ? 0.92 : 0.88;
    }
    if (hemi) {
      hemi.color.set(dark ? '#4a7ab8' : '#b7dffd');
      hemi.groundColor.set(dark ? '#131e30' : '#556b4f');
      hemi.intensity = dark ? 0.38 : 0.62;
    }
    if (sun) {
      sun.color.set(dark ? '#a7c7f5' : '#fff6df');
      sun.intensity = dark ? 0.68 : 1.55;
      sun.position.set(dark ? -42 : 52, dark ? 68 : 74, dark ? -34 : 42);
    }
    if (rim) {
      rim.color.set(dark ? '#38bdf8' : '#93c5fd');
      rim.intensity = dark ? 0.25 : 0.28;
    }
    if (assets) {
      assets.setThemeMode(mode);
    }
  }, []);

  useEffect(() => {
    applySceneLighting(theme);
  }, [theme, applySceneLighting]);

  // Mount Three.js Sunny Bengaluru City once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (!detectWebGLSupport()) {
      setWebglError(true);
      setLoadingVeilVisible(false);
      setHudRevealed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    // Detect software WebGL before allocating antialias/shadow resources
    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    const softwareGl = probeGl ? detectSoftwareWebGL(probeGl) : false;
    setIsSoftwareGl(softwareGl);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !softwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      setLoadingVeilVisible(false);
      setHudRevealed(true);
      return;
    }

    renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !softwareGl;
    if (!softwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Scene + Crystal-Clear Weather Atmosphere (minimal fog!)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(themeRef.current === 'dark' ? '#061126' : '#b8e1ff');
    scene.fog = new THREE.FogExp2(
      themeRef.current === 'dark' ? 0x0b1936 : 0xdbf0ff,
      themeRef.current === 'dark' ? 0.0016 : 0.0014
    );
    sceneRef.current = scene;

    // Subtle procedural daylight IBL reflections for glass towers & lake
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Dynamic Three-Point Clear Day / Night Lighting Rig
    const hemi = new THREE.HemisphereLight('#cfe9ff', '#6c8a62', 0.98);
    scene.add(hemi);
    hemiRef.current = hemi;

    const sunLight = new THREE.DirectionalLight('#fff9ea', 2.45);
    sunLight.position.set(52, 74, 42);
    if (!softwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 220;
      sunLight.shadow.camera.left = -74;
      sunLight.shadow.camera.right = 74;
      sunLight.shadow.camera.top = 74;
      sunLight.shadow.camera.bottom = -74;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.04;
    }
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    const rimLight = new THREE.DirectionalLight('#bae6fd', 0.55);
    rimLight.position.set(-46, 32, -48);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    // Perspective Camera + Smooth OrbitControls
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 480);
    if (reducedMotionRef.current) {
      camera.position.copy(CAMERA_PRESETS.hero3DPos);
    } else {
      camera.position.copy(CAMERA_PRESETS.introStartPos);
    }
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 16;
    controls.maxDistance = 138;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.panSpeed = 0.85;
    controls.autoRotate = !reducedMotionRef.current;
    controls.autoRotateSpeed = 0.22;
    controls.target.copy(
      reducedMotionRef.current
        ? CAMERA_PRESETS.hero3DTarget
        : CAMERA_PRESETS.introStartTarget
    );
    controls.update();
    controlsRef.current = controls;

    const onControlStart = () => {
      userInteractedRef.current = true;
      cameraGoalRef.current = null;
      controls.autoRotate = false;
    };
    controls.addEventListener('start', onControlStart);

    // Build Clear-Weather Bengaluru 3D City Digital Twin
    const assets = buildBengaluruSunnyCity(snapshotRef.current, {
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      showHeatmap: showHeatmapRef.current,
    });
    assets.setMarkersVisible(showMarkersRef.current);
    scene.add(assets.cityGroup);
    assetsRef.current = assets;

    // Apply current Light/Dark theme lighting immediately on mount
    applySceneLighting(themeRef.current);

    // One-time cinematic opening glide
    if (!introPlayedRef.current) {
      introPlayedRef.current = true;
      if (!reducedMotionRef.current) {
        cameraGoalRef.current = {
          pos: CAMERA_PRESETS.hero3DPos.clone(),
          target: CAMERA_PRESETS.hero3DTarget.clone(),
          startPos: CAMERA_PRESETS.introStartPos.clone(),
          startTarget: CAMERA_PRESETS.introStartTarget.clone(),
          startTime: performance.now(),
          duration: 2400,
        };
        window.setTimeout(() => setHudRevealed(true), 360);
      } else {
        setHudRevealed(true);
      }
    }

    setSceneReady(true);
    setLoadingVeilVisible(false);

    // Pointer Interaction (Hover & Click Raycasting)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointerNdc = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickTargets = () => {
      const markerObjs: THREE.Object3D[] = showMarkersRef.current
        ? [
            ...assets.markerInteractiveMeshes,
            ...assets.markerHandles.map((m) => m.labelSprite),
          ]
        : [];
      return { markerObjs, zoneObjs: assets.zoneInteractiveMeshes };
    };

    const onPointerMove = (ev: PointerEvent) => {
      updatePointerNdc(ev);
      raycaster.setFromCamera(pointerNdc, camera);
      const { markerObjs, zoneObjs } = pickTargets();

      const mHits = markerObjs.length > 0 ? raycaster.intersectObjects(markerObjs, false) : [];
      if (mHits.length > 0) {
        hoveredMarkerIdRef.current = (mHits[0].object.userData.markerId as string) || null;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }
      hoveredMarkerIdRef.current = null;

      if (showHeatmapRef.current && zoneObjs.length > 0) {
        const zHits = raycaster.intersectObjects(zoneObjs, false);
        renderer.domElement.style.cursor = zHits.length > 0 ? 'pointer' : 'grab';
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (moved > 6) return; // User orbited/dragged, not a click

      updatePointerNdc(ev);
      raycaster.setFromCamera(pointerNdc, camera);
      const { markerObjs, zoneObjs } = pickTargets();

      const mHits = markerObjs.length > 0 ? raycaster.intersectObjects(markerObjs, false) : [];
      if (mHits.length > 0) {
        const markerId = mHits[0].object.userData.markerId as string | undefined;
        const found = snapshotRef.current.markers.find((m) => m.id === markerId);
        if (found) {
          focusMarker(found);
          return;
        }
      }

      const zHits = raycaster.intersectObjects(zoneObjs, false);
      if (zHits.length > 0) {
        const areaId = zHits[0].object.userData.areaId as string | undefined;
        const found = snapshotRef.current.zones.find((z) => z.area_id === areaId);
        if (found) {
          focusZone(found);
          return;
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp responsive canvas sizing
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 320);
      const h = Math.max(Math.floor(entry.contentRect.height), 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    // Software WebGL frame pacer (avoids stalling main thread on SwiftShader/headless)
    const glCtx = renderer.getContext();
    let disposed = false;
    let rafId = 0;
    let lastDistSample = 0;
    let lastTime = performance.now();
    const startClock = lastTime;
    const projVec = new THREE.Vector3();

    const afterDraw = (cb: () => void) => {
      if (!softwareGl) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      const gl2 = glCtx as WebGL2RenderingContext;
      if (typeof gl2.fenceSync === 'function') {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl2.deleteSync(sync);
            return;
          }
          const res = sync
            ? gl2.clientWaitSync(sync, 0, 0)
            : gl2.ALREADY_SIGNALED;
          if (res === gl2.ALREADY_SIGNALED || res === gl2.CONDITION_SATISFIED || res === gl2.WAIT_FAILED) {
            if (sync) gl2.deleteSync(sync);
            window.setTimeout(cb, 16);
          } else {
            window.setTimeout(poll, 24);
          }
        };
        window.setTimeout(poll, 16);
      } else {
        window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = (now - startClock) / 1000;

      // 1. One-time cinematic intro or fly-to camera transition
      const goal = cameraGoalRef.current;
      if (goal) {
        const t = Math.min(1, (now - goal.startTime) / goal.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(goal.startPos, goal.pos, eased);
        controls.target.lerpVectors(goal.startTarget, goal.target, eased);
        if (t >= 1) cameraGoalRef.current = null;
      }
      controls.update();

      // Update live distance readout throttled to ~5Hz
      if (now - lastDistSample > 200) {
        lastDistSample = now;
        const d = Math.round(camera.position.distanceTo(controls.target));
        setCameraDist((prev) => (prev === d ? prev : d));
      }

      // 2. Living City Motion (Stars Twinkle, Cars/Buses/Vans, Namma Metro, Glowing Zones, Floating Pins)
      if (!reducedMotionRef.current) {
        if (isDarkRef.current) {
          assets.starMat.opacity = 0.78 + Math.sin(elapsed * 2.1) * 0.16;
        }

        // Moving road & elevated flyover traffic
        for (const vh of assets.vehicleHandles) {
          if (vh.axis === 'x') {
            vh.group.position.x += vh.direction * vh.speed * dt;
            if (vh.direction === 1 && vh.group.position.x > vh.maxBound) {
              vh.group.position.x = vh.minBound;
            } else if (vh.direction === -1 && vh.group.position.x < vh.minBound) {
              vh.group.position.x = vh.maxBound;
            }
            if (vh.yFn) vh.group.position.y = vh.yFn(vh.group.position.x);
          } else {
            vh.group.position.z += vh.direction * vh.speed * dt;
            if (vh.direction === 1 && vh.group.position.z > vh.maxBound) {
              vh.group.position.z = vh.minBound;
            } else if (vh.direction === -1 && vh.group.position.z < vh.minBound) {
              vh.group.position.z = vh.maxBound;
            }
            if (vh.yFn) vh.group.position.y = vh.yFn(vh.group.position.z);
          }
        }

        // White & Purple Namma Metro trains gliding along elevated viaduct
        for (const mh of assets.metroHandles) {
          mh.group.position.x += mh.direction * mh.speed * dt;
          if (mh.direction === 1 && mh.group.position.x > mh.maxX) {
            mh.group.position.x = mh.minX;
          } else if (mh.direction === -1 && mh.group.position.x < mh.minX) {
            mh.group.position.x = mh.maxX;
          }
        }

        // Subtle breathing RED/YELLOW/GREEN neighborhood glow overlays
        if (showHeatmapRef.current) {
          for (const zh of assets.zoneHandles) {
            const sel = selectedZoneIdRef.current === zh.areaId;
            const pulse = Math.sin(elapsed * 1.9 + zh.phase);
            zh.fillMat.opacity = (sel ? 0.32 : 0.2) + pulse * 0.04;
            zh.glowBorderMat.opacity = (sel ? 0.56 : 0.34) + pulse * 0.1;
          }
        }
      }

      // 3. Orient & pulse 3D teardrop markers
      const activeMarkerId = selectedMarkerRef.current?.id || null;
      const hoverMarkerId = hoveredMarkerIdRef.current;
      for (const mh of assets.markerHandles) {
        const isSel = activeMarkerId === mh.marker.id;
        const isHover = hoverMarkerId === mh.marker.id;
        const bob = reducedMotionRef.current ? 0 : Math.sin(elapsed * 2.4 + mh.phase) * 0.38;

        mh.pinHead.position.y = mh.baseY + bob;
        mh.pinHead.lookAt(camera.position.x, mh.pinHead.position.y, camera.position.z);

        const targetScale = isSel ? 1.28 : isHover ? 1.15 : 1.0;
        mh.pinHead.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.18);

        mh.labelSprite.position.y = mh.baseY + 2.48 + bob;
        const spriteW = isSel ? 7.4 : isHover ? 7.0 : 6.2;
        const spriteH = spriteW * 0.3;
        mh.labelSprite.scale.set(spriteW, spriteH, 1);

        if (!reducedMotionRef.current) {
          const ringCycle = (elapsed * 0.9 + mh.phase * 0.3) % 1;
          const innerScale = 0.88 + Math.sin(elapsed * 2.6 + mh.phase) * 0.14;
          mh.pulseRingInner.scale.set(innerScale, innerScale, 1);
          const outerScale = 0.95 + ringCycle * 1.35;
          mh.pulseRingOuter.scale.set(outerScale, outerScale, 1);
          const outerMat = mh.pulseRingOuter.material as THREE.MeshBasicMaterial;
          outerMat.opacity = (1 - ringCycle) * 0.58;
        }
      }

      renderer.render(scene, camera);

      // 4. 3D-Projected Floating Popup Tracking Selected Marker (zero React re-renders!)
      const popupEl = popupRef.current;
      const selId = selectedMarkerRef.current?.id;
      if (popupEl && selId) {
        const anchor = assets.getMarkerWorldAnchor(selId);
        if (anchor) {
          projVec.copy(anchor).project(camera);
          const cw = container.clientWidth;
          const ch = container.clientHeight;
          if (projVec.z > 1 || projVec.z < -1) {
            popupEl.style.opacity = '0';
            popupEl.style.pointerEvents = 'none';
          } else {
            const rawX = (projVec.x * 0.5 + 0.5) * cw;
            const rawY = (-projVec.y * 0.5 + 0.5) * ch;
            const pw = popupEl.offsetWidth || 320;
            const ph = popupEl.offsetHeight || 250;
            const minLeft = window.innerWidth >= 1024 ? 290 : 12;
            const maxLeft = Math.max(minLeft, cw - pw - 14);
            const clampedX = Math.min(maxLeft, Math.max(minLeft, rawX - pw / 2));
            const clampedY = Math.min(Math.max(82, ch - ph - 88), Math.max(82, rawY - ph - 20));
            popupEl.style.opacity = '1';
            popupEl.style.pointerEvents = 'auto';
            popupEl.style.transform = `translate3d(${Math.round(clampedX)}px, ${Math.round(clampedY)}px, 0)`;
          }
        }
      }

      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      assets.dispose();
      envTarget.dispose();
      renderer.dispose();
      assetsRef.current = null;
      rendererRef.current = null;
      sceneRef.current = null;
      hemiRef.current = null;
      sunLightRef.current = null;
      rimLightRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, [applySceneLighting, focusMarker, focusZone]);

  const openMarkerDossier = (marker: CityHeatmapMarker) => {
    if (marker.is_sample && marker.id.startsWith('JC-SAMPLE-')) {
      navigate(`/explore?q=${encodeURIComponent(marker.area_name)}`);
    } else {
      onSelectReportRef.current(marker.id);
    }
  };

  const panelGlass = isSoftwareGl
    ? 'bg-[#0c1a30]/94 border border-sky-300/25 shadow-2xl'
    : 'bg-[#0c1a30]/86 backdrop-blur-md border border-sky-200/25 shadow-[0_18px_46px_rgba(15,23,42,0.42)]';

  return (
    <section
      aria-label="Interactive Clear-Weather 3D Bengaluru Smart City & Civic Issue Heatmap"
      className={`relative w-full h-[calc(100vh-4rem)] min-h-[640px] max-h-[940px] overflow-hidden border-y transition-colors ${
        isDark ? 'bg-[#061126] border-slate-800' : 'bg-[#b8e1ff] border-slate-200'
      }`}
    >
      {/* Real-Time Sunny Three.js 3D Bengaluru City Canvas */}
      {!webglError ? (
        <div
          ref={mountRef}
          data-testid="civic-3d-canvas-host"
          className="absolute inset-0 w-full h-full"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-sky-200 to-slate-100 p-6">
          <div className="max-w-lg w-full text-center space-y-4 border border-slate-200 rounded-2xl p-6 bg-white/95 shadow-2xl">
            <ShieldAlert className="w-9 h-9 text-sky-600 mx-auto" />
            <h2 className="font-display text-xl font-bold text-slate-900">
              3D City View Paused — Live Summary Available
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              WebGL hardware rendering is unavailable in this browser session. All {snapshot.summary.totalComplaints} tracked civic records and neighborhood statuses remain accessible.
            </p>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              {snapshot.zones.slice(0, 6).map((z) => (
                <Link
                  key={z.area_id}
                  to={`/explore?q=${encodeURIComponent(z.area_name)}`}
                  className="p-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-sky-400 transition-colors"
                >
                  <p className="text-[11px] font-semibold text-slate-900 truncate">{z.area_name}</p>
                  <p className="text-[10px] tabular-nums" style={{ color: getZoneColorHex(z.zone) }}>
                    {z.zone} · {z.pending} pending
                  </p>
                </Link>
              ))}
            </div>
            <button
              type="button"
              onClick={onEnterHome}
              className="px-5 py-2.5 rounded-lg bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-semibold transition-colors"
            >
              Back to Home Overview
            </button>
          </div>
        </div>
      )}

      {/* Adaptive Horizon Top Scrim for sharp headline & KPI contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-36 z-[6] transition-opacity"
        style={{
          background: isDark
            ? 'linear-gradient(to bottom, rgba(6,17,38,0.82) 0%, rgba(6,17,38,0.36) 55%, rgba(6,17,38,0) 100%)'
            : 'linear-gradient(to bottom, rgba(219,240,255,0.84) 0%, rgba(219,240,255,0.36) 55%, rgba(219,240,255,0) 100%)',
        }}
      />

      {/* Cinematic Sunny Loading Veil */}
      {loadingVeilVisible && !webglError && (
        <div
          className={`absolute inset-0 z-30 flex items-center justify-center bg-gradient-to-b from-sky-200 via-sky-100 to-white transition-opacity duration-500 ${
            sceneReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="text-center space-y-3 px-6">
            <div className="w-12 h-12 rounded-2xl border border-sky-400/50 bg-white/90 flex items-center justify-center mx-auto shadow-lg">
              <Building2 className="w-6 h-6 text-[#0ea5e9]" />
            </div>
            <p className="font-display text-base font-bold text-[#0f172a]">
              Building 3D Sunny Bengaluru Digital Twin
            </p>
            <p className="text-xs text-slate-600">
              Loading skyline, Namma Metro, moving traffic &amp; live civic heatmap
            </p>
            <div className="w-48 h-1.5 rounded-full bg-sky-200 overflow-hidden mx-auto">
              <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#0ea5e9] to-[#10b981] animate-pulse" />
            </div>
          </div>
        </div>
      )}

      {/* 3D-Projected Marker-Following Floating Issue Popup */}
      {selectedMarker && (
        <div
          ref={popupRef}
          data-testid="marker-inspector-card"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            zIndex: 28,
            opacity: 0,
            willChange: 'transform',
          }}
          className={`max-w-[332px] w-[calc(100vw-2rem)] sm:w-[332px] rounded-2xl p-3.5 text-white space-y-2.5 border border-sky-400/60 ${
            isSoftwareGl
              ? 'bg-[#0b182e]/96 shadow-2xl'
              : 'bg-[#0b182e]/92 backdrop-blur-lg shadow-[0_24px_60px_rgba(15,23,42,0.55)]'
          }`}
        >
          <div className="flex gap-3 items-start">
            <ResilientImage
              src={selectedMarker.image_url}
              alt={selectedMarker.title}
              className="w-20 h-20 object-cover rounded-xl border border-white/15 shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white leading-tight">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: getMarkerColorHex(selectedMarker) }}
                  />
                  <span className="truncate">{ISSUE_TYPE_LABELS[selectedMarker.issue_type]}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMarker(null)}
                  aria-label="Close issue marker popup"
                  className="p-0.5 rounded hover:bg-white/10 text-slate-300 hover:text-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] font-mono text-sky-300">#{selectedMarker.id}</p>
              <p className="text-[11px] text-slate-200 flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-sky-300 shrink-0" />
                <span className="truncate">{selectedMarker.area_name}</span>
              </p>
              <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px]">
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  <span>{new Date(selectedMarker.created_at).toLocaleDateString()}</span>
                </span>
                <span
                  className="px-2 py-0.5 rounded-full font-bold text-white whitespace-nowrap"
                  style={{ backgroundColor: getMarkerColorHex(selectedMarker) }}
                >
                  {selectedMarker.status}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-0.5">
            <h3 className="font-display text-sm font-bold text-white leading-snug line-clamp-1">
              {selectedMarker.title}
            </h3>
            <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
              {selectedMarker.description}
            </p>
          </div>

          <div className="bg-sky-500/12 border border-sky-400/25 rounded-xl px-2.5 py-1.5 text-[10px] text-slate-200 space-y-0.5">
            <p className="font-bold text-sky-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>
                Priority {selectedMarker.priority_score}/100 · {getSeverityLabel(selectedMarker.priority_score, selectedMarker.status)}
              </span>
            </p>
            <p className="leading-snug text-slate-300 line-clamp-2">{selectedMarker.ai_summary}</p>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <span className="text-[10px] text-slate-400 font-mono tabular-nums">
              {selectedMarker.latitude.toFixed(4)}° N, {selectedMarker.longitude.toFixed(4)}° E
            </span>
            <button
              type="button"
              onClick={() => openMarkerDossier(selectedMarker)}
              className="px-3.5 py-1.5 rounded-full bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-[11px] font-bold transition-colors whitespace-nowrap shadow-md"
            >
              {selectedMarker.is_sample && selectedMarker.id.startsWith('JC-SAMPLE-')
                ? 'Area Reports →'
                : 'View Details →'}
            </button>
          </div>
          {/* Bottom pointer triangle */}
          <div
            aria-hidden="true"
            className="w-3 h-3 bg-[#0b182e]/95 border-r border-b border-sky-400/60 rotate-45 absolute -bottom-1.5 left-1/2 -translate-x-1/2"
          />
        </div>
      )}

      {/* Floating Glassmorphism HUD Layer */}
      <div className="pointer-events-none absolute inset-0 z-20 p-3 sm:p-4 lg:px-6 flex flex-col justify-between gap-2.5">
        {/* TOP ROW: Headline (Left) + 5 Animated KPI Cards (Right) */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: -12 }}
          animate={hudRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col xl:flex-row xl:items-center justify-between gap-3"
        >
          <div className="pointer-events-auto flex flex-wrap items-center gap-3">
            <div
              className={`hidden sm:flex w-11 h-11 rounded-xl border shadow-sm items-center justify-center shrink-0 transition-colors ${
                isDark
                  ? 'bg-[#0c1a30]/90 border-sky-400/35 text-sky-300'
                  : 'bg-white/90 border-sky-200 text-[#0ea5e9]'
              }`}
            >
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2
                className={`font-display text-xl sm:text-2xl font-extrabold tracking-tight leading-tight transition-colors ${
                  isDark ? 'text-white' : 'text-[#0f172a]'
                }`}
              >
                Smart City,{' '}
                <span className={isDark ? 'text-sky-300' : 'text-[#0284c7]'}>
                  Stronger Community
                </span>
              </h2>
              <div
                className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-medium transition-colors ${
                  isDark ? 'text-slate-200' : 'text-slate-700'
                }`}
              >
                <span>
                  {isDark ? 'Clear Night View · All City Lighting On' : 'Clear Day View · Together for a Better City'}
                </span>
                <button
                  type="button"
                  onClick={onEnterHome}
                  className={`inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline ${
                    isDark ? 'text-sky-300 hover:text-sky-200' : 'text-[#0284c7] hover:text-[#0369a1]'
                  }`}
                >
                  <ArrowUp className="w-3 h-3" />
                  <span>Back to Home Overview</span>
                </button>
                {user ? (
                  <Link
                    to="/dashboard"
                    className={`font-semibold hover:underline ${
                      isDark ? 'text-emerald-300 hover:text-emerald-200' : 'text-emerald-700 hover:text-emerald-800'
                    }`}
                  >
                    My Dashboard
                  </Link>
                ) : (
                  <Link
                    to="/register"
                    className={`inline-flex items-center gap-1 font-semibold hover:underline ${
                      isDark ? 'text-white hover:text-sky-300' : 'text-slate-800 hover:text-[#0284c7]'
                    }`}
                  >
                    <UserPlus className="w-3 h-3 text-[#10b981]" />
                    <span>Create Account</span>
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* 5 Live Animated KPI Cards */}
          <div className="pointer-events-auto grid grid-cols-5 gap-1.5 sm:gap-2">
            {[
              { label: 'TOTAL', value: animTotal, textCls: 'text-white', iconBg: 'bg-sky-500/25 text-sky-300', icon: FileText },
              { label: 'PENDING', value: animPending, textCls: 'text-amber-300', iconBg: 'bg-amber-500/25 text-amber-300', icon: Hourglass },
              { label: 'RESOLVED', value: animResolved, textCls: 'text-emerald-300', iconBg: 'bg-emerald-500/25 text-emerald-300', icon: CheckCircle2 },
              { label: 'RED ZONES', value: animRedZones, textCls: 'text-rose-400', iconBg: 'bg-rose-500/25 text-rose-300', icon: AlertTriangle },
              { label: 'CITY HEALTH', value: `${animHealth}%`, textCls: 'text-sky-300', iconBg: 'bg-sky-500/25 text-sky-300', icon: HeartPulse },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className={`${panelGlass} rounded-2xl px-2 py-2 sm:px-3.5 sm:py-2.5 flex items-center gap-2 sm:gap-2.5 min-w-0`}
                >
                  <span className={`hidden sm:flex w-8 h-8 rounded-full items-center justify-center shrink-0 ${kpi.iconBg}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="text-[9px] sm:text-[10px] font-bold tracking-wide text-slate-300 truncate">
                      {kpi.label}
                    </p>
                    <p className={`font-display text-sm sm:text-xl font-extrabold tabular-nums ${kpi.textCls}`}>
                      {kpi.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {syncErrorMsg && (
          <div className="pointer-events-auto self-end text-[11px] font-medium px-3 py-1 rounded-lg bg-amber-950/88 text-amber-200 border border-amber-500/40">
            {syncErrorMsg}
          </div>
        )}

        {/* MIDDLE ROW: Collapsible CITY EXPLORER (Left) + Zone Breakdown Card (Right) */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, x: -16 }}
          animate={hudRevealed ? { opacity: 1, x: 0 } : { opacity: 0, x: -16 }}
          transition={{ duration: 0.48, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 min-h-0 flex items-start justify-between gap-3 py-0.5"
        >
          {/* Left City Explorer Sidebar */}
          <div className="pointer-events-auto flex flex-col items-start gap-2 max-h-full">
            {!sidebarOpen ? (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl ${panelGlass} text-xs font-semibold text-white hover:border-sky-400 transition-colors`}
              >
                <Layers className="w-3.5 h-3.5 text-sky-300" />
                <span>City Explorer</span>
              </button>
            ) : (
              <aside
                aria-label="City Explorer Sidebar"
                className={`w-60 sm:w-[272px] max-h-full overflow-y-auto ${panelGlass} rounded-2xl p-3.5 text-white space-y-3`}
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-sky-300" />
                    <span className="text-xs font-extrabold tracking-wide text-white">
                      CITY EXPLORER
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="Collapse city explorer"
                    className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 3 Mode Tabs */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/10">
                  {(
                    [
                      { id: 'overview', label: 'Overview', icon: Building2 },
                      { id: 'heatmap', label: 'Heatmap', icon: Flame },
                      { id: 'issues', label: 'Issues', icon: Activity },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = activeNav === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveNav(item.id);
                          if (item.id === 'heatmap') setShowHeatmap(true);
                          if (item.id === 'overview') resetCityView();
                        }}
                        className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-[10px] font-bold transition-colors ${
                          active
                            ? 'bg-[#0ea5e9] text-white shadow-sm'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon className="w-3 h-3 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Neighborhood Search */}
                <form onSubmit={handleSearchSubmit} className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search neighborhood..."
                    aria-label="Search neighborhood area"
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.07] border border-white/12 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400 transition-colors"
                  />
                  {matchingZones.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-[#0c1a30]/98 border border-white/20 rounded-xl overflow-hidden shadow-2xl z-40">
                      {matchingZones.map((mz) => (
                        <button
                          key={mz.area_id}
                          type="button"
                          onClick={() => {
                            focusZone(mz);
                            setSearchQuery('');
                          }}
                          className="w-full px-3 py-2 text-left text-xs text-white hover:bg-white/10 flex items-center justify-between gap-2"
                        >
                          <span className="truncate font-medium">{mz.area_name}</span>
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                            style={{ backgroundColor: getZoneColorHex(mz.zone) }}
                          >
                            {mz.zone}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </form>

                {activeNav === 'issues' ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400">
                      <span>MAPPED ISSUES ({sortedMarkers.length})</span>
                      {isSyncing && <span className="text-sky-300">Syncing...</span>}
                    </div>
                    {sortedMarkers.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">
                        No issues match the current filters.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
                        {sortedMarkers.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => focusMarker(m)}
                            className={`w-full text-left p-2 rounded-xl border transition-colors ${
                              selectedMarker?.id === m.id
                                ? 'bg-sky-500/20 border-sky-400'
                                : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.1]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 text-[10px]">
                              <span className="font-semibold text-white truncate">
                                {getShortCategoryLabel(m)} · {m.area_name}
                              </span>
                              <span
                                className="font-mono font-bold tabular-nums shrink-0"
                                style={{ color: getMarkerColorHex(m) }}
                              >
                                P{m.priority_score}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300 line-clamp-1 mt-0.5">
                              {m.title}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold tracking-wider text-slate-300">
                      CITY NEIGHBORHOODS ({snapshot.zones.length})
                    </p>
                    <div className="space-y-1">
                      {snapshot.zones.map((z) => {
                        const isSelected = selectedZoneId === z.area_id;
                        const zHex = getZoneColorHex(z.zone);
                        return (
                          <button
                            key={z.area_id}
                            type="button"
                            onClick={() => focusZone(z)}
                            className={`w-full px-2.5 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 border transition-colors ${
                              isSelected
                                ? 'bg-sky-500/25 border-sky-400 text-white shadow-[0_0_16px_rgba(14,165,233,0.3)]'
                                : 'bg-white/[0.04] border-white/[0.08] text-slate-100 hover:bg-white/[0.1]'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: zHex }}
                              />
                              <span className="truncate font-semibold">{z.area_name}</span>
                            </span>
                            <span className="font-display font-bold tabular-nums text-white shrink-0">
                              {z.pending}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Issue Category Filters */}
                <div className="space-y-1.5 border-t border-white/10 pt-2.5">
                  <p className="text-[10px] font-bold tracking-wider text-slate-300">
                    ISSUE LAYERS
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {CATEGORY_OPTIONS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryFilter(cat.id)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition-colors whitespace-nowrap ${
                          categoryFilter === cat.id
                            ? 'bg-[#0ea5e9] text-white'
                            : 'bg-white/[0.07] text-slate-200 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>
              </aside>
            )}
          </div>

          {/* Right Zone Breakdown Card (when a zone is selected without an active pin popup) */}
          {!selectedMarker && selectedZone && (
            <motion.div
              key={selectedZone.area_id}
              data-testid="zone-inspector-card"
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto max-w-xs sm:max-w-[320px] w-full max-h-full overflow-y-auto ${panelGlass} rounded-2xl p-3.5 text-white space-y-2.5`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] text-sky-300 font-semibold">Zone Heatmap Breakdown</p>
                  <h3 className="font-display text-base font-bold leading-tight">
                    {selectedZone.area_name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedZoneId(null)}
                  aria-label="Close zone panel"
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: getZoneColorHex(selectedZone.zone) }}
                  />
                  <span>Zone {selectedZone.zone}</span>
                </span>
                <span className="text-[10px] text-slate-300">
                  {selectedZone.data_source === 'live_database' ? 'Live DB + Sample' : 'Sample Data'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {[
                  { label: 'Total', val: selectedZone.total_complaints, cls: 'text-white' },
                  { label: 'Health Score', val: `${selectedZone.health_score}%`, cls: 'text-sky-300' },
                  { label: 'Potholes', val: selectedZone.potholes, cls: 'text-slate-100' },
                  { label: 'Garbage', val: selectedZone.garbage, cls: 'text-slate-100' },
                  { label: 'Streetlights', val: selectedZone.streetlights, cls: 'text-slate-100' },
                  { label: 'Road / Other', val: selectedZone.road_damage + selectedZone.other_issues, cls: 'text-slate-100' },
                  { label: 'Resolved', val: selectedZone.resolved, cls: 'text-emerald-300' },
                  { label: 'Pending', val: selectedZone.pending, cls: 'text-amber-300' },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="bg-white/[0.06] border border-white/10 rounded-xl px-2.5 py-1.5 flex justify-between items-center"
                  >
                    <span className="text-slate-300 text-[11px]">{row.label}</span>
                    <span className={`font-bold tabular-nums ${row.cls}`}>{row.val}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px]">
                <span className="text-slate-300 text-[10px]">Click any pin for photo &amp; triage</span>
                <Link
                  to={`/explore?q=${encodeURIComponent(selectedZone.area_name)}`}
                  className="font-bold text-sky-300 hover:underline whitespace-nowrap"
                >
                  Open Feed →
                </Link>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* BOTTOM ROW: Bengaluru Badge (Left) + Control Pill Toolbar (Center) + Zoom Stack (Right) */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          animate={hudRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={{ duration: 0.48, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-end justify-between gap-2"
        >
          <button
            type="button"
            onClick={resetCityView}
            className={`pointer-events-auto hidden md:flex items-center gap-2.5 ${panelGlass} hover:border-sky-400 rounded-2xl px-3.5 py-2 text-left text-white transition-colors shrink-0`}
          >
            <span className="w-8 h-8 rounded-full bg-sky-500/25 border border-sky-400/50 flex items-center justify-center text-sky-300 shrink-0">
              <MapPin className="w-4 h-4" />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-sm font-bold text-white">Bengaluru</span>
              <span className="block text-[10px] text-slate-300">Smarter, Cleaner City</span>
            </span>
          </button>

          {/* Bottom-center Toolbar */}
          <div className="flex-1 flex justify-center min-w-0">
            {dockCollapsed ? (
              <button
                type="button"
                onClick={() => setDockCollapsed(false)}
                className={`pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full ${panelGlass} text-xs font-semibold text-white hover:border-sky-400 transition-colors whitespace-nowrap`}
              >
                <Eye className="w-3.5 h-3.5 text-sky-300" />
                <span>Show Map Controls</span>
              </button>
            ) : (
              <div className={`pointer-events-auto ${panelGlass} rounded-full px-3 py-1.5 text-white flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 max-w-[92vw]`}>
                <div className="flex items-center gap-1 pr-2 border-r border-white/15 overflow-x-auto">
                  {TIME_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTimeFilter(t.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        timeFilter === t.id
                          ? 'bg-[#0ea5e9] text-white'
                          : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={resetCityView}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold text-slate-100 hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset City View</span>
                </button>

                <button
                  type="button"
                  onClick={toggle3DView}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    is3DView
                      ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                      : 'text-slate-200 hover:bg-white/10 border border-transparent'
                  }`}
                >
                  <Box className="w-3 h-3" />
                  <span>{is3DView ? '3D View' : '2D View'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowHeatmap((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    showHeatmap
                      ? 'bg-[#10b981] text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  <span>Heatmap</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowMarkers((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    showMarkers
                      ? 'bg-white/15 text-white'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  <span>Markers</span>
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  data-testid="scene-theme-toggle-btn"
                  aria-label={isDark ? 'Switch to clear day lighting' : 'Switch to night lighting with all city lights on'}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isDark
                      ? 'bg-amber-400/20 text-amber-200 border border-amber-300/50 hover:bg-amber-400/30'
                      : 'bg-white/15 text-sky-100 border border-white/20 hover:bg-white/25'
                  }`}
                >
                  {isDark ? <Sun className="w-3 h-3 text-amber-300" /> : <Moon className="w-3 h-3 text-sky-200" />}
                  <span>{isDark ? 'Light Day' : 'Night Lights'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDockCollapsed(true)}
                  aria-label="Hide map controls"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] text-slate-300 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  <EyeOff className="w-3 h-3" />
                  <span>Hide</span>
                </button>
              </div>
            )}
          </div>

          {/* Bottom-right Zoom & Recenter Stack */}
          <div className={`pointer-events-auto flex flex-col items-center ${panelGlass} rounded-2xl p-1 text-white shrink-0`}>
            <button
              type="button"
              onClick={() => handleZoom(0.76)}
              aria-label="Zoom in"
              title="Zoom in"
              className="p-2 rounded-xl hover:bg-white/12 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(1.32)}
              aria-label="Zoom out"
              title="Zoom out"
              className="p-2 rounded-xl hover:bg-white/12 transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-5 h-px bg-white/15 my-0.5" />
            <button
              type="button"
              onClick={resetCityView}
              aria-label="Recenter on Bengaluru"
              title="Recenter on Bengaluru"
              className="p-2 rounded-xl hover:bg-white/12 text-sky-300 transition-colors"
            >
              <Crosshair className="w-4 h-4" />
            </button>
            <span className="text-[9px] font-mono text-slate-300 pb-1 tabular-nums">
              {cameraDist}m
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
