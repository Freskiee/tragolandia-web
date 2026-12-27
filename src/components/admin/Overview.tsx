import Image from "next/image";
import { ArrowUpRight, CalendarDays, Shapes, Tags, Sun, RefreshCw } from "lucide-react";
import type { getOverview } from "@/lib/admin/overview";
import s from "./Panel.module.css";

type Data = Awaited<ReturnType<typeof getOverview>>;
const links = [
  { name: "Explorar menú", url: "/menu", photo: "mojito.webp" },
  { name: "Promociones", url: "/#promociones", photo: "patito-premiado.webp" },
  { name: "Ubicación", url: "/#ubicacion", photo: "fachada.webp" },
];

export function Overview({ data }: { data: Data }) {
  const date = new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Mexico_City",
  }).format(new Date());
  if (!data)
    return (
      <section className={s.card} role="alert">
        <h1>Resumen</h1>
        <p>No pudimos obtener el catálogo completo.</p>
        <a href="/admin" className={s.retry}>
          <RefreshCw size={17} />
          Volver a intentar
        </a>
      </section>
    );
  const { counts, total } = data;
  const status = [
    { label: "Disponibles", value: counts.available, color: "#088579" },
    { label: "Agotados", value: counts.unavailable, color: "#e53950" },
    { label: "Ocultos", value: counts.hidden, color: "#8993ae" },
    { label: "Por confirmar", value: counts.pending, color: "#efa815" },
  ];
  let end = 0;
  const ring = status
    .map(({ value, color }) => {
      const start = end;
      end += (value * 100) / (total || 1);
      return color + " " + start + "% " + end + "%";
    })
    .join(",");
  return (
    <>
      <div className={s.heading}>
        <h1>Resumen</h1>
        <p>
          <CalendarDays size={17} />
          {date}
        </p>
      </div>
      <div className={s.grid}>
        <section className={s.card}>
          <h2>Estado del catálogo</h2>
          <div className={s.chart}>
            <div
              className={s.ring}
              style={{ background: total ? "conic-gradient(" + ring + ")" : "#eceff5" }}
            >
              <div>
                <strong>{total}</strong>Productos
              </div>
            </div>
            <dl>
              {status.map(({ label, color, value }) => (
                <div key={label}>
                  <dt>
                    <i style={{ background: color }} />
                    {label}
                  </dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
        <section className={s.card}>
          <h2>Contenido del sitio</h2>
          <dl className={s.stats}>
            <div>
              <dt>
                <Shapes />
                Categorías
              </dt>
              <dd>{data.categories}</dd>
            </div>
            <div>
              <dt>
                <Tags />
                Promociones activas
              </dt>
              <dd>{data.promotions}</dd>
            </div>
            <div>
              <dt>
                <Sun />
                Temporadas activas
              </dt>
              <dd>{data.seasons}</dd>
            </div>
          </dl>
        </section>
      </div>
      <section className={s.shortcuts}>
        <h2>Accesos rápidos</h2>
        <div>
          {links.map((l,i) => (
            <a key={l.url} href={l.url} target="_blank" rel="noopener">
              <Image
                unoptimized={data.photos[i]?.startsWith("/media/files/")} src={data.photos[i]||"/images/inicio/" + l.photo}
                alt=""
                width={128}
                height={128}
                sizes="64px"
              />
              {l.name}
              <ArrowUpRight size={20} aria-hidden />
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
