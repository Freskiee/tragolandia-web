import {getCatalog} from "@/lib/catalog";
import {placement} from "@/lib/site/facade";
import "server-only";
import { defaultDeal, running } from "@/lib/site/model";
import { requireAdmin } from "./session";
import { inWindow } from "@/lib/catalog-data";

// El administrador puede ver borradores por RLS. Reproducimos los filtros de visibilidad
// para que un producto en una categoría o temporada oculta no cuente como disponible.
export async function getOverview() {
  const { client } = await requireAdmin();
  const [products, categories, groups, seasons, promos] = await Promise.all([
    client
      .from("tg_products")
      .select("published,active,availability,category_id,subcategory_id,season_id", {
        count: "exact",
      }),
    client.from("tg_categories").select("id,published,active", { count: "exact" }),
    client
      .from("tg_subcategories")
      .select("category_id,id,published,active", { count: "exact" }),
    client
      .from("tg_seasons")
      .select("id,published,active,starts_at,ends_at", { count: "exact" }),
    client
      .from("tg_promotions")
      .select("season_id,published,active,starts_at,ends_at,deal", { count: "exact" }),
  ]);
  if (
    !products.data ||
    !categories.data ||
    !groups.data ||
    !seasons.data ||
    !promos.data ||
    [products, categories, groups, seasons, promos].some(
      (r) => r.error || r.count !== r.data?.length,
    )
  )
    return null;
  const now = Date.now();
  const published = (r: { active: boolean; published: boolean }) => r.active && r.published;
  const visibleCategories = new Set(categories.data.filter(published).map((c) => c.id));
  const groupKey = (category: string, id: string) => JSON.stringify([category, id]);
  const visibleGroups = new Set(
    groups.data.filter(published).map((g) => groupKey(g.category_id, g.id)),
  );
  const activeSeasons = new Set(
    seasons.data.filter((s) => published(s) && inWindow(s, now)).map((s) => s.id),
  );
  const activePromos = promos.data.filter(
    (p) =>
      running({ ...p, deal: { ...defaultDeal, ...p.deal } }, now) &&
      (!p.season_id || activeSeasons.has(p.season_id)),
  );
  const counts = { available: 0, unavailable: 0, hidden: 0, pending: 0 };
  for (const p of products.data) {
    if (
      !published(p) ||
      !visibleCategories.has(p.category_id) ||
      (p.subcategory_id && !visibleGroups.has(groupKey(p.category_id, p.subcategory_id))) ||
      (p.season_id && !activeSeasons.has(p.season_id))
    )
      counts.hidden++;
    else if (p.availability === "available") counts.available++;
    else if (p.availability === "unavailable") counts.unavailable++;
    else counts.pending++;
  }
  const {site,categories:sections,promotions}=await getCatalog();
  return {
    photos:[sections.find(c=>c.id==="mojitos")?.image,promotions.find(p=>p.id==="patito-premiado")?.tg_media?.path,site&&placement(site,"facade").path],
    counts,
    total: products.data.length,
    categories: categories.data.length,
    seasons: activeSeasons.size,
    promotions: activePromos.length,
  };
}
