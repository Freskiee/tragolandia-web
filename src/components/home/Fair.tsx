import Image from "next/image";
import { business, eventUrl, mapUrl } from "@/data/business";
import styles from "./Fair.module.css";

export function Prize() {
  return (
    <section id="promociones" className={styles.prize} aria-labelledby="prize-title">
      <div className={`shell ${styles.ticket}`}>
        <div className={styles.stamp}>
          <Image
            src="/images/inicio/patito-premiado.webp"
            width={800}
            height={800}
            sizes="(min-width: 768px) 330px, 48vw"
            alt="Patito con lentes y un boleto de estrella"
          />
        </div>
        <div className={styles.ticketText}>
          <p className={styles.kicker}>Patitos coleccionables</p>
          <h2 id="prize-title" className="fair-title">
            Patito <span className="text-cherry">premiado</span>
          </h2>
          <p>
            Cada bebida es un boleto. Elige un patito para adoptar y busca la marca del premio.
          </p>
          <strong>¡Si te toca el marcado, tu bebida sale gratis!</strong>
        </div>
      </div>
    </section>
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

export function Events() {
  return (
    <section id="eventos" className={styles.events} aria-labelledby="events-title">
      <div className={styles.eventPhoto}>
        <Image
          src="/images/inicio/para-llevar.webp"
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
        <a className="fair-link" href={eventUrl}>
          Cotizar por WhatsApp <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}

export function Venue() {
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
          src="/images/inicio/fachada.webp"
          alt="Marquesina iluminada de Tragolandia sobre la entrada"
          width={800}
          height={1067}
          sizes="(min-width: 768px) 31vw, 90vw"
        />
        <Image
          src="/images/inicio/feria.webp"
          alt="Interior del local con murales de feria y luces de colores"
          width={1280}
          height={960}
          sizes="(min-width: 768px) 40vw, 46vw"
        />
        <Image
          src="/images/inicio/patitos.webp"
          alt="Colección de patitos de colores en la vitrina"
          width={800}
          height={1067}
          sizes="(min-width: 768px) 22vw, 46vw"
        />
      </div>
      <address className="mx-auto max-w-md text-lg not-italic">{business.address}</address>
      <a className="fair-link" href={mapUrl}>
        Cómo llegar <span aria-hidden="true">↗</span>
      </a>
    </section>
  );
}
