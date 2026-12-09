import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import type { Observation, Station } from "../../data/types";
import {
  getConnectionSegments,
  getSeverity,
  SEVERITY_HEX,
  type RiverFilter,
} from "../../data";
import { classNames, formatNormalized, formatNumber } from "../../lib/format";
import { KEMATU_RIVER_PATH, TAPLAN_RIVER_PATH, SILWAY_RIVER_PATH } from "../../data/riverPaths";

export type MapType = "standard" | "satellite" | "network";
export type MapValueMode = "normalized" | "recorded" | "correction";

interface RiverMapProps {
  stations: Station[];
  observations: Observation[];
  selectedStationId?: string | null;
  onSelectStation?: (stationId: string) => void;
  mapType?: MapType;
  valueMode?: MapValueMode;
  showStationIds?: boolean;
  showValues?: boolean;
  showConnections?: boolean;
  showFlowArrows?: boolean;
  river?: RiverFilter;
  mini?: boolean;
  interactive?: boolean;
  flyToSelected?: boolean;
  className?: string;
  showLegend?: boolean;
}

const STANDARD_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const STANDARD_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

const SATELLITE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const SATELLITE_ATTRIBUTION =
  "Imagery &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community";
const SATELLITE_LABELS_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";

function getStationValue(stationId: string, observations: Observation[]): Observation | null {
  return observations.find((observation) => observation.stationId === stationId) ?? null;
}

function markerValue(observation: Observation | null, mode: MapValueMode): string {
  if (!observation) return "No Available Data";
  if (mode === "normalized") return formatNormalized(observation.normalizedViolation);
  if (mode === "recorded") return `${formatNumber(observation.recordedValue, 2)} ${observation.unit}`;
  return `${formatNumber(observation.requiredCorrection, 2)} ${observation.unit}`;
}

function buildMarkerIcon(
  station: Station,
  observation: Observation | null,
  options: {
    selected: boolean;
    showStationIds: boolean;
    showValues: boolean;
    valueMode: MapValueMode;
    mini: boolean;
  },
): L.DivIcon {
  const severity = getSeverity(observation?.normalizedViolation ?? null);
  const color = SEVERITY_HEX[severity];
  const labelParts: string[] = [];
  if (options.showStationIds) labelParts.push(station.id);
  if (options.showValues) {
    const value = markerValue(observation, options.valueMode);
    labelParts.push(options.valueMode === "normalized" ? value : value.split(" ")[0]);
  }

  const label = labelParts.length
    ? `<span class="rv-marker-label">${labelParts[0]}${
        labelParts[1] ? `<span class="rv-label-value">${labelParts[1]}</span>` : ""
      }</span>`
    : "";

  return L.divIcon({
    className: "rv-station-marker",
    html: `<div class="rv-marker-shell ${options.selected ? "is-selected" : ""}" style="--marker-color:${color};--marker-size:${
      options.mini ? "13px" : "16px"
    }">${label}<div class="rv-marker-dot"></div></div>`,
    iconSize: options.mini ? [30, 30] : [40, 40],
    iconAnchor: options.mini ? [15, 15] : [20, 20],
  });
}

/** Mapped river centerlines used to keep connection lines on the channel. */
const RIVER_PATHS: Partial<Record<Station["river"], [number, number][]>> = {
  Taplan: TAPLAN_RIVER_PATH,
  Kematu: KEMATU_RIVER_PATH,
  Silway: SILWAY_RIVER_PATH,
};

/** Stations slightly off the mapped centerline still snap to the river. */
const MAX_RIVER_SNAP_METERS = 160;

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

function nearestRiverIndex(
  path: [number, number][],
  point: [number, number],
): { index: number; distance: number } {
  let index = 0;
  let distance = Infinity;
  path.forEach((candidate, candidateIndex) => {
    const candidateDistance = distanceMeters(candidate, point);
    if (candidateDistance < distance) {
      index = candidateIndex;
      distance = candidateDistance;
    }
  });
  return { index, distance };
}

