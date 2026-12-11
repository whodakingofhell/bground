"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Props = {
  /** Path without theme or extension, such as /3d/bground. Files: <base>-<theme>.{webm,mp4,jpg} */
  base: string;
  /** "class": html.dark switches to the dark loop. "light": the site only has a light theme. */
  themes: "class" | "data" | "light";
  title: string;
  note: string;
  href: string;
  /** Poster alt text, used where the still stands in for the loop. */
  alt: string;
  children: React.ReactNode;
};

const MOTION = "(prefers-reduced-motion: no-preference) and (min-width: 64rem)";

/**
 * A Blender loop as the page background behind the first section, on a sticky layer with a scrim
 * that keeps the text readable. Scrolling past the section clears the scrim and the scene gets the
 * screen to itself, with a caption that links to its own page.
 * Small screens, reduced motion and data saver get the still frame as a plain image instead.
 */
export function SceneBackdrop({ base, themes, title, note, href, alt, children }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [live, setLive] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const read = () => setTheme((themes === "class" && html.classList.contains("dark")) || (themes === "data" && html.dataset.theme === "dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    if (themes !== "light") mo.observe(html, { attributes: true, attributeFilter: [themes === "class" ? "class" : "data-theme"] });
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const mq = matchMedia(MOTION);
    const set = () => setLive(mq.matches && !conn?.saveData);
    set();
    mq.addEventListener("change", set);
    return () => { mo.disconnect(); mq.removeEventListener("change", set); };
  }, [themes]);

  // Decode only while on screen.
  useEffect(() => {
    const el = root.current, v = video.current;
    if (!el || !v || !live) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    io.observe(el);
    return () => io.disconnect();
  }, [live, theme]);

  // Scroll clears the scrim over the first section; the pointer drifts the scene a few pixels.
  useEffect(() => {
    const el = root.current;
    if (!el || !live) return;
    const scrim = el.querySelector<HTMLElement>("[data-scrim]");
    const lead = el.querySelector<HTMLElement>("[data-lead]");
    const layer = el.querySelector<HTMLElement>("[data-parallax]");
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
      raf = 0;
      if (lead && scrim) {
        const r = lead.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height * 0.8)));
        scrim.style.opacity = String(1 - p);
      }
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      if (layer) layer.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      if (Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; tx = (e.clientX / innerWidth - 0.5) * -24; ty = (e.clientY / innerHeight - 0.5) * -14; kick(); };
    addEventListener("scroll", kick, { passive: true });
    addEventListener("pointermove", move, { passive: true });
    kick();
    return () => { removeEventListener("scroll", kick); removeEventListener("pointermove", move); cancelAnimationFrame(raf); if (scrim) scrim.style.opacity = ""; };
  }, [live]);

  const src = `${base}-${theme}`;
  return (
    <div ref={root} className="scene-bg" data-live={live || undefined}>
      {live && (
        <div className="scene-bg-layer" aria-hidden="true">
          <div className="scene-bg-sticky">
            <div data-parallax className="scene-bg-media">
              <video key={theme} ref={video} muted loop playsInline preload="auto" poster={`${src}.jpg`}>
                <source src={`${src}.webm`} type="video/webm" />
                <source src={`${src}.mp4`} type="video/mp4" />
              </video>
            </div>
            <div data-scrim className="scene-bg-scrim" />
          </div>
        </div>
      )}
      <div data-lead className="scene-bg-lead">{children}</div>
      <section className="scene-bg-reveal" aria-label={title}>
        <div className="scene-bg-pin">
          {!live && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`${src}.jpg`} alt={alt} width={1920} height={1080} loading="lazy" decoding="async" className="scene-bg-still" />
          )}
          <div className="scene-bg-cap">
            <span>
              <span className="block font-medium">{title}</span>
              <span className="block text-sm opacity-80">{note}</span>
            </span>
            <Link href={href} className="scene-bg-open">Open on its own page<span className="sr-only">: {title}</span></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
