import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/register", "/thank-you", "/live", "/special-offer", "/replay", "/apply", "/options"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
