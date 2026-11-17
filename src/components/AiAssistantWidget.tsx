"use client";

import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Send, Sparkles, X } from "lucide-react";

interface ChatMsg {
  id: string;
  role: "ai" | "user";
  text: string;
}

const QUICK_PROMPTS = [
  "How do I remove a background?",
  "How do I make a square store photo?",
  "How do I make a short video?",
  "Can I change my photo after saving?",
];

function playStudioSound(kind: "chip" | "send") {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";

    const now = ctx.currentTime;
    if (kind === "chip") {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.11);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }
  } catch {
    // Ignore audio errors if browser blocks autoplay audio
  }
}

function getAiGuidance(question: string): string {
  const q = question.toLowerCase();

  if (q.includes("remove") || q.includes("background") || q.includes("upload") || q.includes("cutout")) {
    return "Super easy! Drop your photo in Step 1, wait a few seconds, and the messy background disappears like magic. Then pick a clean new color in Step 2 and save it!";
  }
  if (q.includes("square") || q.includes("marketplace") || q.includes("store") || q.includes("tip") || q.includes("1:1") || q.includes("4:5")) {
    return "Pick the 1:1 Square button for online shops, or 4:5 Tall for social posts. Adding a soft light background and a little shadow makes your item look like it was taken in a real photo studio!";
  }
  if (q.includes("reel") || q.includes("video") || q.includes("short") || q.includes("30") || q.includes("transition")) {
    return "Click '1–30s Reel Editor' at the top of the Studio! Pick a video, slide to choose the best part, add a fun fade or zoom effect, and save your video.";
  }
  if (q.includes("edit") || q.includes("save") || q.includes("export") || q.includes("after") || q.includes("change") || q.includes("download")) {
    return "Once you save your finished picture, that saved file is locked so you can't undo it. Always keep your first original photo safe in case you want to try a different color later!";
  }
  if (q.includes("dark") || q.includes("theme") || q.includes("light")) {
    return "Tap the little Sun or Moon button at the very top of the page anytime to switch between bright cozy light mode and gentle dark mode!";
  }
  if (q.includes("human") || q.includes("admin") || q.includes("support") || q.includes("help") || q.includes("account")) {
    return "Want to talk to a real person? Click 'Message Support Team' right below and our team will reply to you!";
  }
  return "I'm here to help! Ask me how to erase a photo background, make a square shop picture, or create a short video—no tricky tech words needed.";
}

export function AiAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [justPrefilled, setJustPrefilled] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "ai",
      text: "Hi there! Tap any question below to put it in the box, edit it if you want, and hit Send.",
    },
  ]);

  function handleSelectPrompt(promptText: string) {
    playStudioSound("chip");
    setInput(promptText);
    setJustPrefilled(true);
    setTimeout(() => setJustPrefilled(false), 600);
    inputRef.current?.focus();
  }

  function sendQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    playStudioSound("send");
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
    <div
      className="fixed bottom-4 right-4 z-50 max-w-[calc(100vw-2rem)]"
      style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
    >
      {open ? (
        <div className="bground-modal-in flex w-[340px] max-w-[calc(100vw-2rem)] max-h-[75dvh] flex-col overflow-hidden rounded-2xl border border-[#E2DBD0] bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-[#EFEAE0] bg-[#FAF8F4] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#B85D3B] text-white">
                <Bot className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#1F1B18]">BGround Helper</p>
                <p className="text-[10px] text-[#6B6259]">Simple, friendly studio answers</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI assistant"
              className="rounded-lg p-1 text-[#6B6259] transition hover:bg-[#EFEAE0] hover:text-[#1F1B18]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-72 space-y-2.5 overflow-y-auto p-3.5 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`bground-page-enter rounded-xl px-3 py-2 leading-relaxed ${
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
                  onClick={() => handleSelectPrompt(qp)}
                  className="rounded-full border border-[#E2DBD0] bg-white px-2.5 py-1 text-[10px] font-medium text-[#5E564E] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B85D3B] hover:bg-[#FAF8F4] hover:text-[#1F1B18] active:scale-95"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-[#EFEAE0] p-2.5">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tap a question above or type here..."
              className={`flex-1 rounded-xl border px-3 py-1.5 text-xs text-[#1F1B18] outline-none transition-all duration-300 ${
                justPrefilled
                  ? "scale-[1.02] border-[#B85D3B] bg-[#B85D3B]/10 ring-2 ring-[#B85D3B]/30"
                  : "border-[#E2DBD0] bg-[#FAF8F4] focus:border-[#B85D3B]"
              }`}
            />
            <button
              type="submit"
              aria-label="Send question"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B85D3B] text-white transition-transform duration-200 hover:scale-105 hover:bg-[#9E4C2E] active:scale-95"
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
          className="inline-flex items-center gap-2 rounded-full bg-[#1F1B18] px-4 py-2.5 text-xs font-medium text-[#F7F4EE] shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#332D28]"
        >
          <Sparkles className="h-4 w-4 text-[#B85D3B]" />
          <span>Ask BGround AI</span>
        </button>
      )}
    </div>
  );
}
