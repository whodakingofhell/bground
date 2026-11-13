import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/auth", "/studio", "/support"],
        disallow: ["/admin", "/api/"],
      },
    ],
    sitemap: "https://bground.vercel.app/sitemap.xml",
    host: "https://bground.vercel.app",
  };
}
