"use client";
import { useEffect, useState } from "react";

type Word = { w: string; tone?: "brand" | "quiet" };

/** Headline where every word sits in its own pill; pills drop in one after another.
 *  `cycle` swaps the word at `cycleAt` every few seconds. */
export function ChipWords({ words, as: Tag = "h1", className = "", cycle, cycleAt }: {
  words: Word[]; as?: "h1" | "h2" | "p"; className?: string; cycle?: string[]; cycleAt?: number;
}) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!cycle || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setN((x) => (x + 1) % cycle.length), 2600);
    return () => clearInterval(id);
  }, [cycle]);
  const label = words.map((x, i) => (cycle && i === cycleAt ? cycle[0] : x.w)).join(" ");
  return (
    <Tag className={`chip-words ${className}`}>
      <span className="sr-only">{label}</span>
      {words.map((x, i) => {
        const text = cycle && i === cycleAt ? cycle[n] : x.w;
        return (
          <span key={i} aria-hidden="true" className={`cw ${x.tone ? `cw-${x.tone}` : ""}`} style={{ ["--i" as string]: i }}>
            <span key={text} className="cw-in">{text}</span>
          </span>
        );
      })}
    </Tag>
  );
}
