import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { formatNumber, formatPercent } from "../../lib/format";
import type { Summary } from "../../data";

interface ComplianceDonutProps {
  summary: Summary;
  height?: number;
}

export function ComplianceDonut({ summary, height = 164 }: ComplianceDonutProps) {
  const total = summary.total;
  const data =
    total === 0
      ? []
      : [
          {
            name: "Compliant",
            value: summary.compliant,
            color: "#16A34A",
          },
          {
            name: "Noncompliant",
            value: summary.noncompliant,
            color: "#EF6A6A",
          },
        ];

  return (
    <div>
      <div className="relative mx-auto w-full max-w-[230px]" style={{ height }}>
        {total === 0 ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-[11px] text-slate-400">No observations</p>
          </div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="64%"
                  outerRadius="88%"
                  paddingAngle={2}
                  cornerRadius={5}
                  strokeWidth={0}
                  isAnimationActive
                  animationDuration={650}
                >
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[22px] font-semibold tracking-[-0.04em] text-ink">
                {formatPercent(summary.complianceRate, 2)}
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                compliant
              </span>
              <span className="mt-0.5 text-[9px] text-slate-400">
                {formatNumber(total, 0)} observations
              </span>
            </div>
          </>
        )}
      </div>

      <div className="mt-1 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-2.5 py-2">
          <div className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> Compliant
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="font-display text-[16px] font-semibold text-emerald-800">
              {summary.compliant}
            </span>
            <span className="text-[9.5px] text-emerald-700/70">
              {total === 0 ? "0%" : formatPercent((summary.compliant / total) * 100, 2)}
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-rose-100 bg-rose-50/60 px-2.5 py-2">
          <div className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-rose-700">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" /> Noncompliant
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="font-display text-[16px] font-semibold text-rose-800">
              {summary.noncompliant}
            </span>
            <span className="text-[9.5px] text-rose-700/70">
              {total === 0 ? "0%" : formatPercent((summary.noncompliant / total) * 100, 2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
