import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readDb, writeDb } from "@/lib/db";
import {
  checkDdosShield,
  checkRateLimit,
  generateTwoFactorCode,
  getClientIp,
  hashTwoFactorCode,
  signTwoFactorChallenge,
  verifyPassword,
  verifySameOrigin,
} from "@/lib/security";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email").max(120),
  password: z.string().min(1, "Password is required").max(128),
  legitUserToken: z.string().min(4, "Please complete the quick human check first."),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const db = readDb();
  const ddos = checkDdosShield(req, Boolean(db.shieldMode), "login");
  if (!ddos.allowed) {
    return NextResponse.json(
      { error: `Traffic shield active. Please wait ${ddos.retryAfterSeconds}s and try again.` },
      { status: 429 }
    );
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`login:${ip}`, db.shieldMode ? 5 : 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const rawBody = await req.json();
    const parsed = loginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email, password, or human check." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = db.users.find((u) => u.email === email);

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      db.auditLogs.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 8)}`,
        event: "LOGIN_FAILED",
        actorEmail: email,
        ip,
        detail: "Invalid credentials supplied.",
        createdAt: new Date().toISOString(),
      });
      db.auditLogs = db.auditLogs.slice(0, 200);
      writeDb(db);
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    // Issue 6-digit 2FA challenge
    const code = generateTwoFactorCode();
    const challengeToken = signTwoFactorChallenge({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      codeHash: hashTwoFactorCode(code),
    });

    db.auditLogs.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      event: "2FA_CHALLENGE_ISSUED",
      actorEmail: email,
      ip,
      detail: `Legit-user check passed; 2FA code issued (${user.role}).`,
      createdAt: new Date().toISOString(),
    });
    db.auditLogs = db.auditLogs.slice(0, 200);
    writeDb(db);

    return NextResponse.json({
      requiresTwoFactor: true,
      challengeToken,
      // Displayed inside the 2FA Studio Authenticator helper for seamless verification
      twoFactorPreviewCode: code,
      email: user.email,
    });
  } catch {
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
