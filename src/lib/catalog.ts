import { readSite } from "./site/read";
import { running, mediaName } from "./site/model";
import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { localCatalog } from "@/data/menu";
import { alcoholFreeGroups, type PublicCatalog } from "@/types/menu";
import { prepareCatalog, type CatalogRows } from "./catalog-data";
import { missingChoice, publicRows } from "./supabase";

async function readRows(): Promise<
  CatalogRows & { site: Awaited<ReturnType<typeof readSite>> }
> {
  const site = await readSite();
  const [catalog, groups, seasons, promotions, media, kinds] = await Promise.all([
    publicRows<CatalogRows["catalog"]>("rpc/tg_catalog"),
    publicRows<CatalogRows["groups"]>(
      "tg_subcategories?select=id,title,category_id&order=position",
    ),
    publicRows<CatalogRows["seasons"]>(
      "tg_seasons?select=id,title,starts_at,ends_at,active&order=position",
    ),
    site.revision
      ? []
      : publicRows<CatalogRows["promotions"]>(
          "tg_promotions?select=id,title,description,terms,starts_at,ends_at,season_id,tg_media(path)&order=id",
        ),
    site.revision
      ? site.multimedia.map((m) => ({
          ...m,
          poster_path: site.multimedia.find(p=>p.id===site.positions?.["poster:"+m.id]?.media)?.path || m.poster_path,
          tg_business_media: site.slots.filter((l) => l.media_id === m.id),
        }))
      : publicRows<CatalogRows["media"]>(
          "tg_media?select=id,kind,path,title,poster_path,tg_business_media(slot,position)&source=eq.local",
        ),
    publicRows<{ id: string; drink_kind: string | null }[]>(
      "tg_categories?select=id,drink_kind",
    ),
  ]);
  const rows = { catalog, groups, seasons, promotions, media, kinds };
  prepareCatalog(rows, missingChoice); // Nunca conservar en caché una respuesta incompleta.
  return { ...rows, site };
}

function backup(): PublicCatalog {
  return {
    ...localCatalog,
    source: "backup",
    subcategories: alcoholFreeGroups,
    promotions: [],
    photos: {},
    products: localCatalog.products.filter((p) => p.active && !p.season),
    song: "/media/tragolandia.mp3",
    reels: [
      { id: "patitos", title: "La feria de los patos" },
      { id: "queretaro", title: "Querétaro al anochecer" },
    ],
  };
}

// Compartir una lectura por intervalo. Cambiar la clave evita servir indefinidamente
// una respuesta vencida si Supabase falla durante la revalidación en segundo plano.
const ttl = 120;
export const getCatalog = cache(async (): Promise<PublicCatalog> => {
  await connection();
  try {
    const interval = Math.floor(Date.now() / (1000 * ttl));
    const getRows = unstable_cache(
      readRows,
      ["tg-catalog-v3", process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", String(interval)],
      { revalidate: ttl, tags: ["tg-catalog"] },
    );
    const rows = await getRows();
    const catalog = prepareCatalog(rows, missingChoice);
    const { site } = rows;
    if (!site.revision) return catalog;
    const find = (id: string | null) => site.multimedia.find((m) => m.id === id);
    const now = Date.now();
    catalog.site = site;
    catalog.song = find(site.musica.audio)?.path ?? null;
    catalog.reels = site.inicio.reels.flatMap((id) => {
      const m = find(id);
      return m
        ? [{ id, title: mediaName(m), path: m.path, poster: find(site.positions?.['poster:'+id]?.media??null)?.path || m.poster_path || undefined }]
        : [];
    });
    const altByPath = Object.fromEntries(
      site.multimedia.filter((m) => m.alt).map((m) => [m.path, m.alt]),
    );
    for (const product of catalog.products) product.altByPath = altByPath;
    catalog.promotions = site.promociones
      .filter((p) => running(p, now))
      .sort((a, b) => a.deal.position - b.deal.position)
      .map((p) => {
        const image = find(p.image_id);
        return {
          ...p,
          places: p.deal.places,
          video: find(p.video_id)?.path,
          poster: find(site.positions?.["poster:"+p.video_id]?.media??null)?.path,
          alt: image?.alt,
          tg_media: image ? { path: image.path } : null,
        };
      });
    return catalog;
  } catch {
    console.warn("[catalog] No se pudo actualizar el catálogo público.");
    return backup();
  }
});
