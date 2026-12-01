"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Mail, MessageSquare, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import { request, Message, dateTime } from "@/lib/api";
import { Card, PageHeader, Empty } from "@/components/ui";

export default function OutboxPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [channel, setChannel] = useState<"all" | "email" | "sms">("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await request<{ messages: Message[] }>("/admin/messages");
      setMessages(data.messages);
    } catch {
      /* layout guard */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const list = useMemo(() => {
    let out = messages;
    if (channel !== "all") out = out.filter((m) => m.channel === channel);
    if (query.trim()) {
      const q = query.toLowerCase();
      out = out.filter((m) => `${m.to_address} ${m.subject} ${m.body} ${m.provider}`.toLowerCase().includes(q));
    }
    return out;
  }, [messages, channel, query]);

  return (
    <div>
      <PageHeader
        eyebrow="Communications"
        title="Notification log"
        description="Every email and SMS we attempt to send, with provider and status. In the demo these are captured in an outbox; connect EmailJS and TextBee to send for real."
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex gap-1.5">
          {(["all", "email", "sms"] as const).map((c) => (
            <button
              key={c}
              onClick={() => setChannel(c)}
              className={`text-[11px] px-3 py-1.5 rounded-full border capitalize transition ${
                channel === c ? "bg-ink text-ivory border-ink" : "bg-surface border-line text-inksoft hover:border-copper/40"
              }`}
            >
              {c} <span className="opacity-50 ml-1">{c === "all" ? messages.length : messages.filter((m) => m.channel === c).length}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-surface border border-line rounded-lg px-3 h-9 w-full sm:w-[260px]">
            <Search size={13} className="text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search recipient or subject"
              className="flex-1 bg-transparent outline-none text-[12px]"
            />
          </div>
          <button onClick={load} className="text-[11.5px] border border-line bg-surface rounded-lg px-3 h-9 hover:bg-cream transition">
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <Card className="p-0"><Empty title="No messages yet" hint="Place an order or approve a dealer to generate the first notification." /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-line">
            {list.map((m) => (
              <div key={m.id} className="px-4 py-3.5 hover:bg-cream/30 transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-surface border border-line flex items-center justify-center shrink-0">
                      {m.channel === "email" ? <Mail size={13} className="text-copper" /> : <MessageSquare size={13} className="text-copper" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[12px] font-medium text-inksoft truncate">{m.to_address}</span>
                        <span className={`text-[9px] uppercase tracking-wide rounded-full px-1.5 py-0.5 ${m.status === "sent" || m.status === "queued" ? "bg-forestsoft text-success" : "bg-danger/10 text-danger"}`}>
                          {m.status}
                        </span>
                        <span className="text-[9px] uppercase tracking-wide text-muted">{m.provider}</span>
                      </div>
                      {m.subject ? <div className="text-[11.5px] text-ink mt-0.5">{m.subject}</div> : null}
                      <p className="text-[11px] text-muted mt-1 leading-relaxed line-clamp-2">{m.body}</p>
                    </div>
                  </div>
                  <div className="text-[9.5px] text-muted whitespace-nowrap shrink-0">{dateTime(m.created_at)}</div>
                </div>
                {m.error ? (
                  <div className="mt-2 flex items-center gap-1.5 text-[10.5px] text-danger">
                    <AlertCircle size={11} /> {m.error}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="mt-5 rounded-xl border border-line bg-surface p-4">
        <div className="flex items-center gap-2 mb-2">
          <CheckCircle2 size={13} className="text-success" />
          <div className="font-medium text-[12px]">How to send for real</div>
        </div>
        <p className="text-[11px] text-muted leading-relaxed">
          Set <code className="font-mono bg-cream px-1 rounded">EMAILJS_SERVICE_ID</code>, <code className="font-mono bg-cream px-1 rounded">EMAILJS_TEMPLATE_ID</code> and
          <code className="font-mono bg-cream px-1 rounded ml-1">EMAILJS_PUBLIC_KEY</code> for email, and <code className="font-mono bg-cream px-1 rounded">TEXTBEE_API_KEY</code> plus
          <code className="font-mono bg-cream px-1 rounded ml-1">TEXTBEE_DEVICE_ID</code> for SMS. The API falls back to the outbox when they are missing, so the demo never fails.
        </p>
      </div>
    </div>
  );
}
