"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Film, Loader2, Play, Square, Upload } from "lucide-react";
import { scanVideoFileSafety } from "@/lib/fileGuard";

type TransitionId = "crossfade" | "zoom" | "slide" | "curtain" | "none";
type FilterId = "clean" | "warm_film" | "crisp" | "matte" | "golden";

const TRANSITIONS: { id: TransitionId; label: string; desc: string }[] = [
  { id: "crossfade", label: "Smooth Crossfade", desc: "Gentle studio fade in & out" },
  { id: "zoom", label: "Editorial Zoom", desc: "Subtle Ken Burns push-in" },
  { id: "slide", label: "Warm Slide", desc: "Clean horizontal reveal" },
  { id: "curtain", label: "Curtain Reveal", desc: "Centered editorial opening" },
  { id: "none", label: "Direct Cut", desc: "No transition" },
];

const FILTERS: { id: FilterId; label: string; css: string }[] = [
  { id: "clean", label: "Clean Studio", css: "none" },
  { id: "warm_film", label: "Warm Film", css: "sepia(0.14) saturate(1.1) contrast(1.04)" },
  { id: "crisp", label: "Crisp Contrast", css: "contrast(1.14) saturate(1.08)" },
  { id: "matte", label: "Soft Matte", css: "contrast(0.94) brightness(1.05) saturate(0.95)" },
  { id: "golden", label: "Golden Hour", css: "sepia(0.22) brightness(1.04) saturate(1.18)" },
];

const REEL_TEMPLATES: {
  id: string;
  name: string;
  tag: string;
  transition: TransitionId;
  filter: FilterId;
  clipLength: number;
  headline: string;
  priceTag: string;
}[] = [
  {
    id: "product_drop",
    name: "Product Drop",
    tag: "Zoom · Warm Film",
    transition: "zoom",
    filter: "warm_film",
    clipLength: 8,
    headline: "New Studio Drop",
    priceTag: "Limited Run",
  },
  {
    id: "flash_sale",
    name: "Flash Sale",
    tag: "Slide · Crisp",
    transition: "slide",
    filter: "crisp",
    clipLength: 6,
    headline: "24-Hour Flash Sale",
    priceTag: "Save 20% Today",
  },
  {
    id: "luxury",
    name: "Luxury Showcase",
    tag: "Curtain · Golden",
    transition: "curtain",
    filter: "golden",
    clipLength: 10,
    headline: "Handcrafted Edition",
    priceTag: "Ready to Ship",
  },
  {
    id: "unboxing",
    name: "Unboxing Story",
    tag: "Crossfade · Matte",
    transition: "crossfade",
    filter: "matte",
    clipLength: 12,
    headline: "Fresh Out of the Box",
    priceTag: "In Stock",
  },
  {
    id: "clean_catalog",
    name: "Clean Catalog",
    tag: "Direct · Clean",
    transition: "none",
    filter: "clean",
    clipLength: 5,
    headline: "Studio Collection",
    priceTag: "Shop Now",
  },
];

const ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const MAX_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB

