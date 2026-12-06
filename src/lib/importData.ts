import { RIVERS, type AnnualRecord, type ParameterId, type River } from "../data/types";

const STORAGE_KEY = "rivex_imported_records";
const PARAM_STORAGE_KEY = "rivex_param_records";

export function loadParameterRecords(parameterId: ParameterId): AnnualRecord[] {
  if (parameterId === "tss") return loadImportedRecords();
  try {
    const raw = localStorage.getItem(PARAM_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, AnnualRecord[]>;
    return Array.isArray(parsed?.[parameterId]) ? parsed[parameterId] : [];
  } catch {
    return [];
  }
}

export function saveParameterRecord(parameterId: ParameterId, record: AnnualRecord): void {
  if (parameterId === "tss") {
    saveImportedRecords([record]);
    return;
  }
  try {
    const raw = localStorage.getItem(PARAM_STORAGE_KEY);
    const parsed: Record<string, AnnualRecord[]> = raw ? JSON.parse(raw) : {};
    const existing = Array.isArray(parsed[parameterId]) ? parsed[parameterId] : [];
    const key = `${record.river}-${record.year}`;
    const map = new Map<string, AnnualRecord>();
    for (const r of existing) map.set(`${r.river}-${r.year}`, r);
    const prev = map.get(key);
    map.set(key, {
      ...record,
      values: { ...(prev?.values ?? {}), ...record.values },
    });
    parsed[parameterId] = Array.from(map.values());
    localStorage.setItem(PARAM_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

export function loadImportedRecords(): AnnualRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveImportedRecords(records: AnnualRecord[]): void {
  const existing = loadImportedRecords();
  const merged = new Map<string, AnnualRecord>();

  for (const rec of existing) {
    merged.set(`${rec.river}-${rec.year}`, rec);
  }
  for (const rec of records) {
    const key = `${rec.river}-${rec.year}`;
    const prev = merged.get(key);
    merged.set(key, {
      ...rec,
      values: { ...(prev?.values ?? {}), ...rec.values },
    });
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(merged.values())));
}

export function clearImportedRecords(): void {
  localStorage.removeItem(STORAGE_KEY);
}

function normalizeRiver(input: string): River | null {
  const trimmed = input.trim().toLowerCase();
  const match = RIVERS.find((r) => r.toLowerCase() === trimmed);
  return match ?? null;
}

/**
 * Parses either a JSON array of AnnualRecord objects or a CSV file with columns:
 * `river,year,station,tss` (e.g. `Taplan,2026,T1,120.5`).
 */
export function parseImportedFile(
  content: string,
  filename: string
): { records: AnnualRecord[]; errors: string[] } {
  const errors: string[] = [];

  if (filename.toLowerCase().endsWith(".json")) {
    try {
      const data = JSON.parse(content);
      const list = Array.isArray(data) ? data : [data];
      const valid: AnnualRecord[] = [];
      list.forEach((item, idx) => {
        const river = normalizeRiver(String(item?.river ?? ""));
        const year = Number(item?.year);
        if (!river || !Number.isInteger(year) || typeof item?.values !== "object") {
          errors.push(`JSON item #${idx + 1}: invalid river, year, or values.`);
          return;
        }
        valid.push({
          river,
          year,
          provisional: Boolean(item.provisional ?? true),
          period: String(item.period ?? `${year} imported monitoring period`),
          values: item.values,
        });
      });
      return { records: valid, errors };
    } catch {
      return { records: [], errors: ["Invalid JSON syntax."] };
    }
  }

  // CSV parsing
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { records: [], errors: ["CSV must include a header row and at least one data row."] };
  }

  const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const riverIdx = header.indexOf("river");
  const yearIdx = header.indexOf("year");
  const stationIdx = header.indexOf("station");
  const tssIdx = header.findIndex((h) => h === "tss" || h === "value" || h === "recorded");

  if (riverIdx === -1 || yearIdx === -1 || stationIdx === -1 || tssIdx === -1) {
    return {
      records: [],
      errors: ["CSV header must include: river, year, station, tss"],
    };
  }

  const grouped = new Map<string, AnnualRecord>();

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim());
    const river = normalizeRiver(cols[riverIdx] ?? "");
    const year = Number(cols[yearIdx]);
    const station = (cols[stationIdx] ?? "").toUpperCase();
    const tss = Number(cols[tssIdx]);

    if (!river) {
      errors.push(`Row ${i + 1}: unknown river "${cols[riverIdx] ?? ""}".`);
      continue;
    }
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      errors.push(`Row ${i + 1}: invalid year "${cols[yearIdx] ?? ""}".`);
      continue;
    }
    if (!/^[KTS][1-6]$/.test(station)) {
      errors.push(`Row ${i + 1}: invalid station ID "${station}" (expected K1-K6, T1-T6, or S1-S6).`);
      continue;
    }
    if (Number.isNaN(tss) || tss < 0) {
      errors.push(`Row ${i + 1}: invalid TSS value "${cols[tssIdx] ?? ""}".`);
      continue;
    }

    const key = `${river}-${year}`;
    const existing = grouped.get(key) ?? {
      river,
      year,
      provisional: true,
      period: `${year} imported monitoring period`,
      values: {},
    };
    existing.values[station] = tss;
    grouped.set(key, existing);
  }

  return { records: Array.from(grouped.values()), errors };
}

export const SAMPLE_CSV = `river,year,station,tss
Taplan,2026,T1,145.2
Taplan,2026,T2,182.0
Taplan,2026,T3,95.4
Kematu,2026,K1,72.5
Kematu,2026,K2,110.0`;
