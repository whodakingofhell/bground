"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const COLS = 8;

/** Staircase reveal: espresso columns drop away left to right, the same move as the hero scene's backdrop.
 *  First visit per session shows a short pill loader; later route changes only replay the steps. */
export function StairWipe() {
  const pathname = usePathname();
  const mounted = useRef(false);
  const [navigated, setNavigated] = useState(false);
  useEffect(() => {
    if (mounted.current) setNavigated(true);
    mounted.current = true;
  }, [pathname]);
  const isFirst = !navigated;
  return (
    <div key={pathname} className="stair" data-first={isFirst ? "" : undefined} aria-hidden="true">
      {Array.from({ length: COLS }, (_, i) => <span key={i} style={{ ["--i" as string]: i }} />)}
      {isFirst && (
        <div className="stair-loader">
          <span>Cut</span><span>Clean</span><span>Export</span>
        </div>
      )}
    </div>
  );
}
