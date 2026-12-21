import { useState } from "react";
import { Plus, X, ArrowUp, ArrowDown } from "lucide-react";
import {
  availability,
  kind,
  kindNames,
  instant,
  localDate,
  norm,
  type Catalog,
  type Item,
  type Row,
  type Season,
  type Kind,
} from "@/lib/admin/catalog/model";
import { Thumbnail } from "./Thumbnail";
import s from "./Catalog.module.css";

function Money({
  number,
  change,
  label = "Precio en MXN",
}: {
  number: number | null;
  change: (n: number | null) => void;
  label?: string;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        required
        value={number ?? ""}
        onChange={(e) => change(e.target.value === "" ? null : e.target.valueAsNumber)}
      />
    </label>
  );
}
function Photo({
  catalog,
  id,
  onChange,
}: {
  catalog: Catalog;
  id: string | null;
  onChange: (id: string | null) => void;
}) {
  return (
    <div>
      <div className={s.photo}>
        <Thumbnail catalog={catalog} id={id} size={58} />
        <label>
          Fotografía
          <select value={id ?? ""} onChange={(e) => onChange(e.target.value || null)}>
            <option value="">Sin fotografía propia</option>
            {catalog.images.map((i) => (
              <option key={i.id} value={i.id}>
                {i.title || i.path.split("/").pop()?.split(".")[0].replaceAll("-", " ")}
              </option>
            ))}
          </select>
        </label>
      </div>
      <details>
        <summary>Ver fotografías disponibles</summary>
        <div className={s.gallery}>
          {catalog.images.map((image) => (
            <button
              type="button"
              key={image.id}
              aria-pressed={image.id === id}
              onClick={() => onChange(image.id)}
            >
              <Thumbnail catalog={catalog} id={image.id} size={72} />
              <span>
                {image.title ||
                  image.path.split("/").pop()?.split(".")[0].replaceAll("-", " ")}
              </span>
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}
function Move({
  i,
  n,
  move,
  remove,
}: {
  i: number;
  n: number;
  move: (by: number) => void;
  remove: () => void;
}) {
  return (
    <div className={s.moves}>
      <button
        type="button"
        disabled={i === 0}
        aria-label={"Subir opción " + (i + 1)}
        onClick={() => move(-1)}
      >
        <ArrowUp size={16} />
      </button>
      <button
        type="button"
        disabled={i + 1 === n}
        aria-label={"Bajar opción " + (i + 1)}
        onClick={() => move(1)}
      >
        <ArrowDown size={16} />
      </button>
      <button type="button" aria-label={"Retirar opción " + (i + 1)} onClick={remove}>
        <X size={17} />
      </button>
    </div>
  );
}
function shift<T>(list: T[], i: number, by: number) {
  const arr = [...list];
  arr.splice(i + by, 0, ...arr.splice(i, 1));
  return arr;
}
function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}
function ProductFields({
  r,
  patch,
  catalog,
}: {
  r: Item;
  patch: (p: Partial<Item>) => void;
  catalog: Catalog;
}) {
  const [ingredient, setIngredient] = useState("");
  const c = catalog.categories.find((c) => c.id === r.category_id);
  const current = c && kind(c);
  const groups = catalog.subcategories.filter((g) => g.category_id === r.category_id);
  const others = catalog.categories.filter(
    (t) => t.id !== r.category_id && kind(t) === current,
  );
  const add = () => {
    const name = ingredient.trim();
    if (name && !r.components.some((x) => norm(x) === norm(name))) {
      patch({ components: [...r.components, name] });
      setIngredient("");
    }
  };
  const variant = (i: number, obj: Partial<Item["variants"][number]>) =>
    patch({ variants: r.variants.map((v, j) => (i === j ? { ...v, ...obj } : v)) });
  const format = (i: number, obj: Partial<Item["formats"][number]>) =>
    patch({ formats: r.formats.map((f, j) => (i === j ? { ...f, ...obj } : f)) });
  return (
    <>
      <Photo catalog={catalog} id={r.image_id} onChange={(image_id) => patch({ image_id })} />
      <label>
        Nombre del producto
        <input
          required
          maxLength={140}
          value={r.name}
          onChange={(e) => patch({ name: e.target.value })}
        />
      </label>
      <div className={s.grid}>
        <label>
          Categoría
          <select
            value={r.category_id}
            onChange={(e) => {
              const c = catalog.categories.find((c) => c.id === e.target.value)!;
              patch({
                category_id: c.id,
                contains_alcohol: kind(c) === "alcohol",
                subcategory_id: null,
                related: r.related.filter(
                  (id) =>
                    id !== c.id &&
                    catalog.categories.some((t) => t.id === id && kind(t) === kind(c)),
                ),
                group_name:
                  !r.group_name ||
                  r.group_name ===
                    catalog.categories.find((t) => t.id === r.category_id)?.title
                    ? c.title
                    : r.group_name,
              });
            }}
          >
            {catalog.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} · {kindNames[kind(c)]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Subcategoría
          <select
            disabled={!groups.length}
            value={r.subcategory_id ?? ""}
            onChange={(e) => patch({ subcategory_id: e.target.value || null })}
          >
            <option value="">Ninguna</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Grupo del menú
          <input
            required
            value={r.group_name}
            onChange={(e) => patch({ group_name: e.target.value })}
          />
        </label>
        <label>
          Temporada
          <select
            value={r.season_id ?? ""}
            onChange={(e) => patch({ season_id: e.target.value || null })}
          >
            <option value="">Sin temporada</option>
            {catalog.seasons.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tamaño o presentación
          <input
            value={r.presentation ?? ""}
            onChange={(e) => patch({ presentation: e.target.value || null })}
          />
        </label>
        {!r.formats.length && (
          <Money number={r.price_mxn} change={(price_mxn) => patch({ price_mxn })} />
        )}
        <label>
          Disponibilidad
          <select
            value={r.availability}
            onChange={(e) => patch({ availability: e.target.value as Item["availability"] })}
          >
            {Object.entries(availability)
              .filter(([k]) => k !== "hidden")
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
        </label>
      </div>
      <label>
        Descripción
        <textarea
          value={r.description ?? ""}
          onChange={(e) => patch({ description: e.target.value || null })}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={r.featured}
          onChange={(e) => patch({ featured: e.target.checked })}
        />
        Destacar en la página de inicio
      </label>
      {others.length > 0 && (
        <details>
          <summary>Categorías adicionales ({r.related.length})</summary>
          <div className={s.grid}>
            {others.map((t) => (
              <label key={t.id}>
                <input
                  type="checkbox"
                  checked={r.related.includes(t.id)}
                  onChange={() => patch({ related: toggle(r.related, t.id) })}
                />
                {t.title}
              </label>
            ))}
          </div>
        </details>
      )}
      <h3>Ingredientes</h3>
      <label>
        Receta visible en la tienda
        <textarea
          rows={3}
          value={r.ingredients_text ?? ""}
          onChange={(e) => patch({ ingredients_text: e.target.value || null })}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={r.ingredients_pending}
          onChange={(e) => patch({ ingredients_pending: e.target.checked })}
        />
        Faltan ingredientes por confirmar
      </label>
      <p>Índice de ingredientes. Al cambiar la lista, revisa también la receta visible.</p>
      <div className={s.chips}>
        {r.components.map((n) => (
          <button
            type="button"
            key={n}
            aria-label={"Retirar " + n}
            onClick={() => patch({ components: toggle(r.components, n) })}
          >
            {n}
            <X size={15} />
          </button>
        ))}
      </div>
      <div className={s.line}>
        <input
          list="ingredientes"
          aria-label="Nuevo ingrediente"
          placeholder="Nuevo ingrediente"
          value={ingredient}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          onChange={(e) => setIngredient(e.target.value)}
          ref={(el) => {
            el?.setCustomValidity(
              ingredient.trim() ? "Agrega el ingrediente o vacía este campo." : "",
            );
          }}
        />
        <datalist id="ingredientes">
          {[...new Set(catalog.products.flatMap((p) => p.components))].sort().map((n) => (
            <option key={n}>{n}</option>
          ))}
        </datalist>
        <button type="button" className={s.secondary} onClick={add}>
          <Plus size={16} />
          Agregar
        </button>
      </div>
      <h3>Opciones de compra</h3>
      <p>
        Las variantes comparten precio. Cada presentación tiene su propio precio. Renombrar una
        opción cambia su referencia en los carritos. Para mostrar una ficha por variante,
        completa todos los nombres de ficha. Si comparten foto, basta con la del producto.
      </p>
      {r.variants.map((v, i) => (
        <div className={s.option} key={i}>
          <div className={s.grid}>
            <label>
              Variante {i + 1}
              <input
                required
                value={v.name}
                onChange={(e) => variant(i, { name: e.target.value })}
              />
            </label>
            <label>
              Nombre de ficha
              <input
                value={v.display_name ?? ""}
                onChange={(e) => variant(i, { display_name: e.target.value || null })}
              />
            </label>
          </div>
          <Photo
            catalog={catalog}
            id={v.image_id}
            onChange={(image_id) => variant(i, { image_id })}
          />
          <Move
            i={i}
            n={r.variants.length}
            move={(by) => patch({ variants: shift(r.variants, i, by) })}
            remove={() => patch({ variants: r.variants.filter((_, j) => j !== i) })}
          />
        </div>
      ))}
      {r.formats.map((f, i) => (
        <div key={i} className={s.option}>
          <div className={s.grid}>
            <label>
              Presentación {i + 1}
              <input
                required
                value={f.name}
                onChange={(e) => format(i, { name: e.target.value })}
              />
            </label>
            <Money
              label={"Precio " + (i + 1) + " en MXN"}
              number={f.price_mxn}
              change={(price_mxn) => format(i, { price_mxn })}
            />
          </div>
          <Move
            i={i}
            n={r.formats.length}
            move={(by) => patch({ formats: shift(r.formats, i, by) })}
            remove={() => patch({ formats: r.formats.filter((_, j) => j !== i) })}
          />
        </div>
      ))}
      <div className={s.chips}>
        {!r.formats.length && r.id !== "tg-092" && (
          <button
            type="button"
            onClick={() =>
              patch({
                variants: [...r.variants, { name: "", display_name: null, image_id: null }],
              })
            }
          >
            <Plus size={15} />
            Variante
          </button>
        )}
        {!r.variants.length && r.id !== "tg-090" && (
          <button
            type="button"
            onClick={() =>
              patch({
                price_mxn: null,
                formats: [...r.formats, { name: "", price_mxn: r.price_mxn }],
              })
            }
          >
            <Plus size={15} />
            Presentación
          </button>
        )}
      </div>
    </>
  );
}
function Dates({
  r,
  catalog,
  patch,
}: {
  r: Season;
  catalog: Catalog;
  patch: (p: Partial<Season>) => void;
}) {
  const [search, set] = useState("");
  return (
    <>
      <p>
        Hora de Ciudad de México. Deja las fechas vacías para controlar la temporada
        manualmente.
      </p>
      <div className={s.grid}>
        {(["starts_at", "ends_at"] as const).map((key) => (
          <label key={key}>
            {key === "starts_at" ? "Inicio" : "Fin"}
            <input
              type="datetime-local"
              value={localDate(r[key])}
              onChange={(e) => patch({ [key]: instant(e.target.value) })}
            />
          </label>
        ))}
      </div>
      <h3>Productos asignados ({r.members.length})</h3>
      <p>
        Cada producto puede pertenecer a una temporada. Retíralo de la anterior antes de
        reasignarlo.
      </p>
      <input
        type="search"
        aria-label="Buscar para asignar"
        placeholder="Buscar para asignar"
        value={search}
        onChange={(e) => set(e.target.value)}
      />
      <div className={s.members}>
        {catalog.products
          .filter((p) => norm(p.name).includes(norm(search)))
          .sort((a, b) => Number(b.season_id === r.id) - Number(a.season_id === r.id))
          .map((p) => (
            <label key={p.id}>
              <input
                type="checkbox"
                checked={r.members.includes(p.id)}
                disabled={!!p.season_id && p.season_id !== r.id}
                onChange={() => patch({ members: toggle(r.members, p.id) })}
              />
              {p.name} · {p.contains_alcohol ? "Con alcohol" : "Sin alcohol"}
            </label>
          ))}
      </div>
    </>
  );
}
export function FormFields({
  row,
  catalog,
  create,
  set,
}: {
  row: Row;
  catalog: Catalog;
  create: boolean;
  set: (r: Row) => void;
}) {
  const patch = (obj: Partial<Row>) => set({ ...row, ...obj } as Row);
  return (
    <div className={s.form}>
      {"components" in row ? (
        <ProductFields r={row} patch={patch} catalog={catalog} />
      ) : (
        <>
          <label>
            Título
            <input
              required
              value={row.title}
              maxLength={120}
              onChange={(e) => patch({ title: e.target.value })}
            />
          </label>
          {"members" in row ? (
            <Dates r={row} catalog={catalog} patch={patch} />
          ) : "subtitle" in row ? (
            <>
              <label>
                Subtítulo
                <input
                  value={row.subtitle}
                  onChange={(e) => patch({ subtitle: e.target.value })}
                />
              </label>
              <label>
                Tipo
                <select
                  disabled={!create}
                  value={kind(row)}
                  onChange={(e) => patch({ drink_kind: e.target.value as Kind })}
                >
                  <option value="alcohol">Con alcohol</option>
                  <option value="free">Sin alcohol</option>
                  {kind(row) === "food" && <option value="food">Alimento</option>}
                </select>
              </label>
              <Photo
                catalog={catalog}
                id={row.image_id}
                onChange={(image_id) => patch({ image_id })}
              />
            </>
          ) : (
            <label>
              Categoría principal
              <select
                disabled={!create}
                value={row.category_id}
                onChange={(e) => patch({ category_id: e.target.value })}
              >
                {catalog.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}
      <h3>Visibilidad</h3>
      <div className={s.grid}>
        <label>
          Orden de aparición
          <input
            type="number"
            required
            min="0"
            value={Number.isNaN(row.position) ? "" : row.position}
            onChange={(e) => patch({ position: e.target.valueAsNumber })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={row.active && row.published}
            onChange={(e) => patch({ published: e.target.checked, active: e.target.checked })}
          />
          Activo y publicado
        </label>
      </div>
      <p>
        Al desactivar una ficha se conservan sus relaciones. Las categorías y temporadas
        inactivas ocultan sus productos.
      </p>
    </div>
  );
}
