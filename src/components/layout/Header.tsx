import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  CircleHelp,
  Database,
  Info,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { SearchBox } from "./SearchBox";
import { LogoMark } from "../ui/Logo";
import { ImportDataModal } from "../ui/ImportDataModal";
import { DATA_NOTES } from "../../data";
import { firebaseConfig } from "../../lib/firebase";
import { useAuth } from "../../lib/auth";
import { useOutsideClick } from "../../hooks/useOutsideClick";
import { classNames } from "../../lib/format";

function NotificationMenu() {
  const [open, setOpen] = useState(false);
  const ref = useOutsideClick<HTMLDivElement>(open, () => setOpen(false));
  const notices = DATA_NOTES.slice(0, 3);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={classNames(
          "relative grid h-9 w-9 place-items-center rounded-xl border text-slate-500 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600",
          open ? "border-brand-200 bg-brand-50 text-brand-600" : "border-slate-200 bg-white",
        )}
        aria-label="Data notices"
        aria-expanded={open}
      >
        <Bell className="h-4 w-4" />
        <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-white" />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-float">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <p className="font-display text-[13px] font-semibold text-ink">Data notices</p>
              <p className="text-[10px] text-slate-400">Dataset verification and coverage</p>
            </div>
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[9.5px] font-semibold text-brand-600 ring-1 ring-brand-100">
              {notices.length} new
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {notices.map((notice) => (
              <div key={notice} className="flex gap-2.5 px-4 py-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-100">
                  <AlertTriangle className="h-3 w-3" />
                </span>
                <p className="text-[11px] leading-relaxed text-slate-600">{notice}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2.5">
            <Link
              to="/about#data-notes"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between text-[11px] font-semibold text-brand-600 hover:text-brand-800"
            >
              View all data notes
              <ChevronDown className="h-3.5 w-3.5 -rotate-90" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const ref = useOutsideClick<HTMLDivElement>(open, () => setOpen(false));
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <Link
        to="/login?redirect=/admin"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600"
        aria-label="Login as Admin"
      >
        <LogIn className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Login as Admin</span>
      </Link>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={classNames(
          "flex items-center gap-2 rounded-xl border p-1 pr-1.5 transition-colors hover:border-brand-200 hover:bg-brand-50",
          open ? "border-brand-200 bg-brand-50" : "border-slate-200 bg-white",
        )}
        aria-label="Open account menu"
        aria-expanded={open}
      >
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-800 font-display text-[10px] font-bold text-white shadow-sm">
          {initials(user.name)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block max-w-[120px] truncate text-[10.5px] font-semibold leading-tight text-slate-700">
            {user.name}
          </span>
          <span className="block text-[8.5px] capitalize leading-tight text-slate-400">
            {user.role}
          </span>
        </span>
        <ChevronDown className="hidden h-3 w-3 text-slate-400 sm:block" />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-float">
          <div className="river-gradient relative overflow-hidden px-4 py-4 text-white">
            <div className="sidebar-noise absolute inset-0" />
            <div className="relative flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/20 bg-white/10 font-display text-[11px] font-bold">
                {initials(user.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-[13px] font-semibold">{user.name}</p>
                <p className="truncate text-[10px] text-brand-100/75">{user.email}</p>
              </div>
            </div>
            <span className="relative mt-3 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-brand-100">
              {isAdmin ? <ShieldCheck className="h-2.5 w-2.5" /> : <UserRound className="h-2.5 w-2.5" />}
              {isAdmin ? "Administrator" : "Normal user"}
            </span>
          </div>
          <div className="p-1.5">
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-medium text-slate-600 hover:bg-slate-50"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-brand-500" /> Admin console
              </Link>
            )}
            <Link
              to="/about"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-medium text-slate-600 hover:bg-slate-50"
            >
              <Info className="h-3.5 w-3.5 text-slate-400" /> About the research
            </Link>
            <Link
              to="/stations"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-medium text-slate-600 hover:bg-slate-50"
            >
              <Database className="h-3.5 w-3.5 text-slate-400" /> Monitoring records
            </Link>
            <Link
              to="/about#data-notes"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-medium text-slate-600 hover:bg-slate-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-slate-400" /> Data notes &amp; limitations
            </Link>
          </div>
          <div className="border-t border-slate-100 p-1.5">
            <button
              type="button"
              onClick={() => {
                logout();
                setOpen(false);
                navigate("/");
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
          <div className="border-t border-slate-100 bg-slate-50/60 px-3 py-2.5">
            <div className="flex items-center justify-between text-[9.5px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Firebase analytics configured
              </span>
              <span className="font-mono">{firebaseConfig.projectId}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface HeaderProps {
  onOpenSidebar: () => void;
}

export function Header({ onOpenSidebar }: HeaderProps) {
  const [importOpen, setImportOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const { isAdmin } = useAuth();

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        const input = document.getElementById("global-search") as HTMLInputElement | null;
        input?.focus();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="flex h-[68px] items-center gap-2 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <NavLink to="/" className="flex shrink-0 items-center gap-2 lg:hidden" aria-label="RiVex home">
          <LogoMark onDark={false} className="h-8 w-8 rounded-lg" />
          <span className="font-display text-[17px] font-bold tracking-[-0.04em] text-ink">
            Ri<span className="text-brand-600">Vex</span>
          </span>
        </NavLink>

        <div className="hidden min-w-0 items-center gap-3 xl:flex">
          <span className="h-8 w-px bg-slate-200" />
          <div className="min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.17em] text-brand-500">
              Decision support platform
            </p>
            <p className="truncate text-[11.5px] font-medium text-slate-500">
              River water quality mapping · Region XII, Philippines
            </p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <SearchBox id="global-search" className="hidden w-[280px] md:block lg:w-[340px] xl:w-[380px]" />

          <button
            type="button"
            onClick={() => setMobileSearch((current) => !current)}
            className={classNames(
              "grid h-9 w-9 place-items-center rounded-xl border transition-colors md:hidden",
              mobileSearch
                ? "border-brand-200 bg-brand-50 text-brand-600"
                : "border-slate-200 bg-white text-slate-500 hover:border-brand-200 hover:bg-brand-50",
            )}
            aria-label={mobileSearch ? "Close search" : "Open search"}
          >
            {mobileSearch ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          <NavLink
            to="/about"
            className="hidden h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600 sm:grid"
            aria-label="About RiVex"
          >
            <CircleHelp className="h-4 w-4" />
          </NavLink>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600"
              aria-label="Import data"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Import Data</span>
            </button>
          )}

          <NotificationMenu />
          <ProfileMenu />
        </div>
      </div>

      <ImportDataModal open={importOpen} onClose={() => setImportOpen(false)} />

      {mobileSearch && (
        <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
          <SearchBox autoFocus onNavigate={() => setMobileSearch(false)} />
        </div>
      )}
    </header>
  );
}
