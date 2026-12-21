import type { MetadataRoute } from "next";
import { preview, siteUrl } from "@/lib/metadata";

export default function robots(): MetadataRoute.Robots {
  if (preview) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/checkout", "/media/files/"],
    },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
