"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar, MobileNav } from "@/components/Sidebar";
import { tokenStore } from "@/lib/api";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = tokenStore.get();
    const user = tokenStore.user();
    if (!token || !user || user.role !== "admin") {
      router.replace("/login");
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory">
        <div className="w-6 h-6 rounded-full border-2 border-copper border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-ivory">
      <Sidebar />
      <div className="flex-1 min-w-0">
        <MobileNav />
        <main className="px-5 sm:px-8 py-6 sm:py-8 max-w-[1280px] mx-auto">{children}</main>
      </div>
    </div>
  );
}
