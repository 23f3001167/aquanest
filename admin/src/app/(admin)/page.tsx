"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  IndianRupee, Package, Store, Wrench, ArrowUpRight, RefreshCw, AlertTriangle, TrendingUp,
} from "lucide-react";
import { request, Overview, money, dateTime, tokenStore } from "@/lib/api";
import { Card, Kpi, PageHeader, RevenueChart, StatusPill, Empty } from "@/components/ui";

export default function OverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const user = tokenStore.user();

  const load = useCallback(async () => {
    try {
      const overview = await request<Overview>("/admin/overview");
      setData(overview);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load]);

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div>
      <PageHeader
        eyebrow={today}
        title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, ${user?.name?.split(" ")[0] || "Ananya"}.`}
        description="A live read on orders, dealers and the service desk. This page refreshes every 20 seconds."
        actions={
          <button
            onClick={load}
            className="flex items-center gap-2 text-[11.5px] border border-line bg-surface rounded-lg px-3 py-2 hover:bg-cream transition"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        }
      />

      {error ? (
        <div className="mb-5 text-[12px] text-danger bg-danger/10 border border-danger/20 rounded-xl px-4 py-3">
          {error}
        </div>
      ) : null}

      {!data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[118px] rounded-2xl bg-cream/60 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi
              label="Revenue"
              value={money(data.revenue)}
              hint={`${data.counts.orders} orders · net of cancellations`}
              tone="forest"
              icon={<IndianRupee size={15} />}
            />
            <Kpi
              label="Open orders"
              value={String(data.counts.pendingOrders)}
              hint={`${data.counts.orders} lifetime orders`}
              icon={<Package size={15} />}
            />
            <Kpi
              label="Dealers"
              value={String(data.counts.dealers)}
              hint={`${data.counts.pendingDealers} awaiting approval`}
              tone={data.counts.pendingDealers ? "copper" : "default"}
              icon={<Store size={15} />}
            />
            <Kpi
              label="Service queue"
              value={String(data.counts.openService)}
              hint="Open, scheduled or on site"
              tone={data.counts.openService ? "copper" : "default"}
              icon={<Wrench size={15} />}
            />
          </div>

          <div className="grid lg:grid-cols-[1.6fr_1fr] gap-4 mt-4">
            <Card className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[9.5px] uppercase tracking-[0.16em] text-muted">Last seven days</div>
                  <div className="font-serif text-[20px] mt-0.5">Revenue flow</div>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-success bg-forestsoft rounded-full px-2 py-1">
                  <TrendingUp size={11} /> live
                </div>
              </div>
              <div className="mt-3">
                <RevenueChart data={data.series} />
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} className="text-copper" />
                <div className="font-serif text-[19px]">Needs attention</div>
              </div>
              <div className="mt-4 space-y-3">
                <AttentionRow
                  label="Dealer applications"
                  value={data.counts.pendingDealers}
                  href="/dealers"
                  hint="Verify GSTIN and business name"
                />
                <AttentionRow
                  label="Service requests"
                  value={data.counts.openService}
                  href="/service"
                  hint="Assign a technician"
                />
                <AttentionRow
                  label="Orders to dispatch"
                  value={data.counts.pendingOrders}
                  href="/orders"
                  hint="Placed, confirmed or packed"
                />
              </div>

              {data.lowStock.length ? (
                <div className="mt-5 pt-4 border-t border-line">
                  <div className="text-[9.5px] uppercase tracking-[0.16em] text-muted mb-2">Low stock</div>
                  {data.lowStock.map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-[11.5px] py-1">
                      <span className="text-inksoft truncate pr-2">{p.name}</span>
                      <span className="text-warning font-medium">{p.stock} left</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </Card>
          </div>

          <div className="grid lg:grid-cols-[1.6fr_1fr] gap-4 mt-4">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between px-5 pt-4 pb-2">
                <div className="font-serif text-[19px]">Latest orders</div>
                <Link href="/orders" className="text-[11px] text-copper flex items-center gap-1 hover:underline">
                  All orders <ArrowUpRight size={11} />
                </Link>
              </div>
              {data.recent.length === 0 ? (
                <Empty title="No orders yet" hint="Place an order from the app and it lands here." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[9.5px] uppercase tracking-[0.14em] text-muted border-y border-line">
                        <th className="font-medium px-5 py-2">Order</th>
                        <th className="font-medium py-2">Customer</th>
                        <th className="font-medium py-2">When</th>
                        <th className="font-medium py-2">Total</th>
                        <th className="font-medium py-2 pr-5">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent.map((o) => (
                        <tr key={o.id} className="border-b border-line/70 last:border-0 text-[12px] hover:bg-cream/40 transition">
                          <td className="px-5 py-3 font-mono text-[11px]">{o.number}</td>
                          <td className="py-3 text-inksoft">{o.customer}</td>
                          <td className="py-3 text-muted">{dateTime(o.created_at)}</td>
                          <td className="py-3 font-medium">{money(o.total)}</td>
                          <td className="py-3 pr-5"><StatusPill status={o.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="font-serif text-[19px]">Moving fastest</div>
              <div className="text-[10.5px] text-muted mt-0.5">Units sold, all channels</div>
              <div className="mt-4 space-y-3">
                {data.top.length === 0 ? <div className="text-[11.5px] text-muted">No sales yet.</div> : null}
                {data.top.map((p, i) => {
                  const max = Math.max(...data.top.map((x) => x.units), 1);
                  return (
                    <div key={p.name}>
                      <div className="flex justify-between text-[11.5px] mb-1">
                        <span className="text-inksoft truncate pr-2">
                          <span className="text-muted mr-1.5">{String(i + 1).padStart(2, "0")}</span>
                          {p.name}
                        </span>
                        <span className="font-medium">{p.units}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-cream overflow-hidden">
                        <div className="h-full bg-copper/70 rounded-full" style={{ width: `${(p.units / max) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function AttentionRow({ label, value, href, hint }: { label: string; value: number; href: string; hint: string }) {
  return (
    <Link href={href} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-3 hover:bg-cream/50 transition group">
      <div>
        <div className="text-[12px] font-medium">{label}</div>
        <div className="text-[10px] text-muted mt-0.5">{hint}</div>
      </div>
      <div className="flex items-center gap-2">
        <span className={`font-serif text-[20px] ${value ? "text-copper" : "text-muted"}`}>{value}</span>
        <ArrowUpRight size={13} className="text-muted group-hover:text-copper transition" />
      </div>
    </Link>
  );
}
