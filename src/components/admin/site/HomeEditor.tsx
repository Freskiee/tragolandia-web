import { useState } from "react";
import { blocks, period, type Home } from "@/lib/site/model";
import { saveCatalog } from "@/app/admin/catalog-actions";
import {
  Text,
  Add,
  Check,
  Dates,
  Season,
  Pick,
  Moves,
  Preview,
  replace,
  type Form,
} from "./Fields";
import { HomeMedia } from "./FacadeEditor";
import s from "./Site.module.css";
export function HomeEditor({ value: v, patch, catalog, site }: Form<Home>) {
  const [products, setProducts] = useState(catalog.products),
    [id, select] = useState(""),
    [msg, report] = useState(""),
    [busy, wait] = useState(false);
  const item = products.find((x) => x.id === id);
  async function feature() {
    if (
      !item ||
      !confirm(
        (item.featured ? "Quitar de destacados a " : "Destacar en la portada a ") +
          item.name +
          " ahora?",
      )
    )
      return;
    wait(true);
    try {
      const next = { ...item, featured: !item.featured };
      const result = await saveCatalog(item, next, []);
      if (result.ok) {
        setProducts(products.map((p) => (p.id === id ? next : p)));
        report("Destacados actualizados.");
      } else report(result.message);
    } catch {
      report("No se pudo confirmar el cambio. Revisa Productos.");
    } finally {
      wait(false);
    }
  }
  const media = (id: string) => site.multimedia.find((x) => x.id === id);
  return (
    <>
      <HomeMedia dirty={()=>patch({})}/>
      <div className={s.two}>
        <div className={s.block}>
          <h2>Orden de la portada</h2>
          <p>Usa las flechas para mover una sección. Desmárcala para ocultarla.</p>
          {v.sections.map(({ key, show }, i) => (
            <div className={s.row} key={key}>
              <Check
                label={blocks[key]}
                v={show}
                set={(show) => patch({ sections: replace(v.sections, i, { show }) })}
              />
              <Moves i={i} list={v.sections} set={(sections) => patch({ sections })} />
            </div>
          ))}
        </div>
        <div className={s.pane}>
          <div className={s.block}>
            <h2>Aviso temporal</h2>
            <Text
              area
              label="Texto sobre la portada"
              v={v.notice.text}
              set={(text) => patch({ notice: { ...v.notice, text } })}
            />
            <Dates value={v.notice} patch={(x) => patch({ notice: { ...v.notice, ...x } })} />
          </div>
          <div className={s.block}>
            <h2>Bebidas destacadas</h2>
            <p>Este cambio se guarda por separado en Productos.</p>
            <div className={s.actions}>
              {products
                .filter((p) => p.featured)
                .map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    className={s.pill}
                    onClick={() => select(p.id)}
                  >
                    {p.name}
                  </button>
                ))}
            </div>
            <label>
              Producto
              <select value={id} onChange={(e) => select(e.target.value)}>
                <option value="">Seleccionar</option>
                {products.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name} · {p.group_name}
                  </option>
                ))}
              </select>
            </label>
            {item && (
              <button
                type="button"
                className={s.row}
                disabled={busy || !site.revision}
                onClick={feature}
              >
                {item.featured ? "Quitar de destacados" : "Destacar ahora"}
              </button>
            )}
            {msg && <span role="status">{msg}</span>}
          </div>
        </div>
      </div>
      <div className={s.block}>
        <h2>Banners y campañas de temporada</h2>
        <p>Se muestran antes de las secciones de la portada.</p>
        {v.banners.map((b, i) => {
          const update = (x: Partial<typeof b>) =>
            patch({ banners: replace(v.banners, i, x) });
          return (
            <div className={s.block} key={i}>
              <div className={s.row}>
                <b>Banner {i + 1}</b>
                <Moves list={v.banners} i={i} remove set={(banners) => patch({ banners })} />
              </div>
              <div className={s.two}>
                <div className={s.pane}>
                  <Text
                    label="Texto del banner"
                    v={b.title}
                    set={(title) => update({ title })}
                  />
                  <Pick
                    destination={"banners:"+i} kind="image"
                    site={site}
                    id={b.media}
                    set={(media) => update({ media })}
                    required
                  />
                  <Season
                    catalog={catalog}
                    id={b.season}
                    set={(season) => update({ season })}
                  />
                </div>
                <Preview m={media(b.media)} />
              </div>
              <Dates value={b} patch={update} />
            </div>
          );
        })}
        <Add
          label="Añadir banner"
          click={() =>
            patch({ banners: [...v.banners, { title: "", media: "", season: "", ...period }] })
          }
        />
      </div>
      <div className={s.block}>
        <h2>Videos y reels</h2>
        {v.reels.map((id, i) => (
          <div key={i} className={s.row}>
            <Preview small m={media(id)} />
            <Pick
              required
              site={site}
              destination={"reels:"+i} kind="video"
              id={id}
              set={(x) => patch({ reels: v.reels.map((n, j) => (i === j ? x : n)) })}
            />
            <Moves i={i} list={v.reels} remove set={(reels) => patch({ reels })} />
          </div>
        ))}
        <Add label="Añadir video" click={() => patch({ reels: [...v.reels, ""] })} />
      </div>
    </>
  );
}
