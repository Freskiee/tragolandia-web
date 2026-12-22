import type { MetadataRoute } from "next";
import { themeColor } from "@/lib/metadata";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Tragolandia",
    short_name: "Tragolandia",
    lang: "es-MX",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: themeColor,
    background_color: themeColor,
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/brand/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
