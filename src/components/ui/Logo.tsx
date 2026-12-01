import { Waves } from "lucide-react";
import { classNames } from "../../lib/format";

interface LogoMarkProps {
  className?: string;
  onDark?: boolean;
}

export function LogoMark({ className, onDark = true }: LogoMarkProps) {
  return (
    <span
      className={classNames(
        "relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border shadow-inner",
        onDark
          ? "border-white/20 bg-white/10"
          : "border-brand-400/30 bg-gradient-to-br from-brand-500 to-brand-800 shadow-brand-900/20",
        className,
      )}
    >
      <svg viewBox="0 0 44 44" className="h-7 w-7" aria-hidden="true">
        <path
          d="M7 26.5c4.5-6.5 8.5-6.5 13 0s8.5 6.5 13 0"
          fill="none"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M7 32.5c4.5-6.5 8.5-6.5 13 0s8.5 6.5 13 0"
          fill="none"
          stroke="#8FD1F0"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.95"
        />
        <path
          d="M11 20.5c3.5-5 6.8-5 10.5 0s7 5 10.5 0"
          fill="none"
          stroke="#BAE6FD"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.6"
        />
      </svg>
    </span>
  );
}

interface LogoProps {
  compact?: boolean;
  onDark?: boolean;
  className?: string;
}

export function Logo({ compact = false, onDark = true, className }: LogoProps) {
  return (
    <div className={classNames("flex items-center gap-2.5", className)}>
      <LogoMark onDark={onDark} />
      {!compact && (
        <div className="leading-none">
          <div className="flex items-baseline gap-1">
            <span
              className={classNames(
                "font-display text-[22px] font-bold tracking-[-0.04em]",
                onDark ? "text-white" : "text-ink",
              )}
            >
              Ri
              <span className={onDark ? "text-brand-300" : "text-brand-600"}>Vex</span>
            </span>
            <Waves
              className={classNames(
                "h-3.5 w-3.5",
                onDark ? "text-brand-300" : "text-brand-500",
              )}
            />
          </div>
          <p
            className={classNames(
              "mt-1.5 max-w-[168px] text-[8.5px] font-medium uppercase leading-[1.35] tracking-[0.13em]",
              onDark ? "text-brand-100/70" : "text-slate-500",
            )}
          >
            River Water Quality
            <br />
            Mapping &amp; Decision Support
          </p>
        </div>
      )}
    </div>
  );
}
