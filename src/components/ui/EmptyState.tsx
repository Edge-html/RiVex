import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { classNames } from "../../lib/format";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  icon: Icon,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={classNames(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-5 text-center",
        compact ? "py-6" : "py-12",
        className,
      )}
    >
      {Icon && (
        <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-500 ring-1 ring-brand-100">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <p className="font-display text-[14px] font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-md text-[12px] leading-relaxed text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
