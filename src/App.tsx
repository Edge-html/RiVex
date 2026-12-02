import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { Dashboard } from "./pages/Dashboard";
import { RiverMapPage } from "./pages/RiverMapPage";
import { MonitoringStations } from "./pages/MonitoringStations";
import { HistoricalTrends } from "./pages/HistoricalTrends";
import { CorrectionPriorities } from "./pages/CorrectionPriorities";
import { Simulator } from "./pages/Simulator";
import { About } from "./pages/About";
import { Admin } from "./pages/Admin";
import { Login } from "./pages/Login";
import { NotFound } from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<AppShell />}>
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
      </Routes>
    </BrowserRouter>
  );
}
