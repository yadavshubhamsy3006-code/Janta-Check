import type { CityHeatmapMarker, CityZoneColor, CityZoneHeatmap } from '../types/civic';

export interface ZonePolygonFeature {
  type: 'Feature';
  properties: {
    area_id: string;
    area_name: string;
    zone: CityZoneColor;
    colorHex: string;
    pending: number;
    resolved: number;
    total_complaints: number;
    health_score: number;
    data_source: string;
  };
  geometry: {
    type: 'Polygon';
    coordinates: number[][][];
  };
}

export interface ZoneLabelFeature {
  type: 'Feature';
  properties: {
    area_id: string;
    area_name: string;
    zone: CityZoneColor;
    colorHex: string;
    pending: number;
    health_score: number;
    labelText: string;
  };
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
}

export interface MarkerPointFeature {
  type: 'Feature';
  properties: {
    id: string;
    area_id: string;
    area_name: string;
    issue_type: CityHeatmapMarker['issue_type'];
    shortLabel: string;
    title: string;
    status: string;
    priority_score: number;
    is_resolved: number;
    is_sample: number;
    weight: number;
    colorHex: string;
  };
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
}

export interface CorridorLineFeature {
  type: 'Feature';
  properties: {
    id: string;
    color: string;
  };
  geometry: {
    type: 'LineString';
    coordinates: Array<[number, number]>;
  };
}

export const FREE_3D_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

export const BENGALURU_CAMERA = {
  introStart: {
    center: [77.624, 12.926] as [number, number],
    zoom: 10.6,
    pitch: 24,
    bearing: -24,
  },
  heroDefault: {
    center: [77.646, 12.936] as [number, number],
    zoom: 11.8,
    pitch: 58,
    bearing: -14,
  },
  topDown2D: {
    center: [77.646, 12.936] as [number, number],
    zoom: 11.4,
    pitch: 0,
    bearing: 0,
  },
};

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

export function getSeverityLabel(priorityScore: number, status: string): string {
  if (status === 'Closed' || status === 'Resolved') return 'Resolved';
  if (priorityScore >= 82) return 'Critical';
  if (priorityScore >= 70) return 'High';
  if (priorityScore >= 45) return 'Moderate';
  return 'Low';
}

export function getPinCalloutSubtext(marker: CityHeatmapMarker): string {
  if (marker.status === 'Closed' || marker.status === 'Resolved') return 'Healthy · Closed';
  if (marker.status === 'Resolved - Awaiting Verification') return 'Awaiting Check';
  if (marker.priority_score >= 70) return 'High Severity';
  return `P${marker.priority_score} · ${marker.status}`;
}

/**
 * Generates smooth rounded-polygon footprints around each real neighborhood coordinate.
 */
function createNeighborhoodPolygon(
  lon: number,
  lat: number,
  radiusKmLon: number,
  radiusKmLat: number,
  seedOffset: number
): number[][][] {
  const kmPerDegLat = 110.574;
  const kmPerDegLon = 111.32 * Math.cos((lat * Math.PI) / 180);
  const vertices = 12;
  const ring: number[][] = [];

  for (let i = 0; i < vertices; i += 1) {
    const angle = (i / vertices) * Math.PI * 2;
    // Slight organic architectural variation so zones feel like real wards, not identical stamps
    const wobble = 0.88 + Math.sin(angle * 3 + seedOffset) * 0.1 + Math.cos(angle * 2 - seedOffset) * 0.06;
    const dx = Math.cos(angle) * (radiusKmLon * wobble) / kmPerDegLon;
    const dy = Math.sin(angle) * (radiusKmLat * wobble) / kmPerDegLat;
    ring.push([Number((lon + dx).toFixed(5)), Number((lat + dy).toFixed(5))]);
  }
  ring.push(ring[0]);
  return [ring];
}

export function buildZonePolygonFeatures(zones: CityZoneHeatmap[]): {
  type: 'FeatureCollection';
  features: ZonePolygonFeature[];
} {
  const features: ZonePolygonFeature[] = zones.map((z, idx) => {
    const radiusScale = Math.min(1.25, Math.max(0.88, 0.85 + Math.sqrt(Math.max(1, z.total_complaints)) * 0.025));
    const baseLonKm = 1.65 * radiusScale;
    const baseLatKm = 1.4 * radiusScale;
    return {
      type: 'Feature',
      properties: {
        area_id: z.area_id,
        area_name: z.area_name,
        zone: z.zone,
        colorHex: getZoneColorHex(z.zone),
        pending: z.pending,
        resolved: z.resolved,
        total_complaints: z.total_complaints,
        health_score: z.health_score,
        data_source: z.data_source,
      },
      geometry: {
        type: 'Polygon',
        coordinates: createNeighborhoodPolygon(z.longitude, z.latitude, baseLonKm, baseLatKm, idx * 1.37),
      },
    };
  });
  return { type: 'FeatureCollection', features };
}

