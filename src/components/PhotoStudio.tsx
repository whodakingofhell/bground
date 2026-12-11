"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { scanImageFileSafety } from "@/lib/fileGuard";
import { removePhotoBackground } from "@/lib/bgRemoval";
import {
  computeAlphaBoundingBox,
  getBestLearnedStyle,
  loadBGroundRlState,
  recordStyleReward,
  type StudioStyleSnapshot,
  type SubjectBounds,
} from "@/lib/studioRl";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";

type ExportFormat = "png" | "webp" | "jpeg";

const SAMPLE_PRESETS = [
  { id: "shirt", label: "Studio Shirt", path: "/samples/studio-shirt.jpg", type: "image/jpeg" },
  { id: "ceramic", label: "Ceramic Vase", path: "/samples/demo-ceramic.png", type: "image/png" },
  { id: "sneaker", label: "Sneaker", path: "/samples/demo-sneaker.png", type: "image/png" },
] as const;

type AspectPreset = {
  id: "marketplace" | "carousel" | "reel" | "native";
  label: string;
  platforms: string;
  ratioLabel: string;
  width: number;
  height: number;
};

const EXPORT_PRESETS: AspectPreset[] = [
  {
    id: "marketplace",
    label: "Marketplace",
    platforms: "Shopify, Etsy, Amazon",
    ratioLabel: "1:1",
    width: 1080,
    height: 1080,
  },
  {
    id: "carousel",
    label: "Carousel",
    platforms: "Instagram & LinkedIn",
    ratioLabel: "4:5",
    width: 1080,
    height: 1350,
  },
  {
    id: "reel",
    label: "Social Reels",
    platforms: "TikTok, Reels, Shorts",
    ratioLabel: "9:16",
    width: 1080,
    height: 1920,
  },
  {
    id: "native",
    label: "Original Cutout",
    platforms: "Native Resolution",
    ratioLabel: "Native",
    width: 1200,
    height: 1200,
  },
];

const BACKDROPS = [
  { id: "transparent", label: "Transparent", color: "transparent" },
  { id: "alabaster", label: "Warm Alabaster", color: "#F6F4EF" },
  { id: "linen", label: "Linen Stone", color: "#EAE4D9" },
  { id: "sage", label: "Soft Sage", color: "#E4ECE7" },
  { id: "clay", label: "Terracotta Clay", color: "#EFE0D8" },
  { id: "espresso", label: "Espresso", color: "#2B211B" },
];

const COLOR_GRADES = [
  { id: "natural", label: "Natural", css: "none" },
  { id: "warm_editorial", label: "Warm Editorial", css: "sepia(0.12) saturate(1.08) contrast(1.03)" },
  { id: "crisp_studio", label: "Crisp Studio", css: "contrast(1.12) brightness(1.03)" },
  { id: "film_matte", label: "Film Matte", css: "contrast(0.94) brightness(1.04) saturate(0.92)" },
  { id: "high_contrast", label: "High Contrast", css: "contrast(1.22) saturate(1.1)" },
  { id: "editorial_mono", label: "Editorial Mono", css: "grayscale(1) contrast(1.1)" },
];

