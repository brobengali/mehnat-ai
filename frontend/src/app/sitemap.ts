import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://mehnat-ai-nu.vercel.app";
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/start`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/how-it-works`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/privacy`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/technology`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/help`, changeFrequency: "monthly", priority: 0.7 },
  ];
}
