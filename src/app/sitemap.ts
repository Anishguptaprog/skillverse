import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/siteConfig";
import { LEARN_GUIDES } from "@/lib/guides";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url;
  const staticRoutes = [
    "",
    "/games",
    "/games/production-down",
    "/play/production-down",
    "/learn",
    "/about",
    "/privacy",
    "/terms",
    "/contact",
  ].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const guideRoutes = LEARN_GUIDES.map((g) => ({
    url: `${base}/learn/${g.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...guideRoutes];
}
