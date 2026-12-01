import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpDown,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FlaskConical,
  Gauge,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Waves,
} from "lucide-react";
import { PageHero } from "../components/ui/PageHero";
import { StatCard } from "../components/ui/StatCard";
import { SelectField } from "../components/ui/SelectField";
import { SeverityBadge } from "../components/ui/SeverityBadge";
import { Modal } from "../components/ui/Modal";
import { StationDetail } from "../components/station/StationDetail";
import {
  ALL_RIVERS,
  filterObservations,
  getAvailableYears,
  getObservation,
  getStationById,
  getStations,
  summarize,
  RIVERS,
  type RiverFilter,
} from "../data";
import { PARAMETERS } from "../data/parameters";
import type { Severity, Station } from "../data/types";
import {
  classNames,
  downloadCsv,
  formatCoordinate,
  formatNormalized,
  formatNumber,
} from "../lib/format";
import { trackEvent } from "../lib/firebase";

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
  { value: "Compliant", label: "Compliant" },
  { value: "Noncompliant", label: "Noncompliant" },
  { value: "No Available Data", label: "No available data" },
];

const SEVERITY_OPTIONS = [
  { value: "All Levels", label: "All severity levels" },
  { value: "Compliant", label: "Compliant" },
  { value: "Low", label: "Low violation" },
  { value: "Moderate", label: "Moderate violation" },
  { value: "High", label: "High violation" },
  { value: "Very High", label: "Very high violation" },
];

type SortKey = "station" | "recorded" | "normalized" | "correction" | "severity";

const SEVERITY_RANK: Record<Severity, number> = {
  Compliant: 0,
  Low: 1,
  Moderate: 2,
  High: 3,
  "Very High": 4,
  "No Data": -1,
};

interface StationRow {
  station: Station;
  recorded: number | null;
  normalized: number | null;
  correction: number | null;
  severity: Severity;
}

const PAGE_SIZE = 10;

