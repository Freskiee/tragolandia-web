import "server-only";
import { publicRows } from "@/lib/supabase";
import { hydrated, type Site } from "./model";
import { legacySite } from "./defaults";
// 7.2 sigue operando durante la revisión de la migración. Otros errores impiden cotizar.
export async function readSite() {
  try {
    const data = await publicRows<Site>("rpc/tg_media_site").catch(error => {
      if(error.message==="Supabase HTTP 404") return publicRows<Site>("rpc/tg_site");
      throw error;
    });
    if (!data?.revision || data.negocio.hours.length !== 7) throw Error("Invalid settings");
    return hydrated(data);
  } catch (error) {
    if (error instanceof Error && error.message === "Supabase HTTP 404") {
      const rows = await publicRows<{ settings?: unknown }[]>(
        "tg_business?select=*&id=eq.tragolandia",
      );
      if (rows.length === 1 && !Object.hasOwn(rows[0], "settings")) return legacySite;
    }
    throw error;
  }
}
