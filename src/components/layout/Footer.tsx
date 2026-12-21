import { HomeLink } from "./HomeLink";
import Link from "next/link";
import { legacySite } from "@/lib/site/defaults";
import type { Business, Home } from "@/lib/site/model";
import { Schedule } from "./Schedule";
import { visibleLinks } from "@/data/navigation";
import { Brand } from "./Header";
import styles from "./Footer.module.css";

export function Footer({
  shop: business = legacySite.negocio,
  sections = legacySite.inicio.sections,
}: {
  shop?: Business;
  sections?: Home["sections"];
}) {
  return (
    <footer className={styles.footer}>
      <div className="shell">
        <div className={styles.columns}>
          <div>
            <Brand />
            <p className="mt-5">
              Bebidas PA&apos; TODOS,
              <br /> PA&apos; LLEVAR.
            </p>
          </div>
          <nav aria-label="Pie de página">
            <h2>Explora</h2>
            <HomeLink>Inicio</HomeLink>
            {visibleLinks(sections).map(({ label, href }) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
            {sections.some((x) => x.key === "steps" && x.show) && (
              <Link href="/#pedidos">Cómo pedir</Link>
            )}
          </nav>
          <div>
            <h2>Contacto</h2>
            <a href={business.whatsapp}>WhatsApp · {business.phone}</a>
            <a href={`https://www.instagram.com/${business.instagram}/`}>
              Instagram · @{business.instagram}
            </a>
            <a href={business.facebook_url} target="_blank" rel="noopener noreferrer">
              Facebook · {business.facebook}
            </a>
            <a
              href={"https://www.tiktok.com/@" + business.tiktok}
              target="_blank"
              rel="noopener noreferrer"
            >
              TikTok · @{business.tiktok}
            </a>
            <address className="mt-3 max-w-xs not-italic">
              <a href={business.map_url}>{business.address}</a>
            </address>
            <p>{business.contact}</p>
          </div>
          <div>
            <h2>Horarios</h2>
            <Schedule shop={business} />
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-white/20 py-6 text-sm">
          <p>© {business.name} · Querétaro, México</p>
          <p>Venta de alcohol exclusiva a mayores de edad. Precios sujetos a cambios.</p>
        </div>
      </div>
    </footer>
  );
}
