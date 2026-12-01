"use client";

import { X } from "lucide-react";

export const STATUS_STYLES: Record<string, string> = {
  delivered: "bg-forestsoft text-success border-success/20",
  resolved: "bg-forestsoft text-success border-success/20",
  approved: "bg-forestsoft text-success border-success/20",
  paid: "bg-forestsoft text-success border-success/20",
  cancelled: "bg-danger/10 text-danger border-danger/20",
  rejected: "bg-danger/10 text-danger border-danger/20",
  failed: "bg-danger/10 text-danger border-danger/20",
  shipped: "bg-coppersoft text-copperdark border-copper/25",
  scheduled: "bg-coppersoft text-copperdark border-copper/25",
  in_progress: "bg-coppersoft text-copperdark border-copper/25",
  placed: "bg-[#FBEFD8] text-warning border-warning/20",
  open: "bg-[#FBEFD8] text-warning border-warning/20",
  pending: "bg-[#FBEFD8] text-warning border-warning/20",
  due: "bg-[#FBEFD8] text-warning border-warning/20",
  logged: "bg-cream text-inksoft border-line",
};

export function StatusPill({ status, label }: { status: string; label?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10.5px] font-medium capitalize ${STATUS_STYLES[status] || "bg-cream text-inksoft border-line"}`}>
      {label || status.replace(/_/g, " ")}
    </span>
  );
}

export function PageHeader({
  eyebrow, title, description, actions,
}: { eyebrow: string; title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
      <div>
        <div className="text-[9.5px] uppercase tracking-[0.2em] text-muted">{eyebrow}</div>
        <h1 className="font-serif text-[30px] sm:text-[34px] leading-tight mt-1">{title}</h1>
        {description ? <p className="text-[12.5px] text-muted mt-1.5 max-w-xl">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-surface border border-line rounded-2xl ${className}`}>{children}</div>
  );
}

export function Kpi({
  label, value, hint, tone = "default", icon,
}: { label: string; value: string; hint?: string; tone?: "default" | "copper" | "forest" | "danger"; icon?: React.ReactNode }) {
  const tones = {
    default: "bg-surface",
    copper: "bg-coppersoft border-copper/20",
    forest: "bg-forest text-ivory border-forest",
    danger: "bg-danger/10 border-danger/20",
  }[tone];
  return (
    <div className={`rounded-2xl border border-line p-4 sm:p-5 rise ${tones}`}>
      <div className="flex items-center justify-between">
        <div className={`text-[9.5px] uppercase tracking-[0.16em] ${tone === "forest" ? "text-ivory/50" : "text-muted"}`}>{label}</div>
        <div className={tone === "forest" ? "text-copperSoft" : "text-copper/80"}>{icon}</div>
      </div>
      <div className={`font-serif text-[28px] mt-2 leading-none ${tone === "forest" ? "text-ivory" : "text-ink"}`}>{value}</div>
      {hint ? <div className={`text-[10.5px] mt-2 ${tone === "forest" ? "text-ivory/45" : "text-muted"}`}>{hint}</div> : null}
    </div>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="py-12 text-center">
      <div className="font-serif text-[18px]">{title}</div>
      {hint ? <div className="text-[11.5px] text-muted mt-1">{hint}</div> : null}
    </div>
  );
}

export function Drawer({
  open, onClose, title, subtitle, children,
}: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" />
      <div className="relative w-full max-w-[460px] h-full bg-ivory border-l border-line shadow-2xl overflow-y-auto">
        <div className="sticky top-0 bg-ivory/95 backdrop-blur border-b border-line px-5 py-4 flex items-start justify-between">
          <div>
            <div className="font-serif text-[20px] leading-tight">{title}</div>
            {subtitle ? <div className="text-[11px] text-muted mt-0.5">{subtitle}</div> : null}
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full border border-line bg-surface flex items-center justify-center hover:bg-cream transition">
            <X size={15} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function RevenueChart({ data }: { data: { day: string; revenue: number; orders: number }[] }) {
  const width = 640;
  const height = 190;
  const pad = { top: 18, right: 10, bottom: 26, left: 8 };
  const max = Math.max(...data.map((d) => d.revenue), 1000);
  const stepX = (width - pad.left - pad.right) / Math.max(1, data.length - 1);
  const points = data.map((d, i) => ({
    x: pad.left + i * stepX,
    y: pad.top + (1 - d.revenue / max) * (height - pad.top - pad.bottom),
    ...d,
  }));
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${line} L${points[points.length - 1].x},${height - pad.bottom} L${points[0].x},${height - pad.bottom} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Revenue over the last seven days">
      <defs>
        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0E7C6B" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0E7C6B" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <line
          key={f}
          x1={pad.left}
          x2={width - pad.right}
          y1={pad.top + f * (height - pad.top - pad.bottom)}
          y2={pad.top + f * (height - pad.top - pad.bottom)}
          stroke="#E0E8E8"
          strokeDasharray="3 5"
        />
      ))}
      <path d={area} fill="url(#rev)" />
      <path d={line} fill="none" stroke="#0E7C6B" strokeWidth="2" strokeLinecap="round" />
      {points.map((p) => (
        <g key={p.day}>
          <circle cx={p.x} cy={p.y} r="3.2" fill="#FFFFFF" stroke="#0E7C6B" strokeWidth="1.6" />
          <text x={p.x} y={height - 8} textAnchor="middle" className="fill-[#6B7F86]" style={{ fontSize: 9.5 }}>
            {new Date(p.day).toLocaleDateString("en-IN", { weekday: "short" })}
          </text>
          <text x={p.x} y={p.y - 9} textAnchor="middle" className="fill-[#33474F]" style={{ fontSize: 8.5 }}>
            {p.revenue >= 1000 ? `${Math.round(p.revenue / 1000)}k` : p.revenue || ""}
          </text>
        </g>
      ))}
    </svg>
  );
}
