import { HomeLink } from "./HomeLink";
import Link from "next/link";
import { business, mapUrl } from "@/data/business";
import { navigation } from "@/data/navigation";
import { Brand } from "./Header";
import styles from "./Footer.module.css";

export function Footer() {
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
            {navigation.map(({ label, href }) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
            <Link href="/#pedidos">Cómo pedir</Link>
          </nav>
          <div>
            <h2>Contacto</h2>
            <a href={business.whatsapp}>WhatsApp · {business.phone}</a>
            <a href={`https://www.instagram.com/${business.instagram}/`}>
              Instagram · @{business.instagram}
            </a>
            <a href={business.facebookUrl} target="_blank" rel="noopener noreferrer">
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
              <a href={mapUrl}>{business.address}</a>
            </address>
          </div>
          <div>
            <h2>Horarios</h2>
            <dl>
              <dt>Lunes</dt>
              <dd>Cerrado</dd>
              <dt>Martes a jueves y domingo</dt>
              <dd>15:00 a 22:00</dd>
              <dt>Viernes y sábado</dt>
              <dd>13:00 a 01:00 del día siguiente</dd>
            </dl>
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-white/20 py-6 text-sm">
          <p>© Tragolandia · Querétaro, México</p>
          <p>Venta de alcohol exclusiva a mayores de edad. Precios sujetos a cambios.</p>
        </div>
      </div>
    </footer>
  );
}
