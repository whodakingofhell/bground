"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("bground_theme");
      const preferred =
        saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)
          ? "dark"
          : "light";
      setTheme(preferred);
      document.documentElement.setAttribute("data-theme", preferred);
    } catch {
      // Ignore storage errors
    }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("bground_theme", next);
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={theme === "dark" ? "Switch to warm light theme" : "Switch to cozy dark theme"}
      aria-label={theme === "dark" ? "Switch to warm light theme" : "Switch to cozy dark theme"}
      data-theme-toggle className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#352E28] bg-[#221D19] text-[#E6DFD5] transition hover:border-[#B85D3B]/60 hover:bg-[#2C2520] hover:text-white"
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
