import { TSS_RECORDS, YEARS } from "./measurements";
import {
  getStation,
  getStations,
  RIVER_DETAILS,
  STATIONS,
  STATIONS_BY_RIVER,
} from "./stations";
import { RIVERS } from "./types";
import type {
  Observation,
  ParameterId,
  River,
  Severity,
  Station,
  StationYearRecord,
} from "./types";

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

export const OBSERVATIONS: Observation[] = TSS_RECORDS.flatMap((record) => {
  const stations = STATIONS_BY_RIVER[record.river];
  return stations.flatMap((station) => {
    const value = record.values[station.id];
    if (value === undefined) return [];
    const violation = Math.max(0, value - TSS_GUIDELINE);
    const normalized = normalizeTss(value);
    const severity = getSeverity(normalized);

    return [
      {
        id: `${record.river}-${record.year}-${station.id}`,
        stationId: station.id,
        stationNumber: station.number,
        river: record.river,
        year: record.year,
        recordedValue: value,
        guideline: TSS_GUIDELINE,
        violationMagnitude: violation,
        normalizedViolation: normalized,
        compliance: normalized > 0 ? "Noncompliant" : "Compliant",
        severity,
        requiredCorrection: violation,
        correctionDirection: normalized > 0 ? "Decrease" : "None",
        targetValue: TSS_GUIDELINE,
        provisional: record.provisional,
        period: record.period,
      } satisfies Observation,
    ];
  });
});

export const OBSERVATION_LOOKUP = new Map(
  OBSERVATIONS.map((observation) => [
    `${observation.stationId}-${observation.year}`,
    observation,
  ]),
);

export function getObservation(stationId: string, year: number): Observation | null {
  return OBSERVATION_LOOKUP.get(`${stationId}-${year}`) ?? null;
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

  if (parameter !== "tss") return [];

  return OBSERVATIONS.filter((observation) => {
    if (river !== ALL_RIVERS && observation.river !== river) return false;
    if (year !== ALL_YEARS && observation.year !== year) return false;
    if (stationId && observation.stationId !== stationId) return false;
    if (compliance === "Compliant" && observation.compliance !== "Compliant") return false;
    if (compliance === "Noncompliant" && observation.compliance !== "Noncompliant") return false;
    if (severity !== "All Levels" && observation.severity !== severity) return false;
    return true;
  });
}

export function getAvailableYears(river: RiverFilter): number[] {
  if (river === ALL_RIVERS) {
    return YEARS.filter((year) => TSS_RECORDS.some((record) => record.year === year));
  }
  return YEARS.filter((year) =>
    TSS_RECORDS.some((record) => record.river === river && record.year === year),
  );
}

export function hasData(river: River, year: number): boolean {
  return TSS_RECORDS.some((record) => record.river === river && record.year === year);
}

export function getAnnualRecord(river: River, year: number) {
  return TSS_RECORDS.find((record) => record.river === river && record.year === year) ?? null;
}

export function getStationYearRecords(river: River, year: number): StationYearRecord[] {
  return STATIONS_BY_RIVER[river].map((station) => ({
    station,
    year,
    observation: getObservation(station.id, year),
  }));
}

