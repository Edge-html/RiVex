import { getParameter, PARAMETERS } from "./parameters";
import { getRecordsForParameter } from "./parameterRecords";
import {
  getStation,
  getStations,
  RIVER_DETAILS,
  STATIONS,
  STATIONS_BY_RIVER,
} from "./stations";
import { RIVERS } from "./types";
import type {
  AnnualRecord,
  Observation,
  ParameterId,
  Parameter,
  River,
  Severity,
  Station,
  StationYearRecord,
} from "./types";
import { calculateWaterQuality } from "../lib/waterQuality";

export const TSS_GUIDELINE = 80;

export type RiverFilter = River | "All Rivers";
export type YearFilter = number | "All Years";

export const ALL_RIVERS = "All Rivers";
export const ALL_YEARS = "All Years";

export const SEVERITY_ORDER: Severity[] = [
  "Compliant",
  "Low",
  "Moderate",
  "High",
  "Very High",
  "No Data",
];

export const SEVERITY_HEX: Record<Severity, string> = {
  Compliant: "#16A34A",
  Low: "#EAB308",
  Moderate: "#F97316",
  High: "#DC2626",
  "Very High": "#991B1B",
  "No Data": "#94A3B8",
};

export const SEVERITY_BADGE_CLASS: Record<Severity, string> = {
  Compliant: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Low: "bg-yellow-50 text-yellow-800 ring-yellow-500/30",
  Moderate: "bg-orange-50 text-orange-700 ring-orange-500/30",
  High: "bg-red-50 text-red-700 ring-red-600/20",
  "Very High": "bg-rose-100 text-rose-800 ring-rose-700/20",
  "No Data": "bg-slate-100 text-slate-600 ring-slate-400/20",
};

export const SEVERITY_DESCRIPTION: Record<Severity, string> = {
  Compliant: "Normalized value = 0. No recorded guideline violation.",
  Low: "Normalized value above 0 to 0.25.",
  Moderate: "Normalized value above 0.25 to 0.50.",
  High: "Normalized value above 0.50 to 1.00.",
  "Very High": "Normalized value above 1.00.",
  "No Data": "No valid measurement is available for this station-year.",
};

export function normalizeTss(value: number): number {
  return value > TSS_GUIDELINE ? (value - TSS_GUIDELINE) / TSS_GUIDELINE : 0;
}

export function getSeverity(normalized: number | null): Severity {
  if (normalized === null || Number.isNaN(normalized)) return "No Data";
  if (normalized === 0) return "Compliant";
  if (normalized <= 0.25) return "Low";
  if (normalized <= 0.5) return "Moderate";
  if (normalized <= 1) return "High";
  return "Very High";
}

export function getSeverityForColor(normalized: number | null): Severity {
  return getSeverity(normalized);
}

/** Normalization reference used by a parameter's dimensionless violation. */
export function normalizationReference(parameter: Parameter): number {
  if (parameter.type === "max") return parameter.max ?? 0;
  if (parameter.type === "min") return parameter.min ?? 0;
  return (parameter.max ?? 0) - (parameter.min ?? 0);
}

function correctionDirectionFor(
  parameter: Parameter,
  value: number,
  normalized: number,
): Observation["correctionDirection"] {
  if (normalized <= 0) return "None";
  if (parameter.type === "min") return "Increase";
  if (parameter.type === "max") return "Decrease";
  return value < (parameter.min ?? 0) ? "Increase" : "Decrease";
}

function buildObservation(
  record: AnnualRecord,
  station: Station,
  parameter: Parameter,
): Observation | null {
  const value = record.values[station.id];
  if (value === undefined || !Number.isFinite(value)) return null;

  const calc = calculateWaterQuality(parameter.id, value);
  const suppliedNormalized = record.normalized?.[station.id];
  const suppliedCorrection = record.corrections?.[station.id];
  const normalized = suppliedNormalized ?? calc.normalized;
  const requiredCorrection = suppliedCorrection ?? calc.violation;
  const direction = correctionDirectionFor(parameter, value, normalized);
  const targetValue =
    normalized <= 0
      ? value
      : direction === "Increase"
        ? parameter.min ?? value
        : parameter.max ?? value;

  return {
    id: `${parameter.id}-${record.river}-${record.year}-${station.id}`,
    stationId: station.id,
    stationNumber: station.number,
    river: record.river,
    year: record.year,
    parameter: parameter.id,
    unit: parameter.unit,
    recordedValue: value,
    guideline: parameter.max ?? parameter.min ?? 0,
    guidelineLabel: parameter.guidelineLabel,
    guidelineMin: parameter.min ?? null,
    guidelineMax: parameter.max ?? null,
    violationMagnitude: requiredCorrection,
    normalizedViolation: normalized,
    compliance: normalized > 0 ? "Noncompliant" : "Compliant",
    severity: getSeverity(normalized),
    requiredCorrection,
    correctionDirection: direction,
    targetValue,
    provisional: record.provisional,
    period: record.period,
  };
}

