"use client";

export function AmbientReelBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-20"
    >
      <div className="grid h-full w-full grid-cols-2 gap-3 p-3 md:grid-cols-4">
        <video
          src="/samples/hero-reel.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-full rounded-3xl object-cover"
        />
        <video
          src="/samples/ceramic-showcase-reel.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-full rounded-3xl object-cover"
        />
        <video
          src="/samples/sneaker-showcase-reel.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="hidden h-full w-full rounded-3xl object-cover md:block"
        />
        <video
          src="/samples/case-opening-reel.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="hidden h-full w-full rounded-3xl object-cover md:block"
        />
      </div>
      <div
        className="absolute inset-0 backdrop-blur-[2px]"
        style={{ background: "color-mix(in srgb, var(--bg-canvas) 82%, transparent)" }}
      />
    </div>
  );
}
