"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Film, Layers, Lightbulb, Sparkles } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";
import { ViewTransitionLink } from "./ViewTransitionLink";

const WALKTHROUGH_STEPS = [
  {
    id: "cutout",
    step: "01",
    title: "0-Credit Background Removal",
    subtitle: "Upload any product photo—processed locally on your device.",
    howTo:
      "Use Step 01 Upload (or 1-Click Sample) to isolate shirts, gadgets, or handmade goods without spending AI tokens.",
    salesImpact:
      "Clean, distraction-free listings build instant buyer trust and lift Marketplace click-through rates.",
    tip: "Tip: Shoot near soft window light on a plain surface for the sharpest edges.",
  },
  {
    id: "refine",
    step: "02",
    title: "Studio Backdrop, Shadow & Color Grade",
    subtitle: "Turn phone photos into editorial catalog shots.",
    howTo:
      "Adjust Feather (1–2px), Padding (10–14%), and Contact Shadow, then pick Warm Alabaster, Linen, Sage, or Espresso.",
    salesImpact:
      "Consistent studio framing across your carousel makes a small shop look like an established brand.",
    tip: "Tip: Use Warm Editorial or Crisp Studio color grades to make fabric textures pop.",
  },
  {
    id: "reel",
    step: "03",
    title: "1–30s Social Reel & Format Export",
    subtitle: "Export exact 1:1, 4:5, and 9:16 assets ready to post.",
    howTo:
      "Trim clips between 1–30s, layer Canva-style transitions (Crossfade, Editorial Zoom, Curtain Reveal), and export.",
    salesImpact:
      "Short 5–15s unboxing or showcase reels stop the scroll and convert viewers into direct buyers.",
    tip: "Tip: Keep your unedited original photo saved—exported PNGs are flattened for sharing.",
  },
];

const SELLER_TIPS = [
  {
    title: "The 12% Breathing Room Rule",
    body: "Give your product 10–14% padding inside 1:1 or 4:5 frames so marketplace thumbnails never crop edges.",
  },
  {
    title: "Match Every Platform Ratio",
    body: "Export 1:1 (1080×1080) for Shopify & Etsy, 4:5 (1080×1350) for Instagram Carousels, and 9:16 for Reels.",
  },
  {
    title: "Add a Natural Contact Shadow",
    body: "A 30–40% soft shadow grounds your item on Warm Alabaster so it never looks pasted-on or artificial.",
  },
  {
    title: "Hook Buyers in 1–30 Seconds",
    body: "Pair your cleaned product shot with a 1–30s Warm Film unboxing reel and a clear Price/Drop badge.",
  },
];

const PROS_AND_BENEFITS = [
  {
    title: "Zero Per-Image Credit Burn",
    body: "Cut out unlimited product photos in your browser without paying per-token or per-export AI fees.",
  },
  {
    title: "Removal + Studio Enhancement",
    body: "Never settle for flat cutouts—add contact shadows, edge feathering, and 6 editorial color grades.",
  },
  {
    title: "Marketplace & Reel Ready",
    body: "Export pixel-exact 1:1, 4:5, and 9:16 reels with Canva-style transitions in one workspace.",
  },
  {
    title: "100% On-Device Privacy",
    body: "Unreleased products and client assets stay on your machine during background removal.",
  },
];

