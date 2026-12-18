import "server-only";
import { localCatalog } from "@/data/menu";
import type { Catalog } from "@/types/menu";

// Este es el único punto de lectura. Un adaptador de Supabase podrá devolver el mismo contrato.
export async function getCatalog(): Promise<Catalog> {
  const { categories, seasons, products } = localCatalog;
  const enabled = new Set(seasons.filter((s) => s.active).map((s) => s.id));
  return {
    categories,
    seasons,
    products: products.filter((p) => p.active && (!p.season || enabled.has(p.season))),
  };
}
