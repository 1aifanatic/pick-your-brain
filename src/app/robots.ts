import type { MetadataRoute } from "next";

const BASE = "https://pickyourbrain.aifanatic.pro";

/**
 * Allow every crawler, including AI crawlers (GPTBot, ClaudeBot, PerplexityBot,
 * Google-Extended, CCBot match `*`), onto the marketing surface, and keep the
 * per-room app routes (/r/...) and API out of the index (they're user content).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/r/", "/api/"],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  };
}
