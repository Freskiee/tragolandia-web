import { useState } from "react";
import { Copy, Pencil } from "lucide-react";
import { localDate, norm } from "@/lib/admin/catalog/model";
import { pesos } from "@/lib/cart";
import { modes, weekdays, running, type Promo, type Deal } from "@/lib/site/model";
import {
  Add,
  Check,
  Text,
  NumberBox,
  Dates,
  Pick,
  Preview,
  Season,
  toggle,
  replace,
  type Context,
  type Form,
} from "./Fields";

import s from "./Site.module.css";
function summary(d: Deal) {
  if (d.mode === "percent") return d.amount + " % de descuento";
  if (["price", "bundle", "fixed"].includes(d.mode))
    return modes[d.mode] + " · " + pesos(d.amount ?? 0);
  return modes[d.mode];
}
export function Offers({ site, catalog, now, open }: Context & { open: (x: Promo) => void }) {
  const [q, search] = useState("");
  return (
    <div className={s.block}>
      <input
        aria-label="Buscar promoción"
        type="search"
        value={q}
        onChange={(e) => search(e.target.value)}
        placeholder="Buscar promoción"
      />
      {site.promociones
        .filter((p) => norm(p.title).includes(norm(q)))
        .map((p) => {
          const live =
            running(p, now) &&
            (!p.season_id ||
              catalog.seasons.some(
                (x) =>
                  x.id === p.season_id &&
                  x.active &&
                  x.published &&
                  (!x.starts_at || Date.parse(x.starts_at) <= now) &&
                  (!x.ends_at || Date.parse(x.ends_at) > now),
              ));
          return (
            <div className={s.row} key={p.id}>
              <Preview
                small
                m={site.multimedia.find((m) => m.id === (p.image_id || p.video_id))}
              />
              <div className={s.meta}>
                <span className={s.pill} data-on={live}>
                  {!p.published
                    ? !p.active
                      ? "Archivada"
                      : "Borrador"
                    : !p.active
                      ? "Pausada"
                      : live
                        ? "Vigente"
                        : p.ends_at && Date.parse(p.ends_at) <= now
                          ? "Finalizada"
                          : "Programada"}
                </span>
                <b>{p.title}</b>
                <small>
                  {summary(p.deal)}{" "}
                  {p.starts_at && " · " + localDate(p.starts_at).replace("T", " ")}
                </small>
              </div>
              <div className={s.moves}>
                <button type="button" aria-label={"Editar " + p.title} onClick={() => open(p)}>
                  <Pencil size={18} />
                </button>
                <button
                  type="button"
                  aria-label={"Duplicar " + p.title}
                  onClick={() =>
                    open({
                      ...p,
                      id: crypto.randomUUID(),
                      title: p.title + " · Copia",
                      active: true,
                      published: false,
                    })
                  }
                >
                  <Copy size={18} />
                </button>
              </div>
            </div>
          );
        })}
      <small>
        Las promociones no se acumulan. El carrito aplica el mayor ahorro entre las promociones
        vigentes.
      </small>
    </div>
  );
}
export function Promotion({ value: v, patch, site, catalog }: Form<Promo>) {
  const d = v.deal,
    change = (x: Partial<Deal>) => patch({ deal: { ...d, ...x } });
  const image = (id: string | null) => site.multimedia.find((m) => m.id === id);
  return (
    <>
      <div className={s.two}>
        <div className={s.block}>
          <h2>Contenido de la promoción</h2>
          <Text label="Título" required v={v.title} set={(title) => patch({ title })} />
          <Text
            label="Descripción"
            area
            required
            v={v.description}
            set={(description) => patch({ description })}
          />
          <Text
            area
            label="Condiciones"
            v={v.terms}
            set={(terms) => patch({ terms: terms || null })}
          />
          <Pick
            destination={"promotions:"+v.id+":image_id"} kind="image"
            site={site}
            id={v.image_id}
            set={(x) => patch({ image_id: x || null })}
          />
          <Pick
            destination={"promotions:"+v.id+":video_id"} kind="video"
            site={site}
            id={v.video_id}
            set={(x) => patch({ video_id: x || null })}
          />
        </div>
        <div className={s.pane}>
          <div className={s.preview}>
            <small>VISTA PREVIA</small>
            <Preview m={image(v.image_id)} />
            <h3>{v.title || "Título de la promoción"}</h3>
            <p>{v.description}</p>
            <strong>{v.terms}</strong>
            <Preview m={image(v.video_id)} />
            {d.mode !== "info" && <small>{summary(d)}</small>}
          </div>
          <div className={s.block}>
            <h2>Dónde se muestra</h2>
            <div className={s.actions}>
              {["home", "menu"].map((x) => (
                <Check
                  key={x}
                  label={x === "home" ? "Portada" : "Menú"}
                  v={d.places.includes(x)}
                  set={() => change({ places: toggle(d.places, x) })}
                />
              ))}
            </div>
            <NumberBox
              label="Orden de aparición"
              whole
              max={9999}
              v={d.position}
              set={(x) => change({ position: x ?? 0 })}
            />
          </div>
        </div>
      </div>
      <div className={s.block}>
        <h2>Beneficio y participantes</h2>
        <div className={s.grid}>
          <label>
            Tipo de promoción
            <select
              value={d.mode}
              onChange={(e) => change({ mode: e.target.value as Deal["mode"], amount: null })}
            >
              {Object.entries(modes).map(([k, t]) => (
                <option key={k} value={k}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          {!["pair", "info"].includes(d.mode) && (
            <NumberBox
              label={
                d.mode === "percent"
                  ? "Porcentaje"
                  : d.mode === "bundle"
                    ? "Precio del paquete en MXN"
                    : "Importe en MXN"
              }
              required
              min={0.01}
              max={d.mode === "percent" ? 100 : 99999999}
              v={d.amount}
              set={(amount) => change({ amount })}
            />
          )}
        </div>
        <p>
          {d.mode === "pair"
            ? "Se descuenta una unidad por cada dos de la misma opción."
            : d.mode === "bundle"
              ? "El paquete requiere todas las cantidades indicadas."
              : d.mode === "info"
                ? "No cambia el importe del carrito."
                : "El beneficio se aplica por unidad."}{" "}
          Los descuentos no se acumulan.
        </p>
        {d.targets.map((t, i) => {
          const product = catalog.products.find((p) => p.id === t.product);
          const opts = product ? [...product.variants, ...product.formats] : [];
          const update = (v: Partial<typeof t>) =>
            change({ targets: replace(d.targets, i, v) });
          return (
            <div className={s.block} key={i}>
              <div className={s.grid}>
                <label>
                  Producto participante
                  <select
                    required
                    value={t.product}
                    onChange={(e) => update({ product: e.target.value, option: "" })}
                  >
                    <option value="">Selecciona un producto</option>
                    {catalog.products.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name} · {p.group_name} {p.contains_alcohol ? "· +18" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                {(opts.length > 0 || t.option) && (
                  <label>
                    Variante o presentación
                    <select
                      value={t.option}
                      onChange={(e) => update({ option: e.target.value })}
                    >
                      <option value="">Todas</option>
                      {opts.map((o) => (
                        <option key={o.name}>{o.name}</option>
                      ))}
                      {t.option && !opts.some((x) => x.name === t.option) && (
                        <option disabled value={t.option}>
                          Revisar opción retirada
                        </option>
                      )}
                    </select>
                  </label>
                )}
                {d.mode === "bundle" && (
                  <NumberBox
                    required
                    whole
                    label="Unidades por paquete"
                    v={t.qty}
                    min={1}
                    max={100}
                    set={(x) => update({ qty: x ?? 1 })}
                  />
                )}
              </div>
              <Add
                label="Quitar participante"
                click={() => change({ targets: d.targets.filter((_, j) => i !== j) })}
              />
            </div>
          );
        })}
        <Add
          label="Añadir participante"
          click={() =>
            change({ targets: [...d.targets, { product: "", qty: 1, option: "" }] })
          }
        />
      </div>
      <div className={s.block}>
        <h2>Vigencia</h2>
        <Season
          id={v.season_id}
          catalog={catalog}
          set={(x) => patch({ season_id: x || null })}
        />
        <Dates value={v} patch={patch} />
        <div className={s.week}>
          {weekdays.map((day, i) => (
            <Check
              key={day}
              label={day.slice(0, 3)}
              v={d.days.includes(i + 1)}
              set={() => change({ days: toggle(d.days, i + 1) })}
            />
          ))}
        </div>
        <div className={s.grid}>
          <Text label="Desde" type="time" v={d.from} set={(from) => change({ from })} />
          <Text label="Hasta" type="time" v={d.to} set={(to) => change({ to })} />
        </div>
        <small>
          Deja ambas horas vacías para todo el día. La madrugada cuenta como parte del día de
          inicio.
        </small>
        <div className={s.actions}>
          <Check label="Activa" v={v.active} set={(active) => patch({ active })} />
          <Check
            label="Publicar según vigencia"
            v={v.published}
            set={(published) => patch({ published })}
          />
          <Add
            label="Archivar promoción"
            click={() => patch({ active: false, published: false })}
          />
        </div>
        {!v.active && !v.published && (
          <div className={s.note}>
            Se archivará al guardar. Puedes reactivarla desde esta ficha.
          </div>
        )}
      </div>
    </>
  );
}
