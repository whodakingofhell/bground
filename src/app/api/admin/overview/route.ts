import { NextRequest, NextResponse } from "next/server";
import { publicUserView, readDb } from "@/lib/db";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/security";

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
  });
}
