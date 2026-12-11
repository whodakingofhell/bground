import crypto from "crypto";
import fs from "fs";
import path from "path";
import { hashPassword } from "./security";

export interface BillingAddress {
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  contactNumber: string;
  billingAddress: BillingAddress;
  planInterest: "free" | "pro_waitlist";
  role: "admin" | "user";
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface SupportMessage {
  id: string;
  senderRole: "user" | "ai" | "admin";
  senderName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  subject: string;
  status: "open" | "answered" | "resolved";
  createdAt: string;
  updatedAt: string;
  messages: SupportMessage[];
}

export interface AuditLogEntry {
  id: string;
  event: string;
  actorEmail: string;
  ip: string;
  detail: string;
  createdAt: string;
}

interface DatabaseSchema {
  users: UserRecord[];
  tickets: SupportTicket[];
  auditLogs: AuditLogEntry[];
  shieldMode?: boolean;
}

function getDbFilePath(): string {
  if (process.env.VERCEL) {
    return "/tmp/bground-store.json";
  }
  const dataDir = path.join(process.cwd(), ".bground-data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, "store.json");
}

function seedAdminIfMissing(db: DatabaseSchema): boolean {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@bground.studio").toLowerCase().trim();
  // No built-in default password: the old one is public in this repo. Without a
  // strong ADMIN_PASSWORD there is simply no admin account to sign in to.
  const adminPassword = process.env.ADMIN_PASSWORD || "";
  if (adminPassword.length < 12) return false;
  const existingAdmin = db.users.find((u) => u.role === "admin" || u.email === adminEmail);
  if (existingAdmin) return false;

  db.users.push({
    id: "usr_admin_founder",
    name: "BGround Founder & Admin",
    email: adminEmail,
    contactNumber: "+1 (000) 000-0000",
    billingAddress: {
      street: "Studio HQ",
      city: "Manila",
      postalCode: "1000",
      country: "Philippines",
    },
    planInterest: "pro_waitlist",
    role: "admin",
    passwordHash: hashPassword(adminPassword),
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  });

  db.auditLogs.unshift({
    id: `aud_${crypto.randomUUID().slice(0, 8)}`,
    event: "SYSTEM_BOOTSTRAP",
    actorEmail: adminEmail,
    ip: "127.0.0.1",
    detail: "Initialized BGround admin account and security store.",
    createdAt: new Date().toISOString(),
  });
  return true;
}

export function readDb(): DatabaseSchema {
  const filePath = getDbFilePath();
  let db: DatabaseSchema = { users: [], tickets: [], auditLogs: [] };

  if (fs.existsSync(filePath)) {
    try {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      db = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        shieldMode: Boolean(parsed.shieldMode),
      };
    } catch {
      db = { users: [], tickets: [], auditLogs: [] };
    }
  }

  if (seedAdminIfMissing(db)) {
    writeDb(db);
  }
  return db;
}

export function writeDb(db: DatabaseSchema): void {
  const filePath = getDbFilePath();
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
}

export function recordAuditLog(
  event: string,
  actorEmail: string,
  ip: string,
  detail: string
): void {
  const db = readDb();
  db.auditLogs.unshift({
    id: `aud_${crypto.randomUUID().slice(0, 8)}`,
    event,
    actorEmail,
    ip,
    detail,
    createdAt: new Date().toISOString(),
  });
  db.auditLogs = db.auditLogs.slice(0, 200);
  writeDb(db);
}

export function publicUserView(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    contactNumber: user.contactNumber,
    billingAddress: user.billingAddress,
    planInterest: user.planInterest,
    role: user.role,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}
