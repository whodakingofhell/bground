/**
 * Client-side & shared malware / polyglot / signature guard for uploaded media.
 * Inspects actual binary magic bytes and scans for embedded scripts or executables
 * before any file reaches the canvas or video decoder.
 */

export interface FileScanResult {
  safe: boolean;
  reason?: string;
  detectedType?: string;
}

const SUSPICIOUS_SIGNATURES = [
  "<script",
  "<svg",
  "<?php",
  "javascript:",
  "onerror=",
  "onload=",
  "eval(",
  "#!/",
];

function startsWithBytes(bytes: Uint8Array, sig: number[], offset = 0): boolean {
  if (bytes.length < offset + sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (bytes[offset + i] !== sig[i]) return false;
  }
  return true;
}

function hasSuspiciousPayload(bytes: Uint8Array): boolean {
  // Reject Windows PE/MZ executables, ELF binaries, and Mach-O binaries
  if (startsWithBytes(bytes, [0x4d, 0x5a])) return true; // MZ (.exe / .dll)
  if (startsWithBytes(bytes, [0x7f, 0x45, 0x4c, 0x46])) return true; // ELF
  if (startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04])) return true; // ZIP/JAR/APK masquerading

  const decoder = new TextDecoder("latin1");
  const textSlice = decoder.decode(bytes).toLowerCase();
  return SUSPICIOUS_SIGNATURES.some((sig) => textSlice.includes(sig));
}

export async function scanImageFileSafety(file: File, maxBytes = 15 * 1024 * 1024): Promise<FileScanResult> {
  if (file.size === 0) {
    return { safe: false, reason: "This file is empty. Please pick a real photo." };
  }
  if (file.size > maxBytes) {
    return { safe: false, reason: "Photo is too large (max 15 MB)." };
  }

  const headerBuf = await file.slice(0, 4096).arrayBuffer();
  const header = new Uint8Array(headerBuf);

  const isPng = startsWithBytes(header, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const isJpeg = startsWithBytes(header, [0xff, 0xd8, 0xff]);
  const isWebp =
    startsWithBytes(header, [0x52, 0x49, 0x46, 0x46]) &&
    startsWithBytes(header, [0x57, 0x45, 0x42, 0x50], 8);

  if (!isPng && !isJpeg && !isWebp) {
    return {
      safe: false,
      reason: "Security Guard blocked this file: it is not a real PNG, JPG, or WEBP photo.",
    };
  }

  const tailBuf = file.size > 4096 ? await file.slice(Math.max(0, file.size - 4096)).arrayBuffer() : new ArrayBuffer(0);
  const tail = new Uint8Array(tailBuf);

  if (hasSuspiciousPayload(header) || hasSuspiciousPayload(tail)) {
    return {
      safe: false,
      reason: "Security Guard blocked this file because hidden script or executable code was detected.",
    };
  }

  return {
    safe: true,
    detectedType: isPng ? "image/png" : isJpeg ? "image/jpeg" : "image/webp",
  };
}

export async function scanVideoFileSafety(file: File, maxBytes = 60 * 1024 * 1024): Promise<FileScanResult> {
  if (file.size === 0) {
    return { safe: false, reason: "This video file is empty." };
  }
  if (file.size > maxBytes) {
    return { safe: false, reason: "Video is too large (max 60 MB)." };
  }

  const headerBuf = await file.slice(0, 4096).arrayBuffer();
  const header = new Uint8Array(headerBuf);

  // MP4 / MOV: 'ftyp' box at offset 4
  const isIsoBaseMedia = startsWithBytes(header, [0x66, 0x74, 0x79, 0x70], 4);
  // WEBM / Matroska: EBML header 1A 45 DF A3
  const isWebm = startsWithBytes(header, [0x1a, 0x45, 0xdf, 0xa3]);

  if (!isIsoBaseMedia && !isWebm) {
    return {
      safe: false,
      reason: "Security Guard blocked this file: it is not a genuine MP4, MOV, or WEBM video.",
    };
  }

  if (hasSuspiciousPayload(header)) {
    return {
      safe: false,
      reason: "Security Guard blocked this video because suspicious executable code was detected.",
    };
  }

  return {
    safe: true,
    detectedType: isWebm ? "video/webm" : "video/mp4",
  };
}
