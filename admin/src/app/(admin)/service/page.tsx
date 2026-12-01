"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Wrench, CalendarCheck, UserCheck, RefreshCw, Phone, MapPin } from "lucide-react";
import { request, ServiceRequest, money, dateTime } from "@/lib/api";
import { Card, Drawer, PageHeader, StatusPill, Empty } from "@/components/ui";

const STATUSES = ["open", "scheduled", "in_progress", "resolved", "cancelled"];

export default function ServicePage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<ServiceRequest | null>(null);
  const [tech, setTech] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await request<{ requests: ServiceRequest[] }>("/admin/service-requests");
      setRequests(data.requests);
    } catch {
      /* layout guard */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const list = useMemo(() => {
    let out = requests;
    if (filter !== "all") out = out.filter((r) => r.status === filter);
    if (query.trim()) {
      const q = query.toLowerCase();
      out = out.filter((r) => `${r.customer} ${r.email} ${r.issue} ${r.productName}`.toLowerCase().includes(q));
    }
    return out;
  }, [requests, filter, query]);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        ["all", ...STATUSES].map((f) => [
          f,
          f === "all" ? requests.length : requests.filter((r) => r.status === f).length,
        ]),
      ),
    [requests],
  );

  const update = async (r: ServiceRequest, status?: string, technician?: string) => {
    setBusy(true);
    try {
      await request(`/admin/service-requests/${r.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: status || r.status,
          technician: technician || r.technician || undefined,
        }),
      });
      const fresh = await request<{ requests: ServiceRequest[] }>("/admin/service-requests");
      setRequests(fresh.requests);
      const updated = fresh.requests.find((x) => x.id === r.id) || null;
      setActive(updated);
      setTech("");
      setToast(`${r.customer}'s request updated. They have been notified.`);
      setTimeout(() => setToast(""), 3500);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not update the request.");
      setTimeout(() => setToast(""), 3500);
    } finally {
      setBusy(false);
    }
  };

  const TECHS = ["Ramesh Kulkarni", "Suresh Patil", "Priya Deshmukh", "Anil Joshi"];

  return (
    <div>
      <PageHeader
        eyebrow="After-sales"
        title="Service desk"
        description="Assign technicians, move visits through the queue and keep the 48-hour SLA honest."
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
          {["all", ...STATUSES].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-[11px] px-3 py-1.5 rounded-full border capitalize transition ${
                filter === f ? "bg-ink text-ivory border-ink" : "bg-surface border-line text-inksoft hover:border-copper/40"
              }`}
            >
              {f.replace("_", " ")} <span className="opacity-50 ml-1">{counts[f]}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 bg-surface border border-line rounded-lg px-3 h-9 w-full sm:w-[260px]">
          <Search size={13} className="text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer, product or issue"
            className="flex-1 bg-transparent outline-none text-[12px]"
          />
        </div>
      </div>

      <div className="grid gap-3">
        {list.length === 0 ? (
          <Card className="p-0"><Empty title="No service requests" hint="Requests raised in the app land here in real time." /></Card>
        ) : (
          list.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-[13px] capitalize">{r.kind.replace("-", " ")}</span>
                    <StatusPill status={r.status} />
                    {r.productName ? <span className="text-[10px] text-muted">· {r.productName}</span> : null}
                  </div>
                  <p className="text-[11.5px] text-inksoft mt-1.5 leading-relaxed">{r.issue}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[10.5px] text-muted">
                    <span>{r.customer}</span>
                    <span>{r.email}</span>
                    {r.phone ? <span>{r.phone}</span> : null}
                    <span>{r.preferred_date ? new Date(r.preferred_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "No date"}</span>
                    {r.slot ? <span>{r.slot}</span> : null}
                  </div>
                  {r.address ? (
                    <div className="flex items-center gap-1.5 text-[10.5px] text-muted mt-2">
                      <MapPin size={11} className="text-copper" />
                      {r.address.line1}, {r.address.city} {r.address.pincode}
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <button
                    onClick={() => setActive(r)}
                    className="text-[11.5px] border border-line bg-surface rounded-lg px-3 py-1.5 hover:bg-cream transition"
                  >
                    Manage
                  </button>
                  {r.technician ? (
                    <span className="text-[10px] text-success bg-forestsoft rounded-full px-2 py-0.5 flex items-center gap-1">
                      <UserCheck size={10} /> {r.technician}
                    </span>
                  ) : (
                    <span className="text-[10px] text-warning bg-[#FBEFD8] rounded-full px-2 py-0.5">Unassigned</span>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Drawer
        open={!!active}
        onClose={() => setActive(null)}
        title={active ? `${active.customer} · ${active.kind.replace("-", " ")}` : ""}
        subtitle={active ? `${active.email} · raised ${dateTime(active.created_at)}` : undefined}
      >
        {active ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <StatusPill status={active.status} />
              {active.productName ? <span className="text-[11px] text-muted">{active.productName}</span> : null}
            </div>

            <div className="rounded-xl border border-line bg-surface p-3.5">
              <div className="text-[9.5px] uppercase tracking-[0.16em] text-muted mb-1.5">Issue reported</div>
              <p className="text-[12px] text-inksoft leading-relaxed">{active.issue}</p>
            </div>

            <div>
              <div className="text-[9.5px] uppercase tracking-[0.16em] text-muted mb-2">Assign technician</div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {TECHS.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTech(t)}
                    className={`text-[11px] px-2.5 py-1.5 rounded-full border transition ${
                      tech === t ? "bg-copper text-white border-copper" : "bg-surface border-line text-inksoft hover:border-copper/40"
                    }`}
                  >
                    {t.split(" ")[0]}
                  </button>
                ))}
              </div>
              <input
                value={tech || active.technician || ""}
                onChange={(e) => setTech(e.target.value)}
                placeholder="Technician name"
                className="w-full h-10 rounded-lg border border-line bg-surface px-3 text-[12px] outline-none focus:border-copper"
              />
            </div>

            <div>
              <div className="text-[9.5px] uppercase tracking-[0.16em] text-muted mb-2">Move status</div>
              <div className="grid grid-cols-2 gap-2">
                {["scheduled", "in_progress", "resolved", "cancelled"].map((s) => (
                  <button
                    key={s}
                    disabled={busy}
                    onClick={() => update(active, s, tech || active.technician || undefined)}
                    className={`h-9 rounded-lg border text-[11.5px] capitalize transition ${
                      active.status === s
                        ? "bg-ink text-ivory border-ink"
                        : "bg-surface border-line text-inksoft hover:border-copper/40"
                    }`}
                  >
                    {s.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            <button
              disabled={busy || (!tech && !active.technician)}
              onClick={() => update(active, active.status, tech || active.technician || undefined)}
              className="w-full h-11 rounded-xl bg-copper text-white text-[12.5px] font-medium hover:bg-copperdark transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <Wrench size={14} /> Save assignment
            </button>

            <p className="text-[10.5px] text-muted leading-relaxed">
              Saving sends a push notification and email to the customer with the technician name and slot.
            </p>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
