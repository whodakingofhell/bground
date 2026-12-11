"use client";
import { useEffect } from "react";

/**
 * One listener for every [data-tilt] card: a small 3D tilt plus a cursor spotlight.
 * Writes CSS variables only (--rx, --ry, --sx, --sy); the CSS moves things with
 * transform and opacity. Off for touch, coarse pointers and reduced motion.
 */
export function TiltSpotlight({ max = 6 }: { max?: number }) {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let el: HTMLElement | null = null;
    let raf = 0;
    let x = 0;
    let y = 0;

    const apply = () => {
      raf = 0;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (x - r.left) / r.width;
      const py = (y - r.top) / r.height;
      el.style.setProperty("--ry", `${((px - 0.5) * max).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${((0.5 - py) * max).toFixed(2)}deg`);
      el.style.setProperty("--sx", `${(x - r.left).toFixed(0)}px`);
      el.style.setProperty("--sy", `${(y - r.top).toFixed(0)}px`);
    };
    const release = (t: HTMLElement) => {
      delete t.dataset.tilting;
      t.style.setProperty("--rx", "0deg");
      t.style.setProperty("--ry", "0deg");
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches || calm.matches) return;
      const t = (e.target as Element | null)?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (t !== el) {
        if (el) release(el);
        el = t;
        if (el) el.dataset.tilting = "true";
      }
      if (!el) return;
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const leave = () => {
      if (el) release(el);
      el = null;
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
    return () => {
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
      if (raf) cancelAnimationFrame(raf);
      leave();
    };
  }, [max]);
  return null;
}
