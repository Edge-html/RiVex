import type { ParameterId } from "../data/types";
import { getParameter } from "../data/parameters";
import { hasBaseRecords } from "../data/parameterRecords";
import { loadParameterRecords } from "./importData";

export interface WaterQualityCalc {
  violation: number;
  normalized: number;
  compliance: "Compliant" | "Noncompliant" | "No Data";
  severityColor: string;
  correctionDirection: "Decrease" | "Increase" | "None";
  targetValue: number;
}

const SEVERITY_COLORS = {
  green: "#16A34A",
  yellow: "#EAB308",
  orange: "#F97316",
  red: "#DC2626",
  darkRed: "#991B1B",
  gray: "#94A3B8",
};

export function getSeverityColor(normalized: number, hasData: boolean): string {
  if (!hasData) return SEVERITY_COLORS.gray;
  if (normalized === 0) return SEVERITY_COLORS.green;
  if (normalized <= 0.25) return SEVERITY_COLORS.yellow;
  if (normalized <= 0.5) return SEVERITY_COLORS.orange;
  if (normalized <= 1.0) return SEVERITY_COLORS.red;
  return SEVERITY_COLORS.darkRed;
}

export function calculateWaterQuality(
  parameterId: ParameterId,
  recordedValue: number | null
): WaterQualityCalc {
  if (recordedValue === null || Number.isNaN(recordedValue)) {
    return {
      violation: 0,
      normalized: 0,
      compliance: "No Data",
      severityColor: SEVERITY_COLORS.gray,
      correctionDirection: "None",
      targetValue: 0,
    };
  }

  const param = getParameter(parameterId);
  const type = param.type;

  let violation = 0;
  let normalized = 0;
  let correctionDirection: "Decrease" | "Increase" | "None" = "None";
  let targetValue = recordedValue;

  if (type === "max") {
    const max = param.max ?? 0;
    violation = Math.max(0, recordedValue - max);
    normalized = max > 0 ? violation / max : 0;
    correctionDirection = "Decrease";
    targetValue = max;
  } else if (type === "min") {
    const min = param.min ?? 0;
    violation = Math.max(0, min - recordedValue);
    normalized = min > 0 ? violation / min : 0;
    correctionDirection = "Increase";
    targetValue = min;
  } else if (type === "range") {
    const min = param.min ?? 0;
    const max = param.max ?? 0;
    if (recordedValue < min) {
      violation = min - recordedValue;
      normalized = max - min > 0 ? violation / (max - min) : 0;
      correctionDirection = "Increase";
      targetValue = min;
    } else if (recordedValue > max) {
      violation = recordedValue - max;
      normalized = max - min > 0 ? violation / (max - min) : 0;
      correctionDirection = "Decrease";
      targetValue = max;
    } else {
      violation = 0;
      normalized = 0;
      correctionDirection = "None";
      targetValue = recordedValue;
    }
  }

  // Round to 3 decimal places for display
  violation = Math.round(violation * 1000) / 1000;
  normalized = Math.round(normalized * 1000) / 1000;

  const compliance = normalized === 0 ? "Compliant" : "Noncompliant";
  const severityColor = getSeverityColor(normalized, true);

  return {
    violation,
    normalized,
    compliance,
    severityColor,
    correctionDirection,
    targetValue,
  };
}

export function isParameterAvailable(parameterId: ParameterId): boolean {
  if (hasBaseRecords(parameterId)) return true;
  const records = loadParameterRecords(parameterId);
  return records.some((r) => Object.keys(r.values).length > 0);
}

export function getAvailableParameters(): ParameterId[] {
  const all: ParameterId[] = [
    "tss", "do", "bod", "ph", "temperature", "nitrate",
    "phosphate", "chloride", "fecal-coliform",
  ];
  return all.filter(isParameterAvailable);
}