export function CinematicOverview() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = WALKTHROUGH_STEPS[activeIdx];

  return (
    <>
      {/* Interactive Feature Walkthrough & Highlight Video Section */}
      <section className="border-t border-[#E2DBD0] bg-[#FAF8F4] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#B85D3B]">
                  Cinematic Studio Walkthrough
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1F1B18] sm:text-3xl">
                  See how every tool helps your items sell faster.
                </h2>
              </div>
              <ViewTransitionLink
                href="/studio?sample=shirt"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1F1B18] px-4 py-2.5 text-xs font-semibold text-[#F7F4EE] transition hover:opacity-90"
              >
                <span>Try Interactive Studio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </ViewTransitionLink>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={80} className="mt-10 grid gap-6 lg:grid-cols-12">
            {/* Interactive Step Selector */}
            <div className="space-y-3 lg:col-span-5">
              {WALKTHROUGH_STEPS.map((item, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`bground-card w-full rounded-2xl border p-5 text-left transition ${
                      isActive
                        ? "border-[#B85D3B] bg-white shadow-sm"
                        : "border-[#E2DBD0] bg-white/70 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold tracking-wider text-[#B85D3B]">
                        STEP {item.step}
                      </span>
                      {isActive && (
                        <span className="rounded-full bg-[#4A6B5D]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#345044]">
                          Active Preview
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-[#1F1B18]">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5E564E]">{item.subtitle}</p>
                  </button>
                );
              })}
            </div>

            {/* Live Stage + Highlight Video */}
            <div className="lg:col-span-7 rounded-3xl border border-[#E2DBD0] bg-white p-5 sm:p-6">
              <div className="grid gap-5 sm:grid-cols-2 items-center">
                <div className="overflow-hidden rounded-2xl border border-[#EAE4D9] bg-[#F6F4EF] p-3">
                  {current.id === "reel" ? (
                    <video
                      src="/samples/case-opening-reel.mp4"
                      autoPlay
                      muted
                      loop
                      playsInline
                      controls
                      className="h-72 w-full rounded-xl bg-black object-cover"
                    />
                  ) : (
                    <img
                      src={
                        current.id === "refine"
                          ? "/samples/demo-sneaker.png"
                          : "/samples/demo-ceramic.png"
                      }
                      alt="BGround Studio Feature Preview"
                      className={`h-72 w-full rounded-xl object-contain transition-all duration-500 ${
                        current.id === "refine" ? "scale-95 drop-shadow-xl" : "scale-100"
                      }`}
                    />
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C8277]">
                      How to Use It
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#1F1B18]">{current.howTo}</p>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4A6B5D]">
                      Why It Wins Purchases
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#5E564E]">
                      {current.salesImpact}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2DBD0] bg-[#FAF8F4] p-3 text-xs text-[#1F1B18]">
                    <div className="flex items-center gap-1.5 font-semibold text-[#B85D3B]">
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>Creator Tip</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#5E564E]">{current.tip}</p>
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>
          {/* Voice-Over Explainer Reel + Pros & Benefits */}
          <ScrollReveal delayMs={120} className="mt-10 grid gap-6 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 rounded-3xl border border-[#E2DBD0] bg-white p-4">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-[#1F1B18]">
                  What BGround Does (Voice-Over Reel)
                </span>
                <span className="rounded-full bg-[#B85D3B]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#B85D3B]">
                  15s Overview
                </span>
              </div>
              <video
                src="/samples/bground-explainer-reel.mp4"
                controls
                playsInline
                preload="metadata"
                className="h-80 w-full rounded-2xl bg-black object-cover"
              />
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#4A6B5D]">
                  Pros &amp; Benefits
                </p>
                <h3 className="mt-1 text-xl font-semibold text-[#1F1B18]">
                  Why creators, editors, and sellers switch to BGround
                </h3>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {PROS_AND_BENEFITS.map((item) => (
                  <div
                    key={item.title}
                    className="bground-card rounded-2xl border border-[#E2DBD0] bg-white p-4"
                  >
                    <p className="text-sm font-semibold text-[#1F1B18]">{item.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#5E564E]">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Scroll-Triggered Tips & Tricks Storytelling */}
      <section className="border-t border-[#E2DBD0] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#4A6B5D]">
                Tips &amp; Tricks for Higher Conversions
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1F1B18] sm:text-3xl">
                Built to turn casual scrollers into confident buyers.
              </h2>
            </div>
          </ScrollReveal>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SELLER_TIPS.map((tip, idx) => (
              <ScrollReveal key={tip.title} delayMs={idx * 70}>
                <div className="bground-card h-full rounded-2xl border border-[#E2DBD0] bg-white p-5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B85D3B]/12 text-[#B85D3B]">
                    {idx % 2 === 0 ? (
                      <Layers className="h-4 w-4" />
                    ) : idx === 1 ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Film className="h-4 w-4" />
                    )}
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-[#1F1B18]">{tip.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5E564E]">{tip.body}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
