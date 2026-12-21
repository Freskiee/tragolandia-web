import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

// Pruebas en memoria. Este script no usa credenciales ni se conecta a servicios externos.
const db = new PGlite();
const file = (name) => readFileSync(new URL("../supabase/" + name, import.meta.url), "utf8");
const role = async (n = 0) =>
  db.exec(
    "reset role; set request.jwt.claim.sub='" +
      (n ? "00000000-0000-4000-8000-00000000000" + n : "") +
      "'; set role " +
      (n ? "authenticated" : "anon"),
  );
const one = async (q, args = []) => (await db.query(q, args)).rows[0].value;
const read = () => one("select public.tg_admin_catalog() value");
const write = (section, original, draft) =>
  one("select public.tg_save_catalog($1,$2::jsonb,$3::jsonb) value", [
    section,
    original ? JSON.stringify(original) : null,
    JSON.stringify(draft),
  ]);
async function test() {
  await db.exec(file("tests/local-only.sql"));
  for (const name of readdirSync(new URL("../supabase/migrations/", import.meta.url))
    .filter((n) => n.endsWith(".sql"))
    .sort())
    await db.exec(file("migrations/" + name));
  await db.exec(file("seed.sql"));
  await db.exec(`insert into auth.users values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
 insert into tg_private.admins(user_id,active) values ('00000000-0000-4000-8000-000000000001',true)`);
  const reject = async () => {
    await assert.rejects(read(), { code: "42501" });
    await assert.rejects(write("products", null, {}), { code: "42501" });
  };
  await role();
  await reject();
  await role(2);
  await reject();
  await role(1);
  const data = await read();
  assert.equal(data.products.length, 94);
  for (const section of ["products", "categories", "subcategories", "seasons"]) {
    for (const item of data[section]) assert.equal(await write(section, item, item), item.id);
  }
  assert.deepEqual(await read(), data);
  console.log(
    "94 fichas y sus relaciones sin cambios al guardar. Índice y opciones conservados.",
  );
  const get = async (id) => (await read()).products.find((x) => x.id === id);
  const original = await get("tg-092");
  assert.deepEqual(
    original.formats.map((f) => f.price_mxn),
    [25, 30, 35, 40],
  );
  const test = {
    ...original,
    name: "Prueba local",
    formats: [...original.formats, original.formats[0]],
  };
  await assert.rejects(write("products", original, test), /duplicate_entry/);
  assert.deepEqual(await get(original.id), original);
  await assert.rejects(
    write("products", original, { ...original, contains_alcohol: true }),
    /invalid_kind/,
  );
  await assert.rejects(
    write("products", original, { ...original, subcategory_id: "invalid" }),
    { code: "23503" },
  );
  const beer = await get("tg-090");
  await assert.rejects(
    write("products", null, { ...beer, id: "copy", name: "Caguama preparada" }),
    /duplicate_product/,
  );
  const counts = async () =>
    one(`select jsonb_build_array(
 (select count(*) from public.tg_products),
 (select count(*) from public.tg_product_ingredients),
 (select count(*) from public.tg_variants)) value`);
  const full = async () =>
    one(
      `select jsonb_object_agg(table_name,content) value from (` +
        [
          "products",
          "categories",
          "subcategories",
          "ingredients",
          "product_ingredients",
          "product_categories",
          "variants",
          "presentations",
          "seasons",
          "media",
        ]
          .map(
            (name) =>
              "select '" +
              name +
              "' table_name, jsonb_agg(to_jsonb(t) order by to_jsonb(t)) content from public.tg_" +
              name +
              " t",
          )
          .join(" union all ") +
        ") snapshots",
    );
  const baseline = await full();
  assert.deepEqual(await counts(), [94, 344, 59]);
  const mojito = await get("tg-034");
  // xmin y ctid permiten descubrir incluso un UPDATE que reescriba el mismo valor.
  const refs = () =>
    one(
      `select jsonb_agg(array[t::text,i::text,r::text] order by t,i) value from (` +
        [
          "product_categories",
          "product_ingredients",
          "ingredients",
          "variants",
          "categories",
          "subcategories",
        ]
          .map((table) => "select tableoid t,ctid i,xmin r from public.tg_" + table)
          .join(" union all ") +
        ") q",
    );
  const unchanged = await refs();
  assert(mojito.related.length && mojito.components.length && beer.variants.length);
  for (const p of [mojito, beer, original]) {
    const format = p.formats[1];
    const price = format?.price_mxn ?? p.price_mxn;
    const target = { id: p.id, ...(format ? { format_name: format.name } : {}) };
    const next = structuredClone(baseline);
    const row = format
      ? next.presentations.find((t) => t.name === format.name && t.product_id === p.id)
      : next.products.find((t) => t.id === p.id);
    row.price_mxn = price + 1;
    await write("price", p, { ...target, price_mxn: price + 1 });
    assert.deepEqual(await full(), next);
    assert.deepEqual(await refs(), unchanged);
    await write("price", await get(p.id), { ...target, price_mxn: price });
    assert.deepEqual(await full(), baseline);
  }
  for (const patch of [
    {},
    { price_mxn: -1 },
    { price_mxn: null },
    { price_mxn: "20" },
    { price_mxn: 1.111 },
    { price_mxn: 10, components: [] },
    { price_mxn: 22, format_name: "inexistente" },
  ])
    await assert.rejects(write("price", beer, { id: beer.id, ...patch }), /invalid_price/);
  await assert.rejects(
    write("price", original, { id: original.id, price_mxn: 12 }),
    /invalid_price_target/,
  );
  console.log(
    "Precio aislado en 2 productos y 1 presentación. 8 peticiones de precio inválidas rechazadas.",
  );
  let omitted = 0;
  for (const [section, row] of [
    ["products", beer],
    ["categories", data.categories[0]],
    ["subcategories", data.subcategories[0]],
    ["seasons", data.seasons[0]],
  ]) {
    for (const key of Object.keys(row).filter((k) => !["slug", "video_id"].includes(k))) {
      const draft = { ...row };
      delete draft[key];
      await assert.rejects(
        write(section, row, draft),
        /incomplete_form|invalid_data|stale_catalog/,
      );
      omitted++;
    }
  }
  for (const [row, group] of [
    [beer, "variants"],
    [original, "formats"],
  ]) {
    for (const key of Object.keys(row[group][0])) {
      const draft = structuredClone(row);
      delete draft[group][0][key];
      await assert.rejects(
        write("products", row, draft),
        /incomplete_form|unconfirmed_removal/,
      );
      omitted++;
    }
  }
  for (const key of ["description", "image_id", "presentation"])
    await assert.rejects(
      write("products", beer, { ...beer, [key]: null }),
      /unconfirmed_clear/,
    );
  await assert.rejects(
    write("products", beer, { ...beer, ingredients_text: "texto de prueba" }),
    /unconfirmed_ingredients/,
  );
  await assert.rejects(
    write("products", beer, { ...beer, variants: [] }),
    /unconfirmed_removal/,
  );
  await assert.rejects(
    write("products", mojito, { ...mojito, related: [] }),
    /unconfirmed_removal/,
  );
  await assert.rejects(
    write("products", original, { ...original, formats: original.formats.slice(1) }),
    /unconfirmed_removal/,
  );
  assert.deepEqual(await full(), baseline);
  console.log(
    omitted,
    "omisiones rechazadas, incluidos datos de variantes y presentaciones. Valores vacíos y retiros sin confirmar rechazados.",
  );
  // Solo en el motor de prueba. El fallo se produce tras constatar los cambios de ficha, categoría e ingredientes.
  await db.exec(`reset role;
 create function public.test_late_failure() returns trigger language plpgsql as $$
 begin
 if new.product_id='tg-090' and new.name='Prueba local'
   and exists(select from public.tg_products where id=new.product_id and description='Prueba transacción')
   and exists(select from public.tg_product_categories where product_id=new.product_id and category_id='cocteles')
   and exists(select from public.tg_product_ingredients where product_id=new.product_id and ingredient='Ingrediente local')
   and exists(select from public.tg_ingredients where name='Ingrediente local')
   and not exists(select from public.tg_product_ingredients where product_id=new.product_id and ingredient='gomitas')
   then raise exception 'simulated_failure'; end if;
 return new;end $$;
 create trigger test_failure after insert on tg_variants for each row execute function public.test_late_failure();`);
  await role(1);
  assert(beer.components.includes("gomitas"));
  const components = [...beer.components.filter((x) => x !== "gomitas"), "Ingrediente local"];
  await assert.rejects(
    write("products", beer, {
      ...beer,
      description: "Prueba transacción",
      related: ["cocteles"],
      components,
      withdraw: { components: ["gomitas"] },
      ingredients_text: "Receta local",
      confirm_ingredients: { text: "Receta local", components },
      variants: [
        ...beer.variants,
        { name: "Prueba local", display_name: null, image_id: null },
      ],
    }),
    /simulated_failure/,
  );
  assert.deepEqual(await full(), baseline);
  console.log(
    "Fallo en quinta tabla. Reversión exacta de productos, categorías, ingredientes, vínculos y variantes.",
  );
  const drink = await get("tg-039");
  const removed = drink.components[0];
  const draftDrink = {
    ...drink,
    ingredients_text: drink.ingredients_text.replace(/^Ron de coco, /, ""),
    components: drink.components.slice(1),
  };
  await assert.rejects(write("products", drink, draftDrink), /unconfirmed_removal/);
  await assert.rejects(
    write("products", drink, { ...draftDrink, withdraw: { components: ["otro"] } }),
    /unconfirmed_removal/,
  );
  assert.deepEqual(await get(drink.id), drink);
  const withdrawal = { ...draftDrink, withdraw: { components: [removed] } };
  const confirmed = (row) => ({ text: row.ingredients_text, components: row.components });
  await assert.rejects(write("products", drink, withdrawal), /unconfirmed_ingredients/);
  await assert.rejects(
    write("products", drink, { ...withdrawal, confirm_ingredients: confirmed(drink) }),
    /unconfirmed_ingredients/,
  );
  await write("products", drink, {
    ...withdrawal,
    confirm_ingredients: confirmed(draftDrink),
  });
  assert.deepEqual(await counts(), [94, 343, 59]);
  const changed = await full();
  assert.deepEqual(changed.ingredients, baseline.ingredients);
  assert.deepEqual(
    changed.product_ingredients.filter((r) => r.product_id !== drink.id),
    baseline.product_ingredients.filter((r) => r.product_id !== drink.id),
  );
  assert.deepEqual((await get(drink.id)).components, draftDrink.components);
  await write("products", await get(drink.id), {
    ...drink,
    confirm_ingredients: confirmed(drink),
  });
  assert.deepEqual(await full(), baseline);
  console.log(
    "Baja explícita de un único vínculo comprobada y revertida. Ingrediente maestro intacto.",
  );
  await write("products", beer, {
    ...beer,
    withdraw: { variants: [beer.variants[0].name] },
    availability: "unavailable",
    variants: beer.variants.slice(1),
  });
  await assert.rejects(write("products", beer, beer), /stale_catalog/);
  assert.equal((await get(beer.id)).variants.length, 1);
  await write("products", await get(beer.id), beer);
  console.log(
    "Rollback, claves foráneas, separación, concurrencia y reactivación de variantes OK.",
  );
  assert.deepEqual(await full(), baseline);
  console.log("Conteos tras restaurar", await counts());
  const category = {
    image_id: null,
    id: "test-cat",
    title: "Prueba",
    subtitle: "",
    active: true,
    published: true,
    position: 0,
    drink_kind: "free",
  };
  await write("categories", null, category);
  const sub = {
    id: "test-sub",
    category_id: category.id,
    title: "Prueba",
    active: true,
    published: true,
    position: 0,
  };
  await write("subcategories", null, sub);
  const product = {
    ...original,
    id: "test-dup",
    name: "Solo prueba",
    category_id: category.id,
    subcategory_id: sub.id,
    components: ["prueba local"],
    ingredients_text: "prueba local",
    formats: [{ name: "Ejemplo", price_mxn: 11 }],
  };
  await write("products", null, product);
  const draft = {
    id: "test-season",
    title: "Prueba",
    members: [product.id],
    starts_at: "2080-03-01T06:00:00Z",
    ends_at: null,
    active: true,
    published: true,
    position: 0,
  };
  await write("seasons", null, draft);
  await assert.rejects(
    write("seasons", null, { ...draft, id: "another" }),
    /conflicting_season/,
  );
  const visible = async () => {
    await role();
    const c = await one("select public.tg_catalog() value");
    await role(1);
    return c.products.find((p) => p.id === product.id);
  };
  assert(!(await visible()));
  const season = (await read()).seasons.find((s) => s.id === draft.id);
  await assert.rejects(
    write("seasons", season, { ...season, ends_at: "2000-01-01T00:00:00Z" }),
    { code: "23514" },
  );
  await write("seasons", season, { ...season, starts_at: null, clear_fields: ["starts_at"] });
  assert.equal((await visible()).priceMXN, 11);
  await write("subcategories", sub, { ...sub, active: false });
  assert(!(await visible()));
  assert.equal((await get(product.id)).subcategory_id, sub.id);
  await write("subcategories", { ...sub, active: false }, sub);
  await write("categories", { ...category, image_id: null }, { ...category, active: false });
  assert(!(await visible()));
  assert.equal((await get(product.id)).season_id, season.id);
  console.log("Creación, duplicado, precios, vigencias, categorías y vínculos OK.");
  await db.exec("reset role;update tg_private.admins set active=false");
  await role(1);
  await reject();
  console.log("RPC protegidas frente a visitante, usuario y administrador revocado.");
}
try {
  await test();
} catch (e) {
  console.error(
    e.code,
    e.message.slice(0, 380),
    e.where?.slice(0, 240),
    e.stack
      .split("\n")
      .filter((l) => l.includes("admin-test"))
      .slice(-2),
  );
  process.exitCode = 1;
} finally {
  await db.close();
}
