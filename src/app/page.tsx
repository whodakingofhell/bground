import Link from "next/link";
import { cookies } from "next/headers";
import { Film, Layers, Lock, Shield } from "lucide-react";
import { Navbar, NavUser } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HeroDropzone } from "@/components/HeroDropzone";
import { CinematicOverview } from "@/components/CinematicOverview";
import { ScrollReveal } from "@/components/ScrollReveal";
import { ViewTransitionLink } from "@/components/ViewTransitionLink";
import { SceneBackdrop } from "@/components/studio/SceneBackdrop";
import { ChipWords } from "@/components/studio/ChipWords";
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
    <div className="min-h-screen bg-[#FDF5F0] text-[#1E1815]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar user={currentUser} />

      <main>
        {/* Hero: the 3D scene sits behind the text and gets the screen to itself on scroll */}
        <SceneBackdrop
          base="/3d/bground" themes="data" href="/watch/studio-scene"
          title="Clutter out, studio in"
          note="The scene behind this page. 3D loop made in Blender for BGround."
          alt="3D render of a ceramic pour-over on a plinth. A cluttered shelf behind it drops away strip by strip and leaves a clean, warm studio backdrop."
        >
          <section className="relative">
            <div className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8 lg:pb-28 lg:pt-24">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 rounded-full border border-[#E3DBD5] bg-white px-3.5 py-1.5 text-xs font-medium text-[#625952]">
                  <span className="h-2 w-2 rounded-full bg-[#4A6B5D]" aria-hidden="true" />
                  Runs in your browser. Your photos never leave your device.
                </p>

                <ChipWords
                  className="mt-6 text-4xl font-semibold leading-[1.06] tracking-tight text-[#1E1815] sm:text-5xl lg:text-[3.6rem]"
                  words={[{ w: "Clutter" }, { w: "out." }, { w: "Studio", tone: "brand" }, { w: "shot" }, { w: "in." }]}
                />

                <p className="mt-6 max-w-xl text-base leading-relaxed text-[#625952] sm:text-lg">
                  Drop a product photo and BGround cuts out the background, sets it on a clean studio backdrop with a soft
                  shadow, and exports it for your shop, a carousel or a reel. No credits, no uploads. Paste with{" "}
                  <kbd className="kbd">Ctrl+V</kbd> to start.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <ViewTransitionLink href="/studio" className="btn-prompt">
                    <span className="pr" aria-hidden="true">&gt;/</span>
                    <span>Try it on a photo</span>
                  </ViewTransitionLink>
                  {!currentUser && (
                    <ViewTransitionLink href="/auth?mode=signup" className="btn-quiet">
                      Create free account
                    </ViewTransitionLink>
                  )}
                </div>

                <HeroDropzone />
              </div>
            </div>
          </section>
        </SceneBackdrop>

        <div id="how" className="scroll-mt-20">
        {/* Cinematic Overview, Feature Videos & Seller Tips */}
        <CinematicOverview />
        </div>

        {/* Core Pillars */}
        <section id="features" className="scroll-mt-20 border-t border-[#E3DBD5] bg-[#FAF1EC] py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#84492E]">
                  Built for Real Craft
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1815] sm:text-3xl">
                  Everything freelancers and sellers need—nothing noisy.
                </h2>
              </div>
            </ScrollReveal>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              <ScrollReveal delayMs={0}>
                <div data-tilt className="bground-card h-full rounded-2xl border border-[#E3DBD5] bg-white p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A95A38]/10 text-[#84492E]">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#1E1815]">
                  Local-First Background Studio
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#625952]">
                  Isolate apparel, gadgets, and handmade goods inside your browser. Swap to warm
                  alabaster, linen, sage, or transparent PNG with natural contact shadows.
                </p>
                </div>
              </ScrollReveal>

              <ScrollReveal delayMs={90}>
                <div data-tilt className="bground-card h-full rounded-2xl border border-[#E3DBD5] bg-white p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4A6B5D]/10 text-[#4A6B5D]">
                  <Film className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#1E1815]">
                  1–30s Reel &amp; Transition Editor
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#625952]">
                  Trim clips between 1 and 30 seconds, layer Canva-style transitions, warm film
                  grades, and clean product price badges ready for social feeds.
                </p>
                </div>
              </ScrollReveal>

              <ScrollReveal delayMs={180}>
                <div data-tilt className="bground-card h-full rounded-2xl border border-[#E3DBD5] bg-white p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E1815]/8 text-[#1E1815]">
                  <Shield className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#1E1815]">
                  Hardened Security &amp; Direct Support
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#625952]">
                  Salted scrypt credentials, signed HttpOnly sessions, strict CSP headers, and an
                  integrated AI-assisted support desk managed directly by the founder.
                </p>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* Simple Free + Future Pro Banner */}
        <section id="join" className="scroll-mt-20 border-t border-[#E3DBD5] py-14">
          <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 rounded-3xl border border-[#E3DBD5] bg-white p-8 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A6B5D]">
                <Lock className="h-3.5 w-3.5" />
                Early Access Registration
              </div>
              <h3 className="mt-1.5 text-xl font-semibold text-[#1E1815]">
                Free to create &amp; test while we scale
              </h3>
              <p className="mt-1 max-w-xl text-sm text-[#625952]">
                Create your account with your contact and billing details to reserve your spot. Core
                cutouts and reel exports stay free; optional Pro batch tools will arrive later.
              </p>
            </div>
            <Link
              href={currentUser ? "/studio" : "/auth?mode=signup"}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#A95A38] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#84492E]"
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
