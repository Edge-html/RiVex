import type { Severity } from "../../data/types";
import { SEVERITY_BADGE_CLASS, SEVERITY_HEX } from "../../data";
import { classNames } from "../../lib/format";

interface SeverityBadgeProps {
  severity: Severity;
  className?: string;
  withDot?: boolean;
}

export function SeverityBadge({ severity, className, withDot = true }: SeverityBadgeProps) {
  return (
    <span className={classNames("badge whitespace-nowrap", SEVERITY_BADGE_CLASS[severity], className)}>
      {withDot && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: SEVERITY_HEX[severity] }}
        />
      )}
      {severity}
    </span>
  );
}