export function MonitoringStations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [river, setRiver] = useState<RiverFilter>(ALL_RIVERS);
  const [year, setYear] = useState(2023);
  const [parameter, setParameter] = useState("tss");
  const [compliance, setCompliance] = useState("All Stations");
  const [severity, setSeverity] = useState("All Levels");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("station");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);

  const stationParam = searchParams.get("station");
  const yearParam = Number(searchParams.get("year"));
  const riverParam = searchParams.get("river");

  useEffect(() => {
    if (!stationParam && !searchParams.get("year") && !riverParam) return;
    const station = stationParam ? getStationById(stationParam) : undefined;
    if (station) {
      setRiver(station.river);
      setSelectedStationId(station.id);
    } else if (riverParam && (RIVERS as string[]).includes(riverParam)) {
      setRiver(riverParam as RiverFilter);
    }
    if (Number.isFinite(yearParam) && yearParam >= 2021 && yearParam <= 2025) {
      setYear(yearParam);
    }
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

  const summary = useMemo(() => summarize(observations), [observations]);

  const rows: StationRow[] = useMemo(() => {
    return getStations(river)
      .map((station) => {
        const observation = observationMap.get(station.id) ?? null;
        return {
          station,
          recorded: observation?.recordedValue ?? null,
          normalized: observation?.normalizedViolation ?? null,
          correction: observation?.requiredCorrection ?? null,
          severity: observation?.severity ?? ("No Data" as Severity),
        };
      })
      .filter((row) => {
        if (compliance === "No Available Data") return row.recorded === null;
        if (compliance === "Compliant") return row.severity === "Compliant";
        if (compliance === "Noncompliant") {
          return row.severity !== "Compliant" && row.severity !== "No Data";
        }
        if (severity !== "All Levels") return row.severity === severity;
        return true;
      })
      .filter((row) => {
        if (!query.trim()) return true;
        const term = query.trim().toLowerCase();
        return [row.station.id, row.station.river, row.station.location, row.station.municipality]
          .join(" ")
          .toLowerCase()
          .includes(term);
      })
      .sort((a, b) => {
        let result = 0;
        if (sortKey === "station") {
          const riverOrder = { Kematu: 0, Taplan: 1, Silway: 2 } as const;
          result =
            riverOrder[a.station.river] - riverOrder[b.station.river] ||
            a.station.number - b.station.number;
        }
        if (sortKey === "recorded") {
          result = (a.recorded ?? -1) - (b.recorded ?? -1);
        }
        if (sortKey === "normalized") {
          result = (a.normalized ?? -1) - (b.normalized ?? -1);
        }
        if (sortKey === "correction") {
          result = (a.correction ?? -1) - (b.correction ?? -1);
        }
        if (sortKey === "severity") {
          result = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
        }
        return sortDirection === "asc" ? result : -result;
      });
  }, [river, observationMap, compliance, severity, query, sortKey, sortDirection]);

  useEffect(() => {
    setPage(1);
  }, [river, year, parameter, compliance, severity, query, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedStation = selectedStationId ? getStationById(selectedStationId) : undefined;
  const selectedObservation = selectedStation ? getObservation(selectedStation.id, year) : null;

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection(key === "station" ? "asc" : "desc");
    }
  };

  const closeDetails = () => {
    setSelectedStationId(null);
    if (searchParams.get("station")) setSearchParams({});
  };

  const handleRiverChange = (value: string) => {
    const nextRiver = value as RiverFilter;
    setRiver(nextRiver);
    const available = getAvailableYears(nextRiver);
    if (!available.includes(year)) {
      setYear(available.includes(2023) ? 2023 : available[available.length - 1] ?? 2023);
    }
  };

  const exportRecords = () => {
    const exportRows: Array<Array<string | number>> = [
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
        "Violation (mg/L)",
        "Normalized violation",
        "Required correction (mg/L)",
        "Compliance",
        "Severity",
      ],
    ];
    for (const row of rows) {
      const observation = observationMap.get(row.station.id) ?? null;
      exportRows.push([
        row.station.id,
        row.station.river,
        row.station.location,
        row.station.municipality,
        row.station.latitude ?? "",
        row.station.longitude ?? "",
        year,
        "TSS",
        row.recorded ?? "",
        80,
        observation?.violationMagnitude ?? "",
        row.normalized === null ? "" : formatNormalized(row.normalized),
        row.correction ?? "",
        observation?.compliance ?? "No Available Data",
        row.severity,
      ]);
    }
    downloadCsv(`rivex-stations-${river.toLowerCase().replaceAll(" ", "-")}-${year}.csv`, exportRows);
    trackEvent("export_station_records", { river, year, rows: rows.length });
  };

  const yearOptions = [2021, 2022, 2023, 2024, 2025].map((value) => ({
    value: String(value),
    label: String(value),
    disabled: !getAvailableYears(river).includes(value),
  }));

  const totalStations = getStations(river).length;
  const verifiedCount = getStations(river).filter((station) => station.coordinatesVerified).length;

  return (
    <div className="space-y-4">
      <PageHero
        compact
        eyebrow="Station registry · Region XII"
        title="Monitoring Stations"
        description="Review station records, coordinate verification, and monitoring results. Every record is tied to a river, year, and precomputed TSS guideline analysis."
      >
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50/80 px-2.5 py-1 text-[10px] font-semibold text-brand-700">
            <MapPin className="h-3 w-3" /> {totalStations} stations
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50/80 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
            <ShieldCheck className="h-3 w-3" /> {verifiedCount} verified coordinates
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50/80 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
            <CalendarDays className="h-3 w-3" /> {totalStations - verifiedCount} pending verification
          </span>
        </div>
      </PageHero>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total monitoring stations"
          value={totalStations}
          unit="stations"
          hint={`${observations.length} have TSS data in ${year}`}
          icon={MapPin}
          tone="brand"
        />
        <StatCard
          label="Compliant stations"
          value={summary.compliant}
          unit="stations"
          hint={`${formatNumber(summary.complianceRate, 2)}% of available records`}
          icon={ShieldCheck}
          tone="emerald"
        />
        <StatCard
          label="Noncompliant stations"
          value={summary.noncompliant}
          unit="stations"
          hint={summary.noncompliant === 0 ? "No guideline violations" : "Above the 80 mg/L TSS guideline"}
          icon={AlertTriangle}
          tone="red"
        />
        <StatCard
          label="Highest normalized violation"
          value={formatNormalized(summary.highestNormalized)}
          hint={
            summary.highestObservation
              ? `${summary.highestObservation.stationId} · ${summary.highestObservation.river} River`
              : "No available data"
          }
          icon={Gauge}
          tone="amber"
        />
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="card-title">Station records</h2>
              <p className="mt-0.5 text-[10.5px] text-slate-500">
                {year} TSS monitoring results · {river === ALL_RIVERS ? "all rivers" : river}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={exportRecords} className="btn-secondary h-8 px-2.5 py-0 text-[10.5px]">
                <Download className="h-3 w-3" /> Export records
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <SelectField label="River" icon={Waves} value={river} onChange={handleRiverChange} options={RIVER_OPTIONS} />
            <SelectField
              label="Year"
              value={String(year)}
              onChange={(value) => setYear(Number(value))}
              options={yearOptions}
            />
            <SelectField label="Parameter" value={parameter} onChange={setParameter} options={PARAMETER_OPTIONS} />
            <SelectField label="Compliance" value={compliance} onChange={setCompliance} options={COMPLIANCE_OPTIONS} />
            <SelectField label="Severity" value={severity} onChange={setSeverity} options={SEVERITY_OPTIONS} />
            <label className="block">
              <span className="filter-label">
                <Search className="h-3 w-3 text-brand-500" /> Search stations
              </span>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="ID, location…"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-[12px] text-slate-700 shadow-sm outline-none transition-colors placeholder:text-slate-400 focus:border-brand-500"
                />
              </div>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table min-w-[1040px]">
            <thead>
              <tr>
                <th>
                  <button type="button" onClick={() => handleSort("station")} className="inline-flex items-center gap-1 hover:text-brand-600">
                    Station <ArrowUpDown className="h-2.5 w-2.5 opacity-60" />
                  </button>
                </th>
                <th>River</th>
                <th>Location</th>
                <th>Coordinates</th>
                <th>
                  <button type="button" onClick={() => handleSort("recorded")} className="inline-flex items-center gap-1 hover:text-brand-600">
                    Recorded <ArrowUpDown className="h-2.5 w-2.5 opacity-60" />
                  </button>
                </th>
                <th>Violation</th>
                <th>
                  <button type="button" onClick={() => handleSort("normalized")} className="inline-flex items-center gap-1 hover:text-brand-600">
                    Normalized <ArrowUpDown className="h-2.5 w-2.5 opacity-60" />
                  </button>
                </th>
                <th>
                  <button type="button" onClick={() => handleSort("correction")} className="inline-flex items-center gap-1 hover:text-brand-600">
                    Required reduction <ArrowUpDown className="h-2.5 w-2.5 opacity-60" />
                  </button>
                </th>
                <th>
                  <button type="button" onClick={() => handleSort("severity")} className="inline-flex items-center gap-1 hover:text-brand-600">
                    Severity <ArrowUpDown className="h-2.5 w-2.5 opacity-60" />
                  </button>
                </th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-12 text-center">
                    <SlidersHorizontal className="mx-auto h-5 w-5 text-slate-300" />
                    <p className="mt-2 text-[12px] font-semibold text-slate-500">No station records match</p>
                    <p className="mt-1 text-[10.5px] text-slate-400">
                      Adjust the river, year, compliance, severity, or search filters.
                    </p>
                  </td>
                </tr>
              )}
              {pageRows.map((row) => {
                const observation = observationMap.get(row.station.id) ?? null;
                return (
                  <tr key={row.station.id} className="group">
                    <td>
                      <button
                        type="button"
                        onClick={() => setSelectedStationId(row.station.id)}
                        className="font-display text-[11.5px] font-bold text-ink hover:text-brand-600"
                      >
                        {row.station.id}
                      </button>
                      <span className="ml-1.5 text-[9px] text-slate-400">#{row.station.number}</span>
                    </td>
                    <td>
                      <span className="rounded-md bg-slate-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-500 ring-1 ring-slate-200">
                        {row.station.river}
                      </span>
                    </td>
                    <td className="max-w-[210px]">
                      <span className="block truncate text-[11px] text-slate-600" title={row.station.location}>
                        {row.station.location}
                      </span>
                      <span className="block truncate text-[9px] text-slate-400">{row.station.municipality}</span>
                    </td>
                    <td>
                      {row.station.coordinatesVerified ? (
                        <span className="whitespace-nowrap text-[9.5px] tabular-nums text-slate-500">
                          {formatCoordinate(row.station.latitude, row.station.longitude)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] font-medium text-amber-700">
                          <AlertTriangle className="h-2.5 w-2.5" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="font-semibold tabular-nums text-slate-700">
                      {row.recorded !== null ? formatNumber(row.recorded, 3) : "—"}
                      {row.recorded !== null && <span className="ml-0.5 text-[8.5px] font-medium text-slate-400">mg/L</span>}
                    </td>
                    <td className="tabular-nums text-slate-500">
                      {observation ? formatNumber(observation.violationMagnitude, 3) : "—"}
                    </td>
                    <td className={classNames("font-semibold tabular-nums", row.normalized && row.normalized > 0 ? "text-rose-700" : "text-slate-600")}>
                      {row.normalized !== null ? formatNormalized(row.normalized) : "—"}
                    </td>
                    <td className="tabular-nums text-slate-500">
                      {row.correction !== null ? formatNumber(row.correction, 3) : "—"}
                    </td>
                    <td>
                      <SeverityBadge severity={row.severity} />
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedStationId(row.station.id)}
                          className="rounded-md px-1.5 py-1 text-[9.5px] font-semibold text-brand-600 transition-colors hover:bg-brand-50"
                        >
                          View
                        </button>
                        <Link
                          to={`/map?station=${row.station.id}&river=${row.station.river}&year=${year}`}
                          className="rounded-md px-1.5 py-1 text-[9.5px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-brand-600"
                        >
                          Map
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <p className="text-[10px] text-slate-400">
            Showing{" "}
            <strong className="font-semibold text-slate-600">
              {rows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, rows.length)}
            </strong>{" "}
            of {rows.length} station record{rows.length === 1 ? "" : "s"}
            {query && " · filtered by search"}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-brand-300 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                onClick={() => setPage(pageNumber)}
                className={classNames(
                  "h-7 min-w-7 rounded-lg px-1.5 text-[10px] font-semibold transition-colors",
                  pageNumber === safePage
                    ? "bg-brand-500 text-white"
                    : "border border-slate-200 bg-white text-slate-500 hover:border-brand-300 hover:text-brand-600",
                )}
              >
                {pageNumber}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-brand-300 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="card flex items-start gap-3 p-4">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <Target className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-[12px] font-semibold text-ink">Normalized first</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
              Station colors and rankings use normalized violations, so different parameters and
              magnitudes can be compared on the same relative scale.
            </p>
          </div>
        </div>
        <div className="card flex items-start gap-3 p-4">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-[12px] font-semibold text-ink">Verified coordinates</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
              Only Kematu and Taplan coordinates are plotted. Silway records are retained in the
              registry while their original coordinates await confirmation.
            </p>
          </div>
        </div>
        <div className="card flex items-start gap-3 p-4">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600 ring-1 ring-amber-100">
            <FlaskConical className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-[12px] font-semibold text-ink">Missing data stays missing</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
              Kematu and Taplan 2022 records are unavailable. They are displayed as “No Available
              Data,” excluded from percentages, and never replaced with zero.
            </p>
          </div>
        </div>
      </section>

      <Modal
        open={Boolean(selectedStation)}
        onClose={closeDetails}
        title={selectedStation ? `${selectedStation.id} · station record` : "Station record"}
        subtitle={selectedStation ? `${selectedStation.river} River · ${year}` : undefined}
        className="sm:max-w-xl"
      >
        {selectedStation && (
          <StationDetail
            station={selectedStation}
            observation={selectedObservation}
            year={year}
            className="min-h-[520px]"
          />
        )}
      </Modal>
    </div>
  );
}
