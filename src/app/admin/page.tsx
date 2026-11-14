"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, ShieldCheck, Users, MessageSquare, Shield, Lock, Activity } from "lucide-react";
import { Navbar, NavUser } from "@/components/Navbar";
import { ScrollReveal } from "@/components/ScrollReveal";
import { AmbientReelBackdrop } from "@/components/AmbientReelBackdrop";

function AnimatedCounter({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let start = 0;
    const target = Math.max(0, value);
    if (target === 0) {
      setDisplay(0);
      return;
    }
    const duration = 600;
    const stepMs = 20;
    const steps = Math.max(1, Math.floor(duration / stepMs));
    const inc = target / steps;
    const timer = setInterval(() => {
      start += inc;
      if (start >= target) {
        setDisplay(target);
        clearInterval(timer);
      } else {
        setDisplay(Math.floor(start));
      }
    }, stepMs);
    return () => clearInterval(timer);
  }, [value]);

  return <span>{display}</span>;
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  contactNumber: string;
  billingAddress: {
    street: string;
    city: string;
    postalCode: string;
    country: string;
  };
  planInterest: "free" | "pro_waitlist";
  role: "admin" | "user";
  createdAt: string;
}

interface AdminTicket {
  id: string;
  userName: string;
  userEmail: string;
  subject: string;
  status: "open" | "answered" | "resolved";
  createdAt: string;
  messages: {
    id: string;
    senderRole: "user" | "ai" | "admin";
    senderName: string;
    body: string;
    createdAt: string;
  }[];
}

interface AuditLog {
  id: string;
  event: string;
  actorEmail: string;
  ip: string;
  detail: string;
  createdAt: string;
}

