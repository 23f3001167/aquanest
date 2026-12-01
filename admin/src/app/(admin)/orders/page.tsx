"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, PackageOpen, MapPin, RefreshCw, Check } from "lucide-react";
import { request, Order, money, dateTime } from "@/lib/api";
import { Card, Drawer, PageHeader, StatusPill, Empty } from "@/components/ui";

const FILTERS = ["all", "placed", "confirmed", "packed", "shipped", "delivered", "cancelled"];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await request<{ orders: Order[] }>("/admin/orders");
      setOrders(data.orders);
    } catch {
      /* the layout guard handles auth errors */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const list = useMemo(() => {
    let out = orders;
    if (filter !== "all") out = out.filter((o) => o.status === filter);
    if (query.trim()) {
      const q = query.toLowerCase();
      out = out.filter((o) => `${o.number} ${o.customer} ${o.email}`.toLowerCase().includes(q));
    }
    return out;
  }, [orders, filter, query]);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f, f === "all" ? orders.length : orders.filter((o) => o.status === f).length])),
    [orders],
  );

  const update = async (order: Order, status: string) => {
    setBusy(true);
    try {
      await request(`/admin/orders/${order.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      const fresh = await request<{ orders: Order[] }>("/admin/orders");
      setOrders(fresh.orders);
      const updated = fresh.orders.find((o) => o.id === order.id) || null;
      setActive(updated);
      setToast(`${order.number} marked ${status}. The customer gets a push + email.`);
      setTimeout(() => setToast(""), 3500);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not update the order.");
      setTimeout(() => setToast(""), 3500);
    } finally {
      setBusy(false);
    }
  };

  const nextStatus = (status: string) => {
    const flow: Record<string, string> = {
      placed: "confirmed",
      confirmed: "packed",
      packed: "shipped",
      shipped: "delivered",
    };
    return flow[status];
  };

  return (
    <div>
      <PageHeader
        eyebrow="Fulfilment"
        title="Orders"
        description="Every order placed in the app, newest first. Status changes notify the customer instantly."
        actions={
          <button onClick={load} className="flex items-center gap-2 text-[11.5px] border border-line bg-surface rounded-lg px-3 py-2 hover:bg-cream transition">
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        }
      />

      {toast ? (
        <div className="fixed top-4 right-4 z-[60] bg-ink text-ivory text-[12px] px-4 py-2.5 rounded-lg shadow-lg">
          {toast}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex gap-1.5 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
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
            placeholder="Search order or customer"
            className="flex-1 bg-transparent outline-none text-[12px]"
          />
        </div>
      </div>

      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <Empty title="No orders match" hint="Try clearing the filter or place a test order from the app." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[9.5px] uppercase tracking-[0.14em] text-muted border-b border-line bg-cream/40">
                  <th className="font-medium px-5 py-2.5">Order</th>
                  <th className="font-medium py-2.5">Customer</th>
                  <th className="font-medium py-2.5">Placed</th>
                  <th className="font-medium py-2.5">Items</th>
                  <th className="font-medium py-2.5">Payment</th>
                  <th className="font-medium py-2.5">Total</th>
                  <th className="font-medium py-2.5 pr-5">Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => setActive(o)}
                    className="border-b border-line/70 last:border-0 text-[12px] hover:bg-cream/40 cursor-pointer transition"
                  >
                    <td className="px-5 py-3 font-mono text-[11px]">{o.number}</td>
                    <td className="py-3">
                      <div className="text-inksoft">{o.customer}</div>
                      <div className="text-[10px] text-muted">{o.customer_role === "dealer" ? "Dealer" : "Customer"}</div>
                    </td>
                    <td className="py-3 text-muted">{dateTime(o.created_at)}</td>
                    <td className="py-3 text-muted">{o.items.reduce((n, i) => n + i.qty, 0)} units</td>
                    <td className="py-3">
                      <div className="uppercase text-[10px] tracking-wide text-inksoft">{o.payment_method}</div>
                      <div className="text-[9.5px] text-muted capitalize">{o.payment_status}</div>
                    </td>
                    <td className="py-3 font-medium">{money(o.total)}</td>
                    <td className="py-3 pr-5"><StatusPill status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Drawer open={!!active} onClose={() => setActive(null)} title={active?.number || ""} subtitle={active ? `${active.customer} · ${dateTime(active.created_at)}` : undefined}>
        {active ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <StatusPill status={active.status} />
              <span className="text-[11px] text-muted uppercase tracking-wide">
                {active.payment_method} · {active.payment_status}
              </span>
            </div>

            <div className="rounded-xl border border-line bg-surface divide-y divide-line">
              {active.items.map((item) => (
                <div key={item.productId} className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                  <div>
                    <div className="text-[12px]">{item.name}</div>
                    <div className="text-[10px] text-muted">{item.qty} × {money(item.unitPrice)}</div>
                  </div>
                  <div className="text-[12px] font-medium">{money(item.lineTotal)}</div>
                </div>
              ))}
              <div className="px-3.5 py-3 space-y-1">
                <Row label="Subtotal" value={money(active.subtotal)} />
                {active.discount ? <Row label="Discount" value={`− ${money(active.discount)}`} /> : null}
                <Row label="Shipping" value={active.shipping ? money(active.shipping) : "Free"} />
                <div className="flex justify-between pt-2 border-t border-line mt-2 text-[13px] font-medium">
                  <span>Total</span>
                  <span>{money(active.total)}</span>
                </div>
              </div>
            </div>

            <div>
              <div className="text-[9.5px] uppercase tracking-[0.16em] text-muted mb-2">Deliver to</div>
              <div className="flex gap-2 text-[11.5px] text-inksoft leading-relaxed">
                <MapPin size={13} className="text-copper mt-0.5 shrink-0" />
                <div>
                  {active.address.line1}{active.address.line2 ? `, ${active.address.line2}` : ""}<br />
                  {active.address.city}, {active.address.state} {active.address.pincode}<br />
                  {active.address.phone}
                </div>
              </div>
            </div>

            {active.note ? (
              <div className="rounded-xl bg-coppersoft/60 border border-copper/20 p-3 text-[11.5px] text-copperdark">
                <span className="text-[9.5px] uppercase tracking-[0.14em] block mb-1">Customer note</span>
                {active.note}
              </div>
            ) : null}

            <div className="pt-1">
              <div className="text-[9.5px] uppercase tracking-[0.16em] text-muted mb-2">Move this order</div>
              {nextStatus(active.status) ? (
                <button
                  disabled={busy}
                  onClick={() => update(active, nextStatus(active.status))}
                  className="w-full h-11 rounded-xl bg-ink text-ivory text-[12.5px] font-medium hover:bg-forest transition disabled:opacity-60 flex items-center justify-center gap-2 capitalize"
                >
                  <Check size={14} /> Mark {nextStatus(active.status)}
                </button>
              ) : (
                <div className="text-[11.5px] text-muted flex items-center gap-1.5">
                  <PackageOpen size={13} /> {active.status === "delivered" ? "This order is complete." : "No further action needed."}
                </div>
              )}
              {!["delivered", "cancelled"].includes(active.status) ? (
                <button
                  disabled={busy}
                  onClick={() => update(active, "cancelled")}
                  className="w-full h-9 rounded-xl border border-danger/30 text-danger text-[11.5px] mt-2 hover:bg-danger/5 transition"
                >
                  Cancel order & refund
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-[11.5px]">
      <span className="text-muted">{label}</span>
      <span>{value}</span>
    </div>
  );
}
