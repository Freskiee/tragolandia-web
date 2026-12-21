// Restauración de ensayo local. SOLO usa una base PGlite vacía, sin URL externa.
// Uso desde el proyecto: node scripts/verify-backup.mjs <directorio-del-respaldo> <propuesta.sql>
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
const dir = process.argv[2];
const read = (name) => readFileSync(join(dir, name), "utf8");
const snapshot = JSON.parse(read("catalogo.json")).tables;
const order =
  "media business categories subcategories seasons products product_categories presentations variants ingredients product_ingredients promotions promotion_products hours business_media"
    .split(" ")
    .map((n) => "tg_" + n);
assert.deepEqual(Object.keys(snapshot).sort(), [...order].sort());
for (const [t, n] of Object.entries({
  products: 94,
  product_ingredients: 344,
  ingredients: 104,
  variants: 59,
  presentations: 4,
  categories: 10,
  subcategories: 7,
  product_categories: 3,
  seasons: 2,
  media: 32,
})) {
  assert.equal(snapshot["tg_" + t].length, n, t);
}
const db = new PGlite();
const query = async (q, args = []) => (await db.query(q, args)).rows;
const rpc = async () => {
  await db.exec("set role anon");
  const data = (await query("select public.tg_catalog() c"))[0].c;
  await db.exec("reset role");
  return data;
};
async function verify(extra = false) {
  for (const table of order) {
    const diff = await query(
      `with live as (select to_jsonb(t) ${extra && table === "tg_categories" ? "- 'drink_kind'" : ""} as row from public.${table} t),
 saved as (select value as row from jsonb_array_elements($1::jsonb))
 (table live except all table saved) union all (table saved except all table live)`,
      [JSON.stringify(snapshot[table])],
    );
    assert.equal(diff.length, 0, table);
  }
  console.log("Las 15 tablas coinciden con la copia.");
}
try {
  await db.exec(
    readFileSync(new URL("../supabase/tests/local-only.sql", import.meta.url), "utf8"),
  );
  const migrations = readdirSync(dir)
    .filter((x) => /^\d{14}_.+\.sql$/.test(x))
    .sort();
  assert.equal(migrations.length, 6);
  for (const file of migrations) await db.exec(read(file));
  await db.transaction(async (tx) => {
    for (const t of order)
      await tx.query(
        `insert into public.${t} select * from jsonb_populate_recordset(null::public.${t},$1::jsonb)`,
        [JSON.stringify(snapshot[t])],
      );
  });
  await verify();
  const before = await rpc();
  assert.equal(before.products.length, 94);
  assert.equal(
    before.products.reduce(
      (sum, p) => sum + (p.variants.length || p.presentations.length || 1),
      0,
    ),
    145,
  );
  if (process.argv[3]) {
    await db.exec(readFileSync(process.argv[3], "utf8"));
    assert.equal(
      (
        await query("select count(*)::int n from tg_categories where drink_kind is not null")
      )[0].n,
      0,
    );
    await verify(true);
    assert.deepEqual(await rpc(), before);
    // Ensayo de reversión únicamente en memoria, antes de habilitar escrituras.
    await db.exec(`begin;
 drop function public.tg_save_catalog(text,jsonb,jsonb);
 drop function public.tg_admin_catalog();
 do $$ begin
 if exists (select from public.tg_categories where drink_kind is not null) then raise exception 'Hay datos nuevos'; end if;
 end $$;
 alter table public.tg_categories drop column drink_kind restrict;
 commit;`);
    await verify();
    assert.deepEqual(await rpc(), before);
    console.log("Migración y reversión locales comprobadas con 94 productos y 145 opciones.");
  }
} finally {
  await db.close();
}
