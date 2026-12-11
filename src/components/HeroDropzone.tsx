"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Film, Image as ImageIcon, Upload } from "lucide-react";
import { scanImageFileSafety } from "@/lib/fileGuard";

export function HeroDropzone() {
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const router = useRouter();

  const handleImageFile = useCallback(async (file: File) => {
    setUploadError(null);
    if (!file.type.startsWith("image/")) {
      setUploadError("Please drop or paste a real PNG, JPG, or WEBP photo.");
      return;
    }
    const safety = await scanImageFileSafety(file);
    if (!safety.safe) {
      setUploadError(safety.reason || "Security Guard blocked this file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        try {
          sessionStorage.setItem(
            "bground_pending_upload",
            JSON.stringify({ name: file.name || "pasted-image.png", type: file.type, dataUrl: reader.result })
          );
        } catch {
          // Ignore quota errors; user can upload inside studio
        }
        router.push("/studio");
      }
    };
    reader.readAsDataURL(file);
  }, [router]);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            e.preventDefault();
            void handleImageFile(f);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleImageFile]);

  return (
    <div className="mt-6 rounded-2xl border border-[#E3DBD5] bg-white p-4 shadow-xs">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleImageFile(f);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition ${
          dragging
            ? "border-[#A95A38] bg-[#A95A38]/8"
            : "border-[#CFC6B8] bg-[#FAF1EC] hover:border-[#A95A38] hover:bg-[#F5EFE6]"
        }`}
      >
        <Upload className="h-5 w-5 text-[#84492E]" />
        <p className="mt-2 text-xs font-semibold text-[#1E1815]">
          Drop a product photo here, or click to browse
        </p>
        <p className="mt-0.5 text-[11px] text-[#6B6259]">
          PNG, JPG, WEBP · Processed locally (0 AI credits)
        </p>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleImageFile(f);
          }}
        />
      </label>

      {uploadError && (
        <div className="mt-3 rounded-xl border border-[#A95A38]/40 bg-[#A95A38]/10 px-3 py-2 text-xs text-[#84492E]">
          {uploadError}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-medium text-[#625952]">1-click sample:</span>
        <button
          type="button"
          onClick={() => router.push("/studio?sample=shirt")}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E3DBD5] bg-[#FAF1EC] px-3 py-1 text-[11px] font-medium text-[#1E1815] transition hover:border-[#A95A38] hover:bg-[#F4ECE7]"
        >
          <ImageIcon className="h-3 w-3 text-[#84492E]" />
          Studio Shirt Photo
        </button>
        <button
          type="button"
          onClick={() => router.push("/studio?tab=reel&sample=reel")}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E3DBD5] bg-[#FAF1EC] px-3 py-1 text-[11px] font-medium text-[#1E1815] transition hover:border-[#4A6B5D] hover:bg-[#F4ECE7]"
        >
          <Film className="h-3 w-3 text-[#4A6B5D]" />
          1–30s Unboxing Reel
        </button>
      </div>
    </div>
  );
}
