import { Info } from "lucide-react";
import { classNames } from "../../lib/format";

interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  className?: string;
}

export function Toggle({ checked, onChange, label, description, className }: ToggleProps) {
  return (
    <label className={classNames("flex cursor-pointer items-center gap-2.5", className)}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={classNames(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
          checked ? "bg-brand-500" : "bg-slate-300",
        )}
      >
        <span
          className={classNames(
            "inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-[18px]" : "translate-x-[3px]",
          )}
        />
      </button>
      <span className="text-[11.5px] font-medium text-slate-600">
        {label}
        {description && (
          <span className="block text-[10px] font-normal text-slate-400">{description}</span>
        )}
      </span>
    </label>
  );
}

interface InfoHintProps {
  text: string;
  className?: string;
}

export function InfoHint({ text, className }: InfoHintProps) {
  return (
    <span
      className={classNames(
        "inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full text-slate-400 transition-colors hover:text-brand-500",
        className,
      )}
      title={text}
      aria-label={text}
    >
      <Info className="h-3.5 w-3.5" />
    </span>
  );
}
