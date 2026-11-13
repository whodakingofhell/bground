import { NextRequest, NextResponse } from "next/server";
import { publicUserView, readDb } from "@/lib/db";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/security";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === session.userId);
  if (user) {
    return NextResponse.json({ user: publicUserView(user) });
  }

  // Fallback to cryptographically verified session claims across serverless instances
  return NextResponse.json({
    user: {
      id: session.userId,
      name: session.name,
      email: session.email,
      role: session.role,
      planInterest: session.role === "admin" ? "pro_waitlist" : "free",
    },
  });
}
