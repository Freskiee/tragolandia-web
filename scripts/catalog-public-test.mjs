// Pruebas sin red. Los cambios de precio y disponibilidad solo viven en memoria.
import assert from "node:assert/strict";
import { localCatalog } from "../src/data/menu.ts";
import { alcoholFreeGroups } from "../src/types/menu.ts";
import { needsSelection, prepareCatalog } from "../src/lib/catalog-data.ts";
import { cartReducer, restoreCart, summarize, canAdd, unitPrice } from "../src/lib/cart.ts";

const now = Date.parse("2026-12-15T00:00:00Z");
const time = (delta) => new Date(now + delta).toISOString();
const catalog = structuredClone(localCatalog);
const rows = {
  catalog,
  groups: Object.entries(alcoholFreeGroups).map(([id, title]) => ({
    id,
    title,
    category_id: "sin-alcohol",
  })),
  seasons: structuredClone(catalog.seasons),
  promotions: [
    { id: "active", starts_at: time(0), ends_at: time(1) },
    { id: "future", starts_at: time(1) },
    { id: "over", ends_at: time(0) },
    { id: "seasonal", season_id: "navidad" },
  ],
  media: [],
};
const required = needsSelection(localCatalog.products);
const read = () => prepareCatalog(rows, required, now);
const original = read();
assert.equal(original.products.length, 94);
assert.equal(Object.keys(original.subcategories).length, 7);
assert.deepEqual(
  original.promotions.map((p) => p.id),
  ["active", "seasonal"],
);
// Una categoría creada por el panel también debe funcionar en la tienda.
const sample = structuredClone(rows);
const group = "prueba-aislada";
sample.kinds = [{ id: group, drink_kind: "free" }];
sample.catalog.categories.push({ id: group, title: "QA", image: null, subtitle: "" });
sample.groups.push({ id: "grupo", category_id: group, title: "Grupo de prueba" });
const testRow = sample.catalog.products.find((p) => p.categoryId === "sin-alcohol");
testRow.categoryId = group;
testRow.subcategory = "grupo";
const prepared = prepareCatalog(sample, required, now);
assert(prepared.freeCategories.includes(group));
assert.equal(prepared.groupsByCategory[group].grupo, "Grupo de prueba");
assert(prepared.products.some((p) => p.id === testRow.id));
testRow.containsAlcohol = true;
assert(!prepareCatalog(sample, required, now).products.some((p) => p.id === testRow.id));
testRow.containsAlcohol = false;
sample.groups.pop();
assert(!prepareCatalog(sample, required, now).products.some((p) => p.id === testRow.id));
console.log("Categorías nuevas, subcategorías y separación por alcohol OK.");
const map = new Map(original.products.map((p) => [p.id, p]));
let options = 0;
for (const p of localCatalog.products) {
  const remote = map.get(p.id);
  for (const key of [
    "name",
    "priceMXN",
    "ingredients",
    "availability",
    "description",
    "image",
    "featured",
    "variants",
    "presentations",
    "containsAlcohol",
  ]) {
    assert.deepEqual(remote[key], p[key], p.id + " " + key);
  }
  const choices = p.variants.length
    ? p.variants
    : p.presentations.length
      ? p.presentations.map((f) => f.name)
      : [""];
  for (const choice of choices) {
    const cart = summarize([{ productId: p.id, variant: choice, quantity: 2 }], map);
    assert.equal(cart.total, 2 * unitPrice(p, choice));
    assert.equal(cart.hasAlcohol, p.containsAlcohol);
    options++;
  }
}
assert.equal(options, 145);
const beer = catalog.products.find((p) => p.id === "tg-090");
beer.variants = [];
assert.equal(read().products.find((p) => p.id === beer.id).availability, "unavailable");
const seasonal = rows.seasons.find((s) => s.id === "navidad");
for (const patch of [
  { active: false },
  { active: true, ends_at: time(0) },
  { ends_at: null, starts_at: time(1) },
]) {
  Object.assign(seasonal, patch);
  assert(!read().products.some((p) => p.season === "navidad"));
  assert(!read().promotions.some((p) => p.id === "seasonal"));
}
catalog.products[0].active = false;
assert(!read().products.some((p) => p.id === catalog.products[0].id));
const item = { productId: "tg-092", quantity: 1, variant: "Doble combinado", lastPrice: 40 };
const items = restoreCart(
  JSON.stringify([item, item, { productId: "tg-090", variant: "", quantity: 1 }]),
);
assert.equal(items.length, 2);
assert.equal(items[1].variant, "Pacífico");
const remembered = cartReducer(
  restoreCart('[{"productId":"tg-090","quantity":1,"variant":""}]'),
  { type: "remember", catalog: map },
);
assert.equal(remembered[0].lastPrice, map.get("tg-090").priceMXN);
assert.equal(remembered[0].variant, "Pacífico");
const ice = structuredClone(map.get(item.productId));
map.set(ice.id, ice);
ice.presentations.find((f) => f.name === item.variant).priceMXN++;
const order = items.slice(0, 1);
const fresh = summarize(order, map);
assert.equal(fresh.changes.length, 1);
assert.equal(fresh.total, 82);
const accepted = cartReducer(order, { type: "accept", catalog: map });
assert.equal(summarize(accepted, map).changes.length, 0);
for (const availability of ["unavailable", "pending"]) {
  ice.availability = availability;
  assert(!canAdd(ice, item.variant));
  assert.equal(summarize(accepted, map).total, 0);
}
ice.availability = "available";
ice.presentations = ice.presentations.filter((f) => f.name !== item.variant);
assert.equal(summarize(accepted, map).blocked.length, 1);
map.delete(ice.id);
assert.equal(summarize(accepted, map).blocked.length, 1);
catalog.products.push(catalog.products[0]);
assert.throws(read, /Invalid product/);
console.log(
  "OK · 94 productos, 145 opciones, vigencias, promociones, inactivos, precios y carrito.",
);