export function getRecordsForSelection(
  river: RiverFilter,
  year: number,
): StationYearRecord[] {
  const stations = river === ALL_RIVERS ? STATIONS : STATIONS_BY_RIVER[river];
  return stations.map((station) => ({
    station,
    year,
    observation: getObservation(station.id, year),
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

export function getYearlyAverages(river: RiverFilter): {
  year: number;
  average: number | null;
  count: number;
}[] {
  return YEARS.map((year) => {
    const observations = OBSERVATIONS.filter(
      (observation) =>
        observation.year === year && (river === ALL_RIVERS || observation.river === river),
    );
    return {
      year,
      count: observations.length,
      average:
        observations.length === 0
          ? null
          : observations.reduce((sum, observation) => sum + observation.recordedValue, 0) /
            observations.length,
    };
  });
}

export function getStationPeaks(river: RiverFilter, limit = 5): Observation[] {
  const observations = OBSERVATIONS.filter(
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
): { year: number; observation: Observation | null }[] {
  const result: { year: number; observation: Observation | null }[] = [];
  for (let year = fromYear; year <= toYear; year += 1) {
    result.push({ year, observation: getObservation(stationId, year) });
  }
  return result;
}

export function getTrendInterpretation(
  stationId: string,
  fromYear: number,
  toYear: number,
): {
  direction: "Declining" | "Rising" | "Stable" | "Insufficient data";
  first: Observation | null;
  last: Observation | null;
  changePercent: number | null;
} {
  const series = getStationSeries(stationId, fromYear, toYear)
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
 * remaining normalized violation. The allocation level is found by binary
 * search so that every station at or above the level shares the available
 * correction capacity (water-filling).
 */
export function buildOptimization(
  river: River,
  year: number,
  capacity: number,
): OptimizationScenario | null {
  const observations = filterObservations({ river, year });
  if (observations.length === 0) return null;

  const requiredTotal = observations.reduce(
    (sum, observation) => sum + observation.requiredCorrection,
    0,
  );
  const target = requiredTotal * (Math.max(0, Math.min(100, capacity)) / 100);
  const maxValue = Math.max(...observations.map((observation) => observation.recordedValue));

  let level = maxValue;
  if (target > 0) {
    if (target >= requiredTotal) {
      level = TSS_GUIDELINE;
    } else {
      let low = TSS_GUIDELINE;
      let high = maxValue;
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
    }
  }

  const results: OptimizationStationResult[] = observations
    .map((observation) => {
      const requiredCorrection = observation.requiredCorrection;
      const allocatedReduction =
        requiredCorrection === 0
          ? 0
          : Math.min(requiredCorrection, Math.max(0, observation.recordedValue - level));
      const simulatedValue = observation.recordedValue - allocatedReduction;
      const remainingNormalized = Math.max(0, simulatedValue - TSS_GUIDELINE) / TSS_GUIDELINE;
      const simulatedCompliance = simulatedValue <= TSS_GUIDELINE + 1e-9 ? "Compliant" : "Noncompliant";

      return {
        stationId: observation.stationId,
        stationNumber: observation.stationNumber,
        river: observation.river,
        initialValue: observation.recordedValue,
        initialNormalized: observation.normalizedViolation,
        requiredCorrection,
        allocatedReduction,
        allocatedNormalized: allocatedReduction / TSS_GUIDELINE,
        simulatedValue,
        remainingValue: Math.max(0, simulatedValue - TSS_GUIDELINE),
        remainingNormalized,
        initialSeverity: observation.severity,
        simulatedSeverity: getSeverity(remainingNormalized),
        initialCompliance:
          observation.compliance === "Compliant" ? "Compliant" : "Noncompliant",
        simulatedCompliance,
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
): OptimizationScenario | null {
  const key = `${river}-${year}-${capacity}`;
  if (!optimizationCache.has(key)) {
    optimizationCache.set(key, buildOptimization(river, year, capacity));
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

export function getSuggestedActions(severity: Severity): string[] {
  switch (severity) {
    case "Very High":
    case "High":
      return [
        "Investigate suspended sediment sources.",
        "Assess soil erosion and surface runoff.",
        "Conduct additional monitoring and prioritize the station for follow-up.",
      ];
    case "Moderate":
      return [
        "Investigate potential sediment sources and surface runoff.",
        "Continue periodic monitoring and verify the suspected source.",
      ];
    case "Low":
      return [
        "Continue periodic monitoring and confirm the observed deviation.",
        "Check for short-term disturbances such as runoff or upstream works.",
      ];
    case "Compliant":
      return ["Continue periodic monitoring. No TSS correction is required for this record."];
    default:
      return ["No valid measurement is available for this station-year."];
  }
}

export const DATA_NOTES = [
  "Kematu and Taplan 2022 data are unavailable in the supplied records and are never replaced with zero.",
  "Taplan 2024 and Kematu 2025 values are provisional and require confirmation.",
  "Taplan 2024 was calculated from January–November records using 1.5 mg/L for measurements reported below 3 mg/L.",
  "Taplan 2025 covers July–December monitoring.",
  "Missing data is displayed as “No Available Data,” not zero.",
  "Zero indicates compliance only when a valid measurement exists.",
  "Silway station coordinates remain pending confirmation; no estimated map pins are plotted.",
];

export const SYSTEM_RULES = [
  "All mathematical values are precomputed from the finalized research dataset.",
  "Normalized violation values remain visible throughout the main features.",
  "Station marker colors and severity rankings are based on normalized violations, not raw concentrations.",
  "Normalized values are dimensionless and are kept separate from mg/L measurements.",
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
  YEARS,
};
export type { Observation, River, Severity, Station };
