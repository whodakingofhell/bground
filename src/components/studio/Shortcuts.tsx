"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const KEYS: [string, string][] = [
  ["/", "Open or close this panel"],
  ["S", "Open the studio"],
  ["H", "How it works"],
  ["F", "Features"],
  ["T", "Switch light or dark"],
  ["Esc", "Close"],
];

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** "/" opens a small keyboard panel. Single-key shortcuts can be switched off and the choice is remembered. */
export function Shortcuts() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(true);
  useEffect(() => { try { setOn(localStorage.getItem("bground_keys") !== "off"); } catch {} }, []);
  const toggleKeys = () => { const next = !on; setOn(next); try { localStorage.setItem("bground_keys", next ? "on" : "off"); } catch {} };
  const dlg = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!on || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === "/" || k === "?") { e.preventDefault(); setOpen((o) => !o); return; }
      if (k === "s") { setOpen(false); router.push("/studio"); }
      if (k === "h") { setOpen(false); router.push("/#how"); }
      if (k === "f") { setOpen(false); router.push("/#features"); }
      if (k === "t") { setOpen(false); document.querySelector<HTMLButtonElement>("[data-theme-toggle]")?.click(); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("bground:shortcuts", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("bground:shortcuts", onOpen); };
  }, [router, on]);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={dlg} className="keys-panel" aria-label="Keyboard shortcuts" onClose={() => setOpen(false)}
      onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="p-6">
        <p className="keys-label">Keyboard</p>
        <ul className="mt-3 keys-list">
          {KEYS.map(([k, d]) => (
            <li key={k} className="flex items-center justify-between gap-6 py-2.5 text-sm">
              <span>{d}</span><kbd className="kbd">{k}</kbd>
            </li>
          ))}
        </ul>
        <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-[#A95A38]" checked={on} onChange={toggleKeys} />
          Single-key shortcuts on
        </label>
        <button type="button" className="keys-close mt-3 w-full" onClick={() => setOpen(false)}>Close</button>
      </div>
    </dialog>
  );
}

export function ShortcutHint({ className = "" }: { className?: string }) {
  return (
    <button type="button" className={`keys-hint ${className}`} onClick={() => window.dispatchEvent(new Event("bground:shortcuts"))}>
      Press <kbd className="kbd kbd-dark">/</kbd><span className="sr-only">for keyboard shortcuts</span>
    </button>
  );
}
