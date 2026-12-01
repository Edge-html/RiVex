import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { classNames } from "../../lib/format";

type Tone = "brand" | "emerald" | "amber" | "red" | "violet" | "slate" | "teal";

const TONES: Record<Tone, { icon: string; accent: string }> = {
  brand: { icon: "bg-brand-50 text-brand-600 ring-brand-100", accent: "bg-brand-500" },
  emerald: { icon: "bg-emerald-50 text-emerald-600 ring-emerald-100", accent: "bg-emerald-500" },
  amber: { icon: "bg-amber-50 text-amber-600 ring-amber-100", accent: "bg-amber-500" },
  red: { icon: "bg-rose-50 text-rose-600 ring-rose-100", accent: "bg-rose-500" },
  violet: { icon: "bg-violet-50 text-violet-600 ring-violet-100", accent: "bg-violet-500" },
  slate: { icon: "bg-slate-100 text-slate-600 ring-slate-200", accent: "bg-slate-400" },
  teal: { icon: "bg-teal-50 text-teal-600 ring-teal-100", accent: "bg-teal-500" },
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: Tone;
  className?: string;
}

export function StatCard({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  tone = "brand",
  className,
}: StatCardProps) {
  const colors = TONES[tone];

  return (
    <article className={classNames("stat-card group", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] font-semibold uppercase leading-[1.35] tracking-[0.09em] text-slate-500">
          {label}
        </p>
        <span
          className={classNames(
            "grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1 transition-transform duration-200 group-hover:-translate-y-0.5",
            colors.icon,
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="font-display text-[26px] font-semibold leading-none tracking-[-0.04em] text-ink">
          {value}
        </span>
        {unit && <span className="text-[11px] font-semibold text-slate-400">{unit}</span>}
      </div>
      {hint && <div className="mt-2 text-[10.5px] leading-snug text-slate-500">{hint}</div>}
      <span
        className={classNames(
          "absolute inset-x-4 bottom-0 h-[2px] rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-100",
          colors.accent,
        )}
      />
    </article>
  );
}
