import "server-only";
import { supabaseConfig } from "./supabase-config";
import { localCatalog } from "@/data/menu";
import { needsSelection } from "./catalog-data";

export const missingChoice = needsSelection(localCatalog.products);

// Consulta pública sin cookies ni tokens de usuarios.
export async function publicRows<T>(resource: string): Promise<T> {
  const { url, key } = supabaseConfig();
  const res = await fetch(url + "/rest/v1/" + resource, {
    headers: { apikey: key, Accept: "application/json" },
    signal: AbortSignal.timeout(6500),
    redirect: "error",
    cache: "no-store",
  });
  if (!res.ok) throw Error("Supabase HTTP " + res.status);
  return res.json();
}
