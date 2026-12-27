import {getCatalog} from "./catalog";
import {placement} from "./site/facade";
import "server-only";
import type { Metadata } from "next";

// Usar el dominio canónico incluso en una vista previa con un host temporal.
export const siteUrl = new URL("https://tragolandia.com/");
export const themeColor = "#070e29";
export const preview = process.env.TG_PREVIEW === "1";
export const description = "Tragolandia en Querétaro, México. Bebidas PA' TODOS, PA' LLEVAR.";

export async function publicMetadata(path: "/" | "/menu", title: string, summary: string): Promise<Metadata> {
  const {site}=await getCatalog();
  const social=site && placement(site,"social");
  const url = new URL(path, siteUrl);
  const image = {
    url: new URL(social?.asset ? "/compartir?v="+encodeURIComponent(social.path.split("/").pop()!) : "/brand/feria-78.jpg", siteUrl),
    alt: social?.asset ? social.alt : "Letrero de Tragolandia entre dos bebidas con patitos, bajo luces de feria en Querétaro",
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
