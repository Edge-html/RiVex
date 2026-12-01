import type { ReactNode } from "react";
import { classNames } from "../../lib/format";

interface SectionCardProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  noPadding?: boolean;
}

export function SectionCard({
  title,
  subtitle,
  icon,
  action,
  children,
  className,
  bodyClassName,
  noPadding = false,
}: SectionCardProps) {
  return (
    <section className={classNames("card flex min-w-0 flex-col overflow-hidden", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-start gap-2.5">
            {icon && (
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="card-title leading-tight">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={classNames(!noPadding && "card-pad", "min-w-0 flex-1", bodyClassName)}>
        {children}
      </div>
    </section>
  );
}

interface MetricProps {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}

export function Metric({ label, value, hint, className }: MetricProps) {
  return (
    <div className={classNames("flex items-baseline justify-between gap-3 py-1.5", className)}>
      <span className="text-[11.5px] text-slate-500">{label}</span>
      <span className="text-right text-[12px] font-semibold text-slate-700">
        {value}
        {hint && <span className="ml-1 font-normal text-slate-400">{hint}</span>}
      </span>
    </div>
  );
}
