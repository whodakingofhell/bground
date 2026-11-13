import Link from "next/link";
import { ArrowRight, Check, Film, Layers, Lock, Shield, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1F1B18]">
      <Navbar user={null} />

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E2DBD0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#5E564E] shadow-xs">
                <span className="h-2 w-2 rounded-full bg-[#4A6B5D]" />
                Runs locally in your browser — 0 AI credits burned
              </div>

              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-[#1F1B18] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Clean studio cutouts &amp;{" "}
                <span className="font-serif-editorial italic font-normal text-[#B85D3B]">
                  market-ready
                </span>{" "}
                reels, without the credit tax.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5E564E] sm:text-lg">
                BGround removes backgrounds directly on your device so freelancers, designers, and
                sellers never waste tokens on simple cutouts. Frame products for Marketplace,
                Carousels, and 1–30s Reels with warm editorial craft.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/auth?mode=signup"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1F1B18] px-6 py-3.5 text-sm font-medium text-[#F7F4EE] shadow-sm transition hover:bg-[#332D28]"
                >
                  <span>Sign up for free access</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/auth"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D8CFC2] bg-white px-6 py-3.5 text-sm font-medium text-[#1F1B18] transition hover:bg-[#EFEAE0]"
                >
                  <span>Sign in to Studio</span>
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#E2DBD0] pt-6">
                <div>
                  <p className="text-xl font-semibold text-[#1F1B18]">0 Credits</p>
                  <p className="text-xs text-[#6B6259]">Client-side WASM cutout</p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-[#1F1B18]">1–30s Reels</p>
                  <p className="text-xs text-[#6B6259]">Transitions &amp; warm filters</p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-[#1F1B18]">Private</p>
                  <p className="text-xs text-[#6B6259]">Raw uploads stay local</p>
                </div>
              </div>
            </div>

            {/* Tactile Studio Showcase */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-[#E2DBD0] bg-white p-5 shadow-sm sm:p-7">
                <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-[#8C8277]">
                      Studio Output Standard
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#1F1B18]">
                      Warm Alabaster Backdrop · Natural Contact Shadow
                    </p>
                  </div>
                  <span className="rounded-full bg-[#4A6B5D]/12 px-3 py-1 text-xs font-medium text-[#345044]">
                    Marketplace 4:5
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-5">
                  <div className="sm:col-span-3 overflow-hidden rounded-2xl border border-[#EAE4D9] bg-[#F6F4EF] p-3">
                    <img
                      src="/samples/studio-shirt.jpg"
                      alt="Clean studio product cutout on warm alabaster backdrop"
                      className="h-72 w-full rounded-xl object-contain"
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-col justify-between gap-3 rounded-2xl border border-[#EAE4D9] bg-[#FAF8F4] p-4">
                    <div>
                      <p className="text-xs font-medium text-[#8C8277]">Export Presets</p>
                      <ul className="mt-3 space-y-2 text-xs text-[#1F1B18]">
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[#4A6B5D]" />
                          Marketplace (1:1 · 1080px)
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[#4A6B5D]" />
                          Carousel (4:5 · 1080×1350)
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[#4A6B5D]" />
                          Social Reel (9:16 · 1–30s)
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[#4A6B5D]" />
                          Transparent PNG Cutout
                        </li>
                      </ul>
                    </div>

                    <div className="rounded-xl border border-[#E2DBD0] bg-white p-3">
                      <p className="text-[11px] font-medium text-[#8C8277]">Reel Preview Ready</p>
                      <p className="mt-0.5 text-xs font-semibold text-[#1F1B18]">
                        Crossfade · Editorial Zoom · Warm Film
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Pillars */}
        <section className="border-t border-[#E2DBD0] bg-[#FAF8F4] py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#B85D3B]">
                Built for Real Craft
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1F1B18] sm:text-3xl">
                Everything freelancers and sellers need—nothing noisy.
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-[#E2DBD0] bg-white p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B85D3B]/10 text-[#B85D3B]">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#1F1B18]">
                  Local-First Background Studio
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5E564E]">
                  Isolate apparel, gadgets, and handmade goods inside your browser. Swap to warm
                  alabaster, linen, sage, or transparent PNG with natural contact shadows.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2DBD0] bg-white p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4A6B5D]/10 text-[#4A6B5D]">
                  <Film className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#1F1B18]">
                  1–30s Reel &amp; Transition Editor
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5E564E]">
                  Trim clips between 1 and 30 seconds, layer Canva-style transitions, warm film
                  grades, and clean product price badges ready for social feeds.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2DBD0] bg-white p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1F1B18]/8 text-[#1F1B18]">
                  <Shield className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#1F1B18]">
                  Hardened Security &amp; Direct Support
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5E564E]">
                  Salted scrypt credentials, signed HttpOnly sessions, strict CSP headers, and an
                  integrated AI-assisted support desk managed directly by the founder.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Simple Free + Future Pro Banner */}
        <section className="border-t border-[#E2DBD0] py-14">
          <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 rounded-3xl border border-[#E2DBD0] bg-white p-8 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A6B5D]">
                <Lock className="h-3.5 w-3.5" />
                Early Access Registration
              </div>
              <h3 className="mt-1.5 text-xl font-semibold text-[#1F1B18]">
                Free to create &amp; test while we scale
              </h3>
              <p className="mt-1 max-w-xl text-sm text-[#5E564E]">
                Create your account with your contact and billing details to reserve your spot. Core
                cutouts and reel exports stay free; optional Pro batch tools will arrive later.
              </p>
            </div>
            <Link
              href="/auth?mode=signup"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#B85D3B] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#9E4C2E]"
            >
              <Sparkles className="h-4 w-4" />
              <span>Join BGround</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
