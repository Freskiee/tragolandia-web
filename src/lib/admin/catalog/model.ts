import type { Availability } from "@/types/menu";

export type Base = { id: string; position: number; active: boolean; published: boolean };
export type Kind = "alcohol" | "free" | "food";
export type Category = Base & {
  title: string;
  subtitle: string;
  image_id: string | null;
  drink_kind: Kind | null;
};
export type Group = Base & { title: string; category_id: string };
export type Season = Base & {
  title: string;
  members: string[];
  starts_at: string | null;
  ends_at: string | null;
};
export type Variant = { name: string; display_name: string | null; image_id: string | null };
export type Format = { name: string; price_mxn: number | null };
export type Item = Base & {
  name: string;
  category_id: string;
  subcategory_id: string | null;
  group_name: string;
  description: string | null;
  ingredients_text: string | null;
  ingredients_pending: boolean;
  price_mxn: number | null;
  presentation: string | null;
  image_id: string | null;
  contains_alcohol: boolean;
  availability: Availability;
  featured: boolean;
  season_id: string | null;
  components: string[];
  formats: Format[];
  variants: Variant[];
  related: string[];
  slug?: string;
  video_id?: string | null;
};
export type Catalog = {
  products: Item[];
  categories: Category[];
  subcategories: Group[];
  seasons: Season[];
  images: { id: string; path: string;title?:string }[];
};
export type Section = Exclude<keyof Catalog, "images">;
export type Row = Item | Category | Group | Season;
export const sectionNames = {
  products: "producto",
  categories: "categoría",
  subcategories: "subcategoría",
  seasons: "temporada",
};
export const availability = {
  available: "Disponible",
  unavailable: "Agotado",
  pending: "Por confirmar",
  hidden: "Oculto",
};
export const kindNames = { alcohol: "Con alcohol", free: "Sin alcohol", food: "Alimento" };
export function kind(c: Category): Kind {
  return (
    c.drink_kind ??
    (c.id === "sin-alcohol"
      ? "free"
      : ["helados", "botanas"].includes(c.id)
        ? "food"
        : "alcohol")
  );
}
export function rowSection(row: Row): Section {
  return "components" in row
    ? "products"
    : "members" in row
      ? "seasons"
      : "subtitle" in row
        ? "categories"
        : "subcategories";
}
export const fields: Record<string, string> = {
  name: "Nombre",
  title: "Título",
  subtitle: "Subtítulo",
  category_id: "Categoría",
  subcategory_id: "Subcategoría",
  description: "Descripción",
  ingredients_text: "Receta",
  ingredients_pending: "Ingredientes pendientes",
  group_name: "Grupo",
  price_mxn: "Precio base",
  presentation: "Tamaño",
  image_id: "Fotografía",
  video_id: "Video de preparación",
  contains_alcohol: "Contiene alcohol",
  availability: "Disponibilidad",
  featured: "Destacado",
  season_id: "Temporada",
  components: "Ingredientes",
  related: "Categorías adicionales",
  formats: "Presentaciones",
  variants: "Variantes",
  position: "Orden",
  active: "Activo",
  published: "Publicado",
  starts_at: "Inicio",
  ends_at: "Fin",
  members: "Productos asignados",
  drink_kind: "Tipo",
};
export const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const value = (row: Row, key: string): unknown =>
  Object.hasOwn(row, key) ? row[key as keyof Row] : undefined;
export const diff = (a: Row, b: Row) =>
  Object.keys(fields).filter((k) => !equal(value(a, k), value(b, k)));
export const price = (n: number | null) =>
  n == null
    ? "Sin definir"
    : new Intl.NumberFormat("es-MX", {
        currency: "MXN",
        style: "currency",
        minimumFractionDigits: 0,
      }).format(n);