function buildObservations(parameterId: ParameterId): Observation[] {
  const parameter = getParameter(parameterId);
  const records = getRecordsForParameter(parameterId);
  return records.flatMap((record) => {
    const stations = STATIONS_BY_RIVER[record.river];
    return stations.flatMap((station) => {
      const observation = buildObservation(record, station, parameter);
      return observation ? [observation] : [];
    });
  });
}

const OBSERVATIONS_BY_PARAMETER: Record<ParameterId, Observation[]> = PARAMETERS.reduce(
  (accumulator, parameter) => {
    accumulator[parameter.id] = buildObservations(parameter.id);
    return accumulator;
  },
  {} as Record<ParameterId, Observation[]>,
);

/** TSS observations retained for backwards-compatible imports. */
export const OBSERVATIONS: Observation[] = OBSERVATIONS_BY_PARAMETER.tss;

const OBSERVATION_LOOKUPS = new Map<ParameterId, Map<string, Observation>>();
for (const parameter of PARAMETERS) {
  OBSERVATION_LOOKUPS.set(
    parameter.id,
    new Map(
      OBSERVATIONS_BY_PARAMETER[parameter.id].map((observation) => [
        `${observation.stationId}-${observation.year}`,
        observation,
      ]),
    ),
  );
}

export function getParameterObservations(parameter: ParameterId = "tss"): Observation[] {
  return OBSERVATIONS_BY_PARAMETER[parameter] ?? [];
}

export function getObservation(
  stationId: string,
  year: number,
  parameter: ParameterId = "tss",
): Observation | null {
  return OBSERVATION_LOOKUPS.get(parameter)?.get(`${stationId}-${year}`) ?? null;
}

export function getStationById(id: string): Station | undefined {
  return getStation(id);
}

export function filterObservations(options: {
  river?: RiverFilter;
  year?: YearFilter;
  stationId?: string;
  compliance?: "All Stations" | "Compliant" | "Noncompliant" | "No Available Data";
  severity?: "All Levels" | Exclude<Severity, "No Data">;
  parameter?: ParameterId;
}): Observation[] {
  const {
    river = ALL_RIVERS,
    year = ALL_YEARS,
    stationId,
    compliance = "All Stations",
    severity = "All Levels",
    parameter = "tss",
  } = options;

  return getParameterObservations(parameter).filter((observation) => {
    if (river !== ALL_RIVERS && observation.river !== river) return false;
    if (year !== ALL_YEARS && observation.year !== year) return false;
    if (stationId && observation.stationId !== stationId) return false;
    if (compliance === "Compliant" && observation.compliance !== "Compliant") return false;
    if (compliance === "Noncompliant" && observation.compliance !== "Noncompliant") return false;
    if (severity !== "All Levels" && observation.severity !== severity) return false;
    return true;
  });
}

const BASE_YEARS = [2021, 2022, 2023, 2024, 2025];

export const YEARS: number[] = Array.from(
  new Set([
    ...BASE_YEARS,
    ...PARAMETERS.flatMap((parameter) =>
      getRecordsForParameter(parameter.id).map((record) => record.year),
    ),
  ]),
).sort((a, b) => a - b);

export function getAvailableYears(
  river: RiverFilter,
  parameter: ParameterId = "tss",
): number[] {
  const records = getRecordsForParameter(parameter);
  return YEARS.filter((year) =>
    records.some(
      (record) =>
        record.year === year &&
        (river === ALL_RIVERS || record.river === river) &&
        Object.keys(record.values).length > 0,
    ),
  );
}

export function hasData(
  river: River,
  year: number,
  parameter: ParameterId = "tss",
): boolean {
  return getRecordsForParameter(parameter).some(
    (record) =>
      record.river === river && record.year === year && Object.keys(record.values).length > 0,
  );
}

export function getAnnualRecord(
  river: River,
  year: number,
  parameter: ParameterId = "tss",
): AnnualRecord | null {
  return (
    getRecordsForParameter(parameter).find(
      (record) => record.river === river && record.year === year,
    ) ?? null
  );
}

