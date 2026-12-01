"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Users, IndianRupee, ShoppingBag, RefreshCw } from "lucide-react";
import { request, User, money } from "@/lib/api";
import { Card, PageHeader, Empty } from "@/components/ui";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await request<{ customers: User[] }>("/admin/customers");
      setCustomers(data.customers);
    } catch {
      /* layout guard */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const list = useMemo(() => {
    if (!query.trim()) return customers;
    const q = query.toLowerCase();
    return customers.filter((c) => `${c.name} ${c.email} ${c.city} ${c.businessName}`.toLowerCase().includes(q));
  }, [customers, query]);

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Customers"
        description="Everyone who has an account, ranked by lifetime spend. Dealers are included."
        actions={
          <button onClick={load} className="flex items-center gap-2 text-[11.5px] border border-line bg-surface rounded-lg px-3 py-2 hover:bg-cream transition">
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        }
      />

      <div className="flex items-center gap-2 bg-surface border border-line rounded-lg px-3 h-9 w-full sm:w-[300px] mb-3">
        <Search size={13} className="text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, email or city"
          className="flex-1 bg-transparent outline-none text-[12px]"
        />
      </div>

      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <Empty title="No customers yet" hint="Accounts created from the app appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[9.5px] uppercase tracking-[0.14em] text-muted border-b border-line bg-cream/40">
                  <th className="font-medium px-5 py-2.5">Customer</th>
                  <th className="font-medium py-2.5">Role</th>
                  <th className="font-medium py-2.5">City</th>
                  <th className="font-medium py-2.5">Orders</th>
                  <th className="font-medium py-2.5">Lifetime spend</th>
                  <th className="font-medium py-2.5 pr-5">Since</th>
                </tr>
              </thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id} className="border-b border-line/70 last:border-0 text-[12px] hover:bg-cream/40 transition">
                    <td className="px-5 py-3">
                      <div className="text-inksoft font-medium">{c.name}</div>
                      <div className="text-[10px] text-muted">{c.email}</div>
                    </td>
                    <td className="py-3">
                      <span className={`text-[9.5px] uppercase tracking-wide rounded-full px-2 py-0.5 ${c.role === "dealer" ? "bg-coppersoft text-copperdark" : "bg-cream text-inksoft"}`}>
                        {c.role}
                      </span>
                    </td>
                    <td className="py-3 text-muted">{c.city || "—"}</td>
                    <td className="py-3 text-inksoft">{c.orders || 0}</td>
                    <td className="py-3 font-medium">{money(c.spend || 0)}</td>
                    <td className="py-3 pr-5 text-muted">
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" }) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-4 flex items-center gap-2 text-[10.5px] text-muted">
        <Users size={12} /> {customers.length} total accounts · {customers.filter((c) => c.role === "customer").length} customers · {customers.filter((c) => c.role === "dealer").length} dealers
      </div>
    </div>
  );
}
