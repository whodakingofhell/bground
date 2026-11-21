import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, Film, Layers, Lock, Shield } from "lucide-react";
import { Navbar, NavUser } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HeroDropzone } from "@/components/HeroDropzone";
import { CinematicOverview } from "@/components/CinematicOverview";
import { ScrollReveal } from "@/components/ScrollReveal";
import { ViewTransitionLink } from "@/components/ViewTransitionLink";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const session = verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  const currentUser: NavUser | null = session
    ? {
        id: session.userId,
        name: session.name,
        email: session.email,
        role: session.role,
        planInterest: session.role === "admin" ? "pro_waitlist" : "free",
      }
    : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "BGround",
    applicationCategory: "DesignApplication",
    operatingSystem: "Web",
    url: "https://bground.vercel.app",
    description:
      "Zero-credit, browser-local background removal studio and 1-30s social reel editor for freelancers, designers, and online sellers.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1F1B18]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar user={currentUser} />

      <main>
        {/* Hero Section with Continuous Looping Background Reel */}
        <section className="relative overflow-hidden border-b border-[#E2DBD0]">
          <video
            src="/samples/hero-reel.mp4"
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
          />
          <div className="hero-scrim pointer-events-none absolute inset-0" />

          <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pt-20">
            <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#E2DBD0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#5E564E] shadow-xs">
                  <span className="h-2 w-2 rounded-full bg-[#4A6B5D]" />
                  Browser-local cutouts &amp; studio enhancement
                </div>

                <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[#1F1B18] sm:text-5xl lg:text-[3.3rem] lg:leading-[1.08]">
                  Remove backgrounds.{" "}
                  <span className="font-serif-editorial italic font-normal text-[#B85D3B]">
                    Enhance every shot
                  </span>{" "}
                  to sell faster.
                </h1>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5E564E]">
                  BGround clears cluttered backgrounds locally in your browser (0 AI credits),
                  adds natural contact shadows and editorial color grades, and exports Marketplace
                  1:1, Carousel 4:5, and 1–30s social reels. Paste any image with{" "}
                  <kbd className="rounded border border-[#D8CFC2] bg-white px-1.5 py-0.5 text-xs font-medium text-[#1F1B18]">
                    Ctrl+V
                  </kbd>{" "}
                  to start immediately.
                </p>

              {/* Dominant Primary CTA + Inline Drag-and-Drop Card */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <ViewTransitionLink
                  href="/studio"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B85D3B] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9E4C2E]"
                >
                  <span>Remove Background Now</span>
                  <ArrowRight className="h-4 w-4" />
                </ViewTransitionLink>
                {!currentUser && (
                  <ViewTransitionLink
                    href="/auth?mode=signup"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#D8CFC2] bg-white px-5 py-3.5 text-sm font-medium text-[#1F1B18] transition hover:bg-[#EFEAE0]"
                  >
                    <span>Create free account</span>
                  </ViewTransitionLink>
                )}
              </div>

              <HeroDropzone />
            </div>
          </div>
        </section>

        {/* Cinematic Overview, Feature Videos & Seller Tips */}
        <CinematicOverview />

        {/* Core Pillars */}
        <section className="border-t border-[#E2DBD0] bg-[#FAF8F4] py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#B85D3B]">
                  Built for Real Craft
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1F1B18] sm:text-3xl">
                  Everything freelancers and sellers need—nothing noisy.
                </h2>
              </div>
            </ScrollReveal>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              <ScrollReveal delayMs={0}>
                <div className="bground-card h-full rounded-2xl border border-[#E2DBD0] bg-white p-6">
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
              </ScrollReveal>

              <ScrollReveal delayMs={90}>
                <div className="bground-card h-full rounded-2xl border border-[#E2DBD0] bg-white p-6">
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
              </ScrollReveal>

              <ScrollReveal delayMs={180}>
                <div className="bground-card h-full rounded-2xl border border-[#E2DBD0] bg-white p-6">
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
              </ScrollReveal>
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
              href={currentUser ? "/studio" : "/auth?mode=signup"}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#B85D3B] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#9E4C2E]"
            >
              <span>{currentUser ? "Open Studio" : "Join BGround"}</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