export function getStationYearRecords(
  river: River,
  year: number,
  parameter: ParameterId = "tss",
): StationYearRecord[] {
  return STATIONS_BY_RIVER[river].map((station) => ({
    station,
    year,
    observation: getObservation(station.id, year, parameter),
  }));
}

export function getRecordsForSelection(
  river: RiverFilter,
  year: number,
  parameter: ParameterId = "tss",
): StationYearRecord[] {
  const stations = river === ALL_RIVERS ? STATIONS : STATIONS_BY_RIVER[river];
  return stations.map((station) => ({
    station,
    year,
    observation: getObservation(station.id, year, parameter),
  }));
}

export interface Summary {
  total: number;
  compliant: number;
  noncompliant: number;
  noData: number;
  complianceRate: number;
  averageNormalized: number;
  highestNormalized: number;
  highestObservation: Observation | null;
  topStation: Station | null;
}

export function summarize(observations: Observation[]): Summary {
  const total = observations.length;
  const compliant = observations.filter((observation) => observation.compliance === "Compliant").length;
  const noncompliant = total - compliant;
  const averageNormalized =
    total === 0
      ? 0
      : observations.reduce((sum, observation) => sum + observation.normalizedViolation, 0) / total;
  const highest = observations.reduce<Observation | null>(
    (current, observation) =>
      current === null || observation.normalizedViolation > current.normalizedViolation
        ? observation
        : current,
    null,
  );

  return {
    total,
    compliant,
    noncompliant,
    noData: 0,
    complianceRate: total === 0 ? 0 : (compliant / total) * 100,
    averageNormalized,
    highestNormalized: highest?.normalizedViolation ?? 0,
    highestObservation: highest,
    topStation: highest ? getStation(highest.stationId) ?? null : null,
  };
}

export const OVERALL_SUMMARY = summarize(OBSERVATIONS);

export function getYearlyAverages(
  river: RiverFilter,
  parameter: ParameterId = "tss",
): {
  year: number;
  average: number | null;
  count: number;
}[] {
  const observations = getParameterObservations(parameter);
  return YEARS.map((year) => {
    const matching = observations.filter(
      (observation) =>
        observation.year === year && (river === ALL_RIVERS || observation.river === river),
    );
    return {
      year,
      count: matching.length,
      average:
        matching.length === 0
          ? null
          : matching.reduce((sum, observation) => sum + observation.recordedValue, 0) /
            matching.length,
    };
  });
}

export function getStationPeaks(
  river: RiverFilter,
  limit = 5,
  parameter: ParameterId = "tss",
): Observation[] {
  const observations = getParameterObservations(parameter).filter(
    (observation) => river === ALL_RIVERS || observation.river === river,
  );

  const bestByStation = new Map<string, Observation>();
  for (const observation of observations) {
    const current = bestByStation.get(observation.stationId);
    if (!current || observation.normalizedViolation > current.normalizedViolation) {
      bestByStation.set(observation.stationId, observation);
    }
  }

  return Array.from(bestByStation.values())
    .sort(
      (a, b) =>
        b.normalizedViolation - a.normalizedViolation || a.stationId.localeCompare(b.stationId),
    )
    .slice(0, limit);
}

export function getRanking(
  river: RiverFilter,
  year: number,
  parameter: ParameterId = "tss",
): Observation[] {
  return filterObservations({ river, year, parameter }).sort(
    (a, b) =>
      b.normalizedViolation - a.normalizedViolation ||
      b.recordedValue - a.recordedValue ||
      a.stationId.localeCompare(b.stationId),
  );
}

export function getStationSeries(
  stationId: string,
  fromYear: number,
  toYear: number,
  parameter: ParameterId = "tss",
): { year: number; observation: Observation | null }[] {
  const result: { year: number; observation: Observation | null }[] = [];
  for (let year = fromYear; year <= toYear; year += 1) {
    result.push({ year, observation: getObservation(stationId, year, parameter) });
  }
  return result;
}

