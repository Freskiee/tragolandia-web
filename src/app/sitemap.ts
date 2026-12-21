import type { MetadataRoute } from "next";
import { preview, siteUrl } from "@/lib/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  return preview ? [] : ["/", "/menu"].map((path) => ({ url: new URL(path, siteUrl).href }));
}
