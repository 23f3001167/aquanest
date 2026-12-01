"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Check, X, Store, Phone, Mail, RefreshCw, BadgeIndianRupee } from "lucide-react";
import { request, User, money } from "@/lib/api";
import { Card, Drawer, PageHeader, StatusPill, Empty } from "@/components/ui";

export default function DealersPage() {
  const [dealers, setDealers] = useState<User[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected" | "suspended">("all");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await request<{ dealers: User[] }>("/admin/dealers");
      setDealers(data.dealers);
    } catch {
      /* layout guard handles auth */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const list = useMemo(() => {
    let out = dealers;
    if (filter !== "all") out = out.filter((d) => (d.dealerStatus || "none") === filter);
    if (query.trim()) {
      const q = query.toLowerCase();
      out = out.filter((d) => `${d.name} ${d.businessName} ${d.email} ${d.city}`.toLowerCase().includes(q));
    }
    return out;
  }, [dealers, filter, query]);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        ["all", "pending", "approved", "rejected", "suspended"].map((f) => [
          f,
          f === "all" ? dealers.length : dealers.filter((d) => d.dealerStatus === f).length,
        ]),
      ),
    [dealers],
  );

  const act = async (dealer: User, action: "approve" | "reject" | "suspend") => {
    setBusy(true);
    try {
      await request(`/admin/dealers/${dealer.id}`, { method: "PATCH", body: JSON.stringify({ action }) });
      const fresh = await request<{ dealers: User[] }>("/admin/dealers");
      setDealers(fresh.dealers);
      const updated = fresh.dealers.find((d) => d.id === dealer.id) || null;
      setActive(updated);
      setToast(
        action === "approve"
          ? `${dealer.businessName || dealer.name} approved. Wholesale pricing is now live.`
          : action === "reject"
            ? `${dealer.businessName || dealer.name} declined.`
            : `${dealer.businessName || dealer.name} suspended.`,
      );
      setTimeout(() => setToast(""), 3500);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not update this dealer.");
      setTimeout(() => setToast(""), 3500);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Trade accounts"
        title="Dealers"
        description="Review applications, approve wholesale access and track lifetime value per partner."
        actions={
          <button onClick={load} className="flex items-center gap-2 text-[11.5px] border border-line bg-surface rounded-lg px-3 py-2 hover:bg-cream transition">
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        }
      />

      {toast ? (
        <div className="fixed top-4 right-4 z-[60] bg-ink text-ivory text-[12px] px-4 py-2.5 rounded-lg shadow-lg">{toast}</div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex gap-1.5 flex-wrap">
          {["all", "pending", "approved", "rejected", "suspended"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as any)}
              className={`text-[11px] px-3 py-1.5 rounded-full border capitalize transition ${
                filter === f ? "bg-ink text-ivory border-ink" : "bg-surface border-line text-inksoft hover:border-copper/40"
              }`}
            >
              {f} <span className="opacity-50 ml-1">{counts[f]}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 bg-surface border border-line rounded-lg px-3 h-9 w-full sm:w-[260px]">
          <Search size={13} className="text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dealer or business"
            className="flex-1 bg-transparent outline-none text-[12px]"
          />
        </div>
      </div>

      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <Empty title="No dealers match" hint="Applications arrive from the mobile app's registration flow." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[9.5px] uppercase tracking-[0.14em] text-muted border-b border-line bg-cream/40">
                  <th className="font-medium px-5 py-2.5">Dealer</th>
                  <th className="font-medium py-2.5">Business</th>
                  <th className="font-medium py-2.5">City</th>
                  <th className="font-medium py-2.5">GSTIN</th>
                  <th className="font-medium py-2.5">Orders</th>
                  <th className="font-medium py-2.5">Lifetime value</th>
                  <th className="font-medium py-2.5 pr-5">Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => setActive(d)}
                    className="border-b border-line/70 last:border-0 text-[12px] hover:bg-cream/40 cursor-pointer transition"
                  >
                    <td className="px-5 py-3">
                      <div className="text-inksoft font-medium">{d.name}</div>
                      <div className="text-[10px] text-muted">{d.email}</div>
                    </td>
                    <td className="py-3 text-inksoft">{d.businessName || "—"}</td>
                    <td className="py-3 text-muted">{d.city || "—"}</td>
                    <td className="py-3 text-muted font-mono text-[10px]">{d.gstin || "—"}</td>
                    <td className="py-3 text-inksoft">{d.orders || 0}</td>
                    <td className="py-3 font-medium">{money(d.lifetimeValue || 0)}</td>
                    <td className="py-3 pr-5"><StatusPill status={d.dealerStatus || "none"} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Drawer
        open={!!active}
        onClose={() => setActive(null)}
        title={active?.businessName || active?.name || ""}
        subtitle={active ? `${active.name} · ${active.email}` : undefined}
      >
        {active ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <StatusPill status={active.dealerStatus || "none"} />
              <span className="text-[10px] text-muted uppercase tracking-wide">
                Applied {new Date(active.createdAt || Date.now()).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              </span>
            </div>

            <div className="rounded-xl border border-line bg-surface divide-y divide-line">
              <DetailRow label="Email" value={active.email} icon={<Mail size={12} />} />
              <DetailRow label="Phone" value={active.phone || "—"} icon={<Phone size={12} />} />
              <DetailRow label="GSTIN" value={active.gstin || "—"} />
              <DetailRow label="City" value={active.city || "—"} />
              <DetailRow label="Orders placed" value={String(active.orders || 0)} />
              <DetailRow label="Lifetime value" value={money(active.lifetimeValue || 0)} icon={<BadgeIndianRupee size={12} />} />
            </div>

            <div className="space-y-2">
              {active.dealerStatus === "pending" ? (
                <>
                  <button
                    disabled={busy}
                    onClick={() => act(active, "approve")}
                    className="w-full h-11 rounded-xl bg-forest text-ivory text-[12.5px] font-medium hover:bg-forest/90 transition disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    <Check size={14} /> Approve wholesale access
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => act(active, "reject")}
                    className="w-full h-9 rounded-xl border border-danger/30 text-danger text-[11.5px] hover:bg-danger/5 transition disabled:opacity-60"
                  >
                    Decline application
                  </button>
                </>
              ) : active.dealerStatus === "approved" ? (
                <button
                  disabled={busy}
                  onClick={() => act(active, "suspend")}
                  className="w-full h-9 rounded-xl border border-warning/30 text-warning text-[11.5px] hover:bg-warning/5 transition disabled:opacity-60"
                >
                  Suspend wholesale access
                </button>
              ) : (
                <button
                  disabled={busy}
                  onClick={() => act(active, "approve")}
                  className="w-full h-11 rounded-xl bg-forest text-ivory text-[12.5px] font-medium hover:bg-forest/90 transition disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Check size={14} /> Re-approve
                </button>
              )}
            </div>

            <p className="text-[10.5px] text-muted leading-relaxed">
              The dealer is notified by push notification and email. Wholesale pricing becomes visible in the app within seconds.
            </p>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

function DetailRow({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center px-3.5 py-2.5 text-[11.5px]">
      <span className="text-muted flex items-center gap-1.5">{icon}{label}</span>
      <span className="text-inksoft font-medium">{value}</span>
    </div>
  );
}
