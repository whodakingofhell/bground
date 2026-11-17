/**
 * Two-stage local background removal engine:
 * 1. Primary: @imgly/background-removal (ONNX/WASM subject segmentation) with alpha verification.
 * 2. Automatic Fallback / Manual Edge Mode: Smart 4-edge BFS foreground extractor
 *    that learns border background colors, removes the connected background,
 *    preserves the foreground item, and applies soft edge anti-aliasing.
 */

export interface CutoutOptions {
  mode?: "auto" | "ai" | "smart_edge";
  sensitivity?: number; // 15..85 (default 38)
  onProgress?: (text: string) => void;
}

export interface CutoutResult {
  blob: Blob;
  engine: "ai" | "smart_edge";
}

function loadBlobAsImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image."));
    };
    img.src = url;
  });
}

async function hasRealTransparency(blob: Blob): Promise<boolean> {
  try {
    const img = await loadBlobAsImage(blob);
    const w = Math.min(256, img.width);
    const h = Math.min(256, img.height);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    let transparentCount = 0;
    let opaqueCount = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 40) transparentCount++;
      else if (data[i] > 215) opaqueCount++;
    }
    const total = w * h;
    // Must have both meaningful transparent background (>3%) and foreground (>2%)
    return transparentCount > total * 0.03 && opaqueCount > total * 0.02;
  } catch {
    return false;
  }
}

export async function smartLocalCutout(
  input: Blob | File,
  sensitivity = 38
): Promise<Blob> {
  const img = await loadBlobAsImage(input);
  const w = img.width;
  const h = img.height;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D unavailable.");

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const total = w * h;

  // 1. Sample outer border pixels to build a small palette of background colors
  const borderSamples: [number, number, number][] = [];
  const stepX = Math.max(1, Math.floor(w / 40));
  const stepY = Math.max(1, Math.floor(h / 40));

  for (let x = 0; x < w; x += stepX) {
    const topIdx = x * 4;
    const botIdx = ((h - 1) * w + x) * 4;
    borderSamples.push([data[topIdx], data[topIdx + 1], data[topIdx + 2]]);
    borderSamples.push([data[botIdx], data[botIdx + 1], data[botIdx + 2]]);
  }
  for (let y = 0; y < h; y += stepY) {
    const leftIdx = (y * w) * 4;
    const rightIdx = (y * w + (w - 1)) * 4;
    borderSamples.push([data[leftIdx], data[leftIdx + 1], data[leftIdx + 2]]);
    borderSamples.push([data[rightIdx], data[rightIdx + 1], data[rightIdx + 2]]);
  }

  // Cluster border samples into up to 6 representative background colors
  const palette: [number, number, number][] = [];
  for (const s of borderSamples) {
    const close = palette.some(
      (p) => Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) < 26
    );
    if (!close) {
      palette.push(s);
      if (palette.length >= 6) break;
    }
  }

  const maxDist = Math.max(18, Math.min(130, sensitivity * 1.45));
  const isBgColor = (idx: number): boolean => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    if (a < 25) return true;
    for (let i = 0; i < palette.length; i++) {
      const p = palette[i];
      const dr = r - p[0];
      const dg = g - p[1];
      const db = b - p[2];
      if (Math.sqrt(dr * dr + dg * dg + db * db) <= maxDist) {
        return true;
      }
    }
    return false;
  };

  // 2. Flood-fill from all 4 edges using a flat Uint8Array + Int32Array queue
  const bgMask = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueue = (p: number) => {
    if (visited[p]) return;
    visited[p] = 1;
    if (isBgColor(p * 4)) {
      bgMask[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % w;
    const cy = (curr - cx) / w;
    const baseIdx = curr * 4;
    const cr = data[baseIdx];
    const cg = data[baseIdx + 1];
    const cb = data[baseIdx + 2];

    const neighbors = [
      cx > 0 ? curr - 1 : -1,
      cx < w - 1 ? curr + 1 : -1,
      cy > 0 ? curr - w : -1,
      cy < h - 1 ? curr + w : -1,
    ];

    for (let n = 0; n < 4; n++) {
      const np = neighbors[n];
      if (np < 0 || visited[np]) continue;
      visited[np] = 1;
      const nIdx = np * 4;
      const localDiff = Math.hypot(
        data[nIdx] - cr,
        data[nIdx + 1] - cg,
        data[nIdx + 2] - cb
      );
      if (isBgColor(nIdx) || localDiff <= maxDist * 0.42) {
        bgMask[np] = 1;
        queue[tail++] = np;
      }
    }
  }

  // 3. Apply alpha removal + 1px soft edge anti-aliasing on foreground boundary
  for (let p = 0; p < total; p++) {
    const idx = p * 4;
    if (bgMask[p]) {
      data[idx + 3] = 0;
      continue;
    }
    const px = p % w;
    const py = (p - px) / w;
    let bgNeighbors = 0;
    if (px > 0 && bgMask[p - 1]) bgNeighbors++;
    if (px < w - 1 && bgMask[p + 1]) bgNeighbors++;
    if (py > 0 && bgMask[p - w]) bgNeighbors++;
    if (py < h - 1 && bgMask[p + w]) bgNeighbors++;

    if (bgNeighbors >= 2) {
      data[idx + 3] = Math.round(data[idx + 3] * 0.55);
    } else if (bgNeighbors === 1) {
      data[idx + 3] = Math.round(data[idx + 3] * 0.82);
    }
  }

  ctx.putImageData(imageData, 0, 0);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not encode cutout PNG."));
    }, "image/png");
  });
}

export async function removePhotoBackground(
  input: Blob | File,
  options: CutoutOptions = {}
): Promise<CutoutResult> {
  const { mode = "auto", sensitivity = 38, onProgress } = options;

  if (mode === "smart_edge") {
    onProgress?.("Capturing foreground subject (Smart Edge mode)...");
    const blob = await smartLocalCutout(input, sensitivity);
    return { blob, engine: "smart_edge" };
  }

  try {
    onProgress?.("Capturing foreground subject (AI local model)...");
    const { removeBackground } = await import("@imgly/background-removal");
    const resultBlob = await removeBackground(input, {
      model: "isnet_quint8",
      output: { format: "image/png" },
      progress: (key: string, current: number, total: number) => {
        if (total > 0) {
          const pct = Math.min(100, Math.round((current / total) * 100));
          onProgress?.(`Removing background (${key}): ${pct}%`);
        }
      },
    });

    if (await hasRealTransparency(resultBlob)) {
      return { blob: resultBlob, engine: "ai" };
    }
  } catch {
    // Fall through to Smart Edge local segmentation when AI WASM cannot run
  }

  onProgress?.("Refining foreground subject with Smart Edge Cutout...");
  const fallbackBlob = await smartLocalCutout(input, sensitivity);
  return { blob: fallbackBlob, engine: "smart_edge" };
}
