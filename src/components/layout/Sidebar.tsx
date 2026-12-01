import { NavLink } from "react-router-dom";
import { X } from "lucide-react";
import { Logo } from "../ui/Logo";
import { RESEARCH_NAV, WORKSPACE_NAV, type NavItem } from "./navItems";
import { classNames } from "../../lib/format";

function SidebarLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        classNames(
          "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12.8px] font-medium transition-all duration-150",
          isActive
            ? "bg-white/[0.13] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            : "text-brand-100/75 hover:bg-white/[0.07] hover:text-white",
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={classNames(
              "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-300 transition-opacity",
              isActive ? "opacity-100" : "opacity-0",
            )}
          />
          <span
            className={classNames(
              "grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors",
              isActive
                ? "bg-brand-300/15 text-brand-200"
                : "bg-white/[0.06] text-brand-200/80 group-hover:bg-white/10 group-hover:text-brand-200",
            )}
          >
            <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <>
      <div
        className={classNames(
          "fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-sm transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={classNames(
          "river-gradient fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col overflow-hidden text-white shadow-2xl transition-transform duration-300 ease-out lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="sidebar-noise pointer-events-none absolute inset-0" />

        <div className="relative z-10 flex h-[76px] items-center justify-between border-b border-white/10 px-5">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-brand-100/70 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="relative z-10 no-scrollbar flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-2 px-3 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-brand-200/45">
            Decision workspace
          </p>
          <div className="space-y-0.5">
            {WORKSPACE_NAV.map((item) => (
              <SidebarLink key={item.to} item={item} onNavigate={onClose} />
            ))}
          </div>

          <p className="mb-2 mt-6 px-3 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-brand-200/45">
            Research
          </p>
          <div className="space-y-0.5">
            {RESEARCH_NAV.map((item) => (
              <SidebarLink key={item.to} item={item} onNavigate={onClose} />
            ))}
          </div>
        </nav>

        <div className="relative z-10 px-3 pb-4">
          <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur">
            <div className="flex items-center justify-between">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-brand-200/60">
                Study coverage
              </p>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.15)]" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-display text-[24px] font-semibold leading-none text-white">18</span>
              <span className="text-[11px] text-brand-100/70">monitoring stations</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {["Kematu", "Taplan", "Silway"].map((river) => (
                <span
                  key={river}
                  className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[9px] font-medium text-brand-100/75"
                >
                  {river}
                </span>
              ))}
              <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[9px] font-medium text-brand-100/75">
                2021–2025
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between px-1 text-[9px] text-brand-200/40">
            <span>Region XII · Philippines</span>
            <span>v1.0</span>
          </div>
        </div>

        <svg
          viewBox="0 0 264 150"
          className="pointer-events-none absolute -bottom-1 left-0 z-0 w-full opacity-70"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="side-wave-a" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#50A7D6" stopOpacity="0.25" />
              <stop offset="1" stopColor="#8FD1F0" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="side-wave-b" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#E3F3FD" stopOpacity="0.12" />
              <stop offset="1" stopColor="#50A7D6" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <path
            d="M0 96C35 58 62 72 96 96s62 30 98 4 50-38 70-26v76H0Z"
            fill="url(#side-wave-a)"
          />
          <path
            d="M0 120c38-26 70-18 104 4s76 24 110-2 38-20 50-14v42H0Z"
            fill="url(#side-wave-b)"
          />
          <path
            d="M0 108c36-38 64-34 96-10s68 32 104 6 46-26 64-18"
            fill="none"
            stroke="#8FD1F0"
            strokeOpacity="0.13"
            strokeWidth="1"
          />
        </svg>
      </aside>
    </>
  );
}
