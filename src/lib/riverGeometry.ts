import type { Station } from "../data/types";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const OVERPASS_TIMEOUT_MS = 8000;
const MAX_RIVER_SNAP_METERS = 160;

export interface RiverGeometry {
  river: string;
  coordinates: [number, number][]; // [lat, lon] pairs
  source: "osm" | "cached" | "smoothed";
  hasGeometry: boolean;
}

export interface SnappedPoint {
  index: number;
  coordinate: [number, number];
  distanceMeters: number;
}

function distanceMeters(a: [number, number], b: [number, number]): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(h));
}

function nearestPointOnPath(
  path: [number, number][],
  point: [number, number],
): SnappedPoint {
  let best: SnappedPoint = { index: 0, coordinate: path[0], distanceMeters: Infinity };
  path.forEach((coord, idx) => {
    const d = distanceMeters(coord, point);
    if (d < best.distanceMeters) {
      best = { index: idx, coordinate: coord, distanceMeters: d };
    }
  });
  return best;
}

function bearing(start: [number, number], end: [number, number]): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const toDeg = (value: number) => (value * 180) / Math.PI;
  const lat1 = toRad(start[0]);
  const lat2 = toRad(end[0]);
  const dLon = toRad(end[1] - start[1]);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/**
 * Generate a smooth curved fallback path between two points using cubic
 * Bezier interpolation so the line follows a gentle curve instead of a
 * rigid straight segment when river geometry is unavailable.
 */
function smoothFallbackPath(
  start: [number, number],
  end: [number, number],
  segments = 12,
): [number, number][] {
  const mid: [number, number] = [
    (start[0] + end[0]) / 2,
    (start[1] + end[1]) / 2,
  ];

  // Offset the midpoint perpendicular to the straight line to create a curve.
  const b = bearing(start, end);
  const perpRad = ((b + 90) * Math.PI) / 180;
  const dist = distanceMeters(start, end);
  const offsetMeters = Math.min(dist * 0.15, 400);
  const offsetLat = (offsetMeters / 6371000) * (180 / Math.PI) * Math.cos(perpRad);
  const offsetLon =
    (offsetMeters / 6371000) * (180 / Math.PI) / Math.cos((start[0] * Math.PI) / 180);

  const ctrl: [number, number] = [mid[0] + offsetLat, mid[1] + offsetLon];

  const path: [number, number][] = [start];
  for (let i = 1; i <= segments; i += 1) {
    const t = i / segments;
    const x =
      (1 - t) ** 2 * start[0] + 2 * (1 - t) * t * ctrl[0] + t ** 2 * end[0];
    const y =
      (1 - t) ** 2 * start[1] + 2 * (1 - t) * t * ctrl[1] + t ** 2 * end[1];
    path.push([x, y]);
  }
  return path;
}

function fetchOverpassGeometry(river: string): Promise<[number, number][] | null> {
  // Nominatim-style bounding hints per river to keep the Overpass query small.
  const bounds: Record<string, string> = {
    Kematu: "6.19,124.82,6.23,124.87",
    Taplan: "6.44,124.87,6.50,124.99",
    Silway: "6.05,124.95,6.20,125.15",
  };
  const bbox = bounds[river];
  if (!bbox) return Promise.resolve(null);

  const query = `[out:json][timeout:25];
way["waterway"~"river|stream"](${bbox});
out geom;`;

  return new Promise((resolve) => {
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      resolve(null);
    }, OVERPASS_TIMEOUT_MS);

    fetch(OVERPASS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `data=${encodeURIComponent(query)}`,
    })
      .then((res) => res.json())
      .then((data: any) => {
        if (timedOut) return;
        clearTimeout(timer);
        const elements = data.elements ?? [];
        const ways = elements.filter((el: any) => el.type === "way" && el.geometry);
        if (ways.length === 0) {
          resolve(null);
          return;
        }
        // Concatenate all way geometries into one path.
        const coords: [number, number][] = [];
        ways.forEach((el: any) => {
          el.geometry.forEach((pt: any) => {
            coords.push([pt.lat, pt.lon]);
          });
        });
        resolve(coords.length > 0 ? coords : null);
      })
      .catch(() => {
        if (!timedOut) resolve(null);
      });
  });
}

export async function loadRiverGeometry(river: string): Promise<RiverGeometry> {
  // Try live Overpass API first.
  const overpassCoords = await fetchOverpassGeometry(river);
  if (overpassCoords && overpassCoords.length > 0) {
    return {
      river,
      coordinates: overpassCoords,
      source: "osm",
      hasGeometry: true,
    };
  }

  // Fallback to cached local GeoJSON file.
  try {
    const res = await fetch(`/data/rivers/${river}.geojson`);
    if (res.ok) {
      const geojson = await res.json();
      const feature = geojson.features?.[0];
      if (feature?.geometry?.type === "LineString") {
        const coords: [number, number][] = feature.geometry.coordinates.map(
          ([lon, lat]: number[]) => [lat, lon],
        );
        return {
          river,
          coordinates: coords,
          source: "cached",
          hasGeometry: coords.length > 0,
        };
      }
    }
  } catch {
    // ignore, continue to fallback
  }

  // No geometry at all.
  return { river, coordinates: [], source: "smoothed", hasGeometry: false };
}

/**
 * Snap a station coordinate to the nearest point on a river centerline.
 * Returns null if the station is too far from the river to snap reliably.
 */
export function snapStationToRiver(
  riverPath: [number, number][],
  station: Station,
): SnappedPoint | null {
  if (!station.latitude || !station.longitude) return null;
  const point: [number, number] = [station.latitude, station.longitude];
  const snapped = nearestPointOnPath(riverPath, point);
  if (snapped.distanceMeters > MAX_RIVER_SNAP_METERS) return null;
  return snapped;
}

/**
 * Return the river centerline slice between two stations in flow order
 * (start -> end). If river geometry is unavailable, returns a smooth
 * curved fallback path connecting the two exact station coordinates.
 */
export function riverSegmentBetween(
  riverPath: [number, number][],
  startStation: Station,
  endStation: Station,
): [number, number][] | null {
  if (!startStation.latitude || !startStation.longitude || !endStation.latitude || !endStation.longitude) {
    return null;
  }

  const startPoint: [number, number] = [startStation.latitude, startStation.longitude];
  const endPoint: [number, number] = [endStation.latitude, endStation.longitude];

  if (riverPath.length > 0) {
    const startSnapped = snapStationToRiver(riverPath, startStation);
    const endSnapped = snapStationToRiver(riverPath, endStation);

    if (startSnapped && endSnapped) {
      const slice =
        startSnapped.index <= endSnapped.index
          ? riverPath.slice(startSnapped.index, endSnapped.index + 1)
          : riverPath.slice(endSnapped.index, startSnapped.index + 1).reverse();
      // Ensure the path starts and ends at exact station coordinates.
      slice[0] = startPoint;
      slice[slice.length - 1] = endPoint;
      return slice;
    }
  }

  // Fallback: smooth curved path between exact station coordinates.
  return smoothFallbackPath(startPoint, endPoint);
}

export { distanceMeters, bearing };