export function buildZoneLabelFeatures(zones: CityZoneHeatmap[]): {
  type: 'FeatureCollection';
  features: ZoneLabelFeature[];
} {
  return {
    type: 'FeatureCollection',
    features: zones.map((z) => ({
      type: 'Feature',
      properties: {
        area_id: z.area_id,
        area_name: z.area_name,
        zone: z.zone,
        colorHex: getZoneColorHex(z.zone),
        pending: z.pending,
        health_score: z.health_score,
        labelText: `${z.area_name}\n${z.pending} pending · ${z.health_score}%`,
      },
      geometry: {
        type: 'Point',
        coordinates: [z.longitude, z.latitude],
      },
    })),
  };
}

/**
 * Computes jittered coordinates ONLY when multiple markers share nearly identical GPS coordinates
 * so every database record stays clickable while remaining anchored to its real location.
 */
export function resolveDisplayCoords(markers: CityHeatmapMarker[]): Map<string, [number, number]> {
  const result = new Map<string, [number, number]>();
  const buckets = new Map<string, CityHeatmapMarker[]>();

  markers.forEach((m) => {
    const key = `${m.latitude.toFixed(3)}:${m.longitude.toFixed(3)}`;
    const list = buckets.get(key) || [];
    list.push(m);
    buckets.set(key, list);
  });

  buckets.forEach((list) => {
    if (list.length === 1) {
      result.set(list[0].id, [list[0].longitude, list[0].latitude]);
      return;
    }
    list.forEach((m, idx) => {
      const angle = (idx / list.length) * Math.PI * 2;
      const spreadDeg = 0.0028;
      result.set(m.id, [
        m.longitude + Math.cos(angle) * spreadDeg,
        m.latitude + Math.sin(angle) * spreadDeg * 0.85,
      ]);
    });
  });

  return result;
}

export function buildMarkerGeoJSON(markers: CityHeatmapMarker[]): {
  type: 'FeatureCollection';
  features: MarkerPointFeature[];
} {
  const coordMap = resolveDisplayCoords(markers);
  return {
    type: 'FeatureCollection',
    features: markers.map((m) => {
      const [lng, lat] = coordMap.get(m.id) || [m.longitude, m.latitude];
      const isResolved = m.status === 'Closed' || m.status === 'Resolved';
      return {
        type: 'Feature',
        properties: {
          id: m.id,
          area_id: m.area_id,
          area_name: m.area_name,
          issue_type: m.issue_type,
          shortLabel: getShortCategoryLabel(m),
          title: m.title,
          status: m.status,
          priority_score: m.priority_score,
          is_resolved: isResolved ? 1 : 0,
          is_sample: m.is_sample ? 1 : 0,
          weight: isResolved ? 0.25 : Math.min(1, Math.max(0.35, m.priority_score / 92)),
          colorHex: getMarkerColorHex(m),
        },
        geometry: {
          type: 'Point',
          coordinates: [lng, lat],
        },
      };
    }),
  };
}

/**
 * Generates smooth curved arterial light-trail corridors connecting real neighborhood hubs.
 */
function buildArcLine(
  from: [number, number],
  to: [number, number],
  bend = 0.006,
  segments = 24
): Array<[number, number]> {
  const mx = (from[0] + to[0]) / 2;
  const my = (from[1] + to[1]) / 2;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;

  const coords: Array<[number, number]> = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const inv = 1 - t;
    coords.push([
      inv * inv * from[0] + 2 * inv * t * cx + t * t * to[0],
      inv * inv * from[1] + 2 * inv * t * cy + t * t * to[1],
    ]);
  }
  return coords;
}

export function buildCorridorFeatures(zones: CityZoneHeatmap[]): {
  type: 'FeatureCollection';
  features: CorridorLineFeature[];
} {
  if (zones.length < 2) return { type: 'FeatureCollection', features: [] };
  const byId = new Map(zones.map((z) => [z.area_id, z]));
  const pairs: Array<[string, string, number, string]> = [
    ['AREA004', 'AREA002', 0.008, '#38bdf8'],
    ['AREA002', 'AREA006', -0.011, '#22d3ee'],
    ['AREA004', 'AREA005', 0.007, '#34d399'],
    ['AREA005', 'AREA003', -0.007, '#fbbf24'],
    ['AREA003', 'AREA001', 0.012, '#f87171'],
    ['AREA003', 'AREA002', -0.006, '#38bdf8'],
    ['AREA006', 'AREA003', 0.01, '#22d3ee'],
  ];

  const features: CorridorLineFeature[] = [];
  pairs.forEach(([aId, bId, bend, color]) => {
    const a = byId.get(aId);
    const b = byId.get(bId);
    if (!a || !b) return;
    features.push({
      type: 'Feature',
      properties: { id: `${aId}-${bId}`, color },
      geometry: {
        type: 'LineString',
        coordinates: buildArcLine([a.longitude, a.latitude], [b.longitude, b.latitude], bend),
      },
    });
  });
  return { type: 'FeatureCollection', features };
}
