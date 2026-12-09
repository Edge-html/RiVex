import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CornerDownLeft,
  MapPin,
  Search,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Waves,
  X,
  type LucideIcon,
} from "lucide-react";
import { ALL_NAV } from "../layout/navItems";
import { OBSERVATIONS, RIVERS, RIVER_DETAILS, STATIONS } from "../../data";
import { PARAMETERS } from "../../data/parameters";
import { useOutsideClick } from "../../hooks/useOutsideClick";
import { classNames } from "../../lib/format";

function latestYearForStation(stationId: string): number {
  const years = OBSERVATIONS.filter((observation) => observation.stationId === stationId).map(
    (observation) => observation.year,
  );
  return years.length ? Math.max(...years) : 2023;
}

const QUICK_LINKS: { label: string; description: string; to: string; icon: LucideIcon }[] = [
  {
    label: "Explore the river map",
    description: "18 stations · graph connections",
    to: "/map",
    icon: MapPin,
  },
  {
    label: "Correction priorities",
    description: "Ranked by normalized violation",
    to: "/priorities",
    icon: Target,
  },
  {
    label: "Planning simulator",
    description: "Minimax correction scenarios",
    to: "/simulator",
    icon: SlidersHorizontal,
  },
];

interface SearchBoxProps {
  className?: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
  id?: string;
}

