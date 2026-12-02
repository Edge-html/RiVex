import { LogoMark } from "./Logo";

export function LoadingScreen({ label = "Securing your session" }: { label?: string }) {
  return (
    <div className="grid min-h-screen place-items-center bg-surface px-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 shadow-float">
          <LogoMark className="h-9 w-9" />
        </div>
        <div>
          <p className="font-display text-[15px] font-semibold tracking-[-0.02em] text-ink">
            {label}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Connecting to Firebase Authentication and Cloud Firestore…
          </p>
        </div>
        <span className="h-1 w-24 overflow-hidden rounded-full bg-brand-100">
          <span className="block h-full w-1/2 animate-pulse rounded-full bg-brand-500" />
        </span>
      </div>
    </div>
  );
}
