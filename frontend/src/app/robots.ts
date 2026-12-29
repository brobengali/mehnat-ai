import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/how-it-works", "/privacy", "/technology", "/help", "/start"],
        disallow: ["/app/", "/demo"],
      },
    ],
    sitemap: "https://mehnat-ai-nu.vercel.app/sitemap.xml",
  };
}
