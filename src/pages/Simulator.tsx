import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  Download,
  Gauge,
  Info,
  Layers,
  MapPin,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingDown,
  Waves,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHero } from "../components/ui/PageHero";
import { PageBody } from "../components/ui/PageBody";
import { SelectField, SegmentedControl } from "../components/ui/SelectField";
import { SeverityBadge } from "../components/ui/SeverityBadge";
import { SectionCard } from "../components/ui/SectionCard";
import { ChartTooltip } from "../components/charts/ChartBits";
import { RiverMap } from "../components/map/RiverMap";
import { EmptyState } from "../components/ui/EmptyState";
import { getParameter, PARAMETERS } from "../data/parameters"
import { isParameterAvailable } from "../lib/waterQuality";
import {
  buildOptimization,
  filterObservations,
  getAvailableYears,
  getStations,
  RIVER_DETAILS,
  SEVERITY_HEX,
  YEARS,
  type OptimizationScenario,
  type RiverFilter,
} from "../data";
import type { Observation, ParameterId, River, Station } from "../data/types";
import {
  classNames,
  downloadCsv,
  formatNormalized,
  formatNumber,
  formatPercent,
} from "../lib/format";
import { trackEvent } from "../lib/firebase";

const CAPACITY_PRESETS = [0, 25, 50, 75, 100];

function getParameterOptions() {
  return PARAMETERS.map((parameter) => ({
    value: parameter.id,
    label: isParameterAvailable(parameter.id)
      ? `${parameter.short} · ${parameter.name}`
      : `${parameter.short} · No data in this build`,
    disabled: !isParameterAvailable(parameter.id),
  }));
}

interface SavedScenario {
  id: string;
  river: River;
  year: number;
  capacity: number;
  initialMax: number;
  simulatedMax: number;
  remainingNormalized: number;
  reductionPercent: number;
  savedAt: string;
}

const STORAGE_KEY = "rivex-saved-scenarios";

function readSavedScenarios(): SavedScenario[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SavedScenario[];
  } catch {
    return [];
  }
}

function isRiver(value: string | null): value is River {
  return value === "Kematu" || value === "Taplan" || value === "Silway";
}

function suggestedYear(river: River, requested: number | null, parameter: ParameterId = "tss"): number {
  const years = getAvailableYears(river, parameter);
  if (requested && years.includes(requested)) return requested;
  return years.includes(2023) ? 2023 : (years[years.length - 1] ?? 2023);
}

function simulatedObservation(result: OptimizationScenario["results"][number], scenario: OptimizationScenario): Observation {
  const parameter = getParameter(scenario.parameter);
  return {
    id: `${parameter.id}-${result.stationId}-${scenario.year}-simulated`,
    stationId: result.stationId,
    stationNumber: result.stationNumber,
    river: result.river,
    year: scenario.year,
    parameter: parameter.id,
    unit: parameter.unit,
    recordedValue: result.simulatedValue,
    guideline: parameter.max ?? parameter.min ?? 0,
    guidelineLabel: parameter.guidelineLabel,
    guidelineMin: parameter.min ?? null,
    guidelineMax: parameter.max ?? null,
    violationMagnitude: result.remainingValue,
    normalizedViolation: result.remainingNormalized,
    compliance: result.simulatedCompliance,
    severity: result.simulatedSeverity,
    requiredCorrection: result.remainingValue,
    correctionDirection: result.remainingValue > 0 ? "Decrease" : "None",
    targetValue: parameter.max ?? parameter.min ?? 0,
    provisional: false,
    period: "Hypothetical simulated conditions",
  };
}

