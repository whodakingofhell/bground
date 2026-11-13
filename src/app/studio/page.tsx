"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Film, Layers } from "lucide-react";
import { Navbar, NavUser } from "@/components/Navbar";
import { PhotoStudio } from "@/components/PhotoStudio";
import { ReelStudio } from "@/components/ReelStudio";

export default function StudioPage() {
  const [user, setUser] = useState<NavUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<"photo" | "reel">("photo");
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.user) {
          router.replace("/auth");
          return;
        }
        setUser(data.user);
        setChecking(false);
      })
      .catch(() => router.replace("/auth"));
  }, [router]);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F7F4EE] flex items-center justify-center text-sm text-[#5E564E]">
        Verifying secure studio session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F4EE]">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#1F1B18]">
              Creator Studio
            </h1>
            <p className="text-sm text-[#5E564E]">
              Local-first background removal and 1–30s reel crafting—0 AI tokens spent.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[#E2DBD0] bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab("photo")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition ${
                activeTab === "photo"
                  ? "bg-[#1F1B18] text-[#F7F4EE]"
                  : "text-[#5E564E] hover:text-[#1F1B18]"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Photo Background Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("reel")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition ${
                activeTab === "reel"
                  ? "bg-[#1F1B18] text-[#F7F4EE]"
                  : "text-[#5E564E] hover:text-[#1F1B18]"
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              1–30s Reel Editor
            </button>
          </div>
        </div>

        {activeTab === "photo" ? <PhotoStudio /> : <ReelStudio />}
      </main>
    </div>
  );
}