export function getTrendInterpretation(
  stationId: string,
  fromYear: number,
  toYear: number,
  parameter: ParameterId = "tss",
): {
  direction: "Declining" | "Rising" | "Stable" | "Insufficient data";
  first: Observation | null;
  last: Observation | null;
  changePercent: number | null;
} {
  const series = getStationSeries(stationId, fromYear, toYear, parameter)
    .map((point) => point.observation)
    .filter((observation): observation is Observation => observation !== null);

  if (series.length < 2) {
    return {
      direction: "Insufficient data",
      first: series[0] ?? null,
      last: series[series.length - 1] ?? null,
      changePercent: null,
    };
  }

  const first = series[0];
  const last = series[series.length - 1];
  const changePercent =
    first.normalizedViolation === 0
      ? 0
      : ((last.normalizedViolation - first.normalizedViolation) / first.normalizedViolation) *
        100;

  let direction: "Declining" | "Rising" | "Stable" = "Stable";
  if (last.normalizedViolation < first.normalizedViolation) direction = "Declining";
  if (last.normalizedViolation > first.normalizedViolation) direction = "Rising";

  return { direction, first, last, changePercent };
}

/* ------------------------------------------------------------------ */
/* Minimax optimization (water-filling)                                */
/* ------------------------------------------------------------------ */

export interface OptimizationStationResult {
  stationId: string;
  stationNumber: number;
  river: River;
  initialValue: number;
  initialNormalized: number;
  requiredCorrection: number;
  allocatedReduction: number;
  allocatedNormalized: number;
  simulatedValue: number;
  remainingValue: number;
  remainingNormalized: number;
  initialSeverity: Severity;
  simulatedSeverity: Severity;
  initialCompliance: "Compliant" | "Noncompliant";
  simulatedCompliance: "Compliant" | "Noncompliant";
}

export interface OptimizationScenario {
  river: River;
  year: number;
  parameter: ParameterId;
  capacity: number;
  results: OptimizationStationResult[];
  summary: {
    initialMaxValue: number;
    initialMaxNormalized: number;
    simulatedMaxValue: number;
    remainingMaxNormalized: number;
    reductionPercent: number;
    complianceCount: number;
    stationCount: number;
    totalAllocated: number;
    totalRequired: number;
  };
}

/**
 * Allocates a hypothetical correction capacity to minimize the largest
 * remaining normalized violation. For parameters requiring reductions the
 * allocation levels high concentrations downward; for parameters requiring
 * increases it levels low concentrations upward. Mixed-direction selections
 * fall back to a proportional allocation.
 */
