import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { LoadingScreen } from "./components/ui/LoadingScreen";
import { Dashboard } from "./pages/Dashboard";
import { RiverMapPage } from "./pages/RiverMapPage";
import { MonitoringStations } from "./pages/MonitoringStations";
import { HistoricalTrends } from "./pages/HistoricalTrends";
import { CorrectionPriorities } from "./pages/CorrectionPriorities";
import { Simulator } from "./pages/Simulator";
import { About } from "./pages/About";
import { Admin } from "./pages/Admin";
import { Landing } from "./pages/Landing";
import { NotFound } from "./pages/NotFound";
import { useAuth } from "./lib/auth";

/**
 * The root path is the public landing page. Every other path is protected and
 * sends signed-out visitors back to the landing page with a return destination.
 */
function ProtectedShell() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen />;

  if (!user) {
    if (location.pathname === "/") return <Landing />;
    const destination = `${location.pathname}${location.search}`;
    return <Navigate to={`/?redirect=${encodeURIComponent(destination)}`} replace />;
  }

  return <AppShell />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<ProtectedShell />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/map" element={<RiverMapPage />} />
          <Route path="/stations" element={<MonitoringStations />} />
          <Route path="/trends" element={<HistoricalTrends />} />
          <Route path="/priorities" element={<CorrectionPriorities />} />
          <Route path="/simulator" element={<Simulator />} />
          <Route path="/about" element={<About />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/login" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
