"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Bot, Send, Sparkles, X } from "lucide-react";

interface ChatMsg {
  id: string;
  role: "ai" | "user";
  text: string;
}

const QUICK_PROMPTS = [
  "How do I remove a background?",
  "Tips for Marketplace 1:1 photos",
  "How to make a 1–30s Reel",
  "Can I edit after exporting?",
];

function getAiGuidance(question: string): string {
  const q = question.toLowerCase();

  if (q.includes("remove") || q.includes("background") || q.includes("upload") || q.includes("cutout")) {
    return "To remove a background with 0 AI credits: 1) Go to Studio → Photo Background Studio. 2) Drop a PNG, JPG, or WEBP in Step 01 Upload (or click Load Studio Sample). 3) Wait a few seconds for local browser processing. 4) Pick a backdrop (Transparent, Warm Alabaster, Espresso, etc.) and adjust Feather, Padding, and Shadow in Step 02.";
  }
  if (q.includes("marketplace") || q.includes("carousel") || q.includes("tip") || q.includes("trick") || q.includes("1:1") || q.includes("4:5")) {
    return "Pro Tips for Marketplaces & Carousels: Use Warm Alabaster or Linen Stone with 10–14% Padding and 30–40% Shadow for clean, high-converting product shots. Choose 1:1 (1080×1080) for Shopify/Etsy/Amazon, or 4:5 (1080×1350) for Instagram & LinkedIn carousels.";
  }
  if (q.includes("reel") || q.includes("video") || q.includes("30") || q.includes("transition") || q.includes("canva")) {
    return "For 1–30s Social Reels: Open Studio → 1–30s Reel Editor. Upload an MP4/WEBM/MOV clip (or load the sample unboxing reel), trim between 1 and 30 seconds, pick a Canva-style transition (Smooth Crossfade, Editorial Zoom, Warm Slide, Curtain Reveal) and color grade, add your headline/badge, then click Export Reel (.webm).";
  }
  if (q.includes("edit") || q.includes("save") || q.includes("export") || q.includes("after") || q.includes("download")) {
    return "Important Export Tip: When you export a PNG from Step 03, the image is flattened with your backdrop, shadow, and badge—so that downloaded file cannot be re-edited later. Always keep your original unedited photo handy if you want to try a different backdrop or size!";
  }
  if (q.includes("dark") || q.includes("theme") || q.includes("light")) {
    return "You can switch between the Warm Alabaster light theme and Cozy Espresso dark theme anytime using the Sun/Moon button in the top navigation bar.";
  }
  if (q.includes("human") || q.includes("admin") || q.includes("support") || q.includes("billing") || q.includes("account")) {
    return "Need hands-on help from the founder/team? Visit the Support page (/support) to open a direct thread—our admin and team reply there personally.";
  }
  return "I'm BGround AI! Ask me how to remove backgrounds, which export size to pick (1:1, 4:5, 9:16), how to add 1–30s reel transitions, or tips for clean product lighting. For account or billing issues, you can also open a ticket on the Support page.";
}

export function AiAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "ai",
      text: "Hi! I'm BGround AI. Ask me how to navigate the studio, remove backgrounds, or create 1–30s reels.",
    },
  ]);

  function sendQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: ChatMsg = { id: `u_${Date.now()}`, role: "user", text: trimmed };
    const aiMsg: ChatMsg = {
      id: `a_${Date.now() + 1}`,
      role: "ai",
      text: getAiGuidance(trimmed),
    };
    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput("");
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendQuestion(input);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="flex w-[340px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#E2DBD0] bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-[#EFEAE0] bg-[#FAF8F4] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#B85D3B] text-white">
                <Bot className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#1F1B18]">BGround AI Guide</p>
                <p className="text-[10px] text-[#6B6259]">Navigation, tips &amp; workflow help</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI assistant"
              className="rounded-lg p-1 text-[#6B6259] hover:bg-[#EFEAE0] hover:text-[#1F1B18]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-72 space-y-2.5 overflow-y-auto p-3.5 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-3 py-2 leading-relaxed ${
                  m.role === "user"
                    ? "ml-6 bg-[#B85D3B] text-white"
                    : "mr-4 border border-[#EFEAE0] bg-[#FAF8F4] text-[#1F1B18]"
                }`}
              >
                {m.text}
              </div>
            ))}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendQuestion(qp)}
                  className="rounded-full border border-[#E2DBD0] bg-white px-2.5 py-1 text-[10px] font-medium text-[#5E564E] transition hover:border-[#B85D3B] hover:text-[#1F1B18]"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-[#EFEAE0] p-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask how to use BGround..."
              className="flex-1 rounded-xl border border-[#E2DBD0] bg-[#FAF8F4] px-3 py-1.5 text-xs text-[#1F1B18] outline-none focus:border-[#B85D3B]"
            />
            <button
              type="submit"
              aria-label="Send question"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B85D3B] text-white hover:bg-[#9E4C2E]"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="border-t border-[#EFEAE0] bg-[#FAF8F4] px-3 py-1.5 text-center text-[10px] text-[#6B6259]">
            Need human help?{" "}
            <Link href="/support" className="font-semibold text-[#B85D3B] underline">
              Message Support Team
            </Link>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#B85D3B] px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-[#9E4C2E]"
        >
          <Sparkles className="h-4 w-4" />
          <span>Ask BGround AI</span>
        </button>
      )}
    </div>
  );
}