/**
 * Returns the stretch of the mapped river between two stations. The slice is
 * drawn in the start-to-end direction so flow arrows point downstream.
 */
function riverSliceFor(
  river: Station["river"],
  start: [number, number],
  end: [number, number],
): [number, number][] | null {
  const path = RIVER_PATHS[river];
  if (!path) return null;

  const startPoint = nearestRiverIndex(path, start);
  const endPoint = nearestRiverIndex(path, end);
  if (
    startPoint.distance > MAX_RIVER_SNAP_METERS ||
    endPoint.distance > MAX_RIVER_SNAP_METERS
  ) {
    return null;
  }

  return startPoint.index <= endPoint.index
    ? path.slice(startPoint.index, endPoint.index + 1)
    : path.slice(endPoint.index, startPoint.index + 1).reverse();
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

export function RiverMap({
  stations,
  observations,
  selectedStationId = null,
  onSelectStation,
  mapType = "standard",
  valueMode = "normalized",
  showStationIds = true,
  showValues = true,
  showConnections = true,
  showFlowArrows = true,
  river = "All Rivers",
  mini = false,
  interactive = true,
  flyToSelected = true,
  className,
  showLegend = true,
}: RiverMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayersRef = useRef<L.Layer[]>([]);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const connectionLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectStation);
  const [ready, setReady] = useState(false);
  const [currentZoom, setCurrentZoom] = useState(10);

  useEffect(() => {
    onSelectRef.current = onSelectStation;
  }, [onSelectStation]);

  const plottedStations = useMemo(
    () =>
      stations.filter(
        (station): station is Station & { latitude: number; longitude: number } =>
          station.latitude !== null && station.longitude !== null,
      ),
    [stations],
  );

  const stationSignature = plottedStations.map((station) => station.id).join("|");
  const observationSignature = observations
    .map(
      (observation) =>
        `${observation.stationId}-${observation.year}-${observation.parameter}-${observation.recordedValue}-${observation.requiredCorrection}-${observation.normalizedViolation}-${observation.unit}`,
    )
    .join("|");
  const connectionSignature = getConnectionSegments(river)
    .map(([start, end]) => `${start.id}-${end.id}`)
    .join("|");

  /* Initialise map once */
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [6.3, 124.95],
      zoom: window.innerWidth < 640 ? (mini ? 9 : 9) : 10,
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: interactive,
      dragging: interactive,
      touchZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
    });

    if (interactive) {
      L.control.zoom({ position: "topright" }).addTo(map);
    }
    if (!mini) {
      L.control.scale({ position: "bottomright", imperial: false, maxWidth: 90 }).addTo(map);
    }
    map.attributionControl.setPrefix(
      '<a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a>',
    );

    map.on("zoomend", () => setCurrentZoom(map.getZoom()));

    mapRef.current = map;
    setReady(true);

    return () => {
      map.remove();
      mapRef.current = null;
      markerLayerRef.current = null;
      connectionLayerRef.current = null;
      tileLayersRef.current = [];
      setReady(false);
    };
  }, [interactive, mini]);

  /* Tile layers */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    for (const layer of tileLayersRef.current) {
      map.removeLayer(layer);
    }
    tileLayersRef.current = [];

    if (mapType === "standard") {
      const layer = L.tileLayer(STANDARD_URL, {
        attribution: STANDARD_ATTRIBUTION,
        maxZoom: 19,
      }).addTo(map);
      tileLayersRef.current.push(layer);
    } else if (mapType === "satellite") {
      const imagery = L.tileLayer(SATELLITE_URL, {
        attribution: SATELLITE_ATTRIBUTION,
        maxZoom: 19,
      }).addTo(map);
      const labels = L.tileLayer(SATELLITE_LABELS_URL, {
        maxZoom: 19,
        opacity: 0.88,
      }).addTo(map);
      tileLayersRef.current.push(imagery, labels);
    }
  }, [mapType, ready]);

  /* Fit the visible stations whenever the selection changes */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    if (plottedStations.length === 0) {
      map.setView([6.3, 124.95], 10);
      return;
    }

    if (plottedStations.length === 1) {
      map.flyTo(
        [plottedStations[0].latitude, plottedStations[0].longitude],
        mini ? 11 : 13,
        { duration: 0.6 },
      );
      return;
    }

    const bounds = L.latLngBounds(
      plottedStations.map((station) => [station.latitude, station.longitude] as [number, number]),
    );
    map.flyToBounds(bounds, {
      padding: mini ? [26, 26] : [48, 48],
      maxZoom: mini ? 12 : 13,
      duration: 0.7,
    });
  }, [stationSignature, ready, mini]);

  /* Selected-station focus */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !selectedStationId || !flyToSelected) return;
    const station = plottedStations.find((entry) => entry.id === selectedStationId);
    if (!station) return;
    const targetZoom = Math.max(map.getZoom(), mini ? 11 : 13);
    map.flyTo([station.latitude, station.longitude], targetZoom, { duration: 0.55 });
  }, [selectedStationId, ready, flyToSelected, mini, stationSignature]);

  /* Markers */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    if (markerLayerRef.current) {
      map.removeLayer(markerLayerRef.current);
      markerLayerRef.current = null;
    }

    const group = L.layerGroup();

    for (const station of plottedStations) {
      const observation = getStationValue(station.id, observations);
      const marker = L.marker([station.latitude, station.longitude], {
        icon: buildMarkerIcon(station, observation, {
          selected: station.id === selectedStationId,
          showStationIds,
          showValues,
          valueMode,
          mini,
        }),
        riseOnHover: true,
        zIndexOffset: station.id === selectedStationId ? 1000 : 0,
        keyboard: true,
        title: `${station.id} · ${station.river} River`,
        alt: `${station.id}, ${station.river} River monitoring station`,
      });

      if (onSelectRef.current) {
        marker.on("click", () => onSelectRef.current?.(station.id));
      }

      marker.bindTooltip(
        `<strong>${station.id}</strong> · ${station.river} River<br/><span style="color:#64758b">${
          observation
            ? `${formatNumber(observation.recordedValue, 2)} ${observation.unit} ${observation.parameter === "tss" ? "TSS" : ""}`.trim()
            : "No available data"
        }</span>`,
        { direction: "top", offset: [0, -12], opacity: 1, className: "rv-tooltip" },
      );

      group.addLayer(marker);
    }

    group.addTo(map);
    markerLayerRef.current = group;
  }, [
    ready,
    stationSignature,
    observationSignature,
    selectedStationId,
    showStationIds,
    showValues,
    valueMode,
    mini,
  ]);

  /* Verified graph connections (Taplan network) */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    if (connectionLayerRef.current) {
      map.removeLayer(connectionLayerRef.current);
      connectionLayerRef.current = null;
    }

    if (!showConnections) return;

    const segments = getConnectionSegments(river).filter(([start, end]) => {
      const visible = new Set(plottedStations.map((station) => station.id));
      return visible.has(start.id) && visible.has(end.id);
    });

    if (segments.length === 0) return;

    const group = L.layerGroup();

    // Fallback waypoints for rivers without mapped centerline data.
    const RIVER_WAYPOINTS: Record<string, [number, number][]> = {};

    for (const [start, end] of segments) {
      const startPoint: [number, number] = [start.latitude!, start.longitude!];
      const endPoint: [number, number] = [end.latitude!, end.longitude!];
      const waypoints =
        riverSliceFor(start.river, startPoint, endPoint) ??
        RIVER_WAYPOINTS[`${start.id}-${end.id}`] ??
        [];
      const path: [number, number][] = [startPoint, ...waypoints, endPoint];

      L.polyline(path, {
        color: "#ffffff",
        weight: mini ? 5 : 6,
        opacity: 0.62,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
      }).addTo(group);

      L.polyline(path, {
        color: "#2E78AE",
        weight: mini ? 2 : 2.6,
        opacity: 0.9,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
      }).addTo(group);

      if (showFlowArrows) {
        const midIdx = Math.floor(path.length / 2);
        const p1 = path[midIdx - 1];
        const p2 = path[midIdx];
        const midpoint: [number, number] = [
          (p1[0] + p2[0]) / 2,
          (p1[1] + p2[1]) / 2,
        ];
        const angle = bearing(p1, p2) - 90;
        const icon = L.divIcon({
          className: "rv-flow-arrow",
          html: `<span style="transform: rotate(${angle}deg)">➤</span>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });

        L.marker(midpoint, { icon, interactive: false, keyboard: false }).addTo(group);
      }
    }

    group.addTo(map);
    connectionLayerRef.current = group;
  }, [
    ready,
    connectionSignature,
    showConnections,
    showFlowArrows,
    river,
    stationSignature,
    mini,
  ]);

  const mapTypeLabel =
    mapType === "satellite"
      ? "Satellite imagery"
      : mapType === "network"
        ? "Graph network view"
        : "Standard map";

  return (
    <div
      className={classNames(
        "relative isolate overflow-hidden rounded-xl border border-slate-200 bg-[#e8f2f5]",
        mini ? "" : "shadow-sm",
        className,
      )}
    >
      <div
        ref={containerRef}
        className={classNames(
          "h-full w-full",
          mapType === "network" && "rv-map-network",
          !interactive && "pointer-events-none",
        )}
        aria-label="Interactive map of RiVex monitoring stations"
      />

      <div className="rv-map-badge">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        {mapTypeLabel} · z{currentZoom}
      </div>

      {mapType === "network" && (
        <div className="pointer-events-none absolute right-3 top-20 z-[500] hidden max-w-[220px] rounded-lg border border-white/70 bg-white/85 px-2.5 py-2 text-[9.5px] leading-relaxed text-slate-500 shadow-sm backdrop-blur sm:block">
          Graph mode hides the basemap and emphasizes verified station connections. No conditions
          are interpolated between stations.
        </div>
      )}

      {showLegend && <MapLegend river={river} />}
    </div>
  );
}

export function MapLegend({ river }: { river: RiverFilter }) {
  const entries = [
    { label: "Compliant", value: "0", color: SEVERITY_HEX.Compliant },
    { label: "Low", value: "≤ 0.25", color: SEVERITY_HEX.Low },
    { label: "Moderate", value: "≤ 0.50", color: SEVERITY_HEX.Moderate },
    { label: "High", value: "≤ 1.00", color: SEVERITY_HEX.High },
    { label: "Very high", value: "> 1.00", color: SEVERITY_HEX["Very High"] },
    { label: "No data", value: "—", color: SEVERITY_HEX["No Data"] },
  ];

  return (
    <div className="absolute left-3 top-3 z-[600] w-[196px] overflow-hidden rounded-lg border border-white/80 bg-white/90 shadow-md backdrop-blur">
      <div className="flex items-center justify-between border-b border-slate-100 px-2 py-1.5">
        <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          Normalized severity
        </span>
        <span className="text-[7.5px] font-medium uppercase tracking-wide text-brand-500">
          {river === "All Rivers" ? "All rivers" : river}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-1.5 gap-y-1 px-2 py-1.5">
        {entries.map((entry) => (
          <div key={entry.label} className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 shrink-0 rounded-full ring-1 ring-black/5"
              style={{ backgroundColor: entry.color }}
            />
            <span className="truncate text-[8px] font-medium text-slate-600">{entry.label}</span>
            <span className="ml-auto text-[7.5px] text-slate-400">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
