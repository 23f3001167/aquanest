"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Package, Store, Users, Wrench, Mail, LogOut, ExternalLink, Droplets,
} from "lucide-react";
import { tokenStore } from "@/lib/api";

const LINKS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/orders", label: "Orders", icon: Package },
  { href: "/dealers", label: "Dealers", icon: Store },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/service", label: "Service desk", icon: Wrench },
  { href: "/outbox", label: "Notification log", icon: Mail },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = tokenStore.user();

  return (
    <aside className="hidden lg:flex w-[248px] shrink-0 flex-col bg-ink text-ivory min-h-screen sticky top-0">
      <div className="px-6 pt-7 pb-6 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-copper flex items-center justify-center">
            <Droplets size={17} className="text-white" />
          </div>
          <div>
            <div className="font-serif text-[18px] tracking-[0.16em] leading-none">AQUANEST</div>
            <div className="text-[9px] uppercase tracking-[0.22em] text-ivory/45 mt-1">Admin console</div>
          </div>
        </div>
      </div>

      <nav className="px-3 py-5 flex-1">
        <div className="text-[9px] uppercase tracking-[0.2em] text-ivory/35 px-3 mb-2">Workspace</div>
        <div className="space-y-1">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] transition ${
                  active ? "bg-white/[0.08] text-white" : "text-ivory/60 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                <Icon size={16} strokeWidth={active ? 2.2 : 1.8} className={active ? "text-copperSoft" : ""} />
                {link.label}
                {active ? <span className="ml-auto w-1.5 h-1.5 rounded-full bg-copperSoft" /> : null}
              </Link>
            );
          })}
        </div>

        <div className="mt-8 px-3">
          <div className="rounded-xl bg-white/[0.05] p-3.5 border border-white/[0.06]">
            <div className="text-[10px] uppercase tracking-[0.16em] text-ivory/40">Storefront</div>
            <div className="text-[12px] text-ivory/75 mt-1 leading-snug">
              The customer and dealer app talks to this same API.
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-copperSoft">
              <ExternalLink size={11} /> aquanest.app
            </div>
          </div>
        </div>
      </nav>

      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-copperSoft/15 text-copperSoft flex items-center justify-center text-[11px] font-semibold">
            {user?.name?.slice(0, 2).toUpperCase() || "AR"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] text-white truncate">{user?.name || "Admin"}</div>
            <div className="text-[10px] text-ivory/40 truncate">{user?.email}</div>
          </div>
          <button
            aria-label="Sign out"
            onClick={() => {
              tokenStore.clear();
              router.push("/login");
            }}
            className="text-ivory/40 hover:text-white transition"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  return (
    <div className="lg:hidden sticky top-0 z-20 bg-ink text-ivory px-4 py-2.5 flex gap-4 overflow-x-auto">
      <div className="font-serif tracking-[0.14em] text-[13px] shrink-0 self-center">AQUANEST</div>
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`text-[12px] whitespace-nowrap self-center ${
            pathname === l.href ? "text-copperSoft" : "text-ivory/60"
          }`}
        >
          {l.label}
        </Link>
      ))}
    </div>
  );
}
