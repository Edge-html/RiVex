import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  MapPinned,
  ShieldCheck,
  UserRound,
  Waves,
} from "lucide-react";
import heroImage from "../assets/river-hero.jpg";
import { Logo } from "../components/ui/Logo";
import { useAuth } from "../lib/auth";
import { classNames } from "../lib/format";
import { STATIONS } from "../data/stations";
import { RIVERS } from "../data/types";

type Mode = "signin" | "signup";

const FEATURES = [
  "Recorded, normalized, and correction series across 2021–2025",
  "Verified Taplan T6 → T1 connections and no unverified Silway pins",
  "Guideline-based priorities and minimax correction planning",
];

function safeRedirect(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

export function Landing() {
  const { user, login, signup, resetPassword, sessionError } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectTo = safeRedirect(searchParams.get("redirect"));

  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (user) navigate(redirectTo, { replace: true });
  }, [user, navigate, redirectTo]);

  const switchMode = (nextMode: Mode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setError("");
    setNotice("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  };

  const handleResetPassword = async () => {
    setError("");
    setNotice("");
    try {
      await resetPassword(email);
      setNotice("Password reset email sent. Check your inbox.");
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Unable to send the reset email.");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (mode === "signup") {
      if (name.trim().length < 2) {
        setError("Enter your full name.");
        return;
      }
      if (password.length < 8) {
        setError("Use a password with at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("The two passwords do not match.");
        return;
      }
    }

    setPending(true);
    try {
      if (mode === "signin") {
        await login(email, password);
      } else {
        await signup({ name, email, password });
      }
      navigate(redirectTo, { replace: true });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to continue.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[1.04fr_0.96fr]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-brand-950 lg:order-1 lg:flex lg:flex-col">
        <img
          src={heroImage}
          alt="River flowing through the Region XII highlands"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-brand-950/95 via-brand-900/78 to-brand-500/25" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(143,209,240,0.16),transparent_45%)]" />

        <div className="relative z-10 flex h-full flex-col justify-between p-10 text-white xl:p-14">
          <Logo />

          <div className="max-w-lg">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-brand-200">
              Region XII · Philippines
            </p>
            <h1 className="mt-3 font-display text-[40px] font-semibold leading-[1.06] tracking-[-0.045em] text-white xl:text-[46px]">
              Every river record,
              <br />
              one decision workspace.
            </h1>
            <p className="mt-4 max-w-md text-[13px] leading-relaxed text-brand-100/80">
              RiVex turns historical TSS monitoring into a clear picture of compliance,
              spatial context, and correction priorities for the Kematu, Taplan, and Silway
              rivers.
            </p>

            <ul className="mt-7 space-y-3">
              {FEATURES.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 text-[12px] text-brand-50/90">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-300" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid max-w-lg grid-cols-3 gap-3 border-t border-white/15 pt-5">
            {[
              { value: String(RIVERS.length), label: "Rivers" },
              { value: String(STATIONS.length), label: "Stations" },
              { value: "2021–2025", label: "Recorded period" },
            ].map((item) => (
              <div key={item.label}>
                <p className="font-display text-[20px] font-semibold tracking-[-0.03em]">
                  {item.value}
                </p>
                <p className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.12em] text-brand-200/70">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col bg-white lg:order-2">
        <header className="flex items-center justify-between border-b border-slate-200/80 bg-white px-5 py-4 lg:px-10">
          <div className="lg:hidden">
            <Logo onDark={false} />
          </div>
          <span className="hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 lg:inline-flex">
            <LockKeyhole className="h-3 w-3 text-brand-500" /> Secure workspace
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[9.5px] font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Firebase Authentication
          </span>
        </header>

        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-[450px]">
            <p className="eyebrow">Account access</p>
            <h2 className="mt-2 font-display text-[29px] font-semibold tracking-[-0.035em] text-ink">
              {mode === "signin" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-slate-500">
              {mode === "signin"
                ? "Sign in to explore monitoring records, correction priorities, and planning scenarios."
                : "Register to enter the RiVex workspace. Accounts and roles are stored in Cloud Firestore."}
            </p>

            <div
              role="tablist"
              aria-label="Account access"
              className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"
            >
              {(
                [
                  { value: "signin", label: "Sign in" },
                  { value: "signup", label: "Create account" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={mode === tab.value}
                  onClick={() => switchMode(tab.value)}
                  className={classNames(
                    "rounded-lg px-3 py-2 text-[11.5px] font-semibold transition-colors",
                    mode === tab.value
                      ? "bg-white text-brand-700 shadow-sm ring-1 ring-slate-200"
                      : "text-slate-500 hover:text-slate-700",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {sessionError && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10.5px] font-medium leading-relaxed text-amber-800"
              >
                {sessionError}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {mode === "signup" && (
                <label className="block">
                  <span className="filter-label">Full name</span>
                  <span className="relative block">
                    <UserRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="e.g. Maria Santos"
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[12.5px] text-slate-700 shadow-sm"
                    />
                  </span>
                </label>
              )}

              <label className="block">
                <span className="filter-label">Email address</span>
                <span className="relative block">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[12.5px] text-slate-700 shadow-sm"
                  />
                </span>
              </label>

              <label className="block">
                <span className="flex items-center justify-between gap-2">
                  <span className="filter-label">Password</span>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={handleResetPassword}
                      className="text-[10px] font-semibold text-brand-600 hover:text-brand-800"
                    >
                      Forgot password?
                    </button>
                  )}
                </span>
                <span className="relative block">
                  <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-10 text-[12.5px] text-slate-700 shadow-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </span>
              </label>

              {mode === "signup" && (
                <label className="block">
                  <span className="filter-label">Confirm password</span>
                  <span className="relative block">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Repeat your password"
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[12.5px] text-slate-700 shadow-sm"
                    />
                  </span>
                </label>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[10.5px] font-medium leading-relaxed text-rose-700"
                >
                  {error}
                </p>
              )}
              {notice && (
                <p
                  role="status"
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[10.5px] font-medium leading-relaxed text-emerald-700"
                >
                  {notice}
                </p>
              )}

              <button type="submit" disabled={pending} className="btn-primary w-full">
                {pending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {mode === "signin" ? "Signing in…" : "Creating account…"}
                  </>
                ) : (
                  <>
                    {mode === "signin" ? "Sign in" : "Create account"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-200 pt-5">
              <div className="flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50/60 px-3.5 py-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-brand-600 ring-1 ring-brand-100">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-ink">
                    The first account becomes the administrator
                  </p>
                  <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                    Later sign-ups receive normal-user access. Administrators can import data,
                    manage river locations, and create viewer accounts from the admin console.
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-[9.5px] text-slate-500">
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                  <Database className="h-3 w-3 text-brand-500" /> Cloud Firestore profiles
                </div>
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                  <MapPinned className="h-3 w-3 text-brand-500" /> Region XII monitoring
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 px-5 py-4 text-[9.5px] text-slate-400 lg:px-10">
          <span className="inline-flex items-center gap-1.5">
            <Waves className="h-3 w-3 text-brand-400" /> Historical monitoring data only
          </span>
          <span>RiVex · River Water Quality DSS</span>
        </footer>
      </main>
    </div>
  );
}
