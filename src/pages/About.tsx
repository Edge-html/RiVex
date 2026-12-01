import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  Database,
  FlaskConical,
  GitBranch,
  GraduationCap,
  Info,
  Layers,
  MapPin,
  Network,
  Ruler,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Waves,
} from "lucide-react";
import { PageHero } from "../components/ui/PageHero";
import { SectionCard } from "../components/ui/SectionCard";
import { SeverityBadge } from "../components/ui/SeverityBadge";
import {
  DATA_NOTES,
  RESEARCH,
  SEVERITY_DESCRIPTION,
  SEVERITY_HEX,
  SEVERITY_ORDER,
  SYSTEM_RULES,
  TSS_GUIDELINE,
} from "../data";
import { classNames } from "../lib/format";

const FEATURES = [
  {
    title: "Interactive river map",
    description:
      "Verified station coordinates, standard and satellite basemaps, a graph network view, and Taplan flow connections.",
    icon: MapPin,
    to: "/map",
    tone: "brand",
  },
  {
    title: "Monitoring stations",
    description:
      "A searchable station registry with recorded values, normalized violations, required corrections, and provenance notes.",
    icon: Database,
    to: "/stations",
    tone: "teal",
  },
  {
    title: "Historical trends",
    description:
      "Recorded, normalized, and correction series across 2021–2025 with missing years left as gaps — never zero.",
    icon: Waves,
    to: "/trends",
    tone: "violet",
  },
  {
    title: "Correction priorities",
    description:
      "Stations ranked by relative guideline violation, with normalized-first comparisons and direct map access.",
    icon: Target,
    to: "/priorities",
    tone: "amber",
  },
  {
    title: "Planning simulator",
    description:
      "Minimax water-filling scenarios at 0–100% hypothetical capacity, with historical and simulated maps side by side.",
    icon: Calculator,
    to: "/simulator",
    tone: "emerald",
  },
];

const TONE_CLASSES: Record<string, string> = {
  brand: "bg-brand-50 text-brand-600 ring-brand-100",
  teal: "bg-teal-50 text-teal-600 ring-teal-100",
  violet: "bg-violet-50 text-violet-600 ring-violet-100",
  amber: "bg-amber-50 text-amber-600 ring-amber-100",
  emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
};