export default function AdminPage() {
  const [user, setUser] = useState<NavUser | null>(null);
  const [stats, setStats] = useState({
    totalUsers: 0,
    proWaitlistCount: 0,
    openTickets: 0,
    totalTickets: 0,
  });
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [shieldMode, setShieldMode] = useState(false);
  const [togglingShield, setTogglingShield] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  async function loadAdminData() {
    const meRes = await fetch("/api/auth/me");
    if (!meRes.ok) {
      router.replace("/auth");
      return;
    }
    const meData = await meRes.json();
    if (meData.user?.role !== "admin") {
      router.replace("/studio");
      return;
    }
    setUser(meData.user);

    const ovRes = await fetch("/api/admin/overview");
    if (ovRes.ok) {
      const data = await ovRes.json();
      setStats(data.stats);
      setUsers(data.users || []);
      setTickets(data.tickets || []);
      setAuditLogs(data.auditLogs || []);
      setShieldMode(Boolean(data.shieldMode));
    }
    setLoading(false);
  }

  async function toggleDdosShield() {
    setTogglingShield(true);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shieldMode: !shieldMode }),
      });
      if (res.ok) {
        const data = await res.json();
        setShieldMode(Boolean(data.shieldMode));
      }
    } finally {
      setTogglingShield(false);
    }
  }

  useEffect(() => {
    void loadAdminData();
  }, []);

  async function sendAdminReply(ticketId: string, status: "answered" | "resolved") {
    const msg = (replyDrafts[ticketId] || "").trim() || "Marked resolved by Founder / Admin.";
    const res = await fetch("/api/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, message: msg, status }),
    });
    if (res.ok) {
      const data = await res.json();
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? data.ticket : t)));
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: "" }));
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F4EE] flex items-center justify-center text-sm text-[#5E564E]">
        Loading founder admin console...
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#F7F4EE]">
      <AmbientReelBackdrop />
      <div className="relative z-10">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        <ScrollReveal>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4A6B5D]/15 px-3 py-1 text-xs font-medium text-[#345044]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#4A6B5D]" />
              <ShieldCheck className="h-3.5 w-3.5" />
              Founder &amp; Developer Console · Live
            </span>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1F1B18]">
              BGround Operations &amp; Audience Readiness
            </h1>
          </div>
        </div>
        </ScrollReveal>

        {/* Animated Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ScrollReveal delayMs={0}>
            <div className="bground-card rounded-2xl border border-[#E2DBD0] bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#8C8277]">Registered Creators</p>
                <Users className="h-4 w-4 text-[#B85D3B]" />
              </div>
              <p className="mt-2 text-3xl font-semibold text-[#1F1B18]">
                <AnimatedCounter value={stats.totalUsers} />
              </p>
            </div>
          </ScrollReveal>
          <ScrollReveal delayMs={70}>
            <div className="bground-card rounded-2xl border border-[#E2DBD0] bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#8C8277]">Pro Subscription Waitlist</p>
                <Activity className="h-4 w-4 text-[#B85D3B]" />
              </div>
              <p className="mt-2 text-3xl font-semibold text-[#B85D3B]">
                <AnimatedCounter value={stats.proWaitlistCount} />
              </p>
            </div>
          </ScrollReveal>
          <ScrollReveal delayMs={140}>
            <div className="bground-card rounded-2xl border border-[#E2DBD0] bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#8C8277]">Open Support Threads</p>
                <MessageSquare className="h-4 w-4 text-[#1F1B18]" />
              </div>
              <p className="mt-2 text-3xl font-semibold text-[#1F1B18]">
                <AnimatedCounter value={stats.openTickets} />
              </p>
            </div>
          </ScrollReveal>
          <ScrollReveal delayMs={210}>
            <div className="bground-card rounded-2xl border border-[#E2DBD0] bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#8C8277]">Total Security Events</p>
                <ShieldCheck className="h-4 w-4 text-[#4A6B5D]" />
              </div>
              <p className="mt-2 text-3xl font-semibold text-[#4A6B5D]">
                <AnimatedCounter value={auditLogs.length} />
              </p>
            </div>
          </ScrollReveal>
        </div>

        {/* Security, 2FA, Malware Guard & DDoS Backup Plan */}
        <ScrollReveal delayMs={120}>
          <section className="bground-card rounded-2xl border border-[#E2DBD0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A6B5D]/15 text-[#4A6B5D]">
                  <Shield className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[#1F1B18]">
                    Security Shield, Malware Guard &amp; DDoS Backup Plan
                  </h2>
                  <p className="text-xs text-[#5E564E]">
                    2FA login verification, binary magic-byte file scanning, and traffic flood protection.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={togglingShield}
                onClick={toggleDdosShield}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-300 ${
                  shieldMode
                    ? "bg-[#B85D3B] text-white shadow-sm hover:bg-[#9E4C2E]"
                    : "border border-[#E2DBD0] bg-[#FAF8F4] text-[#1F1B18] hover:border-[#B85D3B]"
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                {shieldMode ? "Under-Attack Shield: ON (Strict)" : "Enable Under-Attack Shield"}
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5">
                <p className="font-semibold text-[#1F1B18]">1. 2FA + Human Gate</p>
                <p className="mt-1 text-[#5E564E]">
                  Every sign-in requires the interactive human slider plus a 6-digit 2FA security code.
                </p>
              </div>
              <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5">
                <p className="font-semibold text-[#1F1B18]">2. Malware &amp; File Guard</p>
                <p className="mt-1 text-[#5E564E]">
                  Scans real binary bytes of uploaded photos/videos and blocks spoofed scripts, SVGs, or executables.
                </p>
              </div>
              <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5">
                <p className="font-semibold text-[#1F1B18]">3. DDoS Backup &amp; Failover</p>
                <p className="mt-1 text-[#5E564E]">
                  Local-first Studio keeps working offline during API spikes; pair with Cloudflare Under-Attack Mode &amp; Vercel Edge Challenge.
                </p>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* Users Table */}
        <section className="rounded-2xl border border-[#E2DBD0] bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-[#B85D3B]" />
            <h2 className="text-sm font-semibold text-[#1F1B18]">
              Signed-Up Audience &amp; Billing Directory
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFEAE0] text-[#8C8277]">
                  <th className="py-2.5 pr-4 font-medium">Name</th>
                  <th className="py-2.5 pr-4 font-medium">Email</th>
                  <th className="py-2.5 pr-4 font-medium">Contact</th>
                  <th className="py-2.5 pr-4 font-medium">Billing Address</th>
                  <th className="py-2.5 pr-4 font-medium">Plan</th>
                  <th className="py-2.5 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4 font-medium text-[#1F1B18]">
                      {u.name} {u.role === "admin" ? "(Admin)" : ""}
                    </td>
                    <td className="py-3 pr-4 text-[#5E564E]">{u.email}</td>
                    <td className="py-3 pr-4 text-[#5E564E]">{u.contactNumber}</td>
                    <td className="py-3 pr-4 text-[#5E564E]">
                      {u.billingAddress.street}, {u.billingAddress.city} {u.billingAddress.postalCode},{" "}
                      {u.billingAddress.country}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          u.planInterest === "pro_waitlist"
                            ? "bg-[#B85D3B]/15 text-[#8F3E20]"
                            : "bg-[#EFEAE0] text-[#5E564E]"
                        }`}
                      >
                        {u.planInterest === "pro_waitlist" ? "Pro Waitlist" : "Free"}
                      </span>
                    </td>
                    <td className="py-3 text-[#8C8277]">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Support Inbox + Audit Logs */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-7 rounded-2xl border border-[#E2DBD0] bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#B85D3B]" />
              <h2 className="text-sm font-semibold text-[#1F1B18]">User Support Inbox</h2>
            </div>

            {tickets.length === 0 ? (
              <p className="text-xs text-[#6B6259]">No user support tickets yet.</p>
            ) : (
              <div className="space-y-4">
                {tickets.map((t) => (
                  <div key={t.id} className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-[#1F1B18]">{t.subject}</p>
                        <p className="text-[11px] text-[#6B6259]">
                          {t.userName} ({t.userEmail})
                        </p>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5E564E]">
                        {t.status}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2">
                      {t.messages.map((m) => (
                        <div key={m.id} className="rounded-lg bg-white p-2.5 text-xs">
                          <span className="font-semibold text-[#1F1B18]">{m.senderName}: </span>
                          <span className="text-[#5E564E]">{m.body}</span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={replyDrafts[t.id] || ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="Reply as Founder / Admin..."
                        className="flex-1 rounded-lg border border-[#E2DBD0] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#B85D3B]"
                      />
                      <button
                        type="button"
                        onClick={() => void sendAdminReply(t.id, "answered")}
                        className="rounded-lg bg-[#1F1B18] px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => void sendAdminReply(t.id, "resolved")}
                        className="rounded-lg bg-[#4A6B5D] px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 rounded-2xl border border-[#E2DBD0] bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#4A6B5D]" />
              <h2 className="text-sm font-semibold text-[#1F1B18]">Security Audit Trail</h2>
            </div>
            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] px-3 py-2 text-[11px]"
                >
                  <div className="flex items-center justify-between font-semibold text-[#1F1B18]">
                    <span>{log.event}</span>
                    <span className="font-normal text-[#8C8277]">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#5E564E]">{log.detail}</p>
                  <p className="mt-0.5 text-[10px] text-[#8C8277]">
                    {log.actorEmail} · {log.ip}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      </div>
    </div>
  );
}