export function SearchBox({ className, autoFocus, onNavigate, id }: SearchBoxProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();
  const containerRef = useOutsideClick<HTMLDivElement>(open, () => setOpen(false));

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) {
      return {
        stations: [],
        rivers: [],
        pages: [],
        parameters: [],
      };
    }

    return {
      stations: STATIONS.filter((station) =>
        [station.id, station.river, station.location, station.municipality, `station ${station.number}`]
          .join(" ")
          .toLowerCase()
          .includes(term),
      ).slice(0, 6),
      rivers: RIVERS.filter((river) =>
        `${river} ${RIVER_DETAILS[river].municipality}`.toLowerCase().includes(term),
      ),
      pages: ALL_NAV.filter((item) =>
        `${item.label} ${item.description}`.toLowerCase().includes(term),
      ).slice(0, 4),
      parameters: PARAMETERS.filter((parameter) =>
        `${parameter.name} ${parameter.short} ${parameter.id}`.toLowerCase().includes(term),
      ).slice(0, 4),
    };
  }, [query]);

  const hasResults =
    results.stations.length +
      results.rivers.length +
      results.pages.length +
      results.parameters.length >
    0;

  const go = (path: string) => {
    setOpen(false);
    setQuery("");
    onNavigate?.();
    navigate(path);
  };

  const goToStation = (stationId: string, river: string) => {
    const year = latestYearForStation(stationId);
    go(`/map?station=${stationId}&river=${encodeURIComponent(river)}&year=${year}`);
  };

  const firstResultPath = () => {
    if (results.stations[0]) {
      const station = results.stations[0];
      return `/map?station=${station.id}&river=${encodeURIComponent(station.river)}&year=${latestYearForStation(station.id)}`;
    }
    if (results.pages[0]) return results.pages[0].to;
    if (results.rivers[0]) return `/map?river=${encodeURIComponent(results.rivers[0])}&year=2023`;
    return null;
  };

  return (
    <div ref={containerRef} className={classNames("relative", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          ref={inputRef}
          id={id}
          type="text"
          value={query}
          placeholder="Search rivers, stations, or parameters…"
          className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-16 text-[12.5px] text-slate-700 shadow-sm outline-none transition-all placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-500/10"
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              const path = firstResultPath();
              if (path) go(path);
            }
            if (event.key === "Escape") {
              setOpen(false);
              inputRef.current?.blur();
            }
          }}
          aria-label="Search rivers, stations, or parameters"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="grid h-6 w-6 place-items-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] font-semibold text-slate-400 sm:inline-block">
              /
            </kbd>
          )}
        </div>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-float">
          <div className="no-scrollbar max-h-[min(68vh,520px)] overflow-y-auto p-2">
            {!query.trim() && (
              <div>
                <p className="px-2.5 pb-1.5 pt-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Quick access
                </p>
                {QUICK_LINKS.map((link) => {
                  const Icon = link.icon;
                  return (
                    <button
                      key={link.to}
                      type="button"
                      onClick={() => go(link.to)}
                      className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-brand-50"
                    >
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-500 ring-1 ring-brand-100">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] font-semibold text-slate-700 group-hover:text-brand-700">
                          {link.label}
                        </span>
                        <span className="block text-[10.5px] text-slate-400">{link.description}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-500" />
                    </button>
                  );
                })}
                <div className="mx-2.5 mt-1 flex items-center gap-1.5 border-t border-slate-100 pt-2.5 text-[10px] text-slate-400">
                  <CornerDownLeft className="h-3 w-3" /> Press Enter to open the first result
                </div>
              </div>
            )}

            {query.trim() && !hasResults && (
              <div className="px-3 py-8 text-center">
                <p className="text-[12.5px] font-semibold text-slate-600">No matching records</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Try a station ID such as K2, a river name, or a parameter.
                </p>
              </div>
            )}

            {results.stations.length > 0 && (
              <div className="mb-1">
                <p className="px-2.5 pb-1 pt-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Monitoring stations
                </p>
                {results.stations.map((station) => (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => goToStation(station.id, station.river)}
                    className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-brand-50"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-50 text-brand-600 ring-1 ring-slate-200 group-hover:bg-white">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="font-display text-[11.5px] font-bold text-ink">
                          {station.id}
                        </span>
                        <span className="text-[11.5px] font-medium text-slate-600">
                          {RIVER_DETAILS[station.river].label}
                        </span>
                        <span className="text-[9.5px] text-slate-400">
                          Station {station.number}
                        </span>
                      </span>
                      <span className="block truncate text-[10.5px] text-slate-400">
                        {station.location} · {station.municipality}
                      </span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-500" />
                  </button>
                ))}
              </div>
            )}

            {results.rivers.length > 0 && (
              <div className="mb-1">
                <p className="px-2.5 pb-1 pt-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Rivers
                </p>
                {results.rivers.map((river) => (
                  <button
                    key={river}
                    type="button"
                    onClick={() => go(`/map?river=${encodeURIComponent(river)}&year=2023`)}
                    className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-brand-50"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-50 text-teal-600 ring-1 ring-teal-100">
                      <Waves className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-semibold text-slate-700">
                        {RIVER_DETAILS[river].label}
                      </span>
                      <span className="block truncate text-[10.5px] text-slate-400">
                        {RIVER_DETAILS[river].municipality}
                      </span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-brand-500" />
                  </button>
                ))}
              </div>
            )}

            {results.pages.length > 0 && (
              <div className="mb-1">
                <p className="px-2.5 pb-1 pt-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Pages
                </p>
                {results.pages.map((page) => {
                  const Icon = page.icon;
                  return (
                    <button
                      key={page.to}
                      type="button"
                      onClick={() => go(page.to)}
                      className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-brand-50"
                    >
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-slate-200">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] font-semibold text-slate-700">
                          {page.label}
                        </span>
                        <span className="block text-[10.5px] text-slate-400">{page.description}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-brand-500" />
                    </button>
                  );
                })}
              </div>
            )}

            {results.parameters.length > 0 && (
              <div>
                <p className="px-2.5 pb-1 pt-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Water quality parameters
                </p>
                {results.parameters.map((parameter) => (
                  <button
                    key={parameter.id}
                    type="button"
                    disabled={!parameter.available}
                    onClick={() => {
                      if (parameter.available) go(`/map?parameter=${parameter.id}`);
                    }}
                    className={classNames(
                      "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors",
                      parameter.available ? "hover:bg-brand-50" : "cursor-default opacity-55",
                    )}
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-slate-200">
                      {parameter.id === "tss" ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : (
                        <Waves className="h-4 w-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-semibold text-slate-700">
                        {parameter.name} ({parameter.short})
                      </span>
                      <span className="block text-[10.5px] text-slate-400">
                        {parameter.guidelineLabel}
                      </span>
                    </span>
                    {parameter.available ? (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-400">
                        No data yet
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
