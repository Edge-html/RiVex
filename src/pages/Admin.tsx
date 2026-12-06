import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { PageHero } from "../components/ui/PageHero";
import { PageBody } from "../components/ui/PageBody";
import { SectionCard } from "../components/ui/SectionCard";
import { SegmentedControl } from "../components/ui/SelectField";
import { ImportDataModal } from "../components/ui/ImportDataModal";
import { EmptyState } from "../components/ui/EmptyState";
import { useAuth, type AuthUser } from "../lib/auth";
import { loadImportedRecords, clearImportedRecords, loadParameterRecords, saveParameterRecord } from "../lib/importData";
import {
  clearRiverOverrides,
  deleteRiverLocation,
  loadRiverLocations,
  makeRiverId,
  saveRiverLocation,
  type RiverLocation,
} from "../lib/riverRegistry";
import { PARAMETERS } from "../data/parameters";
import { RIVERS, type River, type ParameterId } from "../data/types";
import { isParameterAvailable } from "../lib/waterQuality";
import { formatCoordinate, formatNumber } from "../lib/format";

type AdminTab = "data" | "waterquality" | "rivers" | "users";

const TAB_OPTIONS = [
  { value: "data", label: "Data import" },
  { value: "waterquality", label: "Water Quality" },
  { value: "rivers", label: "River locations" },
  { value: "users", label: "User accounts" },
];
function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="card card-pad">
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 font-display text-[25px] font-semibold leading-none tracking-[-0.04em] text-ink">
        {value}
      </p>
      <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">{hint}</p>
    </div>
  );
}

function RiverForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: RiverLocation | null;
  onSave: (location: RiverLocation) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [municipality, setMunicipality] = useState(initial?.municipality ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [latitude, setLatitude] = useState(initial?.latitude?.toString() ?? "");
  const [longitude, setLongitude] = useState(initial?.longitude?.toString() ?? "");
  const [error, setError] = useState("");

  const isNew = !initial;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("Enter a river name with at least two characters.");
      return;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setError("Latitude must be a number between -90 and 90.");
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setError("Longitude must be a number between -180 and 180.");
      return;
    }

    onSave({
      id: initial?.id ?? makeRiverId(trimmedName),
      name: trimmedName,
      municipality: municipality.trim() || "Location not specified",
      description: description.trim(),
      latitude: Number(lat.toFixed(5)),
      longitude: Number(lng.toFixed(5)),
      kind: initial?.kind ?? "custom",
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-brand-100 bg-brand-50/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-[13px] font-semibold text-ink">
            {isNew ? "Add a river location" : `Edit ${initial.name}`}
          </p>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            Coordinates are stored as administrative reference points in this browser.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-slate-700"
          aria-label="Close river form"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="filter-label">River name</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={!isNew}
            placeholder="e.g. Banga River"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] text-slate-700 shadow-sm disabled:bg-slate-100 disabled:text-slate-500"
          />
        </label>
        <label className="block">
          <span className="filter-label">Municipality / province</span>
          <input
            value={municipality}
            onChange={(event) => setMunicipality(event.target.value)}
            placeholder="e.g. Banga, South Cotabato"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] text-slate-700 shadow-sm"
          />
        </label>
        <label className="block">
          <span className="filter-label">Latitude</span>
          <input
            inputMode="decimal"
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            placeholder="e.g. 6.42350"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] tabular-nums text-slate-700 shadow-sm"
          />
        </label>
        <label className="block">
          <span className="filter-label">Longitude</span>
          <input
            inputMode="decimal"
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            placeholder="e.g. 124.84210"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] tabular-nums text-slate-700 shadow-sm"
          />
        </label>
      </div>

      <label className="mt-3 block">
        <span className="filter-label">Description</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={2}
          placeholder="Short description of the river location and monitoring coverage."
          className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12.5px] text-slate-700 shadow-sm"
        />
      </label>

      {error && (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[10.5px] font-medium text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-3 flex items-center justify-end gap-2">
        <button type="button" onClick={onCancel} className="btn-secondary h-8 px-3 py-0 text-[10.5px]">
          Cancel
        </button>
        <button type="submit" className="btn-primary h-8 px-3 py-0 text-[10.5px]">
          {isNew ? "Add river" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function AdminAccessDenied() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div>
      <PageHero
        compact
        eyebrow="Restricted area"
        title="Administrator access required"
        description="This console is only available to an administrator account. Sign in with the administrator credentials to continue."
      />
      <PageBody>
        <section className="card flex max-w-2xl flex-col items-start gap-3 p-6">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-100">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-[15px] font-semibold text-ink">
              The signed-in account is a normal user
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
              Normal users can view the dashboard, map, station records, trends, priorities, and
              simulator. Switch to the administrator account to import data or manage river
              locations.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/?redirect=/admin");
              }}
              className="btn-primary"
            >
              Switch account <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <Link to="/" className="btn-secondary">Back to dashboard</Link>
          </div>
        </section>
      </PageBody>
    </div>
  );
}