export function ReelStudio({ initialSample }: { initialSample?: string | null }) {
  const [videoUrl, setVideoUrl] = useState<string | null>(
    initialSample === "reel" ? "/samples/case-opening-reel.mp4" : null
  );
  const [videoDuration, setVideoDuration] = useState<number>(10);
  const [startSec, setStartSec] = useState<number>(0);
  const [clipLength, setClipLength] = useState<number>(8);
  const [transition, setTransition] = useState<TransitionId>("crossfade");
  const [filter, setFilter] = useState<FilterId>("warm_film");
  const [headline, setHeadline] = useState<string>("Studio Drop · Limited Run");
  const [priceTag, setPriceTag] = useState<string>("Ready Now");
  const [activeTemplate, setActiveTemplate] = useState<string | null>(null);

  function applyTemplate(tpl: (typeof REEL_TEMPLATES)[number]) {
    setActiveTemplate(tpl.id);
    setTransition(tpl.transition);
    setFilter(tpl.filter);
    setClipLength(Math.min(tpl.clipLength, Math.max(1, Math.floor(videoDuration))));
    setHeadline(tpl.headline);
    setPriceTag(tpl.priceTag);
  }

  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (videoUrl && videoUrl.startsWith("blob:")) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  async function handleFileChange(file: File) {
    setError(null);
    if (!ALLOWED_VIDEO_TYPES.has(file.type)) {
      setError("Please upload MP4, WEBM, or MOV.");
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setError("Video exceeds 60 MB limit.");
      return;
    }
    const safety = await scanVideoFileSafety(file, MAX_VIDEO_BYTES);
    if (!safety.safe) {
      setError(safety.reason || "Security Guard blocked this video.");
      return;
    }
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
  }

  function loadSampleVideo(src = "/samples/case-opening-reel.mp4") {
    setError(null);
    setVideoUrl(src);
  }

  function drawFrameToCanvas() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 720;
    const H = 1280;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    const elapsed = Math.max(0, video.currentTime - startSec);
    const activeFilter = FILTERS.find((f) => f.id === filter)?.css || "none";

    ctx.fillStyle = "#1F1B18";
    ctx.fillRect(0, 0, W, H);

    // Compute transition transforms
    const introDur = 0.85;
    const tNorm = Math.min(1, elapsed / introDur);
    let alpha = 1;
    let zoom = 1;
    let offsetX = 0;

    if (transition === "crossfade") {
      alpha = tNorm;
    } else if (transition === "zoom") {
      zoom = 1.12 - 0.12 * tNorm;
      alpha = Math.min(1, tNorm * 1.4);
    } else if (transition === "slide") {
      offsetX = (1 - tNorm) * W * 0.35;
      alpha = tNorm;
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.filter = activeFilter;

    // Cover-fit 9:16
    const vw = video.videoWidth || 720;
    const vh = video.videoHeight || 1280;
    const scale = Math.max(W / vw, H / vh) * zoom;
    const drawW = vw * scale;
    const drawH = vh * scale;
    const drawX = (W - drawW) / 2 + offsetX;
    const drawY = (H - drawH) / 2;

    ctx.drawImage(video, drawX, drawY, drawW, drawH);
    ctx.restore();

    if (transition === "curtain" && tNorm < 1) {
      const curtainW = ((1 - tNorm) * W) / 2;
      ctx.fillStyle = "#F7F4EE";
      ctx.fillRect(0, 0, curtainW, H);
      ctx.fillRect(W - curtainW, 0, curtainW, H);
    }

    // Warm subtle bottom gradient for legibility
    const grad = ctx.createLinearGradient(0, H * 0.68, 0, H);
    grad.addColorStop(0, "rgba(31, 27, 24, 0)");
    grad.addColorStop(1, "rgba(31, 27, 24, 0.72)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.68, W, H * 0.32);

    // Editorial overlays
    if (priceTag.trim()) {
      const tag = priceTag.trim().slice(0, 24);
      ctx.font = "600 22px system-ui, sans-serif";
      const tw = ctx.measureText(tag).width + 36;
      ctx.fillStyle = "#B85D3B";
      ctx.beginPath();
      ctx.roundRect(42, H - 185, tw, 44, 22);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.textBaseline = "middle";
      ctx.fillText(tag, 60, H - 163);
    }

    if (headline.trim()) {
      ctx.font = "600 34px system-ui, sans-serif";
      ctx.fillStyle = "#F7F4EE";
      ctx.textBaseline = "bottom";
      ctx.fillText(headline.trim().slice(0, 36), 42, H - 82);
    }
  }

  function startPreviewLoop() {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = startSec;
    void video.play();
    setIsPlaying(true);

    const tick = () => {
      if (!video || video.paused || video.ended) {
        setIsPlaying(false);
        return;
      }
      if (video.currentTime >= startSec + clipLength) {
        video.pause();
        setIsPlaying(false);
        return;
      }
      drawFrameToCanvas();
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function stopPreview() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    videoRef.current?.pause();
    setIsPlaying(false);
  }

  async function handleExportReel() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    setError(null);
    setIsExporting(true);
    setExportProgress(0);
    stopPreview();

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
      });

      video.currentTime = startSec;
      await new Promise<void>((res) => {
        const onSeek = () => {
          video.removeEventListener("seeked", onSeek);
          res();
        };
        video.addEventListener("seeked", onSeek);
      });

      recorder.start();
      await video.play();

      const renderLoop = () => {
        const elapsed = video.currentTime - startSec;
        const pct = Math.min(100, Math.round((elapsed / clipLength) * 100));
        setExportProgress(pct);
        drawFrameToCanvas();

        if (elapsed >= clipLength || video.ended) {
          video.pause();
          recorder.stop();
          return;
        }
        requestAnimationFrame(renderLoop);
      };
      requestAnimationFrame(renderLoop);

      const outBlob = await donePromise;
      const dlUrl = URL.createObjectURL(outBlob);
      const a = document.createElement("a");
      a.href = dlUrl;
      a.download = `bground-reel-${clipLength}s.webm`;
      a.click();
      URL.revokeObjectURL(dlUrl);
    } catch {
      setError("Reel export failed in this browser. Try a shorter clip or Chrome/Edge.");
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Controls */}
      <div className="space-y-5 lg:col-span-5">
        <div className="rounded-2xl border border-[#E2DBD0] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1F1B18]">1. Upload 1–30s Reel Clip</h2>
            <span className="rounded-full bg-[#B85D3B]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#8F3E20]">
              9:16 Social Reel
            </span>
          </div>

          <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#CFC6B8] bg-[#FAF8F4] px-4 py-5 text-center transition hover:border-[#A4502F]">
            <Upload className="h-5 w-5 text-[#A4502F]" />
            <span className="mt-2 text-xs font-medium text-[#1F1B18]">Upload MP4, WEBM, or MOV</span>
            <span className="mt-0.5 text-[11px] text-[#6F665C]">Max 60 MB · Trimmed 1–30s</span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileChange(f);
              }}
            />
          </label>

          <div className="mt-3 space-y-2">
            <p className="text-[11px] font-medium text-[#6F665C]">
              Studio Sample Reels (Silent · Ready to Remix)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Unboxing Reel", src: "/samples/case-opening-reel.mp4" },
                { label: "Ceramic Vase", src: "/samples/ceramic-showcase-reel.mp4" },
                { label: "Sneaker Drop", src: "/samples/sneaker-showcase-reel.mp4" },
              ].map((item) => (
                <button
                  key={item.src}
                  type="button"
                  onClick={() => loadSampleVideo(item.src)}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-medium transition-all duration-200 hover:-translate-y-0.5 ${
                    videoUrl === item.src
                      ? "border-[#A4502F] bg-[#B85D3B]/10 text-[#1F1B18]"
                      : "border-[#E2DBD0] bg-[#FAF8F4] text-[#5E564E] hover:border-[#B85D3B]/50 hover:text-[#1F1B18]"
                  }`}
                >
                  <video
                    src={item.src}
                    muted
                    loop
                    autoPlay
                    playsInline
                    className="h-14 w-full rounded-lg object-cover"
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="mt-3 rounded-xl border border-[#B85D3B]/40 bg-[#B85D3B]/10 px-3 py-2 text-xs text-[#8F3E20]">
              {error}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E2DBD0] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1F1B18]">2. 1-Click Reel Templates</h2>
            <span className="text-[11px] text-[#6F665C]">Saves editing time</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {REEL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className={`rounded-xl border px-3 py-2 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                  activeTemplate === tpl.id
                    ? "border-[#A4502F] bg-[#B85D3B]/10 text-[#1F1B18] shadow-xs"
                    : "border-[#E2DBD0] bg-[#FAF8F4] text-[#5E564E] hover:border-[#B85D3B]/50 hover:text-[#1F1B18]"
                }`}
              >
                <span className="block text-xs font-semibold text-[#1F1B18]">{tpl.name}</span>
                <span className="block text-[10px] text-[#6F665C]">{tpl.tag}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2DBD0] bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#1F1B18]">3. Trim (1–30s) &amp; Transitions</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-[#5E564E]">Start Offset</span>
                <span className="font-medium">{startSec}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, Math.floor(videoDuration - 1))}
                value={startSec}
                onChange={(e) => setStartSec(Number(e.target.value))}
                className="mt-1 w-full accent-[#B85D3B]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-[#5E564E]">Reel Length</span>
                <span className="font-medium">{clipLength}s</span>
              </div>
              <input
                type="range"
                min={1}
                max={Math.min(30, Math.max(1, Math.floor(videoDuration)))}
                value={clipLength}
                onChange={(e) => setClipLength(Number(e.target.value))}
                className="mt-1 w-full accent-[#B85D3B]"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#5E564E]">Canva-Style Transition</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {TRANSITIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTransition(t.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                    transition === t.id
                      ? "border-[#1F1B18] bg-[#1F1B18] text-[#F7F4EE]"
                      : "border-[#E2DBD0] bg-[#FAF8F4] text-[#1F1B18] hover:bg-[#EFEAE0]"
                  }`}
                >
                  <span className="block font-semibold">{t.label}</span>
                  <span className="block truncate text-[10px] opacity-75">{t.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#5E564E]">Studio Color Grade</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    filter === f.id
                      ? "border-[#A4502F] bg-[#A4502F] text-white"
                      : "border-[#E2DBD0] bg-white text-[#5E564E] hover:bg-[#EFEAE0]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#5E564E]">Headline Overlay</label>
              <input
                type="text"
                maxLength={36}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2DBD0] bg-[#FAF8F4] px-3 py-2 text-xs outline-none focus:border-[#A4502F]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E564E]">Badge Pill</label>
              <input
                type="text"
                maxLength={24}
                value={priceTag}
                onChange={(e) => setPriceTag(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2DBD0] bg-[#FAF8F4] px-3 py-2 text-xs outline-none focus:border-[#A4502F]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Preview Column */}
      <div className="lg:col-span-7">
        <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E2DBD0] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4">
            <div>
              <p className="text-sm font-semibold text-[#1F1B18]">9:16 Reel Preview ({clipLength}s)</p>
              <p className="text-xs text-[#6B6259]">
                Rendered locally in your browser with transitions &amp; overlays.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {videoUrl && (
                <button
                  type="button"
                  onClick={isPlaying ? stopPreview : startPreviewLoop}
                  disabled={isExporting}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2DBD0] bg-[#FAF8F4] px-3.5 py-2 text-xs font-medium text-[#1F1B18] hover:bg-[#EFEAE0]"
                >
                  {isPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {isPlaying ? "Stop" : "Preview Reel"}
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleExportReel()}
                disabled={!videoUrl || isExporting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#A4502F] px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-[#9E4C2E] disabled:opacity-40"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Exporting {exportProgress}%
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Export Reel (.webm)
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-1 items-center justify-center rounded-2xl border border-[#EAE4D9] bg-[#F6F4EF] p-4">
            <video
              ref={videoRef}
              src={videoUrl || undefined}
              muted
              playsInline
              crossOrigin="anonymous"
              className="hidden"
              onLoadedMetadata={() => {
                const dur = videoRef.current?.duration || 10;
                setVideoDuration(dur);
                setClipLength(Math.min(30, Math.max(1, Math.floor(dur))));
                drawFrameToCanvas();
              }}
            />
            {videoUrl ? (
              <canvas
                ref={canvasRef}
                className="max-h-[520px] rounded-2xl border border-[#E2DBD0] bg-[#1F1B18] shadow-md"
                style={{ aspectRatio: "9 / 16" }}
              />
            ) : (
              <div className="py-20 text-center">
                <Film className="mx-auto h-8 w-8 text-[#A4502F]" />
                <p className="mt-3 text-sm font-medium text-[#1F1B18]">
                  1–30s Social Reel Studio
                </p>
                <p className="mt-1 text-xs text-[#6B6259]">
                  Upload a clip or load the sample unboxing reel to apply transitions.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
