"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Send, ShieldCheck, User } from "lucide-react";
import { Navbar, NavUser } from "@/components/Navbar";
import { AmbientReelBackdrop } from "@/components/AmbientReelBackdrop";
import { ScrollReveal } from "@/components/ScrollReveal";

interface SupportMessage {
  id: string;
  senderRole: "user" | "ai" | "admin";
  senderName: string;
  body: string;
  createdAt: string;
}

interface SupportTicket {
  id: string;
  subject: string;
  status: "open" | "answered" | "resolved";
  createdAt: string;
  messages: SupportMessage[];
}

export default function SupportPage() {
  const [user, setUser] = useState<NavUser | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function loadData() {
    const meRes = await fetch("/api/auth/me");
    if (!meRes.ok) {
      router.replace("/auth");
      return;
    }
    const meData = await meRes.json();
    setUser(meData.user);

    const tktRes = await fetch("/api/support");
    if (tktRes.ok) {
      const tktData = await tktRes.json();
      setTickets(tktData.tickets || []);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function handleCreateTicket(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit ticket.");
      } else {
        setSubject("");
        setMessage("");
        setTickets((prev) => [data.ticket, ...prev]);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReply(ticketId: string) {
    const body = (replyText[ticketId] || "").trim();
    if (!body) return;
    const res = await fetch("/api/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, message: body }),
    });
    if (res.ok) {
      const data = await res.json();
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? data.ticket : t)));
      setReplyText((prev) => ({ ...prev, [ticketId]: "" }));
    }
  }

  return (
    <div className="relative min-h-screen bg-[#F7F4EE]">
      <AmbientReelBackdrop />
      <div className="relative z-10">
      <Navbar user={user} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <ScrollReveal>
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-[#1F1B18]">
            Support &amp; AI Triage Desk
          </h1>
          <p className="text-sm text-[#5E564E]">
            Get instant guidance from BGround Assistant, with direct follow-up from the founder.
          </p>
        </div>
        </ScrollReveal>

        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateTicket}
            className="lg:col-span-5 h-fit rounded-2xl border border-[#E2DBD0] bg-white p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold text-[#1F1B18]">Start a Support Thread</h2>
            {error && (
              <div className="rounded-xl bg-[#B85D3B]/10 px-3 py-2 text-xs text-[#8F3E20]">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#5E564E]">Topic / Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Exporting 4:5 carousel cutout"
                className="mt-1 w-full rounded-xl border border-[#E2DBD0] bg-[#FAF8F4] px-3 py-2 text-sm outline-none focus:border-[#A4502F]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E564E]">How can we help?</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe what you're working on or any issue..."
                className="mt-1 w-full rounded-xl border border-[#E2DBD0] bg-[#FAF8F4] px-3 py-2 text-sm outline-none focus:border-[#A4502F]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F1B18] py-2.5 text-sm font-medium text-[#F7F4EE] hover:bg-[#332D28] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Sending..." : "Send Message"}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {tickets.length === 0 ? (
              <div className="rounded-2xl border border-[#E2DBD0] bg-white p-8 text-center text-sm text-[#6B6259]">
                No support threads yet. Start one on the left anytime.
              </div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="rounded-2xl border border-[#E2DBD0] bg-white p-5">
                  <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1F1B18]">{t.subject}</h3>
                      <p className="text-[11px] text-[#6F665C]">
                        {new Date(t.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        t.status === "resolved"
                          ? "bg-[#4A6B5D]/15 text-[#345044]"
                          : t.status === "answered"
                            ? "bg-[#C68B3C]/15 text-[#8A5A19]"
                            : "bg-[#B85D3B]/15 text-[#8F3E20]"
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {t.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl p-3 text-xs leading-relaxed ${
                          m.senderRole === "admin"
                            ? "border border-[#4A6B5D]/30 bg-[#4A6B5D]/10 text-[#1F1B18]"
                            : m.senderRole === "ai"
                              ? "border border-[#E2DBD0] bg-[#FAF8F4] text-[#5E564E]"
                              : "bg-[#EFEAE0] text-[#1F1B18]"
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-1.5 font-semibold">
                          {m.senderRole === "admin" ? (
                            <ShieldCheck className="h-3.5 w-3.5 text-[#4A6B5D]" />
                          ) : m.senderRole === "ai" ? (
                            <Bot className="h-3.5 w-3.5 text-[#A4502F]" />
                          ) : (
                            <User className="h-3.5 w-3.5" />
                          )}
                          <span>{m.senderName}</span>
                        </div>
                        <p>{m.body}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <input
                      type="text"
                      value={replyText[t.id] || ""}
                      onChange={(e) =>
                        setReplyText((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      placeholder="Write a follow-up..."
                      className="flex-1 rounded-xl border border-[#E2DBD0] bg-[#FAF8F4] px-3 py-2 text-xs outline-none focus:border-[#A4502F]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleReply(t.id)}
                      className="rounded-xl bg-[#1F1B18] px-4 py-2 text-xs font-medium text-[#F7F4EE] hover:bg-[#332D28]"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
      </div>
    </div>
  );
}
