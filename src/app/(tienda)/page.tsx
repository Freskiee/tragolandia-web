import { publicMetadata, description } from "@/lib/metadata";
import { Fragment } from "react";
import Image from "next/image";
import { current } from "@/lib/site/model";
import { legacySite } from "@/lib/site/defaults";
import { CatalogBridge } from "@/components/cart/CatalogBridge";
import { Mamalona, Reels } from "@/components/home/Reels";
import { Hero } from "@/components/home/Hero";
import { Menu, Featured } from "@/components/home/Menu";
import { Prize, OrderSteps, Events, Venue } from "@/components/home/Fair";
import { getCatalog } from "@/lib/catalog";

export const generateMetadata = () => publicMetadata(
  "/",
  "Tragolandia | Bebidas para llevar en Querétaro",
  description,
);
export default async function Home() {
  const catalog = await getCatalog();
  const { categories, products } = catalog;

  const site = catalog.site ?? legacySite;
  const { inicio, negocio } = site;
  const now = new Date().getTime();
  const sections = {
    hero: <Hero site={site} />,
    menu: <Menu categories={categories} />,
    featured: <Featured products={products} />,
    special: <Mamalona drink={products.find((p) => p.id === "tg-090")} />,
    promos: (
      <Prize
        business={negocio}
        promotions={catalog.promotions.filter((p) => !p.places || p.places.includes("home"))}
      />
    ),
    steps: <OrderSteps />,
    events: <Events business={negocio} site={site} />,
    reels: <Reels products={products} reels={catalog.reels} />,
    venue: <Venue business={negocio} photos={catalog.photos} site={site} />,
  };
  return (
    <main>
      <CatalogBridge catalog={catalog} />
      {inicio.notice.text && current(inicio.notice, now) && (
        <p className="bg-sun py-3 px-5 text-center font-bold text-midnight">
          {inicio.notice.text}
        </p>
      )}
      {inicio.banners.map((b, i) => {
        const m = site.multimedia.find((m) => m.id === b.media);
        if (
          !m ||
          !current(b, now) ||
          (b.season &&
            !catalog.seasons?.some(
              (s) =>
                s.id === b.season &&
                s.active &&
                (!s.starts_at || Date.parse(s.starts_at) <= now) &&
                (!s.ends_at || now < Date.parse(s.ends_at)),
            ))
        )
          return null;
        return (
          <figure key={i} className="shell py-4 text-center">
            <Image
              className="mx-auto max-h-[60vh] w-full object-contain"
              width={1440}
              height={520}
              unoptimized={m.bytes > 0}
              src={m.path}
              alt={m.alt || b.title}
            />
            {b.title && <figcaption className="font-bold mt-2 text-sun">{b.title}</figcaption>}
          </figure>
        );
      })}
      {inicio.sections.map(({ key, show }) => (
        <Fragment key={key}>{show && sections[key]}</Fragment>
      ))}
    </main>
  );
}
