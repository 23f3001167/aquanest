"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Droplets, ArrowRight, ShieldCheck, Lock, Mail, Eye, EyeOff } from "lucide-react";
import { login, ApiError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, password);
      router.push("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden lg:flex relative bg-forest text-ivory p-12 flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 opacity-[0.14]" style={{
          backgroundImage: "radial-gradient(circle at 20% 15%, #C9E5E0 0, transparent 42%), radial-gradient(circle at 85% 75%, #12897A 0, transparent 45%)",
        }} />
        <div className="relative">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-copper flex items-center justify-center">
              <Droplets size={18} className="text-white" />
            </div>
            <div>
              <div className="font-serif tracking-[0.18em] text-[19px] leading-none">AQUANEST</div>
              <div className="text-[9px] uppercase tracking-[0.24em] text-ivory/50 mt-1">Operations</div>
            </div>
          </div>
        </div>

        <div className="relative max-w-md">
          <div className="text-[10px] uppercase tracking-[0.24em] text-copperSoft/90">Since 2019 · Pune</div>
          <h1 className="font-serif text-[44px] leading-[1.06] mt-4">
            One console for every drop.
          </h1>
          <p className="text-ivory/60 text-[14px] leading-relaxed mt-5">
            Approve dealers, move orders through dispatch and keep the service desk honest.
            Everything the customer app writes shows up here in seconds.
          </p>
          <div className="mt-8 flex items-center gap-3 text-[11px] text-ivory/45">
            <ShieldCheck size={14} className="text-copperSoft/80" />
            Admin access only · role checked on every request
          </div>
        </div>

        <div className="relative grid grid-cols-3 gap-6 border-t border-white/10 pt-6">
          {[
            ["56", "SKUs live"],
            ["48 h", "Service SLA"],
            ["2", "Sales channels"],
          ].map(([value, label]) => (
            <div key={label}>
              <div className="font-serif text-[24px] text-ivory">{value}</div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-ivory/40 mt-1">{label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12 bg-ivory">
        <div className="w-full max-w-[380px]">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-forest flex items-center justify-center">
              <Droplets size={16} className="text-ivory" />
            </div>
            <div className="font-serif tracking-[0.16em] text-[17px]">AQUANEST</div>
          </div>

          <div className="text-[10px] uppercase tracking-[0.2em] text-muted">Admin console</div>
          <h2 className="font-serif text-[32px] mt-2 leading-tight">Sign in to operations.</h2>
          <p className="text-[12.5px] text-muted mt-2">
            Sign in with your admin credentials.
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="block">
              <span className="text-[10px] uppercase tracking-[0.16em] text-muted">Email</span>
              <div className="mt-1.5 flex items-center gap-2 bg-surface border border-line rounded-xl px-3.5 h-[46px] focus-within:border-copper transition">
                <Mail size={15} className="text-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-[13.5px]"
                  placeholder="admin@aquanest.in"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-[10px] uppercase tracking-[0.16em] text-muted">Password</span>
              <div className="mt-1.5 flex items-center gap-2 bg-surface border border-line rounded-xl px-3.5 h-[46px] focus-within:border-copper transition">
                <Lock size={15} className="text-muted" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-[13.5px]"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="text-muted hover:text-ink transition"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            {error ? (
              <div className="text-[12px] text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-[48px] rounded-xl bg-copper text-white text-[13.5px] font-medium flex items-center justify-center gap-2 hover:bg-copperdark transition disabled:opacity-60"
            >
              {busy ? "Signing in…" : "Enter console"}
              {!busy ? <ArrowRight size={15} /> : null}
            </button>
          </form>

          <p className="text-[10.5px] text-muted mt-6 leading-relaxed">
            Two demo dealers and five orders are seeded so every screen has something real to show.
          </p>
        </div>
      </div>
    </div>
  );
}
