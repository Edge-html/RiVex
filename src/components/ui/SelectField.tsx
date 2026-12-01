import type { LucideIcon } from "lucide-react";
import { classNames } from "../../lib/format";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  icon?: LucideIcon;
  className?: string;
  selectClassName?: string;
  id?: string;
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  icon: Icon,
  className,
  selectClassName,
  id,
}: SelectFieldProps) {
  return (
    <label className={classNames("block min-w-0", className)} htmlFor={id}>
      <span className="filter-label">
        {Icon && <Icon className="h-3 w-3 text-brand-500" />}
        {label}
      </span>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={classNames("select-input", selectClassName)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

interface SegmentedOption {
  value: string;
  label: string;
}

interface SegmentedControlProps {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  size?: "sm" | "md";
}

export function SegmentedControl({
  options,
  value,
  onChange,
  className,
  size = "md",
}: SegmentedControlProps) {
  return (
    <div
      className={classNames(
        "inline-flex items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50 p-0.5",
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={classNames(
            "rounded-[9px] font-semibold transition-all",
            size === "sm" ? "px-2.5 py-1 text-[10.5px]" : "px-3 py-1.5 text-[11.5px]",
            value === option.value
              ? "bg-white text-brand-700 shadow-sm ring-1 ring-slate-200"
              : "text-slate-500 hover:text-slate-700",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
