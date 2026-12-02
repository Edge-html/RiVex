import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import heroImage from "../assets/river-hero.jpg";
import { Logo } from "../components/ui/Logo";
import { useAuth } from "../lib/auth";

const DEMO_ACCOUNTS = [
  {
    role: "Administrator",
    email: "admin@rivex.local",
    password: "RiVexAdmin2026!",
    description: "Import monitoring data, manage river locations, and create viewer accounts.",
  },
  {
    role: "Normal user",
    email: "viewer@rivex.local",
    password: "RiVexViewer2026!",
    description: "Browse dashboards, maps, trends, priorities, and correction scenarios.",
  },
];

function safeRedirect(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

export function Login() {
  const { user, login, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectTo = safeRedirect(searchParams.get("redirect"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await login(email, password);
      navigate(redirectTo, { replace: true });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Unable to sign in.");
    } finally {
      setPending(false);
    }
  };

  const fillDemo = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
    setError("");
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative hidden min-h-screen overflow-hidden bg-brand-900 lg:block">
        <img
          src={heroImage}
          alt="River flowing through the Region XII highlands"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-brand-950/85 via-brand-900/55 to-brand-500/20" />
        <div className="relative z-10 flex h-full flex-col justify-between p-10 text-white">
          <Logo />
          <div className="max-w-md">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-brand-200">
              River water quality DSS
            </p>
            <h1 className="mt-3 font-display text-[38px] font-semibold leading-[1.1] tracking-[-0.04em]">
              Map the river. Read the evidence. Plan the correction.
            </h1>
            <p className="mt-4 text-[13px] leading-relaxed text-brand-100/80">
              RiVex brings historical TSS monitoring, normalized guideline violations, spatial
              context, and minimax correction planning into one workspace.
            </p>
          </div>
          <p className="text-[10px] text-brand-100/55">
            Region XII · Philippines · Historical monitoring data only
          </p>
        </div>
      </div>

      <div className="flex min-h-screen flex-col bg-surface">
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-5 py-4 lg:px-10">
          <div className="lg:hidden">
            <Logo onDark={false} />
          </div>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500 transition-colors hover:text-brand-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to dashboard
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[460px]">
            <p className="eyebrow">Account access</p>
            <h2 className="mt-2 font-display text-[28px] font-semibold tracking-[-0.035em] text-ink">
              {user ? "Switch account" : "Sign in to RiVex"}
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-slate-500">
              Normal users can explore the public workspace. Administrator access unlocks data
              imports, river location management, and account setup.
            </p>

            {user && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-brand-100 bg-brand-50/70 px-3.5 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-500 font-display text-[10px] font-bold text-white">
                    {user.name
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div>
                    <p className="text-[11.5px] font-semibold text-ink">{user.name}</p>
                    <p className="text-[10px] capitalize text-slate-500">{user.role} · {user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate("/login", { replace: true });
                  }}
                  className="text-[10.5px] font-semibold text-brand-600 hover:text-brand-800"
                >
                  Sign out
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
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
                    placeholder="name@example.com"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-700 shadow-sm transition-colors placeholder:text-slate-400 hover:border-brand-300 focus:border-brand-500 focus:outline-none"
                  />
                </span>
              </label>

              <label className="block">
                <span className="filter-label">Password</span>
                <span className="relative block">
                  <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-10 text-[13px] text-slate-700 shadow-sm transition-colors placeholder:text-slate-400 hover:border-brand-300 focus:border-brand-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </span>
              </label>

              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button type="submit" disabled={pending} className="btn-primary w-full">
                {pending ? "Signing in…" : "Sign in"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            <div className="mt-6 border-t border-slate-200 pt-5">
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                <ShieldCheck className="h-3 w-3 text-brand-500" /> Demo accounts
              </p>
              <div className="space-y-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => fillDemo(account)}
                    className="flex w-full items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left transition-colors hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <span className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                        {account.role === "Administrator" ? (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        ) : (
                          <UserRound className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <span>
                        <span className="block text-[11.5px] font-semibold text-ink">
                          {account.role}
                        </span>
                        <span className="block text-[10px] leading-relaxed text-slate-500">
                          {account.description}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 pt-0.5 text-[9.5px] font-semibold text-brand-600">
                      Use
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[9.5px] leading-relaxed text-slate-400">
                This build stores accounts and imported records in this browser. Connect Firebase
                Authentication and database rules before using real credentials in production.
              </p>
            </div>

            <Link
              to="/"
              className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-brand-600"
            >
              Continue without signing in <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
