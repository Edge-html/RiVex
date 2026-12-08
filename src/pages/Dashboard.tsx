import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Database,
  Droplets,
  FlaskConical,
  Gauge,
  Layers,
  MapPin,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  Waves,
} from "lucide-react";
import { PageHero } from "../components/ui/PageHero";
import { PageBody } from "../components/ui/PageBody";
import { StatCard } from "../components/ui/StatCard";
import { SectionCard } from "../components/ui/SectionCard";
import { SelectField } from "../components/ui/SelectField";
import { SeverityBadge } from "../components/ui/SeverityBadge";
import { ComplianceDonut } from "../components/charts/ComplianceDonut";
import { TrendChart } from "../components/charts/TrendChart";
import { RiverMap } from "../components/map/RiverMap";
import { getParameter, PARAMETERS } from "../data/parameters"
import { isParameterAvailable } from "../lib/waterQuality";
import {
  ALL_RIVERS,
  ALL_YEARS,
  filterObservations,
  getStationPeaks,
  getStations,
  getYearlyAverages,
  RIVER_DETAILS,
  RIVERS,
  summarize,
  YEARS,
  type RiverFilter,
  type YearFilter,
} from "../data";
import { formatNormalized, formatNumber, formatPercent } from "../lib/format";
import type { Observation, ParameterId } from "../data/types";

const YEAR_OPTIONS = [
  { value: "All Years", label: "All years" },
  ...[...YEARS].reverse().map((value) => ({ value: String(value), label: String(value) })),
];

const RIVER_OPTIONS = [
  { value: "All Rivers", label: "All rivers" },
  { value: "Kematu", label: "Kematu River" },
  { value: "Taplan", label: "Taplan River" },
  { value: "Silway", label: "Silway River" },
];

function getParameterOptions() {
  return PARAMETERS.map((parameter) => ({
    value: parameter.id,
    label: isParameterAvailable(parameter.id)
      ? `${parameter.short} · ${parameter.name}`
      : `${parameter.short} · No data in this build`,
    disabled: !isParameterAvailable(parameter.id),
  }));
}