export const norm = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
export function fresh(section: Section, data: Catalog): Row {
  const base = {
    id: crypto.randomUUID(),
    position: Math.max(-1, ...data[section].map((r) => r.position)) + 1,
    active: true,
    published: false,
  };
  const category = data.categories[0];
  switch (section) {
    case "categories":
      return { ...base, title: "", subtitle: "", drink_kind: "alcohol", image_id: null };
    case "subcategories":
      return { ...base, title: "", category_id: category?.id ?? "" };
    case "seasons":
      return { ...base, title: "", members: [], starts_at: null, ends_at: null };
    case "products":
      return {
        ...base,
        name: "",
        category_id: category?.id ?? "",
        subcategory_id: null,
        group_name: category?.title ?? "",
        description: null,
        ingredients_text: null,
        ingredients_pending: true,
        price_mxn: null,
        presentation: null,
        image_id: null,
        contains_alcohol: !!category && kind(category) === "alcohol",
        availability: "pending",
        featured: false,
        season_id: null,
        components: [],
        formats: [],
        variants: [],
        related: [],
      };
  }
}
export const zone = "America/Mexico_City";
const parts = new Intl.DateTimeFormat("sv-SE", {
  timeZone: zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export const localDate = (s: string | null) =>
  s ? parts.format(new Date(s)).replace(" ", "T") : "";
export function instant(local: string) {
  if (!local) return null;
  const t = Date.parse(local + "Z");
  if (!Number.isFinite(t)) return null;
  let guess = t;
  for (let i = 0; i < 2; i++)
    guess += t - Date.parse(localDate(new Date(guess).toISOString()) + "Z");
  const result = new Date(guess).toISOString();
  return localDate(result) === local ? result : null;
}
export function status(s: Season, now: number) {
  if (!s.active || !s.published) return "Inactiva";
  if (s.ends_at && Date.parse(s.ends_at) <= now) return "Finalizada";
  if (s.starts_at && Date.parse(s.starts_at) > now) return "Programada";
  return "Activa";
}
export function validate(r: Row) {
  if (!Number.isInteger(r.position) || r.position < 0 || r.position > 2147483647)
    return "El orden debe ser un entero positivo o cero.";
  if (!("components" in r)) {
    if (
      "members" in r &&
      [r.starts_at, r.ends_at].some((d) => d !== null && !Number.isFinite(Date.parse(d)))
    )
      return "Revisa las fechas de la temporada.";
    if (!r.title.trim()) return "Escribe el título.";
    if (
      "members" in r &&
      r.starts_at &&
      r.ends_at &&
      Date.parse(r.starts_at) >= Date.parse(r.ends_at)
    )
      return "El fin debe ser posterior al inicio.";
    return "";
  }
  if (!r.name.trim() || !r.group_name.trim() || !r.category_id)
    return "Completa el nombre, la categoría y el grupo.";
  if (r.variants.some((v) => v.image_id && !v.display_name?.trim()))
    return "Para usar fotos individuales, completa el nombre de ficha de cada variante.";
  if (!r.ingredients_pending && !r.ingredients_text?.trim())
    return "Indica los ingredientes o márcalos como pendientes.";
  if (r.formats.length && r.variants.length)
    return "Usa presentaciones con precio o variantes de precio común.";
  if (r.id === "tg-092" && !r.formats.length) return "Conserva las presentaciones del helado.";
  if (r.id === "tg-090" && !r.variants.length)
    return "La Mamalona requiere una opción de cerveza.";
  for (const amount of r.formats.length ? r.formats.map((f) => f.price_mxn) : [r.price_mxn]) {
    if (
      amount === null ||
      !Number.isFinite(amount) ||
      amount < 0 ||
      amount >= 1e8 ||
      Math.abs(Math.round(amount * 100) - amount * 100) > 0.00001
    )
      return "Indica un precio válido en MXN con hasta dos decimales.";
  }
  for (const list of [
    r.components,
    r.variants.map((v) => v.name),
    r.formats.map((f) => f.name),
  ]) {
    if (list.some((n) => !n.trim()) || new Set(list.map(norm)).size !== list.length)
      return "Revisa nombres vacíos o repetidos en los ingredientes y las opciones.";
  }
  if (
    r.variants.some((v) => v.display_name) &&
    r.variants.some((v) => !v.display_name?.trim())
  )
    return "Completa todos los nombres de ficha de las variantes o déjalos todos vacíos.";
  return "";
}

// La interfaz muestra cada baja. El servidor vuelve a calcular el conjunto antes de enviarlo.
export function changes(original: Row | null, draft: Row) {
  const withdraw: Record<string, string[]> = {};
  const clear_fields: string[] = [];
  const clear_variant_fields: Variant[] = [];
  const warnings: string[] = [];
  let confirm_ingredients: { text: string | null; components: string[] } | undefined;
  if (original) {
    for (const key of diff(original, draft)) {
      const was = value(original, key),
        next = value(draft, key);
      if (Array.isArray(was) && Array.isArray(next)) {
        const names = (list: (string | Variant)[]) =>
          list.map((v) => (typeof v === "string" ? v : v.name));
        const keep = new Set(names(next));
        const lost = names(was).filter((n) => !keep.has(n));
        if (lost.length) {
          withdraw[key] = lost;
          for (const n of lost)
            warnings.push("Retirar de " + fields[key].toLowerCase() + " · " + n);
        }
      } else if (was != null && String(was).trim() && (next == null || !String(next).trim())) {
        clear_fields.push(key);
        warnings.push("Vaciar " + fields[key].toLowerCase());
      }
    }
    if ("components" in original && "components" in draft) {
      if (original.category_id !== draft.category_id)
        warnings.push("Cambiar la categoría principal y retirar la anterior");
      if (
        original.subcategory_id &&
        draft.subcategory_id &&
        original.subcategory_id !== draft.subcategory_id
      )
        warnings.push("Cambiar la subcategoría");
      if (
        original.ingredients_text !== draft.ingredients_text ||
        !equal(original.components, draft.components)
      ) {
        confirm_ingredients = { text: draft.ingredients_text, components: draft.components };
        warnings.push("Confirmo la receta y la lista de ingredientes resultantes");
      }
      for (const variant of draft.variants) {
        const prev = original.variants.find((v) => v.name === variant.name);
        if (
          prev &&
          ((prev.image_id && !variant.image_id) ||
            (prev.display_name && !variant.display_name))
        ) {
          clear_variant_fields.push(variant);
          warnings.push("Retirar foto o nombre de ficha de " + variant.name);
        }
      }
    }
    if (original.active && original.published && (!draft.active || !draft.published))
      warnings.push("Ocultar en la tienda junto con los productos que dependan de esta ficha");
  }
  return {
    warnings,
    changes: { withdraw, clear_fields, clear_variant_fields, confirm_ingredients },
  };
}
export function operation(original: Row | null, draft: Row) {
  const section = rowSection(draft);
  if (original && "components" in original && "components" in draft) {
    const keys = diff(original, draft);
    if (keys.length === 1 && keys[0] === "price_mxn" && draft.price_mxn != null)
      return { section: "price", draft: { id: draft.id, price_mxn: draft.price_mxn } };
    if (
      keys.length === 1 &&
      keys[0] === "formats" &&
      equal(
        original.formats.map((f) => f.name),
        draft.formats.map((f) => f.name),
      )
    ) {
      const modified = draft.formats.filter(
        (f, i) => original.formats[i].price_mxn !== f.price_mxn,
      );
      if (modified.length === 1)
        return {
          section: "price",
          draft: {
            id: draft.id,
            price_mxn: modified[0].price_mxn,
            format_name: modified[0].name,
          },
        };
    }
  }
  return { section, draft: { ...draft, ...changes(original, draft).changes } };
}
