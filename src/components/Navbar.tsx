"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, ShieldCheck, Sparkles, MessageSquareHeart, LogIn } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { ViewTransitionLink } from "./ViewTransitionLink";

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
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        scrolled
          ? "border-[#E2DBD0] bg-[#F7F4EE]/95 shadow-sm backdrop-blur-lg py-0.5"
          : "border-[#E2DBD0]/70 bg-[#F7F4EE]/88 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/brand/bground-icon.png"
            alt="BGround emblem"
            className="h-9 w-9 rounded-xl border border-[#E2DBD0] object-cover shadow-xs"
          />
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight text-[#1F1B18]">BGround</span>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <Link
                href="/studio"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  pathname === "/studio"
                    ? "bg-[#1F1B18] text-[#F7F4EE]"
                    : "text-[#5E564E] hover:bg-[#EFEAE0] hover:text-[#1F1B18]"
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>Studio</span>
              </Link>
              <Link
                href="/support"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  pathname === "/support"
                    ? "bg-[#1F1B18] text-[#F7F4EE]"
                    : "text-[#5E564E] hover:bg-[#EFEAE0] hover:text-[#1F1B18]"
                }`}
              >
                <MessageSquareHeart className="h-4 w-4" />
                <span className="hidden sm:inline">Support</span>
              </Link>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    pathname === "/admin"
                      ? "bg-[#4A6B5D] text-white"
                      : "border border-[#4A6B5D]/30 bg-[#4A6B5D]/10 text-[#345044] hover:bg-[#4A6B5D]/20"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Admin</span>
                </Link>
              )}
              <div className="mx-1 hidden h-5 w-px bg-[#E2DBD0] md:block" />
              <span className="hidden text-xs font-medium text-[#5E564E] md:inline">
                {user.name.split(" ")[0]}
              </span>
              <button
                onClick={handleLogout}
                type="button"
                title="Sign out"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DBD0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5E564E] transition hover:border-[#CFC6B8] hover:text-[#1F1B18]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <>
              <ViewTransitionLink
                href="/auth"
                className={`group relative inline-flex items-center gap-1.5 overflow-hidden rounded-xl border px-3.5 py-1.5 text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 ${
                  scrolled
                    ? "border-[#B85D3B]/45 bg-[#B85D3B]/10 text-[#1F1B18] shadow-xs hover:bg-[#B85D3B] hover:text-white"
                    : "border-[#E2DBD0] bg-white/80 text-[#5E564E] hover:border-[#B85D3B]/50 hover:bg-[#EFEAE0] hover:text-[#1F1B18]"
                }`}
              >
                <LogIn className="h-3.5 w-3.5 text-[#B85D3B] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-current" />
                <span>Sign in</span>
              </ViewTransitionLink>
              <ViewTransitionLink
                href="/auth?mode=signup"
                className="rounded-xl bg-[#B85D3B] px-4 py-1.5 text-sm font-medium text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#9E4C2E] hover:shadow-md"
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
