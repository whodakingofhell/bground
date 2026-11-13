"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Image as ImageIcon, Loader2, Sparkles, Upload, Eraser } from "lucide-react";

type AspectPreset = {
  id: string;
  label: string;
  ratioLabel: string;
  width: number;
  height: number;
};

const ASPECT_PRESETS: AspectPreset[] = [
  { id: "marketplace", label: "Marketplace", ratioLabel: "1:1", width: 1080, height: 1080 },
  { id: "carousel", label: "Carousel", ratioLabel: "4:5", width: 1080, height: 1350 },
  { id: "reel", label: "Reel Cover", ratioLabel: "9:16", width: 1080, height: 1920 },
  { id: "banner", label: "Wide Banner", ratioLabel: "16:9", width: 1920, height: 1080 },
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

export function PhotoStudio() {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [progressText, setProgressText] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const [preset, setPreset] = useState<AspectPreset>(ASPECT_PRESETS[1]); // 4:5 Carousel default
  const [backdrop, setBackdrop] = useState<string>("#F6F4EF");
  const [customColor, setCustomColor] = useState<string>("#F6F4EF");
  const [paddingPct, setPaddingPct] = useState<number>(12);
  const [shadowStrength, setShadowStrength] = useState<number>(35);
  const [badgeText, setBadgeText] = useState<string>("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (sourceUrl && sourceUrl.startsWith("blob:")) URL.revokeObjectURL(sourceUrl);
      if (cutoutUrl && cutoutUrl.startsWith("blob:")) URL.revokeObjectURL(cutoutUrl);
    };
  }, [sourceUrl, cutoutUrl]);

  async function processFile(file: File) {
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
  }

  async function loadSampleImage() {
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
  }

  async function runLocalBgRemoval(input: Blob | File) {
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
  }

  // Render composite preview to canvas whenever settings or image change
  useEffect(() => {
    const activeSrc = cutoutUrl || sourceUrl;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = preset.width;
    canvas.height = preset.height;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (backdrop !== "transparent") {
      ctx.fillStyle = backdrop;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (!activeSrc) return;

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
    };
    img.src = activeSrc;
  }, [sourceUrl, cutoutUrl, preset, backdrop, paddingPct, shadowStrength, badgeText]);

  function handleExportPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `bground-${preset.id}-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Controls Column */}
      <div className="space-y-5 lg:col-span-4">
        <div className="rounded-2xl border border-[#E2DBD0] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1F1B18]">1. Upload Product Photo</h2>
            <span className="rounded-full bg-[#4A6B5D]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#345044]">
              0 AI Credits
            </span>
          </div>

          <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#CFC6B8] bg-[#FAF8F4] px-4 py-6 text-center transition hover:border-[#B85D3B] hover:bg-[#F6F1E9]">
            <Upload className="h-5 w-5 text-[#B85D3B]" />
            <span className="mt-2 text-xs font-medium text-[#1F1B18]">
              Choose PNG, JPG, or WEBP
            </span>
            <span className="mt-0.5 text-[11px] text-[#8C8277]">Max 15 MB · Processed locally</span>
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
            onClick={loadSampleImage}
            disabled={isRemoving}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2DBD0] bg-white px-3 py-2 text-xs font-medium text-[#5E564E] transition hover:bg-[#EFEAE0] hover:text-[#1F1B18] disabled:opacity-50"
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

        <div className="rounded-2xl border border-[#E2DBD0] bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#1F1B18]">2. Market Format &amp; Backdrop</h2>

          <div>
            <p className="text-xs font-medium text-[#5E564E]">Export Preset</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {ASPECT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                    preset.id === p.id
                      ? "border-[#1F1B18] bg-[#1F1B18] text-[#F7F4EE]"
                      : "border-[#E2DBD0] bg-[#FAF8F4] text-[#1F1B18] hover:bg-[#EFEAE0]"
                  }`}
                >
                  <span className="block font-semibold">{p.label}</span>
                  <span className="opacity-75">{p.ratioLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#5E564E]">Studio Backdrop</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {BACKDROPS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBackdrop(b.color)}
                  title={b.label}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    backdrop === b.color
                      ? "border-[#B85D3B] bg-[#B85D3B]/10 text-[#1F1B18]"
                      : "border-[#E2DBD0] bg-white text-[#5E564E]"
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full border border-[#CFC6B8] ${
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
                  className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                />
                Custom
              </label>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-[#5E564E]">Studio Padding</span>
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
                <span className="text-[#5E564E]">Natural Contact Shadow</span>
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

            <div>
              <label className="block text-xs font-medium text-[#5E564E]">
                Optional Market Badge (e.g. &quot;New Drop · \$29&quot;)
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
        </div>
      </div>

      {/* Canvas Preview Column */}
      <div className="lg:col-span-8">
        <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E2DBD0] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4">
            <div>
              <p className="text-sm font-semibold text-[#1F1B18]">
                Studio Canvas — {preset.label} ({preset.width}×{preset.height})
              </p>
              <p className="text-xs text-[#6B6259]">
                {cutoutUrl
                  ? "Background cleared locally. Ready for market export."
                  : sourceUrl
                    ? "Original image loaded."
                    : "Upload a product photo or load the sample to begin."}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {cutoutUrl && sourceUrl && (
                <button
                  type="button"
                  onClick={() => setCutoutUrl(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2DBD0] px-3 py-2 text-xs font-medium text-[#5E564E] hover:bg-[#EFEAE0]"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  Compare Original
                </button>
              )}
              <button
                type="button"
                onClick={handleExportPng}
                disabled={!sourceUrl}
                className="inline-flex items-center gap-2 rounded-xl bg-[#B85D3B] px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-[#9E4C2E] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                Export PNG
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-1 items-center justify-center rounded-2xl border border-[#EAE4D9] bg-checkerboard p-4">
            {sourceUrl ? (
              <canvas
                ref={canvasRef}
                className="max-h-[540px] max-w-full rounded-lg shadow-sm"
                style={{ objectFit: "contain" }}
              />
            ) : (
              <div className="py-20 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-[#B85D3B]" />
                <p className="mt-3 text-sm font-medium text-[#1F1B18]">
                  Your zero-credit studio canvas is ready
                </p>
                <p className="mt-1 text-xs text-[#6B6259]">
                  Upload any item photo on the left or click &quot;Load Studio Sample&quot;.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
