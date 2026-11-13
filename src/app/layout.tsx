import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BGround — Zero-Credit Studio for Clean Backgrounds & Social Reels",
  description:
    "Remove image backgrounds locally in your browser without burning AI credits. Export Marketplace squares, Carousels, and 1–30s Reels with studio transitions.",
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
    <html lang="en">
      <body className="min-h-screen bg-[#F7F4EE] text-[#1F1B18] antialiased">
        {children}
      </body>
    </html>
  );
}
