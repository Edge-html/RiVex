import type { Parameter } from "./types";

/**
 * Guideline values adopted in the study (DENR-EMB Region XII).
 * TSS plus the six nutrient/physicochemical parameters in the study workbook
 * have finalized datasets in this build. Supplementary parameters remain
 * unavailable until records are imported.
 */
export const PARAMETERS: Parameter[] = [
  {
    id: "tss",
    name: "Total Suspended Solids",
    short: "TSS",
    unit: "mg/L",
    type: "max",
    max: 80,
    primary: true,
    available: true,
    description:
      "Concentration of suspended solids in the water column. Elevated TSS can indicate sediment erosion, runoff, or upstream disturbance.",
    guidelineLabel: "Maximum 80 mg/L",
    source: "DENR Class C water quality guideline adopted by the study",
  },
  {
    id: "do",
    name: "Dissolved Oxygen",
    short: "DO",
    unit: "mg/L",
    type: "min",
    min: 5,
    primary: true,
    available: true,
    description:
      "Dissolved oxygen available for aquatic life. Values below the guideline may indicate organic pollution.",
    guidelineLabel: "Minimum 5 mg/L",
    source: "DENR Class C water quality guideline adopted by the study",
  },
  {
    id: "bod",
    name: "Biochemical Oxygen Demand",
    short: "BOD",
    unit: "mg/L",
    type: "max",
    max: 7,
    primary: true,
    available: true,
    description:
      "Oxygen consumed by microbes while decomposing organic matter. High BOD values may point to wastewater inputs.",
    guidelineLabel: "Maximum 7 mg/L",
    source: "DENR Class C water quality guideline adopted by the study",
  },
  {
    id: "ph",
    name: "pH",
    short: "pH",
    unit: "pH units",
    type: "range",
    min: 6.5,
    max: 9,
    primary: true,
    available: true,
    description:
      "Acidity or alkalinity of the water. Abnormal values can indicate discharges affecting water chemistry.",
    guidelineLabel: "6.5 – 9.0",
    source: "DENR Class C water quality guideline adopted by the study",
  },
  {
    id: "temperature",
    name: "Temperature",
    short: "Temp",
    unit: "°C",
    type: "range",
    min: 25,
    max: 31,
    primary: true,
    available: true,
    description:
      "Water temperature. Values outside the range can be associated with thermal discharges or changes in riparian cover.",
    guidelineLabel: "25 – 31 °C",
    source: "DENR Class C water quality guideline adopted by the study",
  },
  {
    id: "nitrate",
    name: "Nitrate",
    short: "Nitrate",
    unit: "mg/L",
    type: "max",
    max: 7,
    primary: true,
    available: true,
    description:
      "A nutrient commonly linked to agricultural runoff and wastewater. Elevated nitrate can contribute to eutrophication.",
    guidelineLabel: "Maximum 7 mg/L",
    source: "DENR Class C water quality guideline adopted by the study",
  },
  {
    id: "phosphate",
    name: "Phosphate",
    short: "Phosphate",
    unit: "mg/L",
    type: "max",
    max: 0.5,
    primary: true,
    available: true,
    description:
      "A nutrient associated with fertilizer use and wastewater. Elevated phosphate can promote algal growth.",
    guidelineLabel: "Maximum 0.5 mg/L",
    source: "Applicable threshold should be confirmed per river and monitoring year",
  },
  {
    id: "chloride",
    name: "Chloride",
    short: "Chloride",
    unit: "mg/L",
    type: "max",
    max: 350,
    primary: false,
    available: false,
    description:
      "Supplementary parameter. High chloride concentrations can indicate saline intrusion or industrial inputs.",
    guidelineLabel: "Maximum 350 mg/L",
    source: "DENR Class C water quality guideline adopted by the study",
  },
  {
    id: "fecal-coliform",
    name: "Fecal Coliform",
    short: "Fecal Coliform",
    unit: "MPN/100 mL",
    type: "max",
    max: 200,
    primary: false,
    available: false,
    description:
      "Supplementary indicator of fecal contamination. Elevated values may point to sanitation or wastewater issues.",
    guidelineLabel: "Maximum 200 MPN/100 mL",
    source: "DENR Class C water quality guideline adopted by the study",
  },
];

export const TSS = PARAMETERS[0];

export function getParameter(id: string): Parameter {
  return PARAMETERS.find((parameter) => parameter.id === id) ?? TSS;
}
