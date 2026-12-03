import type { ReactNode } from "react";
import { classNames } from "../../lib/format";

interface PageBodyProps {
  children: ReactNode;
  className?: string;
  /** Stretch content to the workspace edges instead of the padded column. */
  fullBleed?: boolean;
}

/** Shared content column used below the full-width page banner. */
export function PageBody({ children, className, fullBleed = false }: PageBodyProps) {
  return (
    <div
      className={classNames(
        fullBleed
          ? "w-full py-4 sm:py-5 lg:py-6"
          : "mx-auto w-full max-w-[1500px] px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6",
        className,
      )}
    >
      {children}
    </div>
  );
}
