import type { Station } from "../data/types";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const OVERPASS_TIMEOUT_MS = 60000;
const MAX_RIVER_SNAP_METERS = 160;

export interface RiverGeometry {
  river: string;
  coordinates: [number, number][]; // [lat, lon] pairs, unsimplified OSM vertices
  source: "osm" | "cached" | "none";
  hasGeometry: boolean;
}

export interface SnappedStation {
  stationId: string;
  coordinate: [number, number]; // exact verified station coordinate
  snappedIndex: number; // index into river centerline
  snappedCoordinate: [number, number]; // nearest point on centerline
  distanceMeters: number;
}

export interface RiverSegment {
  startStationId: string;
  endStationId: string;
  path: [number, number][]; // exact OSM vertex sequence between stations
  source: "osm" | "cached" | "none";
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

function nearestPointIndex(
  path: [number, number][],
  point: [number, number],
): { index: number; distance: number } {
  let bestIndex = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < path.length; i += 1) {
    const d = distanceMeters(path[i], point);
    if (d < bestDistance) {
      bestDistance = d;
      bestIndex = i;
    }
  }
  return { index: bestIndex, distance: bestDistance };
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

function fetchOverpassGeometry(bbox: string): Promise<[number, number][] | null> {
  const query = `[out:json][timeout:60];way["waterway"~"river|stream"](${bbox});out geom;`;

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
        // Concatenate all way geometries into one continuous vertex sequence.
        // No simplification, no filtering - every OSM vertex is preserved.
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
  // Bounding boxes per river for Overpass API queries.
  const bboxes: Record<string, string> = {
    Kematu: "6.19,124.82,6.23,124.87",
    Taplan: "6.44,124.87,6.50,124.99",
    Silway: "6.05,124.95,6.20,125.15",
  };

  // Try live Overpass API first.
  const bbox = bboxes[river];
  if (bbox) {
    const overpassCoords = await fetchOverpassGeometry(bbox);
    if (overpassCoords && overpassCoords.length > 0) {
      return {
        river,
        coordinates: overpassCoords,
        source: "osm",
        hasGeometry: true,
      };
    }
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
    // ignore, continue to "none"
  }

  return { river, coordinates: [], source: "none", hasGeometry: false };
}

/**
 * Snap a monitoring station to the nearest point on the river centerline.
 * The station marker stays at its exact verified coordinates; only the
 * polyline path snaps to the river geometry.
 */
export function snapStationToRiver(
  riverPath: [number, number][],
  station: Station,
): SnappedStation | null {
  if (!station.latitude || !station.longitude) return null;
  const point: [number, number] = [station.latitude, station.longitude];
  const nearest = nearestPointIndex(riverPath, point);
  if (nearest.distance > MAX_RIVER_SNAP_METERS) return null;
  return {
    stationId: station.id,
    coordinate: point,
    snappedIndex: nearest.index,
    snappedCoordinate: riverPath[nearest.index],
    distanceMeters: nearest.distance,
  };
}

/**
 * Slice the river centerline between two stations in verified flow order.
 * Returns the exact OSM vertex sequence (no simplification, no Bezier curves).
 * Station coordinates are preserved at the start and end of the path.
 */
export function sliceRiverSegment(
  riverPath: [number, number][],
  startStation: Station,
  endStation: Station,
): RiverSegment | null {
  if (
    !startStation.latitude ||
    !startStation.longitude ||
    !endStation.latitude ||
    !endStation.longitude
  ) {
    return null;
  }

  const startPoint: [number, number] = [startStation.latitude, startStation.longitude];
  const endPoint: [number, number] = [endStation.latitude, endStation.longitude];

  const startSnapped = snapStationToRiver(riverPath, startStation);
  const endSnapped = snapStationToRiver(riverPath, endStation);

  if (!startSnapped || !endSnapped) return null;

  let path: [number, number][];
  if (startSnapped.snappedIndex <= endSnapped.snappedIndex) {
    path = riverPath.slice(startSnapped.snappedIndex, endSnapped.snappedIndex + 1);
  } else {
    path = riverPath.slice(endSnapped.snappedIndex, startSnapped.snappedIndex + 1).reverse();
  }

  // Preserve exact station coordinates at the endpoints.
  path[0] = startPoint;
  path[path.length - 1] = endPoint;

  return {
    startStationId: startStation.id,
    endStationId: endStation.id,
    path,
    source: "osm",
  };
}

export { distanceMeters, bearing };
