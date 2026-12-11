"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Film, Layers } from "lucide-react";
import { Navbar, NavUser } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PhotoStudio } from "@/components/PhotoStudio";
import { ReelStudio } from "@/components/ReelStudio";
import { AmbientReelBackdrop } from "@/components/AmbientReelBackdrop";
import { ScrollReveal } from "@/components/ScrollReveal";

function StudioContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "reel" ? "reel" : "photo";
  const initialSample = searchParams.get("sample");

  const [user, setUser] = useState<NavUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<"photo" | "reel">(initialTab);

  // Background removal runs on the visitor's own device, so guests can try the photo studio.
  // An account is only needed for the reel editor and to keep work between visits.
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setUser(data.user);
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#FDF5F0] flex items-center justify-center text-sm text-[#625952]">
        Opening the studio...
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#FDF5F0] flex flex-col">
      <AmbientReelBackdrop />
      <div className="relative z-10 flex flex-1 flex-col">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <ScrollReveal>
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#1E1815]">
              Creator Studio
            </h1>
            <p className="text-sm text-[#625952]">
              3-step local background removal and 1–30s reel crafting—0 AI tokens spent.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[#E3DBD5] bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab("photo")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition ${
                activeTab === "photo"
                  ? "bg-[#1E1815] text-[#FDF5F0]"
                  : "text-[#625952] hover:text-[#1E1815]"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Photo Background Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("reel")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-all duration-200 ${
                activeTab === "reel"
                  ? "bg-[#1E1815] text-[#FDF5F0] shadow-xs"
                  : "text-[#625952] hover:text-[#1E1815]"
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              1–30s Reel Editor
            </button>
          </div>
        </div>
        </ScrollReveal>

        <ScrollReveal delayMs={90}>
          {!user && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3DBD5] bg-white px-5 py-4 text-sm text-[#625952]">
              <p>
                You&apos;re trying BGround as a guest. Photos stay on your device. Create a free account to use the
                reel editor and keep your settings.
              </p>
              <Link href="/auth?mode=signup" className="btn-prompt shrink-0">
                <span className="pr" aria-hidden="true">&gt;/</span>
                <span>Create free account</span>
              </Link>
            </div>
          )}
          {activeTab === "photo" ? (
            <PhotoStudio initialSample={initialSample} />
          ) : user ? (
            <ReelStudio initialSample={initialSample} />
          ) : (
            <div className="rounded-2xl border border-[#E3DBD5] bg-white p-8 text-center">
              <h2 className="text-lg font-semibold text-[#1E1815]">The reel editor needs a free account</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#625952]">
                Sign up to trim clips from 1 to 30 seconds, add transitions and export reels. The photo studio works without one.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link href="/auth?mode=signup" className="btn-prompt"><span className="pr" aria-hidden="true">&gt;/</span><span>Create free account</span></Link>
                <button type="button" onClick={() => setActiveTab("photo")} className="btn-quiet">Back to photos</button>
              </div>
            </div>
          )}
        </ScrollReveal>
      </main>

      <Footer />
      </div>
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FDF5F0] flex items-center justify-center text-sm text-[#625952]">
          Loading studio...
        </div>
      }
    >
      <StudioContent />
    </Suspense>
  );
}
