import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readDb, writeDb } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  checkRateLimit,
  getClientIp,
  sanitizeText,
  verifySameOrigin,
  verifySessionToken,
} from "@/lib/security";

const createTicketSchema = z.object({
  subject: z.string().min(3, "Subject is too short").max(120),
  message: z.string().min(3, "Message is too short").max(1500),
});

const replyTicketSchema = z.object({
  ticketId: z.string().min(3).max(64),
  message: z.string().min(1, "Reply cannot be empty").max(1500),
  status: z.enum(["open", "answered", "resolved"]).optional(),
});

function generateAiAssistantReply(subject: string, message: string): string {
  const text = `${subject} ${message}`.toLowerCase();
  if (text.includes("background") || text.includes("remove") || text.includes("transparent")) {
    return "BGround Assistant: Our background remover runs locally inside your browser using WebAssembly—so it uses 0 AI credits and never uploads your raw photos to third-party servers. If edges look soft, try adjusting the Contact Shadow and Studio Backdrop in the Photo Studio tab. I've also flagged this thread for our founder/admin if you need hands-on help.";
  }
  if (text.includes("video") || text.includes("reel") || text.includes("30") || text.includes("transition")) {
    return "BGround Assistant: In the 1–30s Reel Studio, you can trim clips up to 30 seconds, apply Canva-style transitions (Crossfade, Editorial Zoom, Warm Slide, Curtain Reveal), and export directly as a 9:16 social reel. Our admin can also review custom export requests here.";
  }
  if (text.includes("billing") || text.includes("subscription") || text.includes("price") || text.includes("plan")) {
    return "BGround Assistant: BGround is currently free while we gather creator feedback. Your signup and billing address help us plan upcoming Pro features (batch exports & team workspaces). Our admin will follow up directly on this ticket if you have account-specific questions.";
  }
  return "BGround Assistant: Thanks for reaching out! I've logged your request and notified the BGround founder/admin, who manages support personally. Feel free to add any extra details or screenshots below.";
}

export async function GET(req: NextRequest) {
  const session = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const db = readDb();
  const tickets =
    session.role === "admin"
      ? db.tickets
      : db.tickets.filter((t) => t.userId === session.userId);

  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const session = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`support:${session.userId}:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid support request." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const subject = sanitizeText(parsed.data.subject, 120);
    const userMessage = sanitizeText(parsed.data.message, 1500);
    const aiReply = generateAiAssistantReply(subject, userMessage);

    const ticket = {
      id: `tkt_${crypto.randomUUID().slice(0, 10)}`,
      userId: session.userId,
      userEmail: session.email,
      userName: session.name,
      subject,
      status: "open" as const,
      createdAt: now,
      updatedAt: now,
      messages: [
        {
          id: `msg_${crypto.randomUUID().slice(0, 8)}`,
          senderRole: "user" as const,
          senderName: session.name,
          body: userMessage,
          createdAt: now,
        },
        {
          id: `msg_${crypto.randomUUID().slice(0, 8)}`,
          senderRole: "ai" as const,
          senderName: "BGround Assistant",
          body: aiReply,
          createdAt: now,
        },
      ],
    };

    const db = readDb();
    db.tickets.unshift(ticket);
    writeDb(db);

    return NextResponse.json({ ticket }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit support ticket." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const session = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = replyTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reply." },
        { status: 400 }
      );
    }

    const db = readDb();
    const ticket = db.tickets.find((t) => t.id === parsed.data.ticketId);
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }
    if (session.role !== "admin" && ticket.userId !== session.userId) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const now = new Date().toISOString();
    ticket.messages.push({
      id: `msg_${crypto.randomUUID().slice(0, 8)}`,
      senderRole: session.role === "admin" ? "admin" : "user",
      senderName: session.role === "admin" ? "Founder / Admin" : session.name,
      body: sanitizeText(parsed.data.message, 1500),
      createdAt: now,
    });

    if (session.role === "admin" && parsed.data.status) {
      ticket.status = parsed.data.status;
    } else if (session.role === "admin") {
      ticket.status = "answered";
    } else {
      ticket.status = "open";
    }
    ticket.updatedAt = now;
    writeDb(db);

    return NextResponse.json({ ticket });
  } catch {
    return NextResponse.json({ error: "Failed to update ticket." }, { status: 500 });
  }
}