export function Simulator() {
  const [searchParams, setSearchParams] = useSearchParams();
  const riverParam = searchParams.get("river");
  const yearParamRaw = searchParams.get("year");
  const yearParam = Number(yearParamRaw);
  const capacityParamRaw = searchParams.get("capacity");
  const capacityParam = Number(capacityParamRaw);

  const initialRiver: River = isRiver(riverParam) ? riverParam : "Taplan";
  const initialCapacity =
    capacityParamRaw !== null && Number.isFinite(capacityParam) && capacityParam >= 0 && capacityParam <= 100
      ? capacityParam
      : 50;

  const [river, setRiver] = useState<River>(initialRiver);
  const [year, setYear] = useState<number>(
    suggestedYear(initialRiver, Number.isFinite(yearParam) && yearParam >= 2021 ? yearParam : null),
  );
  const [parameter, setParameter] = useState<ParameterId>("tss");
  const [capacity, setCapacity] = useState(initialCapacity);
  const [saved, setSaved] = useState<SavedScenario[]>([]);
  const [justSaved, setJustSaved] = useState(false);
  const [hoveredStation, setHoveredStation] = useState<string | null>(null);

  useEffect(() => {
    setSaved(readSavedScenarios());
  }, []);

  useEffect(() => {
    if (!riverParam && !yearParamRaw && !searchParams.get("capacity")) return;
    if (isRiver(riverParam)) {
      setRiver(riverParam);
      setYear(suggestedYear(riverParam, Number.isFinite(yearParam) && yearParam >= 2021 ? yearParam : null));
    }
    if (Number.isFinite(yearParam) && YEARS.includes(yearParam)) {
      setYear(yearParam);
    }
    if (
      capacityParamRaw !== null &&
      Number.isFinite(capacityParam) &&
      capacityParam >= 0 &&
      capacityParam <= 100
    ) {
      setCapacity(capacityParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const scenario = useMemo(
    () => buildOptimization(river, year, capacity, parameter),
    [river, year, capacity, parameter],
  );
  const historicalObservations = useMemo(
    () => filterObservations({ river, year, parameter }),
    [river, year, parameter],
  );
  const activeParameter = getParameter(parameter);
  const simulatedObservations = useMemo(
    () => (scenario ? scenario.results.map((result) => simulatedObservation(result, scenario)) : []),
    [scenario],
  );
  const stations = useMemo(() => getStations(river), [river]);



  const chartData = useMemo(
    () =>
      scenario
        ? scenario.results.map((result) => ({
            station: result.stationId,
            initial: result.initialNormalized,
            remaining: result.remainingNormalized,
            initialValue: result.initialValue,
            simulatedValue: result.simulatedValue,
            severity: result.simulatedSeverity,
          }))
        : [],
    [scenario],
  );

  const updateParams = (nextRiver: River, nextYear: number, nextCapacity: number) => {
    setSearchParams({
      river: nextRiver,
      year: String(nextYear),
      capacity: String(nextCapacity),
    });
  };

  const handleRiverChange = (value: string) => {
    const nextRiver = value as River;
    const nextYear = suggestedYear(nextRiver, year, parameter);
    setRiver(nextRiver);
    setYear(nextYear);
    updateParams(nextRiver, nextYear, capacity);
  };

  const handleParameterChange = (value: string) => {
    const nextParameter = value as ParameterId;
    setParameter(nextParameter);
    const years = getAvailableYears(river, nextParameter);
    if (!years.includes(year)) {
      const nextYear = years.includes(2023) ? 2023 : (years[years.length - 1] ?? year);
      setYear(nextYear);
      updateParams(river, nextYear, capacity);
    }
  };

  const handleYearChange = (value: string) => {
    const nextYear = Number(value);
    setYear(nextYear);
    updateParams(river, nextYear, capacity);
  };

  const handleCapacityChange = (value: number) => {
    setCapacity(value);
    updateParams(river, year, value);
  };

  const resetScenario = () => {
    setRiver("Taplan");
    setYear(2023);
    setCapacity(50);
    setParameter("tss");
    updateParams("Taplan", 2023, 50);
  };

  const saveScenario = () => {
    if (!scenario) return;
    const entry: SavedScenario = {
      id: `${river}-${year}-${capacity}-${Date.now()}`,
      river,
      year,
      capacity,
      initialMax: scenario.summary.initialMaxValue,
      simulatedMax: scenario.summary.simulatedMaxValue,
      remainingNormalized: scenario.summary.remainingMaxNormalized,
      reductionPercent: scenario.summary.reductionPercent,
      savedAt: new Date().toISOString(),
    };
    const next = [entry, ...saved].slice(0, 8);
    setSaved(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
    trackEvent("save_simulation_scenario", {
      river,
      year,
      capacity,
      reduction: scenario.summary.reductionPercent,
    });
  };

  const removeSaved = (id: string) => {
    const next = saved.filter((entry) => entry.id !== id);
    setSaved(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const loadSaved = (entry: SavedScenario) => {
    setRiver(entry.river);
    setYear(entry.year);
    setCapacity(entry.capacity);
    updateParams(entry.river, entry.year, entry.capacity);
  };

  const exportResults = () => {
    if (!scenario) return;
    const rows: Array<Array<string | number>> = [
      [
        "Scenario ID",
        "River",
        "Year",
        "Parameter",
        "Capacity (%)",
        "Station ID",
        `Initial recorded value (${activeParameter.unit})`,
        "Initial normalized violation",
        `Minimum required correction (${activeParameter.unit})`,
        `Allocated ${activeParameter.id === "do" || activeParameter.type === "min" ? "increase" : "reduction"} (${activeParameter.unit})`,
        "Allocated normalized correction",
        `Simulated value (${activeParameter.unit})`,
        "Remaining normalized violation",
        "Simulated severity",
        "Simulated compliance",
        "Data source",
      ],
    ];
    for (const result of scenario.results) {
      rows.push([
        `${river}-${year}-${capacity}-${parameter}`,
        river,
        year,
        activeParameter.short,
        capacity,
        result.stationId,
        result.initialValue,
        formatNormalized(result.initialNormalized),
        result.requiredCorrection,
        result.allocatedReduction,
        formatNormalized(result.allocatedNormalized),
        result.simulatedValue,
        formatNormalized(result.remainingNormalized),
        result.simulatedSeverity,
        result.simulatedCompliance,
        "DENR-EMB Region XII · RiVex minimax model",
      ]);
    }
    rows.push([]);
    rows.push(["Summary", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""]);
    rows.push([`Initial maximum ${activeParameter.short}`, scenario.summary.initialMaxValue, activeParameter.unit]);
    rows.push(["Initial maximum normalized violation", formatNormalized(scenario.summary.initialMaxNormalized)]);
    rows.push([`Simulated maximum ${activeParameter.short}`, scenario.summary.simulatedMaxValue, activeParameter.unit]);
    rows.push(["Remaining maximum normalized violation", formatNormalized(scenario.summary.remainingMaxNormalized)]);
    rows.push(["Reduction in maximum violation (%)", scenario.summary.reductionPercent.toFixed(4)]);
    rows.push([
      "Stations reaching compliance",
      `${scenario.summary.complianceCount} of ${scenario.summary.stationCount}`,
    ]);

    downloadCsv(`rivex-optimization-${river.toLowerCase()}-${year}-${capacity}.csv`, rows);
    trackEvent("export_optimization", { river, year, capacity });
  };

  const yearOptions = [...YEARS].reverse().map((value) => ({
    value: String(value),
    label: String(value),
    disabled: !getAvailableYears(river, parameter).includes(value),
  }));

  const summary = scenario?.summary;

  return (
    <div>
      <PageHero
        compact
        eyebrow="Minimax optimization · correction planning"
        title="Correction Planning Simulator"
        description="Explore how a limited hypothetical correction capacity is shared across stations to reduce the largest remaining normalized violation. Results are precomputed by the RiVex minimax allocation model."
      />

      <PageBody fullBleed className="space-y-4">
      <section className="card card-pad space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SelectField
            label="River"
            icon={Waves}
            value={river}
            onChange={handleRiverChange}
            options={[
              { value: "Kematu", label: "Kematu River" },
              { value: "Taplan", label: "Taplan River" },
              { value: "Silway", label: "Silway River" },
            ]}
          />
          <SelectField
            label="Monitoring year"
            value={String(year)}
            onChange={handleYearChange}
            options={yearOptions}
          />
          <SelectField
            label="Water quality parameter"
            value={parameter}
            onChange={handleParameterChange}
            options={getParameterOptions()}
          />
          <div>
            <span className="filter-label">
              <SlidersHorizontal className="h-3 w-3 text-brand-500" /> Hypothetical correction capacity
            </span>
            <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm">
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={capacity}
                onChange={(event) => handleCapacityChange(Number(event.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-brand-500"
                aria-label="Hypothetical correction capacity"
              />
              <span className="w-10 shrink-0 text-right font-display text-[12px] font-bold tabular-nums text-brand-700">
                {capacity}%
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Capacity presets
            </span>
            <SegmentedControl
              size="sm"
              value={String(capacity)}
              onChange={(value) => handleCapacityChange(Number(value))}
              options={CAPACITY_PRESETS.map((preset) => ({
                value: String(preset),
                label: `${preset}%`,
              }))}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={saveScenario}
              disabled={!scenario}
              className={classNames("btn-secondary h-8 px-2.5 py-0 text-[10.5px]", justSaved && "border-emerald-300 text-emerald-700")}
            >
              {justSaved ? (
                <>
                  <BookmarkCheck className="h-3 w-3" /> Scenario saved
                </>
              ) : (
                <>
                  <Bookmark className="h-3 w-3" /> Save scenario
                </>
              )}
            </button>
            <button type="button" onClick={exportResults} disabled={!scenario} className="btn-secondary h-8 px-2.5 py-0 text-[10.5px]">
              <Download className="h-3 w-3" /> Export results
            </button>
            <button type="button" onClick={resetScenario} className="btn-secondary h-8 px-2.5 py-0 text-[10.5px]">
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 px-2.5 py-2 text-[10px] leading-relaxed text-slate-500">
          <strong className="font-semibold text-slate-600">Capacity meaning:</strong> 0% applies no
          correction, 25/50/75% apply one-quarter/half/three-quarters of the total normalized correction
          requirement, and 100% supplies enough capacity for every selected numerical correction. The
          value is a mathematical share, not money, equipment, or treatment resources.
        </div>
      </section>

      {!scenario ? (
        <section className="card p-6">
          <EmptyState
            icon={AlertTriangle}
            title="No available data for this scenario"
            description={`No ${activeParameter.short} records exist for the selected river and year. Choose another year with available monitoring data. Missing records are not treated as zero.`}
            action={
              <button type="button" onClick={resetScenario} className="btn-primary">
                <RotateCcw className="h-3.5 w-3.5" /> Load Taplan 2023 · 50%
              </button>
            }
          />
        </section>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <div className="stat-card">
              <p className="text-[9.5px] font-semibold uppercase leading-snug tracking-[0.08em] text-slate-500">
                Initial max recorded value
              </p>
              <p className="mt-2 font-display text-[23px] font-semibold leading-none tracking-[-0.04em] text-ink">
                {formatNumber(summary!.initialMaxValue, 2)}
              </p>
              <p className="mt-2 text-[9.5px] text-slate-400">{activeParameter.unit} · historical {activeParameter.short}</p>
            </div>
            <div className="stat-card">
              <p className="text-[9.5px] font-semibold uppercase leading-snug tracking-[0.08em] text-slate-500">
                Initial max normalized
              </p>
              <p className="mt-2 font-display text-[23px] font-semibold leading-none tracking-[-0.04em] text-ink">
                {formatNormalized(summary!.initialMaxNormalized)}
              </p>
              <p className="mt-2 text-[9.5px] text-slate-400">dimensionless</p>
            </div>
            <div className="stat-card">
              <p className="text-[9.5px] font-semibold uppercase leading-snug tracking-[0.08em] text-slate-500">
                Simulated max value
              </p>
              <p className="mt-2 font-display text-[23px] font-semibold leading-none tracking-[-0.04em] text-brand-700">
                {formatNumber(summary!.simulatedMaxValue, 3)}
              </p>
              <p className="mt-2 text-[9.5px] text-slate-400">{activeParameter.unit} · after allocation</p>
            </div>
            <div className="stat-card">
              <p className="text-[9.5px] font-semibold uppercase leading-snug tracking-[0.08em] text-slate-500">
                Remaining max normalized
              </p>
              <p className="mt-2 font-display text-[23px] font-semibold leading-none tracking-[-0.04em] text-ink">
                {formatNormalized(summary!.remainingMaxNormalized)}
              </p>
              <p className="mt-2 text-[9.5px] text-slate-400">dimensionless</p>
            </div>
            <div className="stat-card">
              <p className="text-[9.5px] font-semibold uppercase leading-snug tracking-[0.08em] text-slate-500">
                Reduction in max violation
              </p>
              <p
                className={classNames(
                  "mt-2 font-display text-[23px] font-semibold leading-none tracking-[-0.04em]",
                  summary!.reductionPercent > 0 ? "text-emerald-700" : "text-slate-500",
                )}
              >
                {formatPercent(summary!.reductionPercent, 2)}
              </p>
              <p className="mt-2 flex items-center gap-1 text-[9.5px] text-slate-400">
                <TrendingDown className="h-2.5 w-2.5" /> vs. initial maximum
              </p>
            </div>
            <div className="stat-card">
              <p className="text-[9.5px] font-semibold uppercase leading-snug tracking-[0.08em] text-slate-500">
                Stations reaching compliance
              </p>
              <p className="mt-2 font-display text-[23px] font-semibold leading-none tracking-[-0.04em] text-ink">
                {summary!.complianceCount}
                <span className="ml-1 text-[11px] font-semibold text-slate-400">
                  / {summary!.stationCount}
                </span>
              </p>
              <p className="mt-2 flex items-center gap-1 text-[9.5px] text-slate-400">
                <ShieldCheck className="h-2.5 w-2.5" /> {activeParameter.guidelineLabel}
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <SectionCard
              className="xl:col-span-8"
              title="Initial vs. remaining normalized violation"
              subtitle={`${RIVER_DETAILS[river].label} · ${year} · capacity ${capacity}%`}
              icon={<Gauge className="h-4 w-4" />}
              action={
                <div className="flex items-center gap-3 text-[9px] font-medium text-slate-400">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-3 rounded-full bg-brand-500" /> Initial
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-3 rounded-full bg-emerald-500" /> Remaining
                  </span>
                </div>
              }
            >
              <ResponsiveContainer width="100%" height={266}>
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -14, bottom: 0 }} barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="station"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10.5, fill: "#475569", fontWeight: 700 }}
                    dy={4}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#8a9bab" }}
                    width={46}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(46,120,174,0.05)" }}
                    content={
                      <ChartTooltip
                        digits={3}
                        extra={(payload) => (
                          <div className="space-y-0.5 text-[9.5px] text-slate-500">
                            <p>
                              Initial:{" "}
                              <strong className="text-slate-700">
                                {formatNumber(Number(payload.initialValue), 2)} {activeParameter.unit}
                              </strong>
                            </p>
                            <p>
                              Simulated:{" "}
                              <strong className="text-slate-700">
                                {formatNumber(Number(payload.simulatedValue), 2)} {activeParameter.unit}
                              </strong>
                            </p>
                          </div>
                        )}
                      />
                    }
                  />
                  <ReferenceLine y={0} stroke="#CBD5E1" />
                  <Legend wrapperStyle={{ display: "none" }} />
                  <Bar dataKey="initial" name="Initial normalized" fill="#2E78AE" radius={[4, 4, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="remaining" name="Remaining normalized" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={26}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.station}
                        fill={
                          entry.remaining === 0
                            ? SEVERITY_HEX.Compliant
                            : entry.severity === "No Data"
                              ? SEVERITY_HEX["No Data"]
                              : "#10B981"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <p className="mt-1 border-t border-slate-100 pt-2.5 text-[10px] leading-relaxed text-slate-400">
                Remaining bars show the normalized violation left after the hypothetical allocation. A
                remaining value of zero means the station reaches the {activeParameter.guidelineLabel} guideline.
              </p>
            </SectionCard>

            <SectionCard
              className="xl:col-span-4"
              title="Optimization result"
              subtitle={`${river} · ${year} · ${capacity}% capacity`}
              icon={<Sparkles className="h-4 w-4" />}
            >
              <div className="rounded-xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-brand-600">
                  Maximum normalized violation
                </p>
                <div className="mt-1 flex items-end justify-between gap-2">
                  <div>
                    <span className="font-display text-[13px] font-semibold text-slate-400 line-through decoration-rose-300">
                      {formatNormalized(summary!.initialMaxNormalized)}
                    </span>
                    <span className="ml-1.5 font-display text-[28px] font-semibold leading-none tracking-[-0.04em] text-ink">
                      {formatNormalized(summary!.remainingMaxNormalized)}
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9.5px] font-bold text-emerald-700 ring-1 ring-emerald-100">
                    −{formatPercent(summary!.reductionPercent, 2)}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-rose-100">
                  <span
                    className="block h-full rounded-full bg-emerald-500"
                    style={{ width: `${Math.min(100, summary!.reductionPercent)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[9px] text-slate-400">
                  {formatPercent(summary!.reductionPercent, 2)} reduction in the largest relative
                  violation.
                </p>
              </div>

              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-[10.5px]">
                  <span className="text-slate-500">Total required correction</span>
                  <span className="font-semibold tabular-nums text-slate-700">
                    {formatNumber(summary!.totalRequired, 2)} {activeParameter.unit}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-[10.5px]">
                  <span className="text-slate-500">Total allocated</span>
                  <span className="font-semibold tabular-nums text-slate-700">
                    {formatNumber(summary!.totalAllocated, 2)} {activeParameter.unit}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-[10.5px]">
                  <span className="text-slate-500">Capacity applied</span>
                  <span className="font-semibold tabular-nums text-slate-700">
                    {capacity}% · {formatNumber(summary!.totalAllocated, 2)} of{" "}
                    {formatNumber(summary!.totalRequired, 2)} {activeParameter.unit}
                  </span>
                </div>
              </div>

              <p className="mt-3 border-t border-slate-100 pt-2.5 text-[10px] leading-relaxed text-slate-500">
                {summary!.complianceCount === 0
                  ? `All ${summary!.stationCount} stations remain outside the ${activeParameter.guidelineLabel} ${activeParameter.short} guideline. Additional hypothetical capacity is needed for full compliance.`
                  : summary!.complianceCount === summary!.stationCount
                    ? `All ${summary!.stationCount} stations reach the ${activeParameter.guidelineLabel} guideline under this capacity.`
                    : `${summary!.complianceCount} of ${summary!.stationCount} stations reach the ${activeParameter.guidelineLabel} guideline. The remaining stations still require additional capacity.`}
              </p>
              <p className="mt-2 text-[9px] leading-relaxed text-slate-400">
                The model minimizes the largest remaining normalized violation by sharing capacity
                across stations above the allocation level. It does not model treatment technology,
                cost, or ecological response.
              </p>
            </SectionCard>
          </section>

          <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <SectionCard
              title="Historical conditions"
              subtitle={`Original ${activeParameter.short} · ${river} · ${year}`}
              icon={<MapPin className="h-4 w-4" />}
              action={
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[9px] font-semibold text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-500" /> Recorded
                </span>
              }
              noPadding
            >
              <div className="p-3">
                <RiverMap
                  stations={stations}
                  observations={historicalObservations}
                  river={river}
                  mapType="standard"
                  valueMode="recorded"
                  mini
                  showLegend={false}
                  showValues
                  className="h-[290px]"
                  onSelectStation={setHoveredStation}
                  selectedStationId={hoveredStation}
                  flyToSelected={false}
                />
                <div className="mt-2.5 flex items-center justify-between text-[9.5px]">
                  <span className="text-slate-400">
                    Max recorded:{" "}
                    <strong className="font-semibold text-slate-600">
                      {formatNumber(summary!.initialMaxValue, 2)} {activeParameter.unit}
                    </strong>
                  </span>
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-500">
                    Initial
                  </span>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="Simulated conditions"
              subtitle={`After ${capacity}% allocation · ${river} · ${year}`}
              icon={<Sparkles className="h-4 w-4" />}
              action={
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Simulated
                </span>
              }
              noPadding
            >
              <div className="p-3">
                <RiverMap
                  stations={stations}
                  observations={simulatedObservations}
                  river={river}
                  mapType="standard"
                  valueMode="recorded"
                  mini
                  showLegend={false}
                  showValues
                  className="h-[290px]"
                  onSelectStation={setHoveredStation}
                  selectedStationId={hoveredStation}
                  flyToSelected={false}
                />
                <div className="mt-2.5 flex items-center justify-between text-[9.5px]">
                  <span className="text-slate-400">
                    Max simulated:{" "}
                    <strong className="font-semibold text-slate-600">
                      {formatNumber(summary!.simulatedMaxValue, 3)} {activeParameter.unit}
                    </strong>
                  </span>
                  <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
                    Capacity {capacity}%
                  </span>
                </div>
              </div>
            </SectionCard>
          </section>

          <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <SectionCard
              title="Table 1 — numerical correction results"
              subtitle={`All values in ${activeParameter.unit}`}
              icon={<Calculator className="h-4 w-4" />}
              noPadding
            >
              <div className="overflow-x-auto">
                <table className="data-table min-w-[520px]">
                  <thead>
                    <tr>
                      <th>Station</th>
                      <th>Original value</th>
                      <th>Required correction</th>
                      <th>Allocated correction</th>
                      <th>Simulated value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scenario.results.map((result) => (
                      <tr key={result.stationId}>
                        <td className="font-display text-[11.5px] font-bold text-ink">{result.stationId}</td>
                        <td className="tabular-nums">{formatNumber(result.initialValue, 3)}</td>
                        <td className="tabular-nums text-slate-500">{formatNumber(result.requiredCorrection, 3)}</td>
                        <td className="tabular-nums text-brand-700">{formatNumber(result.allocatedReduction, 3)}</td>
                        <td className="font-semibold tabular-nums text-slate-700">{formatNumber(result.simulatedValue, 3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-[9.5px] leading-relaxed text-slate-400">
                Allocated correction is the share of the total capacity assigned to each station. The
                simulated value applies that allocation in the direction required by the parameter.
              </div>
            </SectionCard>

            <SectionCard
              title="Table 2 — normalized optimization results"
              subtitle="All values are dimensionless"
              icon={<Gauge className="h-4 w-4" />}
              noPadding
            >
              <div className="overflow-x-auto">
                <table className="data-table min-w-[560px]">
                  <thead>
                    <tr>
                      <th>Station</th>
                      <th>Initial normalized</th>
                      <th>Allocated normalized</th>
                      <th>Remaining normalized</th>
                      <th>Simulated severity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scenario.results.map((result) => (
                      <tr key={result.stationId}>
                        <td className="font-display text-[11.5px] font-bold text-ink">{result.stationId}</td>
                        <td className="tabular-nums text-slate-500">{formatNormalized(result.initialNormalized)}</td>
                        <td className="tabular-nums text-brand-700">{formatNormalized(result.allocatedNormalized)}</td>
                        <td className={classNames("font-semibold tabular-nums", result.remainingNormalized > 0 ? "text-rose-700" : "text-emerald-700")}>
                          {formatNormalized(result.remainingNormalized)}
                        </td>
                        <td>
                          <SeverityBadge severity={result.simulatedSeverity} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-[9.5px] leading-relaxed text-slate-400">
                Normalized values are relative to the {activeParameter.guidelineLabel} guideline. They are not
                concentrations and cannot be read in {activeParameter.unit}.
              </div>
            </SectionCard>
          </section>

          <section className="card p-4">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                <Info className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="font-display text-[13px] font-semibold text-ink">Interpretation</p>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-600">
                  With {capacity}% hypothetical correction capacity, the maximum normalized violation
                  changes from <strong className="font-semibold text-ink">{formatNormalized(summary!.initialMaxNormalized)}</strong>{" "}
                  to approximately{" "}
                  <strong className="font-semibold text-ink">{formatNormalized(summary!.remainingMaxNormalized)}</strong>,
                  a reduction of <strong className="font-semibold text-ink">{formatPercent(summary!.reductionPercent, 2)}</strong>.
                  {summary!.complianceCount === 0 ? (
                    <>
                      {" "}All {summary!.stationCount} stations still deviate from the adopted {activeParameter.guidelineLabel} {activeParameter.short}
                      guideline. Additional hypothetical capacity is required to reach full compliance.
                    </>
                  ) : summary!.complianceCount === summary!.stationCount ? (
                    <> All {summary!.stationCount} stations reach compliance under this capacity.</>
                  ) : (
                    <>
                      {" "}{summary!.complianceCount} of {summary!.stationCount} stations reach compliance;
                      the rest still deviate from the guideline.
                    </>
                  )}
                </p>
                <p className="mt-2 rounded-lg border border-amber-100 bg-amber-50/60 px-2.5 py-2 text-[10px] leading-relaxed text-amber-800">
                  This scenario is a theoretical numerical simulation. It does not represent funding,
                  equipment, construction, or an implemented river treatment program. Final scenarios
                  must be validated against the approved research model.
                </p>
              </div>
            </div>
          </section>

          {saved.length > 0 && (
            <section className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                <div>
                  <h2 className="card-title">Saved scenarios</h2>
                  <p className="mt-0.5 text-[10.5px] text-slate-500">
                    Stored locally in this browser · {saved.length} of 8
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSaved([]);
                    window.localStorage.removeItem(STORAGE_KEY);
                  }}
                  className="link-quiet text-[10px]"
                >
                  Clear all
                </button>
              </div>
              <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
                {saved.map((entry) => (
                  <div key={entry.id} className="flex flex-col gap-1.5 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[11.5px] font-bold text-ink">
                        {entry.river} · {entry.year}
                      </span>
                      <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[9px] font-bold text-brand-700 ring-1 ring-brand-100">
                        {entry.capacity}%
                      </span>
                    </div>
                    <p className="text-[9.5px] text-slate-400">
                      Max {formatNumber(entry.initialMax, 1)} → {formatNumber(entry.simulatedMax, 1)} {activeParameter.unit} ·
                      remaining {formatNormalized(entry.remainingNormalized)}
                    </p>
                    <div className="mt-auto flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => loadSaved(entry)}
                        className="text-[9.5px] font-semibold text-brand-600 hover:text-brand-800"
                      >
                        Load
                      </button>
                      <span className="h-2.5 w-px bg-slate-200" />
                      <button
                        type="button"
                        onClick={() => removeSaved(entry.id)}
                        className="text-[9.5px] font-semibold text-slate-400 hover:text-rose-600"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="card flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-[13px] font-semibold text-ink">Inspect the initial ranking</p>
              <p className="text-[10.5px] text-slate-500">
                Compare this optimized allocation with the uncorrected priority order.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`/priorities?river=${river}&year=${year}`} className="btn-secondary">
                <Target className="h-3.5 w-3.5 text-brand-500" /> Correction priorities
              </Link>
              <Link to={`/map?river=${river}&year=${year}`} className="btn-primary">
                <MapPin className="h-3.5 w-3.5" /> Open river map
              </Link>
            </div>
          </section>
        </>
      )}
      </PageBody>
    </div>
  );
}
