import { requireAdmin } from "@/lib/admin/session";
import { hydrated, type Site, type Section } from "@/lib/site/model";
import { legacySite } from "@/lib/site/defaults";
import { MediaProvider } from "./Picker";
import { SitePanel } from "./SitePanel";
// Durante la revisión se permite consultar los recursos de 7.2 sin habilitar escrituras.
export async function SitePage({ section }: { section: Section }) {
  const { client } = await requireAdmin();
  const [info, catalog] = await Promise.all([
    client.rpc("tg_media_site"),
    client.rpc("tg_admin_catalog"),
  ]);
  let site: Site | undefined;
  if (info.data?.revision) site = hydrated(info.data);
  else if (info.error?.code === "PGRST202") {
    const [media, offers, links] = await Promise.all([
      client.from("tg_media").select("*"),
      client.from("tg_promotions").select("*"),
      client.from("tg_business_media").select("*"),
    ]);
    if (media.data && offers.data && links.data)
      site = hydrated({
        ...legacySite,
        multimedia: media.data.map((m) => ({ alt: "", season_id: null, bytes: 0, ...m })),
        slots: links.data,
        promociones: offers.data.map((p) => ({ video_id: null, ...p })),
      });
  }
  if (!site || catalog.error || !catalog.data)
    return (
      <p role="alert">
        No se pudo verificar la información. <a href={"/admin/" + section}>Reintentar</a>
      </p>
    );
  return (
    <MediaProvider initial={site}><SitePanel
      section={section}
      site={site}
      catalog={catalog.data}
      now={new Date().getTime()}
    /></MediaProvider>
  );
}
