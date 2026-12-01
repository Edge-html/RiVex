import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { initAnalytics, trackPageView } from "../lib/firebase";

const PAGE_TITLES: Record<string, string> = {
  "/": "Home / Dashboard",
  "/map": "Interactive River Map",
  "/stations": "Monitoring Stations",
  "/trends": "Historical Trends",
  "/priorities": "Correction Priorities",
  "/simulator": "Correction Planning Simulator",
  "/about": "About RiVex",
};

export function usePageAnalytics(): void {
  const location = useLocation();

  useEffect(() => {
    void initAnalytics();
  }, []);

  useEffect(() => {
    const title = PAGE_TITLES[location.pathname] ?? "RiVex";
    document.title = `${title} — RiVex`;
    trackPageView(`${location.pathname}${location.search}`, title);
  }, [location.pathname, location.search]);
}
