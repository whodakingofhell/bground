"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Image as ImageIcon, Loader2, Sparkles, Upload } from "lucide-react";

type AspectPreset = {
  id: "marketplace" | "carousel" | "reel";
  label: string;
  ratioLabel: string;
  width: number;
  height: number;
};

const EXPORT_PRESETS: AspectPreset[] = [
  { id: "marketplace", label: "Marketplace", ratioLabel: "1:1", width: 1080, height: 1080 },
  { id: "carousel", label: "Carousel", ratioLabel: "4:5", width: 1080, height: 1350 },
  { id: "reel", label: "Story / Reel", ratioLabel: "9:16", width: 1080, height: 1920 },
];

const BACKDROPS = [
  { id: "transparent", label: "Transparent", color: "transparent" },
  { id: "alabaster", label: "Warm Alabaster", color: "#F6F4EF" },
  { id: "linen", label: "Linen Stone", color: "#EAE4D9" },
  { id: "sage", label: "Soft Sage", color: "#E4ECE7" },
  { id: "clay", label: "Terracotta Clay", color: "#EFE0D8" },
  { id: "espresso", label: "Espresso", color: "#231F1C" },
];

const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB

export function PhotoStudio({ initialSample }: { initialSample?: string | null }) {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [progressText, setProgressText] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const [preset, setPreset] = useState<AspectPreset>(EXPORT_PRESETS[1]); // 4:5 default
  const [backdrop, setBackdrop] = useState<string>("#F6F4EF");
  const [customColor, setCustomColor] = useState<string>("#F6F4EF");
  const [paddingPct, setPaddingPct] = useState<number>(12);
  const [shadowStrength, setShadowStrength] = useState<number>(35);
  const [badgeText, setBadgeText] = useState<string>("");
  const [splitPct, setSplitPct] = useState<number>(50); // Before/After slider %
  const [exportingId, setExportingId] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    return () => {
      if (sourceUrl && sourceUrl.startsWith("blob:")) URL.revokeObjectURL(sourceUrl);
      if (cutoutUrl && cutoutUrl.startsWith("blob:")) URL.revokeObjectURL(cutoutUrl);
    };
  }, [sourceUrl, cutoutUrl]);

  const runLocalBgRemoval = useCallback(async (input: Blob | File) => {
    setIsRemoving(true);
    setProgressText("Initializing local AI model (0 credits used)...");
    try {
      const { removeBackground } = await import("@imgly/background-removal");
      const resultBlob = await removeBackground(input, {
        progress: (key: string, current: number, total: number) => {
          if (total > 0) {
            const pct = Math.min(100, Math.round((current / total) * 100));
            setProgressText(`Processing locally (${key}): ${pct}%`);
          }
        },
      });
      const resultUrl = URL.createObjectURL(resultBlob);
      setCutoutUrl(resultUrl);
      setProgressText("");
    } catch {
      setError(
        "Local WASM model could not finish in this browser session. Showing original image on studio backdrop."
      );
      setCutoutUrl(null);
      setProgressText("");
    } finally {
      setIsRemoving(false);
    }
  }, []);

  const processFile = useCallback(
    async (file: File) => {
      setError(null);
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        setError("Unsupported format. Please upload PNG, JPG, or WEBP.");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError("File exceeds 15 MB limit.");
        return;
      }

      const objUrl = URL.createObjectURL(file);
      setSourceUrl(objUrl);
      setCutoutUrl(null);
      await runLocalBgRemoval(file);
    },
    [runLocalBgRemoval]
  );

  const loadSampleImage = useCallback(async () => {
    setError(null);
    setIsRemoving(true);
    setProgressText("Loading studio sample...");
    try {
      const res = await fetch("/samples/studio-shirt.jpg");
      const blob = await res.blob();
      const file = new File([blob], "studio-shirt.jpg", { type: "image/jpeg" });
      await processFile(file);
    } catch {
      setError("Could not load sample image.");
      setIsRemoving(false);
    }
  }, [processFile]);

  // Auto-load from Hero dropzone or ?sample=shirt
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("bground_pending_upload");
      if (raw) {
        sessionStorage.removeItem("bground_pending_upload");
        const parsed = JSON.parse(raw) as { name: string; type: string; dataUrl: string };
        fetch(parsed.dataUrl)
          .then((r) => r.blob())
          .then((b) => void processFile(new File([b], parsed.name, { type: parsed.type })));
        return;
      }
    } catch {
      // Ignore storage errors
    }
    if (initialSample === "shirt") {
      void loadSampleImage();
    }
  }, [initialSample, loadSampleImage, processFile]);

  const renderCompositeToCanvas = useCallback(
    (
      canvas: HTMLCanvasElement,
      targetPreset: AspectPreset,
      imgSrc: string
    ): Promise<void> => {
      return new Promise((resolve) => {
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve();

        canvas.width = targetPreset.width;
        canvas.height = targetPreset.height;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (backdrop !== "transparent") {
          ctx.fillStyle = backdrop;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        const img = new window.Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const padX = (canvas.width * paddingPct) / 100;
          const padY = (canvas.height * paddingPct) / 100;
          const availW = canvas.width - padX * 2;
          const availH = canvas.height - padY * 2;

          const scale = Math.min(availW / img.width, availH / img.height);
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          const drawX = (canvas.width - drawW) / 2;
          const drawY = (canvas.height - drawH) / 2;

          ctx.save();
          if (shadowStrength > 0 && backdrop !== "transparent") {
            ctx.shadowColor = `rgba(31, 27, 24, ${(shadowStrength / 100) * 0.35})`;
            ctx.shadowBlur = Math.round(canvas.width * 0.035);
            ctx.shadowOffsetY = Math.round(canvas.height * 0.018);
          }
          ctx.drawImage(img, drawX, drawY, drawW, drawH);
          ctx.restore();

          if (badgeText.trim()) {
            const text = badgeText.trim().slice(0, 32);
            const fontSize = Math.round(canvas.width * 0.032);
            ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
            const metrics = ctx.measureText(text);
            const pillPadX = fontSize * 0.9;
            const pillW = metrics.width + pillPadX * 2;
            const pillH = fontSize * 1.9;
            const pillX = canvas.width * 0.06;
            const pillY = canvas.height - pillH - canvas.height * 0.06;

            ctx.fillStyle = "#1F1B18";
            ctx.beginPath();
            ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
            ctx.fill();

            ctx.fillStyle = "#F7F4EE";
            ctx.textBaseline = "middle";
            ctx.fillText(text, pillX + pillPadX, pillY + pillH / 2 + 1);
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = imgSrc;
      });
    },
    [backdrop, paddingPct, shadowStrength, badgeText]
  );

  // Keep live preview canvas synced
  useEffect(() => {
    const activeSrc = cutoutUrl || sourceUrl;
    const canvas = previewCanvasRef.current;
    if (!canvas || !activeSrc) return;
    void renderCompositeToCanvas(canvas, preset, activeSrc);
  }, [sourceUrl, cutoutUrl, preset, renderCompositeToCanvas]);

  async function exportPreset(target: AspectPreset) {
    const activeSrc = cutoutUrl || sourceUrl;
    if (!activeSrc) return;
    setExportingId(target.id);
    setPreset(target);
    const offscreen = document.createElement("canvas");
    await renderCompositeToCanvas(offscreen, target, activeSrc);
    const link = document.createElement("a");
    link.download = `bground-${target.id}-${target.width}x${target.height}.png`;
    link.href = offscreen.toDataURL("image/png");
    link.click();
    setExportingId(null);
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      {/* 3-Step Linear Controls Column */}
      <div className="space-y-4 lg:col-span-5">
        {/* Step 01: Upload */}
        <div className="rounded-2xl border border-[#E2DBD0] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B85D3B]">
              01 Upload
            </span>
            <span className="rounded-full bg-[#4A6B5D]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#345044]">
              0 AI Credits
            </span>
          </div>

          <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#CFC6B8] bg-[#FAF8F4] px-4 py-5 text-center transition hover:border-[#B85D3B] hover:bg-[#F6F1E9]">
            <Upload className="h-5 w-5 text-[#B85D3B]" />
            <span className="mt-2 text-xs font-medium text-[#1F1B18]">
              Drop or choose PNG, JPG, WEBP
            </span>
            <span className="mt-0.5 text-[11px] text-[#8C8277]">Max 15 MB · Local WASM</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void processFile(f);
              }}
            />
          </label>

          <button
            type="button"
            onClick={() => void loadSampleImage()}
            disabled={isRemoving}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2DBD0] bg-white px-3 py-2 text-xs font-medium text-[#5E564E] transition hover:bg-[#EFEAE0] hover:text-[#1F1B18] disabled:opacity-50"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Load Studio Sample
          </button>

          {isRemoving && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#EFEAE0] px-3 py-2 text-xs text-[#1F1B18]">
              <Loader2 className="h-4 w-4 animate-spin text-[#B85D3B]" />
              <span>{progressText || "Removing background..."}</span>
            </div>
          )}

          {error && (
            <div className="mt-3 rounded-xl border border-[#B85D3B]/40 bg-[#B85D3B]/10 px-3 py-2 text-xs text-[#8F3E20]">
              {error}
            </div>
          )}
        </div>

        {/* Step 02: Refine & Format */}
        <div className="rounded-2xl border border-[#E2DBD0] bg-white p-5 space-y-4">
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#B85D3B]">
            02 Refine &amp; Format
          </span>

          <div>
            <p className="text-xs font-medium text-[#5E564E]">Studio Backdrop</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {BACKDROPS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBackdrop(b.color)}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    backdrop === b.color
                      ? "border-[#B85D3B] bg-[#B85D3B]/10 text-[#1F1B18]"
                      : "border-[#E2DBD0] bg-white text-[#5E564E]"
                  }`}
                >
                  <span
                    className={`h-3 w-3 rounded-full border border-[#CFC6B8] ${
                      b.color === "transparent" ? "bg-checkerboard" : ""
                    }`}
                    style={b.color !== "transparent" ? { backgroundColor: b.color } : undefined}
                  />
                  {b.label}
                </button>
              ))}
              <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E2DBD0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5E564E]">
                <input
                  type="color"
                  value={customColor}
                  onChange={(e) => {
                    setCustomColor(e.target.value);
                    setBackdrop(e.target.value);
                  }}
                  className="h-3 w-3 cursor-pointer border-0 bg-transparent p-0"
                />
                Custom
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-[#5E564E]">Padding</span>
                <span className="font-medium text-[#1F1B18]">{paddingPct}%</span>
              </div>
              <input
                type="range"
                min={2}
                max={28}
                value={paddingPct}
                onChange={(e) => setPaddingPct(Number(e.target.value))}
                className="mt-1 w-full accent-[#B85D3B]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-[#5E564E]">Shadow</span>
                <span className="font-medium text-[#1F1B18]">{shadowStrength}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                value={shadowStrength}
                onChange={(e) => setShadowStrength(Number(e.target.value))}
                className="mt-1 w-full accent-[#B85D3B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E564E]">
              Market Badge (optional)
            </label>
            <input
              type="text"
              maxLength={32}
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
              placeholder="Clean Studio · Ready to Ship"
              className="mt-1 w-full rounded-xl border border-[#E2DBD0] bg-[#FAF8F4] px-3 py-2 text-xs text-[#1F1B18] outline-none focus:border-[#B85D3B]"
            />
          </div>
        </div>

        {/* Step 03: Export */}
        <div className="rounded-2xl border border-[#E2DBD0] bg-white p-5 space-y-3">
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#B85D3B]">
            03 Export Market Sizes
          </span>
          <div className="grid gap-2 sm:grid-cols-3">
            {EXPORT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={!sourceUrl || exportingId === p.id}
                onClick={() => void exportPreset(p)}
                onMouseEnter={() => setPreset(p)}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition disabled:opacity-45 ${
                  preset.id === p.id
                    ? "border-[#1F1B18] bg-[#1F1B18] text-[#F7F4EE]"
                    : "border-[#E2DBD0] bg-[#FAF8F4] text-[#1F1B18] hover:border-[#B85D3B]"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-xs font-semibold">{p.ratioLabel}</span>
                  <Download className="h-3.5 w-3.5 opacity-80" />
                </div>
                <span className="mt-1 text-[11px] font-medium">{p.label}</span>
                <span className="text-[10px] opacity-75">
                  {p.width}×{p.height} px
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sticky Canvas Preview + Interactive Before/After Slider */}
      <div className="lg:col-span-7 lg:sticky lg:top-20">
        <div className="rounded-2xl border border-[#E2DBD0] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4">
            <div>
              <p className="text-sm font-semibold text-[#1F1B18]">
                {preset.label} Preview ({preset.width}×{preset.height} px)
              </p>
              <p className="text-xs text-[#6B6259]">
                {cutoutUrl
                  ? "Drag the slider below to compare Original vs. Studio Cutout."
                  : sourceUrl
                    ? "Original image loaded."
                    : "Upload an image or load the sample to start."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {EXPORT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    preset.id === p.id
                      ? "bg-[#1F1B18] text-[#F7F4EE]"
                      : "bg-[#FAF8F4] text-[#5E564E] hover:bg-[#EFEAE0]"
                  }`}
                >
                  {p.ratioLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mt-5 flex min-h-[420px] items-center justify-center overflow-hidden rounded-2xl border border-[#EAE4D9] bg-checkerboard p-4">
            {sourceUrl ? (
              <div className="relative flex max-h-[520px] items-center justify-center">
                {/* Processed Cutout / Backdrop Canvas */}
                <canvas
                  ref={previewCanvasRef}
                  className="max-h-[500px] max-w-full rounded-lg shadow-sm"
                  style={{ objectFit: "contain" }}
                />

                {/* Original overlay clipped by splitPct when cutout is ready */}
                {cutoutUrl && (
                  <>
                    <div
                      className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg"
                      style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                    >
                      <img
                        src={sourceUrl}
                        alt="Original before removal"
                        className="h-full w-full bg-[#FAF8F4] object-contain"
                      />
                    </div>
                    <div
                      className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-[#B85D3B] shadow-sm"
                      style={{ left: `${splitPct}%` }}
                    />
                  </>
                )}
              </div>
            ) : (
              <div className="py-20 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-[#B85D3B]" />
                <p className="mt-3 text-sm font-medium text-[#1F1B18]">
                  Sticky Studio Canvas Ready
                </p>
                <p className="mt-1 text-xs text-[#6B6259]">
                  Upload a product photo in Step 01 or click &quot;Load Studio Sample&quot;.
                </p>
              </div>
            )}
          </div>

          {sourceUrl && cutoutUrl && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#EAE4D9] bg-[#FAF8F4] px-4 py-2.5">
              <span className="text-[11px] font-semibold text-[#5E564E]">Before</span>
              <input
                type="range"
                min={0}
                max={100}
                value={splitPct}
                onChange={(e) => setSplitPct(Number(e.target.value))}
                aria-label="Before and After comparison slider"
                className="flex-1 accent-[#B85D3B]"
              />
              <span className="text-[11px] font-semibold text-[#4A6B5D]">After Cutout</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
