import { checkAccess, sessionClient } from "@/lib/admin/session";
import { bucket } from "@/lib/site/file";
import { forms } from "@/lib/site/validate";
import { optimize } from "@/lib/site/upload";
import { revalidateTag } from "next/cache";
import type { Section, Site } from "@/lib/site/model";
const fail = (message: string, status = 400) => Response.json({ message }, { status });
export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (
      !origin ||
      new URL(origin).host !== request.headers.get("host") ||
      request.headers.get("sec-fetch-site") === "cross-site"
    )
      return fail("Origen inválido.", 403);
    const account = await checkAccess(await sessionClient("panel", true));
    if (!account) return fail("Inicia sesión con una cuenta administrativa.", 403);
    const size = Number(request.headers.get("content-length"));
    if (
      !size ||
      size > 4120000 ||
      !request.headers.get("content-type")?.startsWith("multipart/form-data")
    )
      return fail("Revisa el archivo. El límite es de 4 MB.", 413);
    const body = await request.formData();
    const section = String(body.get("section")) as Section,
      revision = String(body.get("revision"));
    if (!Object.hasOwn(forms, section) || !/^\w{32}$/.test(revision))
      return fail("La configuración requiere la migración 7.3.");
    const parsed = forms[section].safeParse(JSON.parse(String(body.get("draft"))));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return fail(
        /^[A-ZÁÉÍÓÚ].*[áéíóúñ]|^(Completa|Revisa|Selecciona|Un paquete|Deja|Hay)/.test(
          issue.message,
        )
          ? issue.message
          : "Revisa los campos obligatorios, fechas y formatos de " + section + ".",
      );
    }
    const draft = parsed.data;
    const file = body.get("file");
    const db = account.client;
    if (file instanceof File && "kind" in draft) {
      const { data, error } = await db.rpc("tg_site");
      if (error || data?.revision !== revision)
        return fail(
          "Otra sesión guardó cambios. Revisa la versión actual antes de continuar.",
          409,
        );
      const upload = await optimize(file, draft.kind).catch(() => null);
      if (!upload)
        return fail(
          "Archivo inválido. Usa JPG, PNG o WebP, MP4 H.264 hasta 1080p o MP3 de hasta 4 MB.",
        );
      draft.path = "/media/files/" + upload.name;
      draft.bytes = upload.bytes.length;
      const match = (data as Site).multimedia.find((m) => m.path === draft.path);
      if (match && match.id !== draft.id)
        return fail(
          "Ya existe en la biblioteca. Reutiliza " + (match.title || match.id) + ".",
        );
      if (!match) {
        const storage = db.storage.from(bucket);
        const result = await storage.upload(upload.name, upload.bytes, {
          upsert: false,
          contentType: upload.contentType,
        });
        if (result.error && !(await storage.exists(upload.name)).data)
          return fail(
            "No se pudo subir al almacenamiento privado. Revisa el bucket y su capacidad.",
            503,
          );
      }
    }
    const { error } = await db.rpc("tg_save_site", { section, revision, draft });
    if (error) {
      if (error.message === "stale_catalog")
        return fail(
          "Otra sesión guardó cambios. Revisa la versión actual antes de continuar.",
          409,
        );
      if (error.message === "asset_in_use")
        return fail("El recurso está en uso. Retira sus referencias antes de archivarlo.");
      if (error.message === "invalid_file")
        return fail("Selecciona un archivo publicado del tipo indicado.");
      if (error.message === "invalid_target")
        return fail("Revisa los productos y variantes participantes.");
      return fail("No se guardó. Revisa los datos y las referencias seleccionadas.");
    }
    revalidateTag("tg-catalog", { expire: 0 });
    return Response.json({ ok: true });
  } catch {
    return fail(
      "No se pudo confirmar el guardado. Revisa el estado en otra pestaña antes de repetirlo.",
      503,
    );
  }
}
