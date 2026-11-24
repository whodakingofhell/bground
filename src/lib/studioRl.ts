// BGround Spatial Alpha-Attention Subject Framing + Online RL Style Policy
// 100% browser-local (zero AI credits, zero telemetry leaving user's device).

export interface SubjectBounds {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface StudioStyleSnapshot {
  backdrop: string;
  colorGrade: string;
  shadowStrength: number;
  paddingPct: number;
  featherPx: number;
  exportFormat: "png" | "webp" | "jpeg";
}

interface StyleArm {
  key: string;
  style: StudioStyleSnapshot;
  pulls: number;
  reward: number;
  meanReward: number;
}

export interface BGroundRlState {
  episodes: number;
  arms: Record<string, StyleArm>;
}

const STORAGE_KEY = "bground_rl_style_policy_v1";

/**
 * Spatial Alpha-Attention: reads all alpha pixels at once to locate the true
 * foreground subject bounding box so off-center photos snap to optical center.
 */
export function computeAlphaBoundingBox(img: HTMLImageElement): SubjectBounds {
  const fullW = img.naturalWidth || img.width;
  const fullH = img.naturalHeight || img.height;
  if (!fullW || !fullH) {
    return { sx: 0, sy: 0, sw: 1, sh: 1 };
  }

  // Downsample to <= 256px for <2ms real-time spatial attention scan
  const maxDim = 256;
  const ratio = Math.min(1, maxDim / Math.max(fullW, fullH));
  const scanW = Math.max(1, Math.round(fullW * ratio));
  const scanH = Math.max(1, Math.round(fullH * ratio));

  try {
    const c = document.createElement("canvas");
    c.width = scanW;
    c.height = scanH;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return { sx: 0, sy: 0, sw: fullW, sh: fullH };
    ctx.drawImage(img, 0, 0, scanW, scanH);
    const { data } = ctx.getImageData(0, 0, scanW, scanH);

    let minX = scanW;
    let minY = scanH;
    let maxX = 0;
    let maxY = 0;
    let found = false;

    for (let y = 0; y < scanH; y++) {
      for (let x = 0; x < scanW; x++) {
        const alpha = data[(y * scanW + x) * 4 + 3];
        if (alpha > 24) {
          found = true;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (!found || maxX <= minX || maxY <= minY) {
      return { sx: 0, sy: 0, sw: fullW, sh: fullH };
    }

    const sx = Math.max(0, Math.floor((minX - 1) / ratio));
    const sy = Math.max(0, Math.floor((minY - 1) / ratio));
    const sw = Math.min(fullW - sx, Math.ceil((maxX - minX + 3) / ratio));
    const sh = Math.min(fullH - sy, Math.ceil((maxY - minY + 3) / ratio));
    return { sx, sy, sw: Math.max(1, sw), sh: Math.max(1, sh) };
  } catch {
    return { sx: 0, sy: 0, sw: fullW, sh: fullH };
  }
}

export function loadBGroundRlState(): BGroundRlState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BGroundRlState;
      if (parsed && parsed.arms) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return { episodes: 0, arms: {} };
}

export function recordStyleReward(
  style: StudioStyleSnapshot,
  reward: number
): BGroundRlState {
  const state = loadBGroundRlState();
  const key = `${style.backdrop}|${style.colorGrade}|${style.exportFormat}`;
  const existing = state.arms[key] || {
    key,
    style,
    pulls: 0,
    reward: 0,
    meanReward: 0,
  };
  existing.pulls += 1;
  existing.reward = Number((existing.reward + reward).toFixed(2));
  existing.meanReward = Number((existing.reward / existing.pulls).toFixed(3));
  existing.style = style;

  state.arms[key] = existing;
  state.episodes += 1;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
  return state;
}

export function getBestLearnedStyle(state?: BGroundRlState): {
  style: StudioStyleSnapshot;
  episodes: number;
  meanReward: number;
} | null {
  const s = state || loadBGroundRlState();
  const list = Object.values(s.arms).filter((a) => a.meanReward > 0);
  if (!list.length) return null;
  list.sort((a, b) => b.meanReward * Math.log(b.pulls + 2) - a.meanReward * Math.log(a.pulls + 2));
  return {
    style: list[0].style,
    episodes: s.episodes,
    meanReward: list[0].meanReward,
  };
}
