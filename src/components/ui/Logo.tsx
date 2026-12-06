import { Waves } from "lucide-react";
import rivexLogo from "../../assets/rivex-logo.jpg";
import { classNames } from "../../lib/format";

interface LogoMarkProps {
  className?: string;
  onDark?: boolean;
}

export function LogoMark({ className, onDark = true }: LogoMarkProps) {
  return (
    <span
      className={classNames(
        "relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border bg-white p-0.5 shadow-sm",
        onDark ? "border-white/25" : "border-brand-200",
        className,
      )}
    >
      <img
        src={rivexLogo}
        alt="RiVex logo"
        className="h-full w-full object-contain"
      />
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
