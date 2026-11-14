import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { publicUserView, readDb, writeDb } from "@/lib/db";
import { SESSION_COOKIE_NAME, getClientIp, verifySameOrigin, verifySessionToken } from "@/lib/security";

export async function GET(req: NextRequest) {
  const session = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const db = readDb();
  const users = db.users.map(publicUserView);
  const stats = {
    totalUsers: users.filter((u) => u.role === "user").length,
    proWaitlistCount: users.filter((u) => u.role === "user" && u.planInterest === "pro_waitlist").length,
    openTickets: db.tickets.filter((t) => t.status === "open").length,
    totalTickets: db.tickets.length,
  };

  return NextResponse.json({
    stats,
    users,
    tickets: db.tickets,
    auditLogs: db.auditLogs.slice(0, 50),
    shieldMode: Boolean(db.shieldMode),
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const session = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as { shieldMode?: boolean };
  const db = readDb();
  db.shieldMode = typeof body.shieldMode === "boolean" ? body.shieldMode : !db.shieldMode;
  db.auditLogs.unshift({
    id: `aud_${crypto.randomUUID().slice(0, 8)}`,
    event: db.shieldMode ? "DDOS_SHIELD_ENABLED" : "DDOS_SHIELD_DISABLED",
    actorEmail: session.email,
    ip: getClientIp(req),
    detail: db.shieldMode
      ? "Under-Attack Shield Mode activated by Founder/Admin."
      : "Under-Attack Shield Mode returned to standard protection.",
    createdAt: new Date().toISOString(),
  });
  db.auditLogs = db.auditLogs.slice(0, 200);
  writeDb(db);

  return NextResponse.json({ shieldMode: Boolean(db.shieldMode) });
}