function WaterQualityGrid() {
  const [river, setRiver] = useState<River>("Kematu");
  const [year, setYear] = useState(2023);
  const [paramId, setParamId] = useState<ParameterId>("do");
  const [values, setValues] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [records, setRecords] = useState(() => loadParameterRecords(paramId));

  useEffect(() => {
    setRecords(loadParameterRecords(paramId));
    setValues({});
    setNotice("");
  }, [paramId]);

  const stations = Array.from({ length: 6 }, (_, i) => {
    const num = i + 1;
    const prefix = river === "Kematu" ? "K" : river === "Taplan" ? "T" : "S";
    return `${prefix}${num}`;
  });

  const handleSave = () => {
    const parsed: Record<string, number> = {};
    for (const s of stations) {
      const v = values[s]?.trim();
      if (v !== undefined && v !== "") {
        const n = Number(v);
        if (!Number.isNaN(n) && n >= 0) {
          parsed[s] = n;
        }
      }
    }
    if (Object.keys(parsed).length === 0) {
      setNotice("No values entered. Nothing saved.");
      return;
    }
    const record = {
      river,
      year,
      provisional: true,
      period: `${year} admin entry`,
      values: parsed,
    };
    saveParameterRecord(paramId, record);
    setRecords(loadParameterRecords(paramId));
    setNotice(`Saved ${Object.keys(parsed).length} station value(s) for ${river} ${year}.`);
  };

  const param = PARAMETERS.find((p) => p.id === paramId)!;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="filter-label">River</span>
          <select
            value={river}
            onChange={(e) => setRiver(e.target.value as River)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] text-slate-700 shadow-sm"
          >
            {RIVERS.map((r) => (
              <option key={r} value={r}>{r} River</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="filter-label">Year</span>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] text-slate-700 shadow-sm"
          >
            {[2021, 2022, 2023, 2024, 2025].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="filter-label">Parameter</span>
          <select
            value={paramId}
            onChange={(e) => setParamId(e.target.value as ParameterId)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] text-slate-700 shadow-sm"
          >
            {PARAMETERS.map((p) => (
              <option key={p.id} value={p.id}>{p.short} · {p.name}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="mb-3 text-[11px] text-slate-500">
          Guideline: {param.guidelineLabel}. Leave blank for no data.
        </p>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                {stations.map((s) => (
                  <th key={s} className="text-center">{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {stations.map((s) => (
                  <td key={s} className="p-1">
                    <input
                      type="number"
                      step="any"
                      value={values[s] ?? ""}
                      onChange={(e) => setValues((prev) => ({ ...prev, [s]: e.target.value }))}
                      placeholder="·"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-[12px] tabular-nums text-slate-700 shadow-sm"
                    />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button type="button" onClick={handleSave} className="btn-primary h-9 px-4 py-0 text-[11px]">
            Save values
          </button>
          {notice && (
            <span className="text-[10.5px] font-medium text-emerald-700">{notice}</span>
          )}
        </div>
      </div>

      {records.length > 0 && (
        <SectionCard title="Saved records" subtitle={`${records.length} record(s) for ${param.short}`}>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>River</th>
                  <th>Year</th>
                  <th>Stations</th>
                  <th>Values</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r, idx) => (
                  <tr key={`${r.river}-${r.year}-${idx}`}>
                    <td className="font-semibold text-slate-700">{r.river}</td>
                    <td className="tabular-nums">{r.year}</td>
                    <td className="tabular-nums">{Object.keys(r.values).length}</td>
                    <td className="font-mono text-[10.5px] text-slate-500">
                      {Object.entries(r.values)
                        .map(([s, v]) => `${s} ${v}`)
                        .join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
export function Admin() {
  const { user, isAdmin, addViewer, deleteViewer, refreshUsers } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<AdminTab>("data");
  const [importOpen, setImportOpen] = useState(false);
  const [rivers, setRivers] = useState<RiverLocation[]>(() => loadRiverLocations());
  const [editing, setEditing] = useState<RiverLocation | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [accounts, setAccounts] = useState<AuthUser[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [newViewer, setNewViewer] = useState({ name: "", email: "", password: "" });
  const [accountError, setAccountError] = useState("");
  const [accountPending, setAccountPending] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    setAccountsLoading(true);
    refreshUsers()
      .then((list) => {
        if (!active) return;
        setAccounts(list);
        setAccountError("");
      })
      .catch((error) => {
        if (!active) return;
        setAccountError(
          error instanceof Error ? error.message : "Unable to load accounts from Firestore.",
        );
      })
      .finally(() => {
        if (active) setAccountsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, refreshUsers]);

  if (!user) {
    return <Navigate to="/?redirect=/admin" replace />;
  }
  if (!isAdmin) {
    return <AdminAccessDenied />;
  }

  const imported = loadImportedRecords();
  const importedStationCount = imported.reduce(
    (sum, record) => sum + Object.keys(record.values).length,
    0,
  );
  const viewerCount = accounts.filter((account) => account.role === "viewer").length;

  const openNewRiver = () => {
    setEditing(null);
    setFormOpen(true);
    setNotice("");
  };

  const openEditRiver = (river: RiverLocation) => {
    setEditing(river);
    setFormOpen(true);
    setNotice("");
  };

  const handleSaveRiver = (location: RiverLocation) => {
    setRivers(saveRiverLocation(location));
    setFormOpen(false);
    setEditing(null);
    setNotice(
      location.kind === "custom"
        ? `${location.name} was added to the river registry.`
        : `${location.name} location updated.`,
    );
  };

  const handleDeleteRiver = (river: RiverLocation) => {
    if (!window.confirm(`Remove ${river.name} from the river registry?`)) return;
    setRivers(deleteRiverLocation(river.id));
    setNotice(`${river.name} was removed.`);
  };

  const handleResetRivers = () => {
    if (!window.confirm("Clear all river location overrides and custom rivers?")) return;
    setRivers(clearRiverOverrides());
    setFormOpen(false);
    setEditing(null);
    setNotice("River locations were reset to the built-in monitoring network.");
  };

  const handleResetImports = () => {
    if (!window.confirm("Remove all imported measurements and return to the default dataset?")) return;
    clearImportedRecords();
    window.location.reload();
  };

  const handleAddViewer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAccountError("");
    setAccountPending(true);
    try {
      await addViewer(newViewer);
      setAccounts(await refreshUsers());
      setNewViewer({ name: "", email: "", password: "" });
      setNotice("Normal user account created.");
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : "Unable to create the account.");
    } finally {
      setAccountPending(false);
    }
  };

  const handleDeleteViewer = async (account: AuthUser) => {
    if (
      !window.confirm(
        `Remove workspace access for ${account.name}? Their Firestore profile will be deleted.`,
      )
    ) {
      return;
    }
    setAccountError("");
    try {
      await deleteViewer(account.id);
      setAccounts(await refreshUsers());
      setNotice(`${account.name} was removed from the workspace.`);
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : "Unable to remove the account.");
    }
  };

  return (
    <div>
      <PageHero
        compact
        eyebrow="Administration · data stewardship"
        title="Admin console"
        description="Import new monitoring results, maintain river reference locations, and manage normal user accounts. Accounts and roles are stored in Cloud Firestore; imports and river overrides remain in this browser."
      />

      <PageBody className="space-y-4">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile
            label="Imported river-years"
            value={String(imported.length)}
            hint="Locally imported monitoring records"
          />
          <StatTile
            label="Imported measurements"
            value={String(importedStationCount)}
            hint="Station TSS values added or updated"
          />
          <StatTile
            label="Registered rivers"
            value={String(rivers.length)}
            hint="Built-in and custom river locations"
          />
          <StatTile
            label="Normal users"
            value={String(viewerCount)}
            hint="Viewer accounts in Cloud Firestore"
          />
        </section>

        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[11px] font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {notice}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            value={tab}
            onChange={(value) => setTab(value as AdminTab)}
            options={TAB_OPTIONS}
          />
          {tab === "data" && (
            <button type="button" onClick={() => setImportOpen(true)} className="btn-primary h-9 px-3 py-0 text-[11px]">
              <Upload className="h-3.5 w-3.5" /> Import data
            </button>
          )}
          {tab === "waterquality" && (
          <SectionCard
            title="Water Quality Data Entry"
            subtitle="Add monitoring records for all parameters"
            icon={<Database className="h-4 w-4" />}
          >
            <WaterQualityGrid />
          </SectionCard>
        )}

        {tab === "rivers" && (
            <div className="flex flex-wrap gap-2">
              {rivers.some((river) => river.kind === "custom") || rivers.some((river) => river.updatedAt) ? (
                <button
                  type="button"
                  onClick={handleResetRivers}
                  className="btn-secondary h-9 px-3 py-0 text-[11px]"
                >
                  Reset locations
                </button>
              ) : null}
              <button type="button" onClick={openNewRiver} className="btn-primary h-9 px-3 py-0 text-[11px]">
                <Plus className="h-3.5 w-3.5" /> Add river
              </button>
            </div>
          )}
        </div>

        {tab === "data" && (
          <SectionCard
            title="Imported monitoring records"
            subtitle="TSS observations saved in this browser"
            icon={<Database className="h-4 w-4" />}
            action={
              imported.length > 0 ? (
                <button
                  type="button"
                  onClick={handleResetImports}
                  className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-3 w-3" /> Reset imports
                </button>
              ) : null
            }
          >
            {imported.length === 0 ? (
              <EmptyState
                icon={Upload}
                title="No imported records"
                description="Upload a CSV or JSON file to add TSS observations. Imported values are merged with the default dataset and flow into the map, charts, and rankings."
                action={
                  <button type="button" onClick={() => setImportOpen(true)} className="btn-primary">
                    <Upload className="h-3.5 w-3.5" /> Import data
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>River</th>
                      <th>Year</th>
                      <th>Period</th>
                      <th>Stations</th>
                      <th>Measurements (mg/L TSS)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {imported.map((record) => (
                      <tr key={`${record.river}-${record.year}`}>
                        <td className="font-semibold text-slate-700">{record.river}</td>
                        <td className="tabular-nums">{record.year}</td>
                        <td>{record.period}</td>
                        <td className="tabular-nums">{Object.keys(record.values).length}</td>
                        <td className="font-mono text-[10.5px] text-slate-500">
                          {Object.entries(record.values)
                            .map(([station, value]) => `${station} ${formatNumber(value, 3)}`)
                            .join(" · ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-3 rounded-xl border border-brand-100 bg-brand-50/60 px-3 py-2.5 text-[10px] leading-relaxed text-slate-500">
              Expected CSV columns: <code className="font-mono text-slate-700">river, year, station, tss</code>.
              Imported records are marked as provisional and do not overwrite verified DENR-EMB results.
            </div>
          </SectionCard>
        )}

        {tab === "waterquality" && (
          <SectionCard
            title="Water Quality Data Entry"
            subtitle="Add monitoring records for all parameters"
            icon={<Database className="h-4 w-4" />}
          >
            <WaterQualityGrid />
          </SectionCard>
        )}

        {tab === "rivers" && (
          <SectionCard
            title="River registry"
            subtitle="Reference coordinates for monitoring rivers"
            icon={<MapPin className="h-4 w-4" />}
          >
            {formOpen && (
              <div className="mb-4">
                <RiverForm
                  initial={editing}
                  onSave={handleSaveRiver}
                  onCancel={() => {
                    setFormOpen(false);
                    setEditing(null);
                  }}
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {rivers.map((river) => (
                <div key={river.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-display text-[13px] font-semibold text-ink">{river.name}</p>
                        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          {river.kind === "builtin" ? "Built-in" : "Custom"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-slate-500">{river.municipality}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditRiver(river)}
                        className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-brand-50 hover:text-brand-600"
                        aria-label={`Edit ${river.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {river.kind === "custom" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteRiver(river)}
                          className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Remove ${river.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        Reference coordinates
                      </p>
                      <p className="mt-0.5 text-[11px] tabular-nums text-slate-700">
                        {river.latitude !== null && river.longitude !== null
                          ? formatCoordinate(river.latitude, river.longitude)
                          : "Not set — edit to add coordinates"}
                      </p>
                    </div>
                    {river.latitude !== null && river.longitude !== null && (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${river.latitude}&mlon=${river.longitude}#map=13/${river.latitude}/${river.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-brand-600 hover:text-brand-800"
                      >
                        View on map <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-[10px] leading-relaxed text-amber-800">
              River reference coordinates are administrative metadata. They do not change station
              measurements, normalized violations, or the verified Taplan graph connections.
            </div>
          </SectionCard>
        )}

        {tab === "users" && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <SectionCard
              title="Workspace accounts"
              subtitle="Accounts with access to the RiVex workspace"
              icon={<Users className="h-4 w-4" />}
            >
              <div className="space-y-2">
                {accountsLoading && (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[10.5px] text-slate-500">
                    Loading accounts from Cloud Firestore…
                  </p>
                )}
                {!accountsLoading && accounts.length === 0 && (
                  <EmptyState
                    icon={Users}
                    title="No accounts yet"
                    description="Create the first viewer account below."
                  />
                )}
                {accounts.map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 font-display text-[10px] font-bold text-brand-700 ring-1 ring-brand-100">
                        {account.name
                          .split(" ")
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[11.5px] font-semibold text-ink">
                          {account.name}
                        </p>
                        <p className="truncate text-[10px] text-slate-500">
                          {account.email} · <span className="capitalize">{account.role}</span>
                        </p>
                      </div>
                    </div>
                    {account.role === "viewer" ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteViewer(account)}
                        className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    ) : (
                      <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[9px] font-semibold text-brand-700 ring-1 ring-brand-100">
                        Administrator
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[9.5px] leading-relaxed text-slate-400">
                Accounts are stored in Firebase Authentication and Cloud Firestore. The
                administrator account is provisioned separately; new sign-ups and viewer accounts
                receive normal-user access.
              </p>
            </SectionCard>

            <SectionCard
              title="Create a normal user"
              subtitle="Viewer access only"
              icon={<UserPlus className="h-4 w-4" />}
            >
              <form onSubmit={handleAddViewer} className="space-y-3">
                <label className="block">
                  <span className="filter-label">Full name</span>
                  <input
                    value={newViewer.name}
                    onChange={(event) => setNewViewer({ ...newViewer, name: event.target.value })}
                    placeholder="e.g. Maria Santos"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] text-slate-700 shadow-sm"
                  />
                </label>
                <label className="block">
                  <span className="filter-label">Email address</span>
                  <input
                    type="email"
                    value={newViewer.email}
                    onChange={(event) => setNewViewer({ ...newViewer, email: event.target.value })}
                    placeholder="maria@example.com"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] text-slate-700 shadow-sm"
                  />
                </label>
                <label className="block">
                  <span className="filter-label">Temporary password</span>
                  <input
                    type="password"
                    value={newViewer.password}
                    onChange={(event) => setNewViewer({ ...newViewer, password: event.target.value })}
                    placeholder="At least 8 characters"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] text-slate-700 shadow-sm"
                  />
                </label>
                {accountError && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[10.5px] font-medium text-rose-700">
                    {accountError}
                  </p>
                )}
                <button type="submit" disabled={accountPending} className="btn-primary w-full">
                  <UserPlus className="h-3.5 w-3.5" />
                  {accountPending ? "Creating account…" : "Create normal user"}
                </button>
              </form>
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[10px] leading-relaxed text-slate-500">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                Removing a viewer deletes their Firestore access profile. Delete the matching
                Firebase Authentication identity in the console to free the email address.
              </div>
            </SectionCard>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[10.5px] text-slate-500">
            Signed in as <strong className="font-semibold text-slate-700">{user.name}</strong> ·
            administrator
          </p>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand-600 hover:text-brand-800"
          >
            Return to workspace <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </PageBody>

      <ImportDataModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