export function Dashboard() {
  const navigate = useNavigate();
  const [river, setRiver] = useState<RiverFilter>(ALL_RIVERS);
  const [year, setYear] = useState<YearFilter>(ALL_YEARS);
  const [parameter, setParameter] = useState<ParameterId>("tss");
  const activeParameter = getParameter(parameter);

  const observations = useMemo(
    () => filterObservations({ river, year, parameter }),
    [river, year, parameter],
  );

  const summary = useMemo(() => summarize(observations), [observations]);
  const trend = useMemo(() => getYearlyAverages(river, parameter), [river, parameter]);
  const peaks = useMemo(() => {
    const sorted =
      year === ALL_YEARS
        ? getStationPeaks(river, 5, parameter)
        : filterObservations({ river, year, parameter })
            .sort(
              (a, b) =>
                b.normalizedViolation - a.normalizedViolation ||
                a.stationId.localeCompare(b.stationId),
            )
            .slice(0, 5);
    return sorted;
  }, [river, year, parameter]);

  const mapYear = year === ALL_YEARS ? 2023 : year;
  const mapObservations = useMemo(
    () =>
      filterObservations({
        river,
        year: mapYear,
        parameter,
      }),
    [river, mapYear, parameter],
  );

  const mapStations = useMemo(
    () =>
      getStations(river).filter(
        (station) => station.coordinatesVerified && station.latitude !== null,
      ),
    [river],
  );

  const totalStations = river === ALL_RIVERS ? 18 : 6;
  const verifiedStations =
    river === ALL_RIVERS ? 12 : river === "Silway" ? 0 : 6;
  const noncomplianceRate = summary.total === 0 ? 0 : 100 - summary.complianceRate;
  const top = summary.highestObservation;

  const resetFilters = () => {
    setRiver(ALL_RIVERS);
    setYear(ALL_YEARS);
    setParameter("tss");
  };

  return (
    <div>
      <PageHero
        eyebrow="Region XII · Philippines · 2021–2025"
        title={
          <>
            Welcome to <span className="text-brand-600">RiVex</span>
          </>
        }
        description={`River water quality mapping and decision support. Explore historical ${activeParameter.short} conditions, identify guideline violations, and evaluate correction priorities across the Kematu, Taplan, and Silway Rivers.`}
      />

      <PageBody fullBleed className="space-y-4">
      <section className="card card-pad">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <SelectField
              label="River"
              icon={Waves}
              value={river}
              onChange={(value) => setRiver(value as RiverFilter)}
              options={RIVER_OPTIONS}
            />
            <SelectField
              label="Monitoring year"
              icon={CalendarDays}
              value={String(year)}
              onChange={(value) => setYear(value === "All Years" ? ALL_YEARS : Number(value))}
              options={YEAR_OPTIONS}
            />
            <SelectField
              label="Water quality parameter"
              icon={FlaskConical}
              value={parameter}
              onChange={(value) => setParameter(value as ParameterId)}
              options={getParameterOptions()}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 xl:pl-3">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[10.5px] font-semibold text-slate-500">
              <Layers className="h-3 w-3 text-brand-500" />
              {summary.total} observations selected
            </span>
            <button type="button" onClick={resetFilters} className="btn-secondary h-8 px-2.5 py-0 text-[11px]">
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </div>
        <p className="mt-2.5 border-t border-slate-100 pt-2.5 text-[10.5px] leading-relaxed text-slate-400">
          Filters update the compliance summary, normalized-violation overview, priority list, and map
          values. Missing river-years remain “No Available Data” and are excluded from percentages.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <StatCard
          label="Total rivers"
          value={river === ALL_RIVERS ? 3 : 1}
          unit={river === ALL_RIVERS ? "rivers" : "river"}
          hint={river === ALL_RIVERS ? "Kematu · Taplan · Silway" : RIVER_DETAILS[river].municipality}
          icon={Waves}
          tone="brand"
        />
        <StatCard
          label="Monitoring stations"
          value={totalStations}
          unit="stations"
          hint={`${verifiedStations} with verified coordinates`}
          icon={MapPin}
          tone="teal"
        />
        <StatCard
          label="Monitoring period"
          value={year === ALL_YEARS ? "2021–2025" : String(year)}
          hint={year === ALL_YEARS ? "Five-year historical record" : "Selected monitoring year"}
          icon={CalendarDays}
          tone="violet"
        />
        <StatCard
          label="Primary parameters"
          value={7}
          unit="computed"
          hint="TSS plus six workbook parameters"
          icon={FlaskConical}
          tone="brand"
        />
        <StatCard
          label={`Total ${activeParameter.short} observations`}
          value={summary.total}
          unit="observations"
          hint={
            river === ALL_RIVERS && year === ALL_YEARS
              ? "Finalized monitoring dataset"
              : "Matching the current filters"
          }
          icon={Database}
          tone="slate"
        />
        <StatCard
          label={`Noncompliant ${activeParameter.short} obs.`}
          value={summary.noncompliant}
          unit={`of ${summary.total}`}
          hint={`${formatPercent(noncomplianceRate, 2)} of selected observations`}
          icon={AlertTriangle}
          tone="red"
        />
        <StatCard
          label={`${activeParameter.short} noncompliance rate`}
          value={formatPercent(noncomplianceRate, 2)}
          hint={`Relative to the ${activeParameter.guidelineLabel} guideline`}
          icon={Gauge}
          tone="amber"
        />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-3"
          title={`${activeParameter.short} compliance status`}
          subtitle="Compliant vs. noncompliant observations"
          icon={<ShieldCheck className="h-4 w-4" />}
        >
          <ComplianceDonut summary={summary} />
        </SectionCard>

        <SectionCard
          className="xl:col-span-5"
          title={`Water quality trend (${activeParameter.short})`}
          subtitle={`Average ${activeParameter.short} across ${river === ALL_RIVERS ? "all monitoring stations" : RIVER_DETAILS[river].label}`}
          icon={<TrendingUp className="h-4 w-4" />}
          action={
            <span className="rounded-full border border-rose-100 bg-rose-50 px-2 py-1 text-[9px] font-semibold text-rose-600">
              Guideline · {activeParameter.guidelineLabel}
            </span>
          }
        >
          <div className="mb-1 flex items-center justify-between text-[9.5px] text-slate-400">
            <span>Average recorded value per year</span>
            <span>{activeParameter.unit}</span>
          </div>
          <TrendChart
            data={trend}
            unit={activeParameter.unit}
            valueLabel={`Average ${activeParameter.short}`}
            guideline={activeParameter.type === "range" ? null : activeParameter.max ?? activeParameter.min ?? null}
            guidelineLabel={activeParameter.guidelineLabel}
          />
          <div className="mt-1 flex items-start gap-1.5 border-t border-slate-100 pt-2.5 text-[10px] leading-relaxed text-slate-400">
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-brand-400" />
            Missing monitoring years are not connected. The series is shown for 2021–2025 regardless
            of the year filter.
          </div>
        </SectionCard>

        <SectionCard
          className="xl:col-span-4"
          title={`Priority stations (${activeParameter.short})`}
          subtitle={year === ALL_YEARS ? "Highest normalized violation per station" : `Top stations in ${year}`}
          icon={<Target className="h-4 w-4" />}
          action={
            <Link to="/priorities" className="link-quiet text-[10.5px]">
              Full ranking <ArrowRight className="h-3 w-3" />
            </Link>
          }
          noPadding
        >
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-9">#</th>
                  <th>Station</th>
                  <th>Year</th>
                  <th className="text-right">Normalized</th>
                  <th className="pr-4">Severity</th>
                </tr>
              </thead>
              <tbody>
                {peaks.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[11px] text-slate-400">
                      No available {activeParameter.short} observations for this selection.
                    </td>
                  </tr>
                )}
                {peaks.map((observation, index) => (
                  <tr key={`${observation.stationId}-${observation.year}`}>
                    <td>
                      <span className="grid h-5 w-5 place-items-center rounded-md bg-slate-100 text-[9.5px] font-bold text-slate-500">
                        {index + 1}
                      </span>
                    </td>
                    <td>
                      <Link
                        to={`/map?station=${observation.stationId}&river=${observation.river}&year=${observation.year}`}
                        className="group"
                      >
                        <span className="block font-display text-[11.5px] font-bold text-ink group-hover:text-brand-600">
                          {observation.stationId}
                        </span>
                        <span className="block text-[9.5px] text-slate-400">{observation.river}</span>
                      </Link>
                    </td>
                    <td className="text-[11px] tabular-nums">{observation.year}</td>
                    <td className="text-right font-semibold tabular-nums text-slate-700">
                      {formatNormalized(observation.normalizedViolation)}
                    </td>
                    <td className="pr-4">
                      <SeverityBadge severity={observation.severity} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-4"
          title="River map (overview)"
          subtitle={`Station severity · ${mapYear} ${activeParameter.short}`}
          icon={<MapPin className="h-4 w-4" />}
          action={
            <Link to="/map" className="link-quiet text-[10.5px]">
              Open map <ArrowRight className="h-3 w-3" />
            </Link>
          }
          noPadding
        >
          <div className="p-3">
            <RiverMap
              stations={mapStations}
              observations={mapObservations}
              river={river}
              mini
              showLegend={false}
              showValues={false}
              flyToSelected={false}
              mapType="standard"
              className="h-[228px]"
              onSelectStation={(stationId) => {
                const station = mapStations.find((entry) => entry.id === stationId);
                if (station)
                  navigate(`/map?station=${station.id}&river=${station.river}&year=${mapYear}`);
              }}
            />
            <div className="mt-2.5 flex items-start justify-between gap-3">
              <p className="text-[9.5px] leading-relaxed text-slate-400">
                {mapStations.length} of {totalStations} stations plotted ·{" "}
                {river === "Silway"
                  ? "Silway coordinates are pending verification."
                  : "Silway stations are not plotted until coordinates are verified."}
              </p>
              <span className="shrink-0 rounded-md bg-brand-50 px-1.5 py-0.5 text-[8.5px] font-semibold text-brand-600">
                {mapYear}
              </span>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          className="xl:col-span-4"
          title="Normalized violation overview"
          subtitle="Relative deviation from the adopted guideline"
          icon={<Gauge className="h-4 w-4" />}
        >
          <div className="rounded-xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-3">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-brand-600">
              Highest normalized violation
            </p>
            <div className="mt-1 flex items-end justify-between gap-2">
              <span className="font-display text-[30px] font-semibold leading-none tracking-[-0.05em] text-ink">
                {formatNormalized(summary.highestNormalized)}
              </span>
              {top && <SeverityBadge severity={top.severity} />}
            </div>
            <p className="mt-1.5 text-[10.5px] text-slate-500">
              {top ? (
                <>
                  {top.stationId} · {top.river} River · {top.year}
                </>
              ) : (
                "No available observations"
              )}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                Average normalized
              </p>
              <p className="mt-0.5 font-display text-[16px] font-semibold text-ink">
                {formatNormalized(summary.averageNormalized)}
              </p>
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                Highest parameter
              </p>
              <p className="mt-0.5 font-display text-[16px] font-semibold text-ink">{activeParameter.short}</p>
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                Compliant observations
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 font-display text-[16px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {summary.compliant}
              </p>
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                Noncompliant observations
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 font-display text-[16px] font-semibold text-rose-700">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                {summary.noncompliant}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[10px] text-slate-500">
            <Gauge className="h-3.5 w-3.5 shrink-0 text-brand-500" />
            Normalized values are dimensionless and are not measured units.
          </div>
        </SectionCard>

        <SectionCard
          className="xl:col-span-4"
          title="Interpretation"
          subtitle="What the selected results mean"
          icon={<Sparkles className="h-4 w-4" />}
        >
          {summary.total === 0 || !top ? (
            <p className="text-[11.5px] leading-relaxed text-slate-500">
              No available {activeParameter.short} observations match the current filters. Missing records are shown as
              “No Available Data” and are not replaced with zero.
            </p>
          ) : (
            <div className="space-y-2.5 text-[11.5px] leading-relaxed text-slate-600">
              <p>
                <strong className="font-semibold text-ink">
                  {summary.noncompliant} of {summary.total}
                </strong>{" "}
                selected {activeParameter.short} observations ({formatPercent(noncomplianceRate, 2)}) deviate from the adopted{" "}
                {activeParameter.guidelineLabel} guideline. {summary.compliant} observations complied.
              </p>
              <p>
                The highest normalized violation is{" "}
                <strong className="font-semibold text-ink">{formatNormalized(top.normalizedViolation)}</strong>{" "}
                at <strong className="font-semibold text-ink">{top.stationId}</strong> ({top.river} River,{" "}
                {top.year}), equivalent to{" "}
                {formatNumber(top.normalizedViolation * 100, 2)}% relative to the guideline.
                {top.provisional && " This record is provisional."}
              </p>
              <p className="rounded-lg border border-amber-100 bg-amber-50/60 px-2.5 py-2 text-[10.5px] text-amber-800">
                A normalized value of 0 means the guideline is met. Higher values indicate greater
                relative deviation — not a direct measure of ecological or human health risk.
              </p>
            </div>
          )}
        </SectionCard>
      </section>

      <section className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-[13px] font-semibold text-ink">Quick actions</p>
            <p className="text-[10px] text-slate-400">Move from mapping to decision support</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/map" className="btn-primary">
            <MapPin className="h-3.5 w-3.5" /> Explore river map
          </Link>
          <Link to="/stations" className="btn-secondary">
            <Waves className="h-3.5 w-3.5 text-brand-500" /> Monitoring stations
          </Link>
          <Link to="/trends" className="btn-secondary">
            <TrendingUp className="h-3.5 w-3.5 text-brand-500" /> Compare trends
          </Link>
          <Link to="/priorities" className="btn-secondary">
            <Target className="h-3.5 w-3.5 text-brand-500" /> Correction priorities
          </Link>
          <Link to="/simulator" className="btn-secondary">
            <SlidersHorizontal className="h-3.5 w-3.5 text-brand-500" /> Open simulator
          </Link>
        </div>
      </section>
      </PageBody>
    </div>
  );
}
