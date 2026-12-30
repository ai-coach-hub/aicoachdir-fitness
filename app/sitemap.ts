import { freeTools } from "@/lib/freeTools";
import { guides } from "@/lib/publicGuides";
import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/siteUrl";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/", "/ai-fitness-coach", "/ai-budgeting-coach", "/ai-life-coach",
    "/ai-career-coach", "/contact", "/privacy", "/terms",
    ...freeTools.map(tool => "/tools/" + tool.slug),
    ...guides.map(g => "/guides/" + g.slug),
  ].map(path => ({ url: SITE_ORIGIN + path }));
}