export function buildOptimization(
  river: River,
  year: number,
  capacity: number,
  parameterId: ParameterId = "tss",
): OptimizationScenario | null {
  const observations = filterObservations({ river, year, parameter: parameterId });
  if (observations.length === 0) return null;

  const parameter = getParameter(parameterId);
  const requiredTotal = observations.reduce(
    (sum, observation) => sum + observation.requiredCorrection,
    0,
  );
  const target = requiredTotal * (Math.max(0, Math.min(100, capacity)) / 100);
  const directions = new Set(
    observations.filter((o) => o.requiredCorrection > 0).map((o) => o.correctionDirection),
  );
  const direction =
    directions.size === 1 ? Array.from(directions)[0] : directions.size === 0 ? "None" : "Mixed";

  const useIncrease =
    direction === "Increase" ||
    (direction === "Mixed" &&
      observations.filter((o) => o.correctionDirection === "Increase").length >
        observations.filter((o) => o.correctionDirection === "Decrease").length);

  let level = 0;
  const initialValues = observations.map((observation) => observation.recordedValue);

  if (direction === "Mixed") {
    // Proportional allocation across both directions.
  } else if (useIncrease) {
    const guideline = parameter.min ?? Math.min(...initialValues);
    const lowest = Math.min(...initialValues);
    if (target >= requiredTotal) {
      level = guideline;
    } else if (target > 0) {
      let low = lowest;
      let high = guideline;
      for (let iteration = 0; iteration < 80; iteration += 1) {
        const mid = (low + high) / 2;
        const potential = observations.reduce(
          (sum, observation) =>
            sum + Math.max(0, mid - observation.recordedValue),
          0,
        );
        if (potential < target) low = mid;
        else high = mid;
      }
      level = (low + high) / 2;
    } else {
      level = lowest;
    }
  } else {
    const guideline = parameter.max ?? Math.max(...initialValues);
    const highest = Math.max(...initialValues);
    if (target >= requiredTotal) {
      level = guideline;
    } else if (target > 0) {
      let low = guideline;
      let high = highest;
      for (let iteration = 0; iteration < 80; iteration += 1) {
        const mid = (low + high) / 2;
        const potential = observations.reduce(
          (sum, observation) => sum + Math.max(0, observation.recordedValue - mid),
          0,
        );
        if (potential > target) low = mid;
        else high = mid;
      }
      level = (low + high) / 2;
    } else {
      level = highest;
    }
  }

  const results: OptimizationStationResult[] = observations
    .map((observation) => {
      const requiredCorrection = observation.requiredCorrection;
      let allocatedReduction = 0;
      if (direction === "Mixed") {
        allocatedReduction =
          requiredCorrection === 0
            ? 0
            : Math.min(requiredCorrection, (requiredCorrection * target) / requiredTotal);
      } else if (useIncrease) {
        allocatedReduction =
          requiredCorrection === 0
            ? 0
            : Math.min(requiredCorrection, Math.max(0, level - observation.recordedValue));
      } else {
        allocatedReduction =
          requiredCorrection === 0
            ? 0
            : Math.min(requiredCorrection, Math.max(0, observation.recordedValue - level));
      }

      const simulatedValue =
        observation.correctionDirection === "Increase"
          ? observation.recordedValue + allocatedReduction
          : observation.recordedValue - allocatedReduction;
      const calc = calculateWaterQuality(parameterId, simulatedValue);
      const simulatedNormalized =
        simulatedValue === observation.recordedValue
          ? observation.normalizedViolation
          : calc.normalized;
      const reference = normalizationReference(parameter);

      return {
        stationId: observation.stationId,
        stationNumber: observation.stationNumber,
        river: observation.river,
        initialValue: observation.recordedValue,
        initialNormalized: observation.normalizedViolation,
        requiredCorrection,
        allocatedReduction,
        allocatedNormalized: reference > 0 ? allocatedReduction / reference : 0,
        simulatedValue,
        remainingValue: calc.violation,
        remainingNormalized: simulatedNormalized,
        initialSeverity: observation.severity,
        simulatedSeverity: getSeverity(simulatedNormalized),
        initialCompliance:
          observation.compliance === "Compliant" ? "Compliant" : "Noncompliant",
        simulatedCompliance: simulatedNormalized > 0 ? "Noncompliant" : "Compliant",
      } satisfies OptimizationStationResult;
    })
    .sort((a, b) => a.stationNumber - b.stationNumber);

  const initialMaxValue = Math.max(...observations.map((observation) => observation.recordedValue));
  const initialMaxNormalized = Math.max(
    ...observations.map((observation) => observation.normalizedViolation),
  );
  const simulatedMaxValue = Math.max(...results.map((result) => result.simulatedValue));
  const remainingMaxNormalized = Math.max(
    ...results.map((result) => result.remainingNormalized),
  );
  const totalAllocated = results.reduce((sum, result) => sum + result.allocatedReduction, 0);

  return {
    river,
    year,
    parameter: parameterId,
    capacity,
    results,
    summary: {
      initialMaxValue,
      initialMaxNormalized,
      simulatedMaxValue,
      remainingMaxNormalized,
      reductionPercent:
        initialMaxNormalized === 0
          ? 0
          : ((initialMaxNormalized - remainingMaxNormalized) / initialMaxNormalized) * 100,
      complianceCount: results.filter((result) => result.simulatedCompliance === "Compliant").length,
      stationCount: results.length,
      totalAllocated,
      totalRequired: requiredTotal,
    },
  };
}

const optimizationCache = new Map<string, OptimizationScenario | null>();

export function getOptimizationScenario(
  river: River,
  year: number,
  capacity: number,
  parameter: ParameterId = "tss",
): OptimizationScenario | null {
  const key = `${river}-${year}-${capacity}-${parameter}`;
  if (!optimizationCache.has(key)) {
    optimizationCache.set(key, buildOptimization(river, year, capacity, parameter));
  }
  return optimizationCache.get(key) ?? null;
}

/* ------------------------------------------------------------------ */
/* Static map / search helpers                                         */
/* ------------------------------------------------------------------ */

export const TAPLAN_CONNECTIONS: [string, string][] = [
  ["T6", "T5"],
  ["T5", "T4"],
  ["T4", "T3"],
  ["T3", "T2"],
  ["T2", "T1"],
];

export const KEMATU_CONNECTIONS: [string, string][] = [
  ["K6", "K5"],
  ["K5", "K4"],
  ["K4", "K3"],
  ["K3", "K2"],
  ["K2", "K1"],
];

export function getConnectionSegments(river: RiverFilter): [Station, Station][] {
  const pairs: [string, string][] =
    river === ALL_RIVERS
      ? [...TAPLAN_CONNECTIONS, ...KEMATU_CONNECTIONS]
      : river === "Taplan"
        ? TAPLAN_CONNECTIONS
        : river === "Kematu"
          ? KEMATU_CONNECTIONS
          : [];

  return pairs.map(([from, to]) => {
    const start = getStation(from);
    const end = getStation(to);
    if (!start || !end) throw new Error(`Unknown connection station ${from}-${to}`);
    return [start, end];
  });
}

