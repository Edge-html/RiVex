import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Layers,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Satellite,
  Settings2,
  SlidersHorizontal,
  Waves,
  WifiOff,
} from "lucide-react";
import { PageHero } from "../components/ui/PageHero";
import { SelectField, SegmentedControl } from "../components/ui/SelectField";
import { Toggle } from "../components/ui/Toggle";
import { SeverityBadge } from "../components/ui/SeverityBadge";
import { Modal } from "../components/ui/Modal";
import { RiverMap, type MapType, type MapValueMode } from "../components/map/RiverMap";
import { StationDetail } from "../components/station/StationDetail";
import { PARAMETERS } from "../data/parameters";
import {
  ALL_RIVERS,
  filterObservations,
  getAvailableYears,
  getObservation,
  getStation,
  getStationById,
  getStations,
  RIVER_DETAILS,
  RIVERS,
  SEVERITY_HEX,
  type RiverFilter,
  type Severity,
} from "../data";
import { downloadCsv, formatNormalized, formatNumber } from "../lib/format";
import { trackEvent } from "../lib/firebase";
import type { Station } from "../data/types";

const RIVER_OPTIONS = [
  { value: "All Rivers", label: "All rivers" },
  { value: "Kematu", label: "Kematu River" },
  { value: "Taplan", label: "Taplan River" },
  { value: "Silway", label: "Silway River" },
];

const PARAMETER_OPTIONS = PARAMETERS.map((parameter) => ({
  value: parameter.id,
  label: parameter.available
    ? `${parameter.short} · ${parameter.name}`
    : `${parameter.short} · No data in this build`,
  disabled: !parameter.available,
}));

const COMPLIANCE_OPTIONS = [
  { value: "All Stations", label: "All stations" },
  { value: "Compliant", label: "Compliant only" },
  { value: "Noncompliant", label: "Noncompliant only" },
  { value: "No Available Data", label: "No available data" },
];

const SEVERITY_OPTIONS = [
  { value: "All Levels", label: "All severity levels" },
  { value: "Low", label: "Low violation" },
  { value: "Moderate", label: "Moderate violation" },
  { value: "High", label: "High violation" },
  { value: "Very High", label: "Very high violation" },
];

const DISPLAY_OPTIONS = [
  { value: "normalized", label: "Normalized violation" },
  { value: "recorded", label: "Recorded measurement" },
  { value: "correction", label: "Required correction" },
];

function isRiver(value: string | null): value is RiverFilter {
  return value === "All Rivers" || (value !== null && RIVERS.includes(value as (typeof RIVERS)[number]));
}

function suggestedSearchYear(river: RiverFilter): number {
  const years = getAvailableYears(river);
  return years.includes(2023) ? 2023 : years[years.length - 1] ?? 2023;
}

