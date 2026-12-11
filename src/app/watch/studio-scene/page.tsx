import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Clutter out, studio in: the 3D scene",
  description: "The 3D loop behind the BGround home page: a ceramic pour-over on a plinth while a cluttered shelf drops away and leaves a clean studio. Made in Blender for BGround.",
  alternates: { canonical: "/watch/studio-scene" },
  openGraph: { images: [{ url: "/3d/bground-light.jpg", width: 1920, height: 1080 }] },
};

/** The home page background loop on its own page. It appears on the home page and nowhere else. */
export default function StudioScene() {
  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1F1B18]">
      <Navbar user={null} />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link href="/" className="text-sm text-[#5E564E] underline underline-offset-4">Back to home</Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Clutter out, studio in</h1>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {(["light", "dark"] as const).map((t) => (
            <figure key={t}>
              <video poster={`/3d/bground-${t}.jpg`} controls playsInline muted loop preload="metadata" className="aspect-video w-full rounded-2xl bg-[#1F1B18] object-cover" aria-label={`BGround 3D scene, ${t} theme version`}>
                <source src={`/3d/bground-${t}.webm`} type="video/webm" />
                <source src={`/3d/bground-${t}.mp4`} type="video/mp4" />
              </video>
              <figcaption className="mt-2 text-sm text-[#5E564E]">{t === "light" ? "Light theme version" : "Dark theme version"}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-6 max-w-[60ch] text-[#5E564E]">
          3D loop made in Blender for BGround. It shows what the studio does: the busy background goes, the product stays,
          and it lands on a clean backdrop. The pour-over is a modeled shape, not a product for sale.
        </p>
      </main>
      <Footer />
    </div>
  );
}
