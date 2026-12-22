import { business as contact } from "@/data/business";
import type { Promotion } from "@/types/menu";
import Image from "next/image";
import type { Business } from "@/lib/site/model";
import styles from "./Fair.module.css";

export function Prize({
  promotions,
  business,
}: {
  business: Business;
  promotions: Promotion[];
}) {
  if (!promotions.length)
    return (
      <section id="promociones" className="shell py-10 text-center">
        <h2 className="fair-title">Promociones</h2>
        <a className="fair-link" href={business.whatsapp}>
          Consultar promociones por WhatsApp
        </a>
      </section>
    );
  return (
    <div id="promociones">
      {promotions.map((p) => {
        const split = p.title.lastIndexOf(" ");
        return (
          <section className={styles.prize} key={p.id} aria-labelledby={"promo-" + p.id}>
            <div className={styles.ticket}>
              {p.tg_media && (
                <div className={styles.stamp}>
                  <Image
                    unoptimized={p.tg_media.path.startsWith("/media/files/")}
                    src={p.tg_media.path}
                    width={800}
                    height={800}
                    alt={p.alt || p.title}
                    sizes="(min-width: 768px) 330px, 48vw"
                  />
                </div>
              )}
              <div className={styles.ticketText}>
                {p.id === "patito-premiado" && (
                  <p className={styles.kicker}>Patitos coleccionables</p>
                )}
                <h2 id={"promo-" + p.id} className="fair-title">
                  {p.title.slice(0, split + 1)}
                  <span className="text-cherry">{p.title.slice(split + 1)}</span>
                </h2>
                <p>{p.description}</p>
                {p.video && (
                  <video
                    className="mt-3 w-full max-h-80"
                    controls
                    preload="none"
                    playsInline
                    src={p.video}
                    aria-label={p.title}
                  />
                )}
                {p.terms && <strong>{p.terms}</strong>}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
const steps = [
  {
    text: "Explora el menú",
    icon: (
      <>
        <path d="M11 6h24a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H11zM11 6a4 4 0 0 0-4 4v28a4 4 0 0 0 4 4M15 6v36" />
        <path d="M21 20h12l-2 13h-8zm6 0 2-6 4-1" />
      </>
    ),
  },
  {
    text: "Agrega tus productos al carrito",
    icon: (
      <>
        <path d="M4 8h6l6 24h22M13 15h30l-5 11H15M27 6v14m-6-7h12" />
        <circle cx="19" cy="39" r="2.5" />
        <circle cx="36" cy="39" r="2.5" />
      </>
    ),
  },
  {
    text: "Envía tu pedido por WhatsApp",
    icon: (
      <>
        <path d="M8 33A19 19 0 1 1 15 40L5 43Z" />
        <path d="M17 15q-4 4 3 12t12 4l1-3-6-3-2 2-5-5 2-2-3-6Z" fill="currentColor" />
      </>
    ),
  },
];

export function OrderSteps() {
  return (
    <section className={styles.order} aria-labelledby="order-title" id="pedidos">
      <div className="shell">
        <h2 id="order-title" className="fair-title">
          Cómo hacer <span className="text-sun">tu pedido</span>
        </h2>
        <ol className={styles.steps}>
          {steps.map(({ text, icon }, i) => (
            <li key={text}>
              <span className={styles.badge} aria-hidden="true">
                <svg
                  width="46"
                  height="46"
                  viewBox="0 0 48 48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {icon}
                </svg>
                <b>{i + 1}</b>
              </span>
              {text}
            </li>
          ))}
        </ol>
        <p className="text-center text-cream/85">
          Tu pedido queda sujeto a confirmación por parte de Tragolandia.
        </p>
      </div>
    </section>
  );
}

export function Events({
  photos,
  business,
}: {
  business: Business;
  photos: Record<string, string>;
}) {
  return (
    <section id="eventos" className={styles.events} aria-labelledby="events-title">
      <div className={styles.eventPhoto}>
        <Image
          unoptimized={photos["home-7"]?.startsWith("/media/files/")}
          src={photos["home-7"] ?? "/images/inicio/para-llevar.webp"}
          fill
          alt="Dos bebidas con gomitas y escarchado en un portavasos de Tragolandia"
          sizes="(min-width: 768px) 50vw, 100vw"
        />
      </div>
      <div className={styles.eventText}>
        <p className={styles.kicker}>La feria va a tu fiesta</p>
        <h2 className="fair-title" id="events-title">
          Eventos <span className="text-sun">privados</span>
        </h2>
        <p>
          Lleva las bebidas de Tragolandia a tu fiesta o reunión. Cuéntanos la fecha, el lugar
          y cuántas personas esperas.
        </p>
        <a
          className="fair-link"
          href={
            business.whatsapp +
            "?text=" +
            encodeURIComponent(
              "¡Hola, " + business.name + "! Me gustaría cotizar un evento privado.",
            )
          }
        >
          Cotizar por WhatsApp <span aria-hidden="true">↗</span>
        </a>
        <a
          className="mt-2 flex min-h-11 w-fit items-center text-base underline underline-offset-4 [overflow-wrap:anywhere]"
          href={`mailto:${contact.email}`}
        >
          {contact.email}
        </a>
      </div>
    </section>
  );
}

export function Venue({
  photos,
  business,
}: {
  business: Business;
  photos: Record<string, string>;
}) {
  return (
    <section className={`shell ${styles.venue}`} id="ubicacion" aria-labelledby="venue-title">
      <h2 id="venue-title" className="fair-title">
        Conoce <span className="text-sun">Tragolandia</span>
      </h2>
      <p className="mx-auto mt-5 max-w-xl text-lg">
        Busca la marquesina de focos en Querétaro. Dentro te esperan las luces de la feria
        mexicana y los patitos de la barra.
      </p>
      <div className={styles.gallery}>
        <Image
          unoptimized={photos["home-4"]?.startsWith("/media/files/")}
          src={photos["home-4"] ?? "/images/inicio/fachada.webp"}
          alt="Marquesina iluminada de Tragolandia sobre la entrada"
          width={800}
          height={1067}
          sizes="(min-width: 768px) 31vw, 90vw"
        />
        <Image
          unoptimized={photos["home-5"]?.startsWith("/media/files/")}
          src={photos["home-5"] ?? "/images/inicio/feria.webp"}
          alt="Interior del local con murales de feria y luces de colores"
          width={1280}
          height={960}
          sizes="(min-width: 768px) 40vw, 46vw"
        />
        <Image
          unoptimized={photos["home-6"]?.startsWith("/media/files/")}
          src={photos["home-6"] ?? "/images/inicio/patitos.webp"}
          alt="Colección de patitos de colores en la vitrina"
          width={800}
          height={1067}
          sizes="(min-width: 768px) 22vw, 46vw"
        />
      </div>
      <address className="mx-auto max-w-md text-lg not-italic">{business.address}</address>
      <a className="fair-link" href={business.map_url}>
        Cómo llegar <span aria-hidden="true">↗</span>
      </a>
    </section>
  );
}
