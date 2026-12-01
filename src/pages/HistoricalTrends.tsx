import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Download,
  DownloadCloud,
  FlaskConical,
  Gauge,
  Info,
  LineChart as LineChartIcon,
  Minus,
  TrendingDown,
  Waves,
} from "lucide-react";
import { PageHero } from "../components/ui/PageHero";
import { SelectField, SegmentedControl } from "../components/ui/SelectField";
import { SeverityBadge } from "../components/ui/SeverityBadge";
import { SectionCard } from "../components/ui/SectionCard";
import { ChartTooltip } from "../components/charts/ChartBits";
import { PARAMETERS } from "../data/parameters";
import {
  ALL_RIVERS,
  getObservation,
  getStationById,
  getStationSeries,
  getTrendInterpretation,
  RIVER_DETAILS,
  RIVERS,
  SEVERITY_HEX,
  STATIONS,
  type RiverFilter,
} from "../data";
import type { Observation, River } from "../data/types";
import {
  classNames,
  downloadCsv,
  formatNormalized,
  formatNumber,
  formatPercent,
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

const COMPARE_COLORS = ["#2E78AE", "#0F9F7A", "#F97316", "#9333EA"];

function availableYearsInRange(series: { year: number; observation: Observation | null }[]): number[] {
  return series.filter((point) => point.observation).map((point) => point.year);
}

function downloadSvg(ref: React.RefObject<HTMLDivElement | null>, filename: string) {
  const svg = ref.current?.querySelector("svg");
  if (!svg) return;
  const clone = svg.cloneNode(true) as SVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("style", "background:#ffffff;font-family:Inter,sans-serif");
  const blob = new Blob([new XMLSerializer().serializeToString(clone)], {
    type: "image/svg+xml;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

type ChartMode = "recorded" | "normalized" | "correction";

export function HistoricalTrends() {
  const [searchParams] = useSearchParams();
  const stationParam = searchParams.get("station");
  const riverParam = searchParams.get("river");
  const yearParam = Number(searchParams.get("year"));

  const initialStation = stationParam ? getStationById(stationParam) : undefined;
  const initialRiver: RiverFilter =
    initialStation?.river ??
    (riverParam && (RIVERS as string[]).includes(riverParam) ? (riverParam as River) : "Kematu");
  const defaultStation =
    initialStation ??
    getStationById("K5") ??
    STATIONS.find((station) => station.river === initialRiver) ??
    STATIONS[0];

  const [river, setRiver] = useState<RiverFilter>(initialRiver);
  const [stationId, setStationId] = useState(defaultStation.id);
  const [parameter, setParameter] = useState("tss");
  const [fromYear, setFromYear] = useState(2021);
  const [toYear, setToYear] = useState(
    Number.isFinite(yearParam) && yearParam >= 2021 && yearParam <= 2025 ? yearParam : 2025,
  );
  const [chartMode, setChartMode] = useState<ChartMode>("recorded");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const chartRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!stationParam && !riverParam) return;
    const station = stationParam ? getStationById(stationParam) : undefined;
    if (station) {
      setRiver(station.river);
      setStationId(station.id);
    } else if (riverParam && (RIVERS as string[]).includes(riverParam)) {
      setRiver(riverParam as RiverFilter);
      const next = STATIONS.find((entry) => entry.river === riverParam);
      if (next) setStationId(next.id);
    }
    if (Number.isFinite(yearParam) && yearParam >= 2021 && yearParam <= 2025) {
      setToYear(yearParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const station = getStationById(stationId) ?? STATIONS[0];
  const series = useMemo(
    () => getStationSeries(station.id, Math.min(fromYear, toYear), Math.max(fromYear, toYear)),
    [station.id, fromYear, toYear],
  );

  const validYears = availableYearsInRange(series);
  const chartData = series.map(({ year, observation }) => ({
    year: String(year),
    recorded: observation?.recordedValue ?? null,
    normalized: observation?.normalizedViolation ?? null,
    correction: observation?.requiredCorrection ?? null,
    compliance: observation?.compliance ?? "No Data",
    severity: observation?.severity ?? "No Data",
    provisional: observation?.provisional ?? false,
  }));

  const latest = validYears.length
    ? getObservation(station.id, validYears[validYears.length - 1])
    : null;
  const first = validYears.length ? getObservation(station.id, validYears[0]) : null;
  const highest = series.reduce<Observation | null>(
    (current, point) =>
      point.observation &&
      (!current || point.observation.normalizedViolation > current.normalizedViolation)
        ? point.observation
        : current,
    null,
  );
  const averageNormalized =
    validYears.length === 0
      ? 0
      : validYears.reduce(
          (sum, year) => sum + (getObservation(station.id, year)?.normalizedViolation ?? 0),
          0,
        ) / validYears.length;
  const interpretation = getTrendInterpretation(
    station.id,
    Math.min(fromYear, toYear),
    Math.max(fromYear, toYear),
  );

  const changePercent =
    first && latest && first.normalizedViolation > 0
      ? ((latest.normalizedViolation - first.normalizedViolation) / first.normalizedViolation) * 100
      : first && latest
        ? 0
        : null;

  const stationRiver = station.river;
  const compareCandidates = STATIONS.filter((entry) => entry.river === stationRiver);
  const activeCompareIds = [station.id, ...compareIds.filter((id) => id !== station.id)].slice(0, 4);

  const compareData = series.map(({ year }) => {
    const row: Record<string, string | number | null> = { year: String(year) };
    for (const id of activeCompareIds) {
      row[id] = getObservation(id, year)?.normalizedViolation ?? null;
    }
    return row;
  });

  const toggleCompare = (id: string) => {
    if (id === station.id) return;
    setCompareIds((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id].slice(0, 3),
    );
  };

  const handleRiverChange = (value: string) => {
    const nextRiver = value as RiverFilter;
    setRiver(nextRiver);
    const available = STATIONS.filter(
      (entry) => nextRiver === ALL_RIVERS || entry.river === nextRiver,
    );
    if (!available.some((entry) => entry.id === stationId)) {
      const next =
        available.find((entry) => entry.id === (nextRiver === "Kematu" ? "K5" : `${nextRiver[0]}1`)) ??
        available[0];
      if (next) setStationId(next.id);
    }
    setCompareIds([]);
  };

  const handleStationChange = (value: string) => {
    setStationId(value);
    const nextStation = getStationById(value);
    if (nextStation) setRiver(nextStation.river);
    setCompareIds([]);
  };

  const handleFromChange = (value: string) => {
    const next = Number(value);
    setFromYear(next);
    if (next > toYear) setToYear(next);
  };

  const handleToChange = (value: string) => {
    const next = Number(value);
    setToYear(next);
    if (next < fromYear) setFromYear(next);
  };

  const exportTrend = () => {
    const rows: Array<Array<string | number>> = [
      [
        "River",
        "Station ID",
        "Year",
        "Parameter",
        "Recorded value (mg/L)",
        "Guideline (mg/L)",
        "Violation magnitude (mg/L)",
        "Normalized violation",
        "Required correction (mg/L)",
        "Compliance",
        "Severity",
        "Provisional",
        "Monitoring period",
      ],
    ];
    for (const point of series) {
      const observation = point.observation;
      rows.push([
        station.river,
        station.id,
        point.year,
        "TSS",
        observation?.recordedValue ?? "",
        80,
        observation?.violationMagnitude ?? "",
        observation ? formatNormalized(observation.normalizedViolation) : "",
        observation?.requiredCorrection ?? "",
        observation?.compliance ?? "No Available Data",
        observation?.severity ?? "No Data",
        observation?.provisional ? "Yes" : "No",
        observation?.period ?? "",
      ]);
    }
    downloadCsv(`rivex-trend-${station.id}-${fromYear}-${toYear}.csv`, rows);
    trackEvent("export_trend_data", { station: station.id, fromYear, toYear });
  };

  const stationOptions = STATIONS.filter(
    (entry) => river === ALL_RIVERS || entry.river === river,
  ).map((entry) => ({
    value: entry.id,
    label: river === ALL_RIVERS ? `${entry.id} · ${entry.river} River` : `${entry.id} · ${entry.location}`,
  }));

  const directionTone =
    interpretation.direction === "Declining"
      ? "emerald"
      : interpretation.direction === "Rising"
        ? "rose"
        : interpretation.direction === "Stable"
          ? "amber"
          : "slate";

  const directionClass = {
    emerald: "border-emerald-100 bg-emerald-50/70 text-emerald-800",
    rose: "border-rose-100 bg-rose-50/70 text-rose-800",
    amber: "border-amber-100 bg-amber-50/70 text-amber-800",
    slate: "border-slate-200 bg-slate-50 text-slate-600",
  }[directionTone];

  const DirectionIcon =
    interpretation.direction === "Declining"
      ? TrendingDown
      : interpretation.direction === "Rising"
        ? ArrowUpRight
        : interpretation.direction === "Stable"
          ? Minus
          : Info;

  const missingYears = series.filter((point) => !point.observation).map((point) => point.year);
  const provisionalYears = series
    .filter((point) => point.observation?.provisional)
    .map((point) => point.year);

  return (
    <div className="space-y-4">
      <PageHero
        compact
        eyebrow="Historical monitoring · 2021–2025"
        title="Historical Trends"
        description="Analyze long-term water quality trends across rivers and stations. Compare recorded values against the adopted guideline and track normalized violations through time."
      >
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50/80 px-2.5 py-1 text-[10px] font-semibold text-brand-700">
            <LineChartIcon className="h-3 w-3" /> Trend lines skip missing years
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
            <FlaskConical className="h-3 w-3 text-brand-500" /> TSS · guideline 80 mg/L
          </span>
        </div>
      </PageHero>

      <section className="card card-pad">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <SelectField label="River" icon={Waves} value={river} onChange={handleRiverChange} options={RIVER_OPTIONS} />
          <SelectField
            label="Monitoring station"
            icon={CalendarDays}
            value={stationId}
            onChange={handleStationChange}
            options={stationOptions}
            className="lg:col-span-2"
          />
          <SelectField label="Parameter" value={parameter} onChange={setParameter} options={PARAMETER_OPTIONS} />
          <SelectField
            label="From year"
            value={String(fromYear)}
            onChange={handleFromChange}
            options={[2021, 2022, 2023, 2024, 2025].map((year) => ({ value: String(year), label: String(year) }))}
          />
          <SelectField
            label="To year"
            value={String(Math.max(fromYear, toYear))}
            onChange={handleToChange}
            options={[2021, 2022, 2023, 2024, 2025].map((year) => ({
              value: String(year),
              label: String(year),
              disabled: year < fromYear,
            }))}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-[10px] text-slate-400">
            {RIVER_DETAILS[stationRiver].label} · {station.location}
            {!station.coordinatesVerified && " · coordinates pending verification"}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => downloadSvg(chartRef, `rivex-trend-${station.id}.svg`)}
              className="btn-secondary h-8 px-2.5 py-0 text-[10.5px]"
            >
              <DownloadCloud className="h-3 w-3" /> Download graph
            </button>
            <button type="button" onClick={exportTrend} className="btn-secondary h-8 px-2.5 py-0 text-[10.5px]">
              <Download className="h-3 w-3" /> Export trend data
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="stat-card">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Latest recorded TSS
          </p>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="font-display text-[24px] font-semibold text-ink">
              {latest ? formatNumber(latest.recordedValue, 2) : "—"}
            </span>
            <span className="text-[10px] text-slate-400">mg/L</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            {latest ? <SeverityBadge severity={latest.severity} /> : null}
            <span className="text-[9.5px] text-slate-400">{latest ? latest.year : "No Available Data"}</span>
          </div>
        </div>
        <div className="stat-card">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Highest normalized
          </p>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="font-display text-[24px] font-semibold text-ink">
              {highest ? formatNormalized(highest.normalizedViolation) : "—"}
            </span>
          </div>
          <p className="mt-1.5 text-[9.5px] text-slate-400">
            {highest ? `${highest.year} · ${highest.severity}` : "No available records"}
          </p>
        </div>
        <div className="stat-card">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Average normalized
          </p>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="font-display text-[24px] font-semibold text-ink">
              {validYears.length ? formatNormalized(averageNormalized) : "—"}
            </span>
          </div>
          <p className="mt-1.5 text-[9.5px] text-slate-400">
            {validYears.length} valid year{validYears.length === 1 ? "" : "s"} in range
          </p>
        </div>
        <div className="stat-card">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Required correction
          </p>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="font-display text-[24px] font-semibold text-ink">
              {latest ? formatNumber(latest.requiredCorrection, 2) : "—"}
            </span>
            <span className="text-[10px] text-slate-400">mg/L</span>
          </div>
          <p className="mt-1.5 text-[9.5px] text-slate-400">
            {latest ? `${latest.year} · target ${latest.targetValue} mg/L` : "No available records"}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-8"
          title={`${station.id} · ${station.river} River — TSS trend`}
          subtitle={`${Math.min(fromYear, toYear)}–${Math.max(fromYear, toYear)} monitoring series`}
          icon={<LineChartIcon className="h-4 w-4" />}
          action={
            <SegmentedControl
              size="sm"
              value={chartMode}
              onChange={(value) => setChartMode(value as ChartMode)}
              options={[
                { value: "recorded", label: "Recorded" },
                { value: "normalized", label: "Normalized" },
                { value: "correction", label: "Corrections" },
              ]}
            />
          }
        >
          <div ref={chartRef}>
            <div className="mb-1 flex items-center justify-between text-[9.5px] text-slate-400">
              <span>
                {chartMode === "recorded"
                  ? "Recorded TSS concentration vs. guideline"
                  : chartMode === "normalized"
                    ? "Normalized violation (0 = compliant)"
                    : "Minimum required TSS correction"}
              </span>
              <span>{chartMode === "normalized" ? "dimensionless" : "mg/L"}</span>
            </div>

            {chartMode === "recorded" && (
              <ResponsiveContainer width="100%" height={278}>
                <LineChart data={chartData} margin={{ top: 12, right: 14, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 10.5, fill: "#708699" }} dy={4} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#8a9bab" }} width={46} />
                  <Tooltip
                    content={
                      <ChartTooltip
                        unit="mg/L"
                        digits={2}
                        extra={(payload) => (
                          <div className="space-y-0.5 text-[9.5px] text-slate-500">
                            <p>Normalized: <strong className="text-slate-700">{formatNormalized(Number(payload.normalized))}</strong></p>
                            <p>Status: <strong className="text-slate-700">{String(payload.compliance)}</strong></p>
                          </div>
                        )}
                      />
                    }
                    cursor={{ stroke: "#2E78AE", strokeOpacity: 0.18 }}
                  />
                  <ReferenceLine
                    y={80}
                    stroke="#E11D48"
                    strokeDasharray="5 4"
                    strokeWidth={1.2}
                    label={{ value: "80 mg/L", position: "insideBottomRight", fill: "#be123c", fontSize: 9, fontWeight: 600 }}
                  />
                  <Line
                    type="linear"
                    dataKey="recorded"
                    name="Recorded TSS"
                    stroke="#2E78AE"
                    strokeWidth={2.4}
                    connectNulls={false}
                    dot={{ r: 3.6, fill: "#fff", stroke: "#2E78AE", strokeWidth: 2 }}
                    activeDot={{ r: 5.5, fill: "#2E78AE", stroke: "#fff", strokeWidth: 2.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}

            {chartMode === "normalized" && (
              <ResponsiveContainer width="100%" height={278}>
                <LineChart data={chartData} margin={{ top: 12, right: 14, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 10.5, fill: "#708699" }} dy={4} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#8a9bab" }} width={46} />
                  <Tooltip
                    content={
                      <ChartTooltip
                        digits={3}
                        extra={(payload) => (
                          <p className="text-[9.5px] text-slate-500">
                            Recorded: <strong className="text-slate-700">{Number(payload.recorded).toFixed(2)} mg/L</strong>
                          </p>
                        )}
                      />
                    }
                    cursor={{ stroke: "#2E78AE", strokeOpacity: 0.18 }}
                  />
                  <ReferenceLine
                    y={0}
                    stroke="#94A3B8"
                    strokeDasharray="4 4"
                    label={{ value: "No violation", position: "insideBottomRight", fill: "#64748b", fontSize: 9, fontWeight: 600 }}
                  />
                  <Line
                    type="linear"
                    dataKey="normalized"
                    name="Normalized violation"
                    stroke="#7C3AED"
                    strokeWidth={2.4}
                    connectNulls={false}
                    dot={{ r: 3.6, fill: "#fff", stroke: "#7C3AED", strokeWidth: 2 }}
                    activeDot={{ r: 5.5, fill: "#7C3AED", stroke: "#fff", strokeWidth: 2.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}

            {chartMode === "correction" && (
              <ResponsiveContainer width="100%" height={278}>
                <BarChart data={chartData} margin={{ top: 12, right: 14, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 10.5, fill: "#708699" }} dy={4} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#8a9bab" }} width={46} />
                  <Tooltip
                    content={<ChartTooltip unit="mg/L" digits={2} valueLabel="Required correction" />}
                    cursor={{ fill: "rgba(46,120,174,0.05)" }}
                  />
                  <Bar dataKey="correction" name="Required correction" radius={[5, 5, 0, 0]} maxBarSize={46}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.year}
                        fill={entry.severity === "No Data" ? "#CBD5E1" : SEVERITY_HEX[entry.severity as keyof typeof SEVERITY_HEX]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.09em] text-slate-400">
              Compliance status over time
            </p>
            <div className="flex items-center gap-1 overflow-x-auto">
              {series.map((point) => (
                <div key={point.year} className="flex min-w-[72px] flex-1 flex-col items-center gap-1">
                  <span className="text-[9px] font-semibold text-slate-400">{point.year}</span>
                  <span
                    className="h-1.5 w-full rounded-full"
                    style={{
                      backgroundColor: point.observation
                        ? SEVERITY_HEX[point.observation.severity]
                        : "#E2E8F0",
                    }}
                  />
                  <span className="text-[8.5px] text-slate-400">
                    {point.observation ? point.observation.compliance : "No available data"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>

        <SectionCard
          className="xl:col-span-4"
          title="Trend interpretation"
          subtitle={`${station.id} · ${station.river} River`}
          icon={<SparklesIcon />}
        >
          <div className={classNames("flex items-start gap-2.5 rounded-xl border p-3", directionClass)}>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/70">
              <DirectionIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-[13px] font-semibold">
                {interpretation.direction === "Insufficient data"
                  ? "Insufficient data"
                  : `${interpretation.direction} trend${interpretation.direction === "Declining" ? " (improving)" : interpretation.direction === "Rising" ? " (worsening)" : ""}`}
              </p>
              <p className="mt-1 text-[10px] leading-relaxed opacity-80">
                {interpretation.direction === "Declining"
                  ? "TSS concentrations and normalized violations are lower than at the start of the selected range."
                  : interpretation.direction === "Rising"
                    ? "TSS concentrations and normalized violations increased over the selected range."
                    : interpretation.direction === "Stable"
                      ? "No meaningful change was detected across the available records."
                      : "At least two valid records are required to evaluate a trend."}
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-1.5">
            {first && latest ? (
              <>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-[10.5px]">
                  <span className="text-slate-500">Recorded TSS</span>
                  <span className="font-semibold text-slate-700">
                    {formatNumber(first.recordedValue, 2)} → {formatNumber(latest.recordedValue, 2)} mg/L
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-[10.5px]">
                  <span className="text-slate-500">Normalized violation</span>
                  <span className="font-semibold text-slate-700">
                    {formatNormalized(first.normalizedViolation)} → {formatNormalized(latest.normalizedViolation)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-[10.5px]">
                  <span className="text-slate-500">Change in normalized violation</span>
                  <span
                    className={classNames(
                      "font-semibold",
                      (changePercent ?? 0) < 0 ? "text-emerald-700" : (changePercent ?? 0) > 0 ? "text-rose-700" : "text-slate-700",
                    )}
                  >
                    {changePercent === null ? "—" : `${changePercent > 0 ? "+" : ""}${formatPercent(changePercent, 2).replace("%", "")}%`}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-[10.5px]">
                  <span className="text-slate-500">Direction</span>
                  <span className="flex items-center gap-1 font-semibold text-slate-700">
                    {(changePercent ?? 0) < 0 ? <ArrowDownRight className="h-3 w-3 text-emerald-600" /> : <ArrowUpRight className="h-3 w-3" />}
                    {(changePercent ?? 0) < 0 ? "Decreasing" : (changePercent ?? 0) > 0 ? "Increasing" : "Stable"}
                  </span>
                </div>
              </>
            ) : (
              <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-[10.5px] text-slate-500">
                Not enough valid measurements in the selected range to compute a trend.
              </p>
            )}
          </div>

          <p className="mt-3 border-t border-slate-100 pt-2.5 text-[10px] leading-relaxed text-slate-500">
            {first && latest
              ? `The recorded TSS concentration ${latest.recordedValue < first.recordedValue ? "decreased" : latest.recordedValue > first.recordedValue ? "increased" : "remained stable"} from ${formatNumber(first.recordedValue, 2)} mg/L in ${first.year} to ${formatNumber(latest.recordedValue, 2)} mg/L in ${latest.year}. The normalized violation changed from ${formatNormalized(first.normalizedViolation)} to ${formatNormalized(latest.normalizedViolation)}. ${latest.normalizedViolation === 0 ? `The ${latest.year} result meets the adopted 80 mg/L guideline.` : `The ${latest.year} result remains above the adopted 80 mg/L guideline.`}`
              : "Add records by selecting a different station or year range."}
          </p>
          <p className="mt-2 text-[9px] leading-relaxed text-slate-400">
            Graph lines are not connected across missing monitoring years. Normalized values are
            relative to the adopted guideline and are not mg/L.
          </p>
        </SectionCard>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-7"
          title="Compare monitoring stations"
          subtitle={`Normalized violations · ${station.river} River`}
          icon={<Gauge className="h-4 w-4" />}
        >
          <div className="mb-3 flex flex-wrap gap-1.5">
            {compareCandidates.map((entry) => {
              const active = activeCompareIds.includes(entry.id);
              const colorIndex = activeCompareIds.indexOf(entry.id);
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => toggleCompare(entry.id)}
                  disabled={entry.id === station.id}
                  className={classNames(
                    "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[9.5px] font-semibold transition-colors",
                    active
                      ? "border-brand-200 bg-brand-50 text-brand-700"
                      : "border-slate-200 bg-white text-slate-500 hover:border-brand-200",
                    entry.id === station.id && "cursor-default border-brand-300 bg-brand-100 text-brand-800",
                  )}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: colorIndex >= 0 ? COMPARE_COLORS[colorIndex] : "#CBD5E1" }}
                  />
                  {entry.id}
                </button>
              );
            })}
          </div>
          <ResponsiveContainer width="100%" height={214}>
            <LineChart data={compareData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#708699" }} dy={4} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#8a9bab" }} width={42} />
              <Tooltip content={<ChartTooltip digits={3} />} cursor={{ stroke: "#2E78AE", strokeOpacity: 0.18 }} />
              <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="4 4" />
              {activeCompareIds.map((id, index) => (
                <Line
                  key={id}
                  type="linear"
                  dataKey={id}
                  name={id}
                  stroke={COMPARE_COLORS[index]}
                  strokeWidth={2}
                  connectNulls={false}
                  dot={{ r: 2.8, fill: "#fff", stroke: COMPARE_COLORS[index], strokeWidth: 1.6 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
          <p className="mt-2 text-[9.5px] text-slate-400">
            Select up to four stations within {station.river} River. Missing years remain gaps and are
            excluded from the comparison.
          </p>
        </SectionCard>

        <SectionCard
          className="xl:col-span-5"
          title={`TSS summary · ${station.id}`}
          subtitle={`${Math.min(fromYear, toYear)}–${Math.max(fromYear, toYear)}`}
          icon={<Info className="h-4 w-4" />}
        >
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">Initial value</p>
              <p className="mt-0.5 font-display text-[16px] font-semibold text-ink">
                {first ? `${formatNumber(first.recordedValue, 2)}` : "—"}
                <span className="ml-1 text-[9px] font-medium text-slate-400">mg/L · {first?.year ?? "—"}</span>
              </p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">Latest value</p>
              <p className="mt-0.5 font-display text-[16px] font-semibold text-ink">
                {latest ? `${formatNumber(latest.recordedValue, 2)}` : "—"}
                <span className="ml-1 text-[9px] font-medium text-slate-400">mg/L · {latest?.year ?? "—"}</span>
              </p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">Initial normalized</p>
              <p className="mt-0.5 font-display text-[16px] font-semibold text-ink">
                {first ? formatNormalized(first.normalizedViolation) : "—"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">Latest normalized</p>
              <p
                className={classNames(
                  "mt-0.5 font-display text-[16px] font-semibold",
                  latest && latest.normalizedViolation > 0 ? "text-rose-700" : "text-emerald-700",
                )}
              >
                {latest ? formatNormalized(latest.normalizedViolation) : "—"}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-lg border border-brand-100 bg-brand-50/60 px-2.5 py-2">
            <span className="text-[10px] text-slate-500">Change in normalized violation</span>
            <span
              className={classNames(
                "flex items-center gap-1 text-[12px] font-semibold",
                (changePercent ?? 0) < 0 ? "text-emerald-700" : (changePercent ?? 0) > 0 ? "text-rose-700" : "text-slate-700",
              )}
            >
              {(changePercent ?? 0) < 0 ? <ArrowDownRight className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
              {changePercent === null ? "—" : `${changePercent > 0 ? "+" : ""}${changePercent.toFixed(2)}%`}
            </span>
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
            {latest
              ? latest.normalizedViolation === 0
                ? `The latest available record (${latest.year}) complies with the TSS guideline.`
                : `The latest available record (${latest.year}) requires a theoretical reduction of ${formatNumber(latest.requiredCorrection, 2)} mg/L to meet the guideline.`
              : "No valid records are available in this range."}
          </p>
        </SectionCard>

        <SectionCard
          className="xl:col-span-12"
          title="Year-by-year records"
          subtitle={`${station.id} · ${station.river} River · TSS`}
          icon={<CalendarDays className="h-4 w-4" />}
          action={
            <Link to={`/map?station=${station.id}&river=${station.river}&year=${latest?.year ?? toYear}`} className="link-quiet text-[10.5px]">
              View station on map <ArrowRight className="h-3 w-3" />
            </Link>
          }
          noPadding
        >
          <div className="overflow-x-auto">
            <table className="data-table min-w-[760px]">
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Recorded value</th>
                  <th>Guideline</th>
                  <th>Required correction</th>
                  <th>Normalized violation</th>
                  <th>Compliance</th>
                  <th>Severity</th>
                </tr>
              </thead>
              <tbody>
                {series.map(({ year, observation }) => (
                  <tr key={year}>
                    <td className="font-semibold text-slate-700">{year}</td>
                    <td className="tabular-nums">
                      {observation ? `${formatNumber(observation.recordedValue, 3)} mg/L` : "No Available Data"}
                    </td>
                    <td className="text-slate-400">80 mg/L</td>
                    <td className="tabular-nums">
                      {observation ? `${formatNumber(observation.requiredCorrection, 3)} mg/L` : "—"}
                    </td>
                    <td className="font-semibold tabular-nums">
                      {observation ? formatNormalized(observation.normalizedViolation) : "—"}
                    </td>
                    <td>
                      {observation ? (
                        <span
                          className={classNames(
                            "badge text-[9px]",
                            observation.compliance === "Compliant"
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
                              : "bg-rose-50 text-rose-700 ring-rose-100",
                          )}
                        >
                          {observation.compliance}
                        </span>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-500 ring-slate-200">No Available Data</span>
                      )}
                    </td>
                    <td>
                      <SeverityBadge severity={observation?.severity ?? "No Data"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-[9.5px] leading-relaxed text-slate-400">
            {missingYears.length > 0
              ? `No records are available for ${missingYears.join(", ")}. These rows are not replaced with zero.`
              : "All years in the selected range have valid records."}
            {provisionalYears.length > 0 &&
              ` Provisional records: ${provisionalYears.join(", ")} — subject to confirmation.`}
          </div>
        </SectionCard>
      </section>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="card p-4">
          <p className="flex items-center gap-1.5 font-display text-[12px] font-semibold text-ink">
            <FlaskConical className="h-3.5 w-3.5 text-brand-500" /> Data notes
          </p>
          <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-slate-500">
            <li>• Kematu and Taplan 2022 data are unavailable in the supplied records.</li>
            <li>• Taplan 2024 was calculated from January–November records.</li>
            <li>• Taplan 2025 covers July–December monitoring.</li>
            <li>• Missing data is displayed as “No Available Data,” never zero.</li>
          </ul>
        </div>
        <div className="card p-4">
          <p className="flex items-center gap-1.5 font-display text-[12px] font-semibold text-ink">
            <Waves className="h-3.5 w-3.5 text-brand-500" /> Comparison guidance
          </p>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Compare normalized violations rather than raw measurements when comparing different
            parameters. Normalized values are dimensionless, while recorded values carry units such as
            mg/L.
          </p>
        </div>
        <div className="card p-4">
          <p className="flex items-center gap-1.5 font-display text-[12px] font-semibold text-ink">
            <Info className="h-3.5 w-3.5 text-brand-500" /> Interpretation limits
          </p>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Historical trends describe monitoring records only. Conditions are not interpolated between
            stations or missing years, and a compliant parameter is not proof that the river is safe for
            human use.
          </p>
        </div>
      </section>
    </div>
  );
}

function SparklesIcon() {
  return (
    <span className="relative grid h-4 w-4 place-items-center">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
        <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
      </svg>
    </span>
  );
}
