import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["", "/privacy", "/terms", "/risk"].map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: new Date(),
  }));
}
