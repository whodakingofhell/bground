import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { publicUserView, readDb, writeDb } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  checkDdosShield,
  getClientIp,
  signSessionToken,
  verifySameOrigin,
  verifyTwoFactorChallenge,
} from "@/lib/security";

const verifySchema = z.object({
  challengeToken: z.string().min(10),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit security code."),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const db = readDb();
  const ddos = checkDdosShield(req, Boolean(db.shieldMode), "verify-2fa");
  if (!ddos.allowed) {
    return NextResponse.json(
      { error: `Traffic shield active. Try again in ${ddos.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const ip = getClientIp(req);

  try {
    const rawBody = await req.json();
    const parsed = verifySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter a valid 6-digit code." },
        { status: 400 }
      );
    }

    const verified = verifyTwoFactorChallenge(parsed.data.challengeToken, parsed.data.code);
    if (!verified) {
      db.auditLogs.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 8)}`,
        event: "2FA_FAILED",
        actorEmail: "unknown",
        ip,
        detail: "Invalid or expired 6-digit 2FA code.",
        createdAt: new Date().toISOString(),
      });
      db.auditLogs = db.auditLogs.slice(0, 200);
      writeDb(db);
      return NextResponse.json({ error: "Wrong or expired 6-digit code. Please try again." }, { status: 401 });
    }

    const user = db.users.find((u) => u.id === verified.userId);
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    user.lastLoginAt = new Date().toISOString();
    db.auditLogs.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      event: user.role === "admin" ? "ADMIN_2FA_LOGIN" : "USER_2FA_LOGIN",
      actorEmail: user.email,
      ip,
      detail: `2FA verified and signed in (${user.role}).`,
      createdAt: new Date().toISOString(),
    });
    db.auditLogs = db.auditLogs.slice(0, 200);
    writeDb(db);

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    const res = NextResponse.json({ user: publicUserView(user) });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Unable to verify 2FA code." }, { status: 500 });
  }
}
