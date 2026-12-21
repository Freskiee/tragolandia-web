import { requireAdmin } from "@/lib/admin/session";
import { type Catalog, type Section } from "@/lib/admin/catalog/model";
import { CatalogPanel } from "./CatalogPanel";
export async function CatalogPage({ section }: { section: Section }) {
  const { client } = await requireAdmin();
  const [{ data, error }, images] = await Promise.all([
    client.rpc("tg_admin_catalog"),
    client.from("tg_media").select("id,title").eq("kind", "image"),
  ]);
  if (error || !data)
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
    <CatalogPanel
      catalog={{
        ...data,
        images: (data as Catalog).images.map((i) => ({
          ...i,
          title: images.data?.find((m) => m.id === i.id)?.title,
        })),
      }}
      initial={section}
      now={new Date().getTime()}
    />
  );
}
