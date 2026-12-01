import type { AnnualRecord } from "./types";
import { loadImportedRecords } from "../lib/importData";

/**
 * Recorded TSS concentrations (mg/L) from the study's precomputed dataset.
 * Missing river-years are intentionally absent — they are never replaced with zero.
 */
const BASE_TSS_RECORDS: AnnualRecord[] = [
  {
    river: "Taplan",
    year: 2021,
    provisional: false,
    period: "2021 monitoring period",
    values: {
      T1: 229.73,
      T2: 141.667,
      T3: 224.333,
      T4: 185.583,
      T5: 273,
      T6: 172.833,
    },
  },
  {
    river: "Kematu",
    year: 2021,
    provisional: false,
    period: "2021 monitoring period",
    values: {
      K1: 237.73,
      K2: 267.58,
      K3: 221.92,
      K4: 264.33,
      K5: 245.83,
      K6: 246.95,
    },
  },
  {
    river: "Silway",
    year: 2021,
    provisional: false,
    period: "2021 monitoring period",
    values: {
      S1: 180.182,
      S2: 181.333,
      S3: 209.583,
      S4: 78.222,
      S5: 36.727,
      S6: 47,
    },
  },
  {
    river: "Silway",
    year: 2022,
    provisional: false,
    period: "2022 monitoring period",
    values: {
      S1: 242.5,
      S2: 242.917,
      S3: 409.833,
      S4: 176.5,
      S5: 54.667,
      S6: 24.273,
    },
  },
  {
    river: "Taplan",
    year: 2023,
    provisional: false,
    period: "2023 monitoring period",
    values: {
      T1: 305,
      T2: 389,
      T3: 220,
      T4: 221,
      T5: 251,
      T6: 211,
    },
  },
  {
    river: "Kematu",
    year: 2023,
    provisional: false,
    period: "2023 monitoring period",
    values: {
      K1: 89.8,
      K2: 106.4,
      K3: 118.8,
      K4: 129.9,
      K5: 201.2,
      K6: 42.9,
    },
  },
  {
    river: "Silway",
    year: 2023,
    provisional: false,
    period: "2023 monitoring period",
    values: {
      S1: 208.3,
      S2: 240.1,
      S3: 401.53,
      S4: 203.1,
      S5: 162.778,
      S6: 58.7,
    },
  },
  {
    river: "Taplan",
    year: 2024,
    provisional: true,
    period: "January–November 2024 (provisional)",
    values: {
      T1: 170.909,
      T2: 160.864,
      T3: 126.227,
      T4: 209.636,
      T5: 57.955,
      T6: 71.727,
    },
  },
  {
    river: "Kematu",
    year: 2024,
    provisional: false,
    period: "2024 monitoring period",
    values: {
      K1: 25.73,
      K2: 31.55,
      K3: 43.55,
      K4: 77.18,
      K5: 113.36,
      K6: 26.45,
    },
  },
  {
    river: "Silway",
    year: 2024,
    provisional: false,
    period: "2024 monitoring period",
    values: {
      S1: 147.364,
      S2: 199.727,
      S3: 257.091,
      S4: 114.818,
      S5: 54.182,
      S6: 121.273,
    },
  },
  {
    river: "Taplan",
    year: 2025,
    provisional: false,
    period: "July–December 2025",
    values: {
      T1: 193,
      T2: 166,
      T3: 175,
      T4: 213,
      T5: 148,
      T6: 178,
    },
  },
  {
    river: "Kematu",
    year: 2025,
    provisional: true,
    period: "2025 monitoring period (provisional)",
    values: {
      K1: 60,
      K2: 47,
      K3: 88,
      K4: 132,
      K5: 59,
      K6: 41,
    },
  },
  {
    river: "Silway",
    year: 2025,
    provisional: false,
    period: "2025 monitoring period",
    values: {
      S1: 128.571,
      S2: 130,
      S3: 282.143,
      S4: 110.143,
      S5: 22.5,
      S6: 115.893,
    },
  },
];

function buildMergedRecords(): AnnualRecord[] {
  const imported = loadImportedRecords();
  if (imported.length === 0) return BASE_TSS_RECORDS;

  const map = new Map<string, AnnualRecord>();
  for (const rec of BASE_TSS_RECORDS) {
    map.set(`${rec.river}-${rec.year}`, rec);
  }
  for (const rec of imported) {
    const key = `${rec.river}-${rec.year}`;
    const prev = map.get(key);
    map.set(key, {
      ...rec,
      values: { ...(prev?.values ?? {}), ...rec.values },
    });
  }
  return Array.from(map.values());
}

export const TSS_RECORDS: AnnualRecord[] = buildMergedRecords();

const BASE_YEARS = [2021, 2022, 2023, 2024, 2025];
export const YEARS: number[] = Array.from(
  new Set([...BASE_YEARS, ...TSS_RECORDS.map((r) => r.year)])
).sort((a, b) => a - b);