export function getSuggestedActions(
  severity: Severity,
  parameter: Parameter = getParameter("tss"),
): string[] {
  const parameterName = parameter.name;
  switch (severity) {
    case "Very High":
    case "High":
      return [
        `Investigate the source of the ${parameterName.toLowerCase()} deviation.`,
        "Assess upstream inputs, runoff, and nearby land use.",
        "Conduct additional monitoring and prioritize the station for follow-up.",
      ];
    case "Moderate":
      return [
        `Investigate potential sources of the ${parameterName.toLowerCase()} deviation.`,
        "Continue periodic monitoring and verify the suspected source.",
      ];
    case "Low":
      return [
        "Continue periodic monitoring and confirm the observed deviation.",
        "Check for short-term disturbances such as runoff or upstream works.",
      ];
    case "Compliant":
      return [
        `Continue periodic monitoring. No ${parameter.short} correction is required for this record.`,
      ];
    default:
      return ["No valid measurement is available for this station-year."];
  }
}

export const DATA_NOTES = [
  "Missing or N/A workbook rows remain “No Available Data” and are never replaced with zero.",
  "Taplan 2024, Kematu 2025, and other starred rows retain their provisional source flags.",
  "Silway 2024 TSS was calculated from available records using the study's documented treatment.",
  "Missing data is displayed as “No Available Data,” not zero.",
  "Zero indicates compliance only when a valid measurement exists.",
  "Silway station coordinates remain pending confirmation; no estimated map pins are plotted.",
];

export const SYSTEM_RULES = [
  "All mathematical values are precomputed from the finalized research dataset.",
  "Normalized violation values remain visible throughout the main features.",
  "Station marker colors and severity rankings are based on normalized violations, not raw concentrations.",
  "Normalized values are dimensionless and are kept separate from measured units.",
  "Full numerical precision is retained in the data and rounded only for display.",
  "Changing a filter updates every corresponding result on the page.",
  "Missing measurements are never replaced with zero.",
  "Conditions between monitoring stations are not interpolated or estimated.",
  "Recorded measurements and simulated results are always clearly distinguished.",
  "A compliant parameter is not proof that a river is safe for human use.",
];

export const RESEARCH = {
  title:
    "RiVex: Graph-Based Spatial Mapping and Minimax Optimization of River Water Quality Correction Targets Using Historical Monitoring Data Across Region XII, Philippines",
  shortTitle: "RiVex — River Water Quality Mapping & Decision Support System",
  school: "Koronadal National Comprehensive High School — Senior High School",
  adviser: "Clint Allen M. Reyes",
  researchers: [
    "Shella Faye M. Bernardo",
    "Erakline C. Cardenas",
    "Princess Juris R. Lumactod",
  ],
  dataSource:
    "Department of Environment and Natural Resources — Environmental Management Bureau Region XII",
  coverage: "Region XII, Philippines · Kematu, Taplan, and Silway Rivers · 18 monitoring stations · 2021–2025",
  objectives: [
    "Identify and quantify river water quality guideline violations.",
    "Normalize violations for relative severity comparisons.",
    "Represent monitoring stations through graph-based spatial mapping.",
    "Determine minimum numerical correction requirements.",
    "Optimize correction allocations under limited hypothetical capacity.",
  ],
  workflow: [
    "Data Gathering",
    "Constraint Violation Analysis",
    "Guideline-Based Violation Normalization",
    "Graph-Based Spatial Mapping",
    "Inverse Problems",
    "Minimax Optimization",
    "Data Analysis and Validation",
  ],
  limitations: [
    "Historical data only — not real-time monitoring.",
    "Limited to selected rivers, stations, years, and parameters.",
    "No spatial interpolation between monitoring stations.",
    "No physical implementation of river treatment.",
    "Optimization results are theoretical numerical simulations.",
    "Normalized violations represent relative guideline deviations, not direct measurements of ecological or human health risk.",
  ],
};

export function riverLabel(river: RiverFilter): string {
  return river === ALL_RIVERS ? "All rivers" : RIVER_DETAILS[river].label;
}

export {
  getStation,
  getStations,
  RIVERS,
  RIVER_DETAILS,
  STATIONS,
  STATIONS_BY_RIVER,
};
export type { Observation, River, Severity, Station };
