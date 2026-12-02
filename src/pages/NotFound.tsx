import { Link } from "react-router-dom";
import { ArrowLeft, Compass, MapPin, Search } from "lucide-react";
import { PageHero } from "../components/ui/PageHero";
import { PageBody } from "../components/ui/PageBody";

export function NotFound() {
  return (
    <div>
      <PageHero
        eyebrow="Page not found · 404"
        title="This part of the river is unmapped"
        description="The page you requested does not exist in the RiVex decision support system. Return to the dashboard or explore the monitoring network from the map."
      >
        <div className="flex flex-wrap gap-2">
          <Link to="/" className="btn-primary">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to dashboard
          </Link>
          <Link to="/map" className="btn-secondary">
            <MapPin className="h-3.5 w-3.5 text-brand-500" /> Open river map
          </Link>
          <Link to="/stations" className="btn-secondary">
            <Search className="h-3.5 w-3.5 text-brand-500" /> Search stations
          </Link>
        </div>
      </PageHero>

      <PageBody>
      <section className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-500 ring-1 ring-brand-100">
          <Compass className="h-6 w-6" />
        </span>
        <p className="font-display text-[15px] font-semibold text-ink">Nothing is plotted here</p>
        <p className="max-w-md text-[11.5px] leading-relaxed text-slate-500">
          Check the address or use the navigation to reach the dashboard, the interactive river map, or the
          monitoring station directory.
        </p>
      </section>
      </PageBody>
    </div>
  );
}