export function RiverMapPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const stationParam = searchParams.get("station");
  const stationFromUrl = stationParam ? getStation(stationParam) : undefined;
  const riverFromUrl = searchParams.get("river");
  const yearFromUrl = Number(searchParams.get("year"));

  const [river, setRiver] = useState<RiverFilter>(
    stationFromUrl ? stationFromUrl.river : isRiver(riverFromUrl) ? riverFromUrl : ALL_RIVERS,
  );
  const [year, setYear] = useState<number>(
    Number.isFinite(yearFromUrl) && yearFromUrl >= 2021 && yearFromUrl <= 2025
      ? yearFromUrl
      : suggestedSearchYear(
          stationFromUrl
            ? stationFromUrl.river
            : isRiver(riverFromUrl)
              ? riverFromUrl
              : ALL_RIVERS,
        ),
  );
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    stationFromUrl?.id ?? null,
  );
  const [parameter, setParameter] = useState("tss");
  const [displayMode, setDisplayMode] = useState<MapValueMode>("normalized");
  const [compliance, setCompliance] = useState("All Stations");
  const [severity, setSeverity] = useState("All Levels");
  const [mapType, setMapType] = useState<MapType>("standard");
  const [showStationIds, setShowStationIds] = useState(true);
  const [showValues, setShowValues] = useState(true);
  const [showConnections, setShowConnections] = useState(true);
  const [showFlowArrows, setShowFlowArrows] = useState(true);
  const [parametersOpen, setParametersOpen] = useState(false);

  useEffect(() => {
    if (!stationParam && !riverFromUrl && !searchParams.get("year")) return;
    const nextStation = stationParam ? getStation(stationParam) : undefined;
    const nextRiver: RiverFilter = nextStation
      ? nextStation.river
      : isRiver(riverFromUrl)
        ? riverFromUrl
        : river;
    if (nextStation) {
      setRiver(nextStation.river);
    } else if (isRiver(riverFromUrl)) {
      setRiver(riverFromUrl);
    }
    if (Number.isFinite(yearFromUrl) && yearFromUrl >= 2021 && yearFromUrl <= 2025) {
      setYear(yearFromUrl);
    } else {
      setYear(suggestedSearchYear(nextRiver));
    }
    setSelectedStationId(nextStation?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const observations = useMemo(
    () => filterObservations({ river, year, parameter: parameter as "tss" }),
    [river, year, parameter],
  );

  const observationMap = useMemo(
    () => new Map(observations.map((observation) => [observation.stationId, observation])),
    [observations],
  );

  const visibleStations = useMemo(() => {
    return getStations(river).filter((station) => {
      const observation = observationMap.get(station.id) ?? null;

      if (compliance === "No Available Data") return observation === null;
      if (compliance === "Compliant") {
        return observation?.compliance === "Compliant";
      }
      if (compliance === "Noncompliant") {
        return observation?.compliance === "Noncompliant";
      }
      if (severity !== "All Levels") {
        return observation?.severity === severity;
      }
      return true;
    });
  }, [river, observationMap, compliance, severity]);

  const plottedStations = useMemo(
    () =>
      visibleStations.filter(
        (station) => station.latitude !== null && station.longitude !== null,
      ),
    [visibleStations],
  );

  const stationSignature = visibleStations.map((station) => station.id).join("|");
  useEffect(() => {
    if (selectedStationId && !visibleStations.some((station) => station.id === selectedStationId)) {
      setSelectedStationId(null);
      setParametersOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stationSignature]);

  const selectedStation = selectedStationId ? getStationById(selectedStationId) : undefined;
  const selectedObservation = selectedStation ? getObservation(selectedStation.id, year) : null;

  const handleRiverChange = (value: string) => {
    const nextRiver = value as RiverFilter;
    setRiver(nextRiver);
    const available = getAvailableYears(nextRiver);
    if (!available.includes(year)) {
      setYear(available.includes(2023) ? 2023 : available[available.length - 1] ?? 2023);
    }
    if (
      selectedStationId &&
      nextRiver !== ALL_RIVERS &&
      getStationById(selectedStationId)?.river !== nextRiver
    ) {
      setSelectedStationId(null);
    }
  };

  const resetView = () => {
    setRiver(ALL_RIVERS);
    setYear(2023);
    setParameter("tss");
    setDisplayMode("normalized");
    setCompliance("All Stations");
    setSeverity("All Levels");
    setMapType("standard");
    setShowStationIds(true);
    setShowValues(true);
    setShowConnections(true);
    setShowFlowArrows(true);
    setSelectedStationId(null);
    setParametersOpen(false);
    setSearchParams({});
  };

  const exportMapData = () => {
    const rows: Array<Array<string | number>> = [
      [
        "Station ID",
        "River",
        "Location",
        "Municipality",
        "Latitude",
        "Longitude",
        "Year",
        "Parameter",
        "Recorded value (mg/L)",
        "Guideline (mg/L)",
        "Violation magnitude (mg/L)",
        "Normalized violation",
        "Required correction (mg/L)",
        "Compliance",
        "Severity",
        "Coordinates verified",
      ],
    ];

    for (const station of visibleStations) {
      const observation = observationMap.get(station.id) ?? null;
      rows.push([
        station.id,
        station.river,
        station.location,
        station.municipality,
        station.latitude ?? "",
        station.longitude ?? "",
        year,
        "TSS",
        observation?.recordedValue ?? "",
        80,
        observation?.violationMagnitude ?? "",
        observation ? formatNormalized(observation.normalizedViolation) : "",
        observation?.requiredCorrection ?? "",
        observation?.compliance ?? "No Available Data",
        observation?.severity ?? "No Data",
        station.coordinatesVerified ? "Yes" : "No",
      ]);
    }

    downloadCsv(`rivex-map-${river.toLowerCase().replaceAll(" ", "-")}-${year}.csv`, rows);
    trackEvent("export_map_data", { river, year, station_count: visibleStations.length });
  };

  const yearOptions = [2021, 2022, 2023, 2024, 2025].map((value) => ({
    value: String(value),
    label: String(value),
    disabled: !getAvailableYears(river).includes(value),
  }));

  return (
    <div className="space-y-4">
      <PageHero
        compact
        eyebrow="Graph-based spatial mapping"
        title="Interactive River Map"
        description="Explore Region XII's monitoring network, inspect normalized violations, and trace verified station connections. Marker color always reflects relative guideline severity."
      >
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50/80 px-2.5 py-1 text-[10px] font-semibold text-brand-700">
            <MapPin className="h-3 w-3" /> 18 stations · 3 rivers
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
            <Layers className="h-3 w-3 text-brand-500" /> Standard · satellite · graph
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50/80 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3 w-3" /> Taplan flow verified
          </span>
        </div>
      </PageHero>

      <section className="card card-pad space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          <SelectField
            label="River"
            icon={Waves}
            value={river}
            onChange={handleRiverChange}
            options={RIVER_OPTIONS}
          />
          <SelectField
            label="Year"
            value={String(year)}
            onChange={(value) => setYear(Number(value))}
            options={yearOptions}
          />
          <SelectField
            label="Parameter"
            value={parameter}
            onChange={setParameter}
            options={PARAMETER_OPTIONS}
          />
          <SelectField
            label="Display value"
            icon={Settings2}
            value={displayMode}
            onChange={(value) => setDisplayMode(value as MapValueMode)}
            options={DISPLAY_OPTIONS}
          />
          <SelectField
            label="Compliance"
            value={compliance}
            onChange={setCompliance}
            options={COMPLIANCE_OPTIONS}
          />
          <SelectField
            label="Severity"
            value={severity}
            onChange={setSeverity}
            options={SEVERITY_OPTIONS}
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Toggle checked={showStationIds} onChange={setShowStationIds} label="Station IDs" />
            <Toggle checked={showValues} onChange={setShowValues} label="Values" />
            <Toggle
              checked={showConnections}
              onChange={setShowConnections}
              label="River connections"
            />
            <Toggle checked={showFlowArrows} onChange={setShowFlowArrows} label="Flow arrows" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
              <SlidersHorizontal className="h-3 w-3" /> Map type
            </span>
            <SegmentedControl
              value={mapType}
              onChange={(value) => setMapType(value as MapType)}
              options={[
                { value: "standard", label: "Standard" },
                { value: "satellite", label: "Satellite" },
                { value: "network", label: "Graph" },
              ]}
              size="sm"
            />
            <button type="button" onClick={resetView} className="btn-secondary h-8 px-2.5 py-0 text-[10.5px]">
              <RotateCcw className="h-3 w-3" /> Reset view
            </button>
          </div>
        </div>
        <p className="text-[10px] leading-relaxed text-slate-400">
          Display value changes marker labels only. Marker color and severity are always based on the
          normalized violation. {RIVER_DETAILS.Taplan.label} connections run upstream T6 → T1; other
          river connections remain pending verification.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div>
              <h2 className="card-title">
                {river === ALL_RIVERS ? "Region XII monitoring network" : RIVER_DETAILS[river].label}
              </h2>
              <p className="mt-0.5 text-[10.5px] text-slate-500">
                {river === ALL_RIVERS ? "Kematu, Taplan and Silway Rivers" : RIVER_DETAILS[river].municipality}{" "}
                · {year} · TSS · {DISPLAY_OPTIONS.find((option) => option.value === displayMode)?.label}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-50 px-2 text-[9.5px] font-semibold text-slate-500 ring-1 ring-slate-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {plottedStations.length} plotted
              </span>
              <button type="button" onClick={exportMapData} className="btn-secondary h-7 px-2 py-0 text-[10px]">
                <Download className="h-3 w-3" /> Export CSV
              </button>
            </div>
          </div>

          <div className="relative">
            <RiverMap
              stations={visibleStations.filter((station) => station.coordinatesVerified)}
              observations={observations}
              river={river}
              selectedStationId={selectedStationId}
              onSelectStation={setSelectedStationId}
              mapType={mapType}
              valueMode={displayMode}
              showStationIds={showStationIds}
              showValues={showValues}
              showConnections={showConnections}
              showFlowArrows={showFlowArrows}
              className="h-[420px] sm:h-[500px] xl:h-[596px]"
            />

            {river === "Silway" && (
              <div className="pointer-events-none absolute left-1/2 top-3 z-[600] w-[min(420px,calc(100%-100px))] -translate-x-1/2 rounded-lg border border-amber-200 bg-amber-50/95 px-3 py-2 text-[10px] leading-relaxed text-amber-800 shadow-sm backdrop-blur">
                Silway River station coordinates are pending verification. The six records remain
                available in the station directory, but no estimated map pins are plotted.
              </div>
            )}

            {visibleStations.length === 0 && (
              <div className="absolute inset-0 z-[550] grid place-items-center bg-white/60 backdrop-blur-[2px]">
                <div className="mx-4 flex max-w-sm items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="font-display text-[12px] font-semibold text-ink">No matching stations</p>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
                      No stations match the selected compliance or severity filters. Reset the view or
                      choose “All Stations.”
                    </p>
                    <button type="button" onClick={resetView} className="btn-secondary mt-2.5 h-7 px-2 py-0 text-[10px]">
                      <RotateCcw className="h-3 w-3" /> Reset filters
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 px-3 py-2.5">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
              {getStations(river).map((station) => {
                const observation = observationMap.get(station.id) ?? null;
                const isVisible = visibleStations.some((entry) => entry.id === station.id);
                const isSelected = station.id === selectedStationId;
                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => setSelectedStationId(station.id)}
                    className={
                      isSelected
                        ? "inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-brand-300 bg-brand-50 px-2 py-1 text-[9.5px] font-semibold text-brand-700 shadow-sm"
                        : "inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[9.5px] font-semibold text-slate-500 transition-colors hover:border-brand-200 hover:text-brand-700"
                    }
                    style={{ opacity: isVisible ? 1 : 0.45 }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: observation
                          ? SEVERITY_HEX[observation.severity]
                          : SEVERITY_HEX["No Data"],
                      }}
                    />
                    {station.id}
                    {!station.coordinatesVerified && (
                      <span className="rounded bg-amber-50 px-1 text-[7.5px] font-semibold text-amber-700">
                        no pin
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-[9px] text-slate-400">
              {visibleStations.length} station{visibleStations.length === 1 ? "" : "s"} in the current
              filter · {observations.length} TSS observation{observations.length === 1 ? "" : "s"} in{" "}
              {year}. Click any station to inspect its full result.
            </p>
          </div>
        </div>

        <div className="card flex h-[540px] flex-col overflow-hidden xl:h-[702px]">
          {selectedStation ? (
            <StationDetail
              station={selectedStation}
              observation={selectedObservation}
              year={year}
              onClose={() => setSelectedStationId(null)}
              onViewParameters={() => setParametersOpen(true)}
              className="h-full"
            />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="border-b border-slate-100 px-4 py-3.5">
                <h2 className="card-title">Station directory</h2>
                <p className="mt-0.5 text-[10.5px] text-slate-500">
                  Select a station to view recorded measurements and normalized violations.
                </p>
              </div>
              <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-2">
                {visibleStations.length === 0 && (
                  <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                    <MapIcon className="h-6 w-6 text-slate-300" />
                    <p className="mt-2 text-[11.5px] font-semibold text-slate-500">No stations selected</p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      Adjust the compliance or severity filters to see stations.
                    </p>
                  </div>
                )}
                {visibleStations.map((station) => {
                  const observation = observationMap.get(station.id) ?? null;
                  return (
                    <button
                      key={station.id}
                      type="button"
                      onClick={() => setSelectedStationId(station.id)}
                      className="group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-brand-50/70"
                    >
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg font-display text-[9.5px] font-bold text-white shadow-sm"
                        style={{
                          backgroundColor: observation
                            ? SEVERITY_HEX[observation.severity]
                            : SEVERITY_HEX["No Data"],
                        }}
                      >
                        {station.id}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="text-[11.5px] font-semibold text-slate-700 group-hover:text-brand-700">
                            {station.river} River
                          </span>
                          {!station.coordinatesVerified && (
                            <span className="rounded bg-amber-50 px-1 py-0.5 text-[7.5px] font-semibold text-amber-700">
                              Pending
                            </span>
                          )}
                        </span>
                        <span className="block truncate text-[9.5px] text-slate-400">
                          {station.location}
                        </span>
                      </span>
                      {observation ? (
                        <span className="shrink-0 text-right">
                          <span className="block text-[11.5px] font-semibold tabular-nums text-slate-700">
                            {formatNormalized(observation.normalizedViolation)}
                          </span>
                          <span className="block text-[8px] uppercase tracking-wide text-slate-400">
                            normalized
                          </span>
                        </span>
                      ) : (
                        <span className="shrink-0 text-[8.5px] text-slate-400">No Available Data</span>
                      )}
                      <ArrowRight className="h-3 w-3 shrink-0 text-slate-300 group-hover:text-brand-500" />
                    </button>
                  );
                })}
              </div>
              <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 text-[9px] leading-relaxed text-slate-400">
                Marker color reflects TSS severity for {year}. Missing records are shown as “No
                Available Data,” never zero.
              </div>
            </div>
          )}
        </div>
      </section>

      <Modal
        open={parametersOpen && Boolean(selectedStation)}
        onClose={() => setParametersOpen(false)}
        title={selectedStation ? `${selectedStation.id} · all parameters` : "All parameters"}
        subtitle={
          selectedStation
            ? `${selectedStation.river} River · ${year} monitoring record`
            : undefined
        }
      >
        <div className="p-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th>Guideline</th>
                  <th>Status</th>
                  <th className="text-right">Recorded</th>
                </tr>
              </thead>
              <tbody>
                {PARAMETERS.map((entry) => {
                  const isTss = entry.id === "tss";
                  return (
                    <tr key={entry.id}>
                      <td>
                        <span className="flex items-center gap-1.5 font-medium text-slate-700">
                          {entry.name}
                          {!entry.primary && (
                            <span className="rounded bg-slate-100 px-1 py-0.5 text-[7.5px] font-semibold uppercase text-slate-400">
                              Supplementary
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-[10.5px] text-slate-500">
                        {entry.guidelineLabel}
                      </td>
                      <td>
                        {isTss && selectedObservation ? (
                          <SeverityBadge severity={selectedObservation.severity} />
                        ) : (
                          <span className="badge bg-slate-100 text-slate-500 ring-slate-200">
                            No available data
                          </span>
                        )}
                      </td>
                      <td className="text-right font-semibold tabular-nums text-slate-700">
                        {isTss && selectedObservation
                          ? `${formatNumber(selectedObservation.recordedValue, 3)} ${entry.unit}`
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 rounded-xl border border-brand-100 bg-brand-50/60 px-3 py-2.5 text-[10px] leading-relaxed text-slate-500">
            Only TSS has a finalized dataset in this implementation. The remaining parameters follow
            the same data model and will be populated from the finalized Chapter III results. Values
            shown here are historical monitoring results — not real-time measurements.
          </div>
        </div>
      </Modal>
    </div>
  );
}
