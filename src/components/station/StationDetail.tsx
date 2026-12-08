import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  CornerDownRight,
  FlaskConical,
  Info,
  ListChecks,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  X,
} from "lucide-react";
import type { Observation, Severity, Station } from "../../data/types";
import {
  getSuggestedActions,
  SEVERITY_BADGE_CLASS,
  SEVERITY_HEX,
} from "../../data";
import { getParameter } from "../../data/parameters";
import { SeverityBadge } from "../ui/SeverityBadge";
import {
  classNames,
  formatCoordinate,
  formatNormalized,
  formatNumber,
} from "../../lib/format";

interface StationDetailProps {
  station: Station;
  observation: Observation | null;
  year: number;
  onClose?: () => void;
  onViewParameters?: () => void;
  className?: string;
}

function MiniMetric({
  label,
  value,
  unit,
  tone = "default",
}: {
  label: string;
  value: string;
  unit?: string;
  tone?: "default" | "danger" | "success";
}) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
      <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
        {label}
      </p>
      <p
        className={classNames(
          "mt-0.5 text-[13px] font-semibold tabular-nums",
          tone === "danger" && "text-rose-700",
          tone === "success" && "text-emerald-700",
          tone === "default" && "text-ink",
        )}
      >
        {value}
        {unit && <span className="ml-0.5 text-[9px] font-medium text-slate-400">{unit}</span>}
      </p>
    </div>
  );
}

