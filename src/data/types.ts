export type River = "Kematu" | "Taplan" | "Silway";
export const RIVERS: River[] = ["Kematu", "Taplan", "Silway"];

export type ParameterId =
  | "tss"
  | "do"
  | "bod"
  | "ph"
  | "temperature"
  | "nitrate"
  | "phosphate"
  | "chloride"
  | "fecal-coliform";

export type GuidelineType = "max" | "min" | "range";

export interface Parameter {
  id: ParameterId;
  name: string;
  short: string;
  unit: string;
  type: GuidelineType;
  min?: number;
  max?: number;
  primary: boolean;
  available: boolean;
  description: string;
  guidelineLabel: string;
  source: string;
}

export interface Station {
  id: string;
  number: number;
  river: River;
  location: string;
  municipality: string;
  latitude: number | null;
  longitude: number | null;
  coordinatesVerified: boolean;
}

export type Severity = "Compliant" | "Low" | "Moderate" | "High" | "Very High" | "No Data";

export interface Observation {
  id: string;
  stationId: string;
  stationNumber: number;
  river: River;
  year: number;
  parameter: ParameterId;
  unit: string;
  recordedValue: number;
  /** Representative numeric guideline (upper bound where defined). */
  guideline: number;
  guidelineLabel: string;
  guidelineMin: number | null;
  guidelineMax: number | null;
  violationMagnitude: number;
  normalizedViolation: number;
  compliance: "Compliant" | "Noncompliant" | "No Data";
  severity: Severity;
  requiredCorrection: number;
  correctionDirection: "Decrease" | "Increase" | "None";
  targetValue: number;
  provisional: boolean;
  period: string;
}

export interface AnnualRecord {
  river: River;
  year: number;
  provisional: boolean;
  period: string;
  /** Recorded values in the parameter's unit, keyed by station ID. */
  values: Record<string, number>;
  /** Minimum required correction magnitudes, precomputed where available. */
  corrections?: Record<string, number>;
  /** Normalized violation values, precomputed where available. */
  normalized?: Record<string, number>;
}

export interface StationYearRecord {
  station: Station;
  year: number;
  observation: Observation | null;
}
