import { RIVER_DETAILS, STATIONS } from "../data/stations";
import { RIVERS, type River } from "../data/types";

export interface RiverLocation {
  id: string;
  name: string;
  municipality: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
  kind: "builtin" | "custom";
  updatedAt: string;
}

const STORAGE_KEY = "rivex_river_locations";

function deriveCenter(river: River): { latitude: number | null; longitude: number | null } {
  const stations = STATIONS.filter(
    (station) =>
      station.river === river && station.latitude !== null && station.longitude !== null,
  );
  if (stations.length === 0) return { latitude: null, longitude: null };
  const latitude =
    stations.reduce((sum, station) => sum + (station.latitude ?? 0), 0) / stations.length;
  const longitude =
    stations.reduce((sum, station) => sum + (station.longitude ?? 0), 0) / stations.length;
  return {
    latitude: Number(latitude.toFixed(5)),
    longitude: Number(longitude.toFixed(5)),
  };
}

export function builtInRiverLocations(): RiverLocation[] {
  return RIVERS.map((river) => {
    const center = deriveCenter(river);
    const details = RIVER_DETAILS[river];
    return {
      id: river.toLowerCase(),
      name: details.label,
      municipality: details.municipality,
      description: details.description,
      latitude: center.latitude,
      longitude: center.longitude,
      kind: "builtin",
      updatedAt: "",
    };
  });
}

export function loadRiverLocations(): RiverLocation[] {
  const base = builtInRiverLocations();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return base;

    const saved = parsed.filter(
      (entry): entry is RiverLocation =>
        Boolean(entry) &&
        typeof entry.id === "string" &&
        typeof entry.name === "string",
    );
    const merged = new Map(base.map((river) => [river.id, river]));
    for (const entry of saved) {
      const builtin = merged.get(entry.id);
      if (builtin) {
        merged.set(entry.id, { ...builtin, ...entry, kind: "builtin" });
      } else {
        merged.set(entry.id, { ...entry, kind: "custom" });
      }
    }
    return Array.from(merged.values());
  } catch {
    return base;
  }
}

export function saveRiverLocation(location: RiverLocation): RiverLocation[] {
  const current = loadRiverLocations();
  const next = current.some((entry) => entry.id === location.id)
    ? current.map((entry) => (entry.id === location.id ? location : entry))
    : [...current, location];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function deleteRiverLocation(id: string): RiverLocation[] {
  const next = loadRiverLocations().filter((entry) => entry.id !== id || entry.kind === "builtin");
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function clearRiverOverrides(): RiverLocation[] {
  localStorage.removeItem(STORAGE_KEY);
  return builtInRiverLocations();
}

export function makeRiverId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `custom-${slug || "river"}-${Date.now().toString(36)}`;
}