export function StationDetail({
  station,
  observation,
  year,
  onClose,
  onViewParameters,
  className,
}: StationDetailProps) {
  const severity: Severity = observation?.severity ?? "No Data";
  const parameter = getParameter(observation?.parameter ?? "tss");
  const unit = observation?.unit ?? parameter.unit;
  const severityColor = SEVERITY_HEX[severity];
  const suggestedActions = getSuggestedActions(severity, parameter);
  const isVerified = station.coordinatesVerified;

  return (
    <div className={classNames("flex min-h-0 flex-col bg-white", className)}>
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-3.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-[12px] font-bold text-white shadow-sm"
            style={{ backgroundColor: severityColor }}
          >
            {station.id}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="font-display text-[14px] font-semibold leading-tight text-ink">
                {station.id} · {station.river} River
              </h3>
              {isVerified ? (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[8.5px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                  <CheckCircle2 className="h-2.5 w-2.5" /> Verified
                </span>
              ) : (
                <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[8.5px] font-semibold text-amber-700 ring-1 ring-amber-100">
                  Coordinates pending
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-[10.5px] text-slate-500" title={station.location}>
              {station.location} · {station.municipality}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close station details"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-slate-100 px-2.5 py-2">
            <p className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              <MapPin className="h-2.5 w-2.5 text-brand-500" /> Coordinates
            </p>
            <p className="mt-0.5 text-[10px] font-medium leading-snug text-slate-600">
              {formatCoordinate(station.latitude, station.longitude)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 px-2.5 py-2">
            <p className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              <CalendarDays className="h-2.5 w-2.5 text-brand-500" /> Monitoring year
            </p>
            <p className="mt-0.5 text-[10px] font-medium leading-snug text-slate-600">
              {year} {observation?.provisional ? "· provisional" : ""}
            </p>
          </div>
        </div>

        <div
          className="rounded-xl border p-3"
          style={{ borderColor: `${severityColor}33`, background: `${severityColor}0d` }}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Recorded {parameter.short}
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-display text-[30px] font-semibold leading-none tracking-[-0.05em] text-ink">
                  {observation ? formatNumber(observation.recordedValue, 3) : "—"}
                </span>
                <span className="text-[10px] font-semibold text-slate-400">{unit}</span>
              </div>
              <p className="mt-1 text-[9.5px] text-slate-500">
                Adopted guideline: {parameter.guidelineLabel}
              </p>
            </div>
            <SeverityBadge severity={severity} />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <MiniMetric
              label="Normalized violation"
              value={observation ? formatNormalized(observation.normalizedViolation) : "—"}
              tone={observation && observation.normalizedViolation > 0 ? "danger" : "success"}
            />
            <MiniMetric
              label="Violation magnitude"
              value={observation ? formatNumber(observation.violationMagnitude, 3) : "—"}
              unit={unit}
              tone={observation && observation.violationMagnitude > 0 ? "danger" : "default"}
            />
            <MiniMetric
              label="Required correction"
              value={observation ? formatNumber(observation.requiredCorrection, 3) : "—"}
              unit={unit}
            />
            <MiniMetric
              label="Target value"
              value={observation ? formatNumber(observation.targetValue, 3) : "—"}
              unit={unit}
              tone="success"
            />
          </div>
        </div>

        <div className="rounded-lg border border-slate-100">
          <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
            <span className="text-[9px] font-semibold uppercase tracking-[0.09em] text-slate-400">
              Compliance status
            </span>
            <span
              className={classNames(
                "badge py-0.5 text-[9px]",
                SEVERITY_BADGE_CLASS[severity],
              )}
            >
              {observation?.compliance ?? "No Available Data"}
            </span>
          </div>
          <div className="divide-y divide-slate-50">
            <div className="flex items-center justify-between px-3 py-1.5 text-[10.5px]">
              <span className="flex items-center gap-1.5 text-slate-500">
                <CornerDownRight className="h-3 w-3 text-slate-400" /> Correction direction
              </span>
              <span className="font-semibold text-slate-700">
                {observation ? observation.correctionDirection : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-1.5 text-[10.5px]">
              <span className="flex items-center gap-1.5 text-slate-500">
                <FlaskConical className="h-3 w-3 text-slate-400" /> Parameter
              </span>
              <span className="font-semibold text-slate-700">{parameter.short}</span>
            </div>
            <div className="flex items-center justify-between px-3 py-1.5 text-[10.5px]">
              <span className="flex items-center gap-1.5 text-slate-500">
                <TrendingDown className="h-3 w-3 text-slate-400" /> Relative to guideline
              </span>
              <span className="font-semibold text-slate-700">
                {observation
                  ? observation.normalizedViolation === 0
                    ? "Within guideline"
                    : `${formatNumber(observation.normalizedViolation * 100, 2)}% ${
                        observation.correctionDirection === "Increase" ? "below" : "above"
                      }`
                  : "—"}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-3">
          <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-brand-700">
            <Info className="h-3 w-3" /> Interpretation
          </p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-slate-600">
            {observation ? (
              observation.normalizedViolation > 0 ? (
                <>
                  The recorded {parameter.short} value is {formatNumber(observation.recordedValue, 2)}{" "}
                  {unit}, {observation.correctionDirection === "Increase" ? "below" : "outside"} the
                  adopted {parameter.guidelineLabel} guideline. The normalized violation of{" "}
                  {formatNormalized(observation.normalizedViolation)} indicates a{" "}
                  {severity.toLowerCase()} relative violation. A theoretical{" "}
                  {observation.correctionDirection === "Increase" ? "increase" : "reduction"} of{" "}
                  {formatNumber(observation.requiredCorrection, 2)} {unit} is required to reach
                  compliance.
                </>
              ) : (
                <>
                  The recorded {parameter.short} value of {formatNumber(observation.recordedValue, 2)}{" "}
                  {unit} satisfies the adopted {parameter.guidelineLabel} guideline. The normalized
                  violation is zero and no {parameter.short} correction is required for this record.
                </>
              )
            ) : (
              <>
                No valid {parameter.short} measurement is available for {station.id} in {year}. Missing
                data is not replaced with zero and is excluded from compliance calculations.
              </>
            )}
          </p>
        </div>

        <div>
          <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">
            <ListChecks className="h-3 w-3" /> Suggested environmental action
          </p>
          <ul className="mt-1.5 space-y-1">
            {suggestedActions.map((action) => (
              <li key={action} className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-slate-600">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brand-400" />
                {action}
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-[9px] leading-relaxed text-slate-400">
            These are possible environmental assessments, not confirmed causes or guaranteed solutions.
          </p>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-white p-3">
        <div className="grid grid-cols-2 gap-2">
          {onViewParameters && (
            <button type="button" onClick={onViewParameters} className="btn-secondary col-span-2 h-8 px-2 text-[10px]">
              <FlaskConical className="h-3 w-3 text-brand-500" /> View all parameters
            </button>
          )}
          <Link
            to={`/trends?station=${station.id}&river=${station.river}&year=${year}`}
            className="btn-soft h-8 px-2 text-[10px]"
          >
            <TrendingDown className="h-3 w-3" /> Trends
          </Link>
          <Link
            to={`/priorities?river=${station.river}&year=${year}`}
            className="btn-secondary h-8 px-2 text-[10px]"
          >
            <ShieldAlert className="h-3 w-3 text-brand-500" /> Corrections
          </Link>
          <Link
            to={`/simulator?river=${station.river}&year=${year}`}
            className="btn-secondary col-span-2 h-8 px-2 text-[10px]"
          >
            <Sparkles className="h-3 w-3 text-brand-500" /> View optimization results
            <ArrowRight className="ml-auto h-3 w-3" />
          </Link>
        </div>
        <p className="mt-2 flex items-center justify-center gap-1 text-[8.5px] text-slate-400">
          <Compass className="h-2.5 w-2.5" />
          {station.coordinatesVerified
            ? "Station coordinates verified for mapping"
            : "Silway coordinates await confirmation — no estimated pin is plotted"}
        </p>
      </div>
    </div>
  );
}
