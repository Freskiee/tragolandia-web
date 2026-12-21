import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const sql = (f) => readFileSync("supabase/" + f, "utf8");
const query = async (s, p = []) => (await db.query(s, p)).rows[0]?.result;
const site = () => query("select public.tg_site() result");
const role = async (n = 0) =>
  db.exec(
    "reset role; set request.jwt.claim.sub='" +
      (n ? "00000000-0000-4000-8000-00000000000" + n : "") +
      "'; set role " +
      (n ? "authenticated" : "anon"),
  );
const save = async (section, draft, rev) =>
  query("select public.tg_save_site($1,$2,$3::jsonb) result", [
    section,
    rev ?? (await site()).revision,
    JSON.stringify(draft),
  ]);
async function test() {
  await db.exec(sql("tests/local-only.sql"));
  const paths = readdirSync("supabase/migrations")
    .filter((x) => x.endsWith(".sql"))
    .sort();
  const newFile = paths.pop();
  assert(newFile.endsWith("site_management.sql"));
  for (const f of paths) await db.exec(sql("migrations/" + f));
  await db.exec(sql("seed.sql"));
  await db.exec(
    "insert into auth.users values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'); insert into tg_private.admins(user_id,active) values ('00000000-0000-4000-8000-000000000001',true)",
  );
  await role(1);
  const catalog = () => query("select tg_admin_catalog() result");
  const before = await catalog();
  await db.exec("reset role");
  await db.exec(sql("migrations/" + newFile));
  await role(1);
  assert.deepEqual(await catalog(), before);
  const raw = await site();
  assert.equal(raw.multimedia.length, 32);
  assert.equal(raw.promociones[0].id, "patito-premiado");
  console.log(
    "Instalación aislada sin cambios al catálogo",
    before.products.length,
    raw.multimedia.length,
  );
  const { hydrated, storeStatus, priceOrder, shipping, defaultDeal, defaultHome, running } =
    await import("../src/lib/site/model.ts");
  const { optimize } = await import("../src/lib/site/upload.ts");
  const original = hydrated(raw);
  const service = { ...original.servicio, cost: 12, minimum: 25, free: 200 };
  const object = "a".repeat(64) + ".webp";
  const file = {
    id: "file-test",
    title: "Test",
    kind: "image",
    path: "/media/files/" + object,
    active: true,
    published: true,
    alt: "Test",
    season_id: null,
    bytes: 501,
    poster_path: null,
  };
  const put = () =>
    db.query("insert into storage.objects values('tragolandia-assets',$1)", [object]);
  const exists = () =>
    query("select exists(select from storage.objects where name=$1) result", [object]);
  for (const n of [0, 2]) {
    await role(n);
    assert.equal((await site()).promociones.length, 1);
    await assert.rejects(save("servicio", service), (e) => e.code === "42501");
    await assert.rejects(put(), (e) => e.code === "42501");
  }
  await role(1);
  await save("servicio", service);
  await assert.rejects(save("servicio", service, raw.revision), /stale_catalog/);
  await assert.rejects(save("servicio", { delivery: false }), /invalid_delivery/);
  assert.deepEqual((await site()).servicio, service);
  assert.equal(shipping(service, 199, true).cost, 12);
  assert.equal(shipping(service, 200, true).cost, 0);
  assert(shipping(service, 24, true).error);
  assert.equal(shipping(service, 24, false).cost, 0);
  const b = original.negocio;
  const time = Date.parse("2026-12-19T06:59:00Z");
  assert.equal(storeStatus(b, time), "Abierto");
  assert.equal(storeStatus(b, time + 60000), "Cerrado");
  const special = {
    ...b,
    special: [{ date: "2026-12-19", opens: null, closes: null, note: "Festivo" }],
  };
  assert.equal(storeStatus(special, time), "Cerrado");
  assert.equal(storeStatus({ ...special, manual: "open" }, time), "Abierto");
  await save("negocio", special);
  assert.deepEqual((await site()).negocio, special);
  await save("musica", { ...original.musica, volume: 0, enabled: false });
  await save("inicio", defaultHome);
  await put();
  await save("multimedia", file);
  await role();
  assert.equal(await exists(), false);
  await role(1);
  const product = before.products.find((p) => p.variants.length);
  const line = {
    productId: product.id,
    variant: product.variants[0].name,
    quantity: 3,
    unitPrice: 100,
  };
  const promo = {
    ...original.promociones[0],
    id: "test",
    title: "Test",
    image_id: file.id,
    deal: {
      ...defaultDeal,
      mode: "pair",
      targets: [{ product: line.productId, option: line.variant, qty: 1 }],
    },
  };
  await save("promociones", promo);
  assert.equal(
    await query(
      "select count(*)::int result from tg_promotion_products where promotion_id='test'",
    ),
    1,
  );
  await assert.rejects(save("multimedia", { ...file, active: false }), /asset_in_use/);
  await assert.rejects(db.exec("delete from tg_media where id='file-test'"), /archive_only/);
  await role();
  assert.equal(await exists(), true);
  await role(1);
  const deal = (mode, amount) => ({ ...promo, deal: { ...promo.deal, mode, amount } });
  const price = (...offers) => priceOrder({ lines: [line], total: 300 }, offers, time).total;
  assert.equal(price(promo), 200);
  assert.equal(price(deal("percent", 15)), 255);
  assert.equal(price(deal("price", 80)), 240);
  assert.equal(price(deal("fixed", 25)), 225);
  assert.equal(price(promo, deal("percent", 50), deal("price", 90)), 150);
  const bundle = deal("bundle", 120);
  bundle.deal.targets = [{ ...promo.deal.targets[0], qty: 2 }];
  assert.equal(price(bundle), 220);
  assert.equal(price({ ...promo, active: false }), 300);
  assert(
    running(
      { ...promo, deal: { ...promo.deal, days: [5], from: "20:00", to: "01:00" } },
      time,
    ),
  );
  await save("promociones", { ...promo, active: false, published: false });
  await role();
  assert.equal(await exists(), false);
  assert.equal((await site()).promociones.length, 1);
  await role(1);
  await save("promociones", { ...promo, active: false, published: false, image_id: null });
  await save("multimedia", { ...file, active: false, published: false });
  assert.deepEqual(await catalog(), before);
  const sharp = (await import("sharp")).default;
  const png = await sharp({
    create: {
      width: 128,
      height: 128,
      channels: 4,
      background: { r: 150, g: 110, b: 50, alpha: 0.3 },
    },
  })
    .png()
    .toBuffer();
  const sample = new File([png], "img.png", { type: "image/png" });
  const photo = await optimize(sample, "image");
  assert.equal((await sharp(photo.bytes).metadata()).hasAlpha, true);
  assert.equal((await optimize(sample, "image")).name, photo.name);
  await assert.rejects(optimize(sample, "audio"));
  await assert.rejects(optimize(new File([new Uint8Array(4000001)], "fake"), "image"));
  console.log(
    "OK · RLS y Storage aislado, conflictos, transacciones, visibilidad, horas, entregas, cinco beneficios, no acumulación, imágenes y conservación del catálogo.",
  );
}
try {
  await test();
} catch (e) {
  console.error(
    e.message.slice(0, 360),
    e.where,
    e.position,
    e.query?.slice(+e.position - 85, +e.position + 120),
    e.stack.split("\n").filter((s) => s.includes("site-test")),
  );
  process.exitCode = 1;
} finally {
  await db.close();
}
