"use client";
import { useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Copy,
  Star,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { Thumbnail } from "./Thumbnail";
import {
  type Catalog,
  type Row,
  type Item,
  type Section,
  availability,
  sectionNames,
  kindNames,
  kind,
  norm,
  fresh,
  price,
  status,
  localDate,
} from "@/lib/admin/catalog/model";
import {useMedia} from "../site/Picker";
import { Editor } from "./Editor";
import s from "./Catalog.module.css";

const titles = {
  products: "Productos",
  categories: "Categorías",
  subcategories: "Subcategorías",
  seasons: "Temporadas",
};
const blank = { category: "", sub: "", season: "", stock: "", kind: "", search: "" };
const count = 12;
function stock(p: Item) {
  return p.active && p.published ? p.availability : "hidden";
}
export function CatalogPanel({
  catalog:source,
  initial,
  now,
}: {
  catalog: Catalog;
  initial: Section;
  now: number;
}) {
  const {site}=useMedia();
  const catalog:Catalog={...source,images:site.multimedia.filter(m=>m.active&&m.published&&m.kind==="image").map(m=>({id:m.id,path:m.path,title:m.title||undefined}))};
  const [section, setSection] = useState(initial),
    [filters, setFilters] = useState(blank),
    [page, setPage] = useState(0),
    [expanded, toggle] = useState(false);
  const [edit, open] = useState<{ original: Row | null; draft: Row; quick?: boolean } | null>(
    null,
  );
  const [message, notify] = useState("");
  const products = section === "products";
  const cat = (id: string) => catalog.categories.find((c) => c.id === id);
  const records: Row[] = catalog[section];
  const list = records.filter((r) => {
    if ("name" in r) {
      const c = cat(r.category_id);
      return (
        (!filters.category ||
          r.category_id === filters.category ||
          r.related.includes(filters.category)) &&
        (!filters.sub || filters.sub === r.category_id + "/" + r.subcategory_id) &&
        (!filters.season || (r.season_id ?? "none") === filters.season) &&
        (!filters.kind || (c && kind(c) === filters.kind)) &&
        (!filters.stock || stock(r) === filters.stock) &&
        norm(
          [
            r.name,
            r.ingredients_text,
            r.group_name,
            ...r.components,
            ...r.variants.flatMap((v) => [v.name, v.display_name]),
          ].join(" "),
        ).includes(norm(filters.search))
      );
    }
    return (
      norm(r.title).includes(norm(filters.search)) &&
      (!filters.category || !("category_id" in r) || r.category_id === filters.category)
    );
  });
  const first = Math.min(page, Math.max(0, Math.ceil(list.length / count) - 1)) * count;
  function filter(values: Partial<typeof blank>) {
    setFilters({ ...filters, ...values });
    setPage(0);
    notify("");
  }
  const labels = {
    category: "Categoría",
    sub: "Subcategoría",
    season: "Temporada",
    stock: "Disponibilidad",
    kind: "Tipo",
  };
  function dropdown(key: keyof typeof labels, options: [string, string][]) {
    return (
      <select
        aria-label={labels[key]}
        value={filters[key]}
        onChange={(e) =>
          filter({ [key]: e.target.value, ...(key === "category" ? { sub: "" } : {}) })
        }
      >
        <option value="">{labels[key]}</option>
        {options.map(([id, title]) => (
          <option key={id} value={id}>
            {title}
          </option>
        ))}
      </select>
    );
  }
  const active = Object.values(filters).some(Boolean);
  const quick = (r: Item, key: string) =>
    open({
      original: r,
      draft:
        key === "hidden"
          ? { ...r, published: false }
          : { ...r, active: true, published: true, availability: key as Item["availability"] },
      quick: true,
    });
  function info(r: Row) {
    if ("name" in r)
      return (
        <>
          {cat(r.category_id)?.title}
          {r.contains_alcohol && " · Con alcohol"}
          {!r.contains_alcohol &&
            !["sin-alcohol", "helados", "botanas"].includes(r.category_id) &&
            " · Sin alcohol"}
          {r.variants.length > 0 && " · " + r.variants.length + " variantes"}
          {r.formats.length > 0 && " · " + r.formats.length + " presentaciones"}
        </>
      );
    if ("members" in r) return r.members.length + " productos";
    const n = catalog.products.filter((p) =>
      "category_id" in r
        ? p.category_id === r.category_id && p.subcategory_id === r.id
        : p.category_id === r.id || p.related.includes(r.id),
    ).length;
    return (
      ("category_id" in r ? cat(r.category_id)?.title : kindNames[kind(r)]) +
      " · " +
      n +
      " productos"
    );
  }
  return (
    <section className={s.root}>
      <div className={s.heading}>
        <div>
          <span className={s.eyebrow}>Catálogo</span>
          <h1>
            {titles[section]} <small>{records.length}</small>
          </h1>
        </div>
        <button
          className={s.primary}
          onClick={() => open({ original: null, draft: fresh(section, catalog) })}
        >
          <Plus size={18} /> {products ? "Nuevo" : "Nueva"} {sectionNames[section]}
        </button>
      </div>
      {initial === "categories" && (
        <div className={s.tabs}>
          {(["categories", "subcategories"] as const).map((k) => (
            <button
              key={k}
              aria-pressed={k === section}
              onClick={() => {
                setSection(k);
                filter(blank);
              }}
            >
              {titles[k]}
            </button>
          ))}
        </div>
      )}
      {message && !edit && (
        <div role="status" className={s.success}>
          <CheckCircle2 size={19} />
          {message}
        </div>
      )}
      <div className={s.box}>
        <div className={s.tools}>
          <div className={s.line}>
            <label className={s.search}>
              <Search size={19} />
              <input
                type="search"
                aria-label="Buscar"
                placeholder={products ? "Nombre o ingrediente" : "Buscar por título"}
                value={filters.search}
                onChange={(e) => filter({ search: e.target.value })}
              />
            </label>
            {products && (
              <button
                className={s.mobileFilter}
                aria-expanded={expanded}
                onClick={() => toggle(!expanded)}
              >
                <SlidersHorizontal size={17} />
                Filtros
              </button>
            )}
          </div>
          {(products || section === "subcategories") && (
            <div className={s.filters} data-open={expanded || !products}>
              {dropdown(
                "category",
                catalog.categories.map((c) => [c.id, c.title]),
              )}
              {products && (
                <>
                  {dropdown(
                    "sub",
                    catalog.subcategories
                      .filter((g) => !filters.category || g.category_id === filters.category)
                      .map((g) => [g.category_id + "/" + g.id, g.title]),
                  )}
                  {dropdown("season", [
                    ["none", "Sin temporada"],
                    ...catalog.seasons.map((c) => [c.id, c.title] as [string, string]),
                  ])}
                  {dropdown("stock", Object.entries(availability))}
                  {dropdown("kind", Object.entries(kindNames))}
                </>
              )}
            </div>
          )}
          {active && (
            <div className={s.line}>
              <small role="status">{list.length} resultados</small>
              <button className={s.link} onClick={() => filter(blank)}>
                Limpiar filtros
              </button>
            </div>
          )}
        </div>
        <table className={s.table} aria-label={titles[section]}>
          <thead>
            <tr>
              <th>{products ? "Producto" : "Nombre"}</th>
              <th className={s.order}>Orden</th>
              {products && <th>Precio MXN</th>}
              {section === "seasons" && <th>Vigencia · CDMX</th>}
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {list.slice(first, first + count).map((r) => {
              const title = "name" in r ? r.name : r.title;
              const accessible =
                records.some(
                  (other) =>
                    other !== r && ("name" in other ? other.name : other.title) === title,
                ) && "category_id" in r
                  ? title + " · " + cat(r.category_id)?.title
                  : title;
              return (
                <tr key={"category_id" in r ? r.category_id + "/" + r.id : r.id}>
                  <td className={s.first}>
                    <div className={s.identity}>
                      {"image_id" in r && <Thumbnail catalog={catalog} id={r.image_id} />}
                      <div>
                        <button
                          className={s.name}
                          onClick={() => open({ original: r, draft: r })}
                        >
                          {title}
                          {"featured" in r && r.featured && (
                            <Star
                              aria-label="Destacado"
                              size={15}
                              fill="#ffcd38"
                              color="#915500"
                            />
                          )}
                        </button>
                        <small>{info(r)}</small>
                      </div>
                    </div>
                  </td>
                  <td className={s.order}>{r.position}</td>
                  {"name" in r && (
                    <td className={s.price}>
                      {r.formats.length
                        ? "Desde " + price(Math.min(...r.formats.map((f) => f.price_mxn ?? 0)))
                        : price(r.price_mxn)}
                    </td>
                  )}
                  {"members" in r && (
                    <td className={s.dates}>
                      {localDate(r.starts_at).replace("T", " ") || "Sin inicio"}
                      <br />
                      {localDate(r.ends_at).replace("T", " ") || "Sin fin"}
                    </td>
                  )}
                  <td className={s.state}>
                    {"name" in r ? (
                      <select
                        aria-label={"Disponibilidad de " + accessible}
                        data-stock={stock(r)}
                        value={stock(r)}
                        onChange={(e) => quick(r, e.target.value)}
                      >
                        {Object.entries(availability).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span data-stock={r.active && r.published ? "available" : "hidden"}>
                        {"members" in r
                          ? status(r, now)
                          : r.active && r.published
                            ? "Activa"
                            : "Inactiva"}
                      </span>
                    )}
                  </td>
                  <td className={s.actions}>
                    <div>
                      <button
                        title="Editar"
                        aria-label={"Editar " + accessible}
                        onClick={() => open({ original: r, draft: r })}
                      >
                        <Pencil size={17} />
                      </button>
                      {"name" in r && (
                        <button
                          title="Duplicar"
                          aria-label={"Duplicar " + accessible}
                          onClick={() =>
                            open({
                              original: null,
                              draft: {
                                ...r,
                                ...{
                                  id: crypto.randomUUID(),
                                  published: false,
                                  featured: false,
                                  name: r.name + " (copia)",
                                  position: r.position + 1,
                                  slug: undefined,
                                  video_id: null,
                                },
                              },
                            })
                          }
                        >
                          <Copy size={17} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && (
          <p className={s.empty}>Sin resultados. Prueba otra búsqueda o cambia los filtros.</p>
        )}
        {list.length > 0 && (
          <div className={s.pagination}>
            <span>
              {first + 1}–{Math.min(first + count, list.length)} de {list.length}
            </span>
            <div>
              <button
                aria-label="Anterior"
                disabled={!first}
                onClick={() => setPage(first / count - 1)}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Siguiente"
                disabled={first + count >= list.length}
                onClick={() => setPage(first / count + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        )}
      </div>
      {edit && (
        <Editor
          {...edit}
          catalog={catalog}
          close={(saved) => {
            open(null);
            notify(saved ? "Cambios guardados. El catálogo se actualizó." : "");
          }}
        />
      )}
    </section>
  );
}