const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function PhotoStudio({ initialSample }: { initialSample?: string | null }) {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [progressText, setProgressText] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const [canvasView, setCanvasView] = useState<"styled" | "compare" | "original">("styled");
  const [preset, setPreset] = useState<AspectPreset>(EXPORT_PRESETS[0]);
  const [backdrop, setBackdrop] = useState<string>("#F6F4EF");
  const [customColor, setCustomColor] = useState<string>("#F6F4EF");
  const [colorGrade, setColorGrade] = useState<string>("natural");
  const [featherPx, setFeatherPx] = useState<number>(1);
  const [paddingPct, setPaddingPct] = useState<number>(12);
  const [shadowStrength, setShadowStrength] = useState<number>(35);
  const [badgeText, setBadgeText] = useState<string>("");
  const [splitPct, setSplitPct] = useState<number>(50);
  const [pendingExport, setPendingExport] = useState<AspectPreset | null>(null);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [copiedCanvas, setCopiedCanvas] = useState(false);
  const [cutoutMode, setCutoutMode] = useState<"auto" | "smart_edge">("auto");
  const [sensitivity, setSensitivity] = useState<number>(38);
  const [activeEngine, setActiveEngine] = useState<"ai" | "smart_edge" | null>(null);
  const [decodedTick, setDecodedTick] = useState<number>(0);
  const [autoCenter, setAutoCenter] = useState<boolean>(true);
  const [batchFiles, setBatchFiles] = useState<File[]>([]);
  const [activeBatchIdx, setActiveBatchIdx] = useState<number>(0);
  const [learnedStyle, setLearnedStyle] = useState<{
    style: StudioStyleSnapshot;
    episodes: number;
    meanReward: number;
  } | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceImgRef = useRef<HTMLImageElement | null>(null);
  const cutoutImgRef = useRef<HTMLImageElement | null>(null);
  const subjectBoundsRef = useRef<SubjectBounds | null>(null);
  const sourceFileRef = useRef<File | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    setLearnedStyle(getBestLearnedStyle(loadBGroundRlState()));
  }, []);

  useEffect(() => {
    return () => {
      if (sourceUrl && sourceUrl.startsWith("blob:")) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (cutoutUrl && cutoutUrl.startsWith("blob:")) URL.revokeObjectURL(cutoutUrl);
    };
  }, [cutoutUrl]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const drawComposite = useCallback(
    (
      canvas: HTMLCanvasElement,
      targetPreset: AspectPreset,
      viewMode: "styled" | "compare" | "original",
      split: number
    ) => {
      const ctx = canvas.getContext("2d");
      const srcImg = sourceImgRef.current;
      const cutImg = cutoutImgRef.current;
      const activeImg = viewMode === "original" ? srcImg : cutImg || srcImg;
      if (!ctx || !activeImg) return;

      const outW =
        targetPreset.id === "native" ? activeImg.naturalWidth || 1200 : targetPreset.width;
      const outH =
        targetPreset.id === "native" ? activeImg.naturalHeight || 1200 : targetPreset.height;

      if (canvas.width !== outW) canvas.width = outW;
      if (canvas.height !== outH) canvas.height = outH;

      ctx.clearRect(0, 0, outW, outH);

      const padX = (outW * paddingPct) / 100;
      const padY = (outH * paddingPct) / 100;
      const availW = outW - padX * 2;
      const availH = outH - padY * 2;

      const useBounds =
        autoCenter && viewMode === "styled" && cutImg && activeImg === cutImg && subjectBoundsRef.current;
      const srcX = useBounds ? useBounds.sx : 0;
      const srcY = useBounds ? useBounds.sy : 0;
      const srcW = useBounds ? useBounds.sw : activeImg.width;
      const srcH = useBounds ? useBounds.sh : activeImg.height;

      const scale = Math.min(availW / srcW, availH / srcH);
      const drawW = srcW * scale;
      const drawH = srcH * scale;
      const drawX = (outW - drawW) / 2;
      const drawY = (outH - drawH) / 2;

      const drawStyledPass = () => {
        if (backdrop !== "transparent") {
          ctx.fillStyle = backdrop;
          ctx.fillRect(0, 0, outW, outH);
        }

        ctx.save();
        const gradeCss = COLOR_GRADES.find((g) => g.id === colorGrade)?.css || "none";
        const featherFilter = featherPx > 0 ? `blur(${featherPx * 0.25}px)` : "";
        const combinedFilter = [gradeCss !== "none" ? gradeCss : "", featherFilter]
          .filter(Boolean)
          .join(" ");
        if (combinedFilter) {
          ctx.filter = combinedFilter;
        }

        if (shadowStrength > 0 && backdrop !== "transparent") {
          ctx.shadowColor = `rgba(31, 27, 24, ${(shadowStrength / 100) * 0.35})`;
          ctx.shadowBlur = Math.round(outW * 0.035);
          ctx.shadowOffsetY = Math.round(outH * 0.018);
        }
        ctx.drawImage(activeImg, srcX, srcY, srcW, srcH, drawX, drawY, drawW, drawH);
        ctx.restore();

        if (badgeText.trim()) {
          const text = badgeText.trim().slice(0, 32);
          const fontSize = Math.round(outW * 0.032);
          ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
          const metrics = ctx.measureText(text);
          const pillPadX = fontSize * 0.9;
          const pillW = metrics.width + pillPadX * 2;
          const pillH = fontSize * 1.9;
          const pillX = outW * 0.06;
          const pillY = outH - pillH - outH * 0.06;

          ctx.fillStyle = "#1E1815";
          ctx.beginPath();
          ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
          ctx.fill();

          ctx.fillStyle = "#FDF5F0";
          ctx.textBaseline = "middle";
          ctx.fillText(text, pillX + pillPadX, pillY + pillH / 2 + 1);
        }
      };

      if (viewMode === "compare" && srcImg && cutImg) {
        const splitX = Math.round((outW * split) / 100);

        // Right side: Styled After Cutout
        ctx.save();
        ctx.beginPath();
        ctx.rect(splitX, 0, outW - splitX, outH);
        ctx.clip();
        drawStyledPass();
        ctx.restore();

        // Left side: Original Before (identical framing so zero glitch/jump)
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, splitX, outH);
        ctx.clip();
        ctx.fillStyle = "#FAF1EC";
        ctx.fillRect(0, 0, outW, outH);
        ctx.drawImage(srcImg, drawX, drawY, drawW, drawH);
        ctx.restore();

        // Crisp divider line
        ctx.fillStyle = "#A95A38";
        ctx.fillRect(Math.max(0, splitX - 2), 0, 4, outH);
      } else if (viewMode === "original" && srcImg) {
        ctx.fillStyle = "#FAF1EC";
        ctx.fillRect(0, 0, outW, outH);
        ctx.drawImage(srcImg, drawX, drawY, drawW, drawH);
      } else {
        drawStyledPass();
      }
    },
    [backdrop, colorGrade, featherPx, paddingPct, shadowStrength, badgeText, autoCenter]
  );

  // Decode images ONCE when URLs change (never re-decode on slider drags!)
  useEffect(() => {
    let cancelled = false;
    if (!sourceUrl) {
      sourceImgRef.current = null;
      return;
    }
    loadImageElement(sourceUrl)
      .then((img) => {
        if (cancelled) return;
        sourceImgRef.current = img;
        setDecodedTick((t) => t + 1);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [sourceUrl]);

  useEffect(() => {
    let cancelled = false;
    if (!cutoutUrl) {
      cutoutImgRef.current = null;
      subjectBoundsRef.current = null;
      return;
    }
    loadImageElement(cutoutUrl)
      .then((img) => {
        if (cancelled) return;
        cutoutImgRef.current = img;
        subjectBoundsRef.current = computeAlphaBoundingBox(img);
        setDecodedTick((t) => t + 1);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cutoutUrl]);

  // Smooth 60fps redraw on any slider/button adjustment or image decode
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || (!sourceImgRef.current && !cutoutImgRef.current)) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      drawComposite(canvas, preset, canvasView, splitPct);
    });
  }, [preset, canvasView, splitPct, drawComposite, decodedTick]);

  const runLocalBgRemoval = useCallback(
    async (
      input: Blob | File,
      modeOverride?: "auto" | "smart_edge",
      sensitivityOverride?: number
    ) => {
      setIsRemoving(true);
      setError(null);
      setProgressText("Capturing foreground subject (0 credits used)...");
      try {
        const result = await removePhotoBackground(input, {
          mode: modeOverride ?? cutoutMode,
          sensitivity: sensitivityOverride ?? sensitivity,
          onProgress: setProgressText,
        });
        const resultUrl = URL.createObjectURL(result.blob);
        setCutoutUrl(resultUrl);
        setActiveEngine(result.engine);
        setCanvasView("styled");
        setProgressText("");
      } catch {
        setError("Could not separate the background from this image. Try adjusting Edge Sensitivity.");
        setCutoutUrl(null);
        setActiveEngine(null);
        setProgressText("");
      } finally {
        setIsRemoving(false);
      }
    },
    [cutoutMode, sensitivity]
  );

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
      const safety = await scanImageFileSafety(file, MAX_IMAGE_BYTES);
      if (!safety.safe) {
        setError(safety.reason || "Security Guard blocked this file.");
        return;
      }

      sourceFileRef.current = file;
      const objUrl = URL.createObjectURL(file);
      setSourceUrl(objUrl);
      setCutoutUrl(null);
      setActiveEngine(null);
      await runLocalBgRemoval(file);
    },
    [runLocalBgRemoval]
  );

  const loadSampleImage = useCallback(
    async (sampleId: string = "shirt") => {
      const sample = SAMPLE_PRESETS.find((s) => s.id === sampleId) ?? SAMPLE_PRESETS[0];
      setError(null);
      setIsRemoving(true);
      setProgressText(`Loading ${sample.label} sample...`);
      try {
        const res = await fetch(sample.path);
        const blob = await res.blob();
        const file = new File([blob], `${sample.id}.${sample.type === "image/png" ? "png" : "jpg"}`, {
          type: sample.type,
        });
        await processFile(file);
      } catch {
        setError("Could not load sample image.");
        setIsRemoving(false);
      }
    },
    [processFile]
  );

  // Global Ctrl+V clipboard image paste inside Studio
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            e.preventDefault();
            void processFile(f);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [processFile]);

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
    if (initialSample) {
      void loadSampleImage(initialSample);
    }
  }, [initialSample, loadSampleImage, processFile]);

  function renderOffscreenExport(targetPreset: AspectPreset, fmt: ExportFormat): HTMLCanvasElement {
    const offscreen = document.createElement("canvas");
    if (fmt === "jpeg" && backdrop === "transparent") {
      // Fill JPG with crisp white so transparent pixels never turn black
      const outW = targetPreset.id === "native" ? (cutoutImgRef.current?.naturalWidth || 1200) : targetPreset.width;
      const outH = targetPreset.id === "native" ? (cutoutImgRef.current?.naturalHeight || 1200) : targetPreset.height;
      offscreen.width = outW;
      offscreen.height = outH;
      const ctx = offscreen.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, outW, outH);
      }
    }
    drawComposite(offscreen, targetPreset, "styled", 100);
    return offscreen;
  }

  function confirmAndDownload() {
    if (!pendingExport) return;
    const fmt = exportFormat;
    const mime = fmt === "webp" ? "image/webp" : fmt === "jpeg" ? "image/jpeg" : "image/png";
    const ext = fmt === "jpeg" ? "jpg" : fmt;
    const offscreen = renderOffscreenExport(pendingExport, fmt);
    const filename = `bground-${pendingExport.id}-${offscreen.width}x${offscreen.height}.${ext}`;
    // RL Positive Reward (+1.0) on successful export
    const nextRl = recordStyleReward(
      { backdrop, colorGrade, shadowStrength, paddingPct, featherPx, exportFormat: fmt },
      1.0
    );
    setLearnedStyle(getBestLearnedStyle(nextRl));

    offscreen.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = filename;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      },
      mime,
      fmt === "png" ? undefined : 0.92
    );
    setPendingExport(null);
  }

  async function copyExportToClipboard() {
    if (!pendingExport) return;
    const offscreen = renderOffscreenExport(pendingExport, "png");
    offscreen.toBlob(async (blob) => {
      if (!blob) return;
      try {
        if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          const nextRl = recordStyleReward(
            { backdrop, colorGrade, shadowStrength, paddingPct, featherPx, exportFormat },
            1.0
          );
          setLearnedStyle(getBestLearnedStyle(nextRl));
          setCopiedCanvas(true);
          setTimeout(() => setCopiedCanvas(false), 1800);
        }
      } catch {
        setError("Clipboard image copy requires HTTPS and Chrome/Edge.");
      }
    }, "image/png");
  }

  function applyLearnedRlStyle() {
    if (!learnedStyle) return;
    const s = learnedStyle.style;
    setBackdrop(s.backdrop);
    setColorGrade(s.colorGrade);
    setShadowStrength(s.shadowStrength);
    setPaddingPct(s.paddingPct);
    setFeatherPx(s.featherPx);
    setExportFormat(s.exportFormat);
    if (canvasView === "original") setCanvasView("styled");
  }

  function handleBatchSelect(files: FileList | null) {
    if (!files || files.length === 0) return;
    const picked = Array.from(files).slice(0, 5);
    setBatchFiles(picked);
    setActiveBatchIdx(0);
    void processFile(picked[0]);
  }

  function resetAdjustments() {
    if (sourceUrl) {
      const nextRl = recordStyleReward(
        { backdrop, colorGrade, shadowStrength, paddingPct, featherPx, exportFormat },
        -0.4
      );
      setLearnedStyle(getBestLearnedStyle(nextRl));
    }
    setBackdrop("#F6F4EF");
    setColorGrade("natural");
    setFeatherPx(1);
    setPaddingPct(12);
    setShadowStrength(35);
    setBadgeText("");
  }

  return (
    <>
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Sticky Canvas Preview + View Tabs + Unified Glitch-Free Before/After Slider */}
        <div className="lg:col-span-7 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-[#E3DBD5] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4ECE7] pb-4">
              <div className="inline-flex rounded-xl border border-[#E3DBD5] bg-[#FAF1EC] p-1">
                {[
                  { id: "styled", label: "Styled Canvas" },
                  { id: "compare", label: "Before / After" },
                  { id: "original", label: "Original" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCanvasView(tab.id as "styled" | "compare" | "original")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      canvasView === tab.id
                        ? "bg-white text-[#1E1815] shadow-xs"
                        : "text-[#625952] hover:text-[#1E1815]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <span className="text-xs font-medium text-[#6B6259]">
                {preset.label} ·{" "}
                {preset.id === "native" ? "Native px" : `${preset.width} × ${preset.height} px`}
              </span>
            </div>

            <div className="relative mt-4 flex min-h-[270px] items-center justify-center overflow-hidden rounded-2xl border border-[#EAE4D9] bg-checkerboard p-3 sm:mt-5 sm:min-h-[420px] sm:p-4">
              {sourceUrl ? (
                <canvas
                  ref={previewCanvasRef}
                  className="vt-studio-preview max-h-[360px] max-w-full rounded-lg shadow-sm sm:max-h-[500px]"
                  style={{ objectFit: "contain" }}
                />
              ) : (
                <div className="py-20 text-center">
                  <Sparkles className="mx-auto h-8 w-8 text-[#84492E]" />
                  <p className="mt-3 text-sm font-medium text-[#1E1815]">
                    Sticky Studio Canvas Ready
                  </p>
                  <p className="mt-1 text-xs text-[#6B6259]">
                    Upload a photo in Step 01 or click &quot;Load Studio Sample&quot;.
                  </p>
                </div>
              )}
            </div>

            {sourceUrl && cutoutUrl && canvasView === "compare" && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#EAE4D9] bg-[#FAF1EC] px-4 py-2.5">
                <span className="text-[11px] font-semibold text-[#625952]">Before</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={splitPct}
                  onChange={(e) => setSplitPct(Number(e.target.value))}
                  aria-label="Before and After comparison slider"
                  className="flex-1 cursor-pointer accent-[#A95A38]"
                />
                <span className="text-[11px] font-semibold text-[#4A6B5D]">After Cutout</span>
              </div>
            )}
          </div>
        </div>

        {/* 3-Step Linear Controls Column */}
        <div className="space-y-4 lg:col-span-5">
          {/* 01 Upload */}
          <div className="rounded-2xl border border-[#E3DBD5] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#84492E]">
                01 Upload
              </span>
              <span className="rounded-full bg-[#4A6B5D]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#345044]">
                0 AI Credits
              </span>
            </div>

            <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#CFC6B8] bg-[#FAF1EC] px-4 py-4 text-center transition hover:border-[#A95A38]">
              <Upload className="h-5 w-5 text-[#84492E]" />
              <span className="mt-1.5 text-xs font-medium text-[#1E1815]">
                Drop up to 5 photos, browse, or press Ctrl+V
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="hidden"
                onChange={(e) => handleBatchSelect(e.target.files)}
              />
            </label>

            {batchFiles.length > 1 && (
              <div className="mt-2.5 rounded-xl border border-[#EAE4D9] bg-[#FAF1EC] p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#1E1815]">
                    Batch Queue ({activeBatchIdx + 1}/{batchFiles.length})
                  </span>
                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={() => {
                      const next = (activeBatchIdx + 1) % batchFiles.length;
                      setActiveBatchIdx(next);
                      void processFile(batchFiles[next]);
                    }}
                    className="font-semibold text-[#84492E] hover:underline disabled:opacity-50"
                  >
                    Next Photo →
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {batchFiles.map((f, idx) => (
                    <button
                      key={`${f.name}-${idx}`}
                      type="button"
                      disabled={isRemoving}
                      onClick={() => {
                        setActiveBatchIdx(idx);
                        void processFile(f);
                      }}
                      className={`max-w-[115px] truncate rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                        idx === activeBatchIdx
                          ? "border-[#1E1815] bg-[#1E1815] text-[#FDF5F0]"
                          : "border-[#E3DBD5] bg-white text-[#625952] hover:border-[#A95A38]"
                      }`}
                    >
                      {idx + 1}. {f.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {SAMPLE_PRESETS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => void loadSampleImage(sample.id)}
                  disabled={isRemoving}
                  className="flex items-center justify-center gap-1 rounded-xl border border-[#E3DBD5] bg-white px-2 py-2 text-[11px] font-medium text-[#625952] transition hover:border-[#A95A38] hover:bg-[#F4ECE7] hover:text-[#1E1815] disabled:opacity-50"
                >
                  <ImageIcon className="h-3 w-3 shrink-0" />
                  <span className="truncate">{sample.label}</span>
                </button>
              ))}
            </div>

            {isRemoving && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#F4ECE7] px-3 py-2 text-xs text-[#1E1815]">
                <Loader2 className="h-4 w-4 animate-spin text-[#84492E]" />
                <span>{progressText || "Removing background..."}</span>
              </div>
            )}

            {sourceUrl && (
              <div className="mt-3 rounded-xl border border-[#EAE4D9] bg-[#FAF1EC] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#1E1815]">
                    Cutout Mode {activeEngine ? `(${activeEngine === "ai" ? "AI Subject" : "Smart Edge"})` : ""}
                  </span>
                  <div className="inline-flex rounded-lg border border-[#E3DBD5] bg-white p-0.5">
                    {[
                      { id: "auto", label: "Auto AI" },
                      { id: "smart_edge", label: "Smart Edge" },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={isRemoving}
                        onClick={() => {
                          const nextMode = m.id as "auto" | "smart_edge";
                          setCutoutMode(nextMode);
                          if (sourceFileRef.current) {
                            void runLocalBgRemoval(sourceFileRef.current, nextMode, sensitivity);
                          }
                        }}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                          cutoutMode === m.id
                            ? "bg-[#1E1815] text-[#FDF5F0]"
                            : "text-[#625952] hover:text-[#1E1815]"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {cutoutMode === "smart_edge" && (
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-[#625952]">Edge Sensitivity</span>
                    <input
                      aria-label="Edge sensitivity"
                      type="range"
                      min={15}
                      max={85}
                      value={sensitivity}
                      onChange={(e) => setSensitivity(Number(e.target.value))}
                      onMouseUp={() => {
                        if (sourceFileRef.current) {
                          void runLocalBgRemoval(sourceFileRef.current, "smart_edge", sensitivity);
                        }
                      }}
                      onTouchEnd={() => {
                        if (sourceFileRef.current) {
                          void runLocalBgRemoval(sourceFileRef.current, "smart_edge", sensitivity);
                        }
                      }}
                      className="flex-1 cursor-pointer accent-[#A95A38]"
                    />
                    <span className="w-7 text-right text-[11px] font-medium">{sensitivity}</span>
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="mt-3 rounded-xl border border-[#A95A38]/40 bg-[#A95A38]/10 px-3 py-2 text-xs text-[#84492E]">
                {error}
              </div>
            )}
          </div>

          {/* 02 Refine & Format */}
          <div className="rounded-2xl border border-[#E3DBD5] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#84492E]">
                02 Refine &amp; Format
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoCenter((v) => !v)}
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                    autoCenter
                      ? "border-[#4A6B5D] bg-[#4A6B5D]/15 text-[#345044]"
                      : "border-[#E3DBD5] bg-white text-[#6B6259]"
                  }`}
                  title="Automatically crops transparent margins and centers your product"
                >
                  Auto-Center: {autoCenter ? "ON" : "OFF"}
                </button>
                <button
                  type="button"
                  onClick={resetAdjustments}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B6259] hover:text-[#1E1815]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
            </div>

            {learnedStyle && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#4A6B5D]/35 bg-[#4A6B5D]/10 px-3 py-2 text-[11px]">
                <span className="text-[#1E1815]">
                  <strong>Saved Store Preset</strong> (from your last export)
                </span>
                <button
                  type="button"
                  onClick={applyLearnedRlStyle}
                  className="rounded-lg bg-[#1E1815] px-2.5 py-1 text-[10px] font-semibold text-[#FDF5F0] hover:opacity-90"
                >
                  Apply Saved Look
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-2.5">
              <div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#625952]">Feather</span>
                  <span className="font-medium">{featherPx}px</span>
                </div>
                <input
                  aria-label="Feather"
                  type="range"
                  min={0}
                  max={6}
                  value={featherPx}
                  onChange={(e) => setFeatherPx(Number(e.target.value))}
                  className="mt-1 w-full cursor-pointer accent-[#A95A38]"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#625952]">Padding</span>
                  <span className="font-medium">{paddingPct}%</span>
                </div>
                <input
                  aria-label="Padding"
                  type="range"
                  min={2}
                  max={28}
                  value={paddingPct}
                  onChange={(e) => setPaddingPct(Number(e.target.value))}
                  className="mt-1 w-full cursor-pointer accent-[#A95A38]"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#625952]">Shadow</span>
                  <span className="font-medium">{shadowStrength}%</span>
                </div>
                <input
                  aria-label="Shadow strength"
                  type="range"
                  min={0}
                  max={80}
                  value={shadowStrength}
                  onChange={(e) => setShadowStrength(Number(e.target.value))}
                  className="mt-1 w-full cursor-pointer accent-[#A95A38]"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#625952]">Backdrop</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BACKDROPS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setBackdrop(b.color);
                      if (canvasView === "original") setCanvasView("styled");
                    }}
                    title={b.label}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      backdrop === b.color
                        ? "border-[#A95A38] bg-[#A95A38]/15 text-[#1E1815]"
                        : "border-[#E3DBD5] bg-white text-[#625952]"
                    }`}
                  >
                    <span
                      className={`h-3 w-3 rounded-full border border-[#8C8277] ${
                        b.color === "transparent" ? "bg-checkerboard" : ""
                      }`}
                      style={b.color !== "transparent" ? { backgroundColor: b.color } : undefined}
                    />
                    {b.label}
                  </button>
                ))}
                <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E3DBD5] bg-white px-2.5 py-1 text-[11px] font-medium text-[#625952]">
                  <input
                    type="color"
                    value={customColor}
                    onChange={(e) => {
                      setCustomColor(e.target.value);
                      setBackdrop(e.target.value);
                      if (canvasView === "original") setCanvasView("styled");
                    }}
                    className="h-3 w-3 cursor-pointer border-0 bg-transparent p-0"
                  />
                  Custom
                </label>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#625952]">Color Grade Filter</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COLOR_GRADES.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setColorGrade(g.id);
                      if (canvasView === "original") setCanvasView("styled");
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      colorGrade === g.id
                        ? "border-[#1E1815] bg-[#1E1815] text-[#FDF5F0]"
                        : "border-[#E3DBD5] bg-[#FAF1EC] text-[#625952] hover:bg-[#F4ECE7]"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#625952]">
                Market Badge (optional)
              </label>
              <input
                type="text"
                maxLength={32}
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="Clean Studio · Ready to Ship"
                className="mt-1 w-full rounded-xl border border-[#E3DBD5] bg-[#FAF1EC] px-3 py-2 text-xs text-[#1E1815] outline-none focus:border-[#A95A38]"
              />
            </div>
          </div>

          {/* 03 Export (Confirms before saving & warns about irreversible flatten) */}
          <div className="rounded-2xl border border-[#E3DBD5] bg-white p-5 space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#84492E]">
              03 Export Target Format
            </span>
            <div className="grid grid-cols-2 gap-2">
              {EXPORT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={!sourceUrl}
                  onClick={() => {
                    setPreset(p);
                    setPendingExport(p);
                  }}
                  onMouseEnter={() => setPreset(p)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition disabled:opacity-45 ${
                    preset.id === p.id
                      ? "border-[#1E1815] bg-[#1E1815] text-[#FDF5F0]"
                      : "border-[#E3DBD5] bg-[#FAF1EC] text-[#1E1815] hover:border-[#A95A38]"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-xs font-semibold">{p.label}</span>
                    <span className="text-[11px] font-semibold opacity-80">{p.ratioLabel}</span>
                  </div>
                  <span className="mt-0.5 text-[10px] opacity-75">{p.platforms}</span>
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium opacity-90">
                    <Download className="h-3 w-3" />
                    {p.id === "native" ? "Native px" : `${p.width}×${p.height} px`}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Export Confirmation & Warning Modal */}
      {pendingExport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="bground-modal-in w-full max-w-md rounded-2xl border border-[#E3DBD5] bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#A95A38]/15 text-[#84492E]">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-[#1E1815]">
                  Confirm Save &amp; Download ({pendingExport.label})
                </h3>
                <p className="mt-1 text-xs text-[#625952]">
                  Target format: <strong>{pendingExport.ratioLabel}</strong> (
                  {pendingExport.id === "native"
                    ? "Native Resolution"
                    : `${pendingExport.width} × ${pendingExport.height} px`}
                  )
                </p>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-xs font-medium text-[#625952]">Choose File Format</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { id: "png" as ExportFormat, label: "PNG", note: "Transparent / Lossless" },
                  { id: "webp" as ExportFormat, label: "WEBP", note: "Fast Web / Small Size" },
                  { id: "jpeg" as ExportFormat, label: "JPG", note: "Marketplace Standard" },
                ].map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setExportFormat(fmt.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      exportFormat === fmt.id
                        ? "border-[#1E1815] bg-[#1E1815] text-[#FDF5F0]"
                        : "border-[#E3DBD5] bg-[#FAF1EC] text-[#1E1815] hover:border-[#A95A38]"
                    }`}
                  >
                    <div className="text-xs font-semibold">{fmt.label}</div>
                    <div className="mt-0.5 text-[10px] opacity-75">{fmt.note}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3.5 rounded-xl border border-[#A95A38]/35 bg-[#A95A38]/10 p-3 text-xs leading-relaxed text-[#84492E]">
              <strong>Note:</strong> Exported images are flattened with your chosen backdrop and
              shadow. Keep your original file if you want to try other styles later.
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingExport(null)}
                className="rounded-xl border border-[#E3DBD5] bg-white px-3.5 py-2 text-xs font-medium text-[#625952] hover:bg-[#F4ECE7]"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => void copyExportToClipboard()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E1815] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E1815] hover:bg-[#FAF1EC]"
              >
                {copiedCanvas ? <Check className="h-3.5 w-3.5 text-[#4A6B5D]" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCanvas ? "Copied!" : "Copy Image"}
              </button>
              <button
                type="button"
                onClick={confirmAndDownload}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A95A38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#84492E]"
              >
                <Download className="h-3.5 w-3.5" />
                Download {exportFormat.toUpperCase()}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
