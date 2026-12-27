import { requireAdmin } from "@/lib/admin/session";
import { type Section } from "@/lib/admin/catalog/model";
import { MediaProvider } from "../site/Picker";
import { hydrated } from "@/lib/site/model";
import { CatalogPanel } from "./CatalogPanel";
export async function CatalogPage({ section }: { section: Section }) {
  const { client } = await requireAdmin();
  const [{ data, error }, images] = await Promise.all([
    client.rpc("tg_admin_catalog"),
    client.rpc("tg_media_site"),
  ]);
  if (error || !data || !images.data)
    return (
      <section role="alert">
        <h1>Catálogo</h1>
        <p>No pudimos cargar el catálogo completo.</p>
        <a className="underline" href="">
          Volver a intentar
        </a>
      </section>
    );
  return (
    <MediaProvider initial={hydrated(images.data)}><CatalogPanel
      catalog={data}
      initial={section}
      now={new Date().getTime()}
    /></MediaProvider>
  );
}
