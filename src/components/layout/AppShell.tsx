import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Database, ShieldCheck } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { usePageAnalytics } from "../../hooks/usePageAnalytics";

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  usePageAnalytics();

  useEffect(() => {
    setSidebarOpen(false);
    if (location.hash) {
      const target = document.querySelector(location.hash);
      if (target) {
        const timeout = window.setTimeout(() => {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 60);
        return () => window.clearTimeout(timeout);
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [sidebarOpen]);

  return (
    <div className="min-h-screen bg-surface">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-h-screen flex-col lg:pl-[264px]">
        <Header onOpenSidebar={() => setSidebarOpen(true)} />

        <main className="flex-1">
          <div className="app-content mx-auto w-full max-w-[1500px] px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6">
            <Outlet />
          </div>
        </main>

        <footer className="mt-2 border-t border-slate-200/80 bg-white/60">
          <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-2 px-4 py-4 text-[10.5px] text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-display text-[11px] font-semibold text-slate-500">RiVex</span>
              <span className="hidden h-3 w-px bg-slate-200 sm:block" />
              <span>River Water Quality Mapping &amp; Decision Support System</span>
              <span className="hidden h-3 w-px bg-slate-200 sm:block" />
              <span>Region XII, Philippines</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <Link to="/about#data-notes" className="flex items-center gap-1.5 hover:text-brand-600">
                <Database className="h-3 w-3" /> Data notes
              </Link>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3 w-3" /> Historical data only — not real-time monitoring
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
