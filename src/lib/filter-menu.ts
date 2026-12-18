import { alcoholFreeGroups, type Catalog, type Product } from "@/types/menu";

export type AlcoholFilter = "todos" | "con" | "sin";

export type MenuFilters = {
  category: string;
  subcategory?: string;
  alcohol: AlcoholFilter;
  search: string;
};

export const allFilters: MenuFilters = {
  category: "",
  subcategory: "",
  alcohol: "todos",
  search: "",
};

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Una ficha por sabor, conservando la misma clave de carrito (producto, variante).
export type MenuItem = Product & { fixedVariant?: string };
function menuItems(product: Product): MenuItem[] {
  if (!product.variantDetails) return [product];
  // JSONB puede reordenar las claves. El arreglo conserva el orden de la carta.
  const details = product.variantDetails;
  return product.variants.map((variant) => ({
    ...product,
    ...details[variant],
    fixedVariant: variant,
    variants: [variant],
    description: "",
  }));
}
export function indexMenu({ products, categories }: Catalog) {
  const titles = new Map(categories.map((c) => [c.id, c.title]));
  const priority = (product: Product) =>
    Number(product.featured) * 2 + Number(Boolean(product.image));
  return products
    .flatMap(menuItems)
    .sort((a, b) => priority(b) - priority(a))
    .map((product) => ({
      product,
      text: normalize(
        [
          product.name,
          product.group,
          product.subcategory && alcoholFreeGroups[product.subcategory],
          titles.get(product.categoryId),
          product.description,
          product.ingredients,
          ...product.presentations.map((option) => option.name),
          ...product.relatedCategories.map((id) => titles.get(id)),
          product.presentation,
          product.season ? "temporada" : "",
          ...product.variants,
        ].join(" "),
      ),
    }));
}

export function filterMenu(
  index: ReturnType<typeof indexMenu>,
  { category, subcategory, alcohol, search }: MenuFilters,
): MenuItem[] {
  const terms = normalize(search).split(" ");
  return index
    .filter(({ product, text }) => {
      if (subcategory && product.subcategory !== subcategory) return false;
      if (
        category &&
        product.categoryId !== category &&
        !product.relatedCategories.includes(category)
      )
        return false;
      if (
        alcohol !== "todos" &&
        (["botanas", "helados"].includes(product.categoryId) ||
          product.containsAlcohol !== (alcohol === "con"))
      )
        return false;
      return terms.every((term) => text.includes(term));
    })
    .map(({ product }) => product);
}