export function About() {
  return (
    <div className="space-y-4">
      <PageHero
        eyebrow="Research documentation · Region XII, Philippines"
        title={
          <>
            About <span className="text-brand-600">RiVex</span>
          </>
        }
        description="A river water quality mapping and decision support system built from historical monitoring records, graph-based station mapping, normalized guideline violations, and minimax correction planning."
      >
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50/80 px-2.5 py-1 text-[10px] font-semibold text-brand-700">
            <Waves className="h-3 w-3" /> Kematu · Taplan · Silway
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
            <MapPin className="h-3 w-3 text-brand-500" /> 18 monitoring stations · 2021–2025
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50/80 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
            <ShieldCheck className="h-3 w-3" /> Historical data only
          </span>
        </div>
      </PageHero>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="card flex items-start gap-3 p-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <MapPin className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">Coverage</p>
            <p className="mt-0.5 font-display text-[12.5px] font-semibold text-ink">Region XII, Philippines</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">
              Three river systems · 18 selected stations
            </p>
          </div>
        </div>
        <div className="card flex items-start gap-3 p-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-600 ring-1 ring-teal-100">
            <Ruler className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">Period</p>
            <p className="mt-0.5 font-display text-[12.5px] font-semibold text-ink">2021–2025</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">
              Five-year historical monitoring record
            </p>
          </div>
        </div>
        <div className="card flex items-start gap-3 p-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-600 ring-1 ring-violet-100">
            <FlaskConical className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">Parameter</p>
            <p className="mt-0.5 font-display text-[12.5px] font-semibold text-ink">Total Suspended Solids</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">
              TSS · guideline {TSS_GUIDELINE} mg/L · finalized dataset
            </p>
          </div>
        </div>
        <div className="card flex items-start gap-3 p-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600 ring-1 ring-amber-100">
            <Building2 className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">Data source</p>
            <p className="mt-0.5 font-display text-[12.5px] font-semibold text-ink">DENR-EMB Region XII</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">
              Historical monitoring records
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-7"
          title="Complete research title"
          subtitle="The study behind this decision support system"
          icon={<BookOpen className="h-4 w-4" />}
        >
          <blockquote className="rounded-xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4">
            <p className="font-display text-[14.5px] font-semibold leading-relaxed tracking-[-0.01em] text-ink">
              {RESEARCH.title}
            </p>
          </blockquote>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
              <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">Institution</p>
                <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-600">{RESEARCH.school}</p>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
              <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">Research adviser</p>
                <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-600">{RESEARCH.adviser}</p>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          className="xl:col-span-5"
          title="Researchers"
          subtitle="Student research team"
          icon={<Users className="h-4 w-4" />}
        >
          <div className="space-y-2">
            {RESEARCH.researchers.map((researcher, index) => (
              <div key={researcher} className="flex items-center gap-2.5 rounded-lg border border-slate-100 px-3 py-2.5">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 font-display text-[10px] font-bold text-brand-700 ring-1 ring-brand-100">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="text-[11.5px] font-semibold text-slate-700">{researcher}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
            <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">Data source</p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-600">{RESEARCH.dataSource}</p>
            </div>
          </div>
        </SectionCard>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-5"
          title="Research objectives"
          subtitle="What the study set out to accomplish"
          icon={<Target className="h-4 w-4" />}
        >
          <ol className="space-y-2.5">
            {RESEARCH.objectives.map((objective, index) => (
              <li key={objective} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-brand-50 font-display text-[9px] font-bold text-brand-700 ring-1 ring-brand-100">
                  {index + 1}
                </span>
                <span className="text-[11.5px] leading-relaxed text-slate-600">{objective}</span>
              </li>
            ))}
          </ol>
        </SectionCard>

        <SectionCard
          className="xl:col-span-7"
          title="Research workflow"
          subtitle="From raw monitoring records to optimization scenarios"
          icon={<GitBranch className="h-4 w-4" />}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {RESEARCH.workflow.map((step, index) => (
              <div key={step} className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-slate-600 shadow-sm">
                  <span className="grid h-4 w-4 place-items-center rounded bg-brand-50 text-[8px] font-bold text-brand-600">
                    {index + 1}
                  </span>
                  {step}
                </span>
                {index < RESEARCH.workflow.length - 1 && (
                  <ArrowRight className="h-3 w-3 shrink-0 text-slate-300" />
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-brand-100 bg-brand-50/50 px-3 py-2.5 text-[10.5px] leading-relaxed text-slate-600">
            The public site presents precomputed results. All filtering, ranking, and simulation views read
            from the same finalized dataset rather than recalculating the research from raw field sheets.
          </div>
        </SectionCard>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SectionCard
          title="Guideline normalization"
          subtitle="Relative severity on one scale"
          icon={<Ruler className="h-4 w-4" />}
        >
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-center">
            <p className="font-mono text-[11.5px] font-semibold text-ink">
              NV = max(0, (recorded − {TSS_GUIDELINE}) / {TSS_GUIDELINE})
            </p>
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
            A normalized violation of 0 means the adopted guideline is met. A value of 1.000 means the
            recorded concentration is double the guideline. Normalized values are dimensionless and are
            never shown as mg/L.
          </p>
        </SectionCard>

        <SectionCard
          title="Graph-based mapping"
          subtitle="Stations as connected nodes"
          icon={<Network className="h-4 w-4" />}
        >
          <p className="text-[11px] leading-relaxed text-slate-500">
            Monitoring stations are represented as nodes and verified river connections as edges. Taplan
            follows T6 → T5 → T4 → T3 → T2 → T1. Kematu and Silway connections remain unverified, so no
            inferred edges are drawn.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {["T6", "T5", "T4", "T3", "T2", "T1"].map((station) => (
              <span
                key={station}
                className="rounded-md border border-brand-100 bg-brand-50 px-1.5 py-0.5 text-[9px] font-bold text-brand-700"
              >
                {station}
              </span>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Minimax allocation"
          subtitle="Water-filling under limited capacity"
          icon={<Calculator className="h-4 w-4" />}
        >
          <p className="text-[11px] leading-relaxed text-slate-500">
            A hypothetical capacity is shared across stations so that the largest remaining normalized
            violation is minimized. At 100% capacity every selected station reaches the guideline.
          </p>
          <div className="mt-2.5 rounded-lg border border-amber-100 bg-amber-50/70 px-2.5 py-2 text-[9.5px] leading-relaxed text-amber-800">
            The result is a numerical planning scenario — not funding, equipment, construction, or proof
            of ecological improvement.
          </div>
        </SectionCard>
      </section>

      <SectionCard
        title="Severity classification"
        subtitle="Marker colors and rankings follow normalized violations"
        icon={<Layers className="h-4 w-4" />}
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {SEVERITY_ORDER.map((severity) => (
            <div
              key={severity}
              className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5"
            >
              <span
                className="mt-0.5 h-3 w-3 shrink-0 rounded-full ring-2 ring-white"
                style={{ backgroundColor: SEVERITY_HEX[severity], boxShadow: `0 0 0 1px ${SEVERITY_HEX[severity]}44` }}
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-display text-[11.5px] font-semibold text-ink">{severity}</p>
                  <SeverityBadge severity={severity} withDot={false} className="px-1.5 py-0 text-[8px]" />
                </div>
                <p className="mt-0.5 text-[9.5px] leading-relaxed text-slate-500">
                  {SEVERITY_DESCRIPTION[severity]}
                </p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2.5 text-[9.5px] leading-relaxed text-slate-400">
          Severity colors describe relative guideline deviation. They are not direct measurements of
          ecological or human health risk.
        </p>
      </SectionCard>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-7"
          title="Data notes & limitations"
          subtitle="Read before interpreting any result"
          icon={<ShieldAlert className="h-4 w-4" />}
        >
          <div id="data-notes" className="scroll-mt-24">
            <ul className="space-y-2">
              {DATA_NOTES.map((note) => (
                <li key={note} className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-600">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  {note}
                </li>
              ))}
            </ul>
            <div className="mt-3 rounded-xl border border-rose-100 bg-rose-50/60 p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-rose-700">
                <ShieldAlert className="h-3 w-3" /> Important
              </p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-rose-800/90">
                This website presents historical monitoring data, not real-time measurements. A compliant
                parameter does not prove that a river is safe for drinking, recreation, irrigation, or
                aquatic life. Water quality decisions should be validated with current field monitoring
                and the appropriate authorities.
              </p>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          className="xl:col-span-5"
          title="System rules"
          subtitle="How every page treats the data"
          icon={<CheckCircle2 className="h-4 w-4" />}
        >
          <ul className="space-y-1.5">
            {SYSTEM_RULES.map((rule) => (
              <li key={rule} className="flex items-start gap-2 text-[10.5px] leading-relaxed text-slate-600">
                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                {rule}
              </li>
            ))}
          </ul>
        </SectionCard>
      </section>

      <SectionCard
        title="Limitations of the study"
        subtitle="Scope boundaries to keep interpretations honest"
        icon={<Info className="h-4 w-4" />}
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {RESEARCH.limitations.map((limitation) => (
            <div key={limitation} className="flex items-start gap-2 rounded-lg border border-slate-100 px-3 py-2.5">
              <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
              <p className="text-[10.5px] leading-relaxed text-slate-600">{limitation}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-8"
          title="Explore the decision support system"
          subtitle="Start with the map, then move into trends and correction planning"
          icon={<Sparkles className="h-4 w-4" />}
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Link
                  key={feature.title}
                  to={feature.to}
                  className="group rounded-xl border border-slate-200 bg-white p-3 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
                >
                  <span className={classNames("grid h-7 w-7 place-items-center rounded-lg ring-1", TONE_CLASSES[feature.tone])}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <p className="mt-2 flex items-center justify-between gap-1 font-display text-[11.5px] font-semibold text-ink group-hover:text-brand-700">
                    {feature.title}
                    <ArrowRight className="h-3 w-3 text-slate-300 group-hover:text-brand-500" />
                  </p>
                  <p className="mt-1 text-[9.5px] leading-relaxed text-slate-500">{feature.description}</p>
                </Link>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard
          className="xl:col-span-4"
          title="Technology & platform"
          subtitle="How this build was assembled"
          icon={<Network className="h-4 w-4" />}
        >
          <div className="space-y-2">
            {[
              ["Frontend", "React 19 · TypeScript · Vite"],
              ["Styling", "Tailwind CSS 4 · component design system"],
              ["Mapping", "Leaflet · OpenStreetMap · Esri imagery"],
              ["Charts", "Recharts"],
              ["Analytics", "Firebase Analytics"],
              ["Hosting", "Vercel · GitHub"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  {label}
                </span>
                <span className="text-right text-[10px] font-medium text-slate-600">{value}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[9px] leading-relaxed text-slate-400">
            Firebase analytics initializes from environment variables when supplied; the project defaults
            are provided for this research deployment.
          </p>
        </SectionCard>
      </section>

      <section className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-[13px] font-semibold text-ink">Acknowledgment</p>
          <p className="mt-0.5 max-w-3xl text-[10.5px] leading-relaxed text-slate-500">
            This site visualizes the RiVex research of Bernardo, Cardenas, and Lumactod, advised by Mr.
            Clint Allen M. Reyes at Koronadal National Comprehensive High School. Monitoring records were
            sourced from DENR-EMB Region XII. All analytical outputs remain the responsibility of the
            research team.
          </p>
        </div>
        <Link to="/about#data-notes" className="btn-secondary shrink-0">
          <ShieldCheck className="h-3.5 w-3.5 text-brand-500" /> Read the data notes
        </Link>
      </section>
    </div>
  );
}
