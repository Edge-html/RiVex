import type { ReactNode } from "react";
import heroImage from "../../assets/river-hero.jpg";
import { MapPin } from "lucide-react";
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
        "relative isolate overflow-hidden rounded-2xl border border-brand-100/90 bg-white shadow-card",
        className,
      )}
    >
      <div className="absolute inset-y-0 right-0 w-[54%] sm:w-[46%]">
        <img
          src={heroImage}
          alt="Mountain river landscape"
          className={classNames(
            "h-full w-full object-cover object-center",
            imageClassName,
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/50 to-transparent sm:from-white sm:via-white/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-white/40 via-transparent to-transparent" />
      </div>

      <div
        className={classNames(
          "relative z-10 flex flex-col justify-center gap-3 px-5 sm:px-7",
          compact ? "py-5 sm:py-6" : "py-7 sm:py-8 lg:py-9",
        )}
      >
        <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-brand-600">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-50 ring-1 ring-brand-100">
            <MapPin className="h-2.5 w-2.5" />
          </span>
          {eyebrow}
        </div>
        <div className="max-w-2xl">
          <h1
            className={classNames(
              "font-display font-semibold tracking-[-0.035em] text-ink",
              compact ? "text-[24px] sm:text-[28px]" : "text-[28px] sm:text-[34px] lg:text-[38px]",
            )}
          >
            {title}
          </h1>
          <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-slate-600 sm:text-[13px]">
            {description}
          </p>
        </div>
        {children && <div className="mt-1">{children}</div>}
      </div>

      <div className="pointer-events-none absolute -left-10 top-1/2 hidden h-44 w-44 -translate-y-1/2 rounded-full bg-brand-100/35 blur-3xl sm:block" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-brand-500/20 via-transparent to-transparent" />
    </section>
  );
}
