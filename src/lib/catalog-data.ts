import type {
  Catalog,
  Product,
  Promotion,
  PublicCatalog,
  Reel,
  Season,
  WindowDates,
} from "@/types/menu";

export type MediaRow = {
  id: string;
  path: string;
  poster_path: string | null;
  title: string | null;
  kind: string;
  tg_business_media: { slot: string; position: number }[];
};
export type CatalogRows = {
  catalog: Catalog;
  kinds?: { id: string; drink_kind: string | null }[];
  groups: { id: string; title: string; category_id: string }[];
  promotions: Promotion[];
  media: MediaRow[];
  seasons: Season[];
};

// El RPC omite opciones no publicadas. Si se ocultan todas, estas familias
// no se pueden vender como un producto sencillo sin selección.
export function needsSelection(originals: Product[]) {
  const required = new Set(
    originals.filter((p) => p.variants.length || p.presentations.length).map((p) => p.id),
  );
  return (p: Pick<Product, "id" | "variants" | "presentations">) =>
    required.has(p.id) && !p.variants.length && !p.presentations.length;
}

export function inWindow(row: WindowDates, now: number) {
  return (
    (row.starts_at == null || Date.parse(row.starts_at) <= now) &&
    (row.ends_at == null || now < Date.parse(row.ends_at))
  );
}

export function validPrice(value: unknown): value is number {
  return (
    typeof value === "number" && Number.isFinite(value) && value >= 0 && value < 100_000_000
  );
}
export function localFile(path: string | null) {
  return path && /^\/(images|media)\/[\w./-]+$/.test(path) && !path.includes("..")
    ? path
    : null;
}
export function visibleProduct(
  p: Pick<Product, "active" | "categoryId" | "containsAlcohol">,
  kind?: string | null,
) {
  if (!p.active || typeof p.containsAlcohol !== "boolean") return false;
  const alcoholFree =
    kind === "free" || ["sin-alcohol", "helados", "botanas"].includes(p.categoryId);
  return alcoholFree !== p.containsAlcohol;
}
export function prepareCatalog(
  rows: CatalogRows,
  missingChoice: ReturnType<typeof needsSelection>,
  now = Date.now(),
): PublicCatalog {
  const { catalog, groups, promotions, media } = rows;
  if (
    !Array.isArray(catalog.products) ||
    !Array.isArray(catalog.categories) ||
    !Array.isArray(catalog.seasons)
  )
    throw Error("Invalid catalog");
  const seasons = rows.seasons.filter((s) => s.active && inWindow(s, now));
  const enabled = new Set(seasons.map((s) => s.id));
  const categories = catalog.categories.map((c) => ({ ...c, image: localFile(c.image) }));
  const categoryIds = new Set(categories.map((c) => c.id));
  const subcategories = Object.fromEntries(
    groups.filter((g) => g.category_id === "sin-alcohol").map((g) => [g.id, g.title]),
  );
  const kinds = new Map(rows.kinds?.map((c) => [c.id, c.drink_kind]));
  const groupsByCategory = Object.fromEntries(
    categories.map((c) => [
      c.id,
      Object.fromEntries(
        groups.filter((g) => g.category_id === c.id).map((g) => [g.id, g.title]),
      ),
    ]),
  );
  const freeCategories = categories
    .filter((c) => c.id === "sin-alcohol" || kinds.get(c.id) === "free")
    .map((c) => c.id);
  const videos = new Map<string, Reel>();
  const photos: Record<string, string> = {};
  const gallery: { clip: Reel; position: number }[] = [];
  let song: string | null = null;
  for (const m of media) {
    const path = localFile(m.path),
      poster = localFile(m.poster_path);
    if (!path) continue;
    if (m.kind === "video" && m.title)
      videos.set(m.id, { id: m.id, title: m.title, path, poster:poster??undefined });
    for (const { slot, position } of m.tg_business_media) {
      const clip = videos.get(m.id);
      if (slot === "reel" && clip) gallery.push({ clip, position });
      if (slot === "song" && m.kind === "audio") song = path;
      if (m.kind === "image" && slot === "logo") photos.logo = path;
      if (m.kind === "image" && slot === "home") photos["home-" + position] = path;
    }
  }
  const ids = new Set<string>();
  const products: Product[] = [];
  for (const p of catalog.products) {
    if (
      !p.id ||
      typeof p.name !== "string" ||
      !p.name ||
      typeof p.description !== "string" ||
      (p.ingredients !== null && typeof p.ingredients !== "string") ||
      !p.slug ||
      ids.has(p.id) ||
      !validPrice(p.priceMXN) ||
      !Array.isArray(p.variants) ||
      !p.variants.every((v) => typeof v === "string" && v) ||
      !Array.isArray(p.presentations) ||
      !p.presentations.every((f) => f.name && validPrice(f.priceMXN)) ||
      !Array.isArray(p.relatedCategories) ||
      !["available", "pending", "unavailable"].includes(p.availability)
    )
      throw Error("Invalid product");
    ids.add(p.id);
    if (
      !visibleProduct(p, kinds.get(p.categoryId)) ||
      !categoryIds.has(p.categoryId) ||
      (p.season && !enabled.has(p.season))
    )
      continue;
    if (p.subcategory && !Object.hasOwn(groupsByCategory[p.categoryId], p.subcategory))
      continue;
    const relatedCategories = p.relatedCategories.filter(
      (id) =>
        categoryIds.has(id) &&
        !["helados", "botanas"].includes(id) &&
        freeCategories.includes(id) !== p.containsAlcohol,
    );
    const variantDetails =
      p.variantDetails &&
      Object.fromEntries(
        p.variants.map((option) => {
          const entry = p.variantDetails?.[option];
          if (!entry?.slug || !entry.name) throw Error("Missing variant");
          return [option, { ...entry, image: localFile(entry.image) }];
        }),
      );
    products.push({
      ...p,
      availability: missingChoice(p) ? "unavailable" : p.availability,
      relatedCategories,
      variantDetails,
      image: localFile(p.image),
      preparationVideo: p.preparationVideo ? videos.get(p.preparationVideo.id) : undefined,
    });
  }
  return {
    source: "supabase",
    categories,
    subcategories,
    groupsByCategory,
    freeCategories,
    products,
    seasons,
    song,
    photos,
    reels: gallery.sort((a, b) => a.position - b.position).map((item) => item.clip),
    promotions: promotions
      .filter((p) => inWindow(p, now) && (!p.season_id || enabled.has(p.season_id)))
      .map((p) => {
        const path = localFile(p.tg_media?.path ?? null);
        return { ...p, tg_media: path ? { path } : null };
      }),
  };
}
