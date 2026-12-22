import Link from "next/link";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { business as contact } from "@/data/business";
import { visibleLinks } from "@/data/navigation";
import { legacySite } from "@/lib/site/defaults";
import type { Business, Home } from "@/lib/site/model";
import { Brand } from "./Header";
import { HomeLink } from "./HomeLink";
import { Schedule } from "./Schedule";
import { FooterGroup } from "./FooterGroup";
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
          <div className={styles.identity}>
            <Brand />
            <p className="mt-5">
              Bebidas PA&apos; TODOS,
              <br /> PA&apos; LLEVAR.
            </p>
          </div>
          <FooterGroup title="Explora">
            <nav aria-label="Pie de página">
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
          </FooterGroup>
          <div className={styles.contact}>
            <h2>Contacto</h2>
            <div className={styles.direct}>
              <a href={business.whatsapp}>
                <MessageCircle aria-hidden="true" size={18} />
                WhatsApp · {business.phone}
              </a>
              <a href={`mailto:${contact.email}`}>
                <Mail aria-hidden="true" size={18} />
                {contact.email}
              </a>
              {business.contact && business.contact.trim() !== contact.email && (
                <p>{business.contact}</p>
              )}
            </div>
            <div className={styles.social}>
              <a
                href={`https://www.instagram.com/${business.instagram}/`}
                aria-label={`Instagram · @${business.instagram}`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.4" cy="6.6" r="1.2" fill="currentColor" stroke="none" />
                </svg>
                <span>Instagram · @{business.instagram}</span>
              </a>
              <a
                href={business.facebook_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Facebook · ${business.facebook}`}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22 12a10 10 0 1 0-11.6 9.87V15H8v-3h2.4V9.8c0-2.6 1.5-4 3.9-4 1.1 0 2.2.2 2.2.2v2.6h-1.3c-1.3 0-1.6.8-1.6 1.6V12h2.8l-.45 3H13.6v6.87A10 10 0 0 0 22 12Z" />
                </svg>
                <span>Facebook · {business.facebook}</span>
              </a>
              <a
                href={"https://www.tiktok.com/@" + business.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`TikTok · @${business.tiktok}`}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M13 2h3.5A5.7 5.7 0 0 0 22 7.5V11a9 9 0 0 1-5.5-1.8v6.5a6.6 6.6 0 1 1-7.7-6.5v3.6a3.1 3.1 0 1 0 4.2 2.9Z" />
                </svg>
                <span>TikTok · @{business.tiktok}</span>
              </a>
            </div>
            <address className="mt-3 max-w-xs not-italic">
              <a href={business.map_url}>
                <MapPin aria-hidden="true" size={18} />
                {business.address}
              </a>
            </address>
          </div>
          <FooterGroup title="Horarios">
            <Schedule shop={business} />
          </FooterGroup>
        </div>
        <div className={styles.legal}>
          <p>© {business.name} · Querétaro, México</p>
          <p>Venta de alcohol exclusiva a mayores de edad. Precios sujetos a cambios.</p>
        </div>
      </div>
    </footer>
  );
}
