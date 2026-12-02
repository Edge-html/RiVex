import type { ReactNode } from "react";
import heroImage from "../../assets/river-hero.jpg";
import { classNames } from "../../lib/format";

interface PageHeroProps {
  eyebrow: string;
  title: ReactNode;
  description: string;
  children?: ReactNode;
  compact?: boolean;
  className?: string;
  imageClassName?: string;
}

export function PageHero({
  eyebrow,
  title,
  description,
  children,
  compact = false,
  className,
  imageClassName,
}: PageHeroProps) {
  return (
    <section
      className={classNames(
        "relative isolate overflow-hidden border-b border-brand-100/80 bg-gradient-to-r from-brand-50/70 via-white to-white",
        className,
      )}
    >
      <div className="absolute inset-y-0 right-0 w-full sm:w-[50%] lg:w-[46%]">
        <img
          src={heroImage}
          alt="Mountain river landscape"
          className={classNames(
            "h-full w-full object-cover object-center opacity-30 sm:opacity-100",
            imageClassName,
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-white/85 sm:from-white sm:via-white/35 sm:to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-white/40 via-transparent to-transparent" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1500px] px-4 sm:px-6 lg:px-8">
        <div
          className={classNames(
            "flex w-full max-w-xl flex-col justify-center gap-3 sm:max-w-[56%] 2xl:max-w-[640px]",
            compact ? "py-6 sm:py-7 lg:py-8" : "py-7 sm:py-9 lg:py-10",
          )}
        >
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-brand-600">
            {eyebrow}
          </p>
          <h1
            className={classNames(
              "font-display font-semibold tracking-[-0.035em] text-ink",
              compact ? "text-[26px] sm:text-[30px] lg:text-[34px]" : "text-[30px] sm:text-[36px] lg:text-[40px]",
            )}
          >
            {title}
          </h1>
          <p className="max-w-xl text-[12.5px] leading-relaxed text-slate-600 sm:text-[13px]">
            {description}
          </p>
          {children && <div className="mt-1">{children}</div>}
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-brand-500/20 via-transparent to-transparent" />
    </section>
  );
}
