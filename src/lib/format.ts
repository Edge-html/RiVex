export function formatNumber(value: number, maxFractionDigits = 3): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

/**
 * Formats a dimensionless normalized violation to three decimal places using
 * decimal half-up rounding. Plain `toFixed` rounds 3.8625 down to 3.862 because
 * of binary floating point, while the study reports 3.863.
 */
export function formatNormalized(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  // The epsilon absorbs binary error when an exact decimal half such as
  // 0.1225 is stored as 0.12249999999999997.
  const rounded = Math.round(Number(`${value}e3`) + 1e-9);
  return Number(`${rounded}e-3`).toFixed(3);
}

export function formatPercent(value: number, maxFractionDigits = 2): string {
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: maxFractionDigits,
    minimumFractionDigits: maxFractionDigits,
  }).format(value)}%`;
}

export function formatCoordinate(latitude: number | null, longitude: number | null): string {
  if (latitude === null || longitude === null) return "Coordinates pending verification";
  return `${latitude.toFixed(5)}° N, ${longitude.toFixed(5)}° E`;
}

export function formatDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function classNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function downloadCsv(filename: string, rows: Array<Array<string | number>>): void {
  const escape = (value: string | number) => {
    const stringValue = String(value);
    return /[",\n]/.test(stringValue) ? `"${stringValue.replaceAll('"', '""')}"` : stringValue;
  };
  const csv = rows.map((row) => row.map(escape).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
