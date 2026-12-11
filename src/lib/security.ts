import crypto from "crypto";
import { NextRequest } from "next/server";

export const SESSION_COOKIE_NAME = "bground_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

// Used only when SESSION_SECRET is missing. It is random per server process, so
// tokens can't be forged from anything public (the old fallback hashed the
// Vercel project id). Sessions then last only as long as that process.
const processSecret = crypto.randomBytes(48).toString("hex");

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET;
  if (envSecret && envSecret.length >= 32) {
    return envSecret;
  }
  return processSecret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuffer = Buffer.from(keyHex, "hex");
    const derivedBuffer = crypto.scryptSync(password, salt, 64);
    if (keyBuffer.length !== derivedBuffer.length) return false;
    return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
  } catch {
    return false;
  }
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: "admin" | "user";
  name: string;
  iat: number;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, "iat" | "exp">): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: SessionPayload = {
    ...payload,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(encoded)
      .digest("base64url");
    const sigBuf = Buffer.from(sig, "utf8");
    const expBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

// In-memory sliding-window rate limiter
const rateLimitStore = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests = 10,
  windowMs = 60_000
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const timestamps = (rateLimitStore.get(key) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateLimitStore.set(key, timestamps);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }
  timestamps.push(now);
  rateLimitStore.set(key, timestamps);
  return { allowed: true, remaining: maxRequests - timestamps.length, retryAfterSeconds: 0 };
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

export function verifySameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin) return true; // Same-origin non-CORS requests or server calls
  if (!host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export function sanitizeText(value: string, maxLength = 500): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLength);
}

export interface TwoFactorChallengePayload {
  userId: string;
  email: string;
  role: "admin" | "user";
  name: string;
  codeHash: string;
  exp: number;
}

export function generateTwoFactorCode(): string {
  const num = crypto.randomInt(100000, 999999);
  return String(num);
}

export function hashTwoFactorCode(code: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(`2fa::${code.trim()}`)
    .digest("hex");
}

export function signTwoFactorChallenge(payload: Omit<TwoFactorChallengePayload, "exp">): string {
  const fullPayload: TwoFactorChallengePayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + 300, // 5 minutes
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`2fa-token::${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyTwoFactorChallenge(
  token: string | undefined | null,
  code: string
): TwoFactorChallengePayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(`2fa-token::${encoded}`)
      .digest("base64url");
    const sigBuf = Buffer.from(sig, "utf8");
    const expBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as TwoFactorChallengePayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    const submittedHash = hashTwoFactorCode(code);
    const a = Buffer.from(submittedHash, "hex");
    const b = Buffer.from(decoded.codeHash, "hex");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function checkDdosShield(
  req: NextRequest,
  shieldMode: boolean,
  bucket = "global"
): { allowed: boolean; retryAfterSeconds: number } {
  const ip = getClientIp(req);
  const maxPerMin = shieldMode ? 12 : 60;
  const perIp = checkRateLimit(`ddos:${bucket}:${ip}`, maxPerMin, 60_000);
  if (!perIp.allowed) {
    return { allowed: false, retryAfterSeconds: perIp.retryAfterSeconds };
  }
  const globalMax = shieldMode ? 120 : 600;
  const globalCheck = checkRateLimit(`ddos:global:${bucket}`, globalMax, 60_000);
  return {
    allowed: globalCheck.allowed,
    retryAfterSeconds: globalCheck.retryAfterSeconds,
  };
}
