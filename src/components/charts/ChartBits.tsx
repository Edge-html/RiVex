import type { ReactNode } from "react";

export const AXIS_TICK = { fontSize: 10.5, fill: "#708699" };

export const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid #e2e8f0",
  boxShadow: "0 18px 40px -20px rgba(10,38,59,0.35)",
  fontSize: 11,
  padding: "8px 10px",
} as const;

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string | number;
    value?: string | number | null;
    color?: string;
    stroke?: string;
    fill?: string;
    dataKey?: string | number;
    payload?: Record<string, unknown>;
  }>;
  label?: string | number;
  unit?: string;
  digits?: number;
  valueLabel?: string;
  extra?: (payload: Record<string, unknown>) => ReactNode;
}

export function ChartTooltip({
  active,
  payload,
  label,
  unit,
  digits = 2,
  valueLabel,
  extra,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="min-w-[150px] rounded-xl border border-slate-200 bg-white/95 px-3 py-2.5 shadow-float backdrop-blur">
      {label !== undefined && (
        <p className="mb-1.5 border-b border-slate-100 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, index) => {
          if (entry.value === null || entry.value === undefined) {
            return (
              <div key={String(entry.dataKey ?? index)} className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color ?? entry.stroke ?? "#2E78AE" }}
                />
                <span className="text-[11px] text-slate-500">{entry.name ?? valueLabel}</span>
                <span className="ml-auto text-[11px] font-semibold text-slate-400">No Available Data</span>
              </div>
            );
          }
          const numeric = typeof entry.value === "number";
          return (
            <div key={String(entry.dataKey ?? index)} className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? entry.stroke ?? "#2E78AE" }}
              />
              <span className="text-[11px] text-slate-500">{entry.name ?? valueLabel}</span>
              <span className="ml-auto text-[11.5px] font-semibold tabular-nums text-ink">
                {numeric ? Number(entry.value).toFixed(digits) : String(entry.value)}
                {unit ? <span className="ml-0.5 text-[9.5px] font-medium text-slate-400">{unit}</span> : null}
              </span>
            </div>
          );
        })}
        {extra && payload[0]?.payload && (
          <div className="mt-1.5 border-t border-slate-100 pt-1.5">{extra(payload[0].payload)}</div>
        )}
      </div>
    </div>
  );
}
