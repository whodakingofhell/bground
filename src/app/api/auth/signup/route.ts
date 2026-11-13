import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { publicUserView, readDb, writeDb } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  checkRateLimit,
  getClientIp,
  hashPassword,
  sanitizeText,
  signSessionToken,
  verifySameOrigin,
} from "@/lib/security";

const signupSchema = z.object({
  name: z.string().min(2, "Full name is required").max(80),
  email: z.string().email("Enter a valid email address").max(120),
  contactNumber: z.string().min(6, "Valid contact number is required").max(32),
  billingAddress: z.object({
    street: z.string().min(3, "Street address is required").max(140),
    city: z.string().min(2, "City is required").max(80),
    postalCode: z.string().min(2, "Postal code is required").max(24),
    country: z.string().min(2, "Country is required").max(80),
  }),
  planInterest: z.enum(["free", "pro_waitlist"]).default("free"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Include at least one uppercase letter")
    .regex(/[a-z]/, "Include at least one lowercase letter")
    .regex(/[0-9]/, "Include at least one number"),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`signup:${ip}`, 8, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many signup attempts. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const rawBody = await req.json();
    const parsed = signupSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration fields." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const db = readDb();

    if (db.users.some((u) => u.email === email)) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const newUser = {
      id: `usr_${crypto.randomUUID().slice(0, 12)}`,
      name: sanitizeText(parsed.data.name, 80),
      email,
      contactNumber: sanitizeText(parsed.data.contactNumber, 32),
      billingAddress: {
        street: sanitizeText(parsed.data.billingAddress.street, 140),
        city: sanitizeText(parsed.data.billingAddress.city, 80),
        postalCode: sanitizeText(parsed.data.billingAddress.postalCode, 24),
        country: sanitizeText(parsed.data.billingAddress.country, 80),
      },
      planInterest: parsed.data.planInterest,
      role: "user" as const,
      passwordHash: hashPassword(parsed.data.password),
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    db.auditLogs.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      event: "USER_SIGNUP",
      actorEmail: email,
      ip,
      detail: `Registered (${newUser.planInterest}) from ${newUser.billingAddress.country}.`,
      createdAt: new Date().toISOString(),
    });
    db.auditLogs = db.auditLogs.slice(0, 200);
    writeDb(db);

    const token = signSessionToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      name: newUser.name,
    });

    const res = NextResponse.json({ user: publicUserView(newUser) }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Unable to complete registration." }, { status: 500 });
  }
}
