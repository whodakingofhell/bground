import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";
import { StairWipe } from "@/components/studio/StairWipe";
import { Shortcuts } from "@/components/studio/Shortcuts";
import { TiltSpotlight } from "@/components/studio/TiltSpotlight";
import { bootScript } from "@/components/studio/boot";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FDF5F0" },
    { media: "(prefers-color-scheme: dark)", color: "#140E09" },
  ],
};

const siteUrl = "https://bground.vercel.app";

function normalizeGoogleVerification(raw?: string): string | undefined {
  if (!raw) return undefined;
  const match = raw.match(/content=["']([^"']+)["']/i);
  return (match ? match[1] : raw).trim() || undefined;
}

const googleVerificationToken = normalizeGoogleVerification(
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
);

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BGround — Free Browser-Local Background Remover & Product Studio",
    template: "%s | BGround",
  },
  description:
    "Remove image backgrounds locally in your browser without burning AI credits. Export Marketplace 1:1, Carousel 4:5, and 1–30s Social Reels with studio transitions.",
  keywords: [
    "BGround",
    "background remover",
    "free background removal",
    "zero credit background remover",
    "marketplace product photo editor",
    "carousel photo maker",
    "social reel editor",
    "1 to 30 second reel maker",
    "remove background locally",
  ],
  authors: [{ name: "BGround Studio" }],
  creator: "BGround Studio",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "BGround",
    title: "BGround — Zero-Credit Studio for Clean Backgrounds & Social Reels",
    description:
      "Remove backgrounds directly in your browser with 0 AI tokens burned. Export Marketplace 1:1, Carousel 4:5, and 1–30s Reels.",
    images: [
      {
        url: "/brand/bground-wordmark.png",
        width: 1200,
        height: 400,
        alt: "BGround — Zero-Credit Background & Reel Studio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BGround — Zero-Credit Studio for Clean Backgrounds & Social Reels",
    description:
      "Local-first background removal and 1–30s reel editor for freelancers, designers, and sellers.",
    images: ["/brand/bground-wordmark.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: googleVerificationToken
    ? { google: googleVerificationToken }
    : undefined,
  icons: {
    icon: [
      { url: "/brand/bground-icon.png?v=2", type: "image/png" },
      { url: "/icon.png?v=2", type: "image/png" },
    ],
    shortcut: "/brand/bground-icon.png?v=2",
    apple: "/brand/bground-icon.png?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="min-h-screen bg-[#FDF5F0] text-[#1E1815] antialiased">
        <StairWipe />
        {children}
        <Shortcuts />
        <TiltSpotlight />
        <AiAssistantWidget />
      </body>
    </html>
  );
}
