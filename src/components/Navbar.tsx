"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, ShieldCheck, Sparkles, MessageSquareHeart, LogIn } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { ViewTransitionLink } from "./ViewTransitionLink";
import { PillNav } from "./studio/PillNav";
import { ShortcutHint } from "./studio/Shortcuts";

export interface NavUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  planInterest: "free" | "pro_waitlist";
}

export function Navbar({ user: initialUser }: { user: NavUser | null }) {
  const [user, setUser] = useState<NavUser | null>(initialUser);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  useEffect(() => {
    if (initialUser) return;
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialUser, pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/auth");
    router.refresh();
  }

  return (
    <header
      className={`sticky top-0 z-40 border-b border-[#2E2722] text-[#F5F0E8] transition-all duration-300 ${
        scrolled
          ? "bg-[#110E0C]/98 shadow-md backdrop-blur-lg py-0.5"
          : "bg-[#161311]/95 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <img
            src="/brand/bground-icon.png"
            alt="BGround emblem"
            className="h-9 w-9 rounded-xl border border-[#352E28] object-cover shadow-xs transition-transform duration-300 group-hover:scale-105"
          />
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight text-[#F5F0E8]">BGround<span className="logo-caret" aria-hidden="true" /></span>
          </div>
        </Link>

        <PillNav />

        <nav aria-label="Account" className="flex items-center gap-1.5 sm:gap-2">
          <ShortcutHint className="hidden xl:inline-flex" />
          <ThemeToggle />
          {user ? (
            <>
              <ViewTransitionLink
                href="/studio"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
                  pathname === "/studio"
                    ? "bg-[#A4502F] text-white shadow-xs"
                    : "text-[#D4CBC0] hover:bg-[#26201C] hover:text-white"
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>Studio</span>
              </ViewTransitionLink>
              <ViewTransitionLink
                href="/support"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
                  pathname === "/support"
                    ? "bg-[#A4502F] text-white shadow-xs"
                    : "text-[#D4CBC0] hover:bg-[#26201C] hover:text-white"
                }`}
              >
                <MessageSquareHeart className="h-4 w-4" />
                <span className="hidden sm:inline">Support</span>
              </ViewTransitionLink>
              {user.role === "admin" && (
                <ViewTransitionLink
                  href="/admin"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
                    pathname === "/admin"
                      ? "bg-[#4A6B5D] text-white shadow-xs"
                      : "border border-[#4A6B5D]/50 bg-[#4A6B5D]/20 text-[#CDE0D7] hover:bg-[#4A6B5D]/35 hover:text-white"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Admin</span>
                </ViewTransitionLink>
              )}
              <div className="mx-1 hidden h-5 w-px bg-[#2E2722] md:block" />
              <span className="hidden text-xs font-medium text-[#C7BEB3] md:inline">
                {user.name.split(" ")[0]}
              </span>
              <button
                onClick={handleLogout}
                type="button"
                title="Sign out"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#352E28] bg-[#221D19] px-2.5 py-1.5 text-xs font-medium text-[#E6DFD5] transition hover:border-[#B85D3B]/60 hover:bg-[#2C2520] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <>
              <ViewTransitionLink
                href="/studio"
                className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[#D4CBC0] transition hover:bg-[#26201C] hover:text-white sm:inline-flex"
              >
                <Sparkles className="h-4 w-4" />
                <span>Try the studio</span>
              </ViewTransitionLink>
              <ViewTransitionLink
                href="/auth"
                className={`group relative inline-flex items-center gap-1.5 overflow-hidden rounded-xl border px-3.5 py-1.5 text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 ${
                  scrolled
                    ? "border-[#B85D3B]/60 bg-[#B85D3B]/20 text-white shadow-xs hover:bg-[#A4502F]"
                    : "border-[#352E28] bg-[#221D19] text-[#E6DFD5] hover:border-[#B85D3B]/60 hover:bg-[#2C2520] hover:text-white"
                }`}
              >
                <LogIn className="h-3.5 w-3.5 text-[#A4502F] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-white" />
                <span>Sign in</span>
              </ViewTransitionLink>
              <ViewTransitionLink
                href="/auth?mode=signup"
                className="rounded-xl bg-[#A4502F] px-4 py-1.5 text-sm font-medium text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#9E4C2E] hover:shadow-md"
              >
                Create account
              </ViewTransitionLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
