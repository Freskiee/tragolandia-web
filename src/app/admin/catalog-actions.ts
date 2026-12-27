"use server";
import { updateTag } from "next/cache";
import { checkAccess, sessionClient } from "@/lib/admin/session";
import {
  changes,
  equal,
  operation,
  rowSection,
  validate,
  type Row,
  type Catalog,
} from "@/lib/admin/catalog/model";

const messages: Record<string, string> = {
  duplicate_product: "Ya existe este producto. Revisa el nombre y el tipo de bebida.",
  invalid_kind: "La categoría no coincide con el tipo del producto.",
  conflicting_season: "Un producto ya pertenece a otra temporada. Actualiza las asignaciones.",
  invalid_image: "Selecciona una fotografía publicada de la biblioteca.",
  duplicate_entry: "Hay nombres repetidos en las opciones.",
  invalid_options: "Revisa las variantes y las presentaciones.",
  incomplete_form: "Faltan campos. Revisa el formulario antes de guardar.",
  unconfirmed_clear: "Revisa los datos que deseas vaciar.",
  unconfirmed_removal: "Revisa los elementos que deseas retirar.",
  unconfirmed_ingredients: "Confirma la receta final.",
  "23503": "La relación ya no existe. Revisa la categoría o la temporada.",
  "42501": "Tu sesión ya no cuenta con acceso al catálogo.",
};
type Result = { ok: true } | { ok: false; message: string; latest?: Row };
export async function saveCatalog(
  original: Row | null,
  draft: Row,
  confirmed: string[],
): Promise<Result> {
  const fail = (message: string): Result => ({ ok: false, message });
  try {
    const account = await checkAccess(await sessionClient("panel", true));
    if (!account)
      return fail("Inicia sesión de nuevo en otra pestaña. Conservamos este borrador.");
    if (
      !draft ||
      typeof draft !== "object" ||
      !draft.id ||
      JSON.stringify(draft).length > 80000 ||
      (original && (original.id !== draft.id || rowSection(original) !== rowSection(draft)))
    )
      return fail("Ficha inválida.");
    const problem = validate(draft);
    if (problem) return fail(problem);
    if (!equal(changes(original, draft).warnings, confirmed))
      return fail("Confirma cada cambio pendiente.");
    const payload = operation(original, draft);
    const { data, error } = await account.client.rpc(payload.section==="products" && "video_id" in draft && draft.video_id !== (original && "video_id" in original ? original.video_id : null) ? "tg_save_product_media" : "tg_save_catalog", {
      ...payload,
      original,
    });
    if (error) {
      if (error.message === "stale_catalog") {
        const current = await account.client.rpc("tg_admin_catalog");
        const section = rowSection(draft);
        const latest = (current.data as Catalog | null)?.[section].find(
          (r) =>
            r.id === draft.id &&
            (section !== "subcategories" ||
              ("category_id" in r &&
                "category_id" in draft &&
                r.category_id === draft.category_id)),
        );
        if (latest && original)
          return { ok: false, message: "Otra sesión modificó esta ficha.", latest };
        return fail(
          "La ficha cambió. Conservamos tu borrador. Comprueba su estado en otra pestaña.",
        );
      }
      return fail(
        messages[error.message] ??
          messages[error.code] ??
          "No se confirmó el guardado. Revisa la conexión y los datos antes de reintentar.",
      );
    }
    if (data !== draft.id) return fail("Verifica el resultado antes de volver a guardar.");
    updateTag("tg-catalog");
    return { ok: true };
  } catch {
    return fail(
      "No se pudo confirmar el cambio. Tu borrador sigue aquí. Comprueba la conexión.",
    );
  }
}
