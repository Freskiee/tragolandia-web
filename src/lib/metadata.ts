import "server-only";
import type { Metadata } from "next";

// Usar el dominio canónico incluso en una vista previa con un host temporal.
export const siteUrl = new URL("https://tragolandia.com/");
export const themeColor = "#070e29";
export const preview = process.env.TG_PREVIEW === "1";
export const description = "Tragolandia en Querétaro, México. Bebidas PA' TODOS, PA' LLEVAR.";

export function publicMetadata(path: "/" | "/menu", title: string, summary: string): Metadata {
  const url = new URL(path, siteUrl);
  const image = {
    url: new URL("/brand/feria-78.jpg", siteUrl),
    alt: "Letrero de Tragolandia entre dos bebidas con patitos, bajo luces de feria en Querétaro",
    type: "image/jpeg",
    width: 1200,
    height: 630,
  };
  return {
    title: { absolute: title },
    description: summary,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "es_MX",
      siteName: "Tragolandia",
      title,
      description: summary,
      url,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description: summary, images: [image] },
  };
}
