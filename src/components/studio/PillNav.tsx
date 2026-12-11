"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Scramble } from "./Scramble";

const ITEMS = [
  { id: "how", label: "How it works" },
  { id: "tips", label: "Tips" },
  { id: "features", label: "Features" },
  { id: "join", label: "Join" },
];

/** Centered pill nav. The pill for the section in view fills solid. */
export function PillNav() {
  const pathname = usePathname();
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (pathname !== "/") { setActive(null); return; }
    const els = ITEMS.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActive(vis[0].target.id);
      else if (window.scrollY < 200) setActive(null);
    }, { rootMargin: "-40% 0px -55% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [pathname]);
  return (
    <nav aria-label="Sections" className="pill-nav hidden lg:flex">
      {ITEMS.map((i) => (
        <Link key={i.id} href={`/#${i.id}`} className="pill" aria-current={active === i.id ? "true" : undefined}>
          <Scramble text={i.label} />
        </Link>
      ))}
    </nav>
  );
}